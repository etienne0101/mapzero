import {S,N,M,X,Y,dirs} from './land.js'
import {isStreet} from './streets.js'
export const waterfront=id=>id==='quay'||id==='bridge'
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
const xy=p=>({x:p.x,z:p.z})

// Split the actual pointer chord at parcel boundaries, independent of grid axes.
export function freeWall(grid,cells,a,b){
 const length=distance(a,b),patch={}
 if(length<.12)return {error:'Éloigne le point d’arrivée.'}
 let lot=grid.lots[a.i],t=0
 const dx=b.x-a.x,dz=b.z-a.z
 const at=k=>({x:a.x+dx*k,z:a.z+dz*k})
 while(t<1){
  if(!lot?.open||cells[lot.i]&&cells[lot.i].id!=='wall')return {error:'Le mur traverse une case indisponible.'}
  let stop=1,next
  for(const e of lot.edges){
   const u=e.q.x-e.p.x,v=e.q.z-e.p.z,det=dx*v-dz*u
   if(Math.abs(det)<1e-9)continue
   const x=e.p.x-a.x,z=e.p.z-a.z
   const k=(x*v-z*u)/det,s=(x*dz-z*dx)/det
   if(k>t+1e-7&&k<stop&&s>=-1e-7&&s<=1+1e-7){stop=k;next=e.a===lot.i?e.b:e.a}
  }
  // Points carry their distance along the stroke so posts can be spaced
  // evenly, whatever the parcel boundaries the stroke happens to cross.
  const old=cells[lot.i],p={...at(t),d:t*length,end:t===0},q={...at(stop),d:stop*length,end:stop===1}
  const spans=old?.spans??[]
  if(!spans.some(([x,y])=>Math.min(distance(x,p)+distance(y,q),distance(x,q)+distance(y,p))<.08))
   patch[lot.i]={id:'wall',h:1,...old,spans:[...spans,[p,q]]}
  t=stop;lot=grid.lots[next]
 }
 return {patch,count:Math.ceil(length),error:Object.keys(patch).length?'':'Mur déjà construit.'}
}
// Every parcel a straight stroke crosses, in order, whatever its heading.
export function chord(grid,a,b){
 const out=[],dx=b.x-a.x,dz=b.z-a.z
 let lot=grid.lots[a.i],t=0
 while(lot&&t<1&&out.length<400){
  if(out.at(-1)?.lot!==lot)out.push({lot,t})
  let stop=1,next
  for(const e of lot.edges){
   const u=e.q.x-e.p.x,v=e.q.z-e.p.z,det=dx*v-dz*u
   if(Math.abs(det)<1e-9)continue
   const x=e.p.x-a.x,z=e.p.z-a.z
   const k=(x*v-z*u)/det,s=(x*dz-z*dx)/det
   if(k>t+1e-7&&k<stop&&s>=-1e-7&&s<=1+1e-7){stop=k;next=e.a===lot.i?e.b:e.a}
  }
  out.at(-1).end=stop
  t=stop;lot=next>=0?grid.lots[next]:null
 }
 return out
}
// Three bridge types, priced per parcel crossed.
export const bridgeTypes={
 wood:{name:'Pont de bois',cost:[6,1,0,0,0]},
 stone:{name:'Pont de pierre',cost:[1,7,0,0,0]},
 double:{name:'Double pont de pierre',cost:[2,13,0,1,0]}
}
// A lot touches the water through the raster or through an adjacent lot:
// the irregular mesh does not always land lot centres on the raster cells.
export function bank(c,l,grid){
 const water=c.field.water
 return !!l?.open&&!water[l.r]&&(dirs.some(d=>water[l.r+d]||water[l.r+d+N]||water[l.r+d-N])||
  !!grid&&l.neighbors.some(j=>grid.lots[j]&&water[grid.lots[j].r]))
}
// Follow contiguous shore parcels. A bridge instead crosses one continuous
// strip of water, between two dry, accessible approaches.
export function crossing(c,grid,a,b,id,span,blocked,kind='wood'){
 const quay=id==='quay',water=l=>c.field.water[l.r]
 const free=l=>!c.cells[l.i]||isStreet(c.cells[l.i].id)&&!waterfront(c.cells[l.i].id)
 const landing=!quay&&!b.open&&!water(b)&&!blocked?.[b.r]&&Math.max(Math.abs(X(b.r)),Math.abs(Y(b.r)))<M-2
 if(!a.open||!b.open&&!landing||!free(a)||!free(b)||a===b)return {error:'Choisis deux berges libres.'}
 if(quay&&(!bank(c,a,grid)||!bank(c,b,grid)))return {error:'Les deux points doivent longer l’eau.'}
 const len=distance(a,b)
 if(!quay&&len*S>span)return {error:'Portée maximale · '+span+' m'}
 if(!quay){
  // A bridge runs dead straight from bank to bank, at any heading. It may
  // pass over islets and sandbanks, never over a building.
  const run=chord(grid,a,b)
  if(run.at(-1)?.lot!==b)return {error:'Choisis deux rives opposées.'}
  const inner=run.slice(1,-1).map(r=>r.lot)
  if(!inner.some(water))return {error:'Le pont doit franchir l’eau.'}
  if(inner.some(l=>c.cells[l.i]&&(waterfront(c.cells[l.i].id)||!isStreet(c.cells[l.i].id))))return {error:'Le pont croise une construction.'}
  const type=bridgeTypes[kind]?kind:'wood',patch={},group=id+':'+run.map(r=>r.lot.i).join('.')
  run.forEach(({lot,t,end},k)=>{
   const m=k===0?0:k===run.length-1?1:(t+end)/2
   patch[lot.i]={id,h:1,group,kind:type,...(landing&&lot===b?{landing:b.r}:null),point:{x:a.x+(b.x-a.x)*m,z:a.z+(b.z-a.z)*m},next:run[k+1]?.lot.i,prior:c.cells[lot.i]}
  })
  return {count:run.length,patch,kind:type}
 }
 const queue=[a],prev=new Map([[a,null]])
 for(const l of queue){
  if(l===b)break
  // Quays may also step diagonally, through a shared corner, so that a
  // stepped shoreline still reads as one continuous bank.
  const steps=quay?new Set(l.neighbors.flatMap(j=>[j,...(grid.lots[j]?.neighbors??[])])):l.neighbors
  for(const j of steps){
   const p=grid.lots[j]
   if(!p||prev.has(p)||!free(p))continue
   if(quay&&Math.hypot(p.x-l.x,p.z-l.z)>1.6)continue
   if(quay?!bank(c,p,grid):p!==b&&!water(p))continue
   if(!quay&&Math.abs((p.x-a.x)*(b.z-a.z)-(p.z-a.z)*(b.x-a.x))>len*1.15)continue
   prev.set(p,l);queue.push(p)
  }
 }
 if(!prev.has(b))return {error:quay?'Rive interrompue · Rapproche les points':'Choisis deux rives opposées.'}
 const path=[]
 for(let p=b;p;p=prev.get(p))path.unshift(p)
 if(!quay&&path.length<3)return {error:'Le pont doit franchir l’eau.'}
 const patch={},group=id+':'+path.map(l=>l.i).join('.')
 // A bridge runs straight. A quay is pushed onto the water's edge, then
 // relaxed a few times so it bends with the shore instead of stepping.
 const toWater=quay?path.map(l=>{
  let x=0,z=0,n=0
  for(const j of new Set(l.neighbors.flatMap(j=>[j,...(grid.lots[j]?.neighbors??[])]))){
   const w=grid.lots[j]
   if(w&&water(w)){x+=w.x-l.x;z+=w.z-l.z;n++}
  }
  const len=Math.hypot(x,z)||1
  return n?{x:x/len,z:z/len}:{x:0,z:0}
 }):null
 let points=path.map((p,k)=>quay?{x:p.x+.32*toWater[k].x,z:p.z+.32*toWater[k].z}:
  k&&k<path.length-1?{x:a.x+(b.x-a.x)*k/(path.length-1),z:a.z+(b.z-a.z)*k/(path.length-1)}:xy(p))
 if(quay)for(let pass=0;pass<3;pass++)points=points.map((p,k)=>!k||k===points.length-1?p:
  {x:(points[k-1].x+2*p.x+points[k+1].x)/4,z:(points[k-1].z+2*p.z+points[k+1].z)/4})
 for(let k=0;k<path.length;k++){
  const i=path[k].i
  patch[i]={id,h:1,group,...(landing&&i===b.i?{landing:b.r}:null),point:points[k],next:path[k+1]?.i,prior:c.cells[i],...(quay?{water:toWater[k]}:null)}
 }
 return {count:path.length,patch}
}
export function drawDeck(cell,cells,sample,put){
 const p=cell.point,q=cells[cell.next]?.point
 if(!q)return
 const quay=cell.id==='quay',length=distance(p,q),u=(q.x-p.x)/length,v=(q.z-p.z)/length
 const angle=Math.atan2(-v,u),x=(p.x+q.x)/2,z=(p.z+q.z)/2
 const h=p=>p.deck??sample(p.x,p.z)+.085,y=(h(p)+h(q))/2
 const run=Math.hypot(length,h(q)-h(p)),slope=Math.atan2(h(q)-h(p),length)
 const beam=(b,a,w,t,color)=>put(0,x-b*v,y+a,z+b*u,run+.065,t,w,color,angle,slope)
 if(quay){
  // Dressed stone embankment: a battered face toward the water, a paved
  // walk, a coping stone along the edge and a bollard every other joint.
  const w=cell.water??{x:0,z:0},side=(-v*w.x+u*w.z)<0?-1:1
  beam(0,-.42,.86,.4,0x9a8b76)
  beam(side*.36,-.5,.2,.44,0x86796a)
  beam(-side*.06,-.03,.7,.04,0xcdbd9c)
  beam(side*.37,-.02,.1,.07,0xe0d3b6)
  put(6,p.x,h(p)-.44,p.z,.84,.43,.84,0x9a8b76)
  put(6,p.x,h(p)-.06,p.z,.7,.07,.7,0xcdbd9c)
  if(cell.bollard??((Math.round(p.x*7+p.z*13)&1)===0)){
   const bx=p.x-side*v*.37,bz=p.z+side*u*.37
   put(6,bx,h(p)+.03,bz,.075,.11,.075,0x3e3b37)
   put(6,bx,h(p)+.13,bz,.1,.03,.1,0x3e3b37)
  }
  return
 }
 if(cell.kind==='stone'||cell.kind==='double'){
  // Dressed stone: a paved deck between parapets, a pier at each joint
  // and a stepped arch ring under each span. The double bridge adds a
  // lower arcade, wider piers and a broader roadway.
  const double=cell.kind==='double',wide=double?1.02:.86,stone=0xbcae95,dark=0x9c8e78,pave=0xd2c4a6
  beam(0,-.2,wide,.2,stone)
  beam(0,-.005,wide-.1,.03,pave)
  for(const s of [-1,1]){
   beam(s*(wide/2-.04),0,.08,.13,stone)
   beam(s*(wide/2-.04),.13,.1,.025,0xe1d5bb)
  }
  // Arcades drawn in vertical slices: each slice fills from the arch's
  // intrados up to the level above, so the round openings read clearly.
  const water=sample(x,z),bottom=y-.2,lean=(h(q)-h(p))
  const along=(t,yy,w,hh,c,d=wide-.04)=>put(0,x+u*t*length,yy+lean*t,z+v*t*length,w,hh,d,c,angle)
  function arcade(lo,hi,parts){
   const span=1/parts,rise=Math.max(.06,hi-lo)
   for(let n=0;n<parts;n++){
    const c0=-.5+span*(n+.5)
    // Pier at the start of each arch, slightly wider than the slices.
    along(-.5+span*n,water-.3,length*span*.2,lo-water+.3+rise*.3,dark,wide+.06)
    for(let k=0;k<8;k++){
     const f=(k+.5)/8-.5,t=c0+f*span*.8,curve=lo+rise*.3+rise*.66*Math.sqrt(1-(2*f)**2)
     along(t,curve,length*span*.8/8+.01,hi-curve,stone)
    }
   }
  }
  if(double){
   const mid=water+(bottom-water)*.52
   arcade(water,mid,1)
   along(0,mid,length+.02,.035,0xcabda3,wide+.04)
   arcade(mid+.035,bottom,1)
  }else arcade(water,bottom,1)
  // Cutwater at the foot of each pier, and a lamp on every other pier.
  put(0,p.x,water-.3,p.z,double?.44:.34,.42,wide+.2,0x8c806c,angle)
  if((Math.round(p.x*5+p.z*11)&1)===0)for(const s of [-1,1]){
   const lx=p.x-s*v*(wide/2-.04),lz=p.z+s*u*(wide/2-.04)
   put(6,lx,h(p)+.15,lz,.025,.22,.025,0x2d2a27)
   put(5,lx,h(p)+.37,lz,.06,.06,.06,0xf3d68a)
  }
  return
 }
 // Planks stand proud of the stringer so the two never share a top face.
 beam(0,-.17,.8,.15,0x885435)
 beam(0,-.03,.74,.04,0xc39261)
 for(let k=1;k<4;k++){
  const t=k/4-.5
  put(0,x+u*t*length,y-.03+(h(q)-h(p))*t+.04,z+v*t*length,.035,.006,.72,0x9e7148,angle,0)
 }
 // Joint cover between two angled segments, flush under the planks.
 put(6,p.x,h(p)-.17,p.z,.74,.164,.74,0xc39261)
 for(const s of [-1,1]){
  beam(s*.37,0,.055,.042,0x76513a)
  beam(s*.37,.18,.033,.035,0xd9ad76)
  put(0,p.x-s*v*.37,h(p)-.17,p.z+s*u*.37,.075,.4,.075,0x63412d,angle)
 }
 const base=sample(p.x,p.z)
 put(0,p.x,base-.18,p.z,.25,h(p)-base+.12,.7,0x918371,angle)
}
