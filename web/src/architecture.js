import {frontage,mansard,steppedGable} from './frontages.js'
import {isStreet} from './streets.js'
import {outlineLot,centre} from './roadside.js'
import {streetDoor} from './streets.js'
import {university} from './university.js'
import {foundation,lowerFacade,groundProfile} from './foundations.js'
import {turret,bartizan} from './estates.js'
import {clearance,shops,isResidence,shopFacade,prestigeFacade,manner} from './commerce.js'
import * as T from 'three'
import {dirs,N,X,Y} from './land.js'
import {buildings,roofCell,deck,terraces,stairwells} from './roof.js'
import {styles,options} from './styles.js'

// each(group,generate,positions,colors), when given, decides for every
// connected building whether to generate it or to reuse a cached copy.
export function architecture(camp,height,put,box,grid,setLot=()=>{},each=null,sample=null,bases=new Map(),urban=null){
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
  const terrain=new Map(group.map(i=>[i,groundProfile(i,height,grid,sample)]))
  const base=Math.max(...group.map(i=>{
   const g=terrain.get(i)
   return Math.max(g.centre+.065,g.high+(cells[i].gap===0?.46:.018))
  }))
  for(const i of group)bases.set(i,base)
  const clipped=new Map()
  if(grid)for(const i of group)if(cells[i].porch==null){
   const ring=outlineLot(grid.lots[i],cells)
   if(ring.length>4)clipped.set(i,ring)
  }
  function cornerBay(i,top,rise,tiles,wall,trim){
    const footprint=clipped.get(i),ground=terrain.get(i),x=X(i),z=Y(i),h=cells[i].h
    const [cx,cz]=centre(footprint)
    let entrance=false
    for(let k=0;k<footprint.length;k++){
     const [a,b]=footprint[k],[u,v]=footprint[(k+1)%footprint.length]
     const dx=u-a,dz=v-b,len=Math.hypot(dx,dz),angle=Math.atan2(-dz,dx)
     if(len<.001)continue
     const at=(shape,along,y,w,t,d,c,out)=>put(shape,x+(a+u)/2+(dx*along+dz*(out-.5))/len,y,z+(b+v)/2+(dz*along-dx*(out-.5))/len,w,t,d,c,angle)
     const panel=(a,out,y,w,t,d,c)=>at(0,a,y,w,t,d,c,.5+out)
     panel(0,-.025,ground.low-.18,len,top-ground.low+.18,.05,wall)
     panel(0,0,top-.047,len,.047,.044,trim)
     const diagonal=Math.abs(dx*dz)>.001
     if(len>.42){
      const grade=sample?sample(...grid.at(i,(a+u)/2,(b+v)/2)):height[i]
      const lower=lowerFacade(at,base,grade,trim,wall,diagonal,len)
      for(let j=0;j<h;j++){
       const door=diagonal&&!entrance&&!j&&!lower
       if(door)entrance=true
       for(const s of len>.8?[-.25,.25]:[0]){
        const entry=door&&s<.1
        panel(s,.005,base+j*.5+(entry?0:.14),entry?.17:.132,entry?.34:.21,.02,trim)
        panel(s,.019,base+j*.5+(entry?0:.155),entry?.135:.104,entry?.317:.18,.012,entry?0x663f2c:0x35495a)
       }
      }
     }
     face([[x+a,0,z+b],[x+cx,1,z+cz],[x+u,0,z+v]],top,rise,tiles)
    }
  }
  if(id==='college')return university(group,cells,base,terrain,grid,put,i=>{active=i;setLot(i)},face,style,clipped,cornerBay)
  const shop=shops[id],hall=id==='market',size=group.length
  const lift=hall?Math.min(.53,.09+.114*Math.sqrt(size)):0
  const academic=['library','school'].includes(id),works=['paper','saw','kiln','iron'].includes(id)
  const fort=id==='fortress',manor=id==='manor',castle=id==='castle',noble=castle||manor||fort
  const seed=((Math.imul(lead,2654435761)>>>0)%101)/101
  const tone=(color,k)=>new T.Color(color).multiplyScalar(k).getHex()
  const paris=style.id==='paris'&&!noble&&!works
  const flemish=style.id==='flamand'&&!noble&&!works
  const breton=id==='home'&&style.id==='breton'
  // Pick one finish for the whole longère, including adjoining wings.
  const cottage=(Math.imul(lead+31,0x9e3779b1)>>>16)%4
  const granite=[0xa49c8d,0xa59b8a,0xc6c0b3,0xb6a795][cottage]
  const prestige=shops[id]?.prestige,gothic=prestige&&manner(style.id)==='gothic'
  const kind=noble||prestige&&!gothic?'ashlar':works?'log':style.kind
  const baseTrim=works?0x58331f:style.trim
  const baseWall=fort?tone(style.wall,.78):castle||manor?style.wall:prestige&&!gothic?0xeed9b3:works?0xb68053:tone(style.wall,.925+.145*seed)
  const tiles=paris||flemish?style.roof:breton?[0x374451,0x434a57,0x414d5d,0x363e4b][cottage]:noble?style.roof:hall?0x366466:({school:0x88503d,library:0x416463,iron:0x4f4140})[id]||tone(style.roof,.875+.21*seed)
  const rise=breton?[.535,.48,.494,.56][cottage]:noble?style.rise*1.14:hall?.26+lift*.34:style.rise*(academic?1.04:1),stone=0x998a7b,ivory=0xefdbb8
  const courts=new Map()
  const decks=hall||castle||fort?new Set():grid?terraces(cells,grid,group,courts):new Set(group.filter(i=>deck(cells,i)))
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
  // Related tints, shared vertically and across pairs of neighbouring bays.
  const lime=['stone','brick','ashlar','quebec'].includes(kind)
  const wood=['log','board'].includes(kind)
  const mix=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t).getHex()
  const finishes=[[baseWall,baseTrim],[mix(baseWall,wood?0xcb955f:0xfff2d9,wood?.115:.38),mix(baseTrim,0x455b52,.22)],
   [mix(baseWall,wood?0x562e23:0xb56341,wood?.23:.30),mix(baseTrim,0x573f34,.24)]]
  for(const i of group){
   const l=grid?.lots[i]
   const key=l?.col!=null?Math.floor(l.col/2)+Math.floor(l.row/2)*131:i
   const variant=id==='home'?(Math.imul(key+17,0x9e3779b1)>>>16)%3:0
   const rich=(urban?.areas.get(i)?.score??0)>=50
   const [wall,trim]=paris?[tone(style.wall,.97+seed*.065),baseTrim]:flemish?[[0x934f38,0xb76341,0x8d4232][variant],baseTrim]:breton?[[0xeee9d9,0x455d60],[0xbcaa8e,0x546451],[0xf8f4e9,0x235998],[0xb1a99c,0x824937]][cottage]:finishes[variant]
   active=i;setLot(i)
   const near=d=>adj(i,d)
   const {h}=cells[i],x=X(i),z=Y(i),top=base+h*.5+lift
   const ground=terrain.get(i)
   if(clipped.has(i)&&!fort){
    cornerBay(i,top,rise,tiles,wall,trim)
    continue
   }
   const joined=j=>cells[j]?.id===id&&cells[j].h===h&&!decks.has(j)&&(!fort||cells[j].parts?.[h-1]===3)
   const profile=breton?roofCell(i,joined,true,grid):null
   const roofEnds=profile?.ends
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
   const module=cells[i].parts?.[h-1]??0
   const peak=dirs.every(d=>!same(near(d),h))
   const tower=fort?module===1||module===0&&h>=3&&peak:!paris&&!flemish&&!breton&&isResidence(id)&&h>=3&&dirs.every(d=>!same(near(d),h))
   foundation(put,i,cells[i],base,ground,k=>cells[near(dirs[k])],wall,stone,ivory,trim)
   const cut=clearance(cells[i])*.5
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
   const streetLot=grid?streetDoor(grid,cells,i):null
   const doorSide=streetLot!=null?dirs[grid.lots[i].neighbors.indexOf(streetLot)]
    :i===entrance?[N,...dirs].find(d=>!cells[near(d)]):null
   for(const d of dirs){
    const dx=Math.abs(d)===1?d:0,dz=(d-dx)/N,along=dz-dx*N
    const grade=ground.edge(dirs.indexOf(d))
    const at=(shape,a,y,w,t,depth,color,out)=>put(shape,x+dx*out+a*dz,y,z+dz*out-a*dx,w,t,depth,color,Math.atan2(dx,dz))
    const edgeColor=kind==='frame'||kind==='log'?trim:ivory
    const lower=porch==null&&!same(near(d),1)&&lowerFacade(at,base,grade,edgeColor,wall,
     d===doorSide||!cells[near(d)]&&dz===1,1,kind==='brick'?3:lime?4:kind==='log'?1:kind==='board'?2:0)
    const len=1+span(along)+span(-along)
    const streetFacing=isStreet(cells[near(d)]?.id)
    const corner=streetFacing?(isStreet(cells[near(along)]?.id)?1:isStreet(cells[near(-along)]?.id)?-1:0):0
    for(let j=0;j<h;j++){
     if(j<cut*2||same(near(d),j+1)||access&&j===h-1&&d===dirs[side])continue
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
     if(fort){
      const role=cells[i].parts?.[j]??0
      const gate=porch===dirs.indexOf(d)%2&&j===cut*2
      const door=!j&&d===doorSide&&porch==null&&!lower
      detail(0,.44,1,.06,.095,ivory)
      if(gate||door){
       detail(0,.027,.49,.37,.073,trim)
       if(gate){
        detail(0,.045,.36,.336,.04,0xa03438,.55)
        detail(0,.097,.055,.235,.025,0xe9bd62,.58)
        detail(0,.195,.21,.054,.025,0xe9bd62,.58)
       }else for(const s of [-1,1])detail(s*.11,.015,.205,.336,.052,0x623d2a,.542)
       for(const s of [-1,1])detail(s*.293,.006,.062,.432,.13,ivory)
      }else for(const a of role===3?[-.32,0,.32]:[-.235,.235]){
       const w=[.108,.072,.153,.222][role],b=role===2?.056:.126
       detail(a,b-.03,w+.058,.407-b,.045,ivory)
       pane(a,b,w,.35-b,role===2?0x396690:0x283338)
       if(role>=2){
        detail(a,b,.019,.352-b,.024,0xe5ca94,.55)
        detail(a,.237,w,.02,.024,0xe5ca94,.55)
       }
      }
      continue
     }
     if(corner===1&&j>0&&(paris||flemish)){
      // One projecting bay per street corner, shared by its two facades.
      const bay=(b,w,t,depth,color,out)=>{
       const s=out*Math.SQRT1_2
       put(0,x+(dx+dz)*s,y+b,z+(dz-dx)*s,w,t,depth,color,Math.atan2(dx,dz)+Math.PI/4)
      }
      bay(0,.236,.5,.224,wall,.655)
      bay(.071,.174,.316,.032,0x364854,.772)
      bay(.063,.017,.338,.036,ivory,.788)
      bay(.24,.174,.02,.036,ivory,.788)
      bay(.405,.279,.068,.26,ivory,.67)
      if(j===h-1)bay(.473,.269,.035,.248,0x495362,.67)
     }
     if((paris||flemish||corner)&&frontage(detail,pane,paris,flemish,j,h,wall,rich&&streetFacing,corner))continue
     if(rich&&streetFacing&&j===0&&!lower&&porch==null){
      detail(-.37,.267,.025,.124,.112,0x39372d,.576)
      detail(-.37,.251,.073,.091,.056,0xffdd85,.64)
      detail(-.37,.337,.088,.018,.078,0x283336,.64)
      if(shop){
       detail(.334,.047,.181,.071,.128,0x9e6443,.639)
       detail(.334,.112,.192,.055,.129,0x597b43,.643)
       for(const s of [-1,1])detail(.334+s*.044,.158,.043,.039,.056,0xf3a989,.663)
      }
     }
     if(prestige&&(!lower||j)&&j<h-(cells[i].homes??0)&&!(!j&&porch!=null)){
      prestigeFacade(id,j,detail,pane,d===N,style.id,j===h-1)
      continue
     }
     if(shop&&j&&j<h-(cells[i].homes??0)){
      shopFacade(id,j,detail,pane,d===N)
      continue
     }
     if(shop&&!j&&!lower&&porch==null){
      const accent=paris?0x24483f:flemish?0x6c3326:shop.color,head=.5+lift,wood=0x503121
      const band=(a,b,w,t,c,out=.535)=>detail(a,b,w,t,.03,c,out)
      const street=cells[near(d)]?.id
      const awning=!street||['avenue','path','roman','cycleway','boulevard','pedestrian','monument','garden'].includes(street)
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
     const edge=breton?granite:kind==='frame'||kind==='log'?trim:ivory
     if(!breton||j<h-1)beam(0,.455,1,.045,edge)
     beam(0,0,1,.034,j?edge:stone)
     // One plane per storey instead of a separate instance per joint.
     // Plane depth is unused, so it carries the pattern selector.
     const finish=breton&&cottage%2===0?0:lime&&variant===1&&j>0?0:kind==='log'?1:kind==='board'?2:kind==='brick'?3:['stone','quebec','ashlar'].includes(kind)?4:0
     if(finish)put(15,x+dx*.511,y+.032,z+dz*.511,1,.426,lime&&variant===1?finish+.375:finish,wall,Math.atan2(dx,dz))
     for(const sign of [-1,1]){
      if(kind==='frame'){
       beam(sign*.459,.02,.046,.44,trim)
       detail(sign*.40,.18,.29,.03,.052,trim,.501,sign*1.13)
      }else if((breton?cottage===2:variant===1)&&!wood){
       if(!same(near(sign*along),j+1))beam(sign*.469,.025,.062,.43,edge)
      }else if(!same(near(sign*along),j+1)){
       for(let k=0;k<5;k++)beam(sign*.464,k*.09,k%2?.072:.106,.079,edge)
      }
     }
     const door=d===doorSide&&!j&&!lower&&porch==null
     const bays=door?[0]:castle?[-.22,.22]:academic||manor||len>=4&&seed>.63?[-.31,0,.31]:[-.224,.224]
     const w=castle?.092:bays.length===3?.142:works?.232:.161+.023*seed+.009*variant
     for(const a of bays){
      if(door){
       const width=works?.61:mass?.32:.235
       detail(a,0,width+.07,.404,.066,edge)
       detail(a,0,width,.364,.028,0x643b26,.538)
       for(const s of [-1,1])detail(a+s*width*.23,.048,width*.36,.23,.02,0x825034,.557)
       detail(a,.293,width*.81,.053,.014,0x243940,.56)
       const foot=ground.low-y-.1
       const steps=Math.min(4,Math.floor((y-grade)/.046))
       for(let k=1;k<=steps;k++){
        const level=-(y-grade)*k/(steps+1)
        detail(0,foot,width+.14,level-foot,.054,edge,.68+(k-1)*.05)
       }
       detail(0,foot,width+.14,.014-foot,.16,wall,.57)
       detail(0,-.018,width+.14,.032,.17,edge,.57)
       detail(0,.395,width+.18,.04,.22,tiles,.58)
       continue
      }
      const sill=noble?.083:.107,wh=noble?.291:.26
      // One shaded pane carries the reveal, glazing bars and reflections.
      pane(a,sill-.023,w+.053,wh+.05,castle?stone:edge)
      detail(a,sill-.035,w+.082,.028,.106,edge,.541)
      if(manor||academic)detail(a,sill+wh+.02,w+.09,.031,.092,ivory,.537)
      if(!noble&&!works&&bays.length===2&&kind!=='frame'&&(breton?cottage>=2:seed>.19))
       for(const s of [-1,1])detail(a+s*(w/2+.063),sill-.01,.06,wh+.02,.026,trim,.517)
     }
     if(manor&&door){
      for(const s of [-1,1])detail(s*.266,.012,.056,.388,.081,ivory,.638)
      detail(0,.409,.684,.04,.289,ivory,.604)
      put(4,x,y+.447,z+.602,.691,.121,.278,tiles)
     }
     if(!paris&&!flemish&&!breton&&!noble&&!tower&&(mass&&i===entrance||kind==='balcony'||kind==='quebec'||kind==='log')&&dz===1&&(j===1||!j&&['quebec','balcony'].includes(kind))){
      detail(0,-.027,1,.052,.24,trim,.617)
      for(const s of [-1,1])detail(s*.455,0,.035,.47,.035,trim,.71)
      if(!door){
       for(let k=-4;k<=4;k++)detail(k*.1,0,.016,.152,.018,trim,.705)
       detail(0,.143,1,.026,.035,trim,.705)
      }
      detail(0,.435,1,.035,.31,tiles,.62)
     }

     if(j===h-1&&!decks.has(i)&&!joined(near(d))){
      if(!breton||!roofEnds.some(t=>t[1][0]===x+dx*.5&&t[1][2]===z+dz*.5))detail(0,.49,1.042,.047,.115,tiles)
      if(kind==='quebec')detail(0,.47,1.04,.035,.17,tiles)
     }
    }
   }
   if(noble&&!tower&&porch==null)for(const u of [-1,1])for(const v of [-1,1]){
    if(!same(near(u),1)&&!same(near(v*N),1)&&(castle||fort||mass))
     bartizan(put,x+u*.401,z+v*.401,base,top-base,tiles,wall,castle?trim:ivory)
   }
   if(tower&&!decks.has(i)){turret(put,x,z,top,tiles,wall,noble?trim:ivory,fort&&(style.rise<.42||module===1&&h>=4),seed);continue}
   if(fort&&porch!=null){
    for(const s of [-1,1])for(const v of [-1,1]){
     const a=.405*s,b=.415*v
     if(!same(near(porch?v*N:s),1))bartizan(put,x+a,z+b,base+cut,top-base-cut,tiles,wall,ivory)
    }
   }
   if(fort&&module===2){
    const r=.28+style.rise*.55
    put(1,x,top,z,1.08,r,1.08,tiles)
    put(6,x,top+r-.08,z,.285,.298,.285,wall)
    put(10,x,top+r+.218,z,.399,.42,.399,tiles)
    put(5,x,top+r+.631,z,.063,.071,.063,0xe3ba51)
    continue
   }
   if(fort&&module===0){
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
    if(!access)box(x,top,z,1,.052,1,courts.has(i)?0xdccdb2:0xe2be8e)
    for(const d of dirs)if(!same(near(d),h)&&d!==dirs[side]){
     const u=Math.abs(d)===1?d:0,v=(d-u)/N
     box(x+u*.46,top+.04,z+v*.46,u?.08:1,.117,u?1:.08,stone)
    }
    const court=courts.get(i)
    if(court){
     if(!access){
      for(const s of [-1,1]){
       box(x+s*.415,top+.052,z,.045,.009,.87,0x927e66)
       box(x,top+.052,z+s*.415,.79,.009,.045,0x927e66)
      }
      if(i!==court.centre)box(x,top+.052,z,.255,.009,.255,0x74908a,Math.PI/4)
     }
     const sides=court.perimeter.get(i)||0
     const corner=[0,1,2,3].find(k=>(sides&(1<<k))&&(sides&(1<<((k+1)%4))))
     if(corner!=null){
      const a=[1,-1,-1,1][corner],b=[1,1,-1,-1][corner]
      const p=[x+a*.5,top+.476,z+b*.5],q=[x-a*.38,top+.421,z+b*.5],r=[x+a*.5,top+.416,z-b*.38]
      const m=[x+a*.06,top+.362,z+b*.06]
      const hem=[x-a*.25,top+.331,z-b*.25]
      face([p,q,m],0,1,0xf7ebce)
      face([q,hem,m],0,1,0xf7ebce)
      face([m,hem,r],0,1,0xe8b26b)
      face([p,m,r],0,1,[0xefd69d,0xd97351,0x61908b][i%3])
     }
     if(!access){
      if(i===court.centre||stairs.has(court.centre)&&i===court.lots.find(j=>!stairs.has(j))){
       put(6,x,top+.052,z,.405,.083,.405,ivory)
       put(6,x,top+.135,z,.335,.009,.335,0x58adae)
       put(6,x,top+.144,z,.047,.13,.047,stone)
       put(6,x,top+.274,z,.18,.025,.18,ivory)
      }
      for(const a of [-1,1])for(const b of [-1,1]){
       if(!(sides&(a===1?1:4))&&!(sides&(b===1?2:8)))continue
       box(x+a*.308,top+.052,z+b*.308,.245,.075,.245,0xb57050)
       put(5,x+a*.308,top+.127,z+b*.308,.232,.16,.232,0x648440)
      }
     }
    }
    continue
   }
   if(castle&&porch!=null)for(const s of [-1,1]){
    const dx=porch?0:s,dz=porch?s:0
    if(same(near(dx+dz*N),1))continue
    put(0,x+dx*.578,base+cut,z+dz*.578,.77,.055,.235,ivory,Math.atan2(dx,dz))
    for(let j=-3;j<=3;j++)put(0,x+dx*.671+dz*j*.115,base+cut+.05,z+dz*.671-dx*j*.115,.03,.131,.03,trim)
    put(0,x+dx*.671,base+cut+.177,z+dz*.671,.77,.025,.044,trim,Math.atan2(dx,dz))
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
    if(flemish&&!same(near(N),h))steppedGable(x,z,top,1,wall,put)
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
   if(paris){
    mansard(x,z,top,wall,dirs.map(d=>{
     const neighbor=cells[near(d)]
     return !neighbor||neighbor.h<h||!(neighbor.id==='home'||shops[neighbor.id]||['school','library'].includes(neighbor.id))
    }),face,put)
    if(i===lead||i%4===0){
     box(x+.18,top+.34,z-.117,.186,.286,.15,0xb58c69)
     for(const a of [-.045,.045])put(11,x+.18+a,top+.62,z-.117,.058,.086,.058,0x97583f)
    }
    continue
   }
   if(flemish){
    const side=[doorSide,N,...dirs].find(d=>d&&!same(near(d),h)&&(!cells[near(d)]||isStreet(cells[near(d)].id)))
    if(side){steppedGable(x,z,top,dirs.indexOf(side),wall,put,face);continue}
   }
   const {triangles,ends}=profile??roofCell(i,joined,!flemish&&(style.gable||works),grid)
   for(const t of triangles)face(t,top+.018,rise,tiles)
   const flue=breton&&ends.find(t=>{
    const d=2*(t[1][0]-x)+2*N*(t[1][2]-z)
    return !same(near(d),1)&&doorSide!==d&&porch==null
   })
   for(const t of ends){
    face(t,top+.018,rise,wall)
    const u=2*(t[1][0]-x),v=2*(t[1][2]-z)
    const cornice=(a,b,w,h,c,out=.517,roll=0)=>put(0,x+out*u+a*v,top+b,z+out*v-a*u,w,h,.047,c,Math.atan2(u,v),roll)
    for(const sign of [-1,1]){
     cornice(sign*.25,rise*.5,Math.hypot(.5,rise)+.065,breton?.066:.044,breton?cottage===2?wall:granite:tiles,.518,-sign*Math.atan2(rise,.5))
     if(kind==='frame')cornice(sign*.22,.01,.03,rise*.51,trim)
    }
    if(breton&&(t===flue||cottage===1&&doorSide!==u+v*N&&!same(near(u+v*N),1))){
     const pale=cottage===2
     const color=pale?wall:granite
     const foot=cottage===0?base-top:rise*.56
     const crown=rise+.203
     cornice(0,foot,.202,crown-foot,color,.528)
     put(0,x+u*.461,top+rise*.55,z+v*.461,.202,crown-rise*.55,.208,color,Math.atan2(u,v))
     if(cottage===0)for(let k=0;k<6;k++)cornice((k%2-.5)*.054,foot+k*(crown-foot)/6,.13,.054,k%2?0xbfa98b:0x918b80,.556)
     put(0,x+u*.46,top+crown,z+v*.46,.235,.045,.231,tiles,Math.atan2(u,v))
     continue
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
   }else if(!breton&&(i===lead||id==='kiln'||id==='iron')){
    const chimney=top+rise+(works?.51:.24)
    box(x-.24,top,z-.13,.122,chimney-top,.124,0x884e39)
    box(x-.24,chimney,z-.13,.155,.05,.157,stone)
   }
   if(breton&&cottage!==2&&ends.length&&!joined(near(N))&&!ends.some(t=>t[1][2]>z)){
    for(const a of cottage===1?[-.219,.219]:[0]){
     box(x+a,top+.033,z+.329,.217,.239,.267,wall)
     box(x+a,top+.069,z+.466,.138,.161,.019,0x243743)
     box(x+a,top+.069,z+.479,.012,.164,.014,ivory)
     box(x+a,top+.055,z+.466,.174,.018,.06,granite)
     put(4,x+a,top+.272,z+.32,.272,.135,.344,tiles)
    }
   }
   if(!breton&&!(manor&&i===entrance)&&!joined(near(N))&&!ends.some(t=>t[1][2]>z)&&rise>.32&&(mass||kind==='quebec')&&!academic&&!hall){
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
