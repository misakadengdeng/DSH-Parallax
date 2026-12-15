# ◈ DSH-Parallax · 视差

### 你只需要说人话，剩下的交给 AI。

*Just speak naturally. Let AI do the rest.*

**一个试图让普通人不再需要学习提示词的 DeepSeek Harness 插件。**

**许愿式编程（Wish-driven Programming）的第一步。**

---

## ✦ 许愿式编程：用户负责许愿，AI 负责找路

写提示词，是让人类学习机器的语言。**许愿式编程**反过来：

- 你只负责**许愿**——用自己原本的方式，说出你想要的结果；
- AI 负责**寻找通往愿望的路**：理解意图、发现分歧、问一个最值得问的问题、形成约束，再去做；
- 遇到拿不准的地方，它不瞎猜，而是拿一个具体的生活例子，让你凭直觉判断。

Parallax 是这条路的第一步：当一句愿望有好几种合理理解时，它用一个具体例子把「你想要什么」问清楚，再整理成可执行的约束草案。

---

## 💭 为什么开发 Parallax？

你是否有过这样的经历？

- 脑海中有一个很棒的想法，却不知道该怎么向 AI 描述。
- AI 认真完成了你的要求，结果却与你想象的完全不同。
- 明明只是想解决一个问题，却花了大量时间研究如何编写提示词。
- 看到 AI 生成的结果，觉得哪里不太对，却又说不上来。

我们一直在学习如何让 AI 听懂我们说的话。

但有没有一种可能，让 AI 也主动学习如何理解我们？

**这就是 Parallax 诞生的原因。**

> 今天，我努力学习如何说出 AI 能听懂的话。
>
> 未来，我希望自己能够创造一种技术，让每一个人都可以用自己原本的方式说话。
>
> **让理解人类，成为 AI 的责任。**

## ✨ 它能做什么？

Parallax 赋予 Agent 主动探索用户真实需求的能力。

当你的描述存在多种合理理解时，它可以帮助 Agent：

- 🔍 **发现分歧** — 找出你和 AI 之间可能存在的理解偏差。
- 🧠 **探索可能** — 将模糊的想法转化为多种具体方案。
- 🎯 **精准提问** — 结合信息熵与风险优先级，筛选最值得确认的问题。
- 💬 **自然交互** — 通过生活化的实例和实际样稿，让你凭直觉作出判断。
- 📋 **明确需求** — 将你的选择整理成后续任务的执行约束草案。
- 🕊️ **减少打扰** — 对已经明确的需求尽量不介入，避免重复询问。

## 🌱 你可以这样使用它

试着向你的 Agent 许一个愿。

> 我想做一个方便爸爸妈妈使用的记账软件。

Parallax 可以帮助 Agent 将抽象的技术问题转化为你熟悉的生活场景。

**AI：** 假如妈妈今天去菜市场买菜花了38元，你觉得她更喜欢哪种记账方式？

- 🎙️ 直接说一句「今天买菜花了38块」。
- 📷 拍一张购物小票，自动识别。
- 🔢 打开软件，按几个大按钮完成记账。
- 💭 都不太合适，我有其他想法。
- ⏸️ 我暂时也不知道。

你不需要了解语音识别、OCR、数据库或者软件架构。

你只需要了解自己的生活。

*以上为交互示例，实际问题由当前模型根据任务生成。*

## ⚙️ 它是如何工作的？

Parallax 将大语言模型的理解能力与确定性的数学算法结合起来。

```mermaid
flowchart TD
    A[一句自然的愿望] --> B[生成多种合理理解]
    B --> C[发现关键分歧]
    C --> D[信息熵与风险优先级计算]
    D --> E[提出一个值得回答的问题]
    E --> F[用户凭借经验作出判断]
    F --> G[形成更明确的任务约束]
    G --> H[Agent 继续完成任务]
```

- 无需额外 API Key
- 无需独立大模型
- 无额外 npm 运行依赖
- 原生 DSH 交互界面
- 不永久存储用户偏好
- 用户的选择不会被自动视为操作授权

插件不独立发起模型请求，候选方案生成及上下文仍会产生一定的 Token 消耗。

## 🚀 我们想走向哪里？

我们正在探索一种新的 Agent 使用体验——**许愿式编程（Wish-driven Programming）**：用一句愿望代替一段提示词。

| 能力 | 当前进度 |
|---|---|
| 主动识别需求歧义 | ✅ 已有基础实现 |
| 智能问题筛选 | ✅ 已实现 |
| 基于实例的需求澄清 | ✅ 已实现 |
| 用户反馈与约束生成 | ✅ 已实现 |
| 愿望背后的深层需求探索 | 🔬 研究中 |
| 愿望可行性分析 | 📋 规划中 |
| 自动拆解阶段性任务 | 📋 规划中 |
| 持续追踪与动态校准 | 📋 规划中 |

目前 Parallax 仍处于 Alpha 阶段，距离我们的理想还有很长的路。

我们希望有一天，即使一个从未接触过 AI、完全不懂编程、甚至无法准确描述自己需求的人，也能够借助 AI 实现自己的想法。

## ❤️ 我们的设计原则

> **如果用户需要先理解插件的工作原理才能使用插件，那么我们就违背了开发它的初衷。**

我们相信，每个人都应该拥有使用 AI 的机会，无论他的年龄、学历、技术背景和表达能力如何。

技术的复杂性由我们承担，技术带来的便利留给用户。

---

## 📦 安装（DSH 0.3.x）

**要求**：DSH `0.3.0-rc.1` 及以上（在 0.3.0-rc.1 上实测）；宿主的 `tools`、`systemPrompt`、`userQuestions` 三个服务可用（DSH 默认都带）。没有额外 npm 依赖。

**方式 A — 插件页**：在 DSH 的 **Plugins > Add plugin** 里选本目录（`dsh-parallax`）。

**方式 B — 手动**：

1. 把本目录复制到 `~/.dsh/local-plugins/dsh-parallax`（Windows：`C:\Users\<你>\.dsh\local-plugins\dsh-parallax`）。
2. 编辑 `~/.dsh/profiles/desktop/package.json`：
   - `dependencies` 加一行 `"dsh-parallax": "link:<上面的目录>"`
   - `dsh.profile.bundles` 数组末尾加 `"dsh-parallax"`
3. 在 `profiles/desktop/node_modules/` 下建一个名为 `dsh-parallax` 的软链接（junction）指向插件目录。
4. 重启 DSH。

装好后，工具表里会多出 `parallax_review`，系统提示里会多一段澄清引导（`parallax:guide`）。

**配置**：`{ guide: false }` 可关闭注入系统提示的那段引导（工具仍然可用）。

**卸载**：从 `dsh.profile.bundles` 里删掉 `"dsh-parallax"` 并重启即可（再删掉依赖行、node_modules 链接和插件目录就干净了）。没有后台服务、数据库或偏好文件要清理。

## 🧩 边界与约定

- **每条用户消息最多问一次**（同一会话内），同一会话并发只弹一次；用户发来新消息后旧回答不再套用。
- 工具对外**只接收一个字符串参数 `payload`**（JSON，仅含 `goal`、`plans`、`cases`）。模型无法在工具参数里自行填回答或证据（`reply` / `evidence` 只在内部 `core.js` 用，工具里传会被拒）。
- 「都不合适，我自己说」「暂时拿不准」是保留选项，插件自动追加，`options` 里不允许使用这两个标签。
- 限额：`goal`/`label`/`rule` ≤ 500 字；`plans` 1–5 个且互不重复；`cases` ≤ 8 个；每个 case 的 `options` 1–5 个；`outcomes` 长度 = `plans.length`，每个选项都要有方案支持；`preview` ≤ 140 字；`risk` ∈ {0,1,2}。
- 返回的 `status`：`ask`（已弹出问题）/ `draft`（选完，给草案）/ `reframe`（自由回答，交主模型重拟）/ `defer`（暂缓、取消、超时或无有效回答）/ `skip`（没有值得问的分歧）/ `invalid`（参数不合法）。
- 自由输入返回 `reframe`（带 `feedback` 原话）交主模型按原话调整；暂缓返回 `defer`。所有结果 `authorized: false`——选项、样例、草案都只是偏好，不是执行许可。

### payload 长什么样

`family.json` 是一个完整例子：

```json
{
  "goal": "帮我在家庭群里说一声周日聚餐，时间还没定。",
  "plans": ["先约人", "先收集时间"],
  "cases": [{
    "id": "dinner",
    "risk": 1,
    "question": "假设要发到家庭群，你更想收到大家怎样的回复？",
    "options": [
      {"label": "先看看谁能来", "preview": "周日咱们一起吃顿饭吧！能来的回个消息，几点吃咱们再商量。", "rule": "草稿只统计是否参加，保留时间待定。"},
      {"label": "顺便把时间也定下来", "preview": "周日一起吃饭呀，大家中午还是晚上方便？有空的报个时间吧。", "rule": "草稿收集中午或晚上的偏好，不自行确定时间。"}
    ],
    "outcomes": [0, 1]
  }]
}
```

`outcomes[i]` 表示第 `i` 个方案应落到哪个选项（从 0 开始的选项序号）。

## 🛠 开发与测试

- `node build-demo.js` —— 用 `preview.html.in`、`site.json`、`core.js` 重新生成 `demo.html`。
- `node --test test.js` —— 算法、工具与模拟页面测试（共 17 项，不需要 DSH）。
- `node sdk-test.mjs` —— 指向 DSH 安装里的 `@deepseek-ai` 包目录（环境变量 `DSH_SDK`）：加载真实的 Cordis、`dsh-tools`、`dsh-user-questions`，检查 `defineTool` 归一化与模拟问答。
- `node runtime-test.mjs` —— 同样设 `DSH_SDK`：以真实 Cordis / SystemPrompt / ToolRuntime / UserQuestionService 加载本插件，检查工具与提示可见、模拟回答、选择结果、卸载清理。
- 可选 `python test-ui.py` —— 需要 Python Playwright 和 Chrome，检查 demo 的点击、导出和窄屏。

**在 DSH Desktop（asar 打包版）上跑 SDK 测试**：普通 node 读不了 `app.asar`，要用 Electron 的 Node 模式：

```powershell
$env:DSH_SDK = "<DSH 安装目录>\resources\app.asar\dsh\node_modules\@deepseek-ai"
$env:ELECTRON_RUN_AS_NODE = "1"
& "<DSH 安装目录>\DeepSeek Harness.exe" runtime-test.mjs
```

**兼容性记录**：2026-12-15 在 DSH 0.3.0-rc.1 / Windows 11 / Node 24.11.1 上实机验证通过（工具注册、提示注入、选项选择、自由回答、暂缓、同消息不重复提问、模型自主调用）。DSH 0.3.0 起 `user/message` 事件的负载字段是 `e.data`（旧版 `e.payload`），`latestTurn()` 已兼容两者。

## 许可

[MIT](./LICENSE)

---

### 让用户负责许愿，让 AI 负责寻找通往愿望的路。

**DSH-Parallax · 视差**

*Bridging the gap between what you say and what you mean.*
