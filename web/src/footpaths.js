import {isStreet} from './streets.js'
import {S} from './land.js'

// Walking off-road: people cross open ground, slower than on a street.
// The search weighs slope heavily, so routes bend along the contours
// instead of climbing straight, and a little per-parcel roughness keeps
// them from looking ruled. Water is crossed only on a bridge.
const rough=i=>Math.abs(Math.sin(i*91.7+13.1)*4375.85)%1
export const footPace=.58
export function walkable(c,grid,i,ends){
 const l=grid.lots[i]
 if(!l)return false
 const cell=c.cells[i]
 if(ends?.has(i))return true
 if(cell?.id==='bridge')return true
 if(c.field.water[l.r])return false
 if(!cell)return true
 if(isStreet(cell.id))return true
 return cell.zone!=null&&cell.id==='garden'
}
function around(grid,l){
 const out=new Set()
 for(const p of l.corners)for(const j of p.faces??[])if(j!==l.i&&j>=0)out.add(j)
 for(const j of l.neighbors)if(j>=0)out.add(j)
 return out
}
export function groundRoute(c,grid,a,b,limit=60,trodden=null){
 const A=grid.lots[a],B=grid.lots[b]
 if(!A||!B||Math.hypot(A.x-B.x,A.z-B.z)>limit)return null
 const h=c.field.h,ends=new Set([a,b])
 const cost=new Map([[a,0]]),prev=new Map(),heap=[[Math.hypot(A.x-B.x,A.z-B.z),a]]
 const push=e=>{heap.push(e);let k=heap.length-1;while(k){const p=(k-1)>>1;if(heap[p][0]<=e[0])break;heap[k]=heap[p];k=p}heap[k]=e}
 const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let k=0;for(;;){let m=2*k+1;if(m>=heap.length)break;if(m+1<heap.length&&heap[m+1][0]<heap[m][0])m++;if(heap[m][0]>=last[0])break;heap[k]=heap[m];k=m}heap[k]=last}return top}
 let seen=0
 while(heap.length&&seen++<9000){
  const [,i]=pop()
  if(i===b)break
  const l=grid.lots[i],g=cost.get(i)
  for(const j of around(grid,l)){
   if(!walkable(c,grid,j,ends))continue
   const m=grid.lots[j],d=Math.hypot(m.x-l.x,m.z-l.z)
   const slope=Math.abs((h[m.r]||0)-(h[l.r]||0))/(d*S)
   const street=c.cells[j]&&isStreet(c.cells[j].id)
   const step=d*(1+14*slope+60*slope*slope)*(street?.55:trodden?.has(j)?.62:1+.45*rough(j))
   const next=g+step
   if(next<(cost.get(j)??Infinity)){cost.set(j,next);prev.set(j,i);push([next+Math.hypot(m.x-B.x,m.z-B.z),j])}
  }
 }
 if(!prev.has(b)&&a!==b)return null
 const path=[]
 for(let k=b;k!=null;k=prev.get(k))path.unshift(k)
 return path
}
// Rounded polyline through the parcel centres, ends kept in place.
export function smooth(points,passes=2){
 let p=points
 for(let n=0;n<passes&&p.length>2;n++){
  const out=[p[0]]
  for(let k=0;k<p.length-1;k++){
   const a=p[k],b=p[k+1]
   if(k>0)out.push({x:a.x*.75+b.x*.25,z:a.z*.75+b.z*.25})
   if(k<p.length-2)out.push({x:a.x*.25+b.x*.75,z:a.z*.25+b.z*.75})
  }
  out.push(p.at(-1))
  p=out
 }
 return p
}
