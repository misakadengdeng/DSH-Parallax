import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {apply} from './index.js'
const sdk=name=>import(pathToFileURL(process.env.DSH_SDK+'/'+name+'/lib/index.js'))
const {Context}=await sdk('cordis')
const {AgentRegistry}=await sdk('dsh-agent')
const {UserQuestionService}=await sdk('dsh-user-questions')
const {defineTool}=await sdk('dsh-tools')
const ctx=new Context()
const agents=new AgentRegistry(ctx)
const service=new UserQuestionService(ctx)
let tool
apply({tools:{register:t=>tool=t},userQuestions:service})
const payload=readFileSync(new URL('site.json',import.meta.url),'utf8')
const normalized=defineTool({...tool,output:{...tool.output,schema:{type:"json"}},parameters:{payload:{type:'string',required:true,description:tool.parameters.properties.payload.description}}})
assert.deepEqual(tool.output.schema,normalized.output.schema)
assert.deepEqual(tool.parameters,{...normalized.parameters,additionalProperties:false})
let seq=0
const agent={id:'parallax-sdk-test',ctx,session:{id:'parallax-sdk-test',header:{origin:'user'},
  snapshotEvents:()=>[{type:'user/message',seq,data:{source:{kind:'user'}}}]}}
const leave=agents.enter(agent)
const run=()=>{
  seq++
  return tool.execute({payload},{agent,signal:new AbortController().signal})
}
assert.equal((await run()).reason,'NO_PROVIDER')
ctx.on('user-questions/request',({questions:[q]})=>({answers:[{id:q.id,selected:[q.options[1].label]}]}))
assert.equal((await run()).selected,'深夜科技')
leave()
console.log('DSH SDK OK')



