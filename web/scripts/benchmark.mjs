// Optional development dependency. Run against Vite on port 5180.
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
import {townMesh} from '../src/mesh.js'
import {initial,defaults} from '../src/game.js'
import {shape,ids} from '../src/land.js'
const b=await chromium.launch({args:process.platform==='darwin'?['--enable-gpu','--use-angle=metal']:['--enable-gpu']})
try{
const p=await b.newPage({viewport:{width:1280,height:900}})
const errors=[]
p.on('pageerror',e=>{errors.push(e.message);console.log(e)});p.on('console',e=>{if(e.type()==='error'&&!e.text().includes('Failed to load resource')){console.log(e.text().slice(0,1200));errors.push(e.text())}})
await p.route('https://**/*',r=>r.abort())
const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
for(const i of ids)if(i%145>79&&i%145<84)field.water[i]=1
const g=initial()
g.camps.push({field,center:[5.4,43.5],site:shape(field,defaults),cells:{},style:'provence',code:'FR-13',stock:[800,800,300,100,40],books:0,plans:[],pop:25,name:'Loire'})
const c=g.camps[0],grid=townMesh(c),l=grid.lots[grid.hubs[0]]
c.gridVersion=3
const set=(x,z,id,h=1)=>c.cells[grid.lotAt(l.col+x,l.row+z).i]={id,h}
for(let j=-10;j<11;j++)for(let k=-10;k<11;k++){
 const id=j%3===0||k%4===0?'roman':(k+j)%5===0?'restaurant':'home'
 set(j-5,k,id,id==='home'?3:1)
}
c.pop=750
await p.addInitScript(()=>{
 window.frameStats={draws:0,tris:0,frames:0}
 window.perf={}
 for(const type of ['largest-contentful-paint','layout-shift','event','longtask'])new PerformanceObserver(l=>{for(const e of l.getEntries())window.perf[type]=Math.max(window.perf[type]||0,e.value??(type.includes('paint')?e.startTime:e.duration))}).observe({type,buffered:true,durationThreshold:16})
 for(const k of ['drawElementsInstanced','drawElements','drawArraysInstanced','drawArrays']){
 const proto=WebGL2RenderingContext.prototype,old=proto[k]
 proto[k]=function(...a){const f=window.frameStats;f.draws++;f.tris+=a[k.startsWith('drawArrays')?2:1]*(k.endsWith('Instanced')?a.at(-1):1)/3;return old.apply(this,a)}
 }
})
await p.addInitScript(game=>{if(!sessionStorage.getItem('mapzero.solo.1'))sessionStorage.setItem('mapzero.solo.1',game)},JSON.stringify(g,(k,v)=>ArrayBuffer.isView(v)?Array.from(v):v))
await p.goto('http://127.0.0.1:5180/?essai')
const click=act=>p.locator('[data-act="'+act+'"]').click()

p.setDefaultTimeout(30000)
let now=Date.now()
await click('camp:0');await p.waitForSelector('#village canvas');console.log('enter',Date.now()-now)
await p.waitForTimeout(2000)
const report=()=>p.evaluate(async()=>{
 const f=window.frameStats={draws:0,tris:0},times=[]
 let t
 for(let i=0;i<65;i++){
 const a=await new Promise(requestAnimationFrame)
 if(t)times.push(a-t)
 t=a
 }
 const mean=times.reduce((a,b)=>a+b)/times.length
 return {fps:Math.round(1000/mean),p95:Math.round(times.sort((a,b)=>a-b)[60]),calls:Math.round(f.draws/65),tris:Math.round(f.tris/65),heap:Math.round(performance.memory.usedJSHeapSize/1e6),perf:window.perf}
})
console.log('idle',await report())
await p.keyboard.down('ArrowLeft')
console.log('move',await report())
await p.keyboard.up('ArrowLeft')
await click('overview')
await p.waitForTimeout(750)
await p.keyboard.down('ArrowRight')
console.log('overview',await report())
await p.keyboard.up('ArrowRight')
if(errors.length)throw Error(errors.join("\n"))
}finally{await b.close()}
