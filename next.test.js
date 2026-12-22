import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { apply } from './index.js'
import { normalize, project, withdraw } from './continuity.js'
import { verify, relationship } from './intent.js'

const album = () => JSON.parse(readFileSync(new URL('example.json', import.meta.url), 'utf8'))
const start = { action: 'start' }
function harness(config = {}) {
  let tool,
    seq = 0,
    answer,
    asked = 0
  const session = {
    snapshotEvents: () => [{ type: 'user/message', seq, data: { source: { kind: 'user' } } }],
  }
  apply(
    {
      tools: { register: (t) => (tool = t) },
      userQuestions: {
        ask: async (req) => {
          asked++
          const q = req.questions[0]
          if (typeof answer === 'function') return answer(req)
          const a =
            typeof answer === 'string'
              ? { custom: answer, selected: [] }
              : { selected: [q.options.at(answer).label] }
          return { answers: [{ id: q.id, ...a }] }
        },
      },
    },
    config,
  )
  return {
    get asked() {
      return asked
    },
    async run(data, flow = start, pick = 0, signal) {
      seq++
      answer = pick
      const result = await tool.execute(
        { payload: JSON.stringify({ ...data, flow }) },
        { agent: { session }, signal },
      )
      assert.equal(result.authorized, false)
      assert.deepEqual(JSON.parse(JSON.stringify(result)), result)
      return result
    },
  }
}
const cont = (r, revise) => ({
  action: 'continue',
  taskId: r.continuity.taskId,
  baseRev: r.continuity.rev,
  revise,
})
function v2() {
  const d = album()
  d.schemaVersion = 2
  d.plans = d.plans.map((label, i) => ({ label, id: 'p' + i }))
  for (const c of d.cases) c.options.forEach((o, i) => (o.id = 'o' + i))
  return d
}

test('四轮回归：全留、地点、按天超限、旧地点永不复活', async () => {
  const h = harness(),
    d = album(),
    g = d.cases[0]
  const a = await h.run(d)
  const b = await h.run(d, cont(a))
  assert.deepEqual(b.remaining, [d.plans[2]])
  g.options.reverse()
  g.outcomes = g.outcomes.map((i) => 1 - i)
  g.options[0].label = '按天看' + '乙'.repeat(78)
  const c = await h.run(d, cont(b, 'group'))
  assert.deepEqual(c.remaining, [d.plans[0]])
  assert.equal(c.continuity.saved, false)
  for (let i = 0; i < 2; i++) {
    const f = await h.run(d, cont(c))
    assert.equal(f.status, 'defer')
    assert.deepEqual(
      f.continuity.choices.map((x) => x.id),
      ['family'],
    )
    assert.equal(f.snapshot.open[0].state, 'unsaved')
  }
  assert.equal(h.asked, 3)
})
for (const v of [album, v2])
  test(v.name + ' 全组合、提问顺序、方案与选项重排', async () => {
    for (const swap of [true, false])
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const h = harness(),
            d = v()
          if (swap) d.cases.reverse().forEach((c, k) => (c.risk = k + 1))
          const a = await h.run(d, start, i)
          d.plans.reverse()
          for (const c of d.cases) {
            c.options.reverse()
            c.outcomes = c.outcomes.reverse().map((n) => 1 - n)
          }
          const b = await h.run(d, cont(a), 1 - j)
          assert.deepEqual(b.remaining, [
            album().plans[(swap ? i : j) === 0 ? 2 + (swap ? j : i) : swap ? j : i],
          ])
          assert.ok(a.remaining.includes(b.remaining[0]))
          assert.deepEqual((await h.run(d, cont(b))).remaining, b.remaining)
        }
  })
for (const [name, mutate] of Object.entries({
  missing: (d) => d.cases.pop(),
  preview: (d) => (d.cases[1].options[0].preview = '新含义'),
  label: (d) => (d.cases[1].options[0].label = '改名'),
  rule: (d) => (d.cases[1].options[0].rule = '含义变了'),
  optionId: (d) => (d.cases[1].options[0].id = 'other'),
  planId: (d) => (d.plans[1].id = 'other'),
  mapping: (d) => d.cases[1].outcomes.reverse(),
  added: (d) => {
    d.plans.push({ id: 'extra', label: '额外' })
    for (const c of d.cases) c.outcomes.push(0)
  },
  removed: (d) => {
    d.plans.pop()
    for (const c of d.cases) c.outcomes.pop()
  },
}))
  test('禁止静默复用 ' + name, async () => {
    const h = harness(),
      d = v2(),
      a = await h.run(d)
    mutate(d)
    const b = await h.run(d, cont(a))
    assert.equal(b.reason, 'needMapping')
    assert.equal(b.remaining, undefined)
    assert.equal(h.asked, 1)
  })

test('更改已展示的含义需要一次新的用户确认', async () => {
  const h = harness(),
    d = v2(),
    a = await h.run(d)
  d.cases[1].options[0].preview = '这次只放三张'
  assert.equal((await h.run(d, cont(a))).reason, 'needMapping')
  const b = await h.run(d, cont(a, 'family'))
  assert.equal(b.selectedExample, '这次只放三张')
  assert.equal(b.snapshot.rev, 2)
  assert.equal((await h.run(d, cont(a))).reason, 'staleRevision')
  assert.ok(Object.isFrozen(b.snapshot.requirements[0]))
})
test('撤销后必须重新确认；暂缓不改变当前版本', async () => {
  const h = harness(),
    d = album(),
    a = await h.run(d)
  const paused = await h.run(d, cont(a, 'family'), -1)
  assert.equal(paused.status, 'defer')
  const b = await h.run(d, cont(a, 'family'), -2)
  assert.equal(b.reason, 'withdrawn')
  assert.equal(b.snapshot.open[0].state, 'invalidated')
  assert.equal((await h.run(d, cont(b))).status, 'defer')
  const c = await h.run(d, cont(b, 'family'))
  assert.equal(c.snapshot.requirements[0].rev, 3)
})
test('原生自填保留上下文，重组后仅保存真实选择的可见特征', async () => {
  const h = harness(),
    d = v2(),
    a = await h.run(d)
  const b = await h.run(d, cont(a), '第一种的配色，第二种的布局')
  assert.equal(b.pending.origin, 'userText')
  assert.equal(b.continuity.taskId, a.continuity.taskId)
  assert.deepEqual(b.continuity.choices, a.continuity.choices)
  d.cases[0].options[0].parts = ['米白', '双栏']
  const c = await h.run(d, cont(b))
  assert.deepEqual(c.snapshot.requirements[1].parts, ['米白', '双栏'])
  assert.equal(c.snapshot.requirements[1].source.origin, 'nativeChoice')
})
test('依赖变化只冻结下游，重新计算所有可达方案', async () => {
  const h = harness(),
    d = album()
  d.cases[0].dependsOn = ['family']
  const a = await h.run(d),
    b = await h.run(d, cont(a)),
    c = await h.run(d, cont(b, 'family'), 1)
  assert.deepEqual(c.remaining, [d.plans[1], d.plans[3]])
  assert.equal(c.snapshot.open[0].reason, 'dependency')
  assert.equal(c.snapshot.requirements.length, 1)
})
test('推测不进入已确认要求，简洁与全量入口不自动冲突', async () => {
  const h = harness(),
    d = album()
  d.goal = '简洁但要展示所有功能'
  d.assumptions = [{ origin: 'inferred', text: '只要三个入口', confirmed: true }]
  const a = await h.run(d)
  assert.equal(a.snapshot.relations[0].kind, 'apparent')
  assert.deepEqual(a.snapshot.assumptions, [{ origin: 'inferred', text: '只要三个入口' }])
  assert.equal(a.snapshot.requirements.length, 1)
  for (const k of ['confirmed', 'evidence', 'reply', 'authorized'])
    assert.equal((await h.run({ ...d, [k]: true })).status, 'invalid')
})
test('同对象上下界冲突阻塞交付；不同维度和纠正推测分别处理', async () => {
  const h = harness(),
    d = album()
  d.cases[0].options[0].label = '首页入口至少10个'
  d.cases[1].options[0].label = '首页入口至多5个'
  const a = await h.run(d),
    b = await h.run(d, cont(a))
  assert.equal(b.reason, 'conflict')
  assert.equal(b.remaining, undefined)
  assert.equal(relationship({ dimension: 'style' }, { dimension: 'content' }), 'independent')
  assert.equal(relationship({ origin: 'inferred' }, { correction: true }), 'misinterpretation')
  assert.equal(relationship({ origin: 'nativeChoice' }, { correction: true }), 'changedMind')
})
test('候选不足不等于用户矛盾', () => {
  const full = normalize(album())
  const entries = new Map(
    full.cases.map((c) => [
      c.id,
      {
        state: 'confirmed',
        id: c.id,
        signature: c.signature,
        catalog: full.catalog,
        optionId: c.options[0].id,
      },
    ]),
  )
  full.cases[0].outcomes = [1, 0, 1, 0]
  assert.equal(project(full, { entries }).problem, 'incompleteCatalog')
})
test('独立核对：准确、反例、缺失、旧版本和缺少产物', async () => {
  const h = harness(),
    d = album(),
    { snapshot: s } = await h.run(d)
  const r = s.requirements[0]
  const fact = {
    id: r.id,
    taskId: s.taskId,
    rev: s.rev,
    artifact: 'export:1',
    complete: true,
    observed: r.acceptance,
  }
  for (const [extra, expected] of [
    [{}, 'match'],
    [{ observed: '其他' }, 'mismatch'],
    [{ rev: 0 }, 'unknown'],
    [{ artifact: '' }, 'unknown'],
    [{ complete: false }, 'unknown'],
  ]) {
    assert.equal(verify(s, () => ({ ...fact, ...extra }))[0].check, expected)
  }
  assert.ok(verify(s)[0].manual)
})
test('超时和取消后迟到回复不写入，不覆盖已有决定', async () => {
  const h = harness({ timeoutMs: 30 }),
    d = album(),
    a = await h.run(d)
  for (const abort of [false, true]) {
    const ac = new AbortController()
    let late
    const result = h.run(
      d,
      cont(a, 'family'),
      () =>
        new Promise((resolve) => {
          late = resolve
        }),
      ac.signal,
    )
    if (abort) ac.abort()
    assert.equal((await result).reason, abort ? '已取消' : 'timeout')
    late({ answers: [{ id: 'family', selected: [withdraw] }] })
  }
  assert.deepEqual((await h.run(d, cont(a))).remaining, [d.plans[2]])
})
test('新协议拒绝重复 ID、超限特征与载荷，保留自填初始任务', async () => {
  const h = harness(),
    d = v2()
  const a = await h.run(d, start, '两个都不喜欢')
  assert.equal(a.snapshot.requirements.length, 0)
  assert.equal(a.snapshot.open[0].state, 'pending')
  d.cases[0].options[0].parts = ['甲'.repeat(61)]
  assert.equal((await h.run(d)).status, 'invalid')
  delete d.cases[0].options[0].parts
  d.plans[1].id = d.plans[0].id
  assert.equal((await h.run(d)).status, 'invalid')
  assert.equal((await h.run({ ...album(), goal: 'x'.repeat(32001) })).status, 'invalid')
})

test('当前真实消息明确撤销，不依赖模型解释，旧版本也不得恢复', async () => {
  const d = album()
  let seq = 1,
    text = '整理照片',
    tool
  const agent = {
    session: {
      snapshotEvents: () => [
        {
          seq,
          type: 'user/message',
          data: { source: { kind: 'user' }, content: [{ type: 'text', text }] },
        },
      ],
    },
  }
  apply({
    tools: { register: (t) => (tool = t) },
    userQuestions: {
      ask: async ({ questions: [q] }) => ({ answers: [{ id: q.id, selected: [q.options[0].label] }] }),
    },
  })
  const run = (flow) => tool.execute({ payload: JSON.stringify({ ...d, flow }) }, { agent })
  const a = await run(start)
  seq++
  text = '撤销「' + a.selected + '」'
  const b = await run(cont(a))
  assert.equal(b.reason, 'withdrawn')
  assert.equal(b.continuity.choices.length, 0)
  seq++
  assert.equal((await run(cont(a))).reason, 'staleRevision')
})
test('单轮快照没有持久任务，模型规则不能充当验收条件', async () => {
  const h = harness({ continuity: false }),
    d = album()
  const r = await h.run(d, { action: 'start' })
  assert.equal(r.status, 'defer')
  let tool
  apply(
    {
      tools: { register: (t) => (tool = t) },
      userQuestions: {
        ask: ({ questions: [q] }) => ({ answers: [{ id: q.id, selected: [q.options[0].label] }] }),
      },
    },
    { continuity: false },
  )
  const a = await tool.execute(
    { payload: JSON.stringify(d) },
    { agent: { session: { snapshotEvents: () => [{ type: 'user/message', seq: 1 }] } } },
  )
  assert.equal(a.snapshot.taskId, null)
  assert.equal(a.snapshot.requirements[0].acceptance, a.selected)
  assert.equal(a.checks[0].check, 'unknown')
})
test('32k 载荷边界和打包入口', async () => {
  const body = JSON.stringify(album())
  let tool
  apply({ tools: { register: (t) => (tool = t) }, userQuestions: { ask: () => ({ answers: [] }) } })
  assert.equal((await tool.execute({ payload: body.padEnd(32000) })).status, 'defer')
  assert.equal((await tool.execute({ payload: body.padEnd(32001) })).status, 'invalid')
  const pkg = JSON.parse(readFileSync(new URL('package.json', import.meta.url)))
  for (const file of [
    'index.js',
    'decisions.js',
    'core.js',
    'intent.js',
    'continuity.js',
    pkg.dsh.bundle.patch.slice(2),
  ]) {
    assert.ok(pkg.files.includes(file))
    assert.ok(readFileSync(new URL(file, import.meta.url)).length)
  }
})
