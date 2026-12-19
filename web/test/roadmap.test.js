import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build,paths} from '../scripts/roadmap.mjs'

test('the public roadmap names no one',()=>{
 for(const text of Object.values(build()))assert.doesNotMatch(text,/etienne(?!0101\/plop\.town)/i)
})

test('ROADMAP.md and both About pages match web/roadmap.json',()=>{
 for(const [path,text] of Object.entries(build()))
  assert.equal(readFileSync(path,'utf8'),text,path+' is out of date: run npm run roadmap in web/')
})

test('every roadmap entry is short, complete and in English',()=>{
 const {items}=JSON.parse(readFileSync(paths.data,'utf8'))
 const ids=new Set()
 for(const i of items){
  assert.ok(!ids.has(i.id),'duplicate id '+i.id);ids.add(i.id)
  assert.ok(['todo','doing','done'].includes(i.status),i.id)
  assert.ok(i.text&&i.text.length<=110,i.id+' needs a short text')
  assert.ok(!/[—–]/.test(i.text),i.id+' uses a dash')
  assert.ok(i.by==null||i.by==='player',i.id+' names someone')
  if(i.status==='done')assert.match(i.done+' '+i.commit,/^\d{4}-\d\d-\d\d [0-9a-f]{7,}$/,i.id)
  else assert.match(i.asked,/^\d{4}-\d\d-\d\d$/,i.id)
 }
})
