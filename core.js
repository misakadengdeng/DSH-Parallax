// The caller owns task state. No model, storage, tools or side effects.
function requireValue(ok, message) {
  if (!ok) throw new Error(message)
}
const valid = x => typeof x === 'string' && x.trim().length && x.length <= 500
const allowed = (x, min, max) => Array.isArray(x) && x.length >= min && x.length <= max
export function review(input) {
  const {goal, plans, cases, reply, evidence = {}} = input
  requireValue(valid(goal) && allowed(plans,1,5) && plans.every(valid) &&
    new Set(plans).size === plans.length, '目标或候选方案无效')
  requireValue(allowed(cases,0,8) && evidence && typeof evidence === 'object' &&
    !Array.isArray(evidence), '样例或证据无效')
  const ids = new Set()
  const ranked = []
  for (const item of cases) {
    const {id, question, risk, outcomes, options} = item
    requireValue(valid(id) && /^[a-z][a-z0-9_]{0,30}$/.test(id) && !ids.has(id)
      && valid(question) && [0,1,2].includes(risk), '样例编号、问题或影响等级错误')
    ids.add(id)
    requireValue(allowed(options,1,5) && options.every(o => valid(o.label) && valid(o.rule))
      && options.every(o=>!['撤销这一项，先留空','都不合适，我自己说','暂时拿不准'].includes(o.label.trim()))
      && new Set(options.map(o=>o.label.trim())).size === options.length, '选项重复、使用保留选项或缺少规则')
    requireValue(allowed(outcomes,plans.length,plans.length) &&
      outcomes.every(i=>Number.isInteger(i) && i>=0 && i<options.length)
      && new Set(outcomes).size === options.length, '每个方案要对应一个结果，每个选项都应有方案支持')
    if (options.length === 1 || risk === 0) continue
    const bits = options.reduce((sum,_,i)=>{
      const p = outcomes.filter(n=>n===i).length / plans.length
      return sum - p * Math.log2(p)
    },0)
    ranked.push({item,bits})
  }
  ranked.sort((a,b)=>b.item.risk-a.item.risk || b.bits-a.bits)
  const base = {goal, authorized:false, scope:'仅当前任务，供用户核对，不授予执行权限'}
  if (!ranked.length) {
    requireValue(reply == null,'当前无待回答问题')
    return {...base,status:'skip',reason:'给定样例中没有重要分歧，未验证意图是否完整'}
  }
  const {item,bits} = ranked[0]
  const choices = [...item.options.map(o=>o.label),'都不合适，我自己说','暂时拿不准']
  const card = {id:item.id, question:item.question, choices, bits:+bits.toFixed(3)}
  if (reply == null) return {...base,status:'ask',card}
  const {id,choice,text} = reply
  requireValue(id === item.id && choices.includes(choice),'回答与当前问题不匹配')
  const index = choices.indexOf(choice)
  if (index === item.options.length+1) return {...base,status:'defer',card}
  if (index === item.options.length) {
    requireValue(valid(text),'请留下自己的想法')
    return {...base,status:'reframe',feedback:text, next:'根据原话重新拟定候选，勿自动执行'}
  }
  const keep = item.outcomes.flatMap((v,i)=>v===index ? [i] : [])
  const unresolved = cases.filter(c=>c.risk>0 && new Set(keep.map(i=>c.outcomes[i])).size>1)
    .map(c=>c.question)
  const fact = Object.hasOwn(evidence,id) ? evidence[id] : null
  if (fact != null) requireValue(valid(fact.observed) && valid(fact.source),'需要实际结果和来源')
  const check = fact == null ? 'unknown' : fact.observed === choice ? 'match'
    : item.options.some(o=>o.label===fact.observed) ? 'mismatch' : 'unknown'
  return {...base,status:'draft',example:item.question,selected:choice,
    proposedRule:item.options[index].rule, remaining:keep.map(i=>plans[i]), unresolved,
    check,evidence:fact, next:'核对规则与用户原意。只对照该样例，不推断其他偏好。'}
}
