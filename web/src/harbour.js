import {X,Y,dirs} from './land.js'
import {portOf,portLevel,approach} from './ports.js'
import {raster} from './mesh.js'

const granite=0x938a7c,stone=0xc6bba5,cap=0xe4d9c0,iron=0x29464b,oak=0x865335
const red=0xb44c35,slate=0x435463,plaster=0xf3e8ce

// Each corner belongs to all the adjoining aprons. The shared apron
// climbs with the bank while buildings sit on level granite plinths.
export function harbour(c,grid,sample,put,triangle){
 const main=portOf(c)
 if(main==null)return
 const water=c.field.water,level=portLevel(c),base=grid.lots[main]
 // Keep free-form pier segments aligned with the pointer. Only widen
 // individual landings that need a building above them.
 const all=Object.keys(c.cells).filter(i=>c.cells[i].id==='port').map(i=>grid.lots[i])
 const lots=all.filter(l=>l===base||!c.cells[l.i].piers)
 for(const l of all)if(lots.length<4&&l!==base&&c.cells[l.i].piers&&!water[l.r])lots.push(l)
 const floor=new Map(),heights=new Map()
 for(const p of lots){
  const y=sample(p.x,p.z)+.093
  floor.set(p.i,y)
  for(const v of p.corners)heights.set(v,Math.max(heights.get(v)??-Infinity,sample(v.x,v.z)+.075,y-.08))
 }
 const point=v=>({x:v.x,z:v.z,y:heights.get(v)})
 function beam(a,b,w,h,col,offset=0){
  const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,d=Math.hypot(dx,dz)
  put(0,(a.x+b.x)/2,(a.y+b.y-h)/2+offset,(a.z+b.z)/2,Math.hypot(d,dy)+.008,h,w,col,Math.atan2(-dz,dx),Math.atan2(dy,d))
 }
 for(const p of lots){
  const mid={x:p.x,z:p.z,y:floor.get(p.i)}
  for(let k=0;k<4;k++){
   const a=point(p.corners[(k+1)%4]),b=point(p.corners[(k+2)%4])
   triangle?.(mid,b,a,stone)
   const j=p.neighbors[k],other=c.cells[j]
   if(floor.has(j))continue
   const low=Math.min(a.y,b.y,mid.y,water[grid.lots[j]?.r]?sample(grid.lots[j].x,grid.lots[j].z):mid.y)-.45
   const A={...a,y:low},B={...b,y:low}
   triangle?.(a,b,A,granite);triangle?.(A,b,B,granite)
   if(other?.id==='quay'||['roman','path','pedestrian','avenue','boulevard','cycleway'].includes(other?.id)){
    const q=other.point??grid.lots[j]
    beam(mid,{...q,y:other.point?.deck??sample(q.x,q.z)+.02},.53,.095,stone)
   }else if(water[grid.lots[j]?.r]){
    beam(a,b,.095,.076,cap,-.009)
    for(const f of [.17,.83]){
     const x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f,y=a.y+(b.y-a.y)*f
     put(11,x,y-.36,z,.068,.46,.068,iron)
     put(11,x,y+.087,z,.09,.027,.09,oak)
    }
   }
  }
  for(const v of p.corners)for(const j of v.faces){
   if(j<=p.i||!floor.has(j)||p.neighbors.includes(j))continue
   if(p.neighbors.some(n=>floor.has(n)&&v.faces.includes(n)))continue
   const q=grid.lots[j]
   // Chamfer both sides of a diagonal joint, leaving the street
   // and building footprints on either side clear.
   const end={x:q.x,z:q.z,y:floor.get(j)}
   const pivot=point(v)
   const towards=b=>({x:v.x+.37*(b.x-v.x),z:v.z+.37*(b.z-v.z),y:pivot.y+.37*(heights.get(b)-pivot.y)})
   for(const sign of [-1,1]){
    const edge=(l,s)=>l.corners[(l.corners.indexOf(v)+4+s)%4]
    const a=edge(p,sign),b=edge(q,-sign)
    if(a.faces.some(n=>b.faces.includes(n)&&c.cells[n]))continue
    const A=towards(a),B=towards(b)
    triangle?.(pivot,sign>0?A:B,sign>0?B:A,stone)
    beam(A,B,.066,.145,granite,-.044)
   }
   beam(mid,end,.36,.125,cap,-.05)
  }
 }

 // Use a short reach of shoreline to estimate a stable seaward normal.
 function frame(p){
  let x=0,z=0
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(water[raster(p.x+a,p.z+b)]){
   x+=a;z+=b
  }
  const shore=c.cells[main].shore
  if(!x&&!z){x=X(shore)-X(base.r);z=Y(shore)-Y(base.r)}
  const len=Math.hypot(x,z)||1,u=x/len,v=z/len
  const y=Math.max(floor.get(p.i),...p.corners.map(v=>heights.get(v)))
  const pos=(a,b)=>({x:p.x+a*u-b*v,z:p.z+a*v+b*u})
  function part(a,b,t,w,h,d,color,shape=0,roll=0){
   const q=pos(a,b)
   put(shape,q.x,y+t,q.z,w,h,d,color,Math.atan2(-v,u),roll)
  }
  return {part,pos,y}
 }
 const {part,pos,y}=frame(base)
 const channel=approach(c,main)
 const obstructions=new Set()
 for(const i in c.cells)if(+i!==main&&grid.lots[i])obstructions.add(grid.lots[i].r)
 // Lay the mole beside the fairway, on the less obstructed side.
 function reach(side){
  let end=.48
  for(let a=.6;a<1.24+Math.min(2.8,(lots.length-1)*.36);a+=.16){
   const q=pos(a,side*.74)
   const r=raster(q.x,q.z)
   if(obstructions.has(r)||channel.some((p,j)=>{
    const prev=channel[j-1]??p,dx=p.x-prev.x,dz=p.z-prev.z
    const t=Math.min(1,Math.max(0,((q.x-prev.x)*dx+(q.z-prev.z)*dz)/(dx*dx+dz*dz||1)))
    return Math.hypot(prev.x+t*dx-q.x,prev.z+t*dz-q.z)<.47
   }))break
   if(!water[r]){
    if(a<1.1)continue
    break
   }
   end=a
  }
  return end
 }
 const left=reach(-1),right=reach(1),side=left>right?-1:1
 const length=Math.max(left,right),off=side*(length>.6?.74:.31)
 const extension=length>.6
 const tip=extension?length:.41
 const end=pos(tip,off)
 const depth=Math.max(.45,y-sample(end.x,end.z)+.23)
 const apronY=floor.get(main)-y
 // A high bank needs an abutment all the way down to the water.
 if(apronY<-.09)part(.31,side*.265,apronY-.14,.265,.17-apronY,.44,granite)
 if(!extension)part(.35,off,-.29,.44,.37,.49,stone)
 if(extension){
  part(.32,side*.45,-.29,.33,.32,.63,granite)
  part(.32,side*.45,.03,.36,.041,.66,cap)
  part((length+.21)/2,off,-depth,length-.21,depth+.03,.36,granite)
  part((length+.21)/2,off,.031,length-.21,.043,.395,cap)
  part((length+.21)/2,off+side*.16,.074,length-.21,.078,.065,stone)
  for(let a=.63;a<length-.18;a+=.34){
   part(a,off-side*.177,-.31,.055,.47,.055,oak,11)
   part(a,off,.074,.018,.004,.29,granite)
  }
 }
 const tall=.38+.22*Math.min(7,Math.sqrt(level))
 const tower=(t,w,h,col,k=6)=>part(tip,off,t,w,h,w,col,k)
 tower(-depth,.46,depth+.09,granite);tower(.09,.48,.06,cap)
 tower(.15,.314,tall*.34,plaster);tower(.15+tall*.34,.284,tall*.21,red)
 tower(.15+tall*.55,.25,tall*.45,plaster)
 const gallery=.15+tall
 tower(gallery,.365,.06,iron);tower(gallery+.06,.212,.167,0xffdb78)
 for(let k=0;k<8;k++){
  const a=Math.cos(k*Math.PI/4),b=Math.sin(k*Math.PI/4)
  part(tip+a*.109,off+b*.109,gallery+.06,.014,.18,.014,iron)
  if(level>2)part(tip+a*.162,off+b*.162,gallery+.054,.014,.093,.014,iron)
 }
 tower(gallery+.226,.302,.041,iron);tower(gallery+.267,.284,.14,red,10)
 tower(gallery+.4,.018,.105,iron)
 for(let k=0;k<3;k++)part(tip+.138-k*.016,off,.21+k*tall*.27,.036,.084,.047,iron)
 // Spread the one-off installations over the connected waterfront.
 const wings=lots.filter(p=>p!==base).sort((a,b)=>Math.hypot(a.x-base.x,a.z-base.z)-Math.hypot(b.x-base.x,b.z-base.z)||a.i-b.i)

 const crane=wings.find(p=>water[p.r]||dirs.some(d=>water[p.r+d]))??wings[0]
 const market=wings.find(p=>p!==crane)
 const office=wings.find(p=>p!==crane&&p!==market)
 const tanks=wings.find(p=>p!==crane&&p!==market&&p!==office)
 for(const p of lots){
  const {part:f,y:top}=frame(p)
  const min=Math.min(floor.get(p.i),...p.corners.map(v=>heights.get(v)))-.07
  const mainHall=p===base
  const plinth=(a,w,d)=>f(a,0,min-top,w,top-min+.027,d,granite)
  if(p===crane){
   plinth(-.09,.52,.51)
   f(-.09,0,.025,.38,.114,.38,iron,6)
   f(-.09,0,.139,.145,.526,.145,oak)
   f(.105,0,.68,.83,.067,.095,oak)
   f(.06,0,.49,.498,.04,.051,oak,0,.78)
   f(-.247,0,.53,.12,.146,.174,iron)
   f(.484,0,.334,.014,.35,.014,iron)
   f(.484,0,.211,.14,.132,.145,oak)
   continue
  }
  if(p===market){
   plinth(-.053,.61,.78)
   for(const b of [-.34,0,.34])for(const a of [-.31,.205])f(a,b,.026,.046,.35,.046,iron)
   for(let k=0;k<9;k++)f(-.053,(k-4)*.099,.367,.704,.159,.1,k%2?plaster:red,4)
   f(.08,0,.03,.18,.143,.712,oak)
   for(let k=-2;k<=2;k++)f(.08,k*.134,.173,.157,.035,.119,k%2?0x7ba3a6:0xdfae6b)
   continue
  }
  if(p===tanks){
   plinth(-.065,.6,.8)
   for(const b of [-.19,.19]){
    f(-.065,b,.027,.347,.51,.347,stone,6)
    for(const t of [.105,.471])f(-.065,b,t,.355,.028,.355,iron,6)
    f(-.065,b,.535,.37,.119,.37,slate,10)
   }
   continue
  }
  if(!mainHall&&p!==office){
   if(p!==wings[4])continue
   plinth(-.08,.48,.68)
   for(let k=0;k<4;k++){
    const a=k%2*.21-.19,b=Math.floor(k/2)*.291-.15
    f(a,b,.029,.197,.152,.269,oak)
    f(a,b,.181,.029,.01,.271,stone)
   }
   continue
  }
  const h=(mainHall?.48:.41)+.112*Math.min(7,Math.sqrt(level))
  plinth(-.145,.552,.807)
  f(-.145,0,.025,.51,h,.78,mainHall?plaster:stone)
  f(-.145,0,h+.021,.566,.047,.824,iron)
  f(-.145,0,h+.068,.596,.215,.853,slate,4)
  f(-.145,0,h+.266,.047,.034,.876,granite)
  for(const b of [-.247,0,.247]){
   f(.117,b,.03,.036,.254,.178,iron)
   f(.14,b,.28,.045,.036,.216,cap)
   for(let y=.378;y+.12<h;y+=.225){
    f(.12,b,y,.035,.117,.122,iron)
    f(.142,b,y-.009,.029,.138,.013,cap)
   }
  }
  for(const b of [-.393,.393]){
   f(-.145,b,.112,.146,.177,.023,iron)
   f(-.145,b,.284,.177,.025,.041,cap)
   f(-.145,b,.106,.018,.18,.039,stone)
  }
  if(mainHall||p===office){
   f(.193,0,.323,.206,.034,.82,iron)
   for(const b of [-.36,-.122,.122,.36])f(.265,b,.027,.032,.296,.032,cap)
   if(p===office){
    f(-.145,0,h+.17,.216,.324,.218,plaster)
    f(-.025,0,h+.34,.021,.116,.116,iron,6)
    f(-.145,0,h+.49,.294,.194,.294,slate,1)
   }else{
    f(-.145,0,h+.285,.018,.354,.018,iron)
    f(-.145,.087,h+.535,.023,.093,.17,red)
   }
  }
 }
}
