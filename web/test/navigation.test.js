import test from 'node:test'
import assert from 'node:assert/strict'
import {channelPath,roundPath} from '../src/navigation.js'
const W=120
function river(centre,width,blocked=()=>false){
 const m=new Uint8Array(W*W)
 for(let y=0;y<W;y++)for(let x=0;x<W;x++)if(Math.abs(x-centre(y))<=width&&!blocked(x,y))m[x+y*W]=1
 return m
}
const bend=y=>60+30*Math.sin(y/19)
test('le chenal suit un fleuve sinueux par le milieu, sans toucher la terre',()=>{
 const m=river(bend,9)
 const path=channelPath(m,W,Math.round(bend(2))+2*W,Math.round(bend(117))+117*W)
 for(const [x,y] of path)assert.equal(m[x+y*W],1)
 const off=path.reduce((s,[x,y])=>s+Math.abs(x-bend(y)),0)/path.length
 assert.ok(off<4,'écart moyen au milieu '+off.toFixed(1))
 for(const [x,y] of roundPath(path))assert.equal(m[Math.round(x)+Math.round(y)*W],1,'lissé hors de l’eau en '+x+','+y)
})
test('une langue de terre étroite est franchie, une large ne l’est pas',()=>{
 const thin=river(bend,9,(x,y)=>y===60||y===61)
 const path=channelPath(thin,W,Math.round(bend(2))+2*W,Math.round(bend(117))+117*W,2)
 assert.ok(path.length>100)
 const wide=river(bend,9,(x,y)=>y>=55&&y<=65)
 assert.throws(()=>channelPath(wide,W,Math.round(bend(2))+2*W,Math.round(bend(117))+117*W,2))
})
test('le tracé arrondi ne fait plus d’angle vif',()=>{
 const pts=roundPath([[0,0],[10,0],[10,10],[20,10]])
 for(let i=1;i<pts.length-1;i++){
  const [a,b]=pts[i-1],[c,d]=pts[i],[e,f]=pts[i+1]
  const u=[c-a,d-b],v=[e-c,f-d],cos=(u[0]*v[0]+u[1]*v[1])/Math.hypot(...u)/Math.hypot(...v)
  assert.ok(cos>Math.cos(Math.PI/3),'angle en '+i)
 }
})
test('sur un fleuve sinueux, le tracé arrondi reste sur l’eau',async()=>{
 const {channelPath,roundPath}=await import('../src/navigation.js')
 const w=120,mask=new Uint8Array(w*w)
 // A meandering river two pixels wide.
 const centre=x=>Math.round(60+22*Math.sin(x/9))
 for(let x=0;x<w;x++)for(let d=-1;d<=1;d++)mask[x+(centre(x)+d)*w]=1
 for(let x=1;x<w;x++)for(let y=Math.min(centre(x-1),centre(x));y<=Math.max(centre(x-1),centre(x));y++)mask[x+y*w]=1
 const path=channelPath(mask,w,2+centre(2)*w,117+centre(117)*w)
 const wet=([x,y])=>{for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(mask[Math.round(x)+a+(Math.round(y)+b)*w])return true;return false}
 const round=roundPath(path,7,wet)
 for(let k=1;k<round.length;k++){
  const [x,y]=round[k-1],[u,v]=round[k],n=Math.ceil(Math.hypot(u-x,v-y))
  for(let t=0;t<=n;t++)assert.ok(wet([x+(u-x)*t/n,y+(v-y)*t/n]),'segment '+k+' quitte le fleuve')
 }
 const loose=roundPath(path,7)
 let dry=0
 for(let k=1;k<loose.length;k++){
  const [x,y]=loose[k-1],[u,v]=loose[k],n=Math.ceil(Math.hypot(u-x,v-y))
  for(let t=0;t<=n;t++)if(!wet([x+(u-x)*t/n,y+(v-y)*t/n]))dry++
 }
 assert.ok(dry>0,'sans masque, le lissage coupait les méandres')
})
