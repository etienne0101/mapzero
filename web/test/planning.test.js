import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ids,shape} from '../src/land.js'
import {townMesh} from '../src/mesh.js'
import {initial,defaults,quoteLine,advance,build,migrate} from '../src/game.js'
import {traceLine,traceStreet,hasEdge} from '../src/lines.js'
import {reserve,zonePlan,sections,work,suggestions,gardens,monuments,zoneName,monumentSize} from '../src/zones.js'
import {stairwells,terraces,buildings} from '../src/roof.js'
import {landscapes} from '../src/landmarks.js'
import {locate} from '../src/styles.js'

const field={h:new Float32Array(ids.length),water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length)}
const site=shape(field,defaults),center=[2,47]
const grid=townMesh({field,site,center}),hub=grid.lots[grid.hubs[0]]
const lot=(x,z)=>grid.lotAt(hub.col+x,hub.row+z)
const vertex=(x,z)=>lot(x,z).corners.find(p=>p.col===hub.col+x&&p.row===hub.row+z)
const camp=()=>({center,field,site,pop:6,stock:[200,200,200,0,0],cells:{},gridVersion:3})
const plan=(w,d,kind='cathedral',cells={})=>zonePlan(grid,cells,lot(0,0),lot(w-1,d-1),gardens[kind]?'garden':'monument',kind,[3,6,2,0,0])
for(const id of ['boulevard','wall'])test(id+' · devis sans mutation, refus atomique, raccord gratuit et retrait local',()=>{
 const g=initial(),c=camp(),a=vertex(0,0),b=vertex(5,0)
 const line=traceLine(grid,c.cells,a,b,id)
 assert.equal(line.count,5)
 assert.equal(quoteLine(g,c,id,line).error,'')
 assert.deepEqual(c.cells,{})
 c.stock[1]=4
 const before=[...c.stock]
 assert.ok(quoteLine(g,c,id,line,true).error)
 assert.deepEqual(c.stock,before)
 assert.deepEqual(c.cells,{})
 c.stock[1]=200
 assert.equal(quoteLine(g,c,id,line,true).error,'')
 assert.equal(c.stock[1],200-5*g.catalog[id].cost[1])
 const saved=structuredClone(c.cells)
 const extension=traceLine(grid,c.cells,b,vertex(-3,0),id)
 assert.equal(extension.count,3)
 assert.deepEqual(c.cells,saved)
 const middle=line.path[2]
 assert.ok(hasEdge(c.cells,middle,id))
 assert.equal(build(g,c,middle.a,'remove',false,grid,middle),'')
 assert.equal(hasEdge(c.cells,middle,id),false)
 assert.equal(traceLine(grid,c.cells,a,b,id).count,1)
})
test('un détour respecte les maisons et un point inaccessible est refusé',()=>{
 const c=camp(),a=vertex(-5,0),b=vertex(4,1)
 const house={id:'home',h:2}
 c.cells[lot(0,0).i]=house
 const line=traceLine(grid,c.cells,a,b,'boulevard')
 assert.ok(line.count)
 assert.ok(!line.patch[lot(0,0).i])
 for(const i of b.faces)c.cells[i]=house
 for(const id of ['boulevard','wall'])assert.ok(traceLine(grid,c.cells,a,b,id).error)
})
test('zones · limites, découpage sans doublon et impossibilité de superposer',()=>{
 const c=camp(),z=plan(15,8)
 assert.equal(plan(1,1).days,5)
 assert.equal(z.days,100)
 assert.equal(sections(z).length,2)
 assert.deepEqual(sections(z).map(s=>s.w),[12,3])
 assert.deepEqual(new Set(sections(z).flatMap(s=>s.lots)),new Set(z.lots))
 assert.equal(reserve(c,z),'')
 assert.ok(plan(3,4,'wild',c.cells).error)
 assert.ok(reserve(c,z))
 assert.deepEqual(buildings(c.cells,grid),[])
 assert.equal(build(initial(),c,z.lots[54],'remove',false,grid),'')
 assert.deepEqual(c.cells,{})
 assert.deepEqual(c.zones,{})
})
test('chantier en attente, livraison, reprise après sauvegarde et débit exact',()=>{
 const g=initial(),c=camp(),z=plan(3,2)
 g.camps=[c];c.stock=[0,0,0,0,0]
 reserve(c,z)
 const project=()=>c.zones[z.lots[0]]
 assert.equal(advance(g).size,0)
 assert.equal(project().done,0)
 assert.deepEqual(c.stock,[2,2,0,0,0])
 g.mail.push({due:g.day+1,b:0,goods:[100,100,100,0,0],books:0})
 assert.ok(advance(g).has(c))
 assert.equal(project().done,1)
 c.zones=JSON.parse(JSON.stringify(c.zones))
 migrate(g)
 for(let j=1;j<z.days;j++)assert.ok(work(c))
 assert.equal(project().done,z.days)
 assert.equal(work(c),false)
 assert.deepEqual(c.stock,[104-18,104-36,100-12,0,0])
})
test('chaque jardin et monument est visible et possède des dimensions finies',()=>{
 for(const kind of [...Object.keys(gardens),...Object.keys(monuments)]){
  const c=camp(),z=plan(9,9,kind)
  z.done=z.days
  reserve(c,z)
  const parts=[]
  landscapes(c,grid,field.h,(...args)=>parts.push(args),()=>{})
  assert.ok(parts.length>z.lots.length,kind)
  for(const part of parts)assert.ok(part.every(Number.isFinite),kind)
 }
})
test('suggestions régionales et influence de la palette',()=>{
 const regions=JSON.parse(readFileSync(new URL('../public/regions.json',import.meta.url)))
 for(const [x,y,id] of [[31.25,30.05,'egyptian'],[77.2,28.6,'hindu'],[100.5,13.7,'buddhist'],[23.72,37.98,'greek'],[-89.6,20.97,'maya']]){
  assert.ok(suggestions(locate([x,y],regions)).includes(id),id)
 }
 assert.equal(suggestions('CA-BC')[0],'totem')
 assert.ok(suggestions('','greek').includes('greek'))
})
test('une trémie par terrasse continue et par niveau',()=>{
 const cells={},group=plan(6,3).lots
 for(const i of group)cells[i]={id:'home',h:1}
 const access=()=>stairwells(cells,grid,terraces(cells,grid,group))
 assert.equal(access().size,1)
 for(const i of plan(3,3).lots)cells[i].h=2
 assert.equal(access().size,2)
 assert.deepEqual(new Set([...access().keys()].map(i=>cells[i].h)),new Set([1,2]))
})
test('la taille suit la surface réservée, de la chapelle à la grande cathédrale',()=>{
 const stages=[[1,1,'Chapelle'],[1,5,'Chapelle'],[2,3,'Église'],[3,5,'Église'],[4,4,'Cathédrale'],[8,8,'Grande cathédrale'],[12,12,'Grande cathédrale']]
 let previous=0
 for(const [w,d,label] of stages){
  const z=plan(w,d)
  assert.equal(zoneName(z),label)
  assert.equal(sections(z).length,1)
  const c=camp();z.done=z.days;reserve(c,z)
  let peak=0
  landscapes(c,grid,field.h,(_,x,y,z,w,h)=>peak=Math.max(peak,y+h),()=>{})
  assert.ok(peak>previous,label+' '+peak)
  previous=peak
 }
 assert.equal(monumentSize(12,12).height,monumentSize(15,15).height)
})
test('les familles de jardins et de monuments changent de nom et de composition avec leur emprise',()=>{
 for(const kind of [...Object.keys(monuments),...Object.keys(gardens)]){
  const names=new Set(),sizes=new Set()
  for(const [w,d] of [[1,1],[2,3],[4,4],[8,8]]){
   const c=camp(),z=plan(w,d,kind)
   names.add(zoneName(z))
   z.done=z.days;reserve(c,z)
   let n=0
   landscapes(c,grid,field.h,(...args)=>{assert.ok(args.every(Number.isFinite));n++},()=>{})
   sizes.add(n)
  }
  assert.equal(names.size,4,kind)
  assert.equal(sizes.size,4,kind)
 }
})

test('les seize familles utilisent des ornements partagés à grande échelle',()=>{
 for(const kind of Object.keys(monuments)){
  const c=camp(),z=plan(8,8,kind)
  z.done=z.days;reserve(c,z)
  const motifs=new Set()
  landscapes(c,grid,field.h,()=>{},key=>{if(key<=-50000)motifs.add(-key-50000)})
  assert.ok(motifs.size,kind)
  assert.ok([...motifs].every(k=>k>=0&&k<12))
 }
})
test('la réserve naturelle accueille des blocs rocheux plus grands que le bosquet',()=>{
 function largest(size){
  const c=camp(),z=plan(size,size,'wild')
  z.done=z.days;reserve(c,z)
  let width=0
  landscapes(c,grid,field.h,(shape,x,y,z,w,h,d,color)=>{
   if(shape===5&&[0x80786b,0xa39a85,0x767563,0x989683,0xb6ac92,0x656857].includes(color))width=Math.max(width,w)
  },()=>{})
  return width
 }
 assert.ok(largest(8)>largest(3))
 assert.ok(largest(12)>1)
})

test('rue A → B, prix des cases neuves, croisement conservé et détour autour du bâti',()=>{
 const g=initial(),c=camp()
 const junction=lot(2,0),from=lot(0,0),to=lot(5,0)
 c.cells[junction.i]={id:'avenue',h:1}
 const path=()=>traceStreet(grid,c.cells,from,to,'roman')
 assert.equal(path().count,5)
 assert.equal(path().patch[junction.i],undefined)
 const obstacle=lot(3,0)
 c.cells[obstacle.i]={id:'home',h:1}
 const plan=path()
 assert.ok(!plan.error&&plan.path.length>6)
 assert.ok(!plan.path.includes(obstacle.i))
 assert.ok(traceStreet(grid,c.cells,from,obstacle,'roman').error)
 const before=[...c.stock]
 assert.equal(quoteLine(g,c,'roman',plan,true).error,'')
 assert.deepEqual(c.stock,before.map((v,i)=>v-g.catalog.roman.cost[i]*plan.count))
 assert.equal(c.cells[junction.i].id,'avenue')
 assert.equal(c.cells[obstacle.i].id,'home')
 assert.equal(path().count,0)
})
