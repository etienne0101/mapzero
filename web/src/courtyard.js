import {terrace} from './roadside.js'
import {isStreet as isWalk} from './streets.js'
import {hasEdge} from './lines.js'

// Ground enclosed by walls, drawn wall to wall. Walls may run at any angle,
// so a parcel crossed by a wall is clipped along it rather than filled whole.
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
function intersects(p,q,a,b){
 const d1=cross(a,b,p),d2=cross(a,b,q),d3=cross(p,q,a),d4=cross(p,q,b)
 return (d1>0)!==(d2>0)&&(d3>0)!==(d4>0)&&Math.abs(d1-d2)>1e-9
}
const spans=cell=>cell?.id==='wall'?cell.spans??[]:[]

// Keep the part of a convex polygon on the side of line a-b given by sign.
function clip(poly,a,b,sign){
 const out=[]
 for(let k=0;k<poly.length;k++){
  const p=poly[k],q=poly[(k+1)%poly.length]
  const sp=sign*cross(a,b,p),sq=sign*cross(a,b,q)
  if(sp>=0)out.push(p)
  if((sp>=0)!==(sq>=0)){
   const t=sp/(sp-sq)
   out.push({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t})
  }
 }
 return out
}
const centroid=poly=>({x:poly.reduce((s,p)=>s+p.x,0)/poly.length,z:poly.reduce((s,p)=>s+p.z,0)/poly.length})

export function enclosures(grid,cells,limit=1600){
 const walled=Object.keys(cells).filter(k=>cells[k].id==='wall').map(Number)
 if(!walled.length)return []
 const lots=grid.lots
 // Can one walk in a straight line from point p in lot i to point q in lot j?
 const clear=(p,i,q,j)=>![i,j].some(k=>spans(cells[k]).some(([a,b])=>intersects(p,q,a,b)))
 const shared=(l,j)=>l.edges.find(e=>e.a===j||e.b===j)
 const label=new Int32Array(lots.length).fill(-1),outside=[]
 for(const start of walled.flatMap(i=>[i,...lots[i].neighbors])){
  if(label[start]>=0||!lots[start]?.open)continue
  const id=outside.length,queue=[start]
  let open=false
  label[start]=id
  for(let n=0;n<queue.length;n++){
   const l=lots[queue[n]]
   if(queue.length>limit){open=true;break}
   for(const j of l.neighbors){
    const m=lots[j],e=shared(l,j)
    if(e&&hasEdge(cells,e,'wall'))continue
    if(!clear(l,l.i,m??l,j))continue
    if(!m?.open){open=true;continue}
    if(label[j]<0){label[j]=id;queue.push(j)}
   }
   if(l.neighbors.length<4)open=true
  }
  outside.push(open)
 }
 const inside=i=>label[i]>=0&&!outside[label[i]]
 const polygons=[]
 for(const [i,l] of lots.entries()){
  if(label[i]<0||!l.open)continue
  const cell=cells[i]
  if(cell&&cell.id!=='wall')continue
  const lines=spans(cell)
  if(!lines.length){if(inside(i))polygons.push({lot:i,points:l.corners.map(v=>({x:v.x,z:v.z}))});continue}
  // Split the parcel along each wall chord, then give every piece the
  // label of a parcel centre it can see without crossing a wall.
  let pieces=[l.corners.map(v=>({x:v.x,z:v.z}))]
  for(const [a,b] of lines)pieces=pieces.flatMap(p=>[clip(p,a,b,1),clip(p,a,b,-1)]).filter(p=>p.length>2)
  for(const points of pieces){
   const c=centroid(points)
   const seen=[i,...l.neighbors].find(j=>lots[j]&&label[j]>=0&&clear(c,i,lots[j],j))
   if(seen!=null&&inside(seen))polygons.push({lot:i,points})
  }
 }
 return polygons
}

// A building lot: anything with walls and floors, not a street, wall or zone.
export const built=(cells,j,isStreet)=>{const c=cells[j];return !!c&&c.id!=='pasture'&&c.id!=='span'&&!terrace(c.id)&&c.h>0&&c.zone==null&&c.id!=='wall'&&!isStreet(c.id)}
// Search only pockets touching a facade. Stop at the outermost building
// row, remembering every escape so adjacent seeds never repeat the walk.
export function courtPlans(grid,cells,isStreet){
 const {lots}=grid,faces=new Set(),seen=new Set(),out=[]
 let west=Infinity,east=-Infinity,north=Infinity,south=-Infinity
 for(const key in cells){
  const i=+key,l=lots[i]
  if(!l||!built(cells,i,isStreet)||['gold','port','quarry','garden','monument'].includes(cells[i].id))continue
  faces.add(i)
  if(l.col!=null){
   west=Math.min(west,l.col);east=Math.max(east,l.col)
   north=Math.min(north,l.row);south=Math.max(south,l.row)
  }
 }
 const escaped=new Set()
 for(const i of faces)for(const start of lots[i].neighbors){
  if(start<0||faces.has(start)||seen.has(start))continue
  const queue=[start],free=[]
  seen.add(start)
  let open=false
  for(const j of queue){
   const l=lots[j]
   if(!l?.open||l.neighbors.length<4||l.col!=null&&(l.col<=west||l.col>=east||l.row<=north||l.row>=south)){open=true;break}
   if(!cells[j])free.push(j)
   for(const k of l.neighbors){
    if(faces.has(k))continue
    if(k<0||escaped.has(k)){open=true;break}
    if(!seen.has(k)){queue.push(k);seen.add(k)}
   }
   if(open)break
  }
  if(open){for(const j of queue)escaped.add(j);continue}
  // Respect planted areas and paving already laid by the player.
  const left=new Set(free)
  for(const seed of left){
   const group=[seed]
   left.delete(seed)
   for(const j of group)for(const k of lots[j].neighbors)if(left.delete(k))group.push(k)
   out.push(courtPlan(grid,group,cells))
  }
 }
 return out
}
export const cloisters=(grid,cells,isStreet)=>courtPlans(grid,cells,isStreet).flatMap(p=>p.lots)

// Pick an actual parcel near the centroid, even for concave courtyards.
// Branch paths from the basin to porches and the middle of each frontage.
export function courtPlan(grid,group,cells){
 const {lots}=grid,inside=new Set(group),paths=new Map(),fronts=[],depth=new Map(),wave=[]
 let x=0,z=0
 for(const i of group){
  const l=lots[i]
  x+=l.x;z+=l.z
  l.neighbors.forEach((j,k)=>{
   if(inside.has(j))return
   if(!depth.has(i)){depth.set(i,0);wave.push(i)}
   fronts.push({i,k,j})
  })
 }
 x/=group.length;z/=group.length
 for(const i of wave)for(const j of lots[i].neighbors)if(inside.has(j)&&!depth.has(j)){
  depth.set(j,depth.get(i)+1);wave.push(j)
 }
 let centre=group[0],score=Infinity
 for(const i of group){
  const d=Math.hypot(lots[i].x-x,lots[i].z-z)-depth.get(i)*.75
  if(d<score){score=d;centre=i}
 }
 const parent=new Map([[centre,null]]),queue=[centre]
 for(const i of queue)for(const j of lots[i].neighbors)if(inside.has(j)&&!parent.has(j)){
  parent.set(j,i);queue.push(j)
 }
 const perimeter=new Map()
 for(const {i,k} of fronts)perimeter.set(i,(perimeter.get(i)||0)|(1<<k))
 const connected=new Set([centre]),best=new Map(),add=(i,k)=>paths.set(i,(paths.get(i)||0)|(1<<k))
 function connect({i,k}){
  add(i,k)
  while(!connected.has(i)){
   connected.add(i)
   const j=parent.get(i)
   add(i,lots[i].neighbors.indexOf(j));add(j,lots[j].neighbors.indexOf(i))
   i=j
  }
 }
 for(const f of fronts){
  const {i,k,j}=f,l=lots[i],side=(k+(l.rotation??0))%4
  const d=Math.hypot(l.x-x,l.z-z)
  if(!best.has(side)||d<best.get(side).d)best.set(side,{...f,d})
  if(cells[j]?.porch===lots[j]?.neighbors.indexOf(i)%2||cells[j]&&isWalk(cells[j].id))connect(f)
 }
 for(const f of best.values())connect(f)
 return {lots:group,centre,paths,perimeter}
}

// Only closed pockets between two street fronts and two building fronts.
// Never shrink a bigger clearing to fit, or furnish an oblique crossing.
export function cornerCourts(grid,cells,existing=[]){
 const seen=new Set(existing.flatMap(p=>p.lots)),out=[]
 const road=i=>isWalk(cells[i]?.id)
 const house=i=>built(cells,i,isWalk)&&!['gold','port','quarry','garden','monument'].includes(cells[i].id)
 for(const key of Object.keys(cells)){
  if(!road(key))continue
  for(const start of grid.lots[key].neighbors){
   if(start<0||cells[start]||seen.has(start))continue
   const group=[start],streets=new Set(),walls=new Set()
   let valid=true
   for(const i of group){
    const l=grid.lots[i]
    if(!l?.open||group.length>4||l.corners.some(v=>v.faces.some(j=>cells[j]?.oblique?.some(k=>v.faces.includes(k))))){valid=false;break}
    for(const j of l.neighbors){
     const n=grid.lots[j]
     if(!n){valid=false;break}
     const side=Math.abs(n.col-l.col)?(n.col>l.col?0:2):(n.row>l.row?1:3)
     if(road(j))streets.add(side)
     else if(house(j))walls.add(side)
     else if(cells[j]||seen.has(j)){valid=false;break}
     else if(!group.includes(j))group.push(j)
    }
    if(!valid)break
   }
   for(const i of group)seen.add(i)
   if(valid&&streets.size===2&&walls.size===2&&[...streets].every(s=>walls.has((s+2)%4)&&!walls.has(s))){
    out.push({...courtPlan(grid,group,cells),corner:true})
   }
  }
 }
 return out
}
