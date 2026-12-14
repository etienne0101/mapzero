import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,shape} from '../src/land.js'
import {defaults} from '../src/game.js'
import {townMesh} from '../src/mesh.js'
import {freeWall} from '../src/waterfront.js'
import {enclosures} from '../src/courtyard.js'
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
