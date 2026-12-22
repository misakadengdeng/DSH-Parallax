# DSH-Parallax · 视差 0.5.0-beta.1

[English](README.en.md) · [变更记录](CHANGELOG.md) · [测试说明](TESTING.md)

把已经说出口的愿望变成可以核对的需求。主 Agent 提供有差异的场景和小样，视差选出值得问的一题，记录你看见并选中的内容。执行仍由主 Agent 负责。材料发现属于独立插件 Latent。

## 安装与升级

1. 从 [GitHub 预发布](https://github.com/misakadengdeng/DSH-Parallax/releases/tag/v0.5.0-beta.1) 下载 **dsh-parallax-0.5.0-beta.1.zip**，用同页 SHA256SUMS 比对下载结果。解压，找到直接包含 package.json 和 cordis.patch.yml 的 dsh-parallax 目录。
2. 在 DSH Desktop 的 Plugins → Add plugin 选择该目录，启用并重启。检查工具列表中是否出现 parallax_review。需要 tools、userQuestions、systemPrompt 服务。不要同时加载两个版本。
3. 升级前保留旧目录和配置，停用旧版，再添加新版。内存中的决定不跨重启，请先记录需要保留的选择。回滚时停用新版，重新选择旧目录或 [v0.4.0-alpha.2](https://github.com/misakadengdeng/DSH-Parallax/tree/v0.4.0-alpha.2) 源码目录，重启并检查工具。
4. 手动配置可将目录放在 ~/.dsh/local-plugins/dsh-parallax，在 ~/.dsh/profiles/desktop/package.json 的 dependencies 添加指向该绝对目录的 link: 依赖，在 dsh.profile.bundles 追加 dsh-parallax，在该 profile 的 node_modules 中创建同名目录链接。修改前备份配置。

零新增运行依赖和 API Key。Node 20、22、24 测试的是插件本身。真实 SDK 与工具运行时使用 Node 24、DSH 0.3.0-rc.1 和 rc.4，回答由测试提供。没有做本版 Desktop 安装、模型自主调用或实际外发测试。

## 怎么用

说“帮我整理旅行照片发给家人”。如果 AI 需要澄清，先选“这组三张全放”，再在下一轮选择“按地点”。已经排除的精选方案不应再次出现。直接打开 demo.html 可离线试用主页小样，不会写入 DSH。

- 想改一处时说出是哪一项。修改卡可重新选、撤销或暂缓。仅取消、超时或暂缓保留旧值。明确撤销后想恢复，须重新确认。插件运行时也会识别当前用户单段原文完全等于“撤销「选项完整标签」”或“不要「选项完整标签」”且唯一匹配的情况。其他自然语言由主 Agent 协助核对，不持续监听聊天。
- 两种都不喜欢时可以自填“第一种配色，第二种布局”。主 Agent 展示组合效果，下一条消息再确认。未确认时新解释不会生效。修改卡上的自由补充会暂停该项，不会沿用旧值。
- 选择只代表可见内容。隐藏规则、推测、未展示的小样细节都不算同意。插件不批准执行，不扫描历史材料，不自动发布。

## 配置

在 Cordis 插件配置中设置 guide: false 关闭引导，continuity: false 禁止带 flow 的调用，普通单轮问答仍可使用。timeoutMs 默认 120000，正整数毫秒。每个会话每条消息最多问一次。会话对象变化、重启、卸载或关闭任务会丢失临时决定，不会清除聊天记录。

## 主 Agent 协议

工具唯一参数 payload 为 JSON 字符串。可直接将 example.json、family.json 或 site.json 的内容作为单轮输入。旧版 plans 用不重复字符串。推荐如下 v2 输入。

```json
{
  "schemaVersion": 2,
  "goal": "整理旅行照片",
  "plans": [{"id":"all","label":"全留"},{"id":"pick","label":"精选"}],
  "cases": [{
    "id":"family","risk":2,"question":"三张相似全家福，放几张？",
    "options":[
      {"id":"three","label":"三张全放","rule":"只处理这组三张"},
      {"id":"one","label":"选一张","rule":"等待用户挑选"}
    ],
    "outcomes":[0,1]
  }],
  "flow":{"action":"start"}
}
```

- 每轮提交完整原始矩阵。outcomes 按 plans 顺序填零起始选项下标，所有选项须有支持。1–5 个方案，最多 8 个场景，场景 1–5 个选项。风险 2 先于 1，0 不问，同风险按可行方案的信息熵排序。重排请同步更新下标。
- 继续时仅替换 flow 为 {"action":"continue","taskId":"上次编号","baseRev":1}，版本取上次 continuity.rev，v2 必填。旧协议可省略版本，建议始终传。修改时在 flow 加 revise，值为场景 id。关闭仅提交 {"flow":{"action":"close","taskId":"上次编号"}}。保持 goal、协议版本和稳定 id 不变。编号以小写字母开头，后接小写字母、数字或下划线，最多 31 位。
- dependsOn 是场景的前置场景 id 数组。修改前提会暂停下游决定。组合选项的 parts 为最多四段可见特征，每段最多 60，与 preview 和分隔符合计最多 140。组合在同一选项内确认。assumptions 仅接收最多 8 条带 origin（inferred 或 hypothesis）和 text（最多 140）的解释。它们只随当前请求展示。
- 载荷最多 32000，目标、问题、标签、规则、自填各最多 500，按 JS 字符串长度计。每会话 4 个任务，每任务 8 个决定槽、16 条变动摘要。短标签去首尾空白后最多保存 80。saved=false 时仅使用本次回答做小样，不承诺记住。unsaved 和 invalidated 用 revise 重新确认。自填触发 reframe，保留 taskId 和 pending.order，按原话制作新选项，再由用户选；不要同轮重问。
- 缺少已选映射、方案增删或语义变更会返回 defer / needMapping，无全局 remaining。先恢复完整原矩阵。仅一项发生变化可在用户同意修改后用 revise 确认。多项无法映射时另起任务逐项核对。staleRevision 时丢弃旧快照。不得绕过阻塞直接执行。
- snapshot 中 requirements 只取有效原生选择，含来源、问题范围、版本、依赖和可见验收内容。proposedGoal 与 proposedRule 是候选解释。open、relations、assumptions 单列。未决和冲突项不可直接交付。单轮快照 taskId 为 null。不接受模型提交 reply、evidence 或确认状态。所有结果 authorized=false。
- 数量冲突目前仅识别同对象、同单位、同条件的明确标签，如“首页入口至少10个”和“首页入口至多5个”。简洁与功能完整可分别处理。候选不足不证明用户自相矛盾。不能判断时要人工核对。
- checks 默认 unknown，附手工核对提示。DSH 没有在这里假设任何产物 API。自建 JS 集成可由可信宿主在 apply 配置中提供同步 resolveEvidence(taskId,rev,id)，返回同 taskId、rev、id、非空 artifact、complete:true 和已独立读取的精确规范值 observed。仅适用于能用字符串精确比较的验收项。缺失、过期、冲突或不完整时 unknown；不要把模型自述接入该回调。回调不能通过工具载荷提供。

开发验证见 [TESTING.md](TESTING.md)。MIT。
