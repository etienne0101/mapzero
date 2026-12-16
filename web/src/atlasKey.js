// A personal key must work independently of the publisher's custom style.
export const keySlot='mapzero.maptiler.public'
export function personalStyle(key){
 const url=id=>'https://api.maptiler.com/tiles/'+id+'/tiles.json?key='+encodeURIComponent(key)
 const source='maptiler_planet_v4'
 return {
  version:8,
  sources:{
   terrain_rgb:{type:'raster-dem',url:url('terrain-rgb-v2'),encoding:'mapbox'},
   [source]:{type:'vector',url:url('v4')}
  },
  layers:[
   {id:'Background',type:'background',paint:{}},
   {id:'Wood',type:'fill',source,'source-layer':'landcover',filter:['==','class','wood'],paint:{}},
   {id:'Hillshade',type:'hillshade',source:'terrain_rgb',paint:{}},
   {id:'Water',type:'fill',source,'source-layer':'water',paint:{}},
   {id:'Waterway',type:'line',source,'source-layer':'waterway',minzoom:8,paint:{'line-color':'#478595'}}
  ]
 }
}
