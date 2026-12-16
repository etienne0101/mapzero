import {clearance} from './commerce.js'

export const modules=['Caserne +1','Donjon +1','Chapelle +0','Galerie +0']
export function guards(cell){
 if(cell?.id!=='fortress')return 0
 let n=0
 for(let j=clearance(cell);j<cell.h;j++)if((cell.parts?.[j]??0)<2)n++
 return n
}

// Reassemble the stroke across parcel boundaries and adjoining gestures.
// Start at a loose end when possible. A closed ring can start anywhere.
export function patrols(cells){
 const nodes=new Map(),edges=new Set(),routes=[]
 function node(p){
  const key=Math.round(p.x*1000)+','+Math.round(p.z*1000)
  if(!nodes.has(key))nodes.set(key,new Set())
  return nodes.get(key)
 }
 for(const c of Object.values(cells))if(c.id==='wall')for(const [p,q] of c.spans??[]){
  if(!p.fortified)continue
  const e={p,q,a:node(p),b:node(q)}
  e.a.add(e);e.b.add(e);edges.add(e)
 }
 function follow(start){
  let at=start,length=0,steps=[]
  while(at.size){
   const e=at.values().next().value
   edges.delete(e);e.a.delete(e);e.b.delete(e)
   const [p,q]=at===e.a?[e.p,e.q]:[e.q,e.p]
   at=at===e.a?e.b:e.a
   const d=Math.hypot(q.x-p.x,q.z-p.z)
   if(!d)continue
   steps.push({p,q,d,start:length});length+=d
  }
  for(let s=0;s<length-1e-6;s+=15)routes.push({steps,start:s,len:Math.min(15,length-s)})
 }
 for(const n of nodes.values())if(n.size===1)follow(n)
 for(const e of edges)follow(e.a)
 return routes
}
export function place(route,t,sample){
 const s=route.start+route.len*t
 let low=0,high=route.steps.length-1
 while(low<high){
  const mid=(low+high)>>1
  if(route.steps[mid+1].start<=s)low=mid+1
  else high=mid
 }
 const {p,q,d,start}=route.steps[low]
 const w=(s-start)/d
 return {x:p.x+(q.x-p.x)*w,z:p.z+(q.z-p.z)*w,
  y:sample(p.x,p.z)*(1-w)+sample(q.x,q.z)*w+.73,yaw:Math.atan2(q.x-p.x,q.z-p.z)}
}
export function garrison(cells){
 const available=Object.values(cells).reduce((n,c)=>n+guards(c),0)
 const needed=patrols(cells).length
 return {available,needed,error:needed>available?'Gardes requis '+needed+' / '+available+' · Ajoute des casernes ou des donjons.':''}
}
export function watchtower(put,{x,y,z},wall,roof){
 const part=(shape,h,w,t,c)=>put(shape,x,y+h,z,w,t,w,c)
 part(6,-1,.46,.96,wall)
 part(6,-.1,.52,.1,0xe6d8bf)
 for(let k=0;k<8;k++){
  const a=Math.PI*k/4
  put(0,x+.22*Math.cos(a),y,z+.22*Math.sin(a),.09,.092,.09,wall,a)
 }
 part(6,0,.023,.36,roof)
 put(0,x+.074,y+.25,z,.15,.089,.016,0xb93438)
}
