// Bounds in the model's local frame (rear, nose, half width). Include
// the shafts, the muzzle, projecting wheels and the delivery trailer.
const bounds={
 cart:[-.274,.348,.113],barrow:[-.05,.242,.064],bike:[-.14,.148,.051],
 trike:[-.14,.148,.078],trailer:[-.30,.148,.083],porter:[-.05,.12,.05]
}
export const vehicleScale=(scale,trip)=>{
 const load=trip.vehicle==='cart'?(trip.cargo?.qty>=8?1.15:trip.cargo?.qty<5?.86:1):1
 return Math.min(scale,1.08)*load
}

// The route starts and ends at the door. Keep the body of the model
// outside the doorway even at maximum scale, without changing the clock.
export function doorClearance(trip,from,to){
 const [rear,nose]=bounds[trip.vehicle]
 const scale=vehicleScale(1.08,trip)
 const start=from.gate||from.i===from.j?0:.02-rear*scale
 const end=to.gate||to.i===to.j?0:.02+nose*scale
 if(!start&&!end)return
 const fraction=Math.min(1,.96*trip.length/(start+end))
 return {start:start*fraction,span:1-(start+end)*fraction/trip.length}
}

export function footprint(p,trip,scale,height){
 const [back,nose,width]=bounds[trip.vehicle]??(trip.sidewalk?bounds.porter:bounds.barrow)
 const size=vehicleScale(scale,trip),offset=(nose+back)*.5*size
 const u=Math.sin(p.yaw),v=Math.cos(p.yaw)
 return {x:p.x+offset*u,z:p.z+offset*v,u,v,half:(nose-back)*.5*size+.014,
  width:width*size+.009,height:p.deck??height??0}
}

// Separating axes of two oriented rectangles. Bridges clear the street.
export function intersects(a,b){
 const x=b.x-a.x,z=b.z-a.z
 if(Math.abs(x)>1||Math.abs(z)>1||Math.abs(b.height-a.height)>.35)return false
 const dot=Math.abs(a.u*b.u+a.v*b.v),cross=Math.abs(a.u*b.v-a.v*b.u)
 return Math.abs(x*a.u+z*a.v)<a.half+dot*b.half+cross*b.width&&
  Math.abs(x*a.v-z*a.u)<a.width+dot*b.width+cross*b.half&&
  Math.abs(x*b.u+z*b.v)<b.half+dot*a.half+cross*a.width&&
  Math.abs(x*b.v-z*b.u)<b.width+dot*a.width+cross*a.half
}

const key=b=>Math.floor(b.x)+512*Math.floor(b.z)
const around=[0,1,-1,512,-512,513,-513,511,-511]
export const maxDelay=6
// Reserve old footprints first. A later vehicle cannot move into space
// still occupied by a leader, even when the input order changes. Waiting
// consumes only visual time, not deliveries or employment in the model.
export function trafficSpace(actors,scale,memory,time,position,sample){
 const vehicles=actors.filter(a=>a.trip.cargo||a.trip.vehicle)
 if(!vehicles.length)return
 const space=new Map()
 function reserve(a,b){
  const k=key(b)
  if(!space.has(k))space.set(k,[])
  space.get(k).push(b)
  a.box=b
 }
 function blocked(box){
  const k=key(box)
  for(const offset of around){
   const group=space.get(k+offset)
   if(group)for(const b of group)if(b.active&&intersects(box,b))return b
  }
 }
 function shape(a,p){
  const box=footprint(p,a.trip,scale,p.deck??sample?.(p.x,p.z)??a.height)
  box.active=true
  return box
 }
 vehicles.sort((a,b)=>a.trip.start-b.trip.start||b.p.s-a.p.s||a.trip.person-b.trip.person)
 for(const a of vehicles){
  const old=memory?.get(a.trip),dt=time-old?.time
  if(!(dt>=0&&dt<.4))continue
  a.previous=old
  if(old.retired||old.hidden)continue
  const hold=shape(a,old.p)
  if(!blocked(hold))reserve(a,hold)
 }
 for(const a of vehicles){
  const {trip,previous:old,box}=a
  const dt=old?Math.min(.08,time-old.time):0
  const goal=a.p.s,prior=old?.p.s??0
  if(box)box.active=false
  let p=a.p,b,wait=old?.stopped??0
  if(!old?.retired){
   if(old&&trip.points){
    // Advance a delayed vehicle on its actual polyline, including bends.
    // Even accelerated trips cannot tunnel across a busy intersection.
    const pace=trip.length/trip.duration
    const advance=Math.min(.085,dt*pace*(trip.times?1.95:1.32))
    const s=Math.min(goal,prior+advance)
    if(s<goal)p=position(trip,time,s)
   }
   b=shape(a,p)
   if(blocked(b)){
    b=null
    if(box){p=old.p;b=box;b.active=true;wait+=dt}
    else if(!old&&trip.points){
     // Opening a view mid-journey can reveal several simultaneous
     // arrivals. Form a short queue without crossing a doorway.
     for(let k=1;k<=20;k++){
      const s=goal-k*.106
      if(s<0)break
      const q=position(trip,time,s),candidate=shape(a,q)
      if(!blocked(candidate)){b=candidate;p=q;break}
     }
    }
   }else wait=0
  }
  // A jam that cannot clear loses one visual trip, never teleports it
  // through a neighbour. Production and scheduled counts are unchanged.
  const retired=old?.retired||wait>=maxDelay||(!b&&(old?.stopped??0)+dt>=maxDelay)
  a.hidden=!!retired||!b
  if(a.hidden){
   if(b)b.active=false
   p=old?.p??(trip.points?position(trip,time,0):p)
   wait+=dt
  }else{
   if(b!==box)reserve(a,b)
   a.height=b.height
  }
  p.stride=old?(old.p.stride??0)+Math.max(0,p.s-prior):p.s
  a.p=p
  a.behind=p.s<goal-.001
  a.stopped=wait>0
  memory?.set(trip,{p,time,stopped:wait,hidden:a.hidden,retired})
 }
 return space
}

// Walkers already anticipate traffic in separate(). Handle the remaining
// contacts against the final, stopped poses, including the back of a cart.
export function clearWheels(a,space,scale){
 const {p}=a,r=.055*scale
 for(let pass=0;pass<3;pass++){
  let hit=false
  const k=key(p)
  for(const offset of around){
   const group=space.get(k+offset)
   if(!group)continue
   for(const b of group){
    if(!b.active||Math.abs(b.height-(a.height??0))>.35)continue
    const x=p.x-b.x,z=p.z-b.z
    const side=x*b.v-z*b.u,along=x*b.u+z*b.v
    const lateral=b.width+r-Math.abs(side),forward=b.half+r-Math.abs(along)
    if(lateral<=0||forward<=0)continue
    if(pass===2||p.sit>.5){a.hidden=true;return}
    const dx=lateral<=forward?Math.sign(side||1)*(lateral+.001):0
    const dz=lateral>forward?Math.sign(along||1)*(forward+.001):0
    p.x+=dx*b.v+dz*b.u;p.z+=dz*b.v-dx*b.u
    hit=true
   }
  }
  if(!hit)return
 }
}
