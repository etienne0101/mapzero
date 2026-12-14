import {university} from './university.js'
import {archway,turret,bartizan} from './estates.js'
import {shops,isResidence,shopFacade,prestigeFacade,manner} from './commerce.js'
import * as T from 'three'
import {dirs,N,X,Y} from './land.js'
import {buildings,roofCell,deck,terraces,stairwells} from './roof.js'
import {styles,options} from './styles.js'

// each(group,generate,positions,colors), when given, decides for every
// connected building whether to generate it or to reuse a cached copy.
export function architecture(camp,height,put,box,grid,setLot=()=>{},each=null){
 const {cells}=camp
 const style=styles[camp.style]||styles[options(camp.code,camp.center[1])[0]]
 let active
 const positions=[],colors=[]
 function face(points,y,rise,color){
  const c=new T.Color(color)
  for(const [x,h,z] of points){const [u,v]=grid?grid.at(active,x-X(active),z-Y(active)):[x,z];positions.push(u,y+rise*h,v);colors.push(c.r,c.g,c.b)}
 }
 function generate(group){
  const lead=group[0],id=cells[lead].id
  const base=Math.max(...group.map(i=>height[i]))+.065
  if(id==='college')return university(group,cells,base,height,grid,put,i=>{active=i;setLot(i)},face,style)
  const shop=shops[id],hall=id==='market',size=group.length
  const lift=hall?Math.min(.53,.09+.114*Math.sqrt(size)):0
  const academic=['library','school'].includes(id),works=['paper','saw','kiln','iron'].includes(id)
  const manor=id==='manor',castle=id==='castle',noble=castle||manor
  const seed=((Math.imul(lead,2654435761)>>>0)%101)/101
  const tone=(color,k)=>new T.Color(color).multiplyScalar(k).getHex()
  const prestige=shops[id]?.prestige,gothic=prestige&&manner(style.id)==='gothic'
  const kind=noble||prestige&&!gothic?'ashlar':works?'log':style.kind
  const trim=castle?0xb39872:works?0x58331f:style.trim
  const wall=castle?0xc8b99e:manor||prestige&&!gothic?0xeed9b3:works?0xb68053:tone(style.wall,.925+.145*seed)
  const tiles=noble?0x35465b:hall?0x366466:({school:0x88503d,library:0x416463,iron:0x4f4140})[id]||tone(style.roof,.875+.21*seed)
  const rise=manor?.54:hall?.26+lift*.34:style.rise*(academic?1.04:1),stone=0x998a7b,ivory=0xefdbb8
  const decks=hall||castle?new Set():grid?terraces(cells,grid,group):new Set(group.filter(i=>deck(cells,i)))
  const stairs=stairwells(cells,grid,decks)
  const same=(j,h)=>cells[j]?.id===id&&cells[j].h>=h
  const adj=(i,d)=>grid?grid.lots[i].neighbors[dirs.indexOf(d)]:i+d
  const front=group.filter(i=>!same(adj(i,N),1)).sort((a,b)=>grid?grid.lots[b].z-grid.lots[a].z:Y(b)-Y(a)||X(a)-X(b))
  const entrance=front[Math.floor(front.length/2)]??lead
  // Share a barrel vault across each connected row of market stalls.
  // A change in row width closes the exposed end with a glazed gable.
  const bays=new Map()
  if(hall&&grid)for(const i of group){
   const l=grid.lots[i]
   if(cells[i].h>1||bays.has(i))continue
   const emptyRoof=x=>{
    const j=grid.lotAt(x,l.row)?.i
    return cells[j]?.id===id&&cells[j].h===1
   }
   let a=l.col,b=a
   while(emptyRoof(a-1))a--
   while(emptyRoof(b+1))b++
   for(let j=a;j<=b;j++)bays.set(grid.lotAt(j,l.row).i,{a,b})
  }
  for(const i of group){
   active=i;setLot(i)
   const near=d=>adj(i,d)
   const {h}=cells[i],x=X(i),z=Y(i),top=base+h*.5+lift
   const joined=j=>cells[j]?.id===id&&cells[j].h===h&&!decks.has(j)
   const span=d=>{
    let n=0,k=i,j=near(d)
    while(n<3&&same(j,1)){
     n++
     const next=grid?grid.lots[j].neighbors[(grid.lots[j].neighbors.indexOf(k)+2)%4]:j+d
     k=j;j=next
    }
    return n
   }
   const mass=group.length>=4
   const porch=cells[i].porch
   const tower=isResidence(id)&&h>=3&&dirs.every(d=>!same(near(d),h))
   if(porch==null)box(x,height[i]-.23,z,1,base-height[i]+.23,1,stone)
   else{
    const mouths=[-1,1].filter(sign=>cells[near(dirs[porch+(sign<0?2:0)])]?.porch==null)
    archway(put,x,z,base,porch,wall,stone,ivory,trim,mouths)
    for(const s of [-.407,.407])box(x+(porch?s:0),height[i]-.23,z+(porch?0:s),porch?.186:1,base-height[i]+.23,porch?1:.186,stone)
   }
   const cut=porch==null?0:.5
   const side=stairs.get(i),access=side!=null
   if(!access)box(x,base+cut,z,1,h*.5+lift-cut,1,wall)
   else{
    // Leave the last storey and the slab open along the stair flight.
    const u=[1,0,-1,0][side],v=[0,1,0,-1][side],angle=Math.atan2(u,v)
    const slab=(a,b,y,w,t,d,color)=>put(0,x+a*v+b*u,y,z-a*u+b*v,w,t,d,color,angle)
    if(h>1+cut*2)box(x,base+cut,z,1,(h-1)*.5-cut,1,wall)
    for(const sign of [-1,1]){
     slab(sign*.357,0,top-.5,.286,.5,1,wall)
     slab(sign*.357,0,top,.286,.052,1,0xe2be8e)
     slab(sign*.214,.075,top+.05,.034,.115,.85,trim)
    }
    slab(0,-.425,top-.5,.428,.552,.15,0xe2be8e)
    for(let j=0;j<10;j++){
     const t=(j+1)*.0552
     slab(0,.4575-j*.085,top-.5,.428,t,.085,stone)
     slab(0,.4575-j*.085,top-.51+t,.428,.015,.09,ivory)
    }
   }
   for(const d of dirs){
    const dx=Math.abs(d)===1?d:0,dz=(d-dx)/N,along=dz-dx*N
    const len=1+span(along)+span(-along)
    for(let j=0;j<h;j++){
     if(!j&&porch!=null||same(near(d),j+1)||access&&j===h-1&&d===dirs[side])continue
     const y=base+j*.5+(j?lift:0)
     function detail(a,b,w,t,depth,color,out=.5,roll=0){
      // Thin facade inlays are single, outward-facing panels. Retain
      // volume on cornices, ledges, awnings and exposed frames.
      const flat=depth<=.032&&out>=.5&&!roll
      if(flat)out+=depth*.5
      put(flat?9:0,x+dx*out+a*dz,y+b,z+dz*out-a*dx,w,t,depth,color,Math.atan2(dx,dz),roll)
     }
     function pane(a,b,w,t,color){
      put(15,x+dx*.524+a*dz,y+b,z+dz*.524-a*dx,w,t,.025,color,Math.atan2(dx,dz))
     }
     if(prestige&&j<h-(cells[i].homes??0)&&!(!j&&porch!=null)){
      prestigeFacade(id,j,detail,pane,d===N,style.id,j===h-1)
      continue
     }
     if(shop&&j&&j<h-(cells[i].homes??0)){
      shopFacade(id,j,detail,pane,d===N)
      continue
     }
     if(shop&&!j){
      const accent=shop.color,head=.5+lift,wood=0x503121
      const band=(a,b,w,t,c,out=.535)=>detail(a,b,w,t,.03,c,out)
      const street=cells[near(d)]?.id
      const awning=!street||['avenue','path','roman','boulevard','pedestrian','monument','garden'].includes(street)
      band(0,.014,.996,head-.029,accent,.507)
      band(0,.04,.86,head-.153,hall?0x173838:0x284457)
      for(const k of [-1,1]){
       band(k*.459,0,.079,head,hall?ivory:stone,.548)
       band(k*.27,.115,.314,.173,0x64818a,.553)
       for(let n=-1;n<=1;n++)band(k*.27+n*.093,.115,.014,.178,wood,.57)
       band(k*.27,.096,.34,.023,ivory,.569)
       if(hall){
        band(k*.454,head-.134,.132,.069,ivory,.574)
        band(k*.454,.01,.135,.09,stone,.572)
       }
      }
      band(0,.01,.178,.323,wood,.556)
      band(0,.154,.132,.145,0x50818a,.572)
      if(hall){
       band(0,.407,.809,lift-.028,0x427382,.558)
       for(let k=-4;k<=4;k++)band(k*.094,.4,.017,lift,accent,.58)
       for(const sign of [-1,1])detail(sign*.16,.405+lift*.45,.383,.025,.021,ivory,.591,-sign*.51)
       band(0,head-.099,1.03,.042,ivory,.569)
      }
      if(awning){
       for(let k=-3;k<=3;k++)detail(k*.118,.333,.118,.053,.212,k%2?accent:ivory,.651)
       if(!shop.terrace)for(const k of [-1,1]){
        detail(k*.274,.017,.292,.073,.092,wood,.61)
        for(let j=-1;j<=1;j++)detail(k*.274+j*.087,.09,.076,.048,.083,id==='bakery'?0xe0a958:[0xc44624,0x95ad42,0xedaf32][j+1],.61)
       }
      }
      band(0,head-.05,1,.05,ivory,.52)
      continue
     }
     const beam=(a,b,w,t,color)=>detail(a,b,w,t,.046,color)
     const edge=kind==='frame'||kind==='log'?trim:ivory
     beam(0,.455,1,.045,edge)
     beam(0,0,1,.034,j?edge:stone)
     // One plane per storey instead of a separate instance per joint.
     // Plane depth is unused, so it carries the pattern selector.
     const finish=kind==='log'?1:kind==='board'?2:kind==='brick'?3:['stone','quebec','ashlar'].includes(kind)?4:0
     if(finish)put(15,x+dx*.511,y+.032,z+dz*.511,1,.426,finish,wall,Math.atan2(dx,dz))
     for(const sign of [-1,1]){
      if(kind==='frame'){
       beam(sign*.459,.02,.046,.44,trim)
       detail(sign*.40,.18,.29,.03,.052,trim,.501,sign*1.13)
      }else if(!same(near(sign*along),j+1)){
       for(let k=0;k<5;k++)beam(sign*.464,k*.09,k%2?.072:.106,.079,edge)
      }
     }
     const door=i===entrance&&d===N&&!j
     const bays=door?[0]:castle?[-.22,.22]:academic||manor||len>=4&&seed>.63?[-.31,0,.31]:[-.224,.224]
     const w=castle?.092:bays.length===3?.142:works?.232:.175+.027*seed
     for(const a of bays){
      if(door){
       const width=works?.61:mass?.32:.235
       detail(a,0,width+.07,.404,.066,edge)
       detail(a,0,width,.364,.028,0x643b26,.538)
       for(const s of [-1,1])detail(a+s*width*.23,.048,width*.36,.23,.02,0x825034,.557)
       detail(a,.293,width*.81,.053,.014,0x243940,.56)
       detail(0,-.046,width+.14,.06,.21,stone,.59)
       detail(0,.395,width+.18,.04,.22,tiles,.58)
       continue
      }
      const sill=noble?.083:.107,wh=noble?.291:.26
      // One shaded pane carries the reveal, glazing bars and reflections.
      pane(a,sill-.023,w+.053,wh+.05,castle?stone:edge)
      detail(a,sill-.035,w+.082,.028,.106,edge,.541)
      if(manor||academic)detail(a,sill+wh+.02,w+.09,.031,.092,ivory,.537)
      if(!noble&&!works&&bays.length===2&&kind!=='frame'&&seed>.19)
       for(const s of [-1,1])detail(a+s*(w/2+.063),sill-.01,.06,wh+.02,.026,trim,.517)
     }
     if(manor&&door){
      for(const s of [-1,1])detail(s*.266,.012,.056,.388,.081,ivory,.638)
      detail(0,.409,.684,.04,.289,ivory,.604)
      put(4,x,y+.447,z+.602,.691,.121,.278,tiles)
     }
     if(!noble&&!tower&&(mass&&i===entrance||kind==='balcony'||kind==='quebec'||kind==='log')&&dz===1&&(j===1||!j&&['quebec','balcony'].includes(kind))){
      detail(0,-.027,1,.052,.24,trim,.617)
      for(const s of [-1,1])detail(s*.455,0,.035,.47,.035,trim,.71)
      if(!door){
       for(let k=-4;k<=4;k++)detail(k*.1,0,.016,.152,.018,trim,.705)
       detail(0,.143,1,.026,.035,trim,.705)
      }
      detail(0,.435,1,.035,.31,tiles,.62)
     }

     if(j===h-1&&!decks.has(i)&&!joined(near(d))){
      detail(0,.49,1.042,.047,.115,tiles)
      if(kind==='quebec')detail(0,.47,1.04,.035,.17,tiles)
     }
    }
   }
   if(noble&&!tower)for(const u of [-1,1])for(const v of [-1,1]){
    if(!same(near(u),1)&&!same(near(v*N),1)&&(castle||mass))
     bartizan(put,x+u*.401,z+v*.401,base,top-base,tiles,wall,castle?trim:ivory)
   }
   if(tower){turret(put,x,z,top,tiles,wall,castle?trim:ivory,castle,seed);continue}
   if(castle){
    box(x,top,z,1,.04,1,tiles)
    for(let j=0;j<4;j++)if(!same(near(dirs[j]),h)){
     const u=[1,0,-1,0][j],v=[0,1,0,-1][j]
     box(x+u*.45,top,z+v*.45,u?.1:1,.139,u?1:.1,wall)
     for(const a of [-.375,-.125,.125,.375])
      box(x+u*.45+v*a,top+.137,z+v*.45-u*a,.123,.119,.123,wall)
    }
    continue
   }
   if(decks.has(i)){
    if(!access)box(x,top,z,1,.052,1,0xe2be8e)
    for(const d of dirs)if(!same(near(d),h)&&d!==dirs[side]){
     const u=Math.abs(d)===1?d:0,v=(d-u)/N
     box(x+u*.46,top+.04,z+v*.46,u?.08:1,.117,u?1:.08,stone)
    }
    // Patio between taller buildings of any kind: terracotta tiles, pots
    // and triangular shade sails hooked to the surrounding walls.
    const walls=grid?grid.lots[i].neighbors.map(j=>cells[j]):[]
    if(grid&&walls.length===4&&walls.every(c=>c&&c.h>h&&c.id!==id)){
     box(x,top+.052,z,.9,.012,.9,0xc98a62)
     for(const [a,b] of [[-.3,-.3],[.3,.3],[-.3,.3]])put(8,x+a,top+.064,z+b,.12,.1,.12,0xa4583a)
     for(const [a,b] of [[-.3,-.3],[.3,.3],[-.3,.3]])put(2,x+a,top+.15,z+b,.17,.16,.17,0x5f8c45)
     put(6,x+.12,top+.064,z-.1,.16,.09,.16,0x6e4a32)
     const lift=Math.min(...walls.map(c=>c.h))-h
     const hook=(u,v,k)=>[x+u*.47,top+Math.min(.42,lift*.5-.04)+k,z+v*.47]
     const tone=[0xf4ead2,0xe9c07a,0xd9704b,0xf7f1e3][seed*4|0]
     const flip=seed<.5
     const sails=[-1,1].map(e=>[[-.95,e],[.95,e],[e*.12,e*.18]].map(([u,v])=>flip?[v,u]:[u,v]))
     sails.forEach((t,k)=>{
      const p=t.map(([u,v],n)=>hook(u,v,n===2?-.06:k*.05))
      face([p[0],p[1],p[2]],0,1,k?tone:0xf7f1e3)
      for(const [u,v] of t)box(x+u*.47,p[0][1]-.04,z+v*.47,.02,.06,.02,0x3b2f27)
     })
    }else if(!access&&dirs.every(d=>same(near(d),h+1))){
     box(x,top+.05,z,.42,.16,.42,0xb87554)
     put(2,x,top+.18,z,.48,.67,.48,0x567439)
    }
    continue
   }
   if(manor&&i===entrance){
    for(const s of [-1,1]){
     box(x+s*.448,base,z+.539,.076,h*.5,.101,ivory)
     box(x+s*.448,top-.083,z+.551,.12,.083,.117,ivory)
    }
    box(x,top,z+.53,1.075,.081,.193,ivory)
    put(4,x,top+.074,z+.427,1.07,.359,.39,wall)
    for(const s of [-1,1])put(0,x+s*.262,top+.242,z+.637,.675,.048,.068,ivory,0,-s*.591)
    put(7,x,top+.122,z+.633,.184,.184,.203,trim)
    put(5,x,top+.148,z+.621,.125,.125,.072,0xb9883e)
   }
   if(bays.has(i)){
    const {col,row,rotation:r}=grid.lots[i],{a,b}=bays.get(i)
    const w=b-a+1,peak=Math.min(.95,.164*w+.135),iron=0x204b48
    const arc=t=>.059+peak*Math.sin(Math.PI*(col-a+t)/w)
    const point=(t,u,y=arc(t))=>{
     const v=t-.5
     return [x+[v,u,-v,-u][r],y,z+[u,-v,-u,v][r]]
    }
    const quad=(a,b,c,d,color)=>face([a,b,c,c,d,a],top,1,color)
    const slices=w<3?10:6
    for(let j=0;j<slices;j++){
     const t=j/slices,v=(j+1)/slices
     for(const sign of [-1,1]){
      const end=.5*sign
      const next=bays.get(grid.lotAt(col,row+sign)?.i)
      const edge=!next||next.a!==a||next.b!==b
      const thick=edge?.072:.023
      const inner=end-sign*thick
      quad(point(t,0),point(v,0),point(v,inner),point(t,inner),j%2?0x58898a:0x669698)
      quad(point(t,inner),point(v,inner),point(v,end),point(t,end),iron)
      if(!edge)continue
      const low=arc(t)-.055,high=arc(v)-.055
      quad(point(t,end,0),point(v,end,0),point(v,end,high),point(t,end,low),0x295356)
      quad(point(t,end,low),point(v,end,high),point(v,end),point(t,end),ivory)
      const [px,,pz]=point(t,end+sign*.01)
      put(0,px,top,pz,.023,low+.012,.028,iron,r*Math.PI/2)
     }
    }
    for(const sign of [-1,1]){
     const [px,,pz]=point(.5,.49*sign)
     put(0,px,top-.02,pz,1,.066,.092,iron,r*Math.PI/2)
    }
    if(size>=4&&col===Math.floor((a+b)/2)){
     const [px,,pz]=point(w%2?.5:1,0),h=top+arc(w%2?.5:1)
     const depth=grid.lotAt(col,row+1)
     if(!bays.has(depth?.i)){
      const high=size>=9?.4:.25
      box(px,h-.114,pz,.405,high+.114,.415,ivory)
      for(const sign of [-1,1])for(const n of [-.087,.087]){
       box(px+n,h,pz+sign*.21,.118,high*.78,.023,iron)
       box(px+sign*.21,h,pz+n,.026,high*.78,.119,iron)
      }
      put(1,px,h+high,pz,.527,.338,.535,tiles)
      put(2,px,h+high+.319,pz,.082,.105,.082,0xf5c052)
     }
    }
    continue
   }
   const {triangles,ends}=roofCell(i,joined,style.gable||works,grid)
   for(const t of triangles)face(t,top+.018,rise,tiles)
   for(const t of ends){
    face(t,top+.018,rise,wall)
    const u=2*(t[1][0]-x),v=2*(t[1][2]-z)
    const cornice=(a,b,w,h,c,out=.517,roll=0)=>put(0,x+out*u+a*v,top+b,z+out*v-a*u,w,h,.047,c,Math.atan2(u,v),roll)
    for(const sign of [-1,1]){
     cornice(sign*.25,rise*.5,Math.hypot(.5,rise)+.065,.044,tiles,.518,-sign*Math.atan2(rise,.5))
     if(kind==='frame')cornice(sign*.22,.01,.03,rise*.51,trim)
    }
    if(rise>.29){
     cornice(0,.048,.207,rise*.43,trim)
     cornice(0,.065,.159,rise*.35,0x25383e,.534)
     cornice(0,.062,.014,rise*.36,ivory,.545)
     cornice(0,.062+rise*.18,.163,.013,ivory,.545)
    }
   }
   if(academic&&i===entrance){
    box(x,top+.15,z,.35,.645,.35,wall)
    for(const a of [-1,1])box(x,top+.56,z+a*.178,.134,.173,.026,0x302e26)
    put(1,x,top+.795,z,.47,.456,.47,tiles)
   }else if(i===lead||id==='kiln'||id==='iron'){
    const chimney=top+rise+(works?.51:.24)
    box(x-.24,top,z-.13,.122,chimney-top,.124,0x884e39)
    box(x-.24,chimney,z-.13,.155,.05,.157,stone)
   }
   if(!(manor&&i===entrance)&&!joined(near(N))&&!ends.some(t=>t[1][2]>z)&&rise>.32&&(mass||kind==='quebec')&&!academic&&!hall){
    box(x,top+.04,z+.325,.235,.226,.26,wall)
    box(x,top+.075,z+.46,.134,.149,.022,0x243743)
    box(x,top+.075,z+.475,.014,.149,.022,ivory)
    put(4,x,top+.266,z+.314,.304,.132,.36,tiles)
   }
  }
 }
 for(const group of buildings(cells,grid)){
  if(each)each(group,()=>generate(group),positions,colors)
  else generate(group)
 }
 if(!positions.length)return null
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 return geo
}
