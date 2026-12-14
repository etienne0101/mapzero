import {X,Y} from './land.js'
const random=n=>Math.abs(Math.sin(n*77.13)*4312.2)%1
const stone=0xe5cea3,slate=0x86735e,leaf=0x587940
export function patio(plan,put,setLot,height,shaded){
 const {centre,paths,lots}=plan
 const garden=Math.floor(random(centre+61)*3)
 const gravel=[0xd8bf98,0xe4cda9,0xd2b694][centre%3]
 for(const i of lots){
  setLot(i)
  const x=X(i),z=Y(i),y=height[i]+.037,mask=paths.get(i)||0
  const box=(a,b,h,w,d,t,c,turn=0)=>put(0,x+a,y+h,z+b,w,t,d,c,turn)
  const round=(a,b,h,w,t,c)=>put(6,x+a,y+h,z+b,w,t,w,c)
  const bush=(a,b,h,w,t,c)=>put(5,x+a,y+h,z+b,w,t,w,c)
  box(0,0,-.16,1,1,.16,mask?gravel:0x8a9a56)
  if(plan.corner){
   const variant=Math.floor(random(centre+98)*3)
   if(i===centre&&variant!==0){
    round(0,0,.12,.245,.023,stone)
    round(0,0,0,.039,.12,slate)
    for(const sign of [-1,1]){
     const u=variant===1?sign*.204:0,v=variant===2?sign*.204:0
     box(u,v,.065,.095,.095,.024,0xad6d42)
     round(u,v,0,.03,.065,slate)
    }
   }
   if(i===centre||random(i)>.6){
    const a=random(i+1)>.5?.32:-.32
    box(a,.32,0,.225,.125,.075,0xbc805e)
    for(const j of [-1,0,1]){
     bush(a+j*.068,.32,.064,.098,.094,leaf)
     bush(a+j*.068,.32,.135,.055,.05,[0xffcf69,0xee7971,0xffede3][variant])
    }
   }
   continue
  }
  if(mask&&i!==centre)for(let k=0;k<4;k++){
   if(mask&(1<<k)||plan.perimeter.get(i)&(1<<k))continue
   const a=[1,0,-1,0][k],b=[0,1,0,-1][k]
   box(.34*a,.34*b,0,a?.32:.327,b?.32:.327,.022,0x829452)
  }
  if(mask)for(const a of [-1,1])for(const b of [-1,1]){
   const u=a*.326,v=b*.326
   box(u,v,0,.327,.327,.024,0x829452)
   if(lots.length>60)continue
   if(garden===1&&i!==centre){
    bush(u,v,.024,.234,.165,leaf)
    bush(u+.04,v-.055,.132,.09,.071,0xffcf77)
    continue
   }
   box(u,v+.14*b,.024,.32,.044,.065,leaf)
   box(u+.14*a,v,.024,.044,.272,.065,leaf)
   const rose=[0xca574b,0xf2bf53,0xf5efcf,0x996599][Math.floor(random(i+a+4*b)*4)]
   for(const s of [-1,0,1])bush(u+s*.075,v-b*.048,.024,.078,.087,rose)
  }
  if(i===centre){
   const scale=lots.length===1?.74:1
   for(const [h,w,t,c] of [[0,.53,.038,slate],[.038,.47,.058,stone],[.096,.404,.009,0x419594],[.105,.081,.117,stone],[.222,.235,.035,stone],[.257,.198,.009,0x65bfc1],[.266,.035,.073,stone]])
    if(garden===2&&h<.1)box(0,0,h*scale,w*scale,w*scale,t*scale,c,Math.PI/4)
    else round(0,0,h*scale,w*scale,t*scale,c)
   bush(0,0,.339*scale,.059*scale,.044,0xd8af53)
   for(let j=0;j<8;j++){
    const t=j*Math.PI/4
    box(Math.sin(t)*.31,Math.cos(t)*.31,0,.064,.064,.01,j%2?0x557f86:0xba6f48,t)
   }
  }else if(!mask){
   if(shaded.has(i)){
    const side=[0,1,2,3].find(k=>plan.perimeter.get(i)&(1<<k))
    const turn=(1-side)*Math.PI/2,u=Math.sin(turn),v=Math.cos(turn)
    box(0,0,0,.82,.78,.018,gravel,turn)
    box(u*.26,v*.26,.092,.49,.14,.045,0x965f3d,turn)
    box(u*.32,v*.32,.122,.49,.03,.103,0x865335,turn)
    for(const s of [-1,1]){
     box(u*.26+s*.19*v,v*.26-s*.19*u,.018,.057,.127,.074,slate,turn)
     const a=s*.31*v-u*.17,b=-s*.31*u-v*.17
     round(a,b,.018,.142,.096,0xb46541);bush(a,b,.114,.16,.135,leaf)
    }
   }else if(random(i)<(lots.length>100?.16:.53)){
    round(0,0,0,.41,.09,stone);round(0,0,.09,.065,.39,0x79573c)
    bush(0,0,.34,.51,.49,leaf);bush(.09,-.04,.55,.33,.3,0x759242)
   }else if(lots.length<80||random(i)>.8){
    box(0,0,0,.66,.38,.09,slate)
    for(const a of [-.2,0,.2])bush(a,0,.08,.23,.21,leaf)
   }
  }else if(lots.length<80||i%3===0){
   const side=[0,1,2,3].find(k=>!(mask&(1<<k))&&plan.perimeter.get(i)&(1<<k))
   if(side==null)continue
   const angle=(1-side)*Math.PI/2,u=Math.sin(angle),v=Math.cos(angle)
   box(u*.395,v*.395,.075,.39,.106,.035,0x815236,angle)
   box(u*.446,v*.446,.11,.39,.021,.083,0x996445,angle)
   for(const s of [-1,1])box(u*.395+s*.141*v,v*.395-s*.141*u,0,.036,.088,.075,slate,angle)
  }
 }
}
