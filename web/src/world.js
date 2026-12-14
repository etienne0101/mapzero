import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import {outline,project,X,Y} from './land'
import {json} from './tiles'
export async function globe(onPick,onZoom,onCamp){
 const style=await json(import.meta.env.VITE_MAPTILER_STYLE)
 const keep=['Background','Glacier','Scrub','Wood','Forest','Grass','Sand','Hillshade','Contour','Contour index','Waterway','Waterway intermittent','Water','Water intermittent','Reef']
 style.layers=style.layers.filter(l=>keep.includes(l.id))
 for(const l of style.layers){
  if(l.id==='Background')l.paint['background-color']='#bdb996'
  if(l.id==='Water')l.paint['fill-color']=['interpolate',['linear'],['zoom'],1,'#12364d',7,'#28627a',13,'#478595']
  if(l.id==='Hillshade')Object.assign(l.paint,{'hillshade-shadow-color':'#243934','hillshade-highlight-color':'#fff3d5','hillshade-exaggeration':.56})
  if(['Forest','Wood'].includes(l.id))l.paint['fill-color']='#68835b'
 }
 delete style.sprite
 delete style.glyphs
 delete style.terrain
 delete style.sources.maptiler_attribution
 delete style.sources.landform
 delete style.sources['ocean-rgb']
 style.projection={type:'globe'}
 style.sky={'atmosphere-blend':['interpolate',['linear'],['zoom'],0,1,5,0],'sky-color':'#0b2136','horizon-color':'#98cce2','fog-color':'#d3dfd4','horizon-fog-blend':.35,'fog-ground-blend':.18}
 style.sources.elevation={...style.sources.terrain_rgb}
 let opening=1.3
 const map=new maplibregl.Map({container:'map',style,center:[11,35],zoom:opening,minZoom:0,maxZoom:16,maxPitch:68,pitch:0,bearing:0,attributionControl:false,pixelRatio:Math.min(devicePixelRatio,1.6)})
 map.addControl(new maplibregl.AttributionControl({compact:true,}))
 map.addControl(new maplibregl.NavigationControl({visualizePitch:true}),'bottom-right')
 map.setPadding({left:innerWidth>760?335:0,top:55,right:0,bottom:0})
 // Estimate the projected limb along an eastward great circle. This
 // follows MapLibre's camera, including its padding, without private APIs.
 const halo=document.createElement('div')
 halo.className='halo'
 map.getCanvasContainer().append(halo)
 function orbital(){
  const z=map.getZoom()
  if(z>=3.6||map.getPitch()>2){halo.hidden=true;return 0}
  const center=map.getCenter(),pt=map.project(center),lat=center.lat*Math.PI/180
  let r=0
  for(let a=.65;a<=1.58;a+=.04){
   const lon=center.lng+Math.atan2(Math.sin(a),Math.cos(lat)*Math.cos(a))*180/Math.PI
   const pole=Math.asin(Math.sin(lat)*Math.cos(a))*180/Math.PI
   const p=map.project([lon,pole])
   r=Math.max(r,Math.hypot(p.x-pt.x,p.y-pt.y))
  }
  halo.hidden=false
  Object.assign(halo.style,{left:pt.x+'px',top:pt.y+'px',width:r*2+'px',height:r*2+'px',opacity:Math.min(1,3.6-z)})
  return r
 }
 function frame(){
  const w=innerWidth>760?innerWidth-355:innerWidth-26
  const target=Math.min(innerHeight-153,w)*.45
  map.setPadding({left:innerWidth>760?335:0,top:innerWidth>760?80:0,right:0,bottom:innerWidth>760?0:120})
  if(map.getZoom()>2.1||map.getPitch()||!map.getContainer().clientWidth)return
  for(let j=0;j<3;j++){
   const r=orbital()
   if(!r)break
   opening=Math.max(0,Math.min(2.05,map.getZoom()+Math.log2(target/r)*.8))
   map.setZoom(opening)
  }
 }
 map.on('move',orbital)
 map.on('resize',frame)
 let old=[],active=false,settlements=[],roads=[],shipping=[]
 const click=e=>{
  if(map.getZoom()<10.5){map.flyTo({center:e.lngLat,zoom:Math.min(map.getZoom()+4.5,12),duration:1250});return}
  onPick(e.lngLat.wrap().toArray(),style)
 }
 map.on('click',click)
 map.on('zoomend',()=>{
  onZoom(map.getZoom())
  if(active&&map.getZoom()>8&&!map.getTerrain())map.setTerrain({source:'elevation',exaggeration:1})
  if(active&&map.getZoom()<7&&map.getTerrain())map.setTerrain(null)
 })
 map.on('error',e=>{if(e.error?.status===403||e.error?.status===401)onZoom(-1)})
 const empty={type:'FeatureCollection',features:[]}
 map.once('load',()=>{
  active=true
  frame()
  map.addSource('links',{type:'geojson',data:empty})
  for(const [id,width,color] of [['bed',6,'#633f29'],['lane',3,'#ffdb91']])
   map.addLayer({id,type:'line',source:'links',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':color,'line-width':['interpolate',['linear'],['zoom'],6,1,13,width]}})
  map.addSource('sailing',{type:'geojson',data:empty})
  map.addLayer({id:'channel',type:'line',source:'sailing',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#9af2eb','line-width':3,'line-dasharray':[2,1.6]}})
  map.addSource('settled',{type:'geojson',data:empty})
  map.addLayer({id:'holdings',type:'line',source:'settled',minzoom:8,paint:{'line-color':'#ffdf9d','line-width':2.3}})
  borders()
  map.addSource('boundary',{type:'geojson',data:empty})
  map.addLayer({id:'claim',type:'fill',source:'boundary',filter:['==','$type','Polygon'],paint:{'fill-color':'#f5d989','fill-opacity':.27,'fill-antialias':false}})
  map.addLayer({id:'line',type:'line',source:'boundary',filter:['==','$type','LineString'],paint:{'line-color':'#fff1ad','line-width':2.5}})
  map.addLayer({id:'bridge',type:'line',source:'boundary',filter:['has','bridge'],paint:{'line-color':'#783b22','line-width':5}})
 })
 function show(site,center){
  const src=map.getSource('boundary')
  if(!src){map.once('load',()=>show(site,center));return}
  if(!site)return src.setData(empty)
  const rings=outline(site,center)
  const features=rings.map(r=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:r}}))
  features.push({type:'Feature',properties:{},geometry:{type:'MultiPolygon',coordinates:rings.map(r=>[r])}})
  for(const b of site.bridges)features.push({type:'Feature',properties:{bridge:true},geometry:{type:'LineString',coordinates:b.map(i=>project(center,X(i),Y(i)))}})
  src.setData({type:'FeatureCollection',features})
 }
 function borders(){
  map.getSource('sailing')?.setData({type:'FeatureCollection',features:shipping.filter(r=>r.path).map(r=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:r.path}}))})
  map.getSource('links')?.setData({type:'FeatureCollection',features:roads.map(r=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:r.path}}))})
  map.getSource('settled')?.setData({type:'FeatureCollection',features:settlements.map(c=>({
   type:'Feature',properties:{},geometry:{type:'MultiLineString',coordinates:outline(c.site,c.center)}
  }))})
 }
 function pins(camps,paths=roads,lines=shipping){
  shipping=lines
  roads=paths
  settlements=camps
  borders()
  old.forEach(m=>m.remove())
  old=camps.map((c,i)=>{
   const el=document.createElement('button')
   el.textContent='◆ '+c.name;el.className='pin'
   el.onclick=e=>{e.stopPropagation();onCamp(i)}
   return new maplibregl.Marker({element:el}).setLngLat(project(c.center,X(c.site.anchor),Y(c.site.anchor))).addTo(map)
  })
 }
 return {map,pins,show,style,get opening(){return opening}}
}
