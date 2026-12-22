import * as plugin from './index.js'
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const sdk=n=>import(pathToFileURL(process.env.DSH_SDK+'/'+n+'/lib/index.js'))
const {Context}=await sdk('cordis')
const ctx=new Context()
// [安装副本适配 2026-12-15] DSH 0.3.0-rc.1 的 dsh-system-prompt 注入 sessionProjections，
// dsh-session-projection 又注入 sessionData；独立测试进程需先拉起这两层服务，否则 systemPrompt/tools 起不来。
for(const n of ['dsh-session-data-persisted','dsh-session-projection','dsh-system-prompt','dsh-tools','dsh-user-questions']){
  const mod = await sdk(n)
  ctx.plugin(mod.default ?? mod, {})
}
// tool registry 插件导出的是 { apply, inject, name } 命名空间（无 default），用整个模块对象
ctx.plugin(await sdk('dsh-tool-registry-native'), {})
const fork=ctx.plugin(plugin)
const wait=(ms=50)=>new Promise(resolve=>setTimeout(resolve,ms))
// [安装副本适配 2026-12-15] 多服务链在 Electron/asar 下启动慢，等待 300ms（原 50ms）
await wait(300)
const name='parallax_review'
assert.ok(ctx.tools.get(name))
const pack=await ctx.systemPrompt.assemble()
assert.ok(JSON.stringify(pack.contexts).includes('parallax:guide'))
assert.ok(JSON.stringify(pack.tools).includes(name))
const payload=readFileSync(new URL('family.json',import.meta.url),'utf8')
let asked=0,seq=1,custom
ctx.on('user-questions/request',({questions:[q]})=>{
  asked++
  if(q.id==='dinner')assert.ok(q.options[0].description.includes('周日'))
  return {answers:[custom===undefined
    ? {id:q.id,selected:[q.options[0].label]}
    : {id:q.id,selected:[],custom}]}
})
// [安装副本适配 2026-12-15] DSH 0.3.0-rc.1 的 ctx.tools.execute 接受批量 calls，返回 { results: [{callId, result}] }
const {AgentRegistry}=await sdk('dsh-agent')
const agents=ctx.get('agents') ?? new AgentRegistry(ctx)
const agent={id:'parallax-runtime-test',ctx,session:{id:'parallax-runtime-test',header:{origin:'user'},
  snapshotEvents:()=>[{type:'user/message',seq,data:{source:{kind:'user'}}}]}}
const leave=agents.enter(agent)
const dispatch=(id,agent,body=payload)=>ctx.tools.execute({calls:[{id,name,arguments:JSON.stringify({payload:body})}],agent,signal:new AbortController().signal})
const standalone=await dispatch('test-no-agent')
assert.equal(JSON.parse(standalone.results[0].result.content[0].text).status,'defer')
assert.equal(asked,0)
const batch=await dispatch('test-1',agent)
assert.equal(batch.results.length,1)
const result=batch.results[0].result
assert.equal(result.isError,false)
const value=JSON.parse(result.content[0].text)
assert.equal(value.selected,'先看看谁能来')
assert.equal(value.authorized,false)
assert.equal(asked,1)
assert.equal(value.status,'draft')
const repeated=await dispatch('test-2',agent)
assert.equal(JSON.parse(repeated.results[0].result.content[0].text).status,'defer')
assert.equal(asked,1)
seq++
custom='字'.repeat(500)+'不要丢了末尾'
const longAnswer=await dispatch('test-3',agent)
const longResult=longAnswer.results[0].result.content[0].text
assert.equal(JSON.parse(longResult).status,'defer')
assert.match(JSON.parse(longResult).next,/一句话.*最想改/)
assert.doesNotMatch(longResult,/不要丢了末尾/)
assert.equal(asked,2)
const decode=batch=>JSON.parse(batch.results[0].result.content[0].text)
seq++
custom=undefined
const firstChoice=decode(await dispatch('test-flow-start',agent,JSON.stringify({...JSON.parse(payload),flow:{action:'start'}})))
assert.equal(firstChoice.status,'draft')
const {taskId}=firstChoice.continuity
seq++
const nextChoice=decode(await dispatch('test-flow-hold',agent,JSON.stringify({...JSON.parse(payload),flow:{action:'continue',taskId}})))
assert.equal(nextChoice.status,'skip')
assert.equal(nextChoice.continuity.choices[0].label,'先看看谁能来')
assert.equal(asked,3)
assert.equal(decode(await dispatch('test-flow-end',agent,JSON.stringify({flow:{action:'close',taskId}}))).status,'closed')
const oldChoice=decode(await dispatch('test-flow-closed',agent,JSON.stringify({...JSON.parse(payload),flow:{action:'continue',taskId}})))
assert.equal(oldChoice.status,'defer')
assert.equal(oldChoice.continuity,undefined)
seq++
const tooLong=JSON.parse(payload)
tooLong.cases[0].options[0].label='长'.repeat(81)
const unsaved=decode(await dispatch('test-flow-unsaved',agent,JSON.stringify({...tooLong,flow:{action:'start'}})))
assert.equal(unsaved.status,'draft')
assert.equal(unsaved.selected,tooLong.cases[0].options[0].label)
assert.deepEqual(unsaved.continuity,{saved:false})
assert.match(unsaved.next,/没有记住这次的选择/)
assert.equal(asked,4)
const album=JSON.parse(readFileSync(new URL('example.json',import.meta.url),'utf8'))
const round=async flow=>{
  seq++
  const r=decode(await dispatch('album-'+seq,agent,JSON.stringify({...album,flow})))
  assert.equal(r.authorized,false)
  return r
}
const first=await round({action:'start'})
const resume=r=>({action:'continue',taskId:r.continuity.taskId,baseRev:r.continuity.rev})
const second=await round(resume(first))
assert.deepEqual(second.remaining,[album.plans[2]])
assert.ok(second.checks.every(c=>c.check==='unknown'))
custom='第一种配色，第二种布局'
const pending=await round({...resume(second),revise:'group'})
assert.equal(pending.status,'reframe')
assert.equal(pending.continuity.choices.length,1)
custom=undefined
album.cases[0].options[0].parts=['米白','双栏']
const combined=await round(resume(pending))
assert.deepEqual(combined.snapshot.requirements.find(r=>r.id==='group').parts,['米白','双栏'])
leave()
await fork.dispose()
await wait()
assert.equal(ctx.tools.get(name),undefined)
assert.ok(!JSON.stringify((await ctx.systemPrompt.assemble()).contexts).includes('parallax:guide'))
console.log('Cordis load / prompt / dispatch / duplicate guard / long answer / continuity / close / unsaved choice / unload OK')

