import * as T from 'three'
import {N,M,X,Y,dirs} from './land.js'
import {raster} from './mesh.js'

// Smooth a survey without erasing narrow rivers or isolated dry islands.
// The second channel distinguishes breakers from river banks.
export function shoreline(water,coast){
 const data=new Uint8Array(N*N*2)
 const weights=[1,4,6,4,1]
 for(let i=0;i<water.length;i++){
  let sum=0,sea=0
  for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){
   const j=raster(X(i)+a,Y(i)+b),weight=weights[a+2]*weights[b+2]
   if(water[j])sum+=weight
   if(coast?.[j]===0)sea+=weight
  }
  const wet=sum/256
  data[i*2]=Math.round(255*(water[i]?Math.max(.61,wet):Math.min(.39,wet)))
  data[i*2+1]=Math.min(255,sea)
 }
 const map=new T.DataTexture(data,N,N,T.RGFormat)
 map.magFilter=map.minFilter=T.LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
 return map
}

export function shoreRock(scape,camp,r,rand){
 if(scape.coast[r]!==1||Math.max(Math.abs(X(r)),Math.abs(Y(r)))>=M)return
 const {h}=camp.field
 const d=dirs.find(d=>scape.coast[r+d]===0)
 if(!d)return
 const cliff=(Math.max(h[r],h[r-d])-h[r+d])/12.5
 const breton=/^FR-(22|29|35|56)$/.test(camp.code)
 if(cliff<.54&&(!breton||rand(r+11)>.19))return
 const dx=X(r+d)-X(r),dz=Y(r+d)-Y(r)
 return {rock:true,x:X(r)+dx*.44,z:Y(r)+dz*.44,angle:Math.atan2(dx,dz),
  seed:r,cliff:cliff>=.54?cliff:0,breton}
}

export function granite(emit,p,sample,rand){
 const {x,z,angle,seed,cliff}=p
 const rose=p.breton&&rand(Math.floor(x/6)+23*Math.floor(z/7))<.34
 const colors=rose?[0xb77f71,0xcd9983,0x9e756a,0xe2b39a]:[0xa39f98,0x878b89,0xd1ccc1,0x73797b]
 const u=Math.sin(angle),v=Math.cos(angle)
 const height=sample(x,z)
 const water=sample(x+u*.62,z+v*.62)
 const color=k=>colors[Math.floor(rand(seed+k)*4)]
 const w=cliff?1.56:.32+rand(seed+4)*.52
 const h=cliff?Math.max(.47,cliff*.89):w*(.32+.36*rand(seed+21))
 const bottom=cliff?water-.21:height-h*.41
 emit(5,x,bottom,z,w,h+.125,w*.76,color(6),angle,0,'far')
 for(let k=0;k<(cliff?5:3);k++){
  const a=k===0?0:rand(seed+k)*w-w/2,b=k===0?(cliff?-.18:0):.08+rand(seed+17+k)*.33
  const width=k===0?w:w*(.21+.26*rand(seed+k+34))
  const tall=k===0?h:h*(.25+.63*rand(seed+54+k))
  const px=x+a*v+b*u,pz=z-a*u+b*v
  const base=cliff?bottom:sample(px,pz)-tall*.4
  const shape=!cliff&&rand(seed+k+20)<.43?2:12+(seed+k)%3
  emit(shape,px,base,pz,width,tall+(cliff?.22:0),width*.83,color(k+6),angle+rand(seed+k+3)*.55,rand(seed+88+k)*.22-.11,'near')
 }
}

// Reuse just the terrain triangles under the surf. Depth testing against
// the cached town hides waves behind the pier, rocks and passing vessels.
export function breakers(overlay,grid,sample,paint){
 const {coast,shore}=paint,vertices=[]
 if(!coast?.includes(0)||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const sites=[]
 for(const l of grid.lots){
  if(coast[l.r]>1||Math.abs(l.x)>M||Math.abs(l.z)>M)continue
  const corners=[...l.corners,l]
  if(!corners.some(p=>shore.image.data[2*raster(p.x,p.z)]<255))continue
  sites.push(l)
  for(let k=0;k<4;k++)for(const p of [l,l.corners[(k+1)%4],l.corners[k]])
   vertices.push(p.x,sample(p.x,p.z)+.008,p.z)
 }
 if(!sites.length)return
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 const phase={value:0}
 const mat=new T.ShaderMaterial({
  transparent:true,depthWrite:false,
  uniforms:{shore:{value:shore},phase,night:paint.night},
  vertexShader:`varying vec2 st;
   void main(){st=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D shore;
   uniform float phase,night;
   varying vec2 st;
   void main(){
    vec2 shoreData=texture2D(shore,st/145.+.5).rg;
    vec2 uv=st/145.+.5;
    vec2 stepUV=vec2(.74/145.,0.);
    float d=shoreData.r*.44+.14*(texture2D(shore,uv+stepUV).r+texture2D(shore,uv-stepUV).r+
      texture2D(shore,uv+stepUV.yx).r+texture2D(shore,uv-stepUV.yx).r);
    float swell=sin(st.x*1.3+st.y*.83+phase*.72)+sin(st.y*2.23-st.x*.51);
    float t=fract(phase*.173+swell*.043);
    float crest=.897-.39*t+.008*sin(dot(st,vec2(13.,9.))+phase);
    float wave=1.-smoothstep(.006,.031,abs(d-crest));
    float wake=1.-smoothstep(.0,.064,abs(d-crest-.046));
    float foam=(wave+.29*wake)*sin(t*3.14159)*smoothstep(-1.,1.5,swell);
    gl_FragColor=vec4(vec3(.89,.976,.932)*(1.-.78*night),foam*.49*smoothstep(.31,.58,shoreData.g));
    #include <colorspace_fragment>
   }`
 })
 const mesh=new T.Mesh(geo,mat)
 overlay.add(mesh)
 const point=new T.Vector3()
 return {
  update(camera){
   mesh.visible=camera.zoom>.31&&sites.some(p=>{
    point.set(p.x,sample(p.x,p.z),p.z).project(camera)
    return Math.abs(point.x)<1.13&&Math.abs(point.y)<1.13
   })
   return mesh.visible
  },
  step(t){phase.value=t*.001},
  dispose(){geo.dispose();mat.dispose()}
 }
}
