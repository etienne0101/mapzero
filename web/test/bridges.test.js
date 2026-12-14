import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,shape,N} from '../src/land.js'
import {defaults} from '../src/game.js'
import {townMesh} from '../src/mesh.js'
import {crossing,bridgeTypes} from '../src/waterfront.js'
// A broad river running diagonally across the camp.
function setup(width){
 const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
 for(let i=0;i<ids.length;i++){const x=i%N-72,z=Math.floor(i/N)-72;if(Math.abs(x+z)<=width)field.water[i]=1}
 const c={center:[0,0],field,site:shape(field,{...defaults,area:1.3}),cells:{},pop:6}
 return {c,grid:townMesh(c)}
}
const across=(c,grid,from,to)=>{
 // The far bank lies outside the claim: the bridge lands there.
 const pick=(x,z,ok)=>grid.lots.filter(l=>ok(l)&&Math.hypot(l.x-x,l.z-z)<2.5).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]
 return [pick(...from,l=>l.open),pick(...to,l=>!c.field.water[l.r])]
}
test('pont de 500 m en diagonale, au-delà de 140 m',()=>{
 const {c,grid}=setup(12)
 const [a,b]=across(c,grid,[-14,-2],[13,9])
 assert.ok(a&&b,'deux rives')
 const km=Math.hypot(b.x-a.x,b.z-a.z)*12.5
 assert.ok(km>140&&km<500,'portée '+km)
 const plan=crossing(c,grid,a,b,'bridge',500,null,'stone')
 assert.equal(plan.error,undefined,plan.error)
 assert.equal(plan.kind,'stone')
 const cells=Object.values(plan.patch)
 assert.ok(cells.every(p=>p.kind==='stone'&&p.id==='bridge'))
 assert.ok(cells.some((p,k)=>c.field.water[grid.lots[Object.keys(plan.patch)[k]].r]))
 // Deck points lie on the straight stroke.
 for(const {point:p} of cells)assert.ok(Math.abs((p.x-a.x)*(b.z-a.z)-(p.z-a.z)*(b.x-a.x))/Math.hypot(b.x-a.x,b.z-a.z)<1e-6)
 assert.match(crossing(c,grid,a,b,'bridge',140).error,/Portée maximale/)
})
test('trois types de ponts avec leur coût',()=>{
 assert.deepEqual(Object.keys(bridgeTypes),['wood','stone','double'])
 assert.ok(bridgeTypes.double.cost[1]>bridgeTypes.stone.cost[1])
})

import {riverSpans,piers} from '../src/waterfront.js'
import {drawOverpass} from '../src/overpass.js'

test('tablier continu sur les deux berges, même avec des parcelles rasantes',()=>{
 for(const kind of Object.keys(bridgeTypes)){
  const sample=(x,z)=>.05*x-.03*z
  const cells=[0,.001,.62,1].map((t,i)=>({id:'bridge',kind,next:i+1,point:{x:4*t,z:3*t}}))
  const decks=[]
  riverSpans(cells,sample,d=>decks.push(d))
  assert.equal(decks.length,1)
  const deck=decks[0],parts=[]
  const put=(...p)=>parts.push(p)
  piers(deck,sample,put)
  const {vertices,colors}=drawOverpass(deck,sample,put)
  assert.ok(vertices.length&&vertices.every(Number.isFinite)&&colors.length===vertices.length)
  assert.ok(parts.every(p=>p.every(Number.isFinite)&&p.slice(4,7).every(v=>v>0)))
  for(const {point:p} of [cells[0],cells.at(-1)])assert.ok(Math.abs(p.deck-sample(p.x,p.z))<.015)
  for(const [i,p] of deck.points.entries())if(i)assert.ok(Math.abs(p.deck-deck.points[i-1].deck)<.11)
 }
})
