import {X,Y,dirs} from './land.js'
import {portOf,portLevel} from './ports.js'

// One orientation, one customs house and one beacon for the entire harbour.
// Adjacent sheds share their ridge direction; the apron remains unobstructed.
export function harbour(c,grid,sample,put){
 const main=portOf(c)
 if(main==null)return
 const l=grid.lots[main],port=c.cells[main],level=portLevel(c)
 const sx=X(port.shore)-X(l.r),sz=Y(port.shore)-Y(l.r)
 const len=Math.hypot(sx,sz)||1,u=sx/len,v=sz/len,angle=Math.atan2(-v,u)
 const stone=0xc8b691,ivory=0xeddab7,roof=0xa44932,wood=0x855130,deep=0x285054
 for(const [key,cell] of Object.entries(c.cells)){
  if(cell.id!=='port')continue
  const i=+key,p=grid.lots[i],h=cell.h,y=sample(p.x,p.z)
  const primary=i===main,wet=c.field.water[p.r]
  const front=primary||wet||dirs.some(d=>c.field.water[p.r+d])
  const part=(a,b,t,w,r,d,col,k=0)=>put(k,p.x+a*u-b*v,y+t,p.z+a*v+b*u,w,r,d,col,angle)
  const slab=(a,b,t,w,r,d,col)=>part(a,b,t,w,r,d,col)
  slab(0,0,-.41,1.018,.445,1.018,0x948571)
  slab(0,0,.035,1.01,.036,1.01,stone)
  // Join neighbouring aprons, including diagonal parcel corners.
  for(const j of new Set(p.corners.flatMap(q=>q.faces))){
   const q=grid.lots[j],other=c.cells[j]
   if(!other||other.id!=='port'&&other.id!=='quay'||other.id==='port'&&j<=i)continue
   const end=other.point??q,dx=end.x-p.x,dz=end.z-p.z,d=Math.hypot(dx,dz)
   if(d>1.78)continue
   const rise=sample(end.x,end.z)-y
   put(0,p.x+dx*.5,y+rise*.5-.26,p.z+dz*.5,Math.hypot(d,rise),.327,.665,stone,Math.atan2(-dz,dx),Math.atan2(rise,d))
  }
  if(front){
   slab(.455,0,.071,.085,.041,1,ivory)
   for(const b of [-.34,.34])part(.425,b,.11,.058,.089,.058,deep,6)
  }
  if(primary){
   // Broad landing and fenders on the approach side.
   for(let j=0;j<7;j++)slab(.22+j*.084,0,.095,.08,.064,.52,j%2?0xb17849:0xc88c55)
   for(const b of [-.24,.24])for(const a of [.27,.69])part(a,b,-.33,.071,.58,.071,wood,6)
  }
  const court=wet||!primary&&front&&h===1
  if(!court){
   const height=primary?.43+.075*Math.min(4,level-1):.32+.057*Math.min(4,h)
   const a=-.18,d=primary?.74:.87
   slab(a,0,.07,.5,height,d,ivory)
   slab(a,0,height+.057,.58,.052,d+.06,wood)
   part(a,0,height+.107,.61,primary?.208:.148,d+.084,roof,4)
   slab(a,0,height+(primary?.302:.242),.052,.04,d+.09,0xbc6242)
   for(const b of [-.244,0,.244]){
    slab(.079,b,.08,.024,.244,.166,deep)
    slab(.096,b,.308,.05,.035,.21,wood)
    for(const s of [-1,1])slab(.134,b+s*.1,.073,.043,.265,.036,ivory)
    if(height>.43){
     slab(.072,b,.393,.018,.121,.107,deep)
     slab(.09,b,.39,.013,.13,.012,stone)
    }
   }
   slab(.117,0,.342,.205,.048,d+.06,deep)
   for(const s of [-1,1])for(const j of [-1,1])slab(a+j*.119,s*d/2,.196,.102,.15,.019,deep)
  }else{
   for(let j=0;j<Math.min(4,h+1);j++){
    const a=-.26+.174*(j%2),b=-.24+.17*Math.floor(j/2)
    slab(a,b,.072,.162,.144,.154,0xb77a43)
    slab(a,b,.211,.029,.012,.154,wood)
   }
   // Join neighbouring aprons, including diagonal parcel corners.
  for(const j of new Set(p.corners.flatMap(q=>q.faces))){
   const q=grid.lots[j],other=c.cells[j]
   if(!other||other.id!=='port'&&other.id!=='quay'||other.id==='port'&&j<=i)continue
   const end=other.point??q,dx=end.x-p.x,dz=end.z-p.z,d=Math.hypot(dx,dz)
   if(d>1.78)continue
   const rise=sample(end.x,end.z)-y
   put(0,p.x+dx*.5,y+rise*.5-.26,p.z+dz*.5,Math.hypot(d,rise),.327,.665,stone,Math.atan2(-dz,dx),Math.atan2(rise,d))
  }
  if(front){
    slab(-.17,.225,.07,.069,.53,.069,wood)
    slab(.039,.225,.595,.56,.051,.057,wood)
    slab(.296,.225,.36,.014,.24,.014,deep)
    slab(.296,.225,.286,.089,.08,.09,0x996839)
   }
  }
  if(primary&&level>=2){
   const a=.255,b=-.34,r=.645+Math.min(6,level)*.078
   const tower=(t,w,h,color,k=6)=>part(a,b,t,w,h,w,color,k)
   tower(.07,.242,r,ivory)
   for(const t of [.36,.74])tower(.07+r*t,.248,.084,roof)
   tower(r+.06,.316,.065,deep);tower(r+.125,.186,.167,0xffdb78)
   for(const j of [-1,1])for(const k of [-1,1])slab(a+j*.067,b+k*.067,r+.12,.019,.17,.019,deep)
   tower(r+.292,.29,.16,deep,10);tower(r+.44,.03,.134,wood)
   slab(a,b+.075,r+.533,.017,.084,.16,roof)
  }
 }
}
