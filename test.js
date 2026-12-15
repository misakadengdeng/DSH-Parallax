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

function toolWith(ask){
 let tool
 apply({tools:{register:t=>{tool=t}},userQuestions:{ask}})
 return (data=task,exec={})=>tool.execute({payload:JSON.stringify(data)},exec)
}
test('只接收原生回答，传递当前 agent 和取消信号',async()=>{
 const agent={},signal=new AbortController().signal
 const run=toolWith(async req=>{
  assert.equal(req.agent,agent)
  assert.equal(req.signal,signal)
  const [q]=req.questions
  return {answers:[{id:q.id,selected:[q.options[0].label]}]}
 })
 assert.equal((await run(task,{agent,signal})).selected,card.choices[0])
 assert.equal((await run({...task,reply:reply(1)})).status,'invalid')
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
