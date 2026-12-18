import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,X,Y,C,N,shape,room} from '../src/land.js'
import {defaults} from '../src/game.js'

// A small ledge in a steep fjord side, with a broad plain further east.
const steep=i=>X(i)<20&&!(Math.abs(X(i))<8&&Math.abs(Y(i))<8)
const field={water:Uint8Array.from(ids,i=>X(i)>-14&&X(i)<-9),cover:new Uint8Array(ids.length),h:Float32Array.from(ids,i=>steep(i)?6*Y(i)+300:0)}

test('a cramped spot points to nearby land where a whole camp fits',()=>{
 assert.throws(()=>shape(field,defaults),/Surface continue insuffisante/)
 const spots=room(field,defaults)
 assert.ok(spots.length>=1)
 for(const {site,at} of spots){
  assert.ok(ids.every(i=>!site.mask[i]||!steep(i)))
  assert.equal(site.mask[C+at[0]+N*at[1]],1)
 }
 assert.ok(spots[0].at[0]>20)
})

test('spot suggestions respect a filter and stay empty without room',()=>{
 assert.equal(room(field,defaults,{keep:()=>false}).length,0)
 const cliffs={...field,h:Float32Array.from(ids,i=>6*Y(i)+300)}
 assert.deepEqual(room(cliffs,defaults),[])
})

test('a centred origin keeps the original camp shape',()=>{
 const flat={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
 const a=shape(flat,defaults),b=shape(flat,defaults,[0,0])
 assert.deepEqual(Array.from(a.mask),Array.from(b.mask))
})
