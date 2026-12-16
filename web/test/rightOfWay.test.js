import test from 'node:test'
import assert from 'node:assert/strict'
import {position,separate} from '../src/traffic.js'
import {doorClearance,footprint,intersects,maxDelay} from '../src/rightOfWay.js'

const cart=(person,points=[{x:0,z:-3},{x:0,z:3}])=>({
 person,vehicle:'cart',cargo:{qty:9},duration:12,length:6,lengths:[0,6],points,start:0
})
const frame=(trips,time,memory,scale=1)=>{
 const actors=trips.map(trip=>({trip,p:position(trip,time)}))
 separate(actors,scale,memory,time)
 const visible=actors.filter(a=>!a.hidden)
 for(const [i,a] of visible.entries())for(const b of visible.slice(i+1))assert.ok(!intersects(a.box,b.box))
 return actors
}
test('a convoy queues along the street and covers the same distance on a redraw',()=>{
 const trips=[cart(1),cart(2),cart(3)],memory=new WeakMap()
 const actors=frame(trips,6,memory)
 assert.ok(actors.every(a=>!a.hidden))
 assert.ok(actors[0].p.s>actors[1].p.s+.72&&actors[1].p.s>actors[2].p.s+.72)
 const again=frame(trips,6,memory)
 assert.deepEqual(again.map(a=>a.p),actors.map(a=>a.p))
 for(let i=1;i<160;i++){
  const next=frame(trips,6+i/30,memory)
  assert.ok(next.every(a=>!a.hidden))
 }
})
test('a cart stops at the crossing, holds its wheels still and resumes',()=>{
 const trips=[cart(1),cart(2,[{x:-3,z:0},{x:3,z:0}])],memory=new WeakMap()
 let stopped=false,previous
 for(let i=0;i<360;i++){
  const actors=frame(i%2?trips:trips.slice().reverse(),i/30,memory,1.36)
  assert.ok(actors.every(a=>!a.hidden))
  const p=actors.find(a=>a.trip===trips[1]).p
  if(previous){
   assert.ok(p.s>=previous.s&&p.s-previous.s<.03)
   if(p.s===previous.s){stopped=true;assert.equal(p.stride,previous.stride)}
  }
  previous=p
 }
 assert.ok(stopped&&previous.s>5.95)
})
test('opposing heavy loads and traffic on a bridge can pass',()=>{
 const trips=[cart(1),cart(2,[{x:0,z:3},{x:0,z:-3}])],memory=new WeakMap()
 for(let i=0;i<360;i++)for(const a of frame(trips,i/30,memory,1.36)){
  assert.ok(!a.hidden);assert.equal(a.p.s,position(a.trip,i/30).s)
 }
 const p=position(trips[0],6)
 const lower=footprint(p,trips[0],1,0)
 assert.ok(intersects(lower,footprint(p,trips[1],1,0)))
 assert.ok(!intersects(lower,footprint({...p,deck:.43},trips[1],1,0)))
})
test('a blocked departure is deferred then bounded without deleting any goods',()=>{
 const a=cart(0),b=cart(1),memory=new WeakMap()
 a.duration=b.duration=1000
 for(let i=0;i<(maxDelay+1)*30;i++)assert.ok(frame([a,b],i/30,memory)[1].hidden)
 assert.ok(memory.get(b).retired)
 assert.equal(a.cargo.qty+b.cargo.qty,18)
})
test('pedestrians clear a stationary wagon and trailer at the final pose',()=>{
 for(const vehicle of ['cart','trailer','barrow','trike','bike']){
  const trip={...cart(1),vehicle}
  const a={trip,p:position(trip,6)},b={trip:{person:7},p:{...a.p}}
  separate([a,b])
  assert.ok(!b.hidden)
  const {box}=a
  assert.ok(Math.abs(b.p.x-box.x)>box.width+.054||Math.abs(b.p.z-box.z)>box.half+.054)
 }
})

test('the horse and the rear of the wagon stay clear of both doorways',()=>{
 const trip=cart(0)
 trip.clearance=doorClearance(trip,{i:3,j:2},{i:7,j:8})
 const start=footprint(position(trip,0),trip,1.36,0)
 const end=footprint(position(trip,trip.duration,trip.length),trip,1.36,0)
 assert.ok(start.z-start.half>=-3)
 assert.ok(end.z+end.half<=3)
 assert.equal(doorClearance(trip,{gate:true},{i:8,j:8}),undefined)
})
