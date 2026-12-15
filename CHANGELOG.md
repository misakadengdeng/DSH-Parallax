# Changelog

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
