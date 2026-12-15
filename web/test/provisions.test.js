import {test} from 'node:test'
import assert from 'node:assert/strict'
import {district,guests} from '../src/provisions.js'
import {mistStrength} from '../src/mist.js'
import {initial,defaults,advance} from '../src/game.js'
import {shape,ids} from '../src/land.js'
import {townMesh} from '../src/mesh.js'
import {trafficPlan} from '../src/traffic.js'

const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
const site=shape(field,defaults)
const camp=()=>({center:[2,47],field,site,cells:{},zones:{},pop:6,stock:[50,50,50,0,0],gridVersion:3})
const grid=townMesh(camp()),hub=grid.lots[grid.hubs[0]]
const at=(x,z=0)=>grid.lotAt(hub.col+x,hub.row+z).i
function garden(c,kind='vegetable'){
 const lots=[-2,-1,0,1].map(x=>at(x,1))
 const zone=lots[0]
 for(const i of lots)c.cells[i]={id:'garden',zone,h:1}
 return c.zones[zone]={kind,id:'garden',lots,days:5,done:5,cost:[0,0,0,0,0]}
}
test('un potager produit après achèvement, même sans liaison',()=>{
 const g=initial(),a=camp()
 g.camps.push(a)
 const z=garden(a)
 z.done=4
 advance(g);assert.equal(a.food,0)
 advance(g);assert.equal(a.food,0)
 assert.equal(a.balance.outside,26)
 assert.equal(a.balance.consumed,6)
 for(const kind of ['formal','wild']){
  z.kind=kind
  assert.equal(district(a).yieldToday,0)
 }
})
test('tourisme et études ciblent des bâtiments achevés et les étages commerciaux',()=>{
 const c=camp()
 for(const [i,id] of ['bar','restaurant','college','monument','cafe'].entries())c.cells[i]={id,h:1}
 c.cells[1]={id:'restaurant',h:4,homes:3}
 const p=district(c)
 assert.equal(p.meals,4)
 assert.deepEqual(p.tourists.map(t=>t.i).sort(),[0,1,3,4])
 const m=guests(p,5,0)
 assert.equal(m.targets[0],2)
 assert.equal(m.tourists+m.students,5)
 assert.ok(m.targets.every(i=>i!=null))
})
test('liaison entre producteur et université, repas et trajets aller-retour',()=>{
 const g=initial(),a=camp(),b=camp()
 garden(a)
 g.camps.push(a,b)
 for(const c of g.camps){
  for(let x=-4;x<=4;x++)c.cells[at(x)]={id:'roman',h:1}
  c.cells[at(3,1)]={id:'market',h:1}
 }
 b.cells[at(-2,1)]={id:'college',h:1}
 b.cells[at(1,1)]={id:'restaurant',h:1}
 g.roads.push({a:0,b:1,km:12})
 advance(g)
 const m=g.transit.find(t=>t.b===1)
 assert.equal(m.food,12)
 assert.equal(a.food,0)
 assert.equal(a.balance.outside,14)
 const firstExport=a.balance.outside
 assert.equal(b.food,0)
 assert.ok(m.students&&m.tourists)
 assert.ok(trafficPlan(a,grid,g).trips.some(t=>t.cargo?.local&&t.cargo.food===32))
 g.roads[0].paused=true
 advance(g)
 assert.equal(b.balance.imported,12)
 assert.equal(a.balance.need+b.balance.need,14)
 assert.equal(a.food+b.food+firstExport+a.balance.outside,64-6-14)
 assert.equal(b.balance.students,m.students)
 assert.equal(b.balance.tourists,m.tourists)
 assert.deepEqual(g.transit.find(t=>t.returning&&t.b===0).targets,m.targets)
 const gate={i:at(-4),b:0,x:hub.x-6,z:hub.z,name:'Départ'}
 const {trips}=trafficPlan(b,grid,g,[gate])
 for(const inbound of [true,false]){
  assert.ok(trips.some(t=>t.inbound===inbound&&t.purpose==='student'&&t.destination===at(-2,1)))
  assert.ok(trips.some(t=>t.inbound===inbound&&t.purpose==='tourist'&&t.destination===at(1,1)))
 }
 assert.ok(trips.some(t=>t.inbound&&t.cargo?.food===12))
 advance(g)
 assert.equal(b.balance.imported,0)
 assert.equal(a.balance.exported,0)
})
test('le fret en chemin couvre la demande sans redépart inutile',()=>{
 const g=initial(),a=camp(),b=camp()
 garden(a)
 g.camps.push(a,b)
 g.roads.push({a:0,b:1,km:36})
 advance(g);advance(g)
 assert.equal(b.balance.imported,0)
 assert.equal(a.balance.exported,0)
 advance(g);advance(g)
 assert.equal(b.balance.imported,12)
})
test('la brume apparaît progressivement au ras du sol',()=>{
 assert.equal(mistStrength(.2,1.4),0)
 assert.equal(mistStrength(2,.7),0)
 assert.ok(mistStrength(.6,1.1)>0)
 assert.ok(mistStrength(.6,1.1)<mistStrength(1,1.3))
})

test('le port décompte le fret et relie le débarcadère à la faculté',async()=>{
 const {remaining}=await import('../src/ports.js')
 const g=initial(),a=camp(),b=camp()
 garden(a)
 g.camps.push(a,b)
 for(const c of g.camps)c.cells[at(-3,1)]={id:'port',h:1}
 for(let x=-3;x<=3;x++)b.cells[at(x)]={id:'roman',h:1}
 b.cells[at(2,1)]={id:'college',h:2}
 b.cells[at(3,1)]={id:'market',h:1}
 const line={a:0,b:1,sea:true,km:30}
 g.shipping=[line]
 advance(g)
 assert.equal(remaining(g,line,0).goods,28)
 advance(g)
 const gate={i:at(-3,1),b:0,name:'Rive',water:[{x:0,z:2},{x:0,z:3}]}
 const {trips}=trafficPlan(b,grid,g,[gate])
 const boat=trips.find(t=>t.boat&&t.inbound)
 const student=trips.find(t=>t.purpose==='student'&&t.inbound)
 assert.equal(boat.good,5)
 assert.equal(student.destination,at(2,1))
 assert.ok(student.start>=boat.start+boat.crossing)
 assert.ok(trips.some(t=>t.inbound&&t.cargo?.food===12))
})

import {pastureRect,pastures,drawPasture} from '../src/pastures.js'
import {buildingDraft} from '../src/freebuild.js'
import {build} from '../src/game.js'
import {buildings} from '../src/roof.js'
import {census} from '../src/society.js'

test('prairies par clic et par rectangle, fusion, accès, abri et séparation',()=>{
 const g=initial()
 for(const [width,n] of [[1,1],[3,2],[5,4],[6,6]]){
  const c=camp(),rect=pastureRect(grid,grid.lots[at(width-1,width-1)],hub)
  const draft=buildingDraft(g,c,grid,'pasture',rect)
  assert.equal(draft.next.stock[0],50-width*width)
  assert.deepEqual(c.cells,{})
  for(const i of rect.keys())assert.equal(build(g,c,i,'pasture',false,grid),'')
  assert.deepEqual(draft.next.cells,c.cells)
  const road=at(0,-1)
  c.cells[road]={id:'roman',h:1}
  assert.equal(buildings(c.cells,grid).length,0)
  const [farm]=pastures(grid,c.cells)
  assert.equal(farm.shed.size,n)
  assert.equal(farm.gate,at(0))
  assert.equal(grid.lots[farm.gate].neighbors[farm.side],road)
  assert.equal(district(c).yieldToday,width*width*5)
  const parts=[]
  drawPasture(farm,grid,(x,z)=>x*.03-z*.04,(...args)=>parts.push(args),()=>{},()=>{})
  assert.ok(parts.every(p=>p.every(Number.isFinite)&&p[4]>0&&p[5]>0&&p[6]>0))
  if(width===3){
   for(let z=0;z<width;z++)build(g,c,at(1,z),'remove',false,grid)
   assert.equal(pastures(grid,c.cells).length,2)
  }
 }
})
test('collecte au portail, exports limités et échelonnés, sans double débit',()=>{
 const g=initial(),c=camp()
 g.camps.push(c)
 for(let x=-7;x<=7;x++)c.cells[at(x)]={id:'roman',h:1}
 for(let x=-4;x<4;x++)for(let z=1;z<=5;z++)c.cells[at(x,z)]={id:'pasture',h:1}
 c.cells[at(-6,-1)]={id:'market',h:1}
 advance(g)
 assert.equal(c.balance.livestock,200)
 assert.equal(c.balance.outside,194)
 assert.equal(c.food,0)
 assert.equal(g.transit.length,0)
 const [farm]=pastures(grid,c.cells),before=JSON.stringify(c.balance)
 const trips=trafficPlan(c,grid,g).trips
 assert.ok(trips.some(t=>t.cargo?.local&&t.origin===farm.gate&&t.cargo.qty===200))
 const out=trips.filter(t=>t.cargo?.external)
 assert.equal(out.length,3)
 assert.equal(out.reduce((a,t)=>a+t.cargo.qty,0),194)
 assert.ok(new Set(out.map(t=>t.start)).size===3)
 assert.equal(JSON.stringify(c.balance),before)
 assert.equal(census(g,c).jobs.filter(p=>p.id==='pasture').length,7)
})
test('seule la production excédentaire des ateliers quitte les stocks',()=>{
 const g=initial(),c=camp()
 g.camps.push(c)
 c.stock[0]=500
 c.cells[at(1)]={id:'saw',h:2}
 advance(g)
 assert.ok(c.balance.externalGoods[0]>0)
 assert.ok(c.stock[0]>=500)
 c.stock[0]=0
 advance(g)
 assert.equal(c.balance.externalGoods[0],0)
 assert.ok(c.stock[0]>0)
})

test('les stocks de bois et pierre continuent à croître au-dessus des réserves, bilan net vérifiable',()=>{
 const g=initial(),c=camp()
 c.site={...site,region:'Plaine'}
 c.stock.fill(500)
 g.camps.push(c)
 c.cells[at(0)]={id:'saw',h:1}
 c.cells[at(1)]={id:'quarry',h:1}
 for(let n=0;n<10;n++)advance(g)
 assert.deepEqual(c.stock.slice(0,2),[600,590])
 assert.deepEqual(c.balance.externalGoods.slice(0,2),[1,1])
 const project=garden(c)
 project.done=0;project.cost=[25,10,0,0,0]
 advance(g)
 assert.deepEqual(c.balance.materials[0],{made:11,trade:0,works:5,net:6})
 assert.deepEqual(c.balance.materials[1],{made:10,trade:0,works:2,net:7})
})

test('briques et fer restent disponibles au-dessus du seuil, après paiement des chantiers',()=>{
 const g=initial(),c=camp()
 c.site={...site,region:'Plaine'}
 c.stock.fill(500)
 g.camps.push(c)
 c.cells[at(0)]={id:'kiln',h:1}
 c.cells[at(1)]={id:'iron',h:2}
 for(let n=0;n<10;n++)advance(g)
 assert.deepEqual(c.stock.slice(2,4),[570,570])
 assert.deepEqual(c.balance.externalGoods.slice(2,4),[1,1])
 const project=garden(c)
 project.done=0;project.cost=[0,0,20,10,0]
 advance(g)
 assert.deepEqual(c.balance.materials[2],{made:8,trade:0,works:4,net:4})
 assert.deepEqual(c.balance.materials[3],{made:8,trade:0,works:2,net:5})
 assert.deepEqual(c.balance.externalGoods.slice(2,4),[0,1])
})
