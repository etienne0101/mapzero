import {district,provision,guests} from './provisions.js'
import {remaining,portOf,portLevel} from './ports.js'
import {instalment} from './zones.js'

// Travellers keep their home. Their visit and return leg are represented
// by dated departures, independently of the animation clock.
const minimum=[16,14,8,5,3]
export function exchanges(g,days,opening=null){
 const day=g.day,active=g.transit??=[]
 const profiles=g.camps.map(district),foodDue=g.camps.map(()=>0)
 const away=g.camps.map(()=>0)
 for(const m of active)if(m.visitors&&(!opening||m.due>day)&&m.due>=day&&!(m.returning&&m.due===day))away[m.returning?m.b:m.a]+=m.visitors
 for(const m of g.mail)if(m.visitors&&!m.received)away[m.a]+=m.visitors
 const expected=g.camps.map(()=>[0,0,0,0,0])
 if(!opening){
  // Keep today's arrivals available to the animation, discard older ones.
  for(const m of active)if(m.due===day){
   if(m.visitors&&!m.returning){
    const duration=m.due-m.sent
    const {targets,students,tourists}=m
    active.push({...(targets?{targets,students,tourists}:null),a:m.b,b:m.a,visitors:m.visitors,returning:true,...(m.sea?{sea:true}:null),...(m.natural?{natural:true}:null),goods:[0,0,0,0,0],sent:day,due:day+duration})
   }
   const target=g.camps[m.b]
   m.goods.forEach((q,k)=>target.stock[k]+=q)
  }
  g.transit=active.filter(m=>m.due>=day)
  provision(g,profiles)
  for(const m of g.transit)if(m.due>day)foodDue[m.b]+=m.food||0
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
   // Sell today's unused harvest only. Replenish up to two days at the
   // destination, after deducting food already on its way and local yield.
   let food=0
   if(!opening){
    const surplus=from.balance.harvest-from.balance.consumed-from.balance.exported
    const need=2*to.balance.need-to.food-foodDue[b]-profiles[b].yieldToday
    food=Math.max(0,Math.min(surplus,need,limit?Math.min(limit.goods,16*limit.level):r.natural?4:12))
    from.food-=food;from.balance.exported+=food;foodDue[b]+=food
    if(limit)limit.goods-=food
   }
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
   const appeal=profiles[b].appeal+profiles[b].places
   const extra=Math.ceil(Math.sqrt(appeal)/Math.sqrt(duration))
   const visitors=Math.max(0,Math.min(limit?Math.min(limit.people,5*limit.level):r.natural?3:5,Math.ceil(from.pop/40)+extra,from.pop-away[a]))
   away[a]+=visitors
   if(food||visitors||goods.some(Boolean))g.transit.push({a,b,...(food?{food}:null),...guests(profiles[b],visitors,day+a),...(r.sea?{sea:true}:null),...(r.natural?{natural:true}:null),goods,visitors,sent:day,due:day+duration})
  }
 }
}

// Outside buyers have no camp index and never create a return shipment.
// Keep existing stores, imports, construction commitments and the gold
// treasury intact. Only new production can leave the settlement.
export function exportSurplus(g,c,income,before){
 const l=c.balance
 l.outside=Math.max(0,l.harvest-l.consumed-l.exported)
 c.food-=l.outside
 const outgoing=[0,0,0,0,0]
 let loaded=0
 const index=g.camps.indexOf(c)
 for(const m of [...g.transit,...g.mail]){
  if(m.a!==index||m.sent!==g.day)continue
  m.goods.forEach((q,k)=>outgoing[k]+=q)
  if(m.sea)loaded+=m.goods.reduce((a,b)=>a+b,0)+(m.food||0)+(m.books||0)
 }
 l.externalGoods=income.map((q,k)=>{
  if(!before||k===4||!q)return 0
  const baseline=k<2?Math.round(2*g.rates[c.site.region][k]):0
  const made=q-baseline-outgoing[k]-(before[k]-c.stock[k])
  if(made<=0)return 0
  let reserve=3*Math.max(...Object.values(g.catalog).map(b=>b.cost[k]))
  for(const z of Object.values(c.zones??{}))if(z.done<z.days)
   reserve+=z.cost[k]-Math.ceil(z.cost[k]*z.done/z.days)
  // Keep at least 80% of spare timber and stone available to build.
  const offer=k<2?Math.floor(made/5):made
  const sent=Math.max(0,Math.min(offer,c.stock[k]-reserve))
  c.stock[k]-=sent
  return sent
 })
 l.freight=l.externalGoods.reduce((a,b)=>a+b,l.outside)
 const port=portOf(c)
 l.river=port!=null&&c.cells[port].channel!=null?Math.min(l.freight,Math.max(0,40*portLevel(c)-loaded)):0
}
