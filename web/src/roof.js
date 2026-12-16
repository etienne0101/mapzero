import {terrace} from './roadside.js'
import {built,courtPlan} from './courtyard.js'
import {isStreet} from './streets.js'
import {dirs,N,X,Y} from './land.js'

export function buildings(cells,grid){
 const unseen=new Set(Object.keys(cells).map(Number).filter(i=>cells[i].id!=='span'&&!terrace(cells[i].id)&&!isStreet(cells[i].id)&&!['pasture','garden','monument','wall','path','quarry','gold','port','marina'].includes(cells[i].id)))
 const groups=[]
 for(const i of unseen){
  const group=[i]
  unseen.delete(i)
  for(const j of group)for(const k of grid?grid.lots[j].neighbors:dirs.map(d=>j+d)){
   if(unseen.has(k)&&cells[k].id===cells[i].id){group.push(k);unseen.delete(k)}
  }
  groups.push(group)
 }
 return groups
}
export function deck(cells,i){
 const {h,id}=cells[i]
 const supports=j=>cells[j]?.id===id&&cells[j].h>=h
 if(dirs.every(d=>supports(i+d)&&cells[i+d].h>h))return true
 const shifts=[-1,0,1]
 return shifts.some(a=>shifts.some(b=>shifts.every(u=>shifts.every(v=>supports(i+a+u+(b+v)*N)))))
}
// Shared half-grid samples form valleys at re-entrant corners, hips at
// convex corners and a high, continuous ridge across double-width wings.
export function roofCell(i,has,gable,grid){
 const x=X(i),z=Y(i),triangles=[],ends=[]
 const point=(u,v,l)=>[x+u*.5,l,z+v*.5]
 const adj=d=>grid?grid.lots[i].neighbors[dirs.indexOf(d)]:i+d
 const corner=(d,e)=>{
  if(!grid)return Number(has(adj(d))&&has(adj(e))&&has(i+d+e))*2
  const p=grid.lots[i].corners[(dirs.indexOf(d)+(dirs[(dirs.indexOf(d)+1)%4]===e?2:1))%4]
  return p.faces.every(has)?2:0
 }
 const pivot=point(0,0,1)
 for(let j=0;j<4;j++){
  const d=dirs[j],e=dirs[(j+1)%4],u=Number(d===1)-Number(d===-1),v=(d-u)/N
  const left=point(u+v,v-u,corner(d,-e)),right=point(u-v,v+u,corner(d,e))
  const peak=gable&&!has(adj(d))&&!has(adj(e))&&!has(adj(-e))&&(has(adj(-d))||!!u&&!has(adj(-d)))
  const middle=point(u,v,has(adj(d))?(left[1]&&right[1]?2:1):Number(peak))
  triangles.push([pivot,middle,left],[pivot,right,middle])
  if(peak)ends.push([left,middle,right])
 }
 return {triangles,ends}
}

export function terraces(cells,grid,group,courts=new Map()){
 const tiles=new Set(),left=new Set(group)
 // A recessed terrace can span a whole connected floor, including narrow
 // wings that would not qualify for a flat roof by themselves.
 for(const first of left){
  const floor=[first],{h}=cells[first]
  left.delete(first)
  let enclosed=true
  for(const i of floor)for(const j of grid.lots[i].neighbors){
   if(cells[j]?.id===cells[first].id&&cells[j].h===h){
    if(left.delete(j))floor.push(j)
   }else if(!built(cells,j,isStreet)||cells[j].h<=h)enclosed=false
  }
  if(!enclosed)continue
  const plan=courtPlan(grid,floor,cells)
  for(const i of floor){tiles.add(i);courts.set(i,plan)}
 }
 for(const i of group){
  const {id,h}=cells[i],lot=grid.lots[i]
  const supports=j=>cells[j]?.id===id&&cells[j].h>=h
  if(courts.has(i))continue
  const around=new Set(lot.corners.flatMap(p=>p.faces))
  if(around.size>=8&&[...around].every(supports))
   for(const j of around)if(cells[j].h===h)tiles.add(j)
 }
 return tiles
}

// One stairwell per connected level. Prefer a facade, then a shared
// lower terrace. An enclosed courtyard gets an interior flight.
export function stairwells(cells,grid,decks){
 const remaining=new Set(decks),stairs=new Map()
 const neighbors=i=>grid?grid.lots[i].neighbors:dirs.map(d=>i+d)
 for(const first of remaining){
  const level=cells[first].h,queue=[first]
  remaining.delete(first)
  let best
  for(const i of queue){
   const around=neighbors(i)
   for(const side of [1,0,2,3]){
    const j=around[side]
    if(remaining.has(j)&&cells[j].h===level){remaining.delete(j);queue.push(j)}
    const score=decks.has(j)&&cells[j].h===level-1?4:!cells[j]?3:cells[j].h<level?2:1
    if(!best||score>best.score)best={i,side,score}
   }
  }
  stairs.set(best.i,best.side)
 }
 return stairs
}
