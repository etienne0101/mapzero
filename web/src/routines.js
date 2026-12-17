import {isStreet} from './streets.js'
import {shops} from './commerce.js'

// Measure each row from the door outward. The premises themselves close
// the lane. Resolve the opposite edge again after every lot rotation.
export function secluded(grid,cells,i,links){
 const road=j=>isStreet(cells[j]?.id)||cells[j]?.porch!=null
 const wall=j=>cells[j]&&!road(j)&&!['garden','pasture','woodDeck','flowerDeck','marina','port','quarry','gold'].includes(cells[j].id)
 const access=grid.lots[i].neighbors.filter(road)
 if(access.length!==1)return false
 let previous=i,j=access[0]
 for(let n=0;n<4;n++){
  const sides=grid.lots[j].neighbors,back=sides.indexOf(previous)
  if(back<0||!wall(sides[(back+1)%4])||!wall(sides[(back+3)%4]))return false
  const next=sides[(back+2)%4]
  if(links.get(j)?.some(k=>k!==previous&&k!==next))return false
  if(n!==3&&!links.get(j)?.includes(next))return false
  previous=j;j=next
 }
 return true
}

const early=new Set(['bakery','pastry','market','grocer','pasture','butcher','port','saw','quarry'])
const late=new Set(['bar','restaurant','playhouse','brothel','fence'])
export function shift(job,id,day,hash){
 const morning=early.has(job),evening=late.has(job)
 const base=morning?6:evening?11:job==='school'?7:shops[job]?.prestige?8.4:7.1
 const start=base+hash(id*23+5)*(morning?1.75:evening?4.4:2.85)+hash(day*97+id)*.39
 const hours=(job==='school'?6.4:evening?6.1:7.5)+hash(id*13+31)*1.85
 return {start,end:Math.min(20.1+hash(id+17)*1.3,start+hours)}
}

export const foodShops=new Set(['market','grocer','pastry','bakery','cheese','butcher','cellar'])
export const lunch=new Set(['restaurant','cafe','bakery','pastry'])
export const eveningWeight={bar:6,brothel:3,fence:2,restaurant:2,playhouse:2}

// Detours are baked into the route, so speed, contact and collision
// avoidance use the same curve. The inner edge stays clear of the guard.
export function detour(points,posts,person){
 const out=[]
 for(let k=0;k<points.length;k++){
  const p=points[k],a=points[k-1],b=points[k+1]
  if(!a||!b||!posts.has(p.i)||p.upper){out.push(p);continue}
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz)
  if(length<.2){out.push(p);continue}
  const side=person%2?1:-1
  for(const t of [-.24,0,.24]){
   const offset=side*(t?.216:.282)
   out.push({x:p.x+(t*dx+offset*dz)/length,z:p.z+(t*dz-offset*dx)/length})
  }
 }
 return out
}

// One independent night loop per connected district. Reuse real doors
// and the street router. Keep the sampled crowd bounded on very large maps.
export function nightLife(homes,venues,add,cycle,hash,pop){
 const trips=[],schedule=Array.from({length:cycle},()=>[])
 if(!venues.length)return {trips,schedule}
 const residents=new Map(),notables=new Map()
 let left=pop
 for(const home of homes){
  const rich=home.id==='manor'||home.id==='castle'
  const count=Math.min(left,home.slots)
  left-=count
  if(!rich&&!count)continue
  for(const [net,door] of home.doors){
   const bag=rich?notables:residents
   if(!bag.has(net))bag.set(net,[])
   bag.get(net).push(door)
  }
 }
 let number=0
 for(const v of venues){
  const discreet=shops[v.id]?.discreet
  for(const [net,to] of v.doors){
   const elite=notables.get(net),locals=residents.get(net)
   for(let j=0;j<eveningWeight[v.id]&&number<128;j++){
    const rebuff=v.exposed&&j===1
    const bag=rebuff?locals:discreet&&(v.exposed||j===0&&elite)?elite:locals??elite
    if(v.exposed&&j>1)break
    if(!bag?.length)continue
    const rich=bag===elite,person=(rich?400000:100000)+number++
    const home=bag[Math.floor(hash(person+v.i)*bag.length)]
    if(home.i===to.i)continue
    const destination=rebuff?{i:to.j,j:to.j,rebuff:true}:to
    const a=add(home,destination,6,person,null,trips),b=add(destination,home,6,person,null,trips)
    if(!a||!b){trips.length-=Number(!!a)+Number(!!b);continue}
    const stay=rebuff?.18:8+hash(person+73)*19
    const room=cycle-stay-a.duration-b.duration
    const phase=(j+hash(v.i+person))/eveningWeight[v.id]
    a.start=room*phase*(v.id==='restaurant'?.45:1)
    b.start=a.start+a.duration+stay
    if(!rich&&discreet)a.purpose=b.purpose='furtive'
   }
  }
 }
 for(const trip of trips)for(let t=Math.floor(trip.start);t<Math.min(cycle,trip.start+trip.duration);t++)schedule[t].push(trip)
 return {trips,schedule}
}
