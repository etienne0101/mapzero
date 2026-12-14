import TinyQueue from 'tinyqueue'
import {load,json} from './tiles.js'
import {N,M,C,S} from './land.js'

const unit=4096,world=8192*unit,rad=Math.PI/180
const xy=([x,y])=>[(x+180)/360*world,(1-Math.asinh(Math.tan(y*rad))/Math.PI)*world/2]
const geo=({x,y})=>[x/world*360-180,Math.atan(Math.sinh(Math.PI*(1-2*y/world)))/rad]
export function smallRoad(layer,p){
 return (layer==='road'&&['minor','service'].includes(p.class)||layer==='pathway'&&p.class==='track')
   &&!['private','no'].includes(p.access)&&p.brunnel!=='tunnel'
}
export function network(a,b){
 const start=xy(a.center),end=xy(b.center)
 if(Math.abs(start[0]-end[0])>world/2)end[0]+=Math.sign(start[0]-end[0])*world
 const scale=40075016.69*Math.cos((a.center[1]+b.center[1])/2*rad)/world
 const points=new Map(),queue=new TinyQueue([], (a,b)=>a.cost-b.cost)
 function inside(c,[u,v],x,y){
  const dx=Math.round((x-u)*scale/S),dy=Math.round((y-v)*scale/S)
  return Math.abs(dx)<M&&Math.abs(dy)<M&&c.site.mask[C+dy*N+dx]
 }
 function vertex(x,y){
  const key=y*world+x
  if(!points.has(key)){

   const p={x,y,origin:inside(a,start,x,y),edges:[],cost:Infinity,target:inside(b,end,x,y)}
   if(p.origin){p.cost=0;queue.push({p,cost:0})}
   points.set(key,p)
  }
  return points.get(key)
 }
 function add(tile,x,y,size=unit){
  for(const name of ['road','pathway']){
   const layer=tile.layers[name]
   if(!layer)continue
   for(let k=0;k<layer.length;k++){
    const f=layer.feature(k)
    if(f.type!==2||!smallRoad(name,f.properties))continue
    for(const line of f.loadGeometry()){
     let prev
     for(const pt of line){
      if(points.size>=160000)return
      const p=vertex(x*size+Math.round(pt.x*size/f.extent),y*size+Math.round(pt.y*size/f.extent))
      if(prev&&prev!==p){
       const dx=p.x-prev.x,dy=p.y-prev.y
       // Long rural segments can pass through a camp with neither end inside.
       const count=Math.ceil(Math.hypot(dx,dy)*scale/95)
       let u=prev
       for(let j=1;j<=count;j++){
        const v=j===count?p:vertex(prev.x+Math.round(dx*j/count),prev.y+Math.round(dy*j/count))
        u.edges.push(v);v.edges.push(u);u=v
       }
      }
      prev=p
     }
    }
   }
  }
 }
 function search(){
  while(queue.length){
   const {p,cost}=queue.pop()
   if(cost!==p.cost)continue
   if(p.target&&p.prev){
    const path=[]
    for(let u=p;u;u=u.prev)path.push(geo(u))
    return {path:path.reverse(),km:cost*scale/1000}
   }
   for(const v of p.edges){
    const d=cost+Math.hypot(v.x-p.x,v.y-p.y)
    if(d<v.cost){v.cost=d;v.prev=p;queue.push({p:v,cost:d})}
   }
  }
  return null
 }
 return {add,search,start,end,scale,points,insideA:(x,y)=>inside(a,start,x,y),insideB:(x,y)=>inside(b,end,x,y)}
}

// The exact network gets first refusal. When it is fragmented, allow
// transfers between its original vertices and a coarse elevation lattice.
export function connect(graph,surveys,stride){
 const {points,scale,insideA,insideB}=graph
 const grid=new Map(),queue=new TinyQueue([], (a,b)=>a.cost-b.cost)
 const key=(x,y)=>y*world+x
 const step=stride*scale
 function seed(p){
  p.prev=null;p.cost=p.origin?0:Infinity
  if(p.origin)queue.push({p,cost:0})
 }
 for(const {x,y,h,water} of surveys){
  for(let k=0;k<h.length;k++){
   if(!Number.isFinite(h[k]))continue
   const n=Math.sqrt(h.length),u=x+stride*(k%n+.5),v=y+stride*(Math.floor(k/n)+.5)
   const node={x:u,y:v,h:h[k],water:!!water[k],origin:!water[k]&&insideA(u,v),target:!water[k]&&insideB(u,v)}
   seed(node);grid.set(key(u,v),node)
  }
 }
 const nearest=v=>stride*(Math.floor(v/stride)+.5)
 for(const p of points.values()){
  seed(p)
  const node=grid.get(key(nearest(p.x),nearest(p.y)))
  if(node&&!node.water){(node.links??=[]).push(p);p.link=node}
 }
 function relax(p,v,cost){
  if(cost>=v.cost)return
  v.prev=p;v.cost=cost;queue.push({p:v,cost})
 }
 while(queue.length){
  const {p,cost}=queue.pop()
  if(p.cost!==cost)continue
  if(p.target&&p.prev)return trace(p,scale,step)
  if(p.edges){
   for(const v of p.edges)relax(p,v,cost+Math.hypot(v.x-p.x,v.y-p.y)*scale)
   if(p.link)relax(p,p.link,cost+step*1.9)
   continue
  }
  if(p.links)for(const v of p.links)relax(p,v,cost+step*1.9)
  for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
   if(!(i||j))continue
   const x=p.x+i*stride,y=p.y+j*stride
   const v=grid.get(key(x,y))
   if(!v||v.cost<=cost)continue
   const len=step*Math.hypot(i,j)
   const grade=Math.abs(p.h-v.h)/len
   // Cross small streams at a high cost, never build a causeway across a sea.
   const span=v.water?(p.span||0)+len:0
   if(span>Math.max(180,step*1.45)||grade>.65)continue
   const bend=p.prev?.h!=null?1-(i*(p.x-p.prev.x)+j*(p.y-p.prev.y))/(Math.hypot(i,j)*Math.hypot(p.x-p.prev.x,p.y-p.prev.y)):0
   const friction=.16*Math.sin(x/stride*.38+y/stride*.14)*Math.cos(y/stride*.29)
   const next=cost+len*(2.45+grade*11+grade**2*95+friction+1.45*bend+(v.water?12:0))
   if(next<v.cost){v.span=span;relax(p,v,next)}
  }
 }
 return null
}
function trace(end,scale,step){
 let chain=[]
 for(let p=end;p;p=p.prev)chain.push(p)
 chain.reverse()
 const fixed=p=>p.edges||p.water
 // Relax only surveyed links. Retain every point of reused roads.
 for(let round=0;round<4;round++)chain=chain.map((p,i)=>{
  const a=chain[i-1],b=chain[i+1]
  if(!a||!b||fixed(p))return p
  return {x:(a.x+2*p.x+b.x)/4,y:(a.y+2*p.y+b.y)/4}
 })
 const out=[],path=[]
 let m=0,newM=0
 for(let i=0;i<chain.length;i++){
  const p=chain[i],a=chain[i-1],b=chain[i+1]
  let {x,y}=p
  if(a&&b&&!fixed(p)&&!fixed(a)&&!fixed(b)){
   const dx=b.x-a.x,dy=b.y-a.y
   const wiggle=Math.min(9,step*.27)*Math.sin(i*.43)*Math.sin(Math.PI*i/(chain.length-1))/scale/(Math.hypot(dx,dy)||1)
   x+=dy*wiggle;y-=dx*wiggle
  }
  if(a){
   const dist=Math.hypot(x-out.at(-1).x,y-out.at(-1).y)*scale
   m+=dist
   if(!a.edges||!p.edges)newM+=dist
  }
  out.push({x,y});path.push(geo({x,y}))
 }
 return {path,km:m/1000,newKm:newM/1000}
}

function sampleTerrain(tile,dem,x,y,n,size){
 const canvas=new OffscreenCanvas(n,n).getContext('2d')
 for(const name of ['water','waterway']){
  const layer=tile?.layers[name]
  if(!layer)continue
  for(let k=0;k<layer.length;k++){
   const f=layer.feature(k)
   if(f.properties.intermittent||f.properties.brunnel==='tunnel'||name==='waterway'&&!['river','stream'].includes(f.properties.class))continue
   canvas.beginPath()
   for(const line of f.loadGeometry())line.forEach(({x,y},i)=>canvas[i?'lineTo':'moveTo'](x*n/f.extent,y*n/f.extent))
   if(f.type===3)canvas.fill('evenodd')
   else canvas.stroke()
  }
 }
 const mask=canvas.getImageData(0,0,n,n).data,water=new Uint8Array(n*n),h=new Float32Array(n*n)
 const {width,data}=dem
 for(let i=0;i<h.length;i++){
  const px=Math.floor((i%n+.5)*width/n),py=Math.floor((Math.floor(i/n)+.5)*width/n),k=4*(py*width+px)
  h[i]=data[k+3]?((data[k]*256+data[k+1])*256+data[k+2])/10-10000:NaN
  water[i]=Number(mask[4*i+3]>70)
 }
 return {x:x*size,y:y*size,h,water}
}
export async function route(a,b,style,progress=()=>{}){
 const graph=network(a,b),{start,end}=graph
 let z=13,size,corridor
 do{
  size=unit*2**(13-z)
  const count=Math.ceil(Math.hypot(start[0]-end[0],start[1]-end[1])/size*4)||1
  if(count>640)throw Error('Distance trop importante. Choisis un relais plus proche.')
  corridor=new Map()
  for(let i=0;i<=count;i++){
   const [x,y]=start.map((v,j)=>(v+(end[j]-v)*i/count)/size)
   for(let u=Math.floor(x-.53);u<=x+.53;u++)for(let v=Math.floor(y-.53);v<=y+.53;v++)corridor.set(u+','+v,[u,v])
  }
  if(corridor.size<=32)break
  z--
 }while(z>=10)
 if(z<10)throw Error('Distance trop importante. Choisis un relais plus proche.')
 const vector=(await json(style.sources.maptiler_planet_v4.url)).tiles[0]
 const tiles=[]
 async function batches(list,fn){
  for(let i=0;i<list.length;i+=4)await Promise.all(list.slice(i,i+4).map(fn))
 }
 await batches([...corridor.values()],async ([x,y])=>{
  const tile=await load(vector,x,y,false,z)
  tiles.push({tile,x,y})
  graph.add(tile,x,y,size)
 })
 const result=graph.search()
 if(result)return result
 progress('Étude des pentes et raccordement des tronçons manquants…')
 const terrain=(await json(style.sources.terrain_rgb.url)).tiles[0]
 const n=tiles.length<=10?128:64,surveys=[]
 await batches(tiles,async ({tile,x,y})=>{
  const dem=await load(terrain,x,y,true,z)
  surveys.push(sampleTerrain(tile,dem,x,y,n,size))
 })
 const link=connect(graph,surveys,size/n)
 if(!link)throw Error('Aucun passage praticable dans ce couloir. Essaie un relais près d’un col ou d’un pont.')
 return link
}
