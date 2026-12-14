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
export function roundPath(path,radius=7){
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
   let x=0,y=0
   for(let j=i-k;j<=i+k;j++){x+=pts[j][0];y+=pts[j][1]}
   return [x/(2*k+1),y/(2*k+1)]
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
 const w=768,ox=(x+u-span)/2,oy=(y+v-span)/2
 const z=Math.max(0,Math.min(13,Math.floor(Math.log2(3/span)))),n=2**z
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
    if(f.type===2){ctx.lineWidth=1.5;ctx.stroke()}
   }
  }
 })())
 await Promise.all(tasks)
 const data=ctx.getImageData(0,0,w,w).data
 const mask=Uint8Array.from({length:w*w},(_,i)=>Number(data[4*i+3]>45))
 const pixel=(a,b)=>Math.floor((a-ox)*w/span)+w*Math.floor((b-oy)*w/span)
 const meters=40075017*span/w*Math.cos(from[1]*rad)
 const points=channelPath(mask,w,pixel(x,y),pixel(u,v),Math.max(1,Math.min(12,Math.floor(90/meters))))
 const path=roundPath(points).map(([i,j])=>[(ox+(i+.5)*span/w)*360-180,Math.atan(Math.sinh(Math.PI*(1-2*(oy+(j+.5)*span/w))))/rad])
 path[0]=from;path[path.length-1]=to
 let km=0
 for(let i=1;i<path.length;i++){
  const [lon,lat]=path[i-1],[a,b]=path[i]
  km+=111.32*Math.hypot((lon-a)*Math.cos((lat+b)*rad/2),lat-b)
 }
 return {km,path}
}
