import {remaining} from './ports.js'
import {instalment} from './zones.js'

// Travellers keep their home. Their visit and return leg are represented
// by dated departures, independently of the animation clock.
const minimum=[16,14,8,5,3]
export function exchanges(g,days,opening=null){
 const day=g.day,active=g.transit??=[]
 const away=g.camps.map(()=>0)
 for(const m of active)if(m.visitors&&(!opening||m.due>day)&&m.due>=day&&!(m.returning&&m.due===day))away[m.returning?m.b:m.a]+=m.visitors
 for(const m of g.mail)if(m.visitors&&!m.received)away[m.a]+=m.visitors
 const expected=g.camps.map(()=>[0,0,0,0,0])
 if(!opening){
  // Keep today's arrivals available to the animation, discard older ones.
  for(const m of active)if(m.due===day){
   if(m.visitors&&!m.returning){
    const duration=m.due-m.sent
    active.push({a:m.b,b:m.a,visitors:m.visitors,returning:true,...(m.sea?{sea:true}:null),...(m.natural?{natural:true}:null),goods:[0,0,0,0,0],sent:day,due:day+duration})
   }
   const target=g.camps[m.b]
   m.goods.forEach((q,k)=>target.stock[k]+=q)
  }
  g.transit=active.filter(m=>m.due>=day)
 }
 for(const m of [...g.transit,...g.mail])if(!m.received&&m.due>day)
  m.goods.forEach((q,k)=>expected[m.b][k]+=q)
 const reserve=g.camps.map(c=>{
  const totals=[...minimum]
  for(const z of Object.values(c.zones??{}))if(z.done<z.days)
   instalment(z).forEach((q,k)=>totals[k]+=q)
  return totals
 })
 // Camps without a road or a shipping line still trade a little along
 // their natural way, on foot and by rowing boat.
 const linked=(a,b)=>[...(g.shipping??[]),...g.roads].some(r=>r.a===a&&r.b===b||r.a===b&&r.b===a)
 const natural=(g.trails??[]).filter(r=>!linked(r.a,r.b))
 for(const r of opening?[opening]:[...(g.shipping??[]),...g.roads,...natural]){
  if(r.paused)continue
  const duration=days(g,r)
  for(const [a,b] of [[r.a,r.b],[r.b,r.a]]){
   const from=g.camps[a],to=g.camps[b]
   const limit=r.sea?remaining(g,r,a):null
   const goods=from.stock.map((q,k)=>{
    if(opening)return 0
    const surplus=q-reserve[a][k]
    const demand=reserve[b][k]-to.stock[k]-expected[b][k]
    // Supply shortages first, then smooth large differences gradually.
    const gap=Math.floor((q-to.stock[k]-expected[b][k])/4)
    const amount=Math.max(0,Math.min(surplus,limit?Math.min(limit.goods,8*limit.level):r.natural?4:8,Math.max(demand,gap>=10?gap:0)))
    if(limit)limit.goods-=amount
    from.stock[k]-=amount;expected[b][k]+=amount
    return amount
   })
   const visitors=Math.max(0,Math.min(limit?Math.min(limit.people,5*limit.level):r.natural?3:5,Math.ceil(from.pop/40),from.pop-away[a]))
   away[a]+=visitors
   if(visitors||goods.some(Boolean))g.transit.push({a,b,...(r.sea?{sea:true}:null),...(r.natural?{natural:true}:null),goods,visitors,sent:day,due:day+duration})
  }
 }
}
