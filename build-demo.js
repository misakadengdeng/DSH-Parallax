import { readFileSync,writeFileSync } from 'node:fs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const html=read('preview.html.in')
  .replace('/*CORE*/',()=>read('core.js').replace('export function review','function review'))
  .replace('/*TASK*/',()=>JSON.stringify(JSON.parse(read('site.json'))).replaceAll('<','\\u003c'))
writeFileSync(new URL('demo.html',import.meta.url),html)
