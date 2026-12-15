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
let asked=0
ctx.on('user-questions/request',({questions:[q]})=>{
  asked++
  assert.ok(q.options[0].description.includes('周日'))
  return {answers:[{id:q.id,selected:[q.options[0].label]}]}
})
// [安装副本适配 2026-12-15] DSH 0.3.0-rc.1 的 ctx.tools.execute 接受批量 calls，返回 { results: [{callId, result}] }
const batch=await ctx.tools.execute({calls:[{id:'test-1',name,arguments:JSON.stringify({payload})}],signal:new AbortController().signal})
assert.equal(batch.results.length,1)
const result=batch.results[0].result
assert.equal(result.isError,false)
const value=JSON.parse(result.content[0].text)
assert.equal(value.selected,'先看看谁能来')
assert.equal(value.authorized,false)
assert.equal(asked,1)
assert.equal(value.status,'draft')
await fork.dispose()
await wait()
assert.equal(ctx.tools.get(name),undefined)
assert.ok(!JSON.stringify((await ctx.systemPrompt.assemble()).contexts).includes('parallax:guide'))
console.log('Cordis load / prompt / dispatch / simulated answer / unload OK')

