import test from 'node:test'
import assert from 'node:assert/strict'
import {C,ids} from '../src/land.js'
import {architecture,nordicPaint,nordicPaints} from '../src/architecture.js'

const red=([r,g,b])=>r>.45&&g<.3&&b<.25
const rgb=hex=>[(hex>>16&255)/255,(hex>>8&255)/255,(hex&255)/255]

test('Nordic houses are painted in several colours, with Falun red the most common',()=>{
 const counts=new Map()
 for(let lead=0;lead<6000;lead++){const p=nordicPaint(lead);counts.set(p,(counts.get(p)??0)+1)}
 assert.equal(counts.size,nordicPaints.length)
 const reds=[...counts].filter(([p])=>red(rgb(p[0]))).reduce((a,[,n])=>a+n,0)
 assert.ok(reds/6000>.5&&reds/6000<.65)
})

test('each Nordic home keeps one paint across its walls',()=>{
 const tones=new Set()
 for(let i=C;i<C+30;i++){
  const parts=[],height=new Float32Array(ids.length)
  const geo=architecture({style:'red',cells:{[i]:{id:'home',h:2}}},height,(...a)=>parts.push(a),(...a)=>parts.push([0,...a]))
  const walls=parts.filter(a=>a[0]===15&&a[4]===1&&a[5]===.426).map(a=>a[7])
  assert.ok(walls.length>=2)
  assert.equal(new Set(walls).size,1)
  const [r,g,b]=rgb(walls[0]),[R,G,B]=rgb(nordicPaint(i)[0])
  assert.ok(Math.abs(r-R)<.06&&Math.abs(g-G)<.06&&Math.abs(b-B)<.06)
  tones.add(nordicPaint(i))
  geo.dispose()
 }
 assert.ok(tones.size>=5)
})
