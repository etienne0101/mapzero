import {seaLink} from './ports.js'

// Boats under way between two camps, placed along the drawn channel. A trip
// fills the days from its departure to its arrival day included; `phase`
// (0 to 1) is the time of day, so a boat leaves port on its departure day
// and ties up during its arrival day.
const rad=Math.PI/180
function measure(path){
 const lengths=[0]
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],[u,v]=path[i]
  lengths.push(lengths[i-1]+Math.hypot((u-x)*Math.cos((y+v)*rad/2),v-y))
 }
 return lengths
}
export function along(path,t){
 const lengths=measure(path),goal=Math.max(0,Math.min(1,t))*lengths.at(-1)
 let i=1
 while(i<path.length-1&&lengths[i]<goal)i++
 const [x,y]=path[i-1],[u,v]=path[i],span=lengths[i]-lengths[i-1]||1,k=(goal-lengths[i-1])/span
 const bearing=Math.atan2((u-x)*Math.cos(y*rad),v-y)/rad
 return {at:[x+(u-x)*k,y+(v-y)*k],bearing}
}
export function voyages(g,phase){
 const boats=[]
 for(const m of [...(g.transit??[]),...(g.mail??[])]){
  if(!m.sea||m.received||m.sent==null||m.due<g.day||m.sent>g.day)continue
  const line=seaLink(g,m.a,m.b)
  if(!line?.path?.length)continue
  const path=line.a===m.a?line.path:[...line.path].reverse()
  // Ties up at about 2 p.m. on the arrival day, then stays at the quay.
  const raw=(g.day-m.sent+phase)/(m.due-m.sent+.6),t=Math.min(1,raw)
  const {at,bearing}=along(path,t)
  const cargo=(m.food||0)+(m.goods??[]).reduce((n,q)=>n+q,0)
  boats.push({type:'Feature',properties:{bearing,cargo,people:m.visitors||0,docked:raw>=1?1:0},geometry:{type:'Point',coordinates:at}})
 }
 return boats
}
