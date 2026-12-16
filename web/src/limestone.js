// Reserve the underlying lots, never the building grid. Editing any one
// of these lots invalidates the owning 12-unit sector in updateForest.
import {N,S} from './land.js'
export function limestoneSites(grid,scape,links,anchor,h){
 const sites=new Map(),taken=new Set()
 const {ground,coast,seed}=scape
 for(const lot of grid.lots){
  const {r,i,x,z}=lot
  const edge=coast[r]<=2
  const chance=ground[r]===2?.11:edge?.078:.014
  if(((Math.imul(i+seed,1597334677)>>>0)/4294967296)>chance||
   !scape.soil[r]||[1,4,7,8].includes(ground[r])||taken.has(i)||
   Math.hypot(x-anchor.x,z-anchor.z)<3)continue
  const near=[...new Set(lot.corners.flatMap(c=>c.faces))]
  if(near.some(j=>taken.has(j)||links.has(grid.lots[j].r)))continue
  if(h&&near.some(j=>{
   const k=grid.lots[j].r
   return coast[k]<=1||ground[k]===3||Math.hypot(h[k+1]-h[k-1],h[k+N]-h[k-N])>S*.5
  }))continue
  for(const j of near)taken.add(j)
  sites.set(i,{limestone:true,x,z,seed:r,near})
 }
 return {sites,taken}
}

const chalk=[0xd7caae,0xf4ead9,0xbfb4a3,0xeee6db,0xcdc6b8]
const leaves=[0x70723b,0x53632e,0x8b9051]
// Reuse the same faceted blobs as shrubs and distant trees. The basal
// skirt sinks into the slope and the upper ledges split along one joint.
export function ledges(emit,p,sample,rand,detailed){
 const {seed,x,z}=p
 const r=k=>rand(seed+k*43)
 const angle=r(1)*3.14,cs=Math.cos(angle),sn=Math.sin(angle)
 const size=r(2)>.52?1:.52+.34*r(3)
 const height=.27+.15*r(4)
 emit(5,x,sample(x,z)-.15,z,3.23*size,height+.17,2.78*size,chalk[0],angle,0,'far')
 if(!detailed)return
 // One fractured spine, then a staggered fan of detached shelves.
 const count=size===1?5:3
 for(let k=0;k<count;k++){
  const theta=k*2.4+r(18+k)*.64
  const a=k?Math.cos(theta)*size:0,b=k?Math.sin(theta)*size:0
  const u=x+cs*a+sn*b,v=z-sn*a+cs*b
  const h=height*(k?.42+.58*r(21+k):1.09),y=sample(u,v)
  const w=(k?1.34+.63*r(31+k):2.62)*size,d=(k?.92+.49*r(41+k):2.04)*size
  const turn=angle+(r(51+k)-.5)*.66
  emit(5,u,y-.18,v,w,h+.19,d,chalk[k],turn,.14*(r(k)-.5),'near',true)
  if(k===0||k===2)emit(5,u+.13,y+h*.48,v-.12,w*.87,h*.72,d*.81,chalk[1],turn,-.07,'near',true)
 }
 for(let k=0;k<3;k++){
  const theta=k*2.4+r(18+k)*.64
  const a=k?Math.cos(theta)*size:.25*size,b=k?Math.sin(theta)*size:-.28*size
  const u=x+cs*a+sn*b,v=z-sn*a+cs*b,s=.26+.32*r(78+k)
  const crown=height*(k?.42+.58*r(21+k):1.09)
  emit(5,u,sample(u,v)+crown*(k===1?.68:.86),v,s,s*.71,s*.88,leaves[k],angle+k,0,'near')
 }
}
