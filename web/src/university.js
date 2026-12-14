import {X,Y,dirs} from './land.js'
import {roofCell} from './roof.js'
import {archway} from './estates.js'

// A college has a single great hall, flanked by galleries. The widest
// exposed frontage determines where the portico and clock belong.
export function university(group,cells,base,height,grid,put,set,face,style){
 const neighbor=(i,k)=>grid?grid.lots[i].neighbors[k]:i+dirs[k]
 const has=i=>cells[i]?.id==='college'
 const front=group.filter(i=>!has(neighbor(i,1)))
 const visible=new Set(front),wings=[]
 for(const i of front)if(visible.delete(i)){
  const row=[i]
  for(let k=0;k<row.length;k++)for(const d of [0,2]){
   const j=neighbor(row[k],d)
   if(visible.delete(j))row.push(j)
  }
  row.sort((a,b)=>grid?grid.lots[a].x-grid.lots[b].x:X(a)-X(b))
  wings.push(row)
 }
 const centre=r=>r[Math.floor(r.length/2)]
 const score=r=>r.length*1000+(grid?grid.lots[centre(r)].z:Y(centre(r)))
 const main=wings.sort((a,b)=>score(b)-score(a))[0]??group
 const hall=centre(main),large=group.length>=5
 const limestone=0xf4dfb0,stone=0xb19b79,brick=style.kind==='brick'?style.wall:0xb87551
 const dark=0x263b49,copper=0x367369,brass=0xeaba57,banner=0x862d3e
 const roof=style.kind==='brick'?style.roof:0x3a4959
 for(const i of group){
  set(i)
  const x=X(i),z=Y(i),h=cells[i].h,principal=i===hall
  const pavilion=large&&main.length>2&&(i===main[0]||i===main.at(-1))
  const extra=principal?.32:pavilion?.16:0
  const top=base+h*.5+.18+extra
  const block=(a,b,c,w,t,d,color,angle=0,roll=0)=>put(0,x+a,b,z+c,w,t,d,color,angle,roll)
  const round=(b,w,t,c)=>put(6,x,b,z,w,t,w,c)
  const porch=cells[i].porch,cut=porch==null?0:.5
  if(cut){
   const mouths=[-1,1].filter(sign=>cells[neighbor(i,porch+(sign<0?2:0))]?.porch==null)
   archway(put,x,z,base,porch,brick,stone,limestone,brass,mouths)
   for(const s of [-.407,.407])block(porch?s:0,height[i]-.2,porch?0:s,porch?.186:1,base-height[i]+.2,porch?1:.186,stone)
  }else block(0,height[i]-.2,0,1,base-height[i]+.213,1,stone)
  block(0,base+cut,0,1,top-base-cut,1,principal?limestone:brick)
  for(let side=0;side<4;side++){
   const next=neighbor(i,side),other=has(next)?cells[next].h:0
   const u=[1,0,-1,0][side],v=[0,1,0,-1][side],angle=Math.atan2(u,v)
   const at=(shape,a,b,w,t,d,color,out=.53,roll=0)=>put(shape,x+u*out+v*a,b,z+v*out-u*a,w,t,d,color,angle,roll)
   if(!other&&!cut){
    at(0,0,base,1,.089,.086,stone,.512)
    for(const a of [-.454,.454])at(0,a,base,.084,top-base,.078,limestone,.515)
   }
   for(let j=Math.max(other,cut?1:0);j<h;j++){
    const y=base+j*.5+(j?.18:0),height=j?.5:.68
    if(principal&&side===1&&!j){
     // Deep entrance, stepped podium and a classical temple front.
     at(9,0,y+.046,.814,.566,.03,dark,.516)
     at(9,0,y+.072,.348,.453,.03,0x6d392a,.528)
     for(const a of [-.083,.083])at(9,a,y+.19,.135,.27,.03,0x915533,.533)
     at(9,0,y+.068,.017,.447,.03,brass,.539)
     for(let step=0;step<4;step++)at(0,0,y-.065+step*.036,1.015-step*.048,.038,.351-step*.062,limestone,.656-step*.031)
     for(const a of [-.37,-.219,.219,.37]){
      at(6,a,y+.08,.077,.519,.077,limestone,.69)
      for(const b of [.075,.554])at(0,a,y+b,.112,.052,.12,stone,.69)
     }
     at(0,0,y+.604,.959,.082,.281,limestone,.625)
     at(0,0,y+.641,.919,.019,.031,brass,.769)
     continue
    }
    const arcade=!j&&!principal
    for(const a of arcade?[-.205,.205]:[-.272,0,.272]){
     if(arcade){
      at(9,a,y+.073,.316,.296,.027,dark,.516)
      at(7,a,y+.199,.368,.355,.055,limestone,.538)
      at(2,a,y+.23,.301,.293,.044,dark,.524)
      for(const k of [-1,1])at(0,a+k*.165,y+.063,.042,.322,.074,limestone,.527)
      at(15,a,y+.134,.187,.226,.025,stone,.565)
     }else{
      at(15,a,y+.075,.179,.314,.025,limestone)
      at(0,a,y+.397,.207,.024,.069,limestone)
     }
    }
    at(0,0,y+height-.056,1,.056,.079,limestone,.513)
   }
   if(other<=h&&(other<h||extra)){
    at(0,0,top-.081,1.05,.081,.119,limestone,.512)
    at(0,0,top-.114,1.024,.029,.082,stone,.514)
   }
   if(side===1&&(principal||pavilion)&&!other){
    for(const a of [-.44,.44]){
     at(0,a,top-.499,.108,.377,.026,banner,.566)
     at(0,a,top-.473,.113,.024,.019,brass,.583)
     at(0,a,top-.309,.055,.055,.018,brass,.584,Math.PI/4)
    }
   }
  }
  if(principal){
   // Gilt clock, pediment, copper dome, drum and lantern.
   block(0,top-.054,.584,1.08,.062,.359,limestone)
   put(4,x,top,z+.593,1.07,.327,.319,limestone)
   for(const s of [-1,1])block(s*.267,top+.151,.756,.641,.04,.055,stone,0,-s*.548)
   put(7,x,top+.05,z+.772,.217,.217,.096,brass)
   put(2,x,top+.066,z+.761,.187,.187,.046,dark)
   block(.018,top+.12,.795,.015,.074,.012,limestone,0,-.46)
   block(-.03,top+.146,.794,.068,.013,.012,limestone,0,.2)
   const w=large?1.065:.863
   round(top,.994,.081,stone)
   round(top+.078,w*.86,.283,limestone)
   for(let j=0;j<12;j++){
    const a=j*Math.PI/6
    block(Math.sin(a)*w*.425,top+.131,Math.cos(a)*w*.425,.091,.171,.033,dark,a)
   }
   round(top+.337,w,.064,brass)
   put(2,x,top+.288,z,w*.994,.596,w*.994,copper)
   round(top+.855,.26,.06,brass)
   round(top+.907,.166,.18,limestone)
   put(10,x,top+1.081,z,.277,.176,.277,copper)
   put(5,x,top+1.231,z,.084,.094,.084,brass)
  }else{
   const join=j=>has(j)&&j!==hall&&cells[j].h===h&&!pavilion&&!(large&&main.length>2&&(j===main[0]||j===main.at(-1)))
   for(const t of roofCell(i,join,false,grid).triangles)face(t,top,.274,roof)
   if(pavilion){
    block(0,top+.201,0,.033,.44,.033,brass)
    block(.142,top+.469,0,.272,.157,.021,banner)
    block(.117,top+.519,.015,.052,.014,brass,0,Math.PI/4)
   }
  }
 }
}
