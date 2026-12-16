import {porchDraft} from '../src/freebuild.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {townMesh} from '../src/mesh.js'
import {X,ids,shape} from '../src/land.js'
import {initial,build,quoteLine,capacity,advance} from '../src/game.js'
import {freeWall} from '../src/waterfront.js'
import {patrols,guards,place,garrison} from '../src/defence.js'
import {census} from '../src/society.js'
import {marina,pierPlan,fleetClass,drawPier} from '../src/marina.js'
import {overpass,drawOverpass} from '../src/overpass.js'
import {harbour} from '../src/harbour.js'
import {portOf} from '../src/ports.js'
import {traceLine} from '../src/lines.js'
import {cycleCorners} from '../src/paving.js'

const g=initial(),flat=()=>0
const field={water:Uint8Array.from(ids,i=>X(i)>7),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
const site=shape(field,g.rules)
const camp=()=>({center:[2,47],field,site,stock:Array(5).fill(999),cells:{},pop:500,gridVersion:3})
const model=camp(),grid=townMesh(model),centre=grid.lots[grid.hubs[0]]
const lot=(x,z=0)=>grid.lotAt(centre.col+x,centre.row+z)
test('la grille garde des angles proches de 90 degrés',()=>{
 for(const l of grid.lots)for(let i=0;i<4;i++){
  const a=l.corners[i],b=l.corners[(i+1)%4],d=l.corners[(i+3)%4]
  const u=b.x-a.x,v=b.z-a.z,x=d.x-a.x,z=d.z-a.z
  assert.ok(Math.abs(u*x+v*z)/(Math.hypot(u,v)*Math.hypot(x,z))<.32)
 }
})
test('deux ailes sur plusieurs niveaux ne forment qu’un manoir',()=>{
 const c=camp()
 townMesh(c)
 for(const x of [0,1,4])c.cells[lot(x).i]={id:'manor',h:4}
 assert.equal(capacity(g,c),g.rules.settlers+2*g.rules.housing)
 assert.equal(census(g,c).elite.supply,2)
})
test('un garde par tranche de quinze, même en deux gestes et après sauvegarde',()=>{
 const c=camp(),i=lot(1,3).i
 const wall=(a,b)=>freeWall(grid,c.cells,lot(a),lot(b),true)
 const commit=p=>quoteLine(g,c,'wall',p,true).error
 const add=k=>build(g,c,i,'fortress',false,grid,null,k)
 assert.equal(add(2),'')
 assert.equal(add(3),'')
 assert.equal(guards(c.cells[i]),0)
 const before=structuredClone(c)
 assert.match(commit(wall(-16,-8)),/Gardes/)
 assert.deepEqual(c,before)
 assert.equal(add(0),'')
 assert.equal(commit(wall(-16,-8)),'')
 assert.equal(commit(wall(-8,-3)),'')
 assert.equal(garrison(c.cells).needed,1)
 assert.match(commit(wall(-3,2)),/Gardes/)
 assert.equal(add(1),'')
 assert.equal(commit(wall(-3,2)),'')
 const routes=patrols(JSON.parse(JSON.stringify(c.cells)))
 assert.equal(routes.length,2)
 const a=place(routes[0],0,flat),b=place(routes[1],0,flat)
 assert.ok(routes[0].len===15&&Math.hypot(b.x-a.x,b.z-a.z)>14.8)
 assert.match(build(g,c,i,'remove',false,grid),/Gardes/)
 assert.equal(guards({...c.cells[i],gap:3,porch:1}),1)
 assert.equal(patrols(freeWall(grid,{},lot(-5),lot(5)).patch).length,0)
})
test('un boulevard cyclable garde deux cases aux deux appuis et au milieu',()=>{
 const c=camp(),a=lot(-6),b=lot(3)
 const p=overpass(c,grid,a,b,'boulevard',500,flat,{greenway:true})
 assert.equal(p.deck.width,2)
 assert.equal(p.deck.id,'cycleway')
 assert.equal(Object.values(p.patch).filter(c=>c.id==='cycleway').length,4)
 const edges=[]
 drawOverpass(p.deck,flat,(...args)=>{if(args[5]===.032)edges.push(args)})
 for(let i=0;i<edges.length;i+=2){
  const a=edges[i],b=edges[i+1]
  assert.ok(Math.hypot(a[1]-b[1],a[3]-b[3])>1.9)
 }
 assert.equal(quoteLine(g,c,'boulevard',p,true).error,'')
 assert.equal(build(g,c,b.i,'remove',false,grid),'')
 assert.deepEqual(c.cells,{})
})
test('plaisance sur l’eau, phare permanent et bateaux réservés aux notables',()=>{
 const c=camp(),a=lot(6),b=lot(14,2)
 const plan=pierPlan(c,grid,a,b,'marina',flat)
 assert.equal(quoteLine(g,c,'marina',plan,true).error,'')
 const parts=[],draw=()=>marina(c,grid,flat,(...p)=>parts.push(p))
 assert.equal(draw(),0)
 assert.ok(parts.length>0)
 assert.equal(portOf(c),undefined)
 c.cells[lot(0).i]={id:'manor',h:4}
 assert.equal(draw(),1)
 c.cells[lot(2).i]={id:'castle',h:2}
 assert.ok(draw()>1)
 assert.ok(parts.flat().every(Number.isFinite))
})
test('un grand port conserve au plus deux halls et un phare croissant',()=>{
 const c=camp(),a=grid.lots[grid.nearest(7,-6)],b=grid.lots[grid.nearest(6,6)]
 const plan=pierPlan(c,grid,a,b,'port',flat)
 assert.equal(quoteLine(g,c,'port',plan,true).error,'')
 const main=portOf(c)
 function draw(){
  const parts=[]
  harbour(c,grid,flat,(...args)=>parts.push(args))
  assert.ok(parts.filter(p=>p[4]===.51&&p[6]===.78).length<=2)
  return parts.find(p=>p[7]===0xffdb78)[2]
 }
 const low=draw()
 for(const [i,cell] of Object.entries(c.cells))if(+i!==main)delete cell.piers
 c.cells[main].h=8
 assert.ok(draw()>low)
})

test('le quart de cercle extérieur reprend le profil des deux bras cyclables',()=>{
 const at=(x,z)=>lot(x,z).corners.find(p=>p.col===centre.col+x&&p.row===centre.row+z)
 for(const sign of [-1,1])for(const side of [-1,1]){
  const cells={},b=at(0,0)
  for(const end of [at(sign*2,0),at(0,side*2)]){
   const plan=traceLine(grid,cells,b,end,'boulevard')
   assert.equal(plan.count,2)
   Object.assign(cells,plan.patch)
  }
  const corner=grid.lots[b.faces.find(i=>!cells[i])]
  assert.equal(cycleCorners(corner,cells),0)
  for(const p of Object.values(cells))p.profile=2
  assert.equal(cycleCorners(corner,cells),1<<corner.corners.indexOf(b))
 }
})
test('un porche de château peut être refermé avec les règles normales',()=>{
 const game=initial(),c=camp()
 game.camps.push(c)
 game.catalog.castle.open=true
 const i=lot(0).i
 assert.equal(build(game,c,i,'castle',false,grid),'')
 assert.equal(build(game,c,i,'castle',false,grid),'')
 const path=new Map([[i,{}]])
 c.cells=porchDraft(game,c,grid,'castle',path).next.cells
 const close=porchDraft(game,c,grid,'castle',path,true)
 assert.equal(close.error,undefined)
 assert.equal(close.next.cells[i].porch,undefined)
})
test('les constructions ne font pas avancer la journée',()=>{
 const game=initial(),c=camp()
 game.camps.push(c)
 const i=lot(0).i
 assert.equal(build(game,c,i,'home',false,grid),'')
 assert.ok(c.stock.some(n=>n<999))
 assert.equal(game.day,1)
 advance(game)
 assert.equal(game.day,2)
})
test('port en diagonale sur un talus, prolongement et différentes classes de plaisanciers',()=>{
 const c=camp(),a=grid.lots[grid.nearest(5,-2)],b=grid.lots[grid.nearest(16,3)]
 const slope=(x,z)=>Math.max(0,(8-x)*.5)
 const p=pierPlan(c,grid,a,b,'marina',slope)
 assert.equal(p.error,undefined)
 Object.assign(c.cells,p.patch)
 const extension=pierPlan(c,grid,b,grid.lots[grid.nearest(18,-4)],'marina',slope)
 assert.equal(extension.error,undefined)
 Object.assign(c.cells,extension.patch)
 const parts=[],put=(...p)=>parts.push(p)
 for(const cell of Object.values(c.cells))drawPier(cell,slope,put)
 assert.ok(parts.every(p=>p.every(Number.isFinite)))
 c.style='breton'
 c.cells[lot(0).i]={id:'bank',h:2}
 assert.equal(marina(c,grid,slope,put),0)
 assert.ok(parts.some(p=>p[7]===0x181e24))
 c.cells[lot(-1).i]={id:'manor',h:1}
 assert.equal(fleetClass(c,grid).tier,1)
 assert.equal(marina(c,grid,slope,put),1)
 assert.equal(parts.filter(p=>p[4]===.94*1.48).length,2)
 c.cells[lot(-3).i]={id:'castle',h:3}
 assert.equal(fleetClass(c,grid).tier,2)
 assert.ok(marina(c,grid,slope,put)>1)
 assert.ok(parts.some(p=>p[4]===1.96))
})

test('le tracé diagonal passe directement par le sommet commun',async()=>{
 const {chord}=await import('../src/waterfront.js')
 const p=centre.corners[0]
 const a={x:p.x+.3*(centre.x-p.x),z:p.z+.3*(centre.z-p.z),i:centre.i}
 const other=p.faces.find(i=>i!==centre.i&&!centre.neighbors.includes(i))
 const b={x:2*p.x-a.x,z:2*p.z-a.z,i:other}
 assert.deepEqual(chord(grid,a,b).map(v=>v.lot.i),[centre.i,other])
})
