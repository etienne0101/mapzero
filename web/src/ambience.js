import {shops,usableFloors} from './commerce.js'
import {raster} from './mesh.js'

const clamp=x=>Math.max(0,Math.min(1,x))
const key=(x,z)=>Math.floor(x/6)+512*Math.floor(z/6)
const value={manor:1,castle:2,bank:3,jeweler:2,notary:1}
const timbre={market:'market',grocer:'market',bakery:'wood',saw:'wood',iron:'forge',quarry:'forge',
 cafe:'china',bar:'china',restaurant:'china',jeweler:'silver',bank:'silver',post:'wood',notary:'wood'}

// A small local index, built only for listeners. No scan of the town in
// the animation loop. Use the same prestige buildings as the marina.
export function soundMap(grid,camp){
 const bins=new Map()
 for(const i in camp.cells){
  const cell=camp.cells[i],id=cell.id,p=grid.lots[i]
  if(!p||(!value[id]&&!timbre[id]))continue
  const k=key(p.x,p.z)
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push({p,tone:timbre[id],wealth:(value[id]??0)*(cell.h?Math.max(0,usableFloors(cell)):1),jobs:shops[id]?.jobs??2})
 }
 return bins
}

export function neighbourhoodSound(bins,coast,focus,zoom,actors,paused=false){
 const {x,z}=focus,k=key(x,z),gain=clamp((zoom-.12)*1.26)
 const out={surf:0,voices:0,hooves:0,wood:0,china:0,market:0,forge:0,silver:0}
 if(!gain)return out
 if(coast)out.surf=gain*(1-clamp(coast[raster(x,z)]/7))**1.4
 if(paused)return out
 let wealth=0,people=0,trade=0
 const near=p=>clamp(1-((p.x-x)**2+(p.z-z)**2)/30)**2
 for(const a of actors)if(!a.hidden){
  const w=near(a.p)
  people+=w
  if(!a.stopped&&a.trip.vehicle==='cart')out.hooves+=w*.78
 }
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  const group=bins.get(k+a+512*b)
  if(!group)continue
  for(const {p,tone,wealth:score,jobs} of group){
   const w=near(p)
   wealth+=score*w
   if(tone){out[tone]+=w;trade+=jobs*w}
  }
 }
 const activity=clamp((people+.23*trade)/8),rich=clamp(wealth/7)
 out.voices=activity*(1-.26*rich)
 out.silver+=activity*rich*.65
 for(const id in out)if(id!=='surf')out[id]=gain*clamp(out[id])*(id==='voices'||id==='hooves'?1:.22+.78*activity)
 return out
}

export function ambience(input,grid,camp,coast,focus,camera){
 const Audio=window.AudioContext||window.webkitAudioContext
 if(!Audio){input.disabled=true;return}
 let ctx,master,worker,bins,interval,levels,actors=[],paused=false
 const tracks=new Map()
 function play({data:{kind,data,rate}}){
  const source=ctx.createBufferSource(),level=ctx.createGain()
  source.buffer=ctx.createBuffer(1,data.length,rate)
  source.buffer.copyToChannel(data,0)
  source.loop=true;level.gain.value=0
  source.connect(level).connect(master);source.start()
  tracks.set(kind,level)
  level.gain.setTargetAtTime(levels[kind],ctx.currentTime,.28)
 }
 function mix(){
  if(!ctx||document.hidden)return
  bins??=soundMap(grid,camp)
  const next=neighbourhoodSound(bins,coast,focus,camera.zoom,actors,paused)
  for(const [kind,volume] of Object.entries(next)){
   if((!volume&&!tracks.has(kind))||volume===levels?.[kind])continue
   if(!tracks.has(kind)){
    // One synthesis job per audible layer. null denotes a pending job.
    tracks.set(kind,null)
    worker.postMessage(kind)
   }else tracks.get(kind)?.gain.setTargetAtTime(volume,ctx.currentTime,.28)
  }
  levels=next
 }
 function visibility(){
  if(!ctx)return
  if(document.hidden||!+input.value)ctx.suspend()
  else{ctx.resume();mix()}
 }
 input.oninput=()=>{
  if(+input.value&&!ctx){
   worker=new Worker(new URL('./soundWorker.js',import.meta.url),{type:'module'})
   worker.onmessage=play
   ctx=new Audio()
   master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
   document.addEventListener('visibilitychange',visibility)
  }
  if(!ctx)return
  master.gain.setTargetAtTime(+input.value/125,ctx.currentTime,.06)
  if(+input.value&&!interval){visibility();interval=setInterval(mix,360)}
  if(!+input.value){clearInterval(interval);interval=null;ctx.suspend()}
 }
 return {
  rebuild(){bins=null},
  listen(group,stopped){actors=group;paused=stopped},
  dispose(){
   document.removeEventListener('visibilitychange',visibility)
   input.oninput=null;clearInterval(interval);worker?.terminate();ctx?.close()
  }
 }
}
