import {motif} from './ornaments.js'
import {garden} from './gardens.js'
import {X,Y} from './land.js'
import {styles,options} from './styles.js'
import {sections,monumentSize} from './zones.js'

const ivory=0xead9af,stone=0xb59c77,wood=0x70452c,glass=0x264451,gold=0xeab456
const random=i=>Math.abs(Math.sin(i*431.23)*1632.87)%1

// A common local coordinate system keeps the silhouette of a landmark
// intact even where the underlying parcels change orientation.
function landmark(kind,place,style,progress,rank){
 const wall=style.wall,roof=style.roof
 const part=(shape,x,y,z,w,h,d,color,angle=0,art)=>{
  const limit=progress*({clock:1.52,cathedral:1.42,plaza:.37,mosque:1.11,totem:1.23,maya:.83,greek:.71,egyptian:.95,greatLibrary:.89,museum:.92}[kind]??1.27)
  if(y<limit)place(shape,x,y,z,w,Math.min(h,limit-y),d,color,angle,art)
 }
 const block=(...a)=>part(0,...a),spire=(...a)=>part(1,...a),dome=(...a)=>part(2,...a)
 const signs=[-1,1]
 const panel=(art,x,y,z,w,h,d=.012,angle=0)=>block(x,y,z,w,h,d,art==='glass'?0x255678:stone,angle,motif[art])
 const sideWindow=(s,x,y,z,w,h,art='glass')=>panel(art,s*x,y,z,.016,h,w)
 const finial=(x,y,z)=>{
  block(x,y,z,.014,.12,.014,gold)
  dome(x,y+.08,z,.045,.045,.045,gold)
 }
 if(kind==='plaza'){
  if(rank)for(let j=0;j<8;j++){
   const a=j*Math.PI/4
   panel('medallion',Math.sin(a)*.33,.004,Math.cos(a)*.33,.125,.006,.125,a)
  }
  if(rank>=2)for(const s of signs)for(const t of signs){
   block(s*.34,0,t*.34,.127,.053,.127,stone)
   dome(s*.34,.053,t*.34,.101,.099,.101,0x5f8651)
  }
  if(!rank){block(0,0,0,.34,.077,.34,stone);dome(0,.07,0,.23,.196,.23,0x558071);return}
  block(0,0,0,.45,.055,.45,stone)
  block(0,.055,0,.405,.012,.405,0x53acaf)
  block(0,.06,0,.064,.19,.064,ivory)
  dome(0,.18,0,.28,.09,.28,ivory)
  dome(0,.25,0,.08,.11,.08,0x89dcd6)
  return
 }
 for(let i=0;i<3;i++)block(0,.03*i,0,.94-.055*i,.03,.94-.055*i,i===1?stone:ivory)
 const column=(x,z,y,h,w,tint=ivory)=>{
  part(6,x,y,z,w,h,w,tint)
  for(const t of [0,.88])block(x,y+t*h,z,w*1.44,h*.12,w*1.44,stone)
 }
 const lancet=(x,z,y,w,h)=>{
  panel(kind==='palace'?'shutter':'glass',x,y,z,w,h*.76,.014)
  part(4,x,y+h*.76,z,w,h*.24,.014,glass)
  block(x,y,z+.009,w*.105,h*.92,.009,ivory)
  block(x,y+h*.5,z+.009,w,.009,.009,ivory)
 }
 const wing=(x,z,w,d,h)=>{
  block(x,.09,z,w,h,d,wall)
  block(x,.09+h,z,w+.027,.024,d+.031,ivory)
  part(8,x,.109+h,z,w*1.46,.135,d*1.46,roof)
  for(let j=-1;j<=1;j++)lancet(x+j*w*.28,z+d/2,.141,w*.15,h*.59)
 }
 if(kind==='theatre'){
  const tiers=2+rank*2,arcs=rank<2?12:26,sweep=rank<2?Math.PI*1.12:Math.PI*2
  part(6,0,.09,0,.525,.016,.495,0xd8b37b)
  for(let i=0;i<arcs;i++){
   const a=(i+.5)*sweep/arcs-sweep/2,dx=Math.sin(a),dz=-Math.cos(a)
   const radial=(r,y,w,h,d,tint)=>block(dx*r,y,dz*r,w,h,d,tint,-a)
   const stride=sweep/arcs
   for(let j=0;j<tiers;j++){
    const radius=.245+.17*j/tiers
    radial(radius,.09,radius*stride*1.04,.031*(j+1),.18/tiers, j%2?stone:ivory)
   }
   if(rank){
    const h=.055+tiers*.031
    radial(.435,.09,.425*stride,h,.035,wall)
    radial(.438,.09+h,.459*stride,.026,.05,ivory)
    panel('arcade',dx*.456,.09,dz*.456,.26*stride,h*.68,.011,-a)
    if(rank===3)panel('shutter',dx*.456,.09+h*.76,dz*.456,.23*stride,.053,.011,-a)
   }
  }
  if(rank<2)block(0,.093,.189,.443,.046,.19,wood)
  return
 }
 if(kind==='arch'){
  const bays=rank>=2?[-.309,0,.309]:[0]
  for(const x of bays){
   const w=x?.205:rank?.333:.454,h=x?.282:.49
   for(const s of signs){
    const a=x+s*w*.48
    block(a,.09,0,.092,h,.217,wall)
    column(a,.133,.09,h,.054)
    block(a,.09,0,.124,.061,.262,stone)
   }
   block(x,.09+h,0,w+.108,.067,.233,ivory)
   for(let j=0;j<=10;j++){
    const a=Math.PI*j/10
    block(x+Math.cos(a)*w*.38,.09+h-.12+.12*Math.sin(a),0,.052,.055,.231,stone)
   }
  }
  for(const s of signs)panel('frieze',0,.594,s*.121,.379,.052)
  if(rank)block(0,.646,0,.49,.088,.22,wall)
  if(rank)panel('medallion',0,.651,.116,.09,.082)
  if(rank>=2)block(0,.735,0,.522,.022,.249,ivory)
  if(rank===3)for(let j=-2;j<=2;j++)column(j*.091,0,.753,.137,.04,gold)
  return
 }
 if(kind==='clock'){
  if(rank===3)for(const s of signs)wing(.28*s,0,.29,.41,.36)
  const top=.49+rank*.133,w=rank?.241:.125
  block(0,.09,0,w,top-.09,w,wall)
  for(let j=0;j<rank;j++){
   block(0,.15+j*.167,0,w+.03,.024,w+.03,ivory)
   lancet(0,w/2,.187+j*.167,.064,.112)
  }
  block(0,top-.038,0,.339,.26,.339,roof)
  for(let j=0;j<4;j++){
   const angle=j*Math.PI/2,x=Math.sin(angle)*.172,z=Math.cos(angle)*.172
   part(7,x,top-.007,z,.204,.204,.096,gold,angle)
   panel('clock',x,top+.022,z,.151,.151,.016,angle)
   block(x*1.05,top+.089,z*1.05,.013,.064,.012,glass)
   block(x*1.05+Math.cos(angle)*.029,top+.081,z*1.05-Math.sin(angle)*.029,.069,.012,.013,glass,angle)
  }
  block(0,top+.222,0,.38,.032,.38,ivory)
  spire(0,top+.251,0,.384,.245,.384,roof)
  finial(0,top+.488,0)
  return
 }
 if(kind==='sky'){
  part(6,0,.09,0,.711,.044,.711,stone)
  if(!rank){
   for(let j=0;j<12;j++)block(.29*Math.sin(j*.524),.134,.29*Math.cos(j*.524),.029,.012,.066,glass,j*.524)
   part(4,0,.131,0,.319,.266,.032,roof);return
  }
  if(rank===3)for(const s of signs)wing(.31*s,0,.21,.47,.251)
  part(6,0,.133,0,.48,.31,.48,wall)
  for(let j=0;j<12;j++)column(.236*Math.sin(j*.524),.236*Math.cos(j*.524),.145,.282,.027)
  for(let j=0;j<12;j++){
   const a=(j+.5)*Math.PI/6
   panel('shutter',Math.sin(a)*.239,.168,Math.cos(a)*.239,.083,.207,.014,a)
  }
  part(6,0,.437,0,.559,.041,.559,stone)
  dome(0,.265,0,.52,.47,.52,0x527e80)
  part(7,0,.314,0,.472,.47,.164,gold,Math.PI/2)
  if(rank>=2){
   block(0,.641,.238,.092,.091,.34,glass)
   block(0,.639,.389,.115,.112,.043,gold)
  }
  return
 }
 if(kind==='palace'){
  wing(0,-.126,rank?.784:.455,.334,.295+rank*.057)
  for(let j=-rank-1;j<=rank+1;j++)panel('arcade',j*.078,.335,.047,.058,.049+rank*.046)
  if(rank)for(const s of signs){
   wing(.307*s,.103,.194,.5,.267)
   if(rank>=2)wing(.307*s,.291,.235,.217,.392)
   if(rank===3)for(let j=0;j<5;j++)column(.192*s,.052+j*.066,.09,.191,.027)
  }
  for(let j=-2;j<=2;j++)column(j*.053,.096,.09,.273,.027)
  part(4,0,.361,.097,.295,.136,.161,ivory)
  if(rank>=2)dome(0,.485,-.129,.354,.354,.337,roof)
  if(rank===3)finial(0,.812,-.126)
  return
 }
 if(kind==='cathedral'&&rank<2){
  // Single nave with a small bell gable, then a full vaulted bell tower.
  block(0,.09,0,.56,.36,.78,wall)
  part(4,0,.45,0,.65,.24,.87,roof)
  for(const s of signs)for(let i=0;i<(rank?4:2);i++){
   const z=-.275+i*(rank?.17:.44)
   sideWindow(s,.283,.175,z,.095,.208)
   block(s*.284,.26,z,.025,.015,.076,ivory)
  }
  if(rank){
   block(0,.09,.307,.295,.68,.262,wall)
   block(0,.485,.307,.32,.032,.292,stone)
   block(0,.728,.307,.33,.048,.292,ivory)
   for(const s of signs)panel('glass',s*.061,.56,.442,.075,.144,.018)
   spire(0,.776,.307,.35,.359,.33,roof)
   finial(0,1.135,.307);block(0,1.19,.307,.094,.015,.014,gold)
  }else{
   block(0,.61,.23,.146,.159,.092,wall)
   panel('glass',0,.653,.28,.072,.085,.016)
   spire(0,.766,.23,.19,.089,.155,roof)
   block(0,.833,.23,.017,.115,.016,wood)
   block(0,.892,.23,.088,.017,.016,wood)
  }
  const front=rank?.449:.4
  panel('door',0,.09,front,.156,.231,.024)
  part(4,0,.316,front,.156,.087,.025,wood)
  dome(0,.405,front,.06,.063,.019,glass)
 }else if(kind==='cathedral'){
  if(rank===3){
   block(0,.46,-.084,.225,.434,.225,wall)
   block(0,.862,-.084,.253,.036,.253,ivory)
   for(const s of signs)for(const k of [-1,0,1]){
    sideWindow(s,.115,.761,-.084+k*.056,.032,.092,'arcade')
   }
   spire(0,.891,-.084,.271,.399,.271,roof)
   finial(0,1.29,-.084)
   for(const s of signs)for(let i=0;i<5;i++){
    block(s*.319,.09,i*.145-.37,.085,.225,.076,stone)
    spire(s*.319,.315,i*.145-.37,.088,.139,.079,roof)
   }
  }
  block(0,.09,0,.42,.46,.82,wall)
  block(0,.09,-.08,.8,.38,.27,wall)
  part(4,0,.54,0,.47,.3,.86,roof)
  part(4,0,.47,-.08,.32,.26,.84,roof,Math.PI/2)
  for(const s of signs){
   // The transept ends and the back of the nave face outwards.
   sideWindow(s,.404,.169,-.08,.166,.25)
   for(const v of [-1,1]){
    block(s*.401,.09,-.08+v*.12,.041,.403,.028,ivory)
    spire(s*.401,.493,-.08+v*.12,.044,.111,.038,roof)
    if(s===1)panel('glass',v*.105,.174,-.414,.083,.277)
   }
   block(s*.204,.102,.423,.022,.446,.051,ivory)
   spire(s*.204,.548,.423,.039,.135,.053,stone)
   for(let i=0;i<4;i++){
    const z=-.316+i*.147
    block(s*.225,.162,z,.022,.014,.057,ivory)
    block(s*.229,.32,z,.022,.014,.057,ivory)
    block(s*.251,.09,z,.051,.338,.035,stone)
    spire(s*.251,.428,z,.047,.123,.043,ivory)
   }
   for(let j=0;j<3;j++){
    block(s*(.111+j*.012),.09,.435,.012,.235,.024,ivory)
    if(s===1)part(4,0,.307+j*.016,.45-j*.009,.235+j*.026,.085,.015,j===1?stone:ivory)
   }
  }
  part(7,0,.37,.457,.194,.194,.078,stone)
  panel('rose',0,.212,-.416,.137,.137)
  // Recessed portal, rose window and paired belfries.
  block(0,.09,.415,.205,.204,.024,stone)
  part(4,0,.294,.419,.21,.101,.042,stone)
  panel('door',0,.09,.431,.135,.181,.024)
  part(4,0,.27,.431,.135,.076,.024,wood)
  block(0,.09,.447,.009,.245,.009,ivory)
  panel('rose',0,.381,.45,.18,.18,.012)
  for(const s of signs)for(let j=0;j<2;j++)lancet(s*(.058+j*.041),.46,.565,.029,.088-j*.037)
  part(4,0,.522,.443,.381,.244,.032,wall)
  lancet(0,.46,.573,.047,.115)
  for(const s of signs){
   const x=s*.26
   block(x,.09,.29,.19,.68,.22,wall)
   for(const h of [.178,.514,.735])block(x,h,.29,.211,.024,.248,ivory)
   for(const side of signs){
    block(x+side*.079,.09,.409,.038,.645,.031,stone)
    panel('glass',x+side*.029,.56,.41,.052,.106,.025)
    part(4,x+side*.029,.665,.41,.038,.045,.025,glass)
    spire(x+side*.097,.793,.405,.036,.142,.036,stone)
   }
   panel('glass',x,.22,.407,.104,.196,.018)
   panel('rose',x,.457,.407,.054,.054,.018)
   sideWindow(s,.359,.218,.29,.117,.238)
   sideWindow(s,.359,.562,.29,.11,.138)
   panel('arcade',x,.561,.177,.102,.132)
   for(const t of signs){
    block(x+t*.059,.215,.415,.013,.219,.026,ivory)
    spire(x+t*.059,.434,.415,.019,.077,.029,stone)
   }
   part(4,x,.414,.406,.104,.038,.016,glass)
   block(x,.753,.29,.235,.04,.274,ivory)
   for(const t of signs){
    block(x+t*.105,.769,.29,.012,.047,.245,stone)
    block(x,.769,.29+t*.119,.212,.045,.014,stone)
   }
   spire(x,.79,.29,.23,.49,.26,roof)
   finial(x,1.28,.29)
   block(x,1.34,.29,.09,.013,.013,gold)
   for(let i=0;i<5;i++){
    block(s*.218,.1,i*.14-.38,.07,.39,.036,stone)
    sideWindow(s,.213,.22,i*.14-.31,.098,.226)
   }
  }
 }else if(kind==='mosque'){
  block(0,.09,0,.64,.32,.64,wall)
  block(0,.36,0,.7,.055,.7,ivory)
  part(6,0,.406,0,.607,.044,.607,0xdaba76)
  dome(0,.255,0,.59,.55,.59,0x3b9994)
  for(let j=-2;j<=2;j++){
   part(7,j*.12,.167,.343,.111,.142,.046,ivory)
   block(j*.12,.322,.331,.079,.025,.021,0x30726d)
  }
  finial(0,.79,0)
  if(rank===3)for(const s of signs)for(const t of signs)dome(s*.23,.36,t*.23,.19,.19,.19,0x318984)
  if(rank)for(const s of signs)for(const t of rank===1?[1]:signs){
   const x=s*.36,z=t*.36
   part(6,x,.09,z,.077,.72,.077,ivory)
   for(const y of [.22,.44,.69])part(6,x,y,z,.086,.021,.086,gold)
   block(x,.62,z,.115,.046,.115,stone)
   spire(x,.8,z,.1,.19,.1,0x30867d)
   finial(x,.98,z)
  }
  for(let i=-2;i<=2;i++){
   panel('arabesque',i*.12,.09,.328,.09,.164,.025)
   for(const s of signs)sideWindow(s,.325,.136,i*.12,.089,.155,'arabesque')
   dome(i*.12,.186,.328,.079,.098,.026,glass)
  }
 }else if(kind==='egyptian'){
  for(const s of signs){
   for(let j=0;j<9;j++)block(.225*s,.09+.051*j,.17,.35-j*.009,.052,.39-j*.012,0xd09a53)
   block(.225*s,.55,.17,.34,.055,.36,0xf3c671)
   if(rank){
    block(.35*s,.09,-.29,.078,.68,.078,stone)
    spire(.35*s,.77,-.29,.078,.16,.078,gold)
   }
   if(rank>=2)for(let i=0;i<rank;i++)block(.184*s,.09,-.14-i*.103,.065,.31,.065,ivory)
   panel('lotus',.225*s,.237,.376,.114,.221,.016)
   panel('frieze',.225*s,.554,.356,.314,.044)
  }
  for(const s of signs)for(let j=0;j<rank+1;j++)block(s*(.119+.062*j),.136,.369,.021,.251,.011,0x88562d)
  dome(0,.363,.309,.1,.081,.02,gold)
  block(0,.36,.14,.36,.085,.3,0xedbd70)
  block(0,.38,.3,.32,.029,.014,0x326775)
 }else if(kind==='maya'){
  const steps=3+rank*2
  for(let i=0;i<steps;i++)block(0,.09+i*.52/steps,0,.82-i*.616/steps,.52/steps,.82-i*.616/steps,i%2?stone:0xbba171)
  block(0,.61,0,.26,.16,.26,ivory)
  panel('door',0,.61,.131,.096,.13,.013)
  for(const s of signs)panel('carving',s*.088,.638,.137,.062,.081)
  block(0,.77,0,.31,.05,.31,stone)
  for(const s of signs)for(let j=0;j<18;j++)block(0,.089+.029*j,s*(.45-j*.019),.135,.031,.03,ivory)
 }else if(kind==='buddhist'){
  if(!rank){
   block(0,.09,0,.72,.164,.72,stone)
   dome(0,.153,0,.59,.551,.59,ivory)
   spire(0,.677,0,.144,.214,.144,gold);return
  }
  const levels=rank===1?3:5
  if(rank===3)for(const s of signs)for(const t of signs){
   block(.345*s,.09,.345*t,.161,.172,.16,0xb43d26)
   spire(.345*s,.261,.345*t,.246,.12,.245,0x284a4e)
  }
  for(let j=0;j<levels;j++){
   const w=.81-.106*j,y=.09+.195*j
   block(0,y,0,w*.59,.144,w*.59,0xb43d26)
   for(const s of signs){
    panel('lattice',0,y+.014,s*w*.298,w*.394,.109)
    sideWindow(s,w*.298,y+.014,0,w*.394,.109,'lattice')
   }
   for(const s of signs)block(s*w*.22,y,0,.026,.143,w*.61,gold)
   spire(0,y+.136,0,w,.138,w,0x284a4e)
   block(0,y+.13,0,w,.017,w,gold)
  }
  finial(0,.16+levels*.195,0)
 }else if(kind==='hindu'){
  for(const x of rank<2?[0]:[-.28,0,.28])for(const z of x?[-.28,.28]:[0]){
   const n=x?rank+3:[5,8,10,10][rank]
   for(let j=0;j<n;j++){
    const w=(n-j)*.033+.076,y=.09+j*.096
    block(x,y,z,w,.096,w,0xd17c48)
    block(x,y+.058,z,w+.05,.027,w+.05,ivory)
    panel('lotus',x,y+.002,z+w*.51,w*.56,.053)
    for(const s of signs)spire(x+s*w*.42,y+.08,z+w*.42,.063,.085,.063,gold)
   }
   dome(x,.09+n*.096,z,.135,.11,.135,gold)
   finial(x,.19+n*.096,z)
  }
 }else if(kind==='totem'){
  if(rank===3)for(const s of signs){
   block(.342*s,.09,-.22,.137,.701,.137,wood)
   for(let j=0;j<3;j++)block(.342*s,.232+j*.193,-.22,.148,.05,.148,j%2?0xb64129:0x317f78)
  }
  const levels=Math.min(4,rank+2)
  for(let j=0;j<levels;j++){
   const y=.09+.265*j
   block(0,y,0,.205,.269,.19,wood)
   panel('carving',0,y+.012,.102,.196,.111,.025)
   for(const s of signs)dome(s*.058,y+.145,.094,.076,.082,.045,ivory)
   spire(0,y+.065,.133,.082,.115,.072,0x317f78)
  }
  const top=.09+.265*levels
  block(0,top,0,.31,.064,.24,glass)
  if(rank)for(const s of signs)for(let i=0;i<4;i++)block(s*(.15+.081*i),top-.23+i*.04,0,.084,.19,.065,i%2?0x257168:0xae472e)
 }else{
  const library=kind==='greatLibrary',museum=kind==='museum'
  block(0,.09,-.048,.61,.36,.47,library?0xa3603f:wall)
  const columns=3+rank*2
  for(let j=0;j<columns;j++){
   const x=.68*(j/(columns-1)-.5)
   part(6,x,.09,.318,.056,.35,.056,ivory)
   for(const y of [.09,.405])block(x,y,.318,.085,.038,.09,stone)
   panel(library?'glass':'arcade',x*.75,.12,.193,.057,.242,.018)
  }
  for(const s of signs)for(let j=0;j<5;j++)block(s*.342,.09,.19-j*.127,.056,.35,.056,ivory)
  for(const s of signs)for(let j=0;j<3;j++)sideWindow(s,.306,.146,.116-j*.15,.086,.218,library?'glass':'arcade')
  for(let j=-2;j<=2;j++)panel('arcade',j*.106,.139,-.29,.087,.226)
  panel('medallion',0,.523,.448,.094,.093)
  block(0,.44,0,.84,.063,.811,ivory)
  part(4,0,.5,0,.88,.19,.85,library?roof:stone)
  part(4,0,.513,.431,.71,.134,.021,ivory)
  for(let j=-rank-2;j<=rank+2;j++)block(j*.063,.451,.41,.037,.04,.014,stone)
  if(rank>=2)for(const s of signs)finial(s*.384,.499,.384)
  if(museum&&rank)dome(0,.46,-.08,.49,.45,.49,0x5a8984)
  if(museum&&rank===3)for(const s of signs)wing(s*.341,-.254,.217,.211,.472)
  if(library&&rank>=2)for(const s of signs){
   block(s*.31,.49,-.26,.17,.24,.17,wall)
   spire(s*.31,.73,-.26,.21,.143,.21,roof)
  }
 }
}

export function landscapes(camp,grid,height,put,setLot,terrain){
 const style=styles[camp.style]||styles[options(camp.code,camp.center[1])[0]]
 for(const zone of Object.values(camp.zones??{})){
  if(zone.id==='garden'){
   setLot(-1);garden(zone,grid,height,put,terrain);continue
  }
  const progress=zone.done/zone.days
  for(const {kind,w,d,lots} of sections(zone)){
   const first=grid.lots[lots[0]],last=grid.lots[lots.at(-1)]
   const west=first.corners[(4-first.rotation)%4],east=grid.lots[lots[w-1]].corners[(5-grid.lots[lots[w-1]].rotation)%4]
   const south=grid.lots[lots[(d-1)*w]],sw=south.corners[(7-south.rotation)%4]
   const se=last.corners[(6-last.rotation)%4]
   const cx=(west.x+east.x+sw.x+se.x)/4,cz=(west.z+east.z+sw.z+se.z)/4
   const dx=(east.x+se.x-west.x-sw.x)/2,dz=(east.z+se.z-west.z-sw.z)/2
   const ex=(sw.x+se.x-west.x-east.x)/2,ez=(sw.z+se.z-west.z-east.z)/2
   // Align the nave with the longer dimension. Lateral skew consumes
   // some of the available width on curved streets.
   const along=w>d,angle=along?Math.atan2(dx,dz):Math.atan2(-dz,dx)
   const wide=Math.hypot(dx,dz),deep=Math.hypot(ex,ez)
   const {rank,height:rise}=monumentSize(w,d)
   const fill=.91
   const sx=(along?deep:wide)*fill
   const sz=Math.min((along?wide:deep)*fill,sx*2.15)
   const sy=rise
   const level=Math.max(...lots.map(i=>height[i]))+.103
   const global=(shape,x,y,z,a,h,b,color,turn=0,art)=>{
    setLot(art!=null?-50000-art:(shape===4||shape===1)&&color===style.roof?-1.375:shape===0&&Math.max(a*sx,b*sz,h*sy)>.41?-1.25:-1)
    const u=Math.cos(angle),v=Math.sin(angle),cross=turn===Math.PI/2
    put(shape,cx+sx*x*u+sz*z*v,level+y*sy,cz+sz*z*u-sx*x*v,a*(cross?sz:sx),h*sy,b*(cross?sx:sz),color,angle+turn)
   }
   for(const [n,i] of lots.entries()){
    const l=grid.lots[i],r=l.rotation*Math.PI/2
    const col=n%w,row=Math.floor(n/w),a=col-(w-1)/2,b=row-(d-1)/2
    const central=Math.abs(a)<.51||Math.abs(b)<.51
    const radial=Math.max(Math.abs(a)/w,Math.abs(b)/d)
    const corner=Math.abs(a)>0&&Math.abs(b)>0&&Math.abs(a)===(w-1)/2&&Math.abs(b)===(d-1)/2
    const beyond=Math.abs(along?a:b)>.5*sz
    const paved=!corner&&(central||!beyond&&radial<(kind==='plaza'?.35:.405))
    const y=level
    setLot(i)
    const place=(shape,u,v,z,dx,h,dz,color,turn=0)=>put(shape,X(i)+u*Math.cos(r)+z*Math.sin(r),y+v,Y(i)+z*Math.cos(r)-u*Math.sin(r),dx,h,dz,color,r+turn)
    const box=(...args)=>place(0,...args)
    const tree=(x,z,s)=>{
     box(x,0,z,.057,s*.54,.057,wood)
     place(2,x,s*.23,z,s*.57,s*.74,s*.57,i%2?0x487036:0x658332)
     place(2,x-.04,s*.46,z,s*.44,s*.56,s*.43,0x87a240)
    }
    const base=height[i]-.21
    const ready=progress>=(n+.5)/lots.length
    const surface=paved?0xdbc499:0x859849
    put(0,X(i),base,Y(i),1,y-base,1,ready||progress>.12?surface:0xa98759)
    if(!ready){
     if(n%3===0)for(let j=0;j<3;j++)box(-.23,.058*j,.25,.36,.055,.126,wood)
     box(-.44,0,-.44,.038,.23,.038,ivory)
     box(-.44,.19,-.44,.058,.04,.058,0xd77835)
     continue
    }
     if(!paved){
      const inset=kind==='plaza'||beyond?0:.27
      tree(Math.sign(a)*inset,Math.sign(b)*inset,(corner?.49:.64)+random(i)*.22)
      if(!corner&&Math.min(Math.abs(a),Math.abs(b))<1.51){
       const side=Math.sign(a)
       box(-.31*side,.09,0,.115,.044,.49,wood)
       for(const s of [-1,1])box(-.31*side,0,.18*s,.094,.096,.067,stone)
      }
     }
     else if(radial>.404||kind==='plaza'){
      for(const side of [-1,1])box(side*.435,.002,0,.055,.009,1,stone)
     }
   }
   setLot(-1)
   landmark(kind,global,style,progress,rank)
   setLot(-1)
  }
 }
}
