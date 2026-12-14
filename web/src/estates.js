// All pieces use the same instanced shapes and local basis as the house.
export function archway(put,x,z,base,axis,wall,stone,light,trim,open,levels=1){
 const extra=(levels-1)*.5
 const turn=axis?0:Math.PI/2
 function part(a,b,y,w,h,d,c,roll=0){
  put(0,x+(axis?a:b),base+y,z+(axis?b:-a),w,h,d,c,turn,roll)
 }
 for(const s of [-1,1]){
  part(.406*s,0,0,.188,.5+extra,1,wall)
  for(const end of open){
   part(.356*s,.515*end,0,.081,extra+.235,.056,light)
   part(.356*s,.523*end,extra+.205,.127,.058,.082,stone)
  }
  part(.41*s,0,extra+.226,.233,.052,1.03,light)
 }
 base+=extra
 // The inner edge of the stone ring follows the elliptical vault.
 for(let k=0;k<11;k++){
  const t=(k+.5)*Math.PI/11,a=.344*Math.cos(t),y=.258+.189*Math.sin(t)
  const roll=Math.atan2(-.189*Math.cos(t),.344*Math.sin(t))
  const w=.307*Math.hypot(.344*Math.sin(t),.189*Math.cos(t))
  part(a,0,y-.048,w,.096,1,k%2?stone:wall,roll)
  const high=.5-y
  part(a,0,y,w*1.05,high,1,wall)
  for(const s of open)part(a,s*.514,y-.057,w*1.01,k===5?.132:.109,.041,k===5?trim:k%2?stone:light,roll)
 }
}

export function turret(put,x,z,y,tiles,wall,trim,castle,seed){
 const part=(shape,b,w,h,c)=>put(shape,x,y+b,z,w,h,w,c)
 const gold=0xe5ae4c
 part(0,0,1.064,.074,trim)
 part(6,.068,.946,.315,wall)
 for(let j=0;j<8;j++){
  const a=j*Math.PI/4
  put(0,x+.471*Math.sin(a),y+.124,z+.471*Math.cos(a),.094,.182,.021,0x263336,a)
 }
 part(6,.368,1.02,.056,trim)
 if(castle){
  part(6,.412,.97,.042,tiles)
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6
   put(0,x+.444*Math.sin(a),y+.424,z+.444*Math.cos(a),.135,.13,.118,wall,a)
  }
  part(6,.454,.028,.66,trim)
  put(0,x+.16,y+.897,z,.32,.193,.026,0x9c2938)
  part(5,1.096,.064,.064,gold)
 }else{
  const h=.63+seed*.25
  part(10,.407,1.167,h,tiles)
  part(6,.407+h*.89,.032,.185,trim)
  part(5,.407+h*.89+.155,.081,.096,gold)
 }
}

export function bartizan(put,x,z,y,h,tiles,wall,trim){
 const part=(shape,b,w,t,c)=>put(shape,x,y+b,z,w,t,w,c)
 part(6,0,.326,h+.2,wall)
 for(const level of [.018,h-.061,h+.156])part(6,level,.364,.059,trim)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  put(0,x+.162*Math.sin(a),y+h+.015,z+.162*Math.cos(a),.047,.118,.02,0x2f3334,a)
 }
 part(10,h+.214,.449,.398,tiles)
 part(5,h+.585,.058,.086,0xe9b758)
}
