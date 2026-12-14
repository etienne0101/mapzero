import * as T from 'three'

// Weather is local to the view. Static layers only change on a lighting
// transition or a new snow level. Precipitation uses one overlay draw.
export function weather(hud,scene,overlay,draw){
 const menu=document.createElement('details')
 menu.className='weather'
 menu.innerHTML=`<summary>Météo</summary><section>
 <label>Temps <select><option value="clear">Clair</option><option value="rain">Pluie</option><option value="snow">Neige</option></select></label>
 <label>Brume <input type="range" min="0" max="100" value="25"></label>
 <label class="solar"><span>☀ <strong>Jour</strong></span><input aria-label="Heure solaire" type="range" min="0" max="4" step=".01" value="2"></label>
 <div class="hours">${['Nuit','Aube','Jour','Crépuscule','Nuit'].map((s,i)=>`<button type="button" data-hour="${i}">${s}</button>`).join('')}</div>
 <label>Neige au sol <output>0 %</output></label>
 <button class="melt" type="button">Faire fondre</button></section>`
 hud.firstElementChild.append(menu)
 const select=menu.querySelector('select'),[fog,hour]=menu.querySelectorAll('input')
 const melt=menu.querySelector('.melt'),level=menu.querySelector('output')
 const snow={value:0},dark={value:0}
 const sky=scene.background.clone()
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
 let cover=0,melting=false
 function refresh(){
  const h=+hour.value,d=Math.abs(h-2),warm=1-Math.abs(d-1)
  const tint=new T.Color(h<2?0xffb493:0xff8848)
  dark.value=Math.max(0,d-1)
  const title=menu.querySelector('[data-hour="'+Math.round(h)+'"]').textContent
  menu.querySelector('strong').textContent=title
  hour.setAttribute('aria-valuetext',title)
  rain.value=Number(select.value==='rain')
  particles.visible=select.value!=='clear'
  scene.background.copy(sky).lerp(tint,warm*.72).lerp(new T.Color(0x192642),dark.value)
  for(const [lamp,color,power,actor] of lights){
   lamp.color.copy(color).lerp(tint,warm*(lamp.isHemisphereLight?.38:.9)).lerp(new T.Color(lamp.isHemisphereLight?0x8aa9ef:0x819eff),dark.value)
   lamp.intensity=power*T.MathUtils.lerp((particles.visible?.78:1)*(1-warm*.31),actor?.47:.23,dark.value)
  }
  melt.disabled=!cover||melting
  draw()
 }
 for(const b of menu.querySelectorAll('[data-hour]'))b.onclick=()=>{hour.value=b.dataset.hour;refresh()}
 menu.oninput=()=>{
  if(select.value==='snow')melting=false
  refresh()
 }
 melt.onclick=()=>{
  if(select.value==='snow')select.value='clear'
  melting=true;refresh()
 }
 melt.disabled=true
 return {
  snow,dark,
  fog(base){return (.32+.68*base)*Math.min(1,fog.value/25)+Math.max(0,(fog.value-25)/38)},
  active:()=>particles.visible||melting,
  step(dt){
   time.value+=dt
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
  dispose(){geo.dispose();material.dispose()}
 }
}
