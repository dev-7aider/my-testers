# shellcheck shell=bash
# Sourced by scripts/*/run_agent.sh.
# Supports:
# 1) Direct Google Gemini API keys (AIza... in LLM_API_KEY, with llm_base_url=gemini or empty)
#    via scripts/gemini_proxy.mjs on http://127.0.0.1:8787
# 2) Any Anthropic-compatible API (OpenRouter, DeepSeek, Kimi, GLM, MiniMax, Qwen...)
# 3) Native Claude Pro/Max subscription or ANTHROPIC_API_KEY
export FORCE_PROMPT_CACHING_5M="${FORCE_PROMPT_CACHING_5M:-1}"
AGENT_TOOLS="${AGENT_TOOLS:-Bash,Read,Write,Edit}"

_USE_GEMINI_PROXY=false
case "${LLM_BASE_URL:-}" in
  gemini | google | *generativelanguage.googleapis.com*)
    _USE_GEMINI_PROXY=true ;;
  "")
    case "${LLM_API_KEY:-}" in
      AIza*) _USE_GEMINI_PROXY=true ;;
    esac ;;
esac

if [ "$_USE_GEMINI_PROXY" = true ]; then
  if [ -z "${LLM_API_KEY:-}" ]; then
    echo "Gemini mode selected, but the LLM_API_KEY secret is empty" >&2
    return 1
  fi
  case "${MODEL:-}" in
    "" | sonnet | opus | haiku | default)
      MODEL="gemini-3.5-flash-lite" ;;
  esac
  MODEL="${MODEL#models/}"
  MODEL="${MODEL#google/}"
  export MODEL

  GEMINI_PROXY_PORT="${GEMINI_PROXY_PORT:-8787}"
  mkdir -p results
  if ! curl -fsS "http://127.0.0.1:${GEMINI_PROXY_PORT}/health" >/dev/null 2>&1; then
    GEMINI_API_KEY="$LLM_API_KEY" \
    GEMINI_DEFAULT_MODEL="$MODEL" \
    GEMINI_PROXY_PORT="$GEMINI_PROXY_PORT" \
      node "$(dirname "${BASH_SOURCE[0]:-$0}")/gemini_proxy.mjs" </dev/null >> results/gemini-proxy.log 2>&1 &
    GEMINI_PROXY_PID=$!
    trap 'kill "$GEMINI_PROXY_PID" 2>/dev/null || true' EXIT
    for _ in $(seq 1 30); do
      curl -fsS "http://127.0.0.1:${GEMINI_PROXY_PORT}/health" >/dev/null 2>&1 && break
      sleep 0.2
    done
    if ! curl -fsS "http://127.0.0.1:${GEMINI_PROXY_PORT}/health" >/dev/null 2>&1; then
      echo "Failed to start local Gemini translation proxy" >&2
      return 1
    fi
  fi

  export ANTHROPIC_BASE_URL="http://127.0.0.1:${GEMINI_PROXY_PORT}"
  export ANTHROPIC_AUTH_TOKEN="gemini-local-proxy"
  export ANTHROPIC_API_KEY=""
  unset CLAUDE_CODE_OAUTH_TOKEN
  for v in ANTHROPIC_MODEL ANTHROPIC_DEFAULT_OPUS_MODEL ANTHROPIC_DEFAULT_SONNET_MODEL \
           ANTHROPIC_DEFAULT_HAIKU_MODEL CLAUDE_CODE_SUBAGENT_MODEL; do
    export "$v=$MODEL"
  done
  export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 API_TIMEOUT_MS="${API_TIMEOUT_MS:-600000}"
  echo "Model $MODEL through Google Gemini API (local Anthropic->Gemini bridge)"
elif [ -n "${LLM_BASE_URL:-}" ]; then
  if [ -z "${LLM_API_KEY:-}" ]; then
    echo "llm_base_url is set, but the LLM_API_KEY secret is empty" >&2
    return 1
  fi
  case "${MODEL:-}" in
    "" | sonnet | opus | haiku | default)
      echo "llm_base_url is set: put the provider's model name in the model input, not '${MODEL:-}'" >&2
      return 1 ;;
  esac
  export ANTHROPIC_BASE_URL="${LLM_BASE_URL%/}" ANTHROPIC_AUTH_TOKEN="$LLM_API_KEY" ANTHROPIC_API_KEY=""
  unset CLAUDE_CODE_OAUTH_TOKEN
  for v in ANTHROPIC_MODEL ANTHROPIC_DEFAULT_OPUS_MODEL ANTHROPIC_DEFAULT_SONNET_MODEL \
           ANTHROPIC_DEFAULT_HAIKU_MODEL CLAUDE_CODE_SUBAGENT_MODEL; do
    export "$v=$MODEL"
  done
  export CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 API_TIMEOUT_MS="${API_TIMEOUT_MS:-600000}"
  llm_host=${LLM_BASE_URL#*://}; llm_host=${llm_host%%/*}
  echo "Model $MODEL through ${llm_host##*@}"
fi
