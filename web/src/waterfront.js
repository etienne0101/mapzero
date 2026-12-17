import {promenade,snapQuay,plantQuay} from './promenade.js'
import {S,N,M,X,Y,dirs} from './land.js'
import {crossesStreet} from './roadside.js'
import {isStreet} from './streets.js'
export const waterfront=id=>id==='quay'||id==='bridge'
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)


// Split the actual pointer chord at parcel boundaries, independent of grid axes.
export function freeWall(grid,cells,a,b,fortified=false){
 const length=distance(a,b),patch={}
 if(length<.12)return {error:'Éloigne le point d’arrivée.'}
 let lot=grid.lots[a.i],t=0
 const dx=b.x-a.x,dz=b.z-a.z
 const at=k=>({x:a.x+dx*k,z:a.z+dz*k})
 while(t<1){
  if(!lot?.open||crossesStreet(lot,cells)||cells[lot.i]&&cells[lot.i].id!=='wall')return {error:'Le mur traverse une case indisponible.'}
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
  const old=cells[lot.i],p={...at(t),fortified,d:t*length,end:t===0},q={...at(stop),d:stop*length,end:stop===1}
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
  // A diagonal can pass exactly through a shared vertex. Select the
  // outgoing face, not one of the side faces touched only at that point.
  if(stop<1){
   const x=a.x+dx*stop,z=a.z+dz*stop
   const corner=lot.corners?.find(p=>Math.hypot(p.x-x,p.z-z)<1e-7)
   if(corner?.faces){
    const u=x+dx*1e-6,v=z+dz*1e-6
    const beyond=corner.faces.find(i=>i!==lot.i&&grid.lots[i].corners.every((p,k,ring)=>{
     const q=ring[(k+1)%4]
     return (q.x-p.x)*(v-p.z)-(q.z-p.z)*(u-p.x)>=-1e-10
    }))
    next=beyond??next
   }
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
 if(id==='quay')return promenade(c,grid,snapQuay(c,grid,a),snapQuay(c,grid,b))
 const water=l=>c.field.water[l.r]
 const free=l=>!c.cells[l.i]||isStreet(c.cells[l.i].id)&&!waterfront(c.cells[l.i].id)
 const landing=!b.open&&!water(b)&&!blocked?.[b.r]&&Math.max(Math.abs(X(b.r)),Math.abs(Y(b.r)))<M-2
 if(!a.open||!b.open&&!landing||!free(a)||!free(b)||a===b)return {error:'Choisis deux berges libres.'}
 const len=distance(a,b)
 if(len*S>span)return {error:'Portée maximale · '+span+' m'}
 {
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

}
// Resample the chord independently of parcel boundaries. A grazing
// crossing can otherwise generate tiny spans with a full pier on each.
export function riverDeck(points,kind,sample,width=kind==='double'?1.06:.96){
 const a=points[0],b=points.at(-1),len=distance(a,b)
 if(len<.001)return null
 const start=sample(a.x,a.z),end=sample(b.x,b.z)
 const rise=Math.min(len*(kind==='wood'?.046:.083),kind==='double'?1.65:kind==='stone'?.93:.36)
 const level=t=>start+(end-start)*t+rise*Math.sin(Math.PI*t)**2+.012
 for(const p of points)p.deck=level(distance(a,p)/len)
 const n=Math.max(6,Math.ceil(len*3))
 const path=Array.from({length:n+1},(_,i)=>{
  const t=i/n
  return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,deck:level(t)}
 })
 return {points:path,width,id:'bridge',kind}
}

export function riverSpans(cells,sample,visit){
 const next=new Set(),bridges=[]
 for(const [key,c] of Object.entries(cells))if(c.id==='bridge'&&c.point){
  bridges.push(+key);next.add(c.next)
 }
 for(const i of bridges)if(!next.has(i)){
  const points=[]
  for(let c=cells[i];c?.id==='bridge'&&points.length<=bridges.length;c=cells[c.next])points.push(c.point)
  const deck=riverDeck(points,cells[i].kind,sample)
  if(deck)visit(deck)
 }
}

export function drawDeck(cell,cells,sample,put,latitude=55){
 if(cells[cell.join]?.id==='quay')drawDeck({...cell,join:null,next:cell.join,ornament:-1},cells,sample,put,latitude)
 const p=cell.point,q=cells[cell.next]?.point
 if(!q||distance(p,q)<.001)return
 const quay=cell.id==='quay',length=distance(p,q),u=(q.x-p.x)/length,v=(q.z-p.z)/length
 const angle=Math.atan2(-v,u),x=(p.x+q.x)/2,z=(p.z+q.z)/2
 const h=p=>p.deck??sample(p.x,p.z)+.085,y=(h(p)+h(q))/2
 const run=Math.hypot(length,h(q)-h(p)),slope=Math.atan2(h(q)-h(p),length)
 const beam=(b,a,w,t,color)=>put(0,x-b*v,y+a,z+b*u,run+.065,t,w,color,angle,slope)
 if(quay){
  // Dressed stone embankment: a battered face toward the water, a paved
  // walk, a coping stone along the edge and a bollard every other joint.
  const w=cell.water??{x:0,z:0},side=(-v*w.x+u*w.z)<0?-1:1
  const bx=x+side*v*.326,bz=z-side*u*.326
  if(cell.ornament===0)plantQuay(put,bx,y+.012,bz,angle,Math.abs(latitude)<=50)
  if(cell.ornament===2){
   put(0,bx,y+.061,bz,.39,.025,.105,0x96522e,angle)
   put(0,bx+side*v*.047,y+.09,bz-side*u*.047,.39,.065,.022,0xb77444,angle)
   for(const j of [-1,1])put(0,bx+j*u*.14,y,bz+j*v*.14,.031,.065,.09,0x354442,angle)
  }
  beam(0,-.42,.94,.4,0x9a8b76)
  beam(side*.36,-.5,.2,.44,0x86796a)
  beam(-side*.06,-.03,.8,.04,0xcdbd9c)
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
}

// Keep the masonry separate from the shared continuous road surface.
export function piers({points,width:wide,kind},sample,put){
 const n=points.length-1,spans=Math.max(1,Math.round(distance(points[0],points[n])/1.7))
 const stone=0xbcae95,dark=0x9c8e78
 for(let j=0;j<spans;j++){
  const p=points[Math.round(n*j/spans)],q=points[Math.round(n*(j+1)/spans)]
  const length=distance(p,q),u=(q.x-p.x)/length,v=(q.z-p.z)/length
  const angle=Math.atan2(-v,u),x=(p.x+q.x)/2,z=(p.z+q.z)/2
  const y=(p.deck+q.deck)/2,lean=q.deck-p.deck
  const water=sample(x,z)-.16,bottom=y-.07
  if(bottom<=water+.04)continue
  if(kind==='wood'){
   const base=sample(p.x,p.z)-.25
   if(p.deck>base+.07)put(0,p.x,base,p.z,.18,p.deck-base-.07,wide*.86,dark,angle)
   continue
  }
  const double=kind==='double'&&bottom-water>.68
  const along=(t,yy,w,hh,c,d=wide-.04)=>put(0,x+u*t*length,yy+lean*t,z+v*t*length,w,hh,d,c,angle)
  function arcade(lo,hi,parts){
   const span=1/parts,rise=hi-lo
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
   put(6,lx,p.deck+.15,lz,.025,.22,.025,0x2d2a27)
   put(5,lx,p.deck+.37,lz,.06,.06,.06,0xf3d68a)
  }
 }
}
