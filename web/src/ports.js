import {N,M,X,Y,dirs} from './land.js'

// Flood from the survey boundary through water with a navigable core.
// Cache only the next step per pixel. Tiny inland pools have no outlet.
const surveys=new WeakMap()
function channels(water){
 if(surveys.has(water))return surveys.get(water)
 const next=new Int32Array(N*N).fill(-1),queue=[]
 for(let i=0;i<next.length;i++){
  if(!water[i]||Math.abs(X(i))>=M||Math.abs(Y(i))>=M||!dirs.every(d=>water[i+d]))continue
  next[i]=-2
  if(Math.max(Math.abs(X(i)),Math.abs(Y(i)))===M-1){next[i]=i;queue.push(i)}
 }
 for(const i of queue)for(const d of dirs)if(next[i+d]===-2){
  next[i+d]=i;queue.push(i+d)
 }
 surveys.set(water,next)
 return next
}
export function berth(c,lot){
 if(!lot?.open)return
 const {water}=c.field,next=channels(water),r=lot.r
 for(const d of dirs){
  if(!water[r+d]||next[r+2*d]==null||next[r+2*d]<0)continue
  return {shore:r+d,channel:r+2*d}
 }
}
export function portOf(c){
 for(const i in c.cells)if(c.cells[i].id==='port')return +i
}
export function approach(c,i){
 const {channel,shore}=c.cells[i],next=channels(c.field.water)
 const path=[shore,channel]
 while(path.length<16){
  const j=next[path.at(-1)]
  if(j<0||j===path.at(-1))break
  path.push(j)
 }
 return path.map(j=>({x:X(j),z:Y(j)}))
}
export const seaLink=(g,a,b)=>g.shipping?.find(r=>r.a===a&&r.b===b||r.a===b&&r.b===a)
export function openLine(g,a,b,route=null){
 if(a===b||seaLink(g,a,b))return 'Ligne invalide ou déjà ouverte.'
 const from=g.camps[a],to=g.camps[b]
 if(portOf(from)==null||portOf(to)==null)return 'Il faut un port dans chaque camp.'
 const rad=Math.PI/180,[x,y]=from.center,[u,v]=to.center
 const h=Math.sin((y-v)*rad/2)**2+Math.cos(y*rad)*Math.cos(v*rad)*Math.sin((x-u)*rad/2)**2
 const km=12742*Math.asin(Math.min(1,Math.sqrt(h)))
 g.shipping??=[]
 g.shipping.push({a,b,km,sea:true,...route})
 return ''
}
export function atSea(g,a){
 return [...g.transit,...g.mail].some(m=>m.sea&&(m.a===a||m.b===a)&&m.due>=g.day)
}

// Only a completed level at both ends can increase the line's throughput.
export function portCapacity(g,r){
 const level=Math.min(...[r.a,r.b].map(k=>{
  const c=g.camps[k]
  return c.cells[portOf(c)]?.h??0
 }))
 return {level,goods:40*level,people:12*level}
}
export function remaining(g,r,a){
 const limit=portCapacity(g,r)
 for(const m of [...g.transit,...g.mail])if(m.sea&&m.sent===g.day&&m.a===a&&!m.returning){
  limit.people-=m.visitors||0
  limit.goods-=m.goods.reduce((n,v)=>n+v,0)+(m.books||0)
 }
 return limit
}
