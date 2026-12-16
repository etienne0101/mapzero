import {lattice} from './mesh.js'
import {residences} from './commerce.js'

// Lot numbering depends on the original crop. Recover just the four
// neighbours for an inactive camp, without retaining its 3D mesh.
const topology=new WeakMap()
export function manors(c,grid){
 const remaining=new Set(Object.keys(c.cells).filter(i=>c.cells[i].id==='manor').map(Number))
 const groups=new Map()
 if(!remaining.size)return groups
 let adjacent=i=>grid?.lots[i]?.neighbors??[]
 if(!grid&&remaining.size>1&&c.meshSeed!=null){
  let layout=topology.get(c.center)
  if(!layout||layout.angle!==c.meshAngle){
   const faces=lattice(c.meshSeed,c.meshAngle),index=new Map(faces.map(([p],i)=>[p.id,i]))
   layout={stride:faces[0][3].id-faces[0][0].id,angle:c.meshAngle,ids:faces.map(([p])=>p.id),index}
   topology.set(c.center,layout)
  }
  adjacent=i=>[1,-1,layout.stride,-layout.stride].map(d=>layout.index.get(layout.ids[i]+d))
 }
 for(const i of remaining){
  const lots=[i]
  remaining.delete(i)
  for(const j of lots)for(const k of adjacent(j))if(remaining.delete(k))lots.push(k)
  groups.set(i,lots)
 }
 return groups
}
export const units=(cell,i,groups)=>cell.id==='manor'?Number(groups.has(i)):residences(cell)
