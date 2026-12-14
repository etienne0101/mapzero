import TinyQueue from 'tinyqueue'
import {N,X,Y} from './land.js'
import {isStreet} from './streets.js'

// Shore normals and the width of the tidal strip depend on the survey,
// not on the mouse. Compute them once, only near the water.
const coasts=new WeakMap()
function strip(c,l){
 if(!l)return
 const wet=!!c.field.water[l.r]
 if(!l.open&&(!wet||![1,-1,N,-N].some(d=>c.site.mask[l.r+d])))return
 if(coasts.has(l))return coasts.get(l)
 let x=0,z=0,near=Infinity
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const r=l.r+i+j*N
  if(!!c.field.water[r]===wet)continue
  const dx=X(r)-l.x,dz=Y(r)-l.z,d=Math.hypot(dx,dz)
  near=Math.min(near,d);x+=(wet?-dx:dx)/(d*d);z+=(wet?-dz:dz)/(d*d)
 }
 const n=Math.hypot(x,z)||1
 const value=near<=2.62?{near,wet,x:x/n,z:z/n}:null
 coasts.set(l,value)
 return value
}
const free=(c,l)=>!c.cells[l.i]||isStreet(c.cells[l.i].id)&&c.cells[l.i].id!=='bridge'
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export function snapQuay(c,grid,lot){
 if(!lot)return
 const queue=[lot],seen=new Set(queue)
 let best,score=4.6
 for(const l of queue){
  const d=distance(l,lot)
  if(d>4.3)continue
  const s=strip(c,l)
  if(s&&free(c,l)){
   const cost=d+(s.wet?1.25:0)+Math.max(0,s.near-1.12)*2.2-(c.cells[l.i]?.id==='quay'?.35:0)
   if(cost<score){best=l;score=cost}
  }
  for(const j of l.neighbors){
   const p=grid.lots[j]
   if(p&&!seen.has(p)){queue.push(p);seen.add(p)}
  }
 }
 return best
}
export function promenade(c,grid,a,b){
 if(!a||!b||a===b)return {error:'Choisis deux points distincts près de l’eau.'}
 const open=new TinyQueue([{l:a,cost:0,f:0}],(u,v)=>u.f-v.f)
 const prev=new Map([[a,null]]),cost=new Map([[a,0]])
 while(open.length){
  const n=open.pop(),l=n.l
  if(l===b)break
  if(n.cost!==cost.get(l))continue
  for(const j of new Set(l.corners.flatMap(v=>v.faces))){
   const p=grid.lots[j],s=strip(c,p)
   if(!s||!free(c,p)&&c.cells[p.i].id!=='port')continue
   const g=n.cost+distance(l,p)*(1+(s.wet?1.1:0)+Math.max(0,s.near-1.12)*3)
   if(g>=(cost.get(p)??Infinity))continue
   cost.set(p,g);prev.set(p,l);open.push({l:p,cost:g,f:g+distance(p,b)})
  }
 }
 if(!prev.has(b))return {error:'Rive coupée · Choisis un point sur le même bord.'}
 const path=[]
 for(let l=b;l;l=prev.get(l))path.push(l)
 path.reverse()
 const existing=l=>['quay','port'].includes(c.cells[l.i]?.id)
 let pts=path.map(l=>{
  if(existing(l))return c.cells[l.i].point??{x:l.x,z:l.z}
  const w=strip(c,l),d=w.wet?-.43:Math.max(.12,Math.min(.52,w.near-.6))
  return {x:l.x+d*w.x,z:l.z+d*w.z}
 })
 for(let j=0;j<3;j++)pts=pts.map((p,k)=>!k||!pts[k+1]||existing(path[k])?p:
  {x:(pts[k-1].x+2*p.x+pts[k+1].x)/4,z:(pts[k-1].z+2*p.z+pts[k+1].z)/4})
 const group='quay:'+a.i+'-'+b.i,patch={}
 for(let k=0;k<path.length;k++){
  const l=path[k]
  if(existing(l))continue
  const prior=c.cells[l.i],prev=path[k-1]
  patch[l.i]={id:'quay',group,h:1,prior,point:pts[k],next:path[k+1]?.i,water:strip(c,l),ornament:k%4,
   join:prev&&existing(prev)?prev.i:undefined}
 }
 const count=Object.keys(patch).length
 return {count,patch,error:count?'':'Promenade déjà aménagée.'}
}
export function plantQuay(put,x,y,z,angle,palm){
 const part=(shape,h,w,t,d,c)=>put(shape,x,y+h,z,w,t,d,c,angle)
 part(6,0,.17,.118,.17,0xb26441);part(6,.102,.194,.04,.194,0xd89561)
 part(6,.142,.156,.011,.156,0x594735)
 part(6,.15,.042,palm?.55:.34,.042,0x805035)
 if(palm){
  for(let j=0;j<8;j++){
   const a=angle+2.4*j,r=j%2?.128:.1
   put(5,x+r*Math.cos(a),y+.63+(j%2)*.094,z+r*Math.sin(a),.38,.075,.105,j%2?0x67894a:0x376449,-a,j%2?.22:-.41)
  }
 }else{
  part(2,.38,.35,.43,.35,0x507842);part(5,.62,.27,.25,.27,0x82984d)
 }
}
