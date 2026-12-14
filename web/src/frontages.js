// One local frame per exposed facade, shared by housing and retail.
export function frontage(detail,pane,paris,flemish,level,height,wall,rich,corner){
 const iron=0x29373d,stone=paris?0xe6d4b7:0xe5c996
 if(corner){
  const x=corner*.44
  detail(x,.015,.092,.464,.067,stone,.526)
  detail(x,.426,.122,.053,.091,stone,.532)
 }
 if(paris||flemish){
  detail(0,.454,1.005,.046,.094,stone,.514)
  if(paris&&(level===2||level===5||height===3&&level===1)){
   detail(0,-.016,1.006,.046,.206,stone,.586)
   detail(0,.154,1.006,.018,.02,iron,.681)
   detail(0,.054,1.006,.012,.02,iron,.681)
   for(let k=-5;k<=5;k++)detail(k*.093,.024,.012,.135,.014,iron,.682)
   for(const s of [-.32,.32])detail(s,-.068,.059,.096,.118,stone,.56)
  }
  if(flemish)detail(0,.375,1,.026,.028,stone,.519)
 }
 if(!level||!paris&&!flemish)return false
 const bays=paris?[-.31,0,.31]:[-.228,.228]
 for(const a of bays){
  pane(a,.055,.209,.34,stone)
  detail(a,.041,.232,.029,.083,stone,.545)
  detail(a,.394,.244,.028,.072,stone,.532)
  if(paris)detail(a,.414,.057,.033,.075,0xc4b49b,.54)
 }
 if(rich){
  const a=bays[0]
  detail(a,.047,.225,.057,.072,0x764232,.604)
  detail(a,.095,.212,.039,.087,0x45663e,.61)
  for(const s of [-1,0,1])detail(a+s*.064,.124,.044,.037,.034,s?0xcf5648:0xffdda3,.63)
 }
 return true
}

export function mansard(x,z,top,wall,visible,face,put){
 const corners=[[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]]
 const inner=corners.map(([u,v],k)=>[x+u*(visible[u>0?0:2]?.69:1),.353,z+v*(visible[v>0?1:3]?.69:1)])
 for(let k=0;k<4;k++){
  const u=[1,0,-1,0][k],v=[0,1,0,-1][k],r=Math.atan2(u,v)
  const f=(a,b,h)=>[x+a*v+b*u,h,z-a*u+b*v]
  const p=inner[k],q=inner[(k+1)%4]
  face([p,q,[x,.415,z]],top,1,0x65717d)
  if(!visible[k])continue
  const A=f(.5,.5,.009),B=f(-.5,.5,.009)
  face([A,B,p,B,q,p],top,1,0x414d5c)
  const part=(a,b,h,w,t,d,c,shape=0)=>{
   const [px,,pz]=f(a,b,h)
   put(shape,px,top+h,pz,w,t,d,c,r)
  }
  part(0,.52,-.018,1.034,.052,.099,wall)
  for(const a of [-.234,.234]){
   part(a,.423,.041,.164,.201,.128,wall)
   part(a,.49,.061,.111,.154,.019,0x2d4554)
   part(a,.503,.06,.011,.161,.013,wall)
   part(a,.431,.238,.206,.074,.19,0x74818a,4)
  }
 }
}

export function steppedGable(x,z,top,side,wall,put,face){
 const u=[1,0,-1,0][side],v=[0,1,0,-1][side],angle=Math.atan2(u,v)
 const part=(a,b,y,w,h,d,c)=>put(0,x+a*v+b*u,top+y,z-a*u+b*v,w,h,d,c,angle)
 if(face){
  const p=(a,b)=>[x+a*v+b*u,a?.008:.524,z-a*u+b*v]
  const ridge=p(0,.47),back=p(0,-.5)
  for(const a of [-.5,.5]){
   const e=p(a,.47),f=p(a,-.5)
   face([ridge,e,f,ridge,f,back],top,1,0x633f39)
  }
  face([p(-.5,-.5),back,p(.5,-.5)],top,1,wall)
 }
 for(let n=0;n<5;n++){
  const w=.994-.193*n
  part(0,.496,n*.128,w,.132,.078,wall)
  part(0,.501,n*.128+.114,w+.018,.026,.094,0xead4af)
 }
 for(const a of [-.147,.147]){
  part(a,.546,.065,.136,.202,.018,0xecd8b8)
  part(a,.561,.079,.102,.16,.019,0x293a44)
  part(a,.575,.081,.012,.162,.014,0xe0cead)
 }
 part(0,.549,.348,.072,.116,.014,0x393635)
 part(0,.5,.647,.106,.079,.092,0xd0ba96)
}
