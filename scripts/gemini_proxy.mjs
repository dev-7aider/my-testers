#!/usr/bin/env node
/**
 * Zero-dependency Anthropic (/v1/messages) -> Google Gemini (generateContent)
 * local translation proxy for mobile-agent-testers + Claude Code.
 *
 * Supports:
 * - Streaming SSE & non-streaming JSON Anthropic Messages API
 * - /v1/messages/count_tokens & /health
 * - Multi-turn tool calls (Bash, Read, Write, Edit) with JSON Schema sanitization
 * - Gemini 2.5 / 3.x thoughtSignature round-tripping across turns
 * - Base64 screenshots (top-level & embedded inside Read tool_result blocks)
 * - Exponential backoff retries on 429 / 5xx Gemini rate limits
 */
import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.GEMINI_PROXY_PORT || 8787);
const HOST = '127.0.0.1';
const API_KEY = (process.env.GEMINI_API_KEY || process.env.LLM_API_KEY || '').trim();
const UPSTREAM_BASE = (
  process.env.GEMINI_API_BASE ||
  'https://generativelanguage.googleapis.com/v1beta'
).replace(/\/+$/, '');
const DEFAULT_MODEL = (
  process.env.GEMINI_DEFAULT_MODEL || 'gemini-3.5-flash-lite'
).replace(/^(models|google)\//, '');

if (!API_KEY) {
  console.error('[gemini-proxy] Missing GEMINI_API_KEY / LLM_API_KEY');
  process.exit(1);
}

// Preserves Gemini thoughtSignature & preceding thought parts across multi-turn tool calls
const signatureByToolId = new Map();
const thoughtPartsByToolId = new Map();

function resolveGeminiModel(requested) {
  if (!requested) return DEFAULT_MODEL;
  const clean = String(requested).trim().replace(/^(models|google)\//, '');
  if (
    !clean ||
    clean === 'default' ||
    clean === 'sonnet' ||
    clean === 'opus' ||
    clean === 'haiku' ||
    clean.startsWith('claude-')
  ) {
    return DEFAULT_MODEL;
  }
  return clean;
}

const ALLOWED_SCHEMA_TYPES = new Set([
  'STRING',
  'NUMBER',
  'INTEGER',
  'BOOLEAN',
  'ARRAY',
  'OBJECT',
]);

function cleanSchema(schema) {
  if (!schema || typeof schema !== 'object') {
    return { type: 'OBJECT', properties: {} };
  }
  if (Array.isArray(schema.anyOf) || Array.isArray(schema.oneOf)) {
    const variants = schema.anyOf || schema.oneOf;
    const nonNull = variants.find((v) => v && v.type !== 'null') || variants[0];
    const cleaned = cleanSchema(nonNull);
    if (variants.some((v) => v && v.type === 'null')) cleaned.nullable = true;
    if (schema.description && !cleaned.description) {
      cleaned.description = String(schema.description);
    }
    return cleaned;
  }

  let rawType = schema.type;
  let nullable = Boolean(schema.nullable);
  if (Array.isArray(rawType)) {
    if (rawType.includes('null')) nullable = true;
    rawType = rawType.find((t) => t !== 'null') || 'string';
  }
  let upperType = typeof rawType === 'string' ? rawType.toUpperCase() : 'OBJECT';
  if (!ALLOWED_SCHEMA_TYPES.has(upperType)) {
    upperType = schema.properties ? 'OBJECT' : 'STRING';
  }

  const out = { type: upperType };
  if (schema.description) out.description = String(schema.description);
  if (nullable) out.nullable = true;

  if (Array.isArray(schema.enum) && upperType === 'STRING') {
    out.enum = schema.enum.filter((e) => e !== null && e !== undefined).map(String);
  }

  if (upperType === 'OBJECT') {
    const props = {};
    const srcProps = schema.properties && typeof schema.properties === 'object'
      ? schema.properties
      : {};
    for (const [k, v] of Object.entries(srcProps)) {
      props[k] = cleanSchema(v);
    }
    out.properties = props;
    if (Array.isArray(schema.required)) {
      const req = schema.required.filter((k) => Object.prototype.hasOwnProperty.call(props, k));
      if (req.length > 0) out.required = req;
    }
  } else if (upperType === 'ARRAY') {
    out.items = schema.items ? cleanSchema(schema.items) : { type: 'STRING' };
  }

  return out;
}

function extractSystemText(system) {
  if (!system) return '';
  if (typeof system === 'string') return system.trim();
  if (Array.isArray(system)) {
    return system
      .map((b) => (typeof b === 'string' ? b : b?.type === 'text' ? b.text || '' : ''))
      .filter(Boolean)
      .join('\n\n')
      .trim();
  }
  return '';
}

function convertAnthropicToGemini(body) {
  const contents = [];
  const toolIdToName = new Map();

  // Pass 1: index all tool_use IDs -> function names
  for (const msg of body.messages || []) {
    if (Array.isArray(msg?.content)) {
      for (const block of msg.content) {
        if (block?.type === 'tool_use' && block.id && block.name) {
          toolIdToName.set(block.id, block.name);
        }
      }
    }
  }

  // Pass 2: convert messages to alternating user/model Gemini contents
  for (const msg of body.messages || []) {
    const role = msg.role === 'assistant' ? 'model' : 'user';
    const blocks = typeof msg.content === 'string'
      ? [{ type: 'text', text: msg.content }]
      : Array.isArray(msg.content)
        ? msg.content
        : [];

    const parts = [];
    let restoredThoughtsForTurn = false;

    for (const block of blocks) {
      if (!block || typeof block !== 'object') continue;

      if (block.type === 'text') {
        if (typeof block.text === 'string' && block.text.length > 0) {
          parts.push({ text: block.text });
        }
      } else if (block.type === 'image' && block.source?.type === 'base64') {
        parts.push({
          inlineData: {
            mimeType: block.source.media_type || 'image/png',
            data: block.source.data,
          },
        });
      } else if (block.type === 'tool_use' && role === 'model') {
        if (!restoredThoughtsForTurn && thoughtPartsByToolId.has(block.id)) {
          for (const tp of thoughtPartsByToolId.get(block.id)) {
            parts.push(tp);
          }
          restoredThoughtsForTurn = true;
        }
        const fcPart = {
          functionCall: {
            name: block.name,
            args: block.input && typeof block.input === 'object' ? block.input : {},
          },
        };
        if (signatureByToolId.has(block.id)) {
          fcPart.thoughtSignature = signatureByToolId.get(block.id);
        } else {
          // Documented bypass signature if an external/synthetic tool_use had no prior Gemini response
          fcPart.thoughtSignature = 'skip_thought_signature_validator';
        }
        parts.push(fcPart);
      } else if (block.type === 'tool_result' && role === 'user') {
        const fnName = toolIdToName.get(block.tool_use_id) || 'tool';
        const textChunks = [];
        const imageParts = [];

        if (typeof block.content === 'string') {
          textChunks.push(block.content);
        } else if (Array.isArray(block.content)) {
          for (const sub of block.content) {
            if (typeof sub === 'string') {
              textChunks.push(sub);
            } else if (sub?.type === 'text' && sub.text) {
              textChunks.push(sub.text);
            } else if (sub?.type === 'image' && sub.source?.type === 'base64') {
              imageParts.push({
                inlineData: {
                  mimeType: sub.source.media_type || 'image/png',
                  data: sub.source.data,
                },
              });
            }
          }
        }

        const resultText =
          textChunks.join('\n').trim() ||
          (imageParts.length > 0 ? 'Image loaded successfully (attached below).' : 'OK');

        parts.push({
          functionResponse: {
            name: fnName,
            response: {
              result: resultText,
              is_error: Boolean(block.is_error),
            },
          },
        });
        for (const imgPart of imageParts) {
          parts.push(imgPart);
        }
      }
    }

    if (parts.length === 0) continue;

    const prev = contents[contents.length - 1];
    if (prev && prev.role === role) {
      prev.parts.push(...parts);
    } else {
      contents.push({ role, parts });
    }
  }

  if (contents.length === 0) {
    contents.push({ role: 'user', parts: [{ text: 'Hello' }] });
  }

  const geminiReq = { contents };

  const sysText = extractSystemText(body.system);
  if (sysText) {
    geminiReq.systemInstruction = { parts: [{ text: sysText }] };
  }

  if (Array.isArray(body.tools) && body.tools.length > 0) {
    const declarations = [];
    for (const t of body.tools) {
      if (!t?.name) continue;
      const decl = {
        name: t.name,
        description: t.description ? String(t.description) : `Tool ${t.name}`,
      };
      if (t.input_schema) {
        decl.parameters = cleanSchema(t.input_schema);
      }
      declarations.push(decl);
    }
    if (declarations.length > 0) {
      geminiReq.tools = [{ functionDeclarations: declarations }];
    }
  }

  if (body.tool_choice && geminiReq.tools) {
    const tc = body.tool_choice;
    if (tc.type === 'any') {
      geminiReq.toolConfig = { functionCallingConfig: { mode: 'ANY' } };
    } else if (tc.type === 'none') {
      geminiReq.toolConfig = { functionCallingConfig: { mode: 'NONE' } };
    } else if (tc.type === 'tool' && tc.name) {
      geminiReq.toolConfig = {
        functionCallingConfig: { mode: 'ANY', allowedFunctionNames: [tc.name] },
      };
    }
  }

  const maxTokens = Number(body.max_tokens || 8192);
  geminiReq.generationConfig = {
    maxOutputTokens: Math.min(Math.max(maxTokens, 256), 16384),
  };
  if (typeof body.temperature === 'number') {
    geminiReq.generationConfig.temperature = body.temperature;
  }

  return geminiReq;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let cachedFallbackModel = null;

async function discoverAvailableGeminiModel(failedModel) {
  if (cachedFallbackModel && cachedFallbackModel !== failedModel) {
    return cachedFallbackModel;
  }
  try {
    const res = await fetch(`${UPSTREAM_BASE}/models?pageSize=100`, {
      headers: { 'x-goog-api-key': API_KEY },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const candidates = (data.models || [])
      .filter(
        (m) =>
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes('generateContent') &&
          m.name &&
          !m.name.includes('embedding') &&
          !m.name.includes('imagen') &&
          !m.name.includes('veo') &&
          !m.name.includes('tts') &&
          !m.name.includes('audio') &&
          !m.name.includes('aqa')
      )
      .map((m) => m.name.replace(/^models\//, ''))
      .filter((name) => name !== failedModel);

    const preferredOrder = [
      'gemini-3.5-flash',
      'gemini-3.5-flash-lite',
      'gemini-3-flash',
      'gemini-3-flash-preview',
      'gemini-3.5-pro',
      'gemini-3-pro',
      'gemini-2.5-pro',
    ];
    for (const pref of preferredOrder) {
      const exact = candidates.find((c) => c === pref);
      if (exact) {
        cachedFallbackModel = exact;
        console.error(`[gemini-proxy] Auto-selected available model: ${exact}`);
        return exact;
      }
      const prefix = candidates.find((c) => c.startsWith(pref));
      if (prefix) {
        cachedFallbackModel = prefix;
        console.error(`[gemini-proxy] Auto-selected available model: ${prefix}`);
        return prefix;
      }
    }
    const anyGemini = candidates.find((c) => c.startsWith('gemini-'));
    if (anyGemini) {
      cachedFallbackModel = anyGemini;
      console.error(`[gemini-proxy] Auto-selected available model: ${anyGemini}`);
      return anyGemini;
    }
  } catch (e) {
    console.error('[gemini-proxy] Model discovery error:', e.message);
  }
  return null;
}

async function callGeminiWithRetry(initialModel, geminiReq) {
  let model = cachedFallbackModel || initialModel;
  const delays = [5000, 10000, 20000, 35000, 50000, 62000, 62000, 62000];
  let triedModelFallback = false;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    const url = `${UPSTREAM_BASE}/models/${encodeURIComponent(model)}:generateContent`;
    let res;
    try {
      res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': API_KEY,
        },
        body: JSON.stringify(geminiReq),
      });
    } catch (netErr) {
      if (attempt < delays.length) {
        console.error(`[gemini-proxy] Network error (${netErr.message}), retrying...`);
        await sleep(delays[attempt]);
        continue;
      }
      throw netErr;
    }

    const rawText = await res.text();
    if (res.ok) {
      return JSON.parse(rawText);
    }

    if (res.status === 404 && !triedModelFallback) {
      triedModelFallback = true;
      const hintMatch = rawText.match(/models\/(gemini-[a-zA-Z0-9._-]+)/g);
      let nextModel = null;
      if (hintMatch) {
        for (const h of hintMatch) {
          const cleanHint = h.replace(/^models\//, '');
          if (cleanHint !== model) {
            nextModel = cleanHint;
            break;
          }
        }
      }
      const discovered = await discoverAvailableGeminiModel(model);
      nextModel = discovered || nextModel;
      if (nextModel && nextModel !== model) {
        console.error(
          `[gemini-proxy] Model ${model} returned 404; switching automatically to ${nextModel}`
        );
        cachedFallbackModel = nextModel;
        model = nextModel;
        attempt--;
        continue;
      }
    }

    const retryable = res.status === 429 || res.status >= 500;
    if (retryable && attempt < delays.length) {
      let waitMs = delays[attempt];
      const retryAfter = res.headers.get('retry-after');
      if (retryAfter && !Number.isNaN(Number(retryAfter))) {
        waitMs = Math.max(waitMs, Number(retryAfter) * 1000);
      }
      const delayMatch = rawText.match(/"retryDelay"\s*:\s*"(\d+)(?:\.\d+)?s"/);
      if (delayMatch) {
        waitMs = Math.max(waitMs, (Number(delayMatch[1]) + 2) * 1000);
      }
      waitMs += Math.floor(Math.random() * 3500);
      console.error(
        `[gemini-proxy] Gemini HTTP ${res.status} on attempt ${attempt + 1}, waiting ${Math.round(waitMs / 1000)}s...`
      );
      await sleep(waitMs);
      continue;
    }

    const err = new Error(`Gemini HTTP ${res.status}: ${rawText.slice(0, 600)}`);
    err.statusCode = res.status;
    throw err;
  }
}

function geminiToAnthropicMessage(geminiData, requestedModel) {
  const candidate = geminiData?.candidates?.[0] || {};
  const rawParts = candidate?.content?.parts || [];

  const contentBlocks = [];
  const pendingThoughtParts = [];
  let firstToolId = null;

  for (const part of rawParts) {
    if (!part || typeof part !== 'object') continue;

    if (part.thought === true) {
      pendingThoughtParts.push(part);
      continue;
    }

    if (typeof part.text === 'string' && part.text.length > 0) {
      contentBlocks.push({ type: 'text', text: part.text });
    } else if (part.functionCall && part.functionCall.name) {
      const toolId = `toolu_${crypto.randomBytes(12).toString('hex')}`;
      if (!firstToolId) firstToolId = toolId;
      if (part.thoughtSignature) {
        signatureByToolId.set(toolId, part.thoughtSignature);
      }
      contentBlocks.push({
        type: 'tool_use',
        id: toolId,
        name: part.functionCall.name,
        input:
          part.functionCall.args && typeof part.functionCall.args === 'object'
            ? part.functionCall.args
            : {},
      });
    }
  }

  if (firstToolId && pendingThoughtParts.length > 0) {
    thoughtPartsByToolId.set(firstToolId, pendingThoughtParts);
  }

  if (contentBlocks.length === 0) {
    contentBlocks.push({ type: 'text', text: ' ' });
  }

  const hasToolUse = contentBlocks.some((b) => b.type === 'tool_use');
  const finishReason = candidate.finishReason || 'STOP';
  const stopReason = hasToolUse
    ? 'tool_use'
    : finishReason === 'MAX_TOKENS'
      ? 'max_tokens'
      : 'end_turn';

  const usageMeta = geminiData?.usageMetadata || {};
  const usage = {
    input_tokens: Number(usageMeta.promptTokenCount || 0),
    output_tokens: Number(usageMeta.candidatesTokenCount || 0),
    cache_creation_input_tokens: 0,
    cache_read_input_tokens: Number(usageMeta.cachedContentTokenCount || 0),
  };

  return {
    id: `msg_${crypto.randomBytes(12).toString('hex')}`,
    type: 'message',
    role: 'assistant',
    model: requestedModel || DEFAULT_MODEL,
    content: contentBlocks,
    stop_reason: stopReason,
    stop_sequence: null,
    usage,
  };
}

function writeSse(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function sendAsAnthropicStream(res, message) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  writeSse(res, 'message_start', {
    type: 'message_start',
    message: {
      id: message.id,
      type: 'message',
      role: 'assistant',
      model: message.model,
      content: [],
      stop_reason: null,
      stop_sequence: null,
      usage: {
        input_tokens: message.usage.input_tokens,
        output_tokens: 1,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: message.usage.cache_read_input_tokens,
      },
    },
  });

  message.content.forEach((block, index) => {
    if (block.type === 'text') {
      writeSse(res, 'content_block_start', {
        type: 'content_block_start',
        index,
        content_block: { type: 'text', text: '' },
      });
      writeSse(res, 'content_block_delta', {
        type: 'content_block_delta',
        index,
        delta: { type: 'text_delta', text: block.text },
      });
      writeSse(res, 'content_block_stop', {
        type: 'content_block_stop',
        index,
      });
    } else if (block.type === 'tool_use') {
      writeSse(res, 'content_block_start', {
        type: 'content_block_start',
        index,
        content_block: {
          type: 'tool_use',
          id: block.id,
          name: block.name,
          input: {},
        },
      });
      const jsonArgs = JSON.stringify(block.input || {});
      writeSse(res, 'content_block_delta', {
        type: 'content_block_delta',
        index,
        delta: { type: 'input_json_delta', partial_json: jsonArgs },
      });
      writeSse(res, 'content_block_stop', {
        type: 'content_block_stop',
        index,
      });
    }
  });

  writeSse(res, 'message_delta', {
    type: 'message_delta',
    delta: {
      stop_reason: message.stop_reason,
      stop_sequence: null,
    },
    usage: {
      output_tokens: message.usage.output_tokens,
    },
  });

  writeSse(res, 'message_stop', { type: 'message_stop' });
  res.end();
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlPath = (req.url || '/').split('?')[0];

    if (req.method === 'GET' && urlPath === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, model: DEFAULT_MODEL }));
      return;
    }

    if (req.method === 'POST' && urlPath === '/v1/messages/count_tokens') {
      const body = await readJsonBody(req);
      const approxChars = JSON.stringify(body.messages || []).length +
        JSON.stringify(body.system || '').length;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ input_tokens: Math.max(1, Math.ceil(approxChars / 4)) }));
      return;
    }

    if (req.method === 'POST' && urlPath === '/v1/messages') {
      const body = await readJsonBody(req);
      const geminiModel = resolveGeminiModel(body.model);
      const geminiReq = convertAnthropicToGemini(body);
      const geminiResp = await callGeminiWithRetry(geminiModel, geminiReq);
      const anthropicMsg = geminiToAnthropicMessage(geminiResp, body.model || geminiModel);

      if (body.stream) {
        sendAsAnthropicStream(res, anthropicMsg);
      } else {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(anthropicMsg));
      }
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ type: 'error', error: { type: 'not_found_error', message: `Unknown route ${urlPath}` } }));
  } catch (err) {
    console.error('[gemini-proxy] Error:', err.message);
    const status = err.statusCode && err.statusCode >= 400 && err.statusCode < 600 ? err.statusCode : 500;
    if (!res.headersSent) {
      res.writeHead(status, { 'Content-Type': 'application/json' });
    }
    res.end(
      JSON.stringify({
        type: 'error',
        error: {
          type: status === 429 ? 'rate_limit_error' : 'api_error',
          message: err.message,
        },
      })
    );
  }
});

server.listen(PORT, HOST, () => {
  console.log(`[gemini-proxy] Listening on http://${HOST}:${PORT} (default model: ${DEFAULT_MODEL})`);
});
