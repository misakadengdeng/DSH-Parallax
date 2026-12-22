# Changelog

## v0.5.0-beta.1 · 多轮一致性与需求快照

- continuity.js 校验完整候选矩阵，按全部已确认选择过滤、重排并重新计算信息熵。兼容字符串方案，新增 v2 身份和版本检查。
- decisions.js 分离 confirmed、invalidated、pending 和 unsaved。修改失败不恢复旧值。修订卡支持撤销；有依赖的选择需复核。
- index.js 支持组合特征、自填接续、取消和超时。首次自填也可以启动待确认任务。主 Agent 需提交完整历史映射。
- intent.js 生成只读快照和逐项核对清单，有限数量冲突检测。无可信证据一律 unknown。未提供桌面自动读取产物功能。
- Demo 将试样、确认与暂缓分开。更新安装文档、包白名单、真实运行时测试和离线回归。
- 本版为 Beta，桌面客户端和模型自主调用尚未验收。旧版回滚点 v0.4.0-alpha.2。

## v0.4.0-alpha.2 — Task Continuity · 任务连续性（2026-12-18）

让 AI 不仅理解你的想法，还能记住你在当前任务中做出的决定。

这是 DSH-Parallax 从意图探索走向连续任务协作的一步。

> 从理解意图，到尊重选择，再到持续协作。

### 新增

- **多步骤任务连续性**：同一任务中保留用户已经确认的选择（`flow: { action: "start" }` → `continue`）。任务进入下一阶段时，不必重新询问已经确定的内容。
- **局部修改**：只修改指定的一处（`revise: "<case.id>"`）；其他已经确认的选择继续保留，不必重新表达整个需求。
- **临时任务记忆**：`decisions.js` 在当前会话内存中保存任务的关键选择（选项短标签）。不保存完整聊天记录，不写磁盘，不跨会话；`flow: { action: "close", taskId }` 结束任务并清理对应选择。
- **保存失败的处理**：`continuity.saved: false` 时，眼前的草稿仍按用户刚选的效果做，但不再暗示「下次会记得」，并明确告知用户记忆状态，避免错误承诺。
- **「暂时拿不准」**：先给一小段可改的草稿，不替用户拍板；不覆盖已经确认的选择。

### 修复与改进

- 自由补充超过 500 字时不再整段通过工具结果回传：返回 `defer`，并请用户在聊天里用一句话说最想改的那一点。
- 认不出当前用户消息时（`seq`/`id` 不可用）不再弹卡，避免同一轮重复弹卡。
- 系统引导文案更新；README 中英文补充使用说明与 `continuity: false` 开关。

### 测试

- `node --test test.js`：26 项全部通过（任务连续性、局部修改、收尾/换话题/换会话隔离、任务数量上限、第 9 条选择、80/81 字标签边界等）。
- 在 DSH 0.3.0-rc.1 真机完成核心交互验证：选择合照 → 按天分组 → 只改按地点（合照选择保留）→ 结束 → 换话题；保存失败提示。

### 版本说明

- 当前仍属 Alpha 阶段。任务记忆是当前运行进程中的临时状态，不保证跨进程重启保留。

## v0.4.0-alpha.1 — 体验候选版

- 同一件事的已选内容临时记在当前会话；不重复问，只重新确认用户要改的一项。
- 暂时拿不准时，优先给可改的小样，不替用户做决定。
- 任务明确收尾后清掉临时选择，不写入磁盘、不用于其他会话。
- 合并上一份长补充与重复弹卡修复；更新说明和回归测试。

## v0.3.1-alpha.1 — 2026-12-15

首次公开 Alpha 版。

### 修复

- **兼容 DSH 0.3.0-rc.1 的事件负载字段**：`user/message` 的负载已从 `e.payload` 改为 `e.data`。`latestTurn()` 现在两种形状都认（`(e.data?.source ?? e.payload?.source)?.kind`），注入类的 `user/message`（`runtime-context` / `time-context` / `dsh-world-elsewhere` 等）不再被当作用户消息，修复「每条用户消息最多问一次」的判重被带偏的问题。

### 测试

- 新增 0.3.0 事件形状的回归测试（`test.js`，现共 17 项）。
- `runtime-test.mjs` 适配 DSH 0.3.0-rc.1：补加载 `dsh-session-data-persisted`、`dsh-session-projection`、`dsh-tool-registry-native`（0.3.0 的 `systemPrompt` / `tools` 依赖链变了）；`ctx.tools.execute` 改用批量 `calls` 形状与 `{ results: [{ callId, result }] }` 返回。

### 文档 / 仓库

- 重写中文 `README.md`（面向普通用户，补安装、用法、边界、开发测试、Roadmap）。
- 新增英文 `README.en.md`、`CHANGELOG.md`、`LICENSE`（MIT）、`.gitignore`、GitHub Actions（Node 20 / 22 / 24）。
- 版本号 `0.3.0-alpha.1` → `0.3.1-alpha.1`；`package.json` 补 `license` / `description` / `keywords` / `repository`，去掉 `private`。

## v0.3.0-alpha.1

- 对话接入：`systemPrompt.context` 引导（`parallax:guide`，可用 `guide: false` 关闭）、`userQuestions` 原生交互、`preview` 样稿（≤140 字）、`reframe` / `defer` 处理、同一条消息不重复提问。
- 核心：`review()` 风险优先 + 信息熵选题、`draft` / `reframe` / `defer` / `skip` 状态、结果核对（`check`）。
