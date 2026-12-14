import {shops,residences,hallName,shopTitle,shopLevel} from './commerce.js'
import {square} from './squares.js'
import * as T from 'three'
import {cycle,clockHour,atHour,position,separate,trafficPlan,gatesFor} from './traffic.js'

const coats=[0xb54730,0x315c72,0x387465,0xc88427,0x765473,0x486399,0x802f38]
const skin=[0xf7c08d,0xb9794c,0x82482e,0xe49a68,0xcd8654]
const leather=0x472b22,wood=0x9b582d,linen=0xffe4b5
const maxActors=128

function figures(scene){
 const material=new T.MeshLambertMaterial()
 const shapes=[new T.BoxGeometry(),new T.DodecahedronGeometry(.5),new T.CylinderGeometry(.5,.5,1,10),new T.TorusGeometry(.44,.06,4,12).rotateY(Math.PI/2)]
 const meshes=shapes.map((geo,k)=>{
  const m=new T.InstancedMesh(geo,material,maxActors*[36,6,2,2][k])
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled=false;m.count=0;scene.add(m)
  return m
 })
 const pose=new T.Object3D(),color=new T.Color()
 let x,y,z,yaw,u,v,size
 function part(shape,a,b,c,w,h,d,tint,pitch=0){
  const mesh=meshes[shape]
  if(mesh.count>=mesh.instanceMatrix.count)return
  pose.position.set(x+(a*u+c*v)*size,y+b*size,z+(c*u-a*v)*size)
  pose.rotation.set(pitch,yaw,0,'YXZ')
  pose.scale.set(w*size,h*size,d*size);pose.updateMatrix()
  mesh.setMatrixAt(mesh.count,pose.matrix)
  mesh.setColorAt(mesh.count++,color.set(tint))
 }
 const box=(...args)=>part(0,...args),round=(...args)=>part(1,...args)
 // Notables (ids from 300000) wear dark tailored coats and dresses, with a
 // top hat or a parasol, so the rich quarters read at a glance.
 const finery=[0x1f2a44,0x4a1f2b,0x2c3b2e,0x5e4a86,0x7a2f3f,0xe8dcc4]
 function walker(id,phase,detail,sit){
  const notable=id>=300000
  const swing=Math.sin(phase)*(1-sit),bob=.004*Math.abs(swing)-.013*sit,coat=notable?finery[id%finery.length]:coats[id%coats.length],face=skin[id%skin.length]
  round(0,.009,0,.09,.008,.061,0x60563b)
  box(0,.105+bob,0,.052,.064,.039,coat,.061)
  round(0,.157+bob,.006,.048,.054,.048,face)
  if(!detail&&!sit){box(0,.048,0,.035,.08,.032,leather);return}
  if(notable&&id%2){
   box(0,.18+bob,.005,.04,.05,.04,0x17171b)
   box(0,.18+bob,.005,.066,.006,.066,0x17171b)
  }else if(notable){
   box(.034,.13+bob,.01,.005,.11,.005,leather)
   round(.034,.235+bob,.01,.13,.024,.13,[0xf2e6c9,0xd98aa0,0x9cc3d5][id%3])
   box(0,.07+bob,0,.068,.07,.06,coat)
  }else{
   part(2,0,.181+bob,.004,.057,.017,.056,id%3?leather:linen)
   if(id%3===0)part(2,0,.174+bob,.005,.082,.005,.08,linen)
  }
  box(0,.13+bob,.005,.052,.01,.046,linen)
  for(const sign of [-1,1]){
   const step=sign*swing,lift=Math.max(0,sign*Math.cos(phase))*(1-sit)
   const knee=.012*step+.009*lift
   box(sign*.013,.061+bob,knee+.026*sit,.019,.048,.021,0x374459,-step*.49-lift*.34-sit*1.52)
   box(sign*.013,.03+.01*lift,knee+.011*step-.009*lift+.049*sit,.017,.042,.019,0x364153,-step*.48+lift*.51)
   box(sign*.013,.012+.014*lift,.025*step+.006+.054*sit,.021,.016,.033,leather)
   box(sign*.033,.105+bob,-step*.011,.018,.053,.02,coat,step*.51)
   round(sign*.033,.079+bob,-step*.024+.006,.018,.021,.019,face)
  }
 }
 function wagon(id,phase,travel,cargo,detail){
  const hide=id%2?0x8b4a2e:0x68402e,bob=.005*Math.sin(phase*2)
  round(0,.011,0,.205,.012,.62,0x685437)
  // Horse and harness. Opposite diagonal pairs share the trot phase.
  round(0,.123+bob,.141,.111,.107,.224,hide)
  round(0,.176+bob,.217,.08,.157,.079,hide,.46)
  round(0,.217+bob,.266,.07,.075,.115,hide,.37)
  box(0,.191+bob,.315,.058,.043,.046,leather)
  box(0,.122+bob,.041,.025,.119,.029,leather,.5)
  box(0,.146+bob,.149,.119,.025,.029,leather)
  for(const s of [-1,1]){
   box(s*.021,.257+bob,.247,.015,.041,.017,hide)
   box(s*.061,.102,0,.012,.014,.335,wood)
   for(const pair of [-1,1]){
    const t=phase+(pair===s?0:Math.PI),stride=Math.sin(t),lift=Math.max(0,Math.cos(t))
    const a=s*.033,b=.134+pair*.067
    box(a,.087,b+.013*stride,.024,.076,.027,hide,stride*.43)
    box(a,.04+.013*lift,b+.033*stride-.007*lift,.018,.063,.021,hide,stride*.44-lift*.44)
    box(a,.016+.022*lift,b+.046*stride,.024,.024,.032,leather)
   }
   part(3,s*.103,.068,-.145,.119,.119,.119,leather)
   box(s*.09,.116,-.154,.012,.07,.213,wood)
   if(detail)for(let j=0;j<3;j++)box(s*.103,.068,-.145,.012,.107,.009,wood,travel/.059+j*Math.PI/3)
  }
  box(0,.071,-.145,.21,.024,.231,wood)
  box(0,.119,-.255,.18,.075,.015,wood)
  box(0,.127,-.146,.159,.091,.151,[0x764329,0x8e9087,0xb75536,0x4d5963,0xe7b33c][cargo.good]??linen)
  if(detail)for(const s of [-1,1])box(s*.048,.173,-.146,.009,.009,.152,linen)
  box(0,.148,-.045,.054,.079,.043,coats[id%coats.length])
  round(0,.201,-.04,.049,.053,.05,skin[id%skin.length])
  part(2,0,.222,-.04,.067,.015,.065,leather)
 }
 return {
  begin(){for(const m of meshes)m.count=0},
  actor(p,h,trip,zoom){
   x=p.x;y=h;z=p.z;yaw=p.yaw;u=Math.cos(yaw);v=Math.sin(yaw)
   size=1+(1-p.sit)*Math.max(0,Math.min(.36,.98/zoom-1))
   const step=p.stride*(trip.cargo?24:34+trip.person*17%8)+trip.person
   if(trip.boat){
    size=1
    y+=.018*Math.sin(3*p.s+trip.person)
    box(0,.078,0,.49,.19,1.16,0x643725)
    box(0,.177,0,.52,.055,1.19,0xd99550)
    for(const sign of [-1,1]){
     box(0,.125,.64*sign,.37,.19,.17,wood)
     box(0,.15,.77*sign,.21,.15,.12,wood)
     box(sign*.24,.24,0,.035,.09,1.16,wood)
     box(sign*.25,.04,-.72,.046,.022,.75,0xd0eeea)
    }
    box(0,.66,0,.039,1.15,.039,leather)
    box(0,1.05,0,.85,.035,.037,wood)
    for(let j=0;j<6;j++)box(0,.5+j*.1,.05+.1*Math.sin(j*.61),.79-j*.022,.11,.055,j===4?0xb94c32:linen)
    box(.105,1.2,0,.22,.11,.018,0xc24730)
    if(trip.good>=0)for(const side of [-1,1])box(side*.107,.3,-.32,.19,.19,.34,trip.good===1?0x9e9d95:0xbc7134)
    for(let j=0;j<Math.min(6,trip.visitors);j++){
     const a=j%2?.105:-.105,b=.18+.14*Math.floor(j/2)
     box(a,.29,b,.08,.13,.08,coats[j]);round(a,.385,b,.076,.083,.076,skin[j%5])
    }
   }else if(trip.cargo)wagon(trip.person,step,p.stride,trip.cargo,zoom>.56)
   else walker(trip.person,step,zoom>.56,p.sit)
  },
  finish(){
   for(const m of meshes){
    m.visible=!!m.count
    if(!m.count)continue
    for(const [attr,stride] of [[m.instanceMatrix,16],[m.instanceColor,3]]){
     attr.clearUpdateRanges();attr.addUpdateRange(0,m.count*stride);attr.needsUpdate=true
    }
   }
  },
  dispose(){for(const m of meshes){m.dispose();m.geometry.dispose()}material.dispose()}
 }
}

// Reuse both colour and depth of the town while only its people move.
// The depth copy keeps walkers hidden behind walls and under tree canopies.
function backdrop(renderer,overlay){
 const depth=new T.DepthTexture(1,1)
 const cache=new T.WebGLRenderTarget(1,1,{depthTexture:depth,samples:2})
 const material=new T.ShaderMaterial({
  uniforms:{town:{value:cache.texture},terrainDepth:{value:depth}},
  vertexShader:'varying vec2 coords; void main(){coords=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 coords;
   uniform sampler2D town;
   uniform sampler2D terrainDepth;
   void main(){
    gl_FragDepth=texture2D(terrainDepth,coords).r;
    gl_FragColor=texture2D(town,coords);
    #include <colorspace_fragment>
   }`
 })
 const layer=new T.Mesh(new T.PlaneGeometry(2,2),material)
 layer.frustumCulled=false;layer.renderOrder=-100;overlay.add(layer)
 return {
  capture(scene,camera){
   const {width,height}=renderer.domElement
   cache.setSize(width,height)
   renderer.setRenderTarget(cache);renderer.render(scene,camera);renderer.setRenderTarget(null)
  },
  // While the camera moves the cache would be rebuilt every frame. Draw
  // the town, then the figures over its depth buffer, in a single pass.
  direct(scene,overlay,camera){
   renderer.render(scene,camera)
   const clear=renderer.autoClear
   renderer.autoClear=false;layer.visible=false
   renderer.render(overlay,camera)
   renderer.autoClear=clear;layer.visible=true
  },
  dispose(){cache.dispose();material.dispose();layer.geometry.dispose()}
 }
}

export function life({root,camp,game,grid,scene,renderer,camera,sample,paint,draw,save,demo,wear}){
 const overlay=new T.Scene(),people=figures(overlay),background=backdrop(renderer,overlay)
 const sun=new T.DirectionalLight(0xffefce,2.1)
 sun.position.set(-4,7,3)
 overlay.add(new T.HemisphereLight(0xfff8df,0x9eaea8,1.8),sun)
 const hud=document.createElement('div')
 hud.className='movement'
 hud.innerHTML=`<div><button class="run" title="Suspendre la circulation">Ⅱ</button>
 <button class="period" title="Passer au créneau suivant"></button>
 <button class="density" aria-pressed="false">Flux</button></div>
 <small></small><div class="legend" hidden>Peu <i></i> Fréquenté</div><div class="exits"></div>`
 root.append(hud)
 const get=s=>hud.querySelector(s)
 let time=atHour(7.6),paused=false,heat=false,plan,gates=[],signs=[],last=0,frame=0,visible=0,stale=true,previous=''
 const point=new T.Vector3()
 function connections(){
  const n=Object.keys(camp.gates??{}).length
  gates=gatesFor(game,camp,grid)
  if(gates.filter(g=>!g.water&&!g.ground).length!==n)save()
  for(const {label} of signs)label.remove()
  get('.exits').replaceChildren()
  signs=gates.map(gate=>{
   const label=document.createElement('span'),link=document.createElement('button')
   const arrow=document.createElement('b')
   arrow.textContent='➜';arrow.style.display='inline-block'
   label.className='destination';label.append(arrow,'  '+gate.name)
   if(!gate.water)root.append(label)
   link.textContent=(gate.ground?'⇢ ':'↗ ')+gate.name;link.title=gate.ground?'Chemin naturel · voyageurs à pied et en barque':'Voir le passage des voyageurs et convois'
   let turn=0
   link.onclick=()=>{
    const flow=plan.trips.filter(t=>t.gate===gate.b&&!!t.sea===!!gate.water)
    const boats=flow.filter(t=>t.boat)
    const t=boats.length?boats[turn++%boats.length]:flow.find(t=>t.cargo)??flow[0]
    if(t){
     time=Math.max(0,t.start+t.crossing-3)
     status()
    }
    if(heat)get('.density').click()
    hud.dispatchEvent(new CustomEvent('gate',{detail:gate}))
   }
   get('.exits').append(link)
   return {label,gate,arrow,link}
  })
 }
 function layout(){
  for(const {label,gate:g,arrow} of signs){
   if(g.water)continue
   point.set(g.x,sample(g.x,g.z)+.57,g.z).project(camera)
   if(g.dx!=null){
    const outward=new T.Vector3(g.dx,0,g.dz).transformDirection(camera.matrixWorldInverse)
    arrow.style.transform='rotate('+Math.atan2(-outward.y,outward.x)+'rad)'
   }
   label.hidden=Math.max(Math.abs(point.x),Math.abs(point.y))>1
   label.style.left=(point.x+1)*50+'%';label.style.top=(1-point.y)*50+'%'
  }
 }
 function status(){
  const hour=clockHour(time),minutes=Math.floor(hour*6)*10
  const title=String(Math.floor(minutes/60)).padStart(2,'0')+' h '+String(minutes%60).padStart(2,'0')
  if(previous===title)return
  previous=title
  get('.period').textContent=title
  if(plan.trips.length)get('small').textContent=plan.employed+' / '+camp.pop+' en emploi · '+plan.carts+' convois'
  get('small').title='Habitants affectés à un emploi accessible. Journée animée indépendante du bouton Jour suivant.'
 }
 // Planning every journey takes tens of milliseconds in a large town.
 // After the first plan, edits show at once and the trips follow when
 // the browser is idle. A stroke of several lots plans only once.
 let pending=0
 const idle=typeof requestIdleCallback==='function'
 function population(){
  if(!plan)return replan()
  if(pending)return
  pending=idle?requestIdleCallback(()=>{pending=0;replan();draw()},{timeout:250}):setTimeout(()=>{pending=0;replan();draw()},40)
 }
 function replan(){
  plan=trafficPlan(camp,grid,game,gates)
  wear?.(plan.trails??[])
  hud.hidden=!!demo&&!camp.demo
  if(demo){time=atHour(7.6);heat=false;get('.density').setAttribute('aria-pressed','false');get('.legend').hidden=true}
  for(const {gate,link} of signs){
   const trips=plan.trips.filter(t=>(!gate.water||t.boat)&&t.gate===gate.b&&!!t.sea===!!gate.water),arrivals=trips.filter(t=>t.inbound).length
   link.textContent=(gate.water?'⚓ ':gate.ground?'⇢ ':'↗ ')+gate.name+(trips.length?'  ·  ↓ '+arrivals+'  ↑ '+(trips.length-arrivals):'')
   link.title=arrivals+' arrivées, '+(trips.length-arrivals)+' départs · '+(gate.water?'Voir le port':gate.ground?'Chemin naturel':'Voir le boulevard')
  }
  plan.carts=plan.trips.filter(t=>t.cargo).length
  if(!plan.trips.length)get('small').textContent='Relie maisons et emplois par une rue.'
  paint.density(heat?plan.flow:null)
  previous='';status()
  stale=true
  if(!frame)frame=requestAnimationFrame(tick)
 }
 const motion=new WeakMap()
 let moved=-Infinity,shown=null
 function show(rebuild=false){
  if(rebuild){overlay.fog=scene.fog;layout();stale=true;moved=performance.now()}
  shown=document.timeline.currentTime
  const old=visible
  const actors=[]
  visible=0;people.begin()
  if(camera.zoom>.245&&!heat)for(const trip of plan.schedule[Math.floor(time)]){
   if(visible>=maxActors)break
   const p=position(trip,time)
   if(!p)continue
   const height=p.deck??sample(p.x,p.z)
   point.set(p.x,height,p.z).project(camera)
   if(Math.abs(point.x)>1.08||Math.abs(point.y)>1.08)continue
   if(trip.boat)people.actor(p,height+.01,trip,camera.zoom)
   else actors.push({p,trip})
   visible++
  }
  if(visible){
   separate(actors,Math.max(1,Math.min(1.36,.98/camera.zoom)),motion,time)
   for(const {p,trip} of actors)people.actor(p,(p.deck??sample(p.x,p.z))+.012,trip,camera.zoom)
  }
  if(!old&&!visible&&!rebuild)return
  if(!visible){renderer.render(scene,camera);stale=true;return}
  people.finish()
  if(stale&&performance.now()-moved<250)return background.direct(scene,overlay,camera)
  if(stale){background.capture(scene,camera);stale=false}
  renderer.render(overlay,camera)
 }
 let pace=16.7,previousFrame=0
 function tick(t){
  frame=0
  if(paused||!plan.trips.length)return
  frame=requestAnimationFrame(tick)
  // Figures move at 60 fps while frames keep pace, and fall back to
  // 30 fps on a loaded or hot machine. The town stays cached.
  if(previousFrame)pace=pace*.92+Math.min(50,t-previousFrame)*.08
  previousFrame=t
  if(t-last<(visible?pace>20?32:15:100))return
  const dt=last?Math.min(.18,(t-last)/1000):0
  last=t
  if(document.hidden||document.querySelector(demo?'dialog[open]':'.studio,dialog[open]'))return
  time=(time+dt)%cycle;status()
  // The camera already drew this frame, with the figures.
  if(shown===document.timeline.currentTime)return
  if(camera.zoom>.245&&!heat)show()
 }
 get('.run').onclick=()=>{
  paused=!paused;get('.run').textContent=paused?'▶':'Ⅱ'
  get('.run').title=paused?'Reprendre la circulation':'Suspendre la circulation'
  if(!paused&&!frame){last=previousFrame=0;frame=requestAnimationFrame(tick)}
 }
 get('.period').onclick=()=>{
  const hour=clockHour(time)
  time=atHour([8,12,17,19].find(h=>h>hour+.1)??6.8);status();draw()
 }
 get('.density').onclick=()=>{
  heat=!heat;get('.density').setAttribute('aria-pressed',String(heat))
  get('.legend').hidden=!heat;paint.density(heat?plan.flow:null);draw()
 }
 connections()
 return {
  connections,population,show,
  gates:()=>gates,
  onGate:fn=>hud.addEventListener('gate',e=>fn(e.detail)),
  info(i){
   const f=plan.flow.get(i)
   const plaza=square(grid,camp.cells,i)
   if(f)return (plaza?'Place · ':'')+f.foot+' passages à pied · '+f.carts+' en charrette / jour'
   if(plaza)return 'Place · '+game.catalog[camp.cells[i].id].name
   const cell=camp.cells[i]
   if(!cell)return ''
   let title=''
   if(shops[cell.id]){
    const levels=cell.h-(cell.homes??0)
    title=levels>1?shopTitle(cell)+' · '+shopLevel(cell.id,levels-1):game.catalog[cell.id].name
    if(cell.id==='market'&&levels===1){
     const group=new Set([i])
     for(const k of group)for(const j of grid.lots[k].neighbors)if(camp.cells[j]?.id==='market')group.add(j)
     title=hallName(group.size)+' · '+group.size+' case'+(group.size>1?'s':'')
    }
    title+=' · '+plan.people.filter(p=>p.work===i).length+' employés'
   }
   if(residences(cell)){
    const residents=plan.people.filter(p=>p.home===i)
    const jobs=new Set(residents.filter(p=>p.work!=null).map(p=>game.catalog[camp.cells[p.work].id].name))
    return (title?title+' · ':'')+residents.length+' résidents'+(jobs.size?' · '+[...jobs].join(', '):' · Aucun emploi desservi')
   }
   if(title)return title+' · Maison pour ajouter un logement'
   const workers=plan.people.filter(p=>p.work===i)
   if(workers.length)return workers.length+' employés · Départs de '+Math.floor(Math.min(...workers.map(p=>p.start)))+' h à '+Math.ceil(Math.max(...workers.map(p=>p.start)))+' h'
   return ''
  },
  dispose(){
   cancelAnimationFrame(frame);hud.remove()
   if(pending)(idle?cancelIdleCallback:clearTimeout)(pending)
   for(const s of signs)s.label.remove()
   people.dispose();background.dispose()
  }
 }
}
