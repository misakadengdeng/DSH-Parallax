import { active } from './decisions.js'

/** Compare only explicit, same-scope count bounds. Other wording remains tentative. */
export function relationship(a, b) {
  if (b.correction) return a.origin === 'inferred' ? 'misinterpretation' : 'changedMind'
  if (a.scope !== b.scope || a.dimension !== b.dimension) return 'independent'
  if (!a.confirmed || !b.confirmed) return 'apparent'
  if (
    a.unit === b.unit &&
    Math.max(a.min ?? -Infinity, b.min ?? -Infinity) > Math.min(a.max ?? Infinity, b.max ?? Infinity)
  )
    return 'conflict'
  return 'compatible'
}

// The predicate must be visible in the selected label, never taken from a hidden rule.
function bound(label) {
  const m = /^(.{1,40})(至少|至多)([0-9]{1,8})(个|张|项|人)$/.exec(label)
  if (!m) return
  return {
    scope: m[1],
    dimension: 'count',
    unit: m[4],
    confirmed: true,
    [m[2] === '至少' ? 'min' : 'max']: Number(m[3]),
  }
}
function immutable(x) {
  if (x && typeof x === 'object') {
    Object.values(x).forEach(immutable)
    Object.freeze(x)
  }
  return x
}
export function snapshot(task, full) {
  const requirements = [],
    open = [],
    relations = []
  if (/简洁|简约/.test(full.goal) && /所有功能|全部功能/.test(full.goal)) {
    relations.push({
      kind: 'apparent',
      dimensions: ['视觉风格', '信息覆盖'],
      sample: '减少装饰，按组列出全部功能入口。',
    })
  }
  const entries = [...task.entries.values()]
  for (const e of entries) {
    if (!active(e)) {
      open.push({ id: e.id, state: e.state, reason: e.reason })
      continue
    }
    const condition = bound(e.label)
    for (const prior of requirements) {
      if (!condition || !prior.condition) continue
      const kind = relationship(prior.condition, condition)
      relations.push({ kind, ids: [prior.id, e.id] })
      if (kind === 'conflict') open.push({ id: e.id, reason: 'conflict', with: prior.id })
    }
    requirements.push({
      id: e.id,
      optionId: e.optionId,
      rev: e.rev,
      scope: e.scope,
      statement: e.label,
      parts: e.parts,
      source: { origin: 'nativeChoice', turn: e.turn },
      dependsOn: [...e.deps],
      condition,
      acceptance: e.preview ? e.label + ' · ' + e.preview : e.label,
    })
  }
  for (const c of full.cases)
    if (c.risk && !task.entries.has(c.id) && c.options.length > 1)
      open.push({ id: c.id, state: 'pending' })
  return immutable(
    JSON.parse(
      JSON.stringify({
        taskId: task.id,
        rev: task.rev,
        proposedGoal: task.goal,
        requirements,
        open,
        relations,
        assumptions: full.notes,
        history: task.history.map((x) => ({ ...x })),
        authorized: false,
      }),
    ),
  )
}

/** resolve is a trusted local integration callback, never a tool argument.
 * Exact observations must refer to the same task, revision and artifact.
 */
export function verify(spec, resolve) {
  return spec.requirements.map((r) => {
    let fact
    try {
      fact = resolve?.(spec.taskId, spec.rev, r.id)
    } catch {}
    const blocked = spec.open.some((x) => x.id === r.id || x.with === r.id)
    const usable =
      !blocked &&
      fact?.taskId === spec.taskId &&
      fact.rev === spec.rev &&
      fact.id === r.id &&
      typeof fact.artifact === 'string' &&
      fact.artifact.trim() &&
      fact.complete === true &&
      typeof fact.observed === 'string' &&
      fact.observed.trim()
    return {
      id: r.id,
      expected: r.acceptance,
      check: usable ? (fact.observed === r.acceptance ? 'match' : 'mismatch') : 'unknown',
      ...(usable
        ? { artifact: fact.artifact, observed: fact.observed }
        : { manual: '请对照成品检查：' + r.acceptance }),
      authorized: false,
    }
  })
}
