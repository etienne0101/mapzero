import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,shape} from '../src/land.js'
import {initial,defaults} from '../src/game.js'
import {townMesh} from '../src/mesh.js'
import {census,encampment,byType,maxShelters,perShelter} from '../src/society.js'
function setup(){
 const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
 const c={center:[0,0],field,site:shape(field,defaults),cells:{},pop:6}
 const grid=townMesh(c),hub=grid.lots[grid.hubs[0]]
 const at=(x,z)=>grid.lotAt(hub.col+x,hub.row+z)
 return {g:initial(),c,grid,at}
}
test('les emplois créent la demande, les maisons l’offre',()=>{
 const {g,c,at}=setup()
 c.cells[at(0,0).i]={id:'quarry',h:1}
 c.cells[at(4,0).i]={id:'saw',h:2}
 let s=census(g,c)
 assert.equal(s.demand,5+8)
 assert.equal(s.housing,g.rules.settlers)
 assert.equal(s.unhoused,13-6)
 assert.equal(s.shelters,Math.ceil(7/perShelter))
 c.cells[at(0,3).i]={id:'home',h:2}
 s=census(g,c)
 assert.equal(s.housing,6+8)
 assert.equal(s.unhoused,0)
 assert.equal(s.shelters,0)
 assert.deepEqual(byType(g,s.jobs).map(r=>[r.id,r.slots]),[['saw',8],['quarry',5]])
})
test('les abris entourent les lieux de travail, au prorata, et restent bornés',()=>{
 const {g,c,grid,at}=setup()
 c.cells[at(0,0).i]={id:'quarry',h:1}
 c.cells[at(20,0).i]={id:'college',h:4}
 const s=census(g,c)
 const spots=encampment(g,c,grid,s)
 assert.equal(spots.length,s.shelters)
 const near=w=>spots.filter(p=>p.work===at(w,0).i).length
 assert.ok(near(20)>near(0),'l’université (24 emplois) attire plus d’abris que la carrière (5)')
 for(const p of spots){
  const a=grid.lots[p.i],b=grid.lots[p.work]
  assert.ok(Math.abs(a.col-b.col)+Math.abs(a.row-b.row)<=5)
  assert.equal(c.cells[p.i],undefined)
 }
 for(let x=0;x<40;x++)c.cells[at(x,8).i]={id:'gold',h:7}
 assert.equal(census(g,c).shelters,maxShelters)
})
test('université et commerces de prestige demandent des manoirs et châteaux',()=>{
 const {g,c,at}=setup()
 c.cells[at(0,0).i]={id:'college',h:3}
 c.cells[at(2,0).i]={id:'bank',h:2}
 c.cells[at(4,0).i]={id:'jeweler',h:1}
 let s=census(g,c)
 assert.equal(s.elite.demand,3+4+1)
 c.cells[at(0,5).i]={id:'manor',h:2}
 c.cells[at(3,5).i]={id:'castle',h:3}
 assert.equal(census(g,c).elite.supply,2+6)
})
test('une cour fermée par des bâtiments est repérée, les abris l’évitent',async()=>{
 const {cloisters}=await import('../src/courtyard.js')
 const {isStreet}=await import('../src/streets.js')
 const {g,c,grid,at}=setup()
 for(const [x,z] of [[0,-1],[-1,0],[1,0],[0,1]])c.cells[at(x,z).i]={id:'home',h:2}
 assert.deepEqual(cloisters(grid,c.cells,isStreet),[at(0,0).i])
 c.cells[at(3,0).i]={id:'saw',h:6}
 assert.ok(!encampment(g,c,grid).some(p=>p.i===at(0,0).i))
})
test('les commerces de prestige sont au catalogue avec leurs prérequis',async()=>{
 const {catalog}=await import('../src/game.js')
 const {shops}=await import('../src/commerce.js')
 for(const id of ['jeweler','bank','post','notary']){
  assert.ok(catalog[id]&&shops[id].prestige)
  assert.ok(catalog[id].requires)
 }
})
