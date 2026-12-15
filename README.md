<p align="center">
  <img src="docs/cover.png" alt="DSH-Parallax · 许愿式编程" width="420">
</p>

# ◈ DSH-Parallax · 视差

## 许愿式编程，让 AI 主动读懂你的想法。

**你只需要说人话，剩下的交给 AI。**

*Make a wish. Let AI figure out the details.*

---

### 你有没有想过，编程可以从许一个愿望开始？

> 我想做一个属于自己的贾维斯。

> 我想让我的 AI 拥有情绪。

> 我想做一个比现在更好用的知识库。

> 我想开发一个很有意思的插件，但我不知道具体做什么。

你有想法，却不知道如何将它转化为详细的技术需求。

你不懂架构、不懂技术选型，甚至不知道自己究竟需要哪些功能。

**那就先许个愿吧。**

Parallax 是一款为 DeepSeek Harness（DSH）设计的许愿式编程辅助插件。

它帮助 AI 主动探索你的需求，将模糊的愿望逐渐转化为更加明确、可执行的开发目标。

你可以天马行空，也可以异想天开。

让 AI 帮你寻找实现它的可能性。

---

## ✨ 从一句愿望开始

假设你告诉 AI：

> 我想做一个拥有情绪的 AI。

Parallax 可以引导 AI 主动探索你的想法。

**🤖 你希望 AI 的情绪体现在哪些地方？**

- A. 能够观察并展示 AI 的情绪变化。
- B. 让情绪影响 AI 的回复方式。
- C. 让 AI 根据任务执行经历形成状态变化。
- D. 我也不知道，你给我举几个例子。

当你选择 C，AI 就可以进一步围绕任务成功、失败、重试、执行压力等因素，探索具体的实现方案。

整个过程中，你甚至不需要知道什么叫遥测、状态机或者多维情绪建模。

你只需要知道自己喜欢什么。

*这是一个示意场景，实际交互由主模型生成。*

---

## 🧠 为什么选择 Parallax？

| 常见 AI 编程体验 | Parallax 追求的体验 |
|---|---|
| 用户学习如何编写提示词 | AI 主动探索用户意图 |
| 用户提前整理详细需求 | 从一句愿望开始 |
| AI 自行猜测模糊需求 | 主动发现关键理解分歧 |
| 用户回答大量技术问题 | 用户判断具体的使用场景 |
| 做完之后才发现理解错误 | 尽量在执行前发现方向偏差 |

## ⚙️ 当前版本特性

- **主动需求澄清** — 引导 Agent 识别模糊需求。
- **多种意图探索** — 支持构造多个合理的实现方向。
- **信息熵决策** — 通过数学算法筛选具有区分价值的问题。
- **风险优先** — 优先处理可能造成较大影响的理解分歧。
- **情境式交互** — 通过具体实例和样稿降低理解成本。
- **原生交互** — 接入 DSH 原生提问卡片。
- **低侵入设计** — 支持限制重复提问、自由回答与暂缓决策。
- **轻量运行** — 零额外 npm 运行依赖，无需独立 API Key。

## 🚀 Roadmap

我们正在逐步探索完整的许愿式编程体验。

- [x] 模糊需求识别与主动澄清
- [x] 基于信息熵的关键问题筛选
- [x] 多种候选方案与情境式交互
- [x] 用户反馈与需求约束生成
- [ ] 愿望背后的深层需求探索
- [ ] 自动分析技术可行性
- [ ] 将愿望拆解为阶段性开发任务
- [ ] 自动生成可体验的功能原型
- [ ] 根据用户反馈持续修正开发方向
- [ ] 对照最初愿望进行成果验收

当前版本仍处于 Alpha 阶段，主要实现许愿式编程中的需求探索与澄清环节，后续开发工作由 DSH 主 Agent 完成。

---

## ❤️ 为什么开发这个项目？

我曾经花了很多时间，学习如何让 AI 听懂我说的话。

后来，在一次与父母的电话中，我开始思考一个问题。

为什么每一个想使用 AI 的人，都必须学习如何与 AI 沟通？

如果一个人不懂编程、不懂提示词，甚至无法准确描述自己的需求，他是否也应该拥有实现自己想法的机会？

于是，Parallax 诞生了。

许愿式编程，是我们探索这个问题的第一步。

> **今天，我努力学习如何说出 AI 能听懂的话。**
>
> **未来，我希望自己能够创造一种技术，让每一个人都可以用自己原本的方式说话。**
>
> **让理解人类，成为 AI 的责任。**

> **如果用户需要先理解插件的工作原理才能使用插件，那么我们就违背了开发它的初衷。**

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

### 你负责异想天开，AI 负责脚踏实地。

**让用户负责许愿，让 AI 负责寻找通往愿望的路。**

**DSH-Parallax · 视差**

*Bridging the gap between what you say and what you mean.*
