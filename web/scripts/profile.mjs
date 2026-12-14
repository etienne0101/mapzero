// Optional Playwright installation, independent of the game bundle.
// Start Vite on :5180 and set PLAYWRIGHT_MODULE if installed elsewhere.
import {readdirSync,readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const files=readdirSync('dist',{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>readFileSync(f.parentPath+'/'+f.name))
console.log({bytes:files.reduce((n,f)=>n+f.length,0),gzip:files.reduce((n,f)=>n+gzipSync(f).length,0)})
const browser=await chromium.launch({args:process.env.METAL?['--enable-gpu','--use-angle=metal']:['--enable-unsafe-swiftshader']})
console.log(browser.version())
try{
for(const scene of ['cathedral','wild','street','town']){
 const page=await browser.newPage({viewport:{width:1280,height:850}})
 page.on('pageerror',e=>{console.error(e);process.exitCode=1})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}})
 await page.route('**/bench.html*',r=>r.fulfill({contentType:'text/html',body:'<body style="margin:0"><div id="root" style="height:100vh"></div></body>'}))
 await page.goto('http://127.0.0.1:5180/bench.html'+(process.env.METAL?'?animated':''))
 const session=await page.context().newCDPSession(page)
 const result=await page.evaluate(async scene=>{
  const [{village},{ids,shape},{defaults,initial},{zonePlan,reserve},{townMesh}]=await Promise.all(['village','land','game','zones','mesh'].map(k=>import('/src/'+k+'.js')))
  const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
  const city=scene==='town'||scene==='street',n=scene==='town'?8:1,game=initial()
  const c={field,center:[2,47],site:shape(field,defaults),cells:{},style:'loire',pop:city?36*n:0,gridVersion:3}
  game.camps.push(c)
  function populate(){
   const grid=townMesh(c),l=grid.lots[grid.hubs[0]],lot=(x,z)=>grid.lotAt(l.col+x,l.row+z)
   if(!city){
    const zone=zonePlan(grid,{},lot(-4,-4),lot(3,3),scene==='wild'?'garden':'monument',scene,[1])
    zone.done=zone.days;reserve(c,zone)
   }else for(let row=0;row<n;row++){
    const z=(row-Math.floor(n/2))*3
    for(let x=-6;x<=6;x++){
     c.cells[lot(x,z).i]={id:'roman',h:1}
     for(const j of [-1,1])if(x)c.cells[lot(x,z+j).i]={id:x<0?'home':['saw','market','paper','kiln','library','iron'][x-1],h:2}
    }
    for(const d of [-1,1])c.cells[lot(0,z+d).i]={id:'avenue',h:1}
   }
  }
  populate()
  const gl=WebGL2RenderingContext.prototype
  let calls=0,triangles=0,overlays=0
  for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){
   const f=gl[k];gl[k]=function(...a){if(a[0]===4){if(k==='drawElements'&&a[1]===6)overlays++;calls++;triangles+=(k.includes('Elements')?a[1]:a[2])*(k.includes('Instanced')?a.at(-1):1)/3}return f.apply(this,a)}
  }
  const raf=()=>new Promise(r=>requestAnimationFrame(r))
  window.view=village(root,c,()=>{},!city,()=>({id:'home'}),{game,save(){}})
  await raf();await raf()
  root.querySelector('.run').click()
  await raf()
  const event=(type,x)=>root.firstChild.dispatchEvent(new PointerEvent(type,{clientX:x,clientY:420,pointerId:1,pointerType:'mouse',button:2,buttons:type==='pointerup'?0:2,bubbles:true}))
  root.firstChild.setPointerCapture=root.firstChild.releasePointerCapture=()=>{}
  event('pointerdown',520)
  for(let i=0;i<5;i++){event('pointermove',520+i);await raf()}
  const samples=[]
  let start=performance.now()
  for(let i=0;i<40;i++){
   calls=triangles=0;event('pointermove',525+i);await raf()
   const now=performance.now()
   samples.push([now-start,calls,triangles]);start=now
  }
  event('pointerup',565)
  const ctx=root.firstChild.getContext('webgl2'),ext=ctx.getExtension('WEBGL_debug_renderer_info')
  const gpu=ext?ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
  let animated
  if(city&&location.search.includes('animated')){
   root.querySelector('.run').click()
   await raf();await raf()
   overlays=0;start=performance.now()
   await new Promise(r=>setTimeout(r,2200))
   animated=overlays*1000/(performance.now()-start)
   root.querySelector('.run').click()
  }
  samples.sort((a,b)=>a[0]-b[0])
  return {gpu,animated,cells:Object.keys(c.cells).length,median:samples[20][0],p95:samples[37][0],calls:samples[20][1],triangles:samples[20][2]}
 },scene)
 await session.send('HeapProfiler.collectGarbage')
 const {usedSize,backingStorageSize}=await session.send('Runtime.getHeapUsage')
 console.log(scene,{...result,usedSize,backingStorageSize})
 if(process.env.CAPTURE)await page.screenshot({path:process.env.CAPTURE+'-'+scene+'.png'})
 await page.close()
}
}finally{await browser.close()}
