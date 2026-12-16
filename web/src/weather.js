import {label} from './labels.js'
import {cloudAmount} from './mist.js'
import {skyModes,strikeTarget} from './sky.js'
import {groundFog,noiseMap} from './groundFog.js'
import {S} from './land.js'
import * as T from 'three'

// Weather is local to the view. Static layers only change on a lighting
// transition or a new snow level. Precipitation uses one overlay draw.
export function weather(hud,scene,overlay,draw,grid,camp,sample,fx,coast,peaks,horizon){
 const still=matchMedia("(prefers-reduced-motion: reduce)").matches
 const menu=document.createElement('details')
 menu.className='weather'
 menu.translate=false
 menu.innerHTML=`<summary>${label('Weather')}</summary><section>
 <label>${label('Conditions')} <select><option value="clear">${label('Clear')}</option><option value="rain">${label('Rain')}</option><option value="snow">${label('Snow')}</option><option value="clouds">${label('Cloud shadows')}</option><option value="storm">${label('Thunderstorm')}</option><option value="frost">${label('Frost')}</option><option value="aurora">${label('Northern lights')}</option></select></label>
 <label>${label('Distance haze')} <input type="range" min="0" max="100" value="25"></label>
 <label class="solar"><span>☀ <strong>${label('Day')}</strong></span><input aria-label="${label('Solar time')}" type="range" min="0" max="4" step=".01" value="2"></label>
 <div class="hours">${['Night','Dawn','Day','Dusk','Night'].map((s,i)=>`<button type="button" data-hour="${i}">${label(s)}</button>`).join('')}</div>
 <button class="horizon" type="button">${label('View horizon')}</button>
 <label>${label('Fog')} <input class="fog" type="checkbox"></label>
 <label hidden class="bank"><span>${label('Fog height')}</span><input type="range" min="1" max="15" value="5"><span>5 m</span></label>
 <label>${label('Ambient sound')} <input class="sound" type="range" min="0" max="100" value="0"></label>
 <label>${label('Snow cover')} <output>0 %</output></label>
 <button class="melt" type="button">${label('Melt')}</button></section>`
 hud.firstElementChild.append(menu)
 const select=menu.querySelector('select'),[fog,hour,enabled,altitude,sound]=menu.querySelectorAll('input')
 const melt=menu.querySelector('.melt'),level=menu.querySelector('output')
 const frost={value:0},snow={value:0},dark={value:0}
 const sky=scene.background.clone()
 fx.nightFall=dark
 let camera,peaksInTown,lastTurn=-1,target,retarget=false,dirty=false
 const spot=new T.Vector3()
 const aim=menu.querySelector('.horizon')
 aim.onclick=()=>horizon(true)
 function view(cam,line){
  camera=cam
  const mode=select.value,zoom=cam.zoom
  fx.horizon.value=line
  fx.eye.value.setFromMatrixColumn(cam.matrixWorld,2)
  fx.heading.value=Math.atan2(fx.eye.value.x,fx.eye.value.z)*.31
  fx.cloudCover.value=cloudAmount(zoom,mode)
  fx.skyMode.value=fx.cloudCover.value===0&&(mode==='rain'||mode==='snow')?0:skyModes[mode]||0
  if(fx.skyMode.value||enabled.checked)fx.vapour.value??=noiseMap()
  if(mode==='storm'){
   retarget=true
   strike()
  }
 }
 function strike(){
  const turn=Math.floor((fx.skyTime.value+8)/9)
  // Defer a fresh search during panning until just before discharge.
  if(lastTurn!==turn||!peaksInTown||retarget&&fx.skyTime.value+8-turn*9>8.66){
   retarget=false
   peaksInTown??=peaks()
   target=strikeTarget(peaksInTown,camera,turn)
   lastTurn=turn
  }
  if(target){
   spot.copy(target).project(camera)
   if(Math.abs(spot.x)<=1&&Math.abs(spot.y)<=1&&Math.abs(spot.z)<1){
    fx.impact.value.copy(spot).multiplyScalar(.5).addScalar(.5)
    return
   }
  }
  fx.impact.value.z=-1
 }
 const lights=[...scene.children,...overlay.children].filter(m=>m.isLight).map(m=>[m,m.color.clone(),m.intensity,m.parent===overlay])
 const geo=new T.BufferGeometry(),seeds=new Float32Array(1200*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=(Math.sin(i*73.71)*21345.133)%1+1
 geo.setAttribute('position',new T.BufferAttribute(seeds,3))
 const time={value:0},rain={value:0}
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:false,uniforms:{time,rain},
  vertexShader:`uniform float time,rain;
   void main(){
    float t=time*(.72+.26*position.z);
    float y=fract(position.y-t*mix(.103,.87,rain));
    float x=fract(position.x+t*.047+.022*sin(t*1.2+position.y*54.)*(1.-rain));
    gl_Position=vec4(2.*vec2(x,y)-1.,0.,1.);
    gl_PointSize=mix(1.6+position.z*1.25,17.,rain);
   }`,
  fragmentShader:`uniform float rain;
   void main(){
    vec2 q=gl_PointCoord-.5;
    q.x=(q.x-.16*q.y*rain)*mix(1.,7.,rain);
    gl_FragColor=vec4(.86,.93,1.,(1.-smoothstep(.13,.5,length(q)))*mix(.81,.79,rain));
   }`
 })
 const particles=new T.Points(geo,material)
 particles.frustumCulled=false;particles.renderOrder=99;particles.visible=false;overlay.add(particles)
 let restoreHour,previous,banks,cover=0,melting=false
 function refresh(){
  const mode=select.value
  if(mode!==previous){
   if(previous==='aurora')horizon(false)
   if(mode==='aurora')horizon(true)
   lastTurn=-1
   if(mode!=='storm')peaksInTown=null
   if(restoreHour!=null){hour.value=restoreHour;restoreHour=null}
   if(mode==='aurora'||mode==='storm'){
    restoreHour=hour.value;hour.value=mode==='aurora'?0:3.4
   }
   previous=mode;fx.skyTime.value=0
  }
  frost.value=Number(mode==='frost')
  const h=+hour.value,d=Math.abs(h-2),warm=1-Math.abs(d-1)
  const tint=new T.Color(h<2?0xffb493:0xff8848)
  dark.value=Math.max(0,d-1)
  const title=menu.querySelector('[data-hour="'+Math.round(h)+'"]').textContent
  menu.querySelector('strong').textContent=title
  hour.setAttribute('aria-valuetext',title)
  rain.value=Number(select.value==='rain')
  particles.visible=!!rain.value||select.value==='snow'
  altitude.parentElement.hidden=!enabled.checked
  if(enabled.checked&&!banks){
   banks=groundFog(grid,camp,sample,coast)
   fx.fogMap.value=banks.map
  }
  if(enabled.checked&&dirty){banks.update();dirty=false}
  fx.bankHeight.value=enabled.checked?+altitude.value/S:0
  altitude.nextElementSibling.textContent=altitude.value+' m'
  scene.background.copy(sky).lerp(tint,warm*.72).lerp(new T.Color(0x192642),dark.value)
  if(mode==='aurora')scene.background.set(0x2e4f60)
  if(mode==='storm')scene.background.set(0x707f98)
  for(const [lamp,color,power,actor] of lights){
   lamp.color.copy(color).lerp(tint,warm*(lamp.isHemisphereLight?.38:.9)).lerp(new T.Color(lamp.isHemisphereLight?0x8aa9ef:0x819eff),dark.value)
   lamp.intensity=power*T.MathUtils.lerp((particles.visible?.78:1)*(1-warm*.31),actor?.47:.23,dark.value)
  }
  melt.disabled=!cover||melting
  draw()
 }
 for(const b of menu.querySelectorAll('[data-hour]'))b.onclick=()=>{hour.value=b.dataset.hour;refresh()}
 menu.oninput=e=>{
  if(e.target===sound)return
  if(select.value==='snow')melting=false
  refresh()
 }
 melt.onclick=()=>{
  if(select.value==='snow')select.value='clear'
  melting=true;refresh()
 }
 melt.disabled=true
 return {
  snow,dark,frost,view,sound,
  fog(base){return (.32+.68*base)*Math.min(1,fog.value/25)+Math.max(0,(fog.value-25)/38)},
  rebuild(){
   peaksInTown=null
   if(banks&&enabled.checked)banks.update()
   else if(banks)dirty=true
  },
  slow:()=>!!(fx.skyMode.value||enabled.checked)&&!melting,
  active:()=>!!fx.skyMode.value||particles.visible||melting||!!enabled.checked,
  step(dt){
   time.value+=dt
   if(!still){
    fx.skyTime.value+=dt
    if(camera&&fx.skyMode.value===skyModes.storm&&(retarget||lastTurn!==Math.floor((fx.skyTime.value+8)/9)))strike()
   }
   cover=Math.max(0,Math.min(1,cover+dt*(melting?-.13:rain.value?-.046:select.value==='snow'?.044:0)))
   if(!cover)melting=false
   // Quantize changes to avoid invalidating the depth cache every frame.
   const next=Math.round(cover*20)/20
   if(next!==snow.value){
    snow.value=next;level.value=Math.round(next*100)+' %'
    melt.disabled=!next||melting
    draw()
   }
  },
  dispose(){fx.vapour.value?.dispose();banks?.dispose();geo.dispose();material.dispose()}
 }
}
