# 0.5.0-beta.1 验收记录

比较基线 v0.4.0-alpha.2（72ab416e34bbf5fb9e8a53db042886e81e00ca66）。Linux，离线问答，无真实模型调用。

|范围|执行与结果|
|---|---|
|基线|Node 24.22.3 原版 node --test test.js，26/26。单测未覆盖已复现的两处多轮错误。|
|新版|Node 20.20.2、22.24.0、24.22.3 分别执行 node --test test.js。每版 51/51，含调整后的 26 项及 next.test.js 的 25 项。|
|静态检查|TypeScript checkJs 非严格模式检查五个运行模块。无编译步骤。|
|SDK|Node 24 加载官方 @deepseek-ai DSH 0.3.0-rc.1、0.3.0-rc.4，分别运行 sdk-test.mjs，工具规范化、缺少 provider、原生选择通过。|
|运行时|两版分别运行 runtime-test.mjs。真实 Cordis 插件、系统引导、工具注册和批量调用、多轮相册、组合回答、关闭、卸载通过。事件和用户回答由脚本提供。测试识别并修复了 JSON 输出中 undefined 字段被拒绝的问题。|
|离线页面|Python Playwright + Chromium 156，test-ui.py 通过。由于环境限制 file://，将完整 demo.html 注入浏览器，测试点击、字号、简化、确认、暂缓、自由修改、导出和 375px 宽度。|
|构建与打包|node build-demo.js 可复现 demo.html。npm pack 干跑与实际打包，检查五个模块、ESM 入口、补丁、示例和白名单。|
|未执行|本环境没有 DSH Desktop GUI，未实测 Desktop 安装、桌面弹窗、Windows/macOS 或真实模型选题。无独立业务产物通道，自动核对仅测试受控回调与缺证据退回。未向 npm 发布。|

## 可复现步骤

从源码目录运行 npm test（现有 CI 直接执行 node --test test.js，也会引入 next.test.js）。npm 包是运行目录，开发测试请使用源码。构建页面后使用 git diff --exit-code -- demo.html 检查一致性。

将 DSH_SDK 设为已安装的 node_modules/@deepseek-ai 绝对目录，执行 node sdk-test.mjs 和 node runtime-test.mjs。需要 cordis 4.2.x 以及同版的 dsh-session-data-persisted、dsh-session-projection、dsh-system-prompt、dsh-tools、dsh-user-questions、dsh-tool-registry-native、dsh-agent。它们只用于测试，不能打进插件。浏览器验证另需 Python Playwright 及 Chromium，运行 python test-ui.py。

## 核心回归及边界

- 相册四轮先全留、再按地点，唯一结果为按地点全留。改成过长的按天标签，本轮仅按天全留，后续两轮均无旧地点。已改正旧版断言。暂缓和取消仍保留原决定。
- 以完整历史矩阵为准。旧版第九维用例只提交单一新场景，现改为在存储层直接验证八个槽位及替换，另测缺少映射时不输出全局结论。
- v1 与 v2 枚举不同选择次序及重排；目录增删、同 ID 新含义、版本失效、依赖、超时晚到、原生撤销、组合确认、假设隔离、三态核对都在 next.test.js。
- 当前没有在这些检查中发现尚未修复的 P0/P1。该结论仅适用于已测范围。自然语言含义、目标拆分和真实交付物仍需主 Agent 与用户核对。跨会话、缺映射、没有证据或过期状态不能用于承诺完成。
