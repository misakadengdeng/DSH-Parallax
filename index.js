import { review } from './core.js'
import { createDecisionStore, parseFlow } from './decisions.js'
export const name = 'parallax'
export const inject = ['tools','userQuestions','systemPrompt']

const guidance = '明确的请求直接做，小而可改的差别可以先给小样。只有不同理解会明显改变结果且不能从现有信息判断时才使用 parallax_review。用日常例子和简短小样，不让用户学术语。多步任务只在同一目标下沿用 taskId。用户只改一处时保留其他决定；用户拿不准时，给一小段容易改的草稿，不替用户拍板。选项、样例和草案不是执行授权。'
const flowGuide = '多步任务可在原有 payload 增加 flow:{action:"start"}；选完从 continuity.taskId 获得编号。继续同一任务时，用相同 goal 和稳定的 case.id，传 flow:{action:"continue",taskId}；已选过的项目不再问。只有用户明确要改某一项时才加 revise:"该项的case.id"，只复问这一项。用户明确说这件事结束或不做了才传仅含 flow:{action:"close",taskId}。别把旧 taskId 用到新话题；别向用户复述编号或内部字段。'
const feedbackLimit = 500 // Matches the limit enforced by core.js for a free answer.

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
      const turn=e.seq ?? e.id
      // A position in a snapshot can change when the host trims history.
      if((typeof turn==='number' && Number.isSafeInteger(turn)) ||
        (typeof turn==='string' && turn.length>0)) return turn
      return undefined
    }
  } catch { /* Some hosts don't expose a session log. */ }
}

// Keep the original options inside one invocation. No model-supplied answer.
export function apply(ctx, config={}) {
  const asked = new WeakMap()
  const busy = new WeakSet()
  const decisions = createDecisionStore()
  if(config.guide !== false && ctx.systemPrompt){
    ctx.systemPrompt.context({name:'parallax:guide',order:450,text:guidance})
  }
  ctx.tools.register({
    name:'parallax_review',
    description:'当一句模糊愿望有几种做法、结果差别大时，先构造2到5种合理方案和具体生活场景。此工具会直接向用户问一个问题，勿重复提问。明确任务直接做。payload 为 JSON 字符串，例如 {"goal":"整理相册","plans":["全留","精选"],"cases":[{"id":"group","question":"三张相似合照，分享时想放几张？","risk":1,"options":[{"label":"全放","rule":"这组三张都放"},{"label":"只放一张","rule":"这组仅放一张"}],"outcomes":[0,1]}]}。每个场景对每个方案依次给出选项序号，从0开始。risk 0小事 1一般 2重大。每个选项可加 preview 字段展示140字内的实际样稿或假设效果，问题写后果，选项用人话。仅提出偏好，不获取授权。只给用户看实际样品或简短下一步，不复述内部字段。reframe 按原话调整，defer 暂停相关决策。',
    parameters:{type:'object',properties:{payload:{type:'string',description:'含 goal, plans, cases 的 JSON。'+(config.continuity===false?'':flowGuide)}},required:['payload'],additionalProperties:false},
    output:{schema:{},render:(_args,value)=>[{type:'text',text:JSON.stringify(value)}]},
    async execute({payload},exec={}) {
      const stop=(reason,next='本轮不再追问，不猜测答案。只推进与该选择无关的工作。')=>
        ({status:'defer',authorized:false,reason,next})
      let task,first,flow,current
      const session=exec.agent?.session
      try {
        if(typeof payload!=='string'||payload.length>32000) throw Error('输入无效或超限')
        task=JSON.parse(payload)
        if(task===null || typeof task!=='object' || Array.isArray(task) || Object.keys(task).some(k=>!['goal','plans','cases','flow'].includes(k))) throw Error('输入内容不对，不能代替用户回答')
        flow=parseFlow(task.flow)
        if(flow && config.continuity===false)return stop('这次不保留已选的内容')
        if(flow?.action==='close'){
          if(Object.keys(task).length!==1)throw Error('结束任务时不用提交新问题')
          if(exec.signal?.aborted || latestTurn(session)===undefined || busy.has(session))return stop('这次先不结束任务')
          if(!decisions.close(session,flow.taskId))return stop('这件事已结束，或不在当前对话')
          return {status:'closed',authorized:false,next:'这件事已收尾。新话题不使用这份选择。'}
        }
        first=review(task)
        for(const c of task.cases) for(const o of c.options){
          if(o.preview!==undefined && (typeof o.preview!=='string'||o.preview.length>140))
            throw Error('样例预览请控制在140字内')
        }
        if(flow?.action==='continue'){
          if(exec.signal?.aborted || latestTurn(session)===undefined)return stop('现在无法确认是哪一条消息，先不接续旧选择')
          current=decisions.get(session,flow.taskId)
          if(!current || current.goal!==task.goal.trim())return stop('没有找到这件事，先不套用以前的选择')
          if(flow.revise!==undefined && (!current.choices.has(flow.revise) || !task.cases.some(c=>c.id===flow.revise)))return stop('没有找到要改的那一项')
          task={...task,cases:task.cases.filter(c=>flow.revise===undefined ? !current.choices.has(c.id) : c.id===flow.revise)}
          first=review(task)
        }
      } catch(e){return {status:'invalid',message:e.message,authorized:false}}
      if(first.status!=='ask'){
        if(!current)return first
        return {...first,continuity:decisions.view(current),next:'保留其他已选内容。还有没定的地方，可以先给一小段可改的草稿。'}
      }
      const {id,question,choices}=first.card
      const [other,later]=choices.slice(-2)
      if(exec.signal?.aborted)return stop('已取消')
      const turn=latestTurn(session)
      if(turn===undefined)return stop('现在无法确认是哪一条消息，先不弹选择框')
      if(busy.has(session))return stop('同一会话已有问题等待回答')
      if(asked.get(session)===turn)return stop('这条消息已经问过了')
      busy.add(session)
      asked.set(session,turn)
      try {
        const options=task.cases.find(c=>c.id===id).options.map(({label,preview})=>
          preview?.trim()?{label,description:preview.trim()}:{label})
        options.push({label:later})
        const {answers}=await ctx.userQuestions.ask({
          agent:exec.agent,signal:exec.signal,
          questions:[{id,header:'看看这个例子',question,options,multiSelect:false}]
        })
        if(latestTurn(session)!==turn)return stop('现在无法确认这还是原来的问题，先不使用旧回答')
        if(exec.signal?.aborted || answers?.length!==1 || answers[0]?.id!==id)return stop('未取得有效回答')
        const {selected,custom}=answers[0]
        if(!Array.isArray(selected))return stop('选项格式不符')
        if(custom!=null && typeof custom!=='string')return stop('没能读到你的补充')
        const text=custom?.trim()
        if(text && !selected.length){
          if(text.length>feedbackLimit)return stop('这段补充太长，我先不按半段话改',
            '这轮不再弹卡。你可以在聊天里用一句话说最想改的那一点。')
          return review({...task,reply:{id,choice:other,text}})
        }
        if(text || selected.length!==1 || selected[0]===other || !choices.includes(selected[0]))return stop('回答不明确')
        if(selected[0]===later)return stop('用户暂时拿不准','先给一小段随时能改的草稿。把还没定的地方留着，不替用户选，也不要再弹卡。')
        const draft=review({...task,reply:{id,choice:selected[0]}})
        let continuity
        if(flow){
          if(!current)current=decisions.open(session,task.goal,draft.selected)
          const saved=current ? decisions.save(current,id,draft.selected) : false
          continuity=current ? {...decisions.view(current),saved} : {saved:false}
        }
        return {...draft,selectedExample:options.find(o=>o.label===draft.selected)?.description??null,
          ...(continuity ? {continuity} : {}),
          next:continuity?.saved===false
            ? '没有记住这次的选择。眼前的草稿用用户刚选的效果，不要用旧选择盖掉这次的选择。别承诺下次自动保留，也别把选择当成执行许可。请告诉用户：「这次先按你选的做，不过下次可能要你再说一遍。」'
            : '给用户看一小段能改的结果。其他已选内容照旧，不把草案里没展示给用户的细节当成他选过的。完成后与小样对照，有变化就说清楚。'}
      } catch(e){
        if(exec.signal?.aborted || e.code==='ASK_ABORTED')return stop('已取消')
        return stop(e.code || '提问服务不可用')
      } finally { busy.delete(session) }
    }
  })
}


