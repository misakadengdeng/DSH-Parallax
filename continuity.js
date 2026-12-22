import { createHash } from 'node:crypto'
import { review } from './core.js'
export const withdraw = '撤销这一项，先留空'
const digest = (x) => createHash('sha256').update(JSON.stringify(x)).digest('hex')
const valid = (x) => typeof x === 'string' && /^[a-z][a-z0-9_]{0,30}$/.test(x)
function check(ok) {
  if (!ok) throw Error('编号、依赖、小样或假设格式错误')
}
const unique = (xs) => new Set(xs).size === xs.length

/** Validate the full matrix before filtering. v1 derives conservative content identities. */
export function normalize(input) {
  const v2 = input.schemaVersion === 2
  check(v2 || input.schemaVersion === undefined)
  const plans = input.plans.map((p) => (v2 ? p.label : p))
  review({ ...input, plans })
  const planIds = input.plans.map((p) => (v2 ? p.id : digest(p)))
  check(unique(planIds) && unique(plans.map((p) => p.trim())) && (!v2 || planIds.every(valid)))
  const catalog = digest(plans.map((p, i) => [planIds[i], p]).sort())
  const notes = input.assumptions ?? []
  check(
    Array.isArray(notes) &&
      notes.length <= 8 &&
      notes.every(
        (x) =>
          ['inferred', 'hypothesis'].includes(x.origin) &&
          typeof x.text === 'string' &&
          x.text.trim() &&
          x.text.length <= 140,
      ),
  )
  const cases = input.cases.map((c) => {
    const deps = c.dependsOn ?? []
    check(
      Array.isArray(deps) &&
        unique(deps) &&
        deps.every((id) => id !== c.id && input.cases.some((row) => row.id === id)),
    )
    const options = c.options.map((o) => {
      check(
        o.label.trim() !== withdraw &&
          (o.preview === undefined || (typeof o.preview === 'string' && o.preview.length <= 140)),
      )
      if (v2) check(valid(o.id))
      const parts = o.parts ?? []
      check(
        Array.isArray(parts) &&
          parts.length <= 4 &&
          parts.every((part) => typeof part === 'string' && part.trim() && part.length <= 60),
      )
      const preview = [o.preview, ...parts].filter(Boolean).join(' · ')
      check(preview.length <= 140)
      const key = digest([c.question, o.label, preview, o.rule, parts])
      return { label: o.label, rule: o.rule, parts, preview, id: v2 ? o.id : key, key }
    })
    check(unique(options.map((o) => o.id)))
    const mapping = digest(c.outcomes.map((n, i) => [planIds[i], options[n].id, options[n].key]).sort())
    return { ...c, options, deps, signature: digest([mapping, [...deps].sort()]) }
  })
  return {
    schema: input.schemaVersion,
    goal: input.goal,
    plans,
    planIds,
    cases,
    catalog,
    notes: notes.map(({ origin, text }) => ({ origin, text })),
  }
}

export function affected(current, id) {
  const keys = new Set([id])
  if (current)
    for (const _ of current.entries) {
      for (const e of current.entries.values()) if (e.deps.some((k) => keys.has(k))) keys.add(e.id)
    }
  return keys
}

/** Recompute from the complete request, never from the preceding projection. */
export function project(full, current, revise) {
  const suspended = revise ? affected(current, revise) : new Set()
  const rows = new Map(full.cases.map((c) => [c.id, c]))
  if (revise && (!current?.entries.has(revise) || !rows.has(revise)))
    return { problem: 'unknownRevision' }
  let keep = full.plans.map((_, i) => i)
  const fixed = new Set()
  for (const e of current?.entries.values() ?? []) {
    if (e.state !== 'confirmed' || suspended.has(e.id)) continue
    const row = rows.get(e.id)
    if (!row || row.signature !== e.signature || e.catalog !== full.catalog)
      return { problem: 'needMapping', dimension: e.id }
    fixed.add(e.id)
    keep = keep.filter((i) => row.options[row.outcomes[i]].id === e.optionId)
  }
  if (!keep.length) return { problem: 'incompleteCatalog' }
  const cases = full.cases
    .filter((c) => (revise ? c.id === revise : !fixed.has(c.id)))
    .map((c) => {
      const hits = keep.map((i) => c.outcomes[i])
      const visible = c.options.filter((_, i) => hits.includes(i))
      return { ...c, options: visible, outcomes: hits.map((i) => visible.indexOf(c.options[i])) }
    })
  return {
    task: {
      ...full,
      plans: keep.map((i) => full.plans[i]),
      planIds: keep.map((i) => full.planIds[i]),
      cases,
    },
  }
}
