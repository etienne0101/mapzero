import {manors,units} from './households.js'
import {guards} from './defence.js'
import {shops,isResidence,usableFloors} from './commerce.js'
import {isStreet} from './streets.js'
import {cloisters} from './courtyard.js'

// Workers per storey of each workplace. Shops carry their own figure.
export const jobTable={port:5,saw:4,quarry:5,kiln:4,school:3,paper:3,library:3,iron:4,gold:5,college:6}
// Notable households drawn to the town per storey of a prestige employer.
export const prestige={fence:1,brothel:1,college:1,jeweler:1,bank:2,notary:1,post:.5}
// Households a noble residence offers per storey.
const seats={manor:1,castle:2}
// People per makeshift shelter, and the most shelters a camp tolerates.
export const perShelter=3,maxShelters=36

// Housing offered and jobs requested, counted cell by cell exactly as the
// day's traffic does, so the panel matches the people seen in the streets.
export function census(g,c){
 const jobs=[],homes={home:0,manor:0,castle:0},elite={demand:0,supply:0,sources:[]}
 const groups=manors(c)
 let housing=g.rules.settlers,pastureCount=0
 for(const [key,cell] of Object.entries(c.cells)){
  const i=+key,{id,zone}=cell
  if(isStreet(id)||id==='wall'||zone!=null&&zone!==i)continue
  if(id==='pasture'&&pastureCount++%6)continue
  const z=c.zones?.[zone]
  if(units(cell,i,groups)){
   const n=g.rules.housing*units(cell,i,groups)
   housing+=n
   if(homes[id]!=null)homes[id]+=n;else homes.home+=n
  }
  if(seats[id])elite.supply+=seats[id]*units(cell,i,groups)
  if(isResidence(id)||!usableFloors(cell)||!g.catalog[id]?.enabled)continue
  const building=z&&z.done<z.days
  const slots=id==='fortress'?guards(cell):z?Math.min(16,Math.ceil(Math.sqrt(z.lots.length))*(building?2:1)):(shops[id]?.jobs??jobTable[id]??1)*usableFloors(cell)
  jobs.push({i,id,slots})
  if(prestige[id]&&!z){
   const n=prestige[id]*usableFloors(cell)
   elite.demand+=n;elite.sources.push({i,id,n})
  }
 }
 elite.demand=Math.round(elite.demand)
 const demand=jobs.reduce((n,j)=>n+j.slots,0)
 const unhoused=Math.max(0,demand-housing)
 const shelters=Math.min(maxShelters,Math.ceil(unhoused/perShelter))
 return {jobs,demand,housing,homes,unhoused,shelters,camped:Math.min(unhoused,shelters*perShelter),elite}
}

// Group workplaces by building type for a short readable list.
export function byType(g,list){
 const out=new Map()
 for(const {id,slots,n} of list){
  const row=out.get(id)??{id,name:g.catalog[id]?.name??id,count:0,slots:0}
  row.count++;row.slots+=slots??n
  out.set(id,row)
 }
 return [...out.values()].sort((a,b)=>b.slots-a.slots)
}

// Makeshift shelters on free parcels around the workplaces lacking housing,
// shared in proportion to each workplace's jobs and never far from it.
export function encampment(g,c,grid,info=census(g,c),reach=5,reserved=null){
 if(!info.shelters)return []
 const taken=new Set(),spots=[]
 reserved??=new Set(cloisters(grid,c.cells,isStreet))
 const free=l=>l?.open&&!c.cells[l.i]&&!c.field.water[l.r]&&!taken.has(l.i)&&!reserved.has(l.i)
 const places=info.jobs.filter(j=>!c.cells[j.i]?.zone).sort((a,b)=>b.slots-a.slots)
 const total=places.reduce((n,j)=>n+j.slots,0)||1
 let left=info.shelters
 for(const [k,w] of places.entries()){
  if(left<=0)break
  const share=k===places.length-1?left:Math.min(left,Math.round(info.shelters*w.slots/total))
  if(!share)continue
  // Breadth-first from the workplace: the camp grows outward from its door.
  const seen=new Map([[w.i,0]]),queue=[w.i]
  let placed=0
  for(let n=0;n<queue.length&&placed<share;n++){
   const l=grid.lots[queue[n]],d=seen.get(l.i)
   if(d>0&&free(l)&&hash(l.i)>.22){
    taken.add(l.i);placed++
    spots.push({i:l.i,work:w.i,kind:hash(l.i*7+3)<.45?'tipi':hash(l.i*7+3)<.8?'hut':'tent',fire:hash(l.i*13)<.3,people:hash(l.i*17)<.55?1+Math.floor(hash(l.i*19)*2):0})
   }
   if(d>=reach)continue
   for(const j of l.neighbors)if(grid.lots[j]&&!seen.has(j)&&(grid.lots[j].open||c.cells[j])){seen.set(j,d+1);queue.push(j)}
  }
  left-=placed
 }
 return spots
}
const hash=n=>Math.abs(Math.sin(n*127.1+311.7)*43758.5453)%1
