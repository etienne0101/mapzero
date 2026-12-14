import {square,benchAt,furniture} from '../src/squares.js'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {shape,ids,project} from '../src/land.js'
import {townMesh} from '../src/mesh.js'
import {initial,defaults,build,advance,capacity,floors,migrate} from '../src/game.js'
import {edits} from '../src/history.js'
import {trafficPlan,separate,gatesFor,position,cycle,approaches} from '../src/traffic.js'
import {zonePlan,reserve,divisions} from '../src/zones.js'
import {landscapeField} from '../src/gardens.js'

const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
const site=shape(field,defaults)
const make=(center=[2,47])=>({center,field,site,cells:{},pop:4,stock:[100,100,100,0,0],gridVersion:3})
const grid=townMesh(make()),hub=grid.lots[grid.hubs[0]]
const lot=(x,z=0)=>grid.lotAt(hub.col+x,hub.row+z)
function setup(){
 const g=initial(),c=make()
 g.camps.push(c)
 const put=(x,z,id,h=1)=>c.cells[lot(x,z).i]={id,h}
 put(-4,-1,'home')
 put(3,-1,'saw')
 put(-1,1,'market')
 for(let j=-5;j<=5;j++)put(j,0,'roman')
 return {g,c,put}
}

test('les habitants ont un foyer, des horaires distincts et des emplois accessibles',()=>{
 const {g,c}=setup()
 const plan=trafficPlan(c,grid,g)
 assert.equal(plan.employed,4)
 assert.equal(plan.schedule.length,cycle)
 assert.ok(plan.people.every(p=>p.home===lot(-4,-1).i&&c.cells[p.work]))
 assert.equal(new Set(plan.people.map(p=>p.start)).size,4)
 for(const p of plan.people){
  const trips=plan.trips.filter(t=>!t.cargo&&p.id===t.person).sort((a,b)=>a.start-b.start)
  assert.deepEqual(trips[0].path,trips.at(-1).path.slice().reverse())
  for(let i=1;i<trips.length;i++)assert.ok(trips[i-1].start+trips[i-1].duration<=trips[i].start)
 }
 for(const trip of plan.trips){
  for(let j=1;j<trip.path.length;j++)assert.ok(grid.lots[trip.path[j]].neighbors.includes(trip.path[j-1]))
  const t=trip.start+trip.duration/2
  assert.ok(plan.schedule[Math.floor(t)].includes(trip))
  assert.ok(Object.values(position(trip,t)).every(Number.isFinite))
  assert.equal(position(trip,trip.start-.01),null)
 }
 const f=plan.flow.get(lot(-2).i)
 assert.equal(f.foot,8)
 assert.ok(plan.flow.get(lot(2).i).carts>0)
})
test('une rupture de voirie coupe la rue : on passe à pied par le sol, plus lentement',()=>{
 const {g,c}=setup()
 const before=trafficPlan(c,grid,g).trips.filter(t=>!t.cargo&&!t.ground)
 delete c.cells[lot(-2).i]
 const plan=trafficPlan(c,grid,g)
 assert.ok(!plan.trips.some(t=>!t.ground&&t.path.includes(lot(-4).i)&&t.path.includes(lot(3).i)))
 const walks=plan.trips.filter(t=>t.ground)
 assert.ok(walks.length>0&&plan.employed>0)
 const pace=t=>t.length/t.duration
 assert.ok(Math.max(...walks.map(pace))<Math.max(...before.map(pace)))
 assert.ok(plan.trails.length>0)
})
test('répartition des chargements entre chantier et marché, sans débit de simulation',()=>{
 const {g,c,put}=setup()
 put(3,-1,'saw',5)
 const zone=zonePlan(grid,c.cells,lot(1,1),lot(2,2),'monument','sky',[3,6,2,0,0])
 reserve(c,zone)
 const original=structuredClone(c.stock)
 const carts=trafficPlan(c,grid,g).trips.filter(t=>t.cargo)
 assert.equal(carts.reduce((n,t)=>n+t.cargo.qty,0),45)
 assert.equal(carts.filter(t=>t.path.at(-1)===lot(1).i).reduce((n,t)=>n+t.cargo.qty,0),2)
 assert.deepEqual(c.stock,original)
 assert.equal(c.zones[zone.lots[0]].done,0)
})
test('chaque extrémité utilise le bon panneau et conserve ses constructions',()=>{
 const {g,c,put}=setup(),other=make(project(c.center,160,0))
 c.name='Loire';other.name='Lac'
 g.camps.push(other)
 put(36,0,'home')
 const home=structuredClone(c.cells[lot(36).i])
 g.roads.push({a:0,b:1,path:[project(c.center,37,0),project(other.center,-37,0)],km:1})
 const [east]=gatesFor(g,c,grid),otherGrid=townMesh(other),[west]=gatesFor(g,other,otherGrid)
 assert.equal(east.name,'Lac');assert.equal(west.name,'Loire')
 assert.ok(east.x>29&&west.x< -29)
 assert.equal(c.cells[east.i].id,'boulevard')
 assert.equal(other.cells[west.i].id,'boulevard')
 assert.deepEqual(c.cells[lot(36).i],home)
 const old=structuredClone(c.cells)
 const outside=Object.keys(approaches(c,grid)).filter(i=>!old[i])
 assert.ok(outside.length>0)
 assert.ok(outside.some(i=>!grid.lots[i].open))
 assert.deepEqual(gatesFor(g,c,grid),[east])
 assert.deepEqual(c.cells,old)
 g.mail.push({a:0,b:1,goods:[1,2,3,4,5],books:0,sent:1,due:2,received:false})
 const trips=(camp,mesh,gate)=>trafficPlan(camp,mesh,g,[gate]).trips.filter(t=>t.cargo?.post)
 assert.equal(trips(c,grid,east).length,1)
 assert.equal(trips(other,otherGrid,west).length,0)
 advance(g)
 assert.equal(trips(other,otherGrid,west).length,1)
 assert.equal(trips(c,grid,east).length,0)
})
test('annulation par geste, restitution des coûts, zones et abandon du rétablissement',()=>{
 const {g,c}=setup(),log=edits(c),ref=c.cells,initial=structuredClone(c.cells)
 log.begin()
 for(let j=0;j<3;j++)assert.equal(build(g,c,lot(j,2).i,'home',false,grid),'')
 log.end()
 const stock=[...c.stock]
 assert.equal(log.move(),true)
 assert.equal(c.cells,ref);assert.deepEqual(c.cells,initial)
 assert.equal(c.stock[0],100)
 assert.equal(log.move(true),true)
 assert.deepEqual(c.stock,stock)
 const z=zonePlan(grid,c.cells,lot(0,3),lot(3,6),'garden','wild',[2,0,0,0,0])
 log.begin();reserve(c,z);log.end()
 log.begin();build(g,c,z.lots[3],'remove',false,grid);log.end()
 assert.equal(log.move(),true)
 assert.equal(Object.keys(c.zones).length,1)
 assert.ok(z.lots.every(i=>c.cells[i].zone===z.lots[0]))
 log.begin();c.style='greek';log.end()
 assert.equal(log.move(true),false)
 log.clear();assert.equal(log.move(),false)
})
test('les formes naturelles traversent les parcelles sans rupture',()=>{
 const z=zonePlan(grid,{},lot(0),lot(7,7),'garden','wild',[2])
 assert.deepEqual(divisions(z),[1,1])
 const f=landscapeField(z)
 assert.ok(f(4,4).shore<0)
 assert.ok(f(.1,.1).shore>0)
 for(const key of ['shore','hill','path','canopy'])for(let x=1;x<8;x++){
  assert.ok(Math.abs(f(x-.0001,3)[key]-f(x+.0001,3)[key])<.005)
 }
})

test('un logement sur un commerce conserve les emplois et se retire étage par étage',()=>{
 const {g,c}=setup(),i=lot(0,-1).i
 const {housing}=g.rules
 const cap=capacity(g,c)
 assert.equal(build(g,c,i,'cafe',false,grid),'')
 assert.equal(build(g,c,i,'home',false,grid),'')
 assert.equal(build(g,c,i,'home',false,grid),'')
 assert.equal(floors(c,'cafe'),1)
 assert.equal(capacity(g,c),cap+2*housing)
 assert.equal(build(g,c,i,'cafe',false,grid).includes('Maison'),true)
 c.pop=12
 const plan=trafficPlan(c,grid,g)
 assert.equal(plan.people.filter(p=>p.home===i).length,8)
 assert.equal(plan.people.filter(p=>p.work===i).length,2)
 for(let k=0;k<2;k++)assert.equal(build(g,c,i,'remove',false,grid),'')
 assert.deepEqual(c.cells[i],{id:'cafe',h:1})
 assert.equal(capacity(g,c),cap)
 assert.equal(c.pop,cap)
})
test('les anciennes parties conservent leurs halles et leurs coûts',()=>{
 const {g,c}=setup()
 delete g.catalog.bar
 g.catalog.market.name='Marché';g.catalog.market.cost[0]=80
 migrate(g)
 assert.equal(g.catalog.market.name,'Halles')
 assert.equal(g.catalog.market.cost[0],80)
 assert.ok(g.catalog.bar)
 assert.equal(floors(c,'market'),1)
})
test('places par revêtement, retour à la rue, terrasses et bancs',()=>{
 for(const id of ['avenue','pedestrian','roman']){
  const {c,put}=setup()
  for(let x=0;x<=1;x++)for(let z=4;z<=5;z++)put(x,z,id)
  put(0,3,'restaurant')
  const i=lot(0,4).i
  assert.ok(square(grid,c.cells,i))
  assert.ok(furniture(grid,c.cells,i).some(f=>f.type==='table'))
  assert.ok(furniture(grid,c.cells,i).some(f=>f.type==='flowers'))
  assert.ok(furniture(grid,c.cells,i).some(f=>f.type==='lamp'))
  assert.ok(benchAt(grid,c.cells,i))
  put(1,5,'path')
  assert.equal(square(grid,c.cells,i),false)
  assert.equal(square(grid,c.cells,lot(2).i),false)
 }
})
test('les passants varient leur allure et occupent des bancs disponibles',()=>{
 const {g,c,put}=setup()
 c.pop=16
 put(-4,-1,'home',4);put(3,-1,'saw',4)
 const trips=trafficPlan(c,grid,g).trips.filter(t=>!t.cargo)
 assert.ok(new Set(trips.map(t=>t.length/(t.duration-(t.rest?.duration??0)))).size>5)
 const rests=trips.filter(t=>t.rest)
 assert.ok(rests.length>1)
 for(const t of rests){
  const {at,duration,seat,i}=t.rest
  const middle=t.start+at+duration*.5
  const p=position(t,middle)
  assert.equal(p.sit,1)
  assert.equal(p.x,seat.x);assert.equal(p.z,seat.z)
  assert.deepEqual(benchAt(grid,c.cells,i),seat)
  for(const other of rests)if(other!==t&&other.rest.i===i){
   const a=t.start+at,b=other.start+other.rest.at
   assert.ok(a+duration<=b||b+other.rest.duration<=a)
  }
 }
})
test('un passant évite un siège occupé et les passants voisins',()=>{
 const people=Array.from({length:4},(_,person)=>({trip:{person},p:{x:0,z:0,yaw:0,sit:person?0:1}}))
 separate(people)
 assert.equal(people[0].p.x,0)
 for(const {p} of people)for(const {p:q} of people)if(p!==q)assert.ok(Math.hypot(p.x-q.x,p.z-q.z)>.1)
})

test('dépassement continu, y compris en redessinant la même image',()=>{
 const memory=new WeakMap()
 const trips=[{person:0,length:8,duration:40},{person:1,length:8,duration:25}]
 let previous,clearance=Infinity
 for(let frame=0;frame<=360;frame++){
  const t=frame/60
  const people=trips.map((trip,i)=>({trip,p:{x:0,z:(i===0?.38:0)+t*8/trip.duration,yaw:0,sit:0,s:1+t*.2}}))
  separate(people,1,memory,t)
  const [a,b]=people.map(p=>p.p)
  clearance=Math.min(clearance,Math.hypot(b.x-a.x,b.z-a.z))
  if(previous){
   assert.ok(Math.abs(b.x-previous.x)<.003)
   assert.ok(b.z>previous.z)
   assert.ok(b.stride>previous.stride)
  }
  const redraw=trips.map(trip=>({trip,p:{}}))
  separate(redraw,1,memory,t)
  assert.deepEqual(redraw[1].p,b)
  previous=b
 }
 assert.ok(clearance>.105,'écart minimal '+clearance)
 assert.ok(Math.abs(previous.x)<.025)
})

test('les marcheurs qui rattrapent ensemble un groupe gardent leur espace sans à-coup',()=>{
 const memory=new WeakMap(),speeds=[.18,.22,.25,.26]
 const trips=speeds.map((v,person)=>({person,length:8,duration:8/v}))
 let last
 for(let f=0;f<720;f++){
  const t=f/60
  const people=trips.map((trip,i)=>({trip,p:{x:0,z:-i*.192+speeds[i]*t,yaw:0,sit:0,s:1+t*.2}}))
  separate(people,1,memory,t)
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
  for(const [i,{p}] of people.entries()){
   if(last)assert.ok(dist(p,last[i].p)<.009)
   for(let j=0;j<i;j++)assert.ok(dist(p,people[j].p)>.1)
  }
  last=people
 }
})
