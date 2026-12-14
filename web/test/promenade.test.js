import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,X,Y,shape} from '../src/land.js'
import {initial,build,quoteLine} from '../src/game.js'
import {townMesh} from '../src/mesh.js'
import {crossing,drawDeck} from '../src/waterfront.js'
import {streetGraph,trafficPlan,gatesFor} from '../src/traffic.js'
import {harbour} from '../src/harbour.js'
import {furniture} from '../src/squares.js'
import {berth,wingAt} from '../src/ports.js'

const field={water:Uint8Array.from(ids,i=>X(i)>6+Math.cos(Y(i)*.44)),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
const site=shape(field,initial().rules)
const make=()=>({center:[5,43],site,field,cells:{},stock:[2000,2000,0,0,0],pop:120,gridVersion:3})
const grid=townMesh(make())
const at=(x,z)=>grid.lots[grid.nearest(x,z)]
test('deux clics dans l’eau et en retrait suivent la côte et raccordent les diagonales',()=>{
 const c=make(),g=initial()
 const plan=crossing(c,grid,at(9,-7),at(5,7),'quay')
 assert.ok(plan.count>8,plan.error)
 assert.equal(quoteLine(g,c,'quay',plan,true).error,'')
 const path=Object.keys(plan.patch).map(Number)
 const graph=streetGraph(grid,c.cells)
 assert.equal(new Set(path.map(i=>graph.component.get(i))).size,1)
 const paint=latitude=>{
  const parts=[]
  for(const p of Object.values(c.cells))drawDeck(p,c.cells,()=>0,(...args)=>parts.push(args),latitude)
  assert.ok(parts.flat().every(Number.isFinite))
  return parts.map(p=>p[7])
 }
 assert.ok(paint(50).includes(0x376449))
 assert.ok(!paint(51).includes(0x376449))
 assert.ok(paint(51).includes(0x507842))
 assert.ok(paint(43).includes(0x96522e))
 const again=crossing(c,grid,at(9,-7),at(5,7),'quay')
 assert.ok(again.error)
 assert.equal(build(g,c,path[0],'remove',false,grid),'')
 assert.equal(Object.keys(c.cells).length,0)
})
test('port étendu vers la terre et le long du rivage avec un seul phare',()=>{
 const g=initial(),c=make()
 g.camps.push(c)
 const l=grid.lots.find(p=>Math.abs(p.z)<1&&berth(c,p))
 assert.equal(build(g,c,l.i,'port',false,grid),'')
 const wings=grid.lots.filter(p=>wingAt(c,grid,p,l.i))
 assert.ok(wings.some(p=>p.x<l.x-.5))
 for(const p of wings)assert.equal(build(g,c,p.i,'port',false,grid),'')
 const pieces=[]
 harbour(c,grid,()=>0,(...p)=>pieces.push(p))
 assert.equal(pieces.filter(p=>p[7]===0xffdb78).length,1)
 assert.ok(pieces.flat().every(Number.isFinite))
 assert.equal(wingAt(c,grid,at(-8,0),l.i),null)
})
test('une terrasse se place du côté de la façade sur la place',()=>{
 const l=at(0,0),c=make()
 for(const i of l.corners[0].faces)c.cells[i]={id:'roman',h:1}
 const side=l.neighbors.findIndex(i=>!c.cells[i])
 c.cells[l.neighbors[side]]={id:'restaurant',h:1}
 const tables=furniture(grid,c.cells,l.i).filter(t=>t.dining)
 assert.equal(tables.length,3)
 assert.ok(tables.every(t=>t.side===side))
})
test('un port de grande capacité garde les trajets dans le cycle animé',()=>{
 const g=initial(),c=make(),b=make()
 g.camps=[c,b]
 const l=grid.lots.find(p=>Math.abs(p.z)<1&&berth(c,p))
 for(let n=0;n<8;n++)build(g,c,l.i,'port',false,grid)
 const j=l.neighbors.find(i=>grid.lots[i]?.open)
 c.cells[j]={id:'roman',h:1}
 g.shipping=[{a:0,b:1,sea:true,km:3}]
 g.mail=[{a:0,b:1,sea:true,sent:1,due:2,goods:[1,0,0,0,0],visitors:96}]
 const {trips}=trafficPlan(c,grid,g,gatesFor(g,c,grid))
 assert.equal(trips.filter(t=>t.sea&&!t.boat&&!t.cargo).length,96)
 assert.ok(trips.every(t=>t.start>=0&&t.start+t.duration<=180.001))
})
