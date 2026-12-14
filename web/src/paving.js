import {N,dirs} from './land.js'
import {square} from './squares.js'
import {ornaments} from './ornaments.js'
import * as T from 'three'
import {roads} from './streets.js'
import {streetMask,hasEdge} from './lines.js'

export function paving(camp,material,grid,desert=false,waterColor=0x458997){
 const water=camp.field.water
 const shore=new T.DataTexture(Uint8Array.from(water,(v,i)=>Math.round(255*(.6*v+.1*dirs.reduce((n,d)=>n+(water[i+d]||0),0)))),N,N,T.RedFormat)
 shore.magFilter=shore.minFilter=T.LinearFilter;shore.unpackAlignment=1;shore.needsUpdate=true
 const rows=Math.ceil(grid.lots.length/256)
 const pixels=new Uint8Array(256*rows*4)
 const texture=new T.DataTexture(pixels,256,rows)
 const hover=new T.Vector4(-1,-1,-1,-1),tint=new T.Color(),cursor=new T.Vector3(0,0,0)
 const saved=new Uint8Array(pixels.length)
 // Kind of the street beyond each arm (one channel per neighbour), so two
 // different streets blend into each other instead of meeting on a hard seam.
 const linkPixels=new Uint8Array(256*rows*4),linkSaved=new Uint8Array(linkPixels.length)
 const links=new T.DataTexture(linkPixels,256,rows)
 const kindOf=(cells,j)=>{const q=cells[j];return q?.porch!=null?2:roads.indexOf(q?.id)+1}
 const counts=new Uint8Array(rows*256)
 const volume=new T.DataTexture(counts,256,rows,T.RedFormat)
 volume.needsUpdate=true
 function density(flow){
  counts.fill(0)
  if(flow){
   let peak=6
   for(const {foot,carts} of flow.values())peak=Math.max(peak,foot+2*carts)
   for(const [i,{foot,carts}] of flow)counts[i]=Math.round(255*Math.sqrt((foot+2*carts)/peak))
  }
  volume.needsUpdate=true
 }
 let showing=false
 let groundUse=camp.cells
 function repaint(patch=null,base=groundUse){
  if(!patch)groundUse=base
  const cells=patch?Object.assign(Object.create(groundUse),patch):groundUse
  const junctions=new Set(),affected=new Set()
  if(patch){pixels.set(saved);linkPixels.set(linkSaved)}
  for(const key of Object.keys(cells)){
   const i=+key
   affected.add(i)
   if(cells[i].id!=='boulevard')continue
   for(const v of grid.lots[i].corners){
    if(v.edges.filter(e=>hasEdge(cells,e,'boulevard')).length>=2)junctions.add(v)
    for(const j of v.faces)affected.add(j)
   }
  }
  if(patch)for(const i of [...affected])for(const j of grid.lots[i]?.neighbors??[])if(j!=null&&j>=0)affected.add(j)
  const update=patch?affected:grid.lots.keys()
  for(const i of update){
   const lot=grid.lots[i],p=cells[i],k=4*i,type=p?.porch!=null?2:roads.indexOf(p?.id)+1
   const bends=lot.corners.reduce((m,v,j)=>m+(junctions.has(v)?1<<j:0),0)
   pixels[k]=type||(!p&&lot.open&&bends?6:0)
   pixels[k+1]=p?.porch!=null?(p.porch?10:5):type?streetMask(grid,cells,i)+(square(grid,cells,i)?128:0):0
   pixels[k+2]=(p?.edges||0)+16*bends
   pixels[k+3]=Number(lot.open)+(patch&&(patch[i]||pixels[k]!==saved[k])?4:0)
   for(let a=0;a<4;a++){const j=lot.neighbors[a];linkPixels[k+a]=j!=null&&j>=0?kindOf(cells,j):0}
  }
  if(!patch){saved.set(pixels);linkSaved.set(linkPixels)}
  links.needsUpdate=true
  showing=!!patch
  texture.needsUpdate=true
 }
 function mark(lots){
  pixels.set(saved)
  for(const i of lots)pixels[4*i+3]+=2
  showing=texture.needsUpdate=true
 }
 function clear(){
  if(showing){pixels.set(saved);texture.needsUpdate=true;showing=false}
 }
 material.onBeforeCompile=shader=>{
  shader.uniforms.shore={value:shore};shader.uniforms.seaColor={value:new T.Color(waterColor)}
  shader.uniforms.volume={value:volume}
  shader.uniforms.lots={value:texture};shader.uniforms.links={value:links};shader.uniforms.hoverLots={value:hover};shader.uniforms.hoverColor={value:tint};shader.uniforms.cursor={value:cursor}
  shader.vertexShader='attribute float lotIndex; varying float plot; varying vec2 parcel; varying vec3 worldPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    plot=lotIndex; parcel=uv-.5; worldPoint=position;`)
  shader.fragmentShader=`
   varying float plot; varying vec2 parcel;
   varying vec3 worldPoint;
   
   uniform vec3 seaColor;
   uniform sampler2D shore;
   uniform sampler2D lots;
   uniform sampler2D links;
   uniform sampler2D volume;
   uniform vec4 hoverLots;
   uniform vec3 hoverColor;
   uniform vec3 cursor;
   float hashLot(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
   }
   vec3 pavement(vec2 p,vec2 scale,vec3 base,float fade){
    vec2 s=p*scale;
    s.x+=.5*mod(floor(s.y),2.);
    float stone=hashLot(floor(s));
    vec2 edge=abs(fract(s)-.5);
    float mortar=smoothstep(.421,.492,max(edge.x,edge.y));
    return base*(1.+fade*((stone-.5)*.23-.26*mortar+.08*(fract(s.y)-.5)));
   }
   // Kinds 1–4: dirt path, pedestrian street, Roman road, tree-lined avenue.
   float roadWidth(int kind){return kind<=2?.25:.48;}
   vec3 road(int kind,vec2 p,float d,float nearView,float grain){
    vec3 col;
    if(kind==1){
     d+=grain*.022+.009*sin(p.x*23.+p.y*17.);
     col=vec3(.49,.304,.148)*(1.+grain*.24);
     col*=.89+.17*smoothstep(.012,.036,abs(d-.129));
     col=mix(col,vec3(.28,.206,.084),smoothstep(.18,.27,d));
    }else if(kind==2){
     // Light grey herringbone, same stone as the Roman road but paler.
     vec2 brick=mat2(.707,.707,-.707,.707)*p;
     col=pavement(brick,vec2(10.,20.),vec3(.5,.457,.392),nearView);
     if(d>.197)col=pavement(p,vec2(9.),vec3(.6,.56,.49),nearView);
    }else if(kind==3){
     col=pavement(p,vec2(6.,9.),vec3(.39,.35,.29),nearView);
     if(d>.35)col=pavement(p,vec2(8.),vec3(.68,.58,.425),nearView);
     if(abs(d-.35)<.015||abs(d-.45)<.012)col*=.56;
    }else{
     col=pavement(p,vec2(11.,16.),vec3(.63,.48,.282),nearView*.46);
     if(d>.296)col=vec3(.205,.294,.08);
     if(abs(d-.296)<.023||d>.441)col=vec3(.57,.465,.30);
    }
    return col;
   }
   float arm(vec2 p,int mask){
    float d=length(p);
    if((mask & 1)!=0 && p.x>0.)d=min(d,abs(p.y));
    if((mask & 2)!=0 && p.y>0.)d=min(d,abs(p.x));
    if((mask & 4)!=0 && p.x<0.)d=min(d,abs(p.y));
    if((mask & 8)!=0 && p.y<0.)d=min(d,abs(p.x));
    return d;
   }
  `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 p=parcel;
    int cellId=int(plot+.5);
    ivec4 dataLot=ivec4(texelFetch(lots,ivec2(cellId%256,cellId/256),0)*255.+.5);
    float nearView=1.-smoothstep(.022,.092,length(fwidth(parcel)));
    float grain=(hashLot(floor(worldPoint.xz*52.))-.5)*(1.-smoothstep(.005,.024,length(fwidth(worldPoint.xz))));
    float edge=max(abs(p.x),abs(p.y));
    if(dataLot.w==1) diffuseColor.rgb*=1.+.15*grain*nearView;
    ${desert?`if(dataLot.w==1 && nearView>0. && diffuseColor.r>diffuseColor.g){
     vec2 q=worldPoint.xz;
     float ripple=dot(q,vec2(13.,26.))+3.*sin(q.x*2.3+q.y)+sin(q.y*3.);
     diffuseColor.rgb*=1.+.036*sin(ripple)*nearView;
    }`:''}
    float wet=texture2D(shore,worldPoint.xz/145.+.5).r;
    if(wet>.005){
     vec2 st=worldPoint.xz;
     float tide=wet+.035*sin(st.x*2.1+st.y*1.7)+.022*sin(st.y*3.7-st.x);
     float aa=min(.16,fwidth(tide)*.48);
     vec3 sand=mix(diffuseColor.rgb,vec3(.59,.444,.267),.77+.08*grain);
     vec3 shallow=mix(vec3(.195,.42,.32),seaColor,smoothstep(.45,.94,tide));
     diffuseColor.rgb=mix(diffuseColor.rgb,sand,smoothstep(.012,.32,tide));
     diffuseColor.rgb=mix(diffuseColor.rgb,shallow,smoothstep(.41-aa,.55+aa,tide));
    }
    vec3 naturalGround=diffuseColor.rgb;
    int kind=dataLot.x;
    if(kind>0){
     float d=arm(p,dataLot.y);
     float w=kind<=2?.25:.48;
     vec3 col;
     if((dataLot.y&128)!=0){
      d=0.;
      if(kind==2)col=pavement(mat2(.707,.707,-.707,.707)*parcel,vec2(10.,20.),vec3(.5,.457,.392),nearView);
      else if(kind==3)col=pavement(parcel,vec2(6.,9.),vec3(.39,.35,.29),nearView);
      else col=pavement(parcel,vec2(11.,16.),vec3(.63,.48,.282),nearView*.55);
     }else if(kind<=4){
      col=road(kind,p,d,nearView,grain);
      // Along an arm that runs into another kind of street, ease width and
      // paving halfway towards it: both lots meet on the same blend.
      ivec4 next=ivec4(texelFetch(links,ivec2(cellId%256,cellId/256),0)*255.+.5);
      vec4 along=vec4(p.x,p.y,-p.x,-p.y);
      for(int a=0;a<4;a++){
       int n=next[a];
       if((dataLot.y&(1<<a))==0||n<1||n>4||n==kind)continue;
       float t=.5*smoothstep(.04,.5,along[a]);
       if(t<=0.)continue;
       col=mix(col,road(n,p,d,nearView,grain),t);
       w=mix(w,roadWidth(n),t);
      }
     }else{
      float lane=2.;
      int sides=dataLot.z & 15;
      if((sides&1)!=0)lane=min(lane,.5-p.x);
      if((sides&2)!=0)lane=min(lane,.5-p.y);
      if((sides&4)!=0)lane=min(lane,.5+p.x);
      if((sides&8)!=0)lane=min(lane,.5+p.y);
      float bend=2.;
      if((dataLot.z&16)!=0)bend=min(bend,length(p+vec2(.5)));
      if((dataLot.z&32)!=0)bend=min(bend,length(p-vec2(.5,-.5)));
      if((dataLot.z&64)!=0)bend=min(bend,length(p-vec2(.5)));
      if((dataLot.z&128)!=0)bend=min(bend,length(p-vec2(-.5,.5)));
      lane=min(lane,bend);
      if(kind==6){d=lane;w=.97;}else d=0.;
      if(arm(p,dataLot.y)<.3&&lane>.53&&kind==5)lane=min(lane,.55+arm(p,dataLot.y)*.59);
      col=pavement(parcel,vec2(9.,14.),vec3(.32,.286,.237),nearView);
      if(lane<.157)col=vec3(.24,.334,.098);
      if(lane>.728)col=pavement(parcel,vec2(6.),vec3(.665,.522,.359),nearView);
      if(abs(lane-.16)<.028||abs(lane-.723)<.023)col=vec3(.775,.676,.475);

     }
     float load=texelFetch(volume,ivec2(cellId%256,cellId/256),0).r;
     if(load>0.){
      vec3 ramp=mix(vec3(.03,.61,.58),vec3(1.,.63,.07),smoothstep(.15,.62,load));
      col=mix(col,mix(ramp,vec3(.90,.065,.024),smoothstep(.62,1.,load)),.8);
     }
     diffuseColor.rgb=mix(diffuseColor.rgb,col*(1.+grain*.088*nearView),1.-smoothstep(w-.012,w+.012,d));
    }
    if(dataLot.w>=4)diffuseColor.rgb=mix(naturalGround,mix(diffuseColor.rgb,hoverColor,.18),.73);
    else if(dataLot.w>=2)diffuseColor.rgb=mix(diffuseColor.rgb,hoverColor,.39+.33*smoothstep(.455,.5,edge));
    // Grid lines around the pointer: about 64 parcels, fading to nothing.
    if(cursor.z>0.){
     float reach=1.-smoothstep(2.3,4.7,length(worldPoint.xz-cursor.xy));
     float px=max(fwidth(edge),1e-4);
     float line=1.-smoothstep(px*.6,px*1.8,.5-edge);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.95,.8),.62*reach*line*cursor.z);
    }
    if(any(lessThan(abs(vec4(plot)-hoverLots),vec4(.25))))
      diffuseColor.rgb=mix(diffuseColor.rgb,hoverColor,.38+.52*smoothstep(.46,.49,edge));
  `)
 }
 return {texture,hover,tint,cursor,repaint,clear,mark,density,dispose(){shore.dispose();texture.dispose();volume.dispose()}}
}

// Two RGBA texels describe the four shared corners of each plot.
// Apply the same bilinear map to details, walls and their shadow casters.
export function warpInstances(mat,depth,grid,ghost,lots){
 const rows=Math.ceil(grid.lots.length/256)
 const corners=new Float32Array(rows*256*8)
 for(const l of grid.lots)l.corners.forEach((v,j)=>{
  corners[8*l.i+2*j]=v.x;corners[8*l.i+2*j+1]=v.z
 })
 const masonry=mat.clone(),glazing=mat.clone()
 let sheet
 const delta=new T.DataTexture(corners,512,rows,T.RGBAFormat,T.FloatType)
 delta.needsUpdate=true
 for(const m of [mat,depth,ghost,masonry,glazing])m.onBeforeCompile=shader=>{
  shader.uniforms.warpMap={value:delta}
  shader.uniforms.landUse={value:lots}
  shader.vertexShader='uniform sampler2D landUse; uniform sampler2D warpMap; attribute float lotIndex;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   // Negative indices below -1 refer to vegetation in world space.
   if(lotIndex < -1.5 && lotIndex > -50000.){
    int treeLot=int(-lotIndex-1.5);
    if(texelFetch(landUse,ivec2(treeLot%256,treeLot/256),0).a>1.5/255.)transformed=vec3(0.);
   }
   if(lotIndex>=0.){
    int iLot=int(lotIndex+.5);
    ivec2 keyLot=ivec2(2*(iLot%256),iLot/256);
    vec4 ab=texelFetch(warpMap,keyLot,0);
    vec4 cd=texelFetch(warpMap,keyLot+ivec2(1,0),0);
    vec2 p=(instanceMatrix*vec4(transformed,1.)).xz;
    vec2 f=p+.5;
    vec2 shift=mix(mix(ab.xy,ab.zw,f.x),mix(cd.zw,cd.xy,f.x),f.y)-p;
    transformed+=inverse(mat3(instanceMatrix))*vec3(shift.x,0.,shift.y);
   }
  `)
  if(m===glazing){
   shader.vertexShader='varying vec2 sash; varying float finish;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n sash=uv; finish=length(instanceMatrix[2].xyz);')
   shader.fragmentShader='varying vec2 sash; varying float finish;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 fw=max(fwidth(sash),vec2(.001));
    if(finish>.5){
     vec2 scale=vec2(finish>3.5?4.:7.,finish<1.5?5.:7.);
     vec2 row=sash*scale;
     row.x+=.5*mod(floor(row.y),2.);
     vec2 edge=abs(fract(row)-.5);
     vec2 pixel=fw*scale;
     vec2 grout=smoothstep(vec2(.462)-pixel*.5,vec2(.5)+pixel*.5,edge);
     float seam=max(grout.y,finish>2.5?grout.x:0.);
     float fleck=fract(dot(floor(row),vec2(finish>2.5?.71:0.,.347)));
     diffuseColor.rgb*=1.+(1.-smoothstep(.12,.56,pixel.y))*(.078*(fleck-.5)-.32*seam);
    }else{
    vec2 q=abs(sash-.5);
    float rim=max(smoothstep(.39-fw.x*.5,.39+fw.x*.5,q.x),smoothstep(.422-fw.y*.5,.422+fw.y*.5,q.y));
    float bars=1.-smoothstep(.025-fw.x*.5,.025+fw.x*.5,q.x);
    bars=max(bars,1.-smoothstep(.017-fw.y*.5,.017+fw.y*.5,abs(q.y-.14)));
    vec3 glass=mix(vec3(.019,.044,.056),vec3(.138,.26,.308),sash.y*sash.y);
    glass+=.046*smoothstep(.66,.69,sash.x*.56+sash.y)*(1.-smoothstep(.74,.76,sash.x*.56+sash.y));
    diffuseColor.rgb=mix(glass,diffuseColor.rgb,max(rim,bars*.77*(1.-smoothstep(.09,.26,fw.x))));
    }
   `)
   return
  }
  if(m!==masonry)return
  sheet??=ornaments()
  shader.uniforms.ornament={value:sheet}
  // Only the large faces of stone buildings need masonry. UVs are
  // derived from the instance dimensions, with no extra draw calls.
  shader.vertexShader='varying vec3 ashlar;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   ashlar=vec3(0.);
   if(lotIndex <= -50000.){
    float tile=-lotIndex-50000.;
    vec2 side=abs(normal.x)>.8?position.zy:position.xy;
    vec2 local=normal.y>.8?position.xz:side;
    ashlar=vec3((vec2(mod(tile,4.),2.-floor(tile*.25))+.5+local*.91)/vec2(4.,3.),2.);
   }else if(lotIndex == -1.375){
    vec3 pt=(instanceMatrix*vec4(position,1.)).xyz;
    ashlar=vec3(pt.x+pt.z,pt.y,-1.);
   }else if(lotIndex == -1.25){
    vec3 local=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    ashlar=vec3(abs(normal.y)>.8?local.xz:(abs(normal.x)>.8?local.zy:local.xy),1.);
   }`)
  shader.fragmentShader='uniform sampler2D ornament; varying vec3 ashlar;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(ashlar.z<-.5){
    vec2 slates=ashlar.xy*vec2(6.,10.);
    float pixel=length(fwidth(slates));
    float fade=1.-smoothstep(.12,.39,pixel);
    slates.x+=floor(slates.y)*.5;
    vec2 joint=abs(fract(slates)-.5);
    float lip=smoothstep(.38-.5*pixel,.49+.5*pixel,joint.y);
    diffuseColor.rgb*=1.+fade*(.17*fract(slates.y)-.24*lip-.11*smoothstep(.39,.5,joint.x));
   }else if(ashlar.z>1.5){
    vec2 px=fwidth(ashlar.xy)*vec2(512.,384.);
    vec3 panel=texture2D(ornament,ashlar.xy).rgb;
    diffuseColor.rgb=mix(panel,diffuseColor.rgb,smoothstep(9.,31.,max(px.x,px.y)));
   }else if(ashlar.z>.5){
    vec2 stoneUV=ashlar.xy*vec2(6.,13.);
    float pixel=length(fwidth(stoneUV));
    float fade=1.-smoothstep(.08,.32,pixel);
    stoneUV.x+=.5*mod(floor(stoneUV.y),2.);
    vec2 joints=abs(fract(stoneUV)-.5);
    float line=smoothstep(.435-pixel*.46,.50+pixel*.46,max(joints.x,joints.y));
    float fleck=fract(dot(floor(stoneUV),vec2(.731,.297)));
    diffuseColor.rgb*=1.+fade*(.108*(fleck-.5)-.19*line+.05*fract(stoneUV.y));
   }`)
 }
 masonry.customProgramCacheKey=()=>'monument'
 glazing.customProgramCacheKey=()=>'sash'
 return {masonry,glazing,dispose(){delta.dispose();glazing.dispose();sheet?.dispose();masonry.dispose()}}
}
