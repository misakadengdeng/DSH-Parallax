import './next.test.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {review} from './core.js'
import {apply} from './index.js'
const read = file => readFileSync(new URL(file,import.meta.url),'utf8')
const task=JSON.parse(read('example.json'))
const {card}=review(task)
const reply=i=>({id:card.id,choice:card.choices[i]})
test('影响优先',()=>assert.equal(card.id,'family'))
test('同等级优先均分',()=>{
 const x=structuredClone(task)
 x.cases[0].risk=2
 x.cases[0].outcomes=[1,0,0,0]
 assert.equal(review(x).card.id,'family')
 assert.equal(card.bits,1)
})
test('没有重要分歧就跳过',()=>assert.equal(review({...task,cases:[]}).status,'skip'))
test('不能把一条回答推广到分组或授权',()=>{
 const d=review({...task,reply:reply(1)})
 assert.deepEqual(d.unresolved,[task.cases[0].question])
 assert.equal(d.remaining.length,2)
 assert.equal(d.authorized,false)
 assert.equal(d.check,'unknown')
})
test('自填与暂缓',()=>{
 assert.equal(review({...task,reply:{...reply(2),text:'只放两张'}}).status,'reframe')
 assert.equal(review({...task,reply:reply(3)}).status,'defer')
})
test('拒绝无关回答和不完整映射',()=>{
 assert.throws(()=>review({...task,reply:{...reply(0),id:'oops'}}))
 assert.throws(()=>review({...task,plans:['一'] }))
})
test('结果匹配、不符、无法核对',()=>{
 for(const [observed,expected] of [[card.choices[0],'match'],[card.choices[1],'mismatch'],['两张','unknown']]){
  assert.equal(review({...task,reply:reply(0),evidence:{family:{observed,source:'模拟'}}}).check,expected)
 }
})

function toolWith(ask,config={}){
 let tool
 apply({tools:{register:t=>{tool=t}},userQuestions:{ask}},config)
 return (data=task,exec=conversation())=>tool.execute({payload:JSON.stringify(data)},exec)
}
test('只接收原生回答，传递当前 agent 和取消信号',async()=>{
 const {agent}=conversation(),signal=new AbortController().signal
 const run=toolWith(async req=>{
  assert.equal(req.agent,agent)
  assert.equal(req.signal.aborted,signal.aborted)
  const [q]=req.questions
  return {answers:[{id:q.id,selected:[q.options[0].label]}]}
 })
 assert.equal((await run(task,{agent,signal})).selected,card.choices[0])
 assert.equal((await run({...task,reply:reply(1)})).status,'invalid')
})
test('过长补充不截断、不回传，提示只说最想改的一点',async()=>{
 const replyWith=text=>toolWith(async()=>({answers:[{id:card.id,selected:[],custom:text}]}))()
 const limit='字'.repeat(500)
 assert.equal((await replyWith(limit)).feedback,limit)
 const long=limit+'末尾才是我想改的'
 const result=await replyWith(long)
 assert.equal(result.status,'defer')
 assert.equal(result.authorized,false)
 assert.equal(result.feedback,undefined)
 assert.doesNotMatch(JSON.stringify(result),/末尾才是我想改的/)
 assert.match(result.next,/一句话.*最想改/)
})
test('原生自由回答重拟和暂缓',async()=>{
 const run=a=>toolWith(async()=>({answers:[{id:card.id,...a}]}))()
 assert.equal((await run({selected:[],custom:'留两张'})).status,'reframe')
 assert.equal((await run({selected:[card.choices.at(-1)]})).status,'defer')
 assert.equal((await run({id:'old',selected:[card.choices[0]]})).status,'defer')
 assert.equal((await run({selected:[]})).status,'defer')
})
test('取消、无服务和低影响均不代答',async()=>{
 let count=0
 const run=toolWith(async()=>{count++;throw Error()})
 assert.equal((await run(task,{signal:AbortSignal.abort()})).status,'defer')
 assert.equal((await run({...task,cases:[]})).status,'skip')
 assert.equal(count,0)
 assert.equal((await run()).status,'defer')
})
test('主页选择、修改、切换、未知输入和重置',()=>{
 class Element{
  children=[]
  append(e){this.children.push(e)}
  replaceChildren(){this.children=[]}
  focus(){}
  querySelector(){return null}
 }
 const root=new Element()
 const document={querySelector:()=>root,createElement:()=>new Element()}
 runInNewContext(read('demo.html').split('<script>')[1].split('</script>')[0],{document,window:{scrollTo(){}}})
 function all(e=root){return [e,...e.children.flatMap(all)]}
 const find=cls=>all().find(e=>e.className===cls)
 const click=s=>all().find(e=>e.onclick&&e.textContent.includes(s)).onclick()
 assert.equal(all().filter(e=>e.className==='card').length,3)
 all().filter(e=>e.className==='card')[1].onclick()
 click('太花了')
 assert.ok(find('page night quiet'))
 click('字大')
 assert.ok(find('page night quiet large'))
 click('换个样式')
 all().filter(e=>e.className==='card')[2].onclick()
 assert.ok(find('page sun quiet large'))
 click('从头开始')
 click('自己说')
 all().find(e=>e.placeholder).value='我不太清楚'
 click('看看效果')
 assert.ok(all().some(e=>e.textContent?.includes('听不懂')))
})

function conversation(){
 const events=[{type:'user/message',seq:1,payload:{source:{kind:'user'}}}]
 return {events,agent:{session:{snapshotEvents:()=>events}}}
}
const chooseFirst=({questions:[q]})=>({answers:[{id:q.id,selected:[q.options[0].label]}]})
test('不能确认是哪条消息时不弹卡；恢复后同一条只弹一次',async()=>{
 let asked=0, ready=false
 const run=toolWith(q=>{asked++;return chooseFirst(q)})
 assert.equal((await run(task,{})).status,'defer')
 const data={source:{kind:'user'}}
 const agent={session:{snapshotEvents:()=>[ready?{type:'user/message',id:'msg-1',data}:{type:'user/message',data}]}}
 assert.equal((await run(task,{agent})).status,'defer')
 assert.equal((await run(task,{agent})).status,'defer')
 assert.equal(asked,0)
 ready=true
 assert.equal((await run(task,{agent})).status,'draft')
 assert.equal((await run(task,{agent})).status,'defer')
 assert.equal(asked,1)
})
test('每条消息一次，工具事件不重置，用户新消息重置',async()=>{
 const run=toolWith(chooseFirst),a=conversation()
 assert.equal((await run(task,a)).status,'draft')
 a.events.push({type:'tool/result',seq:2})
 assert.equal((await run(task,a)).status,'defer')
 a.events.push({type:'user/message',seq:3})
 assert.equal((await run(task,a)).status,'draft')
})
test('同会话并发只弹一次，不同会话各自回答',async()=>{
 const run=toolWith(chooseFirst),a=conversation(),b=conversation()
 const out=await Promise.all([run(task,a),run(task,a),run(task,b)])
 assert.deepEqual(out.map(x=>x.status),['draft','defer','draft'])
})
test('用户改口丢弃旧回答，下一条仍能提问',async()=>{
 const a=conversation()
 let first=true
 const run=toolWith(q=>{
  if(first)a.events.push({type:'user/message',seq:2})
  first=false
  return chooseFirst(q)
 })
 assert.equal((await run(task,a)).status,'defer')
 assert.equal((await run(task,a)).status,'draft')
})
test('样稿只随对应选择返回，不能充当授权',async()=>{
 const run=toolWith(chooseFirst),f=JSON.parse(read('family.json'))
 const draft=await run(f)
 assert.equal(draft.selectedExample,f.cases[0].options[0].preview)
 assert.equal(draft.authorized,false)
 f.cases[0].options[1].preview='x'.repeat(141)
 assert.equal((await run(f)).status,'invalid')
})
test('关闭额外提示仍可使用工具',()=>{
 let tool,guide
 apply({tools:{register:t=>tool=t},systemPrompt:{context:g=>guide=g}},{guide:false})
 assert.equal(guide,undefined)
 assert.equal(tool.name,'parallax_review')
})
// [安装副本适配 2026-12-15] DSH 0.3.0-rc.1 的 user/message 事件负载在 data 里；
// 注入的 runtime-context / time-context / dsh-world-elsewhere 等 user/message 不得被当成用户消息重置判重。
test('0.3.0 事件形状：注入的上下文 user/message 不重置判重',async()=>{
 const events=[{type:'user/message',seq:10,data:{source:{kind:'user'}}}]
 const a={agent:{session:{snapshotEvents:()=>events}}}
 const run=toolWith(chooseFirst)
 assert.equal((await run(task,a)).status,'draft')
 events.push({type:'user/message',seq:11,data:{source:{kind:'time-context'}}})
 assert.equal((await run(task,a)).status,'defer')
 events.push({type:'user/message',seq:12,data:{source:{kind:'dsh-world-elsewhere'}}})
 assert.equal((await run(task,a)).status,'defer')
 events.push({type:'user/message',seq:13,data:{source:{kind:'user'}}})
 assert.equal((await run(task,a)).status,'draft')
})

function flowScenario(){
 const a=conversation()
 const seen=[]
 let pick=0
 const run=toolWith(({questions:[q]})=>{
  seen.push(q.id)
  return {answers:[{id:q.id,selected:[q.options[pick<0?q.options.length-1:pick].label]}]}
 })
 const next=()=>a.events.push({type:'user/message',seq:a.events.length+1,data:{source:{kind:'user'}}})
 const start=()=>run({...task,flow:{action:'start'}},a)
 const cont=(taskId,rest={})=>run({...task,flow:{action:'continue',taskId,...rest}},a)
 const close=taskId=>run({flow:{action:'close',taskId}},a)
 return {a,run,seen,start,cont,close,next,pick:i=>{pick=i}}
}

test('视差接力：已选过的内容不重问，只问下一处不同',async()=>{
 const s=flowScenario()
 const first=await s.start()
 assert.deepEqual(first.continuity.choices,[{id:'family',label:'三张都放，大家自己挑'}])
 assert.equal(Object.hasOwn(first.continuity.choices[0],'rule'),false)
 const id=first.continuity.taskId
 s.next()
 const second=await s.cont(id)
 assert.equal(second.selected,'放在一起，按地点看')
 assert.deepEqual(s.seen,['family','group'])
 s.next()
 const steady=await s.cont(id)
 assert.equal(steady.status,'skip')
 assert.equal(steady.continuity.choices.length,2)
 assert.deepEqual(s.seen,['family','group'])
})

test('改口只开一张指定的卡；暂缓不覆盖之前选的内容',async()=>{
 const s=flowScenario()
 const {continuity:{taskId}}=await s.start()
 s.next()
 await s.cont(taskId)
 s.next()
 s.pick(-1)
 const paused=await s.cont(taskId,{revise:'group'})
 assert.equal(paused.status,'defer')
 assert.match(paused.next,/随时能改的草稿/)
 s.next()
 s.pick(1)
 const revised=await s.cont(taskId,{revise:'group'})
 assert.deepEqual(revised.continuity.choices,[
  {id:'family',label:'三张都放，大家自己挑'},
  {id:'group',label:'分开，按天看'}
 ])
 assert.equal(revised.authorized,false)
})

test('收尾、换话题和换会话，都不会带入老便签',async()=>{
 const s=flowScenario()
 const first=await s.start()
 const {taskId}=first.continuity
 const flow={action:'continue',taskId}
 s.next()
 for(const result of [
  await s.run({...task,goal:'另一件事',flow},s.a),
  await s.run({...task,flow},conversation())
 ]){
  assert.equal(result.status,'defer')
  assert.equal(result.continuity,undefined)
  assert.doesNotMatch(JSON.stringify(result),/三张都放/)
 }
 assert.equal((await s.close(taskId)).status,'closed')
 s.next()
 assert.equal((await s.cont(taskId)).continuity,undefined)
 const unrelated=await s.run({...task,cases:[]},s.a)
 assert.equal(unrelated.status,'skip')
 assert.equal(unrelated.continuity,undefined)
 assert.deepEqual(s.seen,['family'])
})

test('没有真实选择不创建便签，关闭接力后普通提问仍可用',async()=>{
 const s=flowScenario()
 s.pick(-1)
 assert.equal((await s.start()).continuity,undefined)
 const run=toolWith(chooseFirst,{continuity:false})
 const disabled=await run({...task,flow:{action:'start'}})
 assert.equal(disabled.status,'defer')
 assert.equal(disabled.continuity,undefined)
 const regular=await run()
 assert.equal(regular.status,'draft')
 assert.equal(regular.continuity,undefined)
})

test('任务数量有上限，不偷偷挤掉现有便签',async()=>{
 const s=flowScenario()
 const attempts=[]
 for(let i=0;i<5;i++){
  attempts.push(await s.start())
  s.next()
 }
 assert.ok(attempts.slice(0,4).every(t=>t.continuity.saved))
 assert.doesNotMatch(attempts[0].next,/下次可能要你再说一遍/)
 const full=attempts[4]
 assert.deepEqual(full.continuity,{saved:false})
 assertUnsaved(full,'三张都放，大家自己挑')
 const id=attempts[0].continuity.taskId
 assert.equal((await s.cont(id)).continuity.taskId,id)
})

function assertUnsaved(result,label){
 assert.equal(result.status,'draft')
 assert.equal(result.authorized,false)
 assert.equal(result.selected,label)
 assert.equal(result.continuity.saved,false)
 assert.match(result.next,/没有记住这次的选择/)
 assert.match(result.next,/这次先按你选的做，不过下次可能要你再说一遍/)
 assert.doesNotMatch(result.next,/其他已选内容照旧/)
}

test('第九个维度不挤出旧决定，已满仍能替换和失效',async()=>{
 const {createDecisionStore,transition}=await import('./decisions.js')
 const store=createDecisionStore()
 const record=store.open({},'相册','保留')
 const save=(i,label)=>transition(record,{id:'part'+i,deps:[]},'confirmed',i,{id:'yes',label},'catalog')
 for(let i=1;i<=8;i++)assert.ok(save(i,'保留'))
 assert.equal(save(9,'新增'),false)
 assert.equal(store.view(record).choices.length,8)
 assert.equal(save(1,'长'.repeat(81)),false)
 assert.equal(store.view(record).choices.length,7)
 assert.ok(save(1,'重新选择'))
})

test('80 字可以记住，81 字不假装已记住，也不把旧值套到当前草稿',async()=>{
 const s=flowScenario()
 const withLabel=(label,flow)=>s.run({...task,flow,cases:[{...task.cases[0],
  options:[{...task.cases[0].options[0],label},task.cases[0].options[1]]}]},s.a)
 const fit='甲'.repeat(80),oversize='乙'.repeat(81)
 const first=await withLabel(fit,{action:'start'})
 const id=first.continuity.taskId
 assert.equal(first.continuity.saved,true)
 s.next()
 const revision=await withLabel(oversize,{action:'continue',taskId:id,revise:'group'})
 assertUnsaved(revision,oversize)
 assert.match(revision.next,/不要用旧选择盖掉这次的选择/)
 assert.deepEqual(revision.continuity.choices,[])
 s.next()
 const again=await withLabel(fit,{action:"continue",taskId:id})
 assert.deepEqual(again.continuity.choices,[])
 s.next()
 const noTask=await withLabel(oversize,{action:'start'})
 assertUnsaved(noTask,oversize)
 assert.deepEqual(noTask.continuity,{saved:false})
})
