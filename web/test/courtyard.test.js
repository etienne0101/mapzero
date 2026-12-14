import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,shape} from '../src/land.js'
import {defaults} from '../src/game.js'
import {townMesh} from '../src/mesh.js'
import {freeWall} from '../src/waterfront.js'
import {enclosures,courtPlans} from '../src/courtyard.js'
import {isStreet} from '../src/streets.js'
import {crossings,textiles} from '../src/festoons.js'
import {terraces,stairwells} from '../src/roof.js'

function setup(){
 const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
 const c={center:[0,0],field,site:shape(field,defaults),cells:{}}
 const grid=townMesh(c),hub=grid.lots[grid.hubs[0]]
 return {c,grid,hub}
}
// Walls drawn between free points, at any angle, around the hub.
function loop(grid,cells,points,closed=true){
 for(let k=0;k<points.length-(closed?0:1);k++){
  const a=points[k],b=points[(k+1)%points.length]
  const plan=freeWall(grid,cells,{...a,i:grid.nearest(a.x,a.z)},b)
  assert.equal(plan.error,'',JSON.stringify(plan.error))
  Object.assign(cells,plan.patch)
 }
}
const area=polys=>polys.reduce((s,{points:p})=>s+Math.abs(p.reduce((t,v,k)=>{const w=p[(k+1)%p.length];return t+v.x*w.z-w.x*v.z},0))/2,0)
test('une enceinte fermée en biais se remplit jusqu’au mur',()=>{
 const {c,grid,hub}=setup(),r=3.3
 const pts=[0,1,2,3,4,5].map(k=>({x:hub.x+r*Math.cos(k*Math.PI/3+.3),z:hub.z+r*Math.sin(k*Math.PI/3+.3)}))
 loop(grid,c.cells,pts)
 const fill=enclosures(grid,c.cells)
 const hexagon=3*Math.sqrt(3)/2*r*r
 assert.ok(Math.abs(area(fill)-hexagon)<.05*hexagon,area(fill)+' vs '+hexagon)
})
test('un mur ouvert ne remplit rien',()=>{
 const {c,grid,hub}=setup()
 loop(grid,c.cells,[{x:hub.x-3,z:hub.z-2},{x:hub.x+3,z:hub.z+1.5},{x:hub.x+1,z:hub.z+4}],false)
 assert.equal(enclosures(grid,c.cells).length,0)
})

function block(w,h){
 const {grid,c,hub}=setup()
 const at=(x,z)=>grid.lotAt(hub.col+x,hub.row+z).i
 const cells=c.cells
 for(let x=-1;x<=w;x++)for(let z=-1;z<=h;z++)
  if(x===-1||z===-1||x===w||z===h)cells[at(x,z)]={id:'home',h:2}
 return {grid,cells,at}
}
test('les petites cours et les grandes cours en L forment un jardin continu, même avec un porche',()=>{
 for(const [w,h] of [[1,1],[1,7],[9,8]]){
  const {grid,cells,at}=block(w,h)
  if(w>1)for(let x=0;x<4;x++)for(let z=0;z<5;z++)cells[at(x,z)]={id:'cafe',h:1}
  cells[at(w-1,h)].porch=1
  const plans=courtPlans(grid,cells,isStreet)
  assert.equal(plans.length,1)
  const [p]=plans
  assert.equal(p.lots.length,w*h-(w>1?20:0))
  assert.ok(p.lots.includes(p.centre))
  assert.ok(p.paths.has(at(w-1,h-1)))
  const triangles=[]
  const shade=textiles(grid,cells,grid.lots.map(()=>0),plans,(...t)=>triangles.push(t))
  assert.ok(shade.size&&triangles.flat(2).every(Number.isFinite))
  delete cells[at(w-1,h)]
  assert.equal(courtPlans(grid,cells,isStreet).length,0)
 }
})
test('un patio abaissé de plusieurs cases conserve une trémie',()=>{
 const {grid,cells,at}=block(3,2)
 const group=[]
 for(let x=0;x<3;x++)for(let z=0;z<2;z++){
  const i=at(x,z)
  group.push(i);cells[i]={id:'bar',h:1}
 }
 const plans=new Map(),decks=terraces(cells,grid,group,plans)
 assert.equal(plans.size,6)
 assert.equal(stairwells(cells,grid,decks).size,1)
})
test('fanions au-dessus des rues simples et doubles, façades basses et décalées',()=>{
 for(const width of [1,2]){
  const {grid,cells,at}=block(15,width)
  for(let x=0;x<15;x++){
   for(let z=0;z<width;z++)cells[at(x,z)]={id:width===1?'roman':'boulevard',h:1}
   cells[at(x,-1)].h=1
  }
  const spans=crossings(grid,cells)
  assert.ok(spans.length>=4&&spans.length<=5)
  assert.ok(spans.some(({a,b})=>Math.abs(grid.lots[a].col-grid.lots[b].col)===1))
  for(let j=1;j<spans.length;j++)assert.ok([3,4].includes(spans[j].row-spans[j-1].row))
  assert.deepEqual(crossings(grid,cells),spans)
 }
})
