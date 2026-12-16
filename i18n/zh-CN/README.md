<div align="center">

<img src="../../assets/logo.svg" alt="" width="96" height="96">

# mobile-agent-testers

**20 个 AI 测试员，20 台不同的手机，在 GitHub 的免费运行器上并行测试。**

[![Tests](https://github.com/pierridotite/mobile-agent-testers/actions/workflows/tests.yml/badge.svg)](https://github.com/pierridotite/mobile-agent-testers/actions/workflows/tests.yml)
[![Stars](https://img.shields.io/github/stars/pierridotite/mobile-agent-testers?style=flat)](https://github.com/pierridotite/mobile-agent-testers/stargazers)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](../../LICENSE)
![iOS + Android](https://img.shields.io/badge/platforms-iOS%20%2B%20Android-blue)
![Claude Code plugin](https://img.shields.io/badge/Claude%20Code-plugin-orange)
[![Paper](https://img.shields.io/badge/paper-Explore--Compile--Replay-18181B)](https://doi.org/10.5281/zenodo.24565285)

**[应用实例](docs/examples.md)** · **[仪表盘演示](https://pierridotite.github.io/mobile-agent-testers/)** · **[对比](../../docs/compare.md)** · **[常见问题](docs/faq.md)** · **[角色](../../personas.json)** · **[参与贡献](../../CONTRIBUTING.md)**

<sub>[English](../../README.md) · 简体中文 · [日本語](../ja/README.md) · [Español](../es/README.md) · [Português](../pt-BR/README.md) · [Tiếng Việt](../vi/README.md) · [Türkçe](../tr/README.md) · [Deutsch](../de/README.md) · [हिन्दी](../hi/README.md) · [한국어](../ko/README.md) · [العربية](../ar/README.md) · [Русский](../ru/README.md) · [Bahasa Indonesia](../id/README.md) · [Italiano](../it/README.md)</sub>

<a href="https://www.linkedin.com/in/pierre-raffalli/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/linkedin-follow-dark.svg"><img src="../../assets/linkedin-follow-light.svg" alt="Follow Pierre Raffalli on LinkedIn" width="264" height="40"></picture></a><br>
<a href="https://trendshift.io/repositories/371956?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-371956" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/371956/daily?language=Python" alt="pierridotite%2Fmobile-agent-testers | Trendshift" width="250" height="55"/></a>
<a href="https://trendshift.io/repositories/371956?utm_source=trendshift-badge&amp;utm_medium=badge&amp;utm_campaign=badge-trendshift-371956" target="_blank" rel="noopener noreferrer"><img src="https://trendshift.io/api/badge/trendshift/repositories/371956/daily" alt="pierridotite%2Fmobile-agent-testers | Trendshift" width="250" height="55"/></a>

<sub>本页译自英文版，可能稍有滞后，以 [README.md](../../README.md) 为准。</sub>

</div>

> [!TIP]
> **要测试网站？**[web-agent-testers](https://github.com/pierridotite/web-agent-testers) 从 Claude Code 启动扮演角色的测试员，在桌面和手机浏览器中使用你的网站，并把每条路径变成一个 Playwright 测试。

<p align="center"><a href="../../assets/launch-video.mp4"><img src="../../assets/launch-video.gif" alt="发布视频，26 秒。先是 20 个 AI 测试员同时使用 LocalSend 的真实录屏：10 台 Android 模拟器和 10 台 iOS 模拟器，14 种语言，每台手机显示它报告的问题数量，共 103 个。然后是仪表盘中演示应用的地图：所有页面，每位测试者一条彩色车道，一个变成测试的缺陷，以及一条无需模型的回放路径。点击打开带声音的视频。" width="100%"></a><br>
<sub>手机画面是 LocalSend 那次运行的真实录屏，地图是仪表盘中的<a href="../../demo-app/">演示应用</a>。 <a href="../../assets/launch-video.mp4">带声音的视频（MP4）</a> · <a href="../../assets/localsend-20.mp4">20 台手机的完整录屏</a> · <a href="../../docs/runs/localsend-20.md">逐台设备查看这次运行</a></sub></p>

无需编写测试脚本。每个测试员都是一个 Claude Code 智能体，在 GitHub Actions 上拥有自己的 iOS
模拟器或 Android 模拟器。它扮演一个角色（瑞典语、最大字号的 iPhone SE，字体 200% 的 Pixel 7，
德语 iPad，从右到左的阿拉伯语……），像新用户一样使用你的应用（或者按你的要求测某个功能），并写出带截图的缺陷报告。
支持 Flutter、React Native、Expo、原生 Kotlin 和 Swift、Kotlin Multiplatform、Capacitor 和 .NET MAUI。

公开仓库使用 GitHub 的运行器是免费的。你只需要为模型付费，用你的 Claude 订阅或 API key：
在[这几次运行](../../docs/runs/)中，每台手机大约 0.15 到 0.55 美元。

## 快速开始

```bash
gh repo create my-testers --public --template pierridotite/mobile-agent-testers --clone
cd my-testers && ./setup.sh           # 密钥对 + secrets + Claude 令牌（Windows：.\setup.ps1）
gh workflow run agent-testers.yml     # 演示：2 个 Android + 2 个 iOS 测试员，约 20 分钟
bash scripts/collect.sh <run id>      # 解密报告并归并重复项：runs/<id>/SUMMARY.md
```

然后在你自己的应用上：

```bash
gh workflow run agent-testers.yml -f source_repo=you/app -f app_id=com.you.app \
  -f android_personas=anna,malik -f ios_personas=clara,jonas
```

或者让 Claude 为你的应用完成设置：

```
/plugin marketplace add pierridotite/mobile-agent-testers
/plugin install mobile-agent-testers@mobile-agent-testers
```

全部参数（构建、任务说明、复现 bug、更便宜的模型、构建参数、录屏）和支持的框架：[docs/configuration.zh-CN.md](docs/configuration.md)

<details>
<summary>演示运行能找到什么</summary>

演示应用里有 [11 个故意埋下的缺陷](../../demo-app/BUGS.md)。在[一次运行](../../docs/runs/)中，4 个演示测试员找到了其中 9 个（每个智能体 2 到 7 分钟，整次运行约 21 分钟，含构建），还发现了没人埋下的真实问题（一个按钮被 Android 导航栏挡住、重新启动后数据没有保留）。模型用量：4 个共 0.87 美元。

</details>

## 能做什么

每个角色像新用户一样探索你的应用，并报告一路上遇到的障碍，附带编号截图。一次运行也可以把一个功能从头测到尾、复现一个缺陷报告、生成改进报告、对比两个版本，或在手机上测试网站。每次运行选一种用法，用上面的参数设置。

<details>
<summary>六种用法，逐一说明</summary>

| 用法 | 你会得到什么 |
|---|---|
| **像新用户一样探索** （默认） | 每个角色都会努力完成自己的目标，并报告一路上遇到的障碍，附带编号截图。 |
| **把一个功能从头测到尾** | 用你自己的 brief 让每个智能体完整走一遍某个机制：分几步的预订、带撤销的编辑器、两个页面之间的同步。智能体会点按、长按、滑动和输入，离开应用再回来，重启应用检查保存了什么，或者打开深层链接直接进入这个功能；brief 还可以提高默认约 30 步操作的预算。[AnkiDroid 的 brief](../../briefs/ankidroid.md) 就发现新卡片的背面输入框被键盘挡住了。 |
| **在每台手机上复现一个缺陷报告** | 给出一个 issue 或复现步骤，每个智能体回答“是 / 否 / 不确定”，并附上截图（[briefs/reproduce.md](../../briefs/reproduce.md)）。 |
| **生成改进报告** | 每个角色把应用用一遍，然后说出在哪里犹豫、原本期待什么、最该先改什么，并标出领域和影响（[briefs/improve.md](../../briefs/improve.md)）。 |
| **对比两个版本** | 同一批角色分别使用两个分支或构建，最后得到一张表：目标是否达成、操作次数、评分、只在一个版本出现的问题（[docs/compare-versions.md](../../docs/compare-versions.md)）。适合在真正的 A/B 测试之前做检查，但不能代替 A/B 测试。 |
| **在手机上测试网站** | 同一批角色在手机浏览器里使用任意网站或 Web 应用，在免费的 Linux 运行器上运行（[配置](docs/configuration.md)）。 |

</details>

**使用更便宜的模型**：Claude Haiku，或任何兼容 Anthropic 接口的 API（OpenRouter、DeepSeek、Kimi、GLM、MiniMax、通义千问）。发现的质量取决于模型读截图的能力和推理能力（[docs/cheaper-models.md](../../docs/cheaper-models.md)）。

Maestro、Appium 运行你写好的测试。这些智能体寻找没人想到要测的东西：[对比](../../docs/compare.md)。

## 在一张地图上查看所有页面

<a href="https://pierridotite.github.io/mobile-agent-testers/"><img src="../../assets/dashboard.png" alt="仪表盘：应用的所有页面画在一张地图上，每个箭头上每位测试者一条彩色车道，每个页面一张热力图，右侧是选中的页面" width="100%"></a>

测试者到达过的所有页面，每位测试者的路径用各自的颜色显示，热力图显示他们点击的位置。在 Device 菜单中选择一台设备，即可按它的外形（手机或平板）查看页面和它自己的热力图。可以为页面添加评论，或把页面上的问题变成一项检查。

<p align="center"><a href="https://pierridotite.github.io/mobile-agent-testers/"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/demo-try-dark.svg"><img src="../../assets/demo-try-light.svg" alt="在浏览器中试用演示" width="190" height="54"></picture></a></p>

在你自己的运行结果上：`python3 scripts/dashboard.py runs/<id>`。它在你的机器上运行，结果不会离开你的机器（[docs/dashboard.md](../../docs/dashboard.md)）。

## 每个 bug 都变成一个测试

发现 bug 的测试者走过的路径，是任何脚本都不会写出来的。每个 Android 测试者都会把这条路径保存为一条轨迹，每次点击都以手指下的元素命名。加上 `-f replay_path=true`，智能体结束后会立即在同一部手机上无模型重放这条路径。在地图上添加的检查会让这个 bug 成为测试的一部分：bug 还在时重放显示 `bug`，修复后显示 `fixed`（[docs/replay.md](../../docs/replay.md)）。

轨迹遵循 Explore-Compile-Replay（ECR），这是我做的开放格式，把智能体的路径编译成 [Maestro](https://maestro.dev) 流程。目前仅支持 Android。ECR 有自己的仓库和一篇论文，论文用这些测试员在 LocalSend 上录下的轨迹做了测量：没有任何注入的回归以通过告终；在 26 份因文案改写而中断的轨迹中，有 25 份接受了只改一步的修复。

<p align="center"><a href="https://github.com/pierridotite/explore-compile-replay"><picture><source media="(prefers-color-scheme: dark)" srcset="../../assets/ecr-cta-dark.svg"><img src="../../assets/ecr-cta-light.svg" alt="在 GitHub 上打开 Explore-Compile-Replay：每次回放背后的规范和论文" width="440" height="66"></picture></a><br>
<sub><a href="https://doi.org/10.5281/zenodo.24565285">阅读论文</a> · <a href="https://github.com/pierridotite/explore-compile-replay#paper">引用（BibTeX）</a></sub></p>

## 真实运行

在开源应用上的真实运行，没有预先埋入任何缺陷。在 [LocalSend](https://github.com/localsend/localsend)（Flutter，10 万星）上，20 台手机、14 种语言，69 分钟发现了 46 个不同的缺陷，模型用量 4.62 美元。其中 1 个是阻断级：瑞典语、最大字号的 iPhone SE 上根本无法发送文字消息。

<details>
<summary>三次运行：LocalSend、AnkiDroid、Flutter 官方动画示例</summary>

| 应用 | 手机 | 智能体发现了什么 | 用时、模型用量 |
|---|---|---|---|
| [LocalSend](https://github.com/localsend/localsend)（Flutter，10 万星） | 20 台：10 台 Android、10 台 iOS，14 种语言 | 46 个不同的缺陷，其中 1 个阻断级：瑞典语、最大字号的 iPhone SE 上根本无法发送文字消息 | 69 分钟，4.62 美元 |
| [AnkiDroid](https://github.com/ankidroid/Anki-Android)（Kotlin，1.2 万星，发布版 APK） | 10 台 Android | 43 个不同的问题，比如字体 200% 时答题按钮被切掉一半，三种语言里“Get started”仍是英文 | 不到 10 分钟，4.69 美元 |
| [Flutter 官方动画示例](https://github.com/flutter/packages/tree/main/packages/animations/example) | 1 台 Android、1 台 iOS | 两个智能体各自报告了同一个拼写错误，还发现应用不支持深色模式 | 19 分钟，0.47 美元 |

</details>

在 LocalSend 上，46 个缺陷中有 34 个与字号和无障碍都无关：流程中断、静默失败、缺失的翻译、平板布局。截图、每个发现以及重新运行的命令：[docs/examples.zh-CN.md](docs/examples.md)。

## 参与贡献

[有一些 issue 等人认领](https://github.com/pierridotite/mobile-agent-testers/issues/9)，其中一部分是 [good first issue](https://github.com/pierridotite/mobile-agent-testers/labels/good%20first%20issue)：新的人物角色、其他智能体 CLI、GitLab CI、翻译。认领时请在 issue 下留言，避免两个人做同一件事。[CONTRIBUTING.md](../../CONTRIBUTING.md) 说明了每项从哪里开始以及如何离线测试。PR 被合并了，或者在自己的应用上跑过？[来展示你的成果](../../docs/share.md)。

## 团队托管版（探索中）

这里的工作流会一直免费、开源、完整。我正在探索一个面向私有应用团队的托管版：包含 macOS 运行器（在私有仓库里，GitHub 把 macOS 的每一分钟按十分钟计算），以及一个网页面板，方便把报告分享给整个团队，包括产品经理。

对你的团队有用吗？[回答三个问题](https://github.com/pierridotite/mobile-agent-testers/issues/new?template=teams.yml)，或[在 LinkedIn 上联系我](https://www.linkedin.com/in/pierre-raffalli/)。已经在你的应用上跑过了？[告诉我它发现了什么、哪里卡住了](https://github.com/pierridotite/mobile-agent-testers/issues/new?template=usage-feedback.yml)。

## Star 历史

<a href="https://star-history.com/#pierridotite/mobile-agent-testers&Date"><picture><source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=pierridotite/mobile-agent-testers&type=Date&theme=dark"><img src="https://api.star-history.com/svg?repos=pierridotite/mobile-agent-testers&type=Date" alt="Star History Chart"></picture></a>

## 致谢

[Claude Code](https://docs.claude.com/en/docs/claude-code) ·
[AXe](https://github.com/cameroncooke/axe) ·
[android-emulator-runner](https://github.com/ReactiveCircus/android-emulator-runner)

## 贡献者

感谢每一位贡献者。想参与？[从这里开始](../../CONTRIBUTING.md)。

<a href="https://github.com/pierridotite/mobile-agent-testers/graphs/contributors"><img src="https://contrib.rocks/image?repo=pierridotite/mobile-agent-testers" alt="Contributors" /></a>

由 Pierre Raffalli 制作 · [LinkedIn](https://www.linkedin.com/in/pierre-raffalli/) · [GitHub](https://github.com/pierridotite) · MIT 许可证
