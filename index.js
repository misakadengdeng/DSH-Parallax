import { review } from './core.js'
export const name = 'parallax'
export const inject = ['tools','userQuestions','systemPrompt']

const guidance = '仅在用户的愿望有多种合理理解、结果差别明显且无法从现有信息确定时，主 Agent 才使用 parallax_review。用一个日常例子对比具体后果，示例标明假设，每轮最多一次。明确请求、可自行查证的事实、用户要求别问时跳过。收到选择后直接展示符合选择的小样；自由回答按原话调整；暂缓时只推进无关部分。不把选项、样例或草案视为授权。'

// Only read event metadata, never copy the message into a system prompt.
function latestTurn(session) {
  try {
    const events = session?.snapshotEvents?.()
    for(let i=(events?.length ?? 0)-1;i>=0;i--){
      const e=events[i]
      if(e.type!=='user/message') continue
      // [安装副本适配 2026-12-15] DSH 0.3.0-rc.1 的 user/message 事件负载在 e.data（旧版在 e.payload）：
      // 原来只读 e.payload 会让 runtime-context/time-context/dsh-world-elsewhere 等注入的
      // user/message 被当成用户消息，latestTurn 的判重基准随之漂移，「每条消息最多问一次」失效。
      const kind=(e.data?.source ?? e.payload?.source)?.kind
      if(kind && kind!=='user') continue
      return e.seq ?? e.id ?? i
    }
  } catch { /* Some hosts don't expose a session log. */ }
}

// Keep the original options inside one invocation. No model-supplied answer.
export function apply(ctx, config={}) {
  const asked = new WeakMap()
  const busy = new WeakSet()
  if(config.guide !== false && ctx.systemPrompt){
    ctx.systemPrompt.context({name:'parallax:guide',order:450,text:guidance})
  }
  ctx.tools.register({
    name:'parallax_review',
    description:'当一句模糊愿望有几种做法、结果差别大时，先构造2到5种合理方案和具体生活场景。此工具会直接向用户问一个问题，勿重复提问。明确任务直接做。payload 为 JSON 字符串，例如 {"goal":"整理相册","plans":["全留","精选"],"cases":[{"id":"group","question":"三张相似合照，分享时想放几张？","risk":1,"options":[{"label":"全放","rule":"这组三张都放"},{"label":"只放一张","rule":"这组仅放一张"}],"outcomes":[0,1]}]}。每个场景对每个方案依次给出选项序号，从0开始。risk 0小事 1一般 2重大。每个选项可加 preview 字段展示140字内的实际样稿或假设效果，问题写后果，选项用人话。仅提出偏好，不获取授权。只给用户看实际样品或简短下一步，不复述内部字段。reframe 按原话调整，defer 暂停相关决策。',
    parameters:{type:'object',properties:{payload:{type:'string',description:'仅含 goal, plans, cases 的 JSON'}},required:['payload'],additionalProperties:false},
    output:{schema:{},render:(_args,value)=>[{type:'text',text:JSON.stringify(value)}]},
    async execute({payload},exec={}) {
      const stop=reason=>({status:'defer',authorized:false,reason,next:'本轮不再追问，不猜测答案。只推进与该选择无关的工作。'})
      let task,first
      try {
        if(typeof payload!=='string'||payload.length>32000) throw Error('输入无效或超限')
        task=JSON.parse(payload)
        if(Object.keys(task).some(k=>!['goal','plans','cases'].includes(k))) throw Error('只接收目标、方案与场景，禁止代答')
        first=review(task)
        for(const c of task.cases) for(const o of c.options){
          if(o.preview!==undefined && (typeof o.preview!=='string'||o.preview.length>140))
            throw Error('样例预览请控制在140字内')
        }
      } catch(e){return {status:'invalid',message:e.message,authorized:false}}
      if(first.status!=='ask')return first
      const {id,question,choices}=first.card
      const [other,later]=choices.slice(-2)
      if(exec.signal?.aborted)return stop('已取消')
      const session=exec.agent?.session
      const key=session ?? exec.agent
      const owner=key && typeof key==='object' ? key : null
      const turn=latestTurn(session)
      if(owner){
        if(busy.has(owner))return stop('同一会话已有问题等待回答')
        if(turn!==undefined && asked.get(owner)===turn)return stop('这条消息已经问过了')
        busy.add(owner)
        if(turn!==undefined) asked.set(owner,turn)
      }
      try {
        const options=task.cases.find(c=>c.id===id).options.map(({label,preview})=>
          preview?.trim()?{label,description:preview.trim()}:{label})
        options.push({label:later})
        const {answers}=await ctx.userQuestions.ask({
          agent:exec.agent,signal:exec.signal,
          questions:[{id,header:'看看这个例子',question,options,multiSelect:false}]
        })
        if(turn!==undefined && latestTurn(session)!==turn)return stop('用户已发来新消息，旧回答不再套用')
        if(exec.signal?.aborted || answers?.length!==1 || answers[0]?.id!==id)return stop('未取得有效回答')
        const {selected,custom}=answers[0]
        if(!Array.isArray(selected))return stop('选项格式不符')
        const text=custom?.trim()
        if(text && !selected.length)return text.length<=500 ? review({...task,reply:{id,choice:other,text}}) : {status:'reframe',feedback:text,authorized:false}
        if(text || selected.length!==1 || selected[0]===other || !choices.includes(selected[0]))return stop('回答不明确')
        if(selected[0]===later)return stop('用户暂时拿不准')
        const draft=review({...task,reply:{id,choice:selected[0]}})
        return {...draft,selectedExample:options.find(o=>o.label===draft.selected)?.description??null,
          next:'只按用户实际选中的效果制作可修改的小样。草案中未明示的条件不算已确认。完成后对比样例，有差异要说清。'}
      } catch(e){
        if(exec.signal?.aborted || e.code==='ASK_ABORTED')return stop('已取消')
        return stop(e.code || '提问服务不可用')
      } finally { if(owner)busy.delete(owner) }
    }
  })
}


