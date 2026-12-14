import TinyQueue from 'tinyqueue'
import {json,load} from './tiles.js'
import {X,Y,project} from './land.js'
import {portOf} from './ports.js'

// Eight headings, with expensive short jumps over a missing sluice, bridge
// or broken water polygon. Never expand a search node on dry land.
export function channelPath(water,w,start,end,gap=2){
 const h=water.length/w,prev=new Int32Array(water.length).fill(-1)
 const cost=new Float64Array(water.length).fill(Infinity)
 // Distance to the nearest bank, so a convoy keeps to mid-channel.
 const shore=new Uint8Array(water.length).fill(255),ring=[]
 for(let i=0;i<water.length;i++)if(!water[i]){shore[i]=0;ring.push(i)}
 for(let n=0;n<ring.length;n++){
  const i=ring[n],x=i%w,d=shore[i]+1
  if(d>12)continue
  for(const j of [x>0?i-1:-1,x<w-1?i+1:-1,i-w,i+w])if(j>=0&&j<water.length&&shore[j]>d){shore[j]=d;ring.push(j)}
 }
 const q=new TinyQueue([],(a,b)=>a.score-b.score)
 cost[start]=0;q.push({i:start,score:0,g:0})
 while(q.length){
  const {i,g}=q.pop()
  if(g!==cost[i])continue
  if(i===end){
   const path=[]
   for(let j=i;j!==-1;j=prev[j])path.push([j%w,Math.floor(j/w)])
   return path.reverse()
  }
  const x=i%w,y=Math.floor(i/w)
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   if(!dx&&!dy)continue
   for(let k=1;k<=gap+1;k++){
    const u=x+dx*k,v=y+dy*k
    if(u<0||v<0||u>=w||v>=h)break
    const j=u+v*w
    if(!water[j]&&j!==end)continue
    const n=g+(dx&&dy?Math.SQRT2:1)*k*(1+1.5/(1+shore[j]))+(k-1)*24
    if(n<cost[j]){
     cost[j]=n;prev[j]=i
     q.push({i:j,g:n,score:n+Math.hypot(end%w-u,Math.floor(end/w)-v)})
    }
    break
   }
  }
 }
 throw Error('Pas de chenal continu dans le secteur étudié. Essaie un port intermédiaire.')
}
// Resample at one pixel, relax with a sliding average so the eight-heading
// steps become long curves, then drop the points a straight line can carry.
// With a water mask, a point never leaves the water and a straight shortcut
// is taken only if it stays afloat: on a winding river the route follows
// every bend instead of cutting across the meanders.
export function roundPath(path,radius=7,wet=null){
 let pts=[path[0]]
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],[u,v]=path[i],n=Math.max(1,Math.ceil(Math.hypot(u-x,v-y)))
  for(let k=1;k<=n;k++)pts.push([x+(u-x)*k/n,y+(v-y)*k/n])
 }
 for(let pass=0;pass<3;pass++){
  const r=Math.min(radius,Math.floor((pts.length-1)/2))
  pts=pts.map((p,i)=>{
   const k=Math.min(r,i,pts.length-1-i)
   if(!k)return p
   for(let r=k;r>0;r--){
    let x=0,y=0
    for(let j=i-r;j<=i+r;j++){x+=pts[j][0];y+=pts[j][1]}
    const q=[x/(2*r+1),y/(2*r+1)]
    if(!wet||wet(q))return q
   }
   return p
  })
 }
 const keep=new Uint8Array(pts.length)
 keep[0]=keep[pts.length-1]=1
 const stack=[[0,pts.length-1]]
 while(stack.length){
  const [a,b]=stack.pop(),[x,y]=pts[a],[u,v]=pts[b],len=Math.hypot(u-x,v-y)||1
  let far=-1,worst=.25
  for(let i=a+1;i<b;i++){
   const d=Math.abs((u-x)*(y-pts[i][1])-(x-pts[i][0])*(v-y))/len
   if(d>worst){worst=d;far=i}
  }
  if(far<0&&wet&&b-a>1)for(let t=1;t<len;t++){
   const f=t/len
   if(!wet([x+(u-x)*f,y+(v-y)*f])){far=(a+b)>>1;break}
  }
  if(far>=0){keep[far]=1;stack.push([a,far],[far,b])}
 }
 return pts.filter((_,i)=>keep[i])
}
const rad=Math.PI/180
function port(c){
 const i=c.cells[portOf(c)].channel
 return project(c.center,X(i),Y(i))
}
export async function navigateWater(a,b,style){
 const from=port(a),to=port(b)
 if(Math.abs(from[0]-to[0])>180)to[0]+=Math.sign(from[0]-to[0])*360
 const merc=([x,y])=>[(x+180)/360,(1-Math.asinh(Math.tan(y*rad))/Math.PI)/2]
 const [x,y]=merc(from),[u,v]=merc(to)
 const span=Math.max(Math.abs(x-u),Math.abs(y-v),.000032)*1.65
 const w=1024,ox=(x+u-span)/2,oy=(y+v-span)/2
 const z=Math.max(0,Math.min(13,Math.floor(Math.log2(4/span)))),n=2**z
 const canvas=new OffscreenCanvas(w,w),ctx=canvas.getContext('2d')
 const source=await json(style.sources.maptiler_planet_v4.url)
 const tasks=[]
 for(let tx=Math.floor(ox*n);tx<=Math.floor((ox+span)*n);tx++)
 for(let ty=Math.max(0,Math.floor(oy*n));ty<=Math.min(n-1,Math.floor((oy+span)*n));ty++)tasks.push((async()=>{
  const tile=await load(source.tiles[0],tx,ty,false,z)
  for(const name of ['water','waterway']){
   const layer=tile.layers[name]
   for(let k=0;k<(layer?.length??0);k++){
    const f=layer.feature(k)
    if(f.properties.intermittent||f.type===2&&!['river','canal'].includes(f.properties.class))continue
    ctx.beginPath()
    for(const line of f.loadGeometry())line.forEach(({x,y},j)=>ctx[j?'lineTo':'moveTo'](((tx+x/f.extent)/n-ox)*w/span,((ty+y/f.extent)/n-oy)*w/span))
    if(f.type===3)ctx.fill('evenodd')
    if(f.type===2){ctx.lineWidth=2.5;ctx.stroke()}
   }
  }
 })())
 await Promise.all(tasks)
 const data=ctx.getImageData(0,0,w,w).data
 const mask=Uint8Array.from({length:w*w},(_,i)=>Number(data[4*i+3]>45))
 const pixel=(a,b)=>Math.floor((a-ox)*w/span)+w*Math.floor((b-oy)*w/span)
 const meters=40075017*span/w*Math.cos(from[1]*rad)
 const points=channelPath(mask,w,pixel(x,y),pixel(u,v),Math.max(1,Math.min(12,Math.floor(90/meters))))
 // A point counts as afloat if it or one of its four neighbours is:
 // the river is drawn narrow, and the path itself stays mid-channel.
 const wet=([px,py])=>{
  const i=Math.round(px),j=Math.round(py)
  return !!(mask[i+j*w]||mask[i+1+j*w]||mask[i-1+j*w]||mask[i+(j+1)*w]||mask[i+(j-1)*w])
 }
 const path=roundPath(points,7,wet).map(([i,j])=>[(ox+(i+.5)*span/w)*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(oy+(j+.5)*span/w))))/rad])
 path[0]=from;path[path.length-1]=to
 let km=0
 for(let i=1;i<path.length;i++){
  const [lon,lat]=path[i-1],[a,b]=path[i]
  km+=111.32*Math.hypot((lon-a)*Math.cos((lat+b)*rad/2),lat-b)
 }
 return {km,path}
}

// A natural way between two camps where no road exists: on foot over the
// land, following the relief rather than climbing it, and by rowing boat
// across a river or a lake that has no bridge. The search runs on a small
// raster built from the water layers and the terrain model.
export function naturalSearch(water,height,w,start,end,meters){
 const n=water.length,cost=new Float64Array(n).fill(Infinity),prev=new Int32Array(n).fill(-1)
 const rough=i=>Math.abs(Math.sin(i*12.9898+78.233)*43758.5453)%1
 const q=new TinyQueue([],(a,b)=>a.score-b.score)
 cost[start]=0;q.push({i:start,g:0,score:0})
 while(q.length){
  const {i,g}=q.pop()
  if(g!==cost[i])continue
  if(i===end)break
  const x=i%w,y=Math.floor(i/w)
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
   if(!dx&&!dy)continue
   const u=x+dx,v=y+dy
   if(u<0||v<0||u>=w||v>=n/w)continue
   const j=u+v*w,d=dx&&dy?Math.SQRT2:1
   let step
   if(water[j]){
    // Rowing is slow, and boarding a boat costs a wait at the bank.
    step=d*3.2+(water[i]?0:14)
   }else{
    const slope=Math.abs((height[j]||0)-(height[i]||0))/(d*meters)
    step=d*(1+30*slope+400*slope*slope)*(1+.5*rough(j))
   }
   const next=g+step
   if(next<cost[j]){cost[j]=next;prev[j]=i;q.push({i:j,g:next,score:next+Math.hypot(end%w-u,Math.floor(end/w)-v)})}
  }
 }
 if(!Number.isFinite(cost[end]))return null
 const path=[]
 for(let j=end;j!==-1;j=prev[j])path.push([j%w,Math.floor(j/w)])
 return path.reverse()
}
export async function naturalPath(a,b,style){
 const from=a.center,to=b.center.slice()
 if(Math.abs(from[0]-to[0])>180)to[0]+=Math.sign(from[0]-to[0])*360
 const merc=([x,y])=>[(x+180)/360,(1-Math.asinh(Math.tan(y*rad))/Math.PI)/2]
 const [x,y]=merc(from),[u,v]=merc(to)
 const span=Math.max(Math.abs(x-u),Math.abs(y-v),.00002)*1.5
 const w=256,ox=(x+u-span)/2,oy=(y+v-span)/2
 const z=Math.max(0,Math.min(12,Math.floor(Math.log2(2/span)))),n=2**z
 const canvas=new OffscreenCanvas(w,w),ctx=canvas.getContext('2d')
 const [vector,terrain]=await Promise.all(['maptiler_planet_v4','terrain_rgb'].map(k=>json(style.sources[k].url)))
 const height=new Float32Array(w*w),tasks=[]
 for(let tx=Math.floor(ox*n);tx<=Math.floor((ox+span)*n);tx++)
 for(let ty=Math.max(0,Math.floor(oy*n));ty<=Math.min(n-1,Math.floor((oy+span)*n));ty++)tasks.push((async()=>{
  const [tile,dem]=await Promise.all([load(vector.tiles[0],tx,ty,false,z),load(terrain.tiles[0],tx,ty,true,z).catch(()=>null)])
  for(const name of ['water','waterway']){
   const layer=tile.layers[name]
   for(let k=0;k<(layer?.length??0);k++){
    const f=layer.feature(k)
    if(f.properties.intermittent||f.type===2&&!['river','canal'].includes(f.properties.class))continue
    ctx.beginPath()
    for(const line of f.loadGeometry())line.forEach(({x,y},j)=>ctx[j?'lineTo':'moveTo'](((tx+x/f.extent)/n-ox)*w/span,((ty+y/f.extent)/n-oy)*w/span))
    if(f.type===3)ctx.fill('evenodd')
    if(f.type===2){ctx.lineWidth=1.5;ctx.stroke()}
   }
  }
  if(!dem)return
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
   const X=(ox+(i+.5)*span/w)*n-tx,Y=(oy+(j+.5)*span/w)*n-ty
   if(X<0||X>=1||Y<0||Y>=1)continue
   const k=4*(Math.floor(Y*dem.height)*dem.width+Math.floor(X*dem.width))
   height[i+j*w]=((dem.data[k]*256+dem.data[k+1])*256+dem.data[k+2])/10-10000
  }
 })())
 await Promise.all(tasks)
 const data=ctx.getImageData(0,0,w,w).data
 const water=Uint8Array.from({length:w*w},(_,i)=>Number(data[4*i+3]>45))
 const pixel=(a,b)=>Math.min(w-1,Math.max(0,Math.floor((a-ox)*w/span)))+w*Math.min(w-1,Math.max(0,Math.floor((b-oy)*w/span)))
 const meters=40075017*span/w*Math.cos(from[1]*rad)
 const start=pixel(x,y),end=pixel(u,v)
 water[start]=water[end]=0
 const points=naturalSearch(water,height,w,start,end,meters)
 if(!points)throw Error('Aucun passage naturel trouvé.')
 // Mark rowing stretches before smoothing, then carry them to the result.
 const dry=([px,py])=>!water[Math.round(px)+Math.round(py)*w]
 const round=roundPath(points,3,null)
 const lonlat=([i,j])=>[(ox+(i+.5)*span/w)*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(oy+(j+.5)*span/w))))/rad]
 const path=round.map(lonlat),boats=[]
 for(let k=1;k<round.length;k++){
  const m=[(round[k-1][0]+round[k][0])/2,(round[k-1][1]+round[k][1])/2]
  if(!dry(m)){if(boats.at(-1)?.[1]===k-1)boats.at(-1)[1]=k;else boats.push([k-1,k])}
 }
 path[0]=from;path[path.length-1]=to
 let km=0
 for(let i=1;i<path.length;i++){
  const [lon,lat]=path[i-1],[p,q]=path[i]
  km+=111.32*Math.hypot((lon-p)*Math.cos((lat+q)*rad/2),lat-q)
 }
 return {km,path,boats}
}
