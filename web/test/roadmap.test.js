import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build,paths} from '../scripts/roadmap.mjs'

test('ROADMAP.md and both About pages match web/roadmap.json',()=>{
 for(const [path,text] of Object.entries(build()))
  assert.equal(readFileSync(path,'utf8'),text,path+' is out of date: run npm run roadmap in web/')
})

test('every roadmap entry is complete and bilingual',()=>{
 const {items}=JSON.parse(readFileSync(paths.data,'utf8'))
 const ids=new Set()
 for(const i of items){
  assert.ok(!ids.has(i.id),'duplicate id '+i.id);ids.add(i.id)
  assert.ok(['todo','doing','done'].includes(i.status),i.id)
  assert.ok(i.fr&&i.en&&i.theme&&i.by,i.id)
  assert.ok(!/[—–]/.test(i.fr+i.en+(i.note??'')),i.id+' uses a dash')
  if(i.status==='done')assert.match(i.done+' '+i.commit,/^\d{4}-\d\d-\d\d [0-9a-f]{7,}$/,i.id)
  else assert.match(i.asked,/^\d{4}-\d\d-\d\d$/,i.id)
 }
})
