import { affected } from './continuity.js'
import { randomUUID } from 'node:crypto'

const taskLimit = 4
const decisionLimit = 8
const labelLimit = 80
const idPattern = /^[a-f0-9-]{36}$/
const dimensionPattern = /^[a-z][a-z0-9_]{0,30}$/
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

export function parseFlow(flow) {
  if (flow === undefined) return null
  if (!record(flow) || !['start', 'continue', 'close'].includes(flow.action)) throw Error('任务选项无效')
  const fields =
    flow.action === 'start'
      ? ['action']
      : flow.action === 'close'
        ? ['action', 'taskId']
        : ['action', 'taskId', 'revise', 'baseRev']
  if (Object.keys(flow).some((key) => !fields.includes(key))) throw Error('任务选项里有不认识的内容')
  if (flow.action !== 'start' && (typeof flow.taskId !== 'string' || !idPattern.test(flow.taskId)))
    throw Error('找不到对应的任务')
  if (
    flow.revise !== undefined &&
    (typeof flow.revise !== 'string' || !dimensionPattern.test(flow.revise))
  )
    throw Error('请只指定一个要改的决定')
  if (flow.baseRev !== undefined && !Number.isSafeInteger(flow.baseRev)) throw Error('版本无效')
  return flow
}

// The same session object is required for reads, writes and closure. No timers,
// disk writes or global injection; previous choices never grant authorization.
export function createDecisionStore() {
  const scopes = new WeakMap()
  return {
    get(session, id) {
      return scopes.get(session)?.get(id)
    },
    open(session, goal, label, schema) {
      if (label.trim().length > labelLimit) return null
      let tasks = scopes.get(session)
      if (!tasks) scopes.set(session, (tasks = new Map()))
      if (tasks.size >= taskLimit) return null
      const task = {
        id: randomUUID(),
        schema,
        goal: goal.trim(),
        entries: new Map(),
        rev: 0,
        history: [],
      }
      tasks.set(task.id, task)
      return task
    },
    close(session, id) {
      return scopes.get(session)?.delete(id) ?? false
    },
    view(task) {
      const choices = [...task.entries.values()].filter(active).map(({ id, label }) => ({ id, label }))
      return { taskId: task.id, rev: task.rev, choices }
    },
  }
}
export const active = (e) => e.state === 'confirmed'

/** @typedef {'pending'|'invalidated'|'unsaved'|'confirmed'} State */
/** Only called after a live native reply. No await between retirement and replacement.
 * @param {any} task
 * @param {any} row
 * @param {State} state
 * @param {any} turn
 * @param {any} [option]
 * @param {string} [catalog]
 */
export function transition(task, row, state, turn, option, catalog) {
  const { id, deps } = row
  if (task.entries.size >= decisionLimit && !task.entries.has(id)) return false
  const previous = task.entries.get(id)
  const rev = ++task.rev
  const base = { id, deps, rev, turn }
  const changed =
    !previous ||
    previous.optionId !== option?.id ||
    previous.signature !== row.signature ||
    previous.catalog !== catalog
  task.entries.set(id, { ...base, state: 'invalidated' })
  if (changed)
    for (const key of affected(task, id)) {
      const old = task.entries.get(key)
      if (key !== id && active(old))
        task.entries.set(key, {
          id: key,
          deps: old.deps,
          rev,
          turn,
          state: 'pending',
          reason: 'dependency',
        })
    }
  if (task.id !== null && state === 'confirmed' && option.label.trim().length > labelLimit)
    state = 'unsaved'
  const data =
    state === 'confirmed'
      ? {
          optionId: option.id,
          label: option.label.trim(),
          scope: row.question,
          preview: option.preview?.trim(),
          parts: option.parts,
          signature: row.signature,
          catalog,
        }
      : {}
  task.entries.set(id, { ...base, state, ...data })
  task.history.push({
    id,
    rev,
    event:
      previous && active(previous) && changed
        ? state === 'confirmed'
          ? 'changedMind'
          : 'retired'
        : 'record',
    previous: previous?.rev,
    state,
    retired: !!previous && changed,
  })
  if (task.history.length > 16) task.history.shift()
  return state === 'confirmed'
}
