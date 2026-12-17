import test from 'node:test'
import assert from 'node:assert/strict'
import {townFixture} from '../scripts/townFixture.mjs'
import {architecture} from '../src/architecture.js'
import {roofPlan} from '../src/roof.js'
import {venues} from '../src/venues.js'
import {styles} from '../src/styles.js'
import {X,Y} from '../src/land.js'

const {grid,lot}=townFixture(4,1)
const ground=new Float32Array(grid.lots.length)
const rect=(w,d)=>Array.from({length:w*d},(_,k)=>[k%w,Math.floor(k/w)])
const elbow=[...rect(3,1),[0,1],[0,2]]
const court=rect(4,4).filter(([x,z])=>x*z===0||x===3||z===3)
const stepped=[...rect(4,2),[1,2,2],[2,2,2],[3,2,3]]
const build=(footprint,id)=>Object.fromEntries(footprint.map(([x,z,h=1])=>[lot(x,z).i,{id,h}]))

test('adjoining roof facets agree along every shared edge, including returns, holes and raised wings',()=>{
 for(const footprint of [rect(2,2),rect(5,3),rect(2,5),elbow,court,stepped]){
  const cells=build(footprint,'doctor'),group=Object.keys(cells).map(Number)
  for(const gable of [true,false]){
   const {plans,main}=roofPlan(group,cells,grid,new Set(),gable)
   assert.ok(Number.isFinite(main.h)&&main.h>0)
   for(const [i,p] of plans){
    for(const [k,j] of grid.lots[i].neighbors.entries()){
     if(cells[j]?.h!==cells[i].h)continue
     const other=grid.lots[j].neighbors.indexOf(i)
     for(let t=0;t<3;t++){
      const a=p.edge[(2*k+t)%8],b=plans.get(j).edge[(2*other+2-t)%8]
      assert.equal(a[1],b[1])
      const world=(n,[x,,z])=>grid.at(n,x-X(n),z-Y(n))
      const [x,z]=world(i,a),[u,v]=world(j,b)
      assert.ok(Math.hypot(x-u,z-v)<1e-6)
     }
    }
   }
  }
 }
})

test('a broad hipped roof rises to the centre and a gabled roof runs along the longer axis',()=>{
 for(const [w,d] of [[5,3],[3,5],[3,3]]){
  const cells=build(rect(w,d),'playhouse'),group=Object.keys(cells).map(Number)
  for(const gable of [true,false]){
   const {plans,main}=roofPlan(group,cells,grid,new Set(),gable)
   const peak=(x,z)=>plans.get(lot(x,z).i).peak[1]
   assert.equal(peak(w>>1,d>>1),main.h)
   assert.ok(peak(0,0)<main.h)
   assert.equal(peak(w>=d?0:1,w>=d?1:0)===main.h,gable)
   assert.equal(main.length,Math.max(w,d))
  }
 }
})

function model(id,footprint,style){
 const cells=build(footprint,id),parts=[]
 for(let x=0;x<4;x++)cells[lot(x,-1).i]={id:'roman',h:1}
 const put=(...a)=>parts.push(a)
 const geo=architecture({style,cells},ground,put,(...a)=>put(0,...a),grid)
 assert.ok(geo&&geo.attributes.position.count>0,id+' '+style)
 assert.ok(geo.attributes.position.array.every(Number.isFinite))
 geo.dispose()
 for(const p of parts)assert.ok(p.every(Number.isFinite)&&p.slice(4,7).every(n=>n>0),id+' '+p)
 return parts
}

test('one theatre marquee and one surgery sign face the road, with a single dome only on broad halls',()=>{
 for(const [shape,domes] of [[rect(1,1),0],[rect(4,1),0],[rect(2,2),1],[rect(3,3),1],[[...rect(3,3),[3,1]],1],[elbow,0]]){
  for(const style of ['paris','loire','alsace','provence']){
   const theatre=model('playhouse',shape,style)
   assert.equal(theatre.filter(p=>p[0]===2).length,domes,style)
   assert.equal(theatre.filter(p=>p[4]===.887&&p[6]===.282).length,1)
   const clinic=model('doctor',shape,style)
   assert.equal(clinic.filter(p=>p[4]===.036&&p[5]===.106).length,1)
  }
 }
})

test('all venue families retain a pitched surface on large, angled and stepped blocks in each palette',()=>{
 for(const style of Object.keys(styles))for(const id of venues){
  for(const shape of [rect(3,3),elbow,stepped])model(id,shape,style)
 }
})
