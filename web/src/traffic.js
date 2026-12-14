import {groundRoute,smooth,footPace} from './footpaths.js'
import {jobTable as jobs} from './society.js'
import {portOf,approach} from './ports.js'
import {shops,residences,isResidence,usableFloors} from './commerce.js'
import {benchAt} from './squares.js'
import {isStreet} from './streets.js'
import {S} from './land.js'
import {planEdge,appendEdge,hasEdge} from './lines.js'
import {instalment} from './zones.js'

// Carry the road beyond the property line for the local view. Those
// outer lots are scenery only and never enter a save or the economy.
export function approaches(c,grid,visit){
 if(!Object.keys(c.gates??{}).length)return c.cells
 const display={...c.cells}
 for(const gate of Object.values(c.gates)){
  const e=grid.lots[gate.i]?.edges.find(f=>f.a===gate.i&&f.b===gate.j)
  if(!e||!hasEdge(c.cells,e,'boulevard'))continue
  const dist=v=>(v.x-gate.x)**2+(v.z-gate.z)**2
  let p=dist(e.p)<dist(e.q)?e.p:e.q
  const q=p===e.p?e.q:e.p,u=p.col-q.col,v=p.row-q.row
  for(let j=0;j<16;j++){
   const edge=p.edges.find(f=>[f.p,f.q].some(t=>t.col===p.col+u&&t.row===p.row+v))
   if(!edge||edge.b<0)break
   const {a,b,s,t}=edge
   if([a,b].some(i=>c.cells[i]||c.field.water[grid.lots[i].r]))break
   if(grid.lots[a].open&&grid.lots[b].open)break
   visit?.(gate,a,b)
   appendEdge(display,{lots:[[a,s],[b,t]]},'boulevard')
   p=edge.p===p?edge.q:edge.p
  }
 }
 return display
}

// The route is stored in travel order on the globe. Project the correct
// endpoint into each camp, then find a free double row facing inward.
export function gatesFor(game,c,grid){
 const a=game.camps.indexOf(c),gates=[]
 for(const r of game.roads){
  if(a!==r.a&&a!==r.b)continue
  const b=a===r.a?r.b:r.a,other=game.camps[b]
  const [lon,lat]=a===r.a?r.path[0]:r.path.at(-1)
  const x=((lon-c.center[0]+540)%360-180)*111319.49*Math.cos(c.center[1]*Math.PI/180)/S
  const z=(c.center[1]-lat)*111319.49/S
  c.gates??={}
  if(!c.gates[b]){
   const hub=grid.lots[grid.hubs[0]]
   const dx=hub.x-x,dz=hub.z-z,length=Math.hypot(dx,dz)||1
   const candidates=[]
   for(const e of grid.edges){
    if(e.b<0||!grid.lots[e.a].open||!grid.lots[e.b].open)continue
    const distance=Math.hypot((e.p.x+e.q.x)/2-x,(e.p.z+e.q.z)/2-z)
    if(distance>12)continue
    const vx=e.q.x-e.p.x,vz=e.q.z-e.p.z
    const dot=(dx*vx+dz*vz)/length/Math.hypot(vx,vz)
    candidates.push({edge:e,sign:dot>0?1:-1,cost:distance+2*(1-Math.abs(dot))})
   }
   let best
   for(const {edge,sign,cost} of candidates.sort((a,b)=>a.cost-b.cost)){
    if(best&&cost>best.score)break
    const start=sign>0?edge.p:edge.q,end=sign>0?edge.q:edge.p
    const u=end.col-start.col,v=end.row-start.row
    const edges=[]
    let p=start
    for(let n=0;n<5;n++){
     const next=p.edges.find(e=>[e.p,e.q].some(q=>q.col===p.col+u&&q.row===p.row+v))
     if(!next||!hasEdge(c.cells,next,'boulevard')&&planEdge(grid,c.cells,next,'boulevard').error)break
     edges.push(next)
     p=next.p===p?next.q:next.p
    }
    const score=cost+(5-edges.length)*1.5
    if(edges.length&&(!best||score<best.score))best={edges,start,score}
   }
   if(best){
    // Extend the outer end to the last buildable edge. Route endpoints
    // returned by the survey can be several parcels inside the boundary.
    const inner=best.edges[0].p===best.start?best.edges[0].q:best.edges[0].p
    const u=best.start.col-inner.col,v=best.start.row-inner.row
    // Follow the lattice until the boundary even on long diagonals.
    // Each step advances exactly one row or column.
    for(;;){
     const p=best.start
     const next=p.edges.find(e=>[e.p,e.q].some(q=>q.col===p.col+u&&q.row===p.row+v))
     if(!next||!hasEdge(c.cells,next,'boulevard')&&planEdge(grid,c.cells,next,'boulevard').error)break
     best.edges.unshift(next)
     best.start=next.p===p?next.q:next.p
    }
    for(const e of best.edges)if(!hasEdge(c.cells,e,'boulevard')){
     appendEdge(c.cells,planEdge(grid,c.cells,e,'boulevard'),'boulevard')
    }
    const {start,edges:[e]}=best
    const q=e.p===start?e.q:e.p
    c.gates[b]={x:start.x,z:start.z,i:e.a,j:e.b,dx:start.x-q.x,dz:start.z-q.z}
   }else{
    // A fully occupied approach must never displace a resident.
    const i=grid.nearest(x,z,l=>isStreet(c.cells[l.i]?.id))
    const lot=grid.lots[i<0?grid.nearest(x,z,l=>l.open):i]
    c.gates[b]={x:lot.x,z:lot.z,i:lot.i}
   }
  }
  const gate=c.gates[b]
  const edge=grid.lots[gate.i]?.edges.find(e=>e.b===gate.j&&e.a===gate.i)
  if(edge){
   const {p,q}=edge
   const dir=(p.x-q.x)*gate.dx+(p.z-q.z)*gate.dz>0?1:-1
   const tip=dir>0?p:q
   Object.assign(gate,{x:tip.x,z:tip.z,dx:dir*(p.x-q.x),dz:dir*(p.z-q.z)})
  }
  gates.push({...gate,name:other.name,b})
 }
 // A natural way enters wherever the camp's edge faces the other camp.
 for(const r of game.trails??[]){
  if(a!==r.a&&a!==r.b)continue
  const b=a===r.a?r.b:r.a
  if(gates.some(g=>g.b===b)||!r.path?.length)continue
  const path=a===r.a?r.path:r.path.slice().reverse()
  const local=([lon,lat])=>({x:((lon-c.center[0]+540)%360-180)*111319.49*Math.cos(c.center[1]*Math.PI/180)/S,z:(c.center[1]-lat)*111319.49/S})
  const out=path.map(local).find(p=>Math.hypot(p.x,p.z)>90)??local(path.at(-1))
  const i=grid.nearest(out.x,out.z,l=>l.open&&!c.cells[l.i])
  if(i<0)continue
  const l=grid.lots[i],len=Math.hypot(out.x-l.x,out.z-l.z)||1
  gates.push({i,x:l.x,z:l.z,dx:(out.x-l.x)/len,dz:(out.z-l.z)/len,ground:true,b,name:game.camps[b].name})
 }
 const destinations=new Set(),port=portOf(c)
 for(const r of [...(game.shipping??[]),...(game.transit??[]),...(game.mail??[])]){
  if(!r.sea||r.due<game.day)continue
  if(a!==r.a&&a!==r.b)continue
  const b=a===r.a?r.b:r.a,i=port
  if(i==null||destinations.has(b))continue
  destinations.add(b)
  const {x,z}=grid.lots[i],water=approach(c,i)
  gates.push({i,x,z,dx:water[0].x-x,dz:water[0].z-z,water,b,name:game.camps[b].name})
 }
 return gates
}

const hash=n=>Math.abs(Math.sin(31.857*n+1)*5134.76)%1
export const cycle=180
export const clockHour=t=>6+16*(t%cycle)/cycle
export const atHour=h=>(h-6)*cycle/16

// Build the network only when the plan changes. A route is shared by
// everyone making the same journey. Never interpolate across a gap.
export function streetGraph(grid,cells){
 const roads=new Set(Object.keys(cells).map(Number).filter(i=>isStreet(cells[i].id)||cells[i].porch!=null))
 const links=new Map(),component=new Map()
 const openSide=(i,side)=>cells[i].porch==null||cells[i].porch===side%2
 for(const i of roads)links.set(i,grid.lots[i].neighbors.filter((j,side)=>
  roads.has(j)&&openSide(i,side)&&openSide(j,grid.lots[j].neighbors.indexOf(i))))
 for(const i of roads)if(!component.has(i)){
  const queue=[i];component.set(i,i)
  for(const v of queue)for(const j of links.get(v))if(!component.has(j)){
   queue.push(j);component.set(j,i)
  }
 }
 // One breadth-first tree per origin serves every destination. Visiting
 // order is unchanged, so paths match a search stopped at the target.
 const paths=new Map(),trees=new Map(),dense=new Map(),lots=[...roads]
 lots.forEach((i,k)=>dense.set(i,k))
 const near=lots.map(i=>links.get(i).map(j=>dense.get(j)))
 function tree(a){
  let prev=trees.get(a)
  if(prev)return prev
  prev=new Int32Array(lots.length).fill(-2)
  const start=dense.get(a),queue=new Int32Array(lots.length)
  prev[start]=-1;queue[0]=start
  for(let head=0,tail=1;head<tail;head++){
   const i=queue[head]
   for(const j of near[i])if(prev[j]===-2){prev[j]=i;queue[tail++]=j}
  }
  trees.set(a,prev)
  return prev
 }
 function route(a,b){
  if(!roads.has(a)||component.get(a)!==component.get(b))return []
  const key=a+':'+b
  if(paths.has(key))return paths.get(key)
  const prev=tree(a),path=[]
  for(let k=dense.get(b);k!==-1;k=prev[k])path.push(lots[k])
  paths.set(key,path.reverse())
  return path
 }
 function entrances(lots){
  const result=new Map()
  for(const i of lots)for(const j of grid.lots[i].neighbors)if(roads.has(j)&&openSide(j,grid.lots[j].neighbors.indexOf(i))&&!result.has(component.get(j))){
   result.set(component.get(j),{i,j})
  }
  return result
 }
 return {roads,component,links,route,entrances}
}

export function trafficPlan(c,grid,game,gates=[]){
 const graph=streetGraph(grid,c.cells),{roads,links,component,entrances,route}=graph
 const homes=[],workplaces=[],visits=[],suppliers=[],sites=[],markets=[],people=[],trips=[],flow=new Map()
 const hub=grid.lots[grid.hubs[0]],distance=i=>(grid.lots[i].x-hub.x)**2+(grid.lots[i].z-hub.z)**2
 const depots=new Map()
 for(const i of roads){
  const id=component.get(i),old=depots.get(id)
  if(old==null||distance(i)<distance(old))depots.set(id,i)
 }
 const depot=[...depots.values()].sort((a,b)=>distance(a)-distance(b))[0]
 for(const [key,cell] of Object.entries(c.cells)){
  const i=+key,{id,h,zone}=cell
  if(isStreet(id)||id==='wall'||zone!=null&&zone!==i)continue
  const z=c.zones?.[zone],doors=entrances(z?.lots??[i])
  const p={i,id,doors,slots:0}
  if(residences(cell))homes.push({...p,slots:game.rules.housing*residences(cell)})
  if(isResidence(id)||!usableFloors(cell))continue
  if(!game.catalog[id]?.enabled)continue
  const building=z&&z.done<z.days
  p.slots=z?Math.min(16,Math.ceil(Math.sqrt(z.lots.length))*(building?2:1)):(shops[id]?.jobs??jobs[id]??1)*usableFloors(cell)
  if(building){p.due=instalment(z);sites.push(p)}
  else if(shops[id]||['school','library','college','garden','monument'].includes(id))visits.push(p)
  if(id==='market'||id==='grocer')markets.push(p)
  const output=game.catalog[id]?.yielding
  if(output&&output[1])suppliers.push({...p,good:output[0],qty:Math.round(output[1]*usableFloors(cell)*game.rates[c.site.region][output[0]])})
  workplaces.push(p)
 }
 // The initial settlers live at the camp centre until houses are available.
 homes.sort((a,b)=>distance(a.i)-distance(b.i))
 homes.push({i:grid.hubs[0],slots:game.rules.settlers,doors:depot!=null?new Map([[component.get(depot),{i:depot,j:depot}]]):new Map()})
 const byComponent=new Map()
 for(const w of workplaces)for(const id of w.doors.keys()){
  if(!byComponent.has(id))byComponent.set(id,[])
  byComponent.get(id).push(w)
 }
 function add(from,to,hour,person,cargo=null){
  const path=route(from.j,to.j)
  if(!path.length)return
  const points=path.map(i=>c.cells[i]?.point??grid.lots[i])
  function threshold({i,j}){
   const a=grid.lots[i],b=grid.lots[j]
   return {x:a.x*.43+b.x*.57,z:a.z*.43+b.z*.57}
  }
  if(from.gate)points.unshift(...from.outside.slice().reverse())
  else if(from.i!==from.j)points.unshift(threshold(from))
  if(to.gate)points.push(...to.outside)
  else if(to.i!==to.j)points.push(threshold(to))
  if(points.length<2)return
  const lengths=[0]
  for(let k=1;k<points.length;k++)lengths.push(lengths[k-1]+Math.hypot(points[k].x-points[k-1].x,points[k].z-points[k-1].z))
  const length=lengths.at(-1)
  if(length<.1)return
  const pace=cargo?.312+hash(person)*.06:.166+hash(person)*.094
  const duration=Math.min(cargo?60:70,length/pace)
  const gate=from.gate||to.gate
  const crossing=gate?lengths[from.gate?from.outside.length:points.length-to.outside.length-1]/length*duration:0
  const start=Math.max(0,Math.min(cycle-duration,atHour(hour)-crossing))
  trips.push({path,points,lengths,length,start,duration,person,cargo,...(gate?{gate:gate.b,sea:!!gate.water,inbound:!!from.gate,crossing}:null)})

 }
 // Off-road journeys over open ground, at a slower pace. Each route is
 // kept so the day's walking wears a visible trail into the ground.
 const trails=new Map(),trodden=new Set()
 function walkTo(from,to,hour,person,reach=60){
  const key=from+':'+to
  let path=trails.get(key)?.path
  if(path===undefined){
   path=groundRoute(c,grid,from,to,reach,trodden)
   for(const i of path??[])trodden.add(i)
   trails.set(key,{path,count:0})
  }
  if(!path||path.length<2)return false
  trails.get(key).count++
  const points=smooth(path.map(i=>grid.lots[i]).map(l=>({x:l.x,z:l.z})))
  const lengths=[0]
  for(let k=1;k<points.length;k++)lengths.push(lengths[k-1]+Math.hypot(points[k].x-points[k-1].x,points[k].z-points[k-1].z))
  const length=lengths.at(-1)
  if(length<.1)return false
  const duration=Math.min(90,length/((.166+hash(person)*.094)*footPace))
  const start=Math.max(0,Math.min(cycle-duration,atHour(hour)))
  trips.push({path,points,lengths,length,start,duration,person,ground:true})
  return true
 }
 const queues=new Map()
 for(const home of homes){
  if(people.length>=c.pop)break
  for(let n=0;n<home.slots&&people.length<c.pop;n++){
   const id=people.length,p={id,home:home.i,work:null}
   people.push(p)
   for(const [net,from] of home.doors){
    const choices=byComponent.get(net)??[]
    let k=queues.get(net)??0
    while(k<choices.length&&!choices[k].slots)k++
    queues.set(net,k)
    if(!choices[k])continue
    const w=choices[k]
    // Fill one post at a time at each workplace on this network.
    if(w.slots>1)choices.push(w)
    queues.set(net,k+1)
    const to=w.doors.get(net)
    p.work=w.i;w.slots--
    p.start=6.2+hash(id)*2.65;p.end=16+hash(id+17)*2.4
    const before=trips.length
    add(from,to,p.start,id)
    add(to,from,p.end,id)
    const visit=visits.length&&visits[(id+1)%visits.length]
    const target=visit&&visit!==w&&visit.doors.get(net)
    if(target&&trips.length>before&&trips[before].duration<22&&id%2===0){
     const noon=11.15+hash(id)*.7
     const a=trips.length
     add(to,target,noon,id);add(target,to,noon+2,id)
     if(trips.slice(a).some(t=>t.duration>20))trips.length=a
    }
    break
   }
   if(p.work==null){
    // No street to a job: walk across the fields to the nearest free post.
    const h=grid.lots[home.i]
    let best=null,far=Infinity
    for(const w of workplaces){
     if(!w.slots)continue
     const l=grid.lots[w.i],d=Math.hypot(l.x-h.x,l.z-h.z)
     if(d<far&&d<45){far=d;best=w}
    }
    if(best){
     p.start=6+hash(id)*2.4;p.end=16.2+hash(id+17)*2.2
     if(walkTo(home.i,best.i,p.start,id)){walkTo(best.i,home.i,p.end,id);p.work=best.i;best.slots--}
    }
   }
   if(p.work==null)for(const [net,from] of home.doors){
    const visit=visits.find(v=>v.doors.has(net))
    const target=visit?.doors.get(net)??{i:depots.get(net),j:depots.get(net)}
    const hour=7+hash(id+91)*2.5
    add(from,target,hour,id);add(target,from,hour+7,id)
    break
   }
  }
 }
 while(people.length<c.pop)people.push({id:people.length,home:grid.hubs[0],work:null})
 // Notable families live in manors and castles. They do not commute: they
 // stroll to prestige houses, cafés, gardens and the university, which
 // fills the richer streets through the day. More when their demand is met.
 const fine=visits.filter(v=>shops[v.id]?.prestige||['college','garden','monument','cafe','restaurant'].includes(v.id))
 for(const home of homes){
  const seat=({manor:1,castle:2})[c.cells[home.i]?.id]
  if(!seat||!fine.length)continue
  const families=seat*usableFloors(c.cells[home.i])*2
  for(let f=0;f<families;f++){
   const id=300000+home.i*16+f
   for(const [net,from] of home.doors){
    const near=fine.filter(v=>v.doors.has(net))
    if(!near.length)break
    for(const [k,hour] of [[0,9.6],[1,14.8],[2,18.1]]){
     if(k===2&&f%2)continue
     const to=near[Math.floor(hash(id*3+k)*near.length)].doors.get(net)
     const at=hour+hash(id+k)*1.6
     add(from,to,at,id);add(to,from,at+1.2+hash(id+k+7),id)
    }
    break
   }
  }
 }
 function storage(net){
  return markets.find(m=>m.doors.has(net))?.doors.get(net)??{i:depots.get(net),j:depots.get(net)}
 }
 // Allocate each load once. A worksite only receives its next
 // instalment. Excess goes to a market or the district store.
 for(const s of suppliers)for(const [net,from] of s.doors){
  let left=s.qty,dispatch=7.1+hash(s.i)*.8
  function ship(to,qty){
   const count=Math.min(5,Math.ceil(qty/4))
   for(let n=0;n<count;n++){
    const load=Math.ceil(qty/(count-n))
    add(from,to,dispatch,s.i,{good:s.good,qty:load})
    qty-=load;left-=load;dispatch+=2.5
    if(dispatch>19)dispatch-=11
   }
  }
  for(const site of sites){
   if(!left)break
   if(!site.doors.has(net))continue
   const qty=Math.min(left,site.due[s.good])
   if(!qty)continue
   ship(site.doors.get(net),qty);site.due[s.good]-=qty
  }
  if(left)ship(storage(net),left)
  break
 }
 const index=game.camps.indexOf(c)
 const lanes=new Map()
 if(gates.length)approaches(c,grid,(gate,a,b)=>{
  // Match each continuation to the same side even when edge orientation flips.
  const out=lanes.get(gate.i)??[[],[]]
  const last=out[0].at(-1)??grid.lots[gate.i]
  if(!last.neighbors.includes(a))[a,b]=[b,a]
  out[0].push(grid.lots[a]);out[1].push(grid.lots[b]);lanes.set(gate.i,out)
 })
 const shipments=[...game.mail,...(game.transit??[])]
 let arrivals=0,departures=0
 for(const gate of gates){
  for(const m of shipments){
   if(!!m.sea!==!!gate.water)continue
   const out=m.a===index&&m.b===gate.b,incoming=m.b===index&&m.a===gate.b
   if(!out&&!incoming)continue
   if(out&&(m.received||m.sent!=null&&m.sent!==game.day))continue
   if(incoming&&m.due!==game.day)continue
   if(gate.ground){
    // Travellers and porters walk in from the edge of the camp over the
    // natural way, to the market or the camp centre, and back out.
    const target=markets[0]?.i??grid.hubs[0]
    const legs=(m.visitors||0)+(m.goods.some(Boolean)||m.letter?1:0)
    for(let k=0;k<legs;k++){
     const hour=(incoming?10.4:14.6)+k*.35,id=400000+gate.i*8+k
     if(out?walkTo(target,gate.i,hour,id,90):walkTo(gate.i,target,hour,id,90))Object.assign(trips.at(-1),{gate:gate.b,inbound:!!incoming,crossing:0,...(k===legs-1&&m.goods.some(Boolean)?{cargo:{good:m.goods.findIndex(Boolean),qty:m.goods.reduce((a,b)=>a+b,0),trade:gate.name}}:null)})
    }
    continue
   }
   if(gate.water){
    // Animate the surveyed approach only. The rest of the trip runs on
    // the calendar. Unload before the first cart or passenger leaves.
    const points=gate.water.slice()
    if(incoming)points.reverse()
    const lengths=[0]
    for(let k=1;k<points.length;k++)lengths.push(lengths[k-1]+1)
    const length=lengths.at(-1),duration=length/.55
    const berthTime=out?110+(departures++%6)*7:29+(arrivals++%6)*7
    const good=m.goods.findIndex(Boolean),moored=3.5
    trips.push({boat:true,sea:true,gate:gate.b,inbound:incoming,person:gate.i,good,visitors:m.visitors||0,
     path:[],points,lengths,length,moored,duration:duration+moored,start:berthTime-(out?moored:duration),crossing:out?moored:duration})
    const doors=entrances([gate.i])
    const net=[...doors.keys()].sort((a,b)=>distance(depots.get(a))-distance(depots.get(b)))[0]
    if(net==null)continue
    const end={...doors.get(net),gate,outside:[gate]}
    function transfer(dest,n,cargo){
     const moment=berthTime+(out?-1:1)*(1.5+n*1.2)
     const before=trips.length
     add(out?dest:end,out?end:dest,6+moment*16/cycle,gate.i+200000+n,cargo)
     if(trips.length>before){
      const t=trips.at(-1)
      t.crossing=out?t.duration:0
      t.start=moment-t.crossing
     }
    }
    if(good>=0||m.books||m.letter){
     const target=(out?suppliers:sites).find(p=>p.doors.has(net)&&(out?p.good===good:p.due[good]))?.doors.get(net)
     transfer(target??storage(net),0,{good,qty:m.goods.reduce((a,b)=>a+b,0)+(m.books||0),trade:gate.name})
    }
    const stops=[...visits,...homes].filter(p=>p.doors.has(net))
    for(let n=0;n<m.visitors;n++)transfer(stops[n%stops.length]?.doors.get(net)??storage(net),n+1)
    continue
   }
   const side=Number(incoming&&roads.has(gate.j))
   const i=side?gate.j:gate.i
   if(!roads.has(i))continue
   const net=component.get(i),post=storage(net)
   const outside=lanes.get(gate.i)?.[side]??[]
   const end={i,j:i,gate,outside:outside.length?outside:[gate]}
   const go=(hour,id,cargo)=>add(out?post:end,out?end:post,hour,id,cargo)
   if(m.goods.some(Boolean)||m.books||m.letter){
    const cargo={good:m.goods.findIndex(Boolean),qty:m.goods.reduce((n,t)=>n+t,0)+(m.books||0),...(m.visitors==null?{post:gate.name}:{trade:gate.name})}
    go(out?12.1:12,i,cargo)
   }
   for(let n=0;n<(m.visitors||0);n++){
    const hour=(m.returning?15:11.58)+(out?.11:0)+n*.26
    go(hour,i+100000+n)
   }
  }
 }
 // Space departures at the same doorway before deciding on breaks.
 // Do not clump late trips at the end of the animation cycle.
 const doors=new Map()
 for(const t of trips.slice().sort((a,b)=>a.start-b.start)){
  if(t.sea)continue
  const first=t.path[0],second=t.path[1]??-1
  const key=first*65536+second+1
  const ready=doors.get(key)??0
  const delay=Math.min(3.2,Math.max(0,ready-t.start))
  if(t.start+t.duration+delay<=cycle)t.start+=delay
  doors.set(key,t.start+(t.cargo?1.5:.65))
 }
 // Reserve one seat and one time interval. Breaks fit in the gap
 // before the next appointment, so nobody can appear in two places.
 const freeAt=new Map(),seats=new Map(),next=new Map()
 const walk=trips.filter(t=>!t.cargo&&!t.boat).sort((a,b)=>b.start-a.start)
 for(const t of walk){
  t.deadline=next.get(t.person)??cycle
  next.set(t.person,t.start)
 }
 for(let j=walk.length-1;j>=0;j--){
  const t=walk[j],id=t.person
  if(t.gate!=null||t.ground||hash(id+Math.floor(t.start)*31)>.42||t.path.length<3)continue
  const duration=Math.min(3.8+hash(id+54)*5,t.deadline-t.start-t.duration-.1)
  if(duration<2)continue
  for(let n=1;n<t.path.length-1;n++){
   const k=1+(n-1+id)%(t.path.length-2),i=t.path[k]
   if(!seats.has(i))seats.set(i,benchAt(grid,c.cells,i))
   const seat=seats.get(i)
   if(!seat)continue
   const index=t.points[0]===grid.lots[t.path[0]]?k:k+1
   const at=t.lengths[index]/t.length*t.duration
   if(at<2||t.duration-at<2||(freeAt.get(i)??0)>t.start+at-2)continue
   t.rest={seat,i,at,duration}
   t.duration+=duration
   freeAt.set(i,t.start+at+duration+2)
   break
  }
 }
 const schedule=Array.from({length:cycle},()=>[])
 // Cull by time before projection. Adjacent seconds share references.
 for(const trip of trips){
  for(let t=Math.floor(trip.start);t<Math.min(cycle,trip.start+trip.duration);t++)schedule[t].push(trip)
  for(const i of trip.path){
   if(!flow.has(i))flow.set(i,{foot:0,carts:0})
   flow.get(i)[trip.cargo?'carts':'foot']++
  }
 }
 return {roads,links,people,trips,flow,schedule,employed:people.filter(p=>p.work!=null).length,
  trails:[...trails.values()].filter(t=>t.path&&t.count).map(t=>({path:t.path,count:t.count}))}
}

// Linear distance along a polyline with a short look-ahead to soften turns.
export function position(trip,time){
 const elapsed=time-trip.start,{rest,cargo,person,length,lengths,points}=trip
 if(elapsed<0||elapsed>=trip.duration)return null
 const pause=rest?Math.max(0,Math.min(rest.duration,elapsed-rest.at)):0
 const t=trip.boat?Math.min(1,Math.max(0,(elapsed-(trip.inbound?0:trip.moored))/(trip.duration-trip.moored)))
  :(elapsed-pause)/(trip.duration-(rest?.duration??0))
 // Small variations along a continuous walk, with fixed arrival time.
 const rhythm=cargo||trip.boat?0:.029*Math.sin(t*Math.PI)*Math.sin(t*length*2.4+person)
 const s=Math.max(0,Math.min(length,t*length+rhythm))
 function point(d){
  let lo=0,hi=points.length-1
  while(hi-lo>1){const mid=(lo+hi)>>1;if(lengths[mid]<d)lo=mid;else hi=mid}
  const a=points[lo],b=points[hi],f=(d-lengths[lo])/(lengths[hi]-lengths[lo])
  return {x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,deck:a.deck!=null&&b.deck!=null?a.deck+(b.deck-a.deck)*f:undefined}
 }
 const reach=Math.min(length*.28,cargo?.33:.23)
 const a=point(Math.max(0,s-reach)),b=point(Math.min(length,s+reach)),p=point(s)
 let yaw=Math.atan2(b.x-a.x,b.z-a.z),sit=0
 const lane=(trip.boat?0:cargo?.072:.162+.102*(hash(person+143)-.5))*Math.min(1,s/.42,(length-s)/.42)
 let x=(p.x*2+a.x+b.x)*.25+Math.cos(yaw)*lane,z=(p.z*2+a.z+b.z)*.25-Math.sin(yaw)*lane
 if(trip.boat&&(t===0||t===1)){x=p.x;z=p.z}
 if(rest){
  const gap=Math.max(0,rest.at-elapsed,elapsed-rest.at-rest.duration)
  const f=Math.max(0,1-gap/1.95),weight=f*f*(3-2*f)
  if(weight===1){x=rest.seat.x;z=rest.seat.z}
  else{x+=(rest.seat.x-x)*weight;z+=(rest.seat.z-z)*weight}
  const dy=rest.seat.yaw-yaw
  yaw+=Math.atan2(Math.sin(dy),Math.cos(dy))*weight
  sit=Math.max(0,1-gap/.48)
 }
 return p.deck==null?{x,z,yaw,s,sit}:{x,z,yaw,s,sit,deck:p.deck}
}

// Stable steering in street coordinates. A walker keeps the chosen side
// of a pass until clear, brakes early in a queue and returns gradually.
// Only the bounded on-screen group participates in avoidance.
export function separate(actors,scale=1,memory,time=0){
 const bins=new Map()
 const key=(x,z)=>Math.floor(x*1.6)+4096*Math.floor(z*1.6)
 const add=(x,z,r,owner)=>{
  const k=key(x,z)
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push({x,z,r,owner})
 }
 for(const a of actors){
  const {p,trip}=a
  const old=memory?.get(trip),dt=old?time-old.time:Infinity
  a.old=dt>=0&&dt<.4?old:null
  if(a.old&&dt===0){Object.assign(p,old.p);continue}
  a.dt=Math.min(.08,dt)
  const angle=p.yaw
  a.u=Math.sin(angle);a.v=Math.cos(angle)
  a.speed=p.sit?0:trip.length/(trip.duration-(trip.rest?.duration??0))
  if(!Number.isFinite(a.speed))a.speed=0
  if(trip.cargo)for(const d of [-.17,.025,.21])add(p.x+d*scale*a.u,p.z+d*scale*a.v,.111*scale,a)
  else add(p.x,p.z,.055*scale,a)
 }
 // Use the uncorrected positions for prediction so the output never
 // feeds back as a change of passing side on the next frame.
 for(const a of actors){
  const {p,trip,old,dt,u,v}=a
  if(u==null)continue
  const {x,z}=p,k=key(x,z)
  let shift=0,wait=0,side=old?.side||0,pressure=0
  if(!trip.cargo&&p.sit<.05){
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const bucket=bins.get(k+i+4096*j)
    if(!bucket)continue
    for(const q of bucket){
     const b=q.owner
     if(b===a)continue
     const along=(q.x-x)*u+(q.z-z)*v,cross=(q.x-x)*v-(q.z-z)*u
     const parallel=b.u*u+b.v*v
     const radius=q.r+.057*scale
     if(Math.abs(cross)>radius+.18||along<-.27||along>.58)continue
     const closing=a.speed-b.speed*parallel
     const lateral=(b.u*v-b.v*u)*b.speed
     const t=Math.max(0,Math.min(1.35,(along*closing-cross*lateral)/(closing*closing+lateral*lateral+.0001)))
     const miss=cross+t*lateral,dist=Math.hypot(along-t*closing,miss)
     if(dist>radius+.095)continue
     const following=parallel>.82&&!b.trip.cargo
     if(following&&(closing<-.001||Math.abs(closing)<=.001&&trip.person<b.trip.person))continue
     if(!following&&along<-.08&&!old?.side)continue
     const f=Math.min(1,(radius+.095-dist)/.104)
     if(f<pressure)continue
     pressure=f
     // Pass slower walkers on the inside of our lane. Yield to
     // crossing traffic and move away from the horses at the centre.
     if(!side)side=following?-1:Math.abs(miss)>.02?-Math.sign(miss):1
     shift=side*Math.min(.192,Math.max(.03,radius+side*miss+.024))*f
     if(Math.abs(parallel)<.82&&along>0)wait=Math.max(wait,.085*f)
    }
   }
   if(!pressure)side=0
   // A small stagger resolves simultaneous spawns even before the first
   // step. Use lane-local clearance, never a new arbitrary random offset.
   if(!old)for(const {owner} of bins.get(k)){
    if(owner===a)break
    if(owner.trip.cargo)continue
    const other=owner.p
    const dx=x+shift*v-wait*u-other.x,dz=z-shift*u-wait*v-other.z
    if(dx*dx+dz*dz<.0108*scale*scale)wait+=.113*scale
   }
   wait=Math.min(.34,wait)
  }
  if(old){
   const blend=1-Math.exp(-dt*(pressure?6.8:3.7))
   const damp=(from,to,rate)=>from+Math.max(-dt*rate,Math.min(dt*rate,(to-from)*blend))
   shift=damp(old.shift,shift,.153)
   wait=damp(old.wait,wait,.133)
  }
  const weight=(1-p.sit)*Math.min(1,p.s==null?1:p.s*5,trip.length==null?1:(trip.length-p.s)*5)
  p.x+=(shift*v-wait*u)*weight;p.z-=(shift*u+wait*v)*weight
  a.side=side;a.wait=wait;a.shift=shift;a.weight=weight
 }
 // When two walkers overtake a third at once, both can be steering into
 // the same space. Resolve only the remaining shoulder contacts, locally.
 // Carry these small corrections into the next frame so there is no snap
 // back to the nominal lane at the edge of a spatial bucket.
 const contacts=[],nearby=bins,diameter=.105*scale
 nearby.clear()
 for(const a of actors){
  if(a.u==null||a.trip.cargo)continue
  const {x,z}=a.p,k=key(x,z)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const group=nearby.get(k+i+4096*j)
   if(group)for(const b of group){
    if(Math.abs(x-b.p.x)<diameter+.02&&Math.abs(z-b.p.z)<diameter+.02)contacts.push(a,b)
   }
  }
  if(!nearby.has(k))nearby.set(k,[])
  nearby.get(k).push(a)
 }
 function push(a,x,z){
  a.p.x+=x;a.p.z+=z
  a.shift+=a.v*x-a.u*z
  a.wait-=a.u*x+a.v*z
 }
 for(let pass=0;pass<3;pass++)for(let i=0;i<contacts.length;i+=2){
  const a=contacts[i],b=contacts[i+1],weight=a.weight+b.weight
  if(weight<.05)continue
  const dx=a.p.x-b.p.x,dz=a.p.z-b.p.z,d=Math.hypot(dx,dz)
  if(d>=diameter||d<1e-7)continue
  const step=(diameter-d)/(d*weight)
  push(a,dx*step*a.weight,dz*step*a.weight)
  push(b,-dx*step*b.weight,-dz*step*b.weight)
 }
 for(const {p,trip,old,dt,side,wait,shift,u} of actors){
  if(u==null)continue
  if(old){
   const dx=p.x-old.p.x,dz=p.z-old.p.z,len=Math.hypot(dx,dz)
   const angle=p.sit||len<.00015?p.yaw:Math.atan2(dx,dz)
   const turn=angle-old.p.yaw
   p.yaw=old.p.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*10))
   p.stride=old.p.stride+Math.min(len,dt*(trip.cargo?.58:.362))*(1-p.sit)
  }else p.stride=p.s??0
  memory?.set(trip,{p,side,wait,shift,time})
 }
}
