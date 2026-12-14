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
export const built=(cells,j,isStreet)=>{const c=cells[j];return !!c&&c.h>0&&c.zone==null&&c.id!=='wall'&&!isStreet(c.id)}
// Open ground closed on its four sides by buildings becomes a court garden.
export function cloisters(grid,cells,isStreet){
 const out=[]
 for(const l of grid.lots){
  if(!l.open||cells[l.i]||l.neighbors.length<4)continue
  if(l.neighbors.every(j=>built(cells,j,isStreet)))out.push(l.i)
 }
 return out
}
