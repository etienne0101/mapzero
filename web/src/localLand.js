import {N,ids,X,Y} from './land.js'
import regions from './localRegions.json' with {type:'json'}
import {options,styles} from './styles.js'

export function generateLand(code,relief,coast,seed){
 const h=new Float32Array(N*N),water=new Uint8Array(N*N),cover=water.slice(),ground=water.slice()
 const phase=seed*6.283,bay=[]
 for(const i of ids){
  const x=X(i),y=Y(i)
  const bend=Math.sin(.11*y+phase)*3+Math.sin(.27*y+phase)*1.2
  const shore=coast===0?100:coast===1?12+bend-x:17+bend-x-10*Math.cos(y*.095)
  if(x===0&&coast)bay.push(shore)
  const ridge=Math.sin(.044*x+phase)*Math.sin(.058*y)+.45*Math.cos(.09*x-.05*y+phase)
  const height=[1.4,9,21][relief]*(1.55+ridge)
  h[i]=coast===0?height+30:shore<=0?0:1+height*(1-Math.exp(-shore/32))
  if(shore<=0){water[i]=1;ground[i]=9;continue}
  const wood=Math.cos(.23*x+.07*y+phase)+Math.cos(.14*y-.15*x)+.35*Math.sin(x*.6-y*.38)
  ground[i]=shore<2.5?3:wood>1.25?1:ridge>1.23&&relief===2?2:6
  cover[i]=ground[i]===6?0:ground[i]
 }
 return {field:{h,water,cover,ground,bay:coast?bay:undefined},center:regions[code],code,generated:true}
}

const labels={
 'FR-22':'Côtes-d’Armor','FR-29':'Finistère','FR-35':'Ille-et-Vilaine','FR-56':'Morbihan',
 'FR-75':'Paris','FR-2A':'Corse-du-Sud','FR-2B':'Haute-Corse','CA-QC':'Québec','CA-ON':'Ontario'
}
export function terrainPicker(root,language,onCreate){
 const en=language==='en',names=new Intl.DisplayNames([language],{type:'region'})
 const countries=Array.from(new Set(Object.keys(regions).map(id=>id.split('-')[0])))
 countries.sort((a,b)=>names.of(a).localeCompare(names.of(b),language))
 const picker=document.createElement('div')
 picker.className='terrain-picker'
 picker.innerHTML='<canvas width="'+N+'" height="'+N+'"></canvas>'
 root.prepend(picker)
 function select(label){
  const wrap=document.createElement('label'),input=document.createElement('select')
  wrap.textContent=label;wrap.append(input);picker.append(wrap)
  return input
 }
 const country=select(en?'Country':'Pays'),region=select(en?'Region':'Région'),style=select('Architecture')
 const relief=select(en?'Terrain':'Relief'),coast=select(en?'Sea':'Mer')
 for(const id of countries)country.add(new Option(names.of(id),id))
 country.value='FR'
 for(const [i,name] of (en?['Plain','Rolling hills','Highlands']:['Plaine','Collines','Hauts plateaux']).entries())relief.add(new Option(name,i))
 for(const [i,name] of (en?['Inland','Coast','Bay']:['Intérieur','Côte','Baie']).entries())coast.add(new Option(name,i))
 coast.value='2';relief.value='1'
 const seed=Math.random()
 let land
 function preview(){
  land=generateLand(region.value,+relief.value,+coast.value,seed)
  const ctx=picker.querySelector('canvas').getContext('2d')
  const pixels=ctx.createImageData(N,N)
  for(const i of ids){
   const level=land.field.h[i],g=land.field.ground[i]
   pixels.data.set(g===9?[42,111,139,255]:g===3?[230,209,151,255]:g===1?[67,123,92,255]:[141+level,168+level*.5,100+level,255],i*4)
  }
  ctx.putImageData(pixels,0,0)
 }
 function setRegion(){
  const id=region.value
  style.value=options(id,regions[id][1])[0]
  preview()
 }
 function setCountry(){
  region.replaceChildren()
  for(const [id,[,lat]] of Object.entries(regions))if(id.split('-')[0]===country.value){
   region.add(new Option((labels[id]||id)+' · '+styles[options(id,lat)[0]].name,id))
  }
  if(country.value==='FR')region.value='FR-29'
  region.parentElement.hidden=region.length===1
  setRegion()
 }
 for(const [id,item] of Object.entries(styles))style.add(new Option(item.name,id))
 country.onchange=setCountry;region.onchange=setRegion
 coast.onchange=relief.onchange=preview
 setCountry()
 root.querySelector('[data-create]').onclick=()=>onCreate({...land,style:style.value})
}
