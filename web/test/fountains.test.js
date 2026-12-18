import test from 'node:test'
import assert from 'node:assert/strict'
import {ids,X,Y,shape} from '../src/land.js'
import {initial} from '../src/game.js'
import {townMesh} from '../src/mesh.js'
import {furniture,furnish} from '../src/squares.js'

const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
const site=shape(field,initial().rules)
const camp=()=>({center:[5,43],site,field,cells:{},stock:[2000,2000,0,0,0],pop:120,gridVersion:3})
const grid=townMesh(camp())
const hub=grid.lots[grid.nearest(0,0)]
const fountains=(cells,lots)=>lots.flatMap(i=>furniture(grid,cells,i).filter(f=>f.type==='fountain').map(f=>({i,...f})))
const pave=(lots,id,extra={})=>Object.fromEntries(lots.map(i=>[i,{id,...extra}]))

test('a two-lot pedestrian or Roman square gets one fountain on its shared corner',()=>{
 const corner=hub.corners.find(v=>v.faces.length===4)
 for(const id of ['pedestrian','roman']){
  const cells=pave(corner.faces,id)
  const found=fountains(cells,corner.faces)
  assert.equal(found.length,1)
  const l=grid.lots[found[0].i]
  assert.ok(Math.abs(l.x+found[0].at[0]-corner.x)<1e-9&&Math.abs(l.z+found[0].at[1]-corner.z)<1e-9)
  assert.equal(found[0].roman,id==='roman')
  const parts=[]
  furnish(grid,cells,found[0].i,(...args)=>parts.push(args))
  const basin=parts.filter(p=>p[7]===0x5f9fae)
  assert.equal(basin.length,2)
  assert.ok(parts.flat().every(Number.isFinite))
  assert.ok(basin.every(p=>Math.hypot(p[1]-found[0].at[0],p[3]-found[0].at[1])<1e-9))
  assert.equal(fountains(pave(corner.faces,'avenue'),corner.faces).length,0)
 }
})

test('wide squares space their fountains so no two share a lot',()=>{
 const lots=new Set()
 for(const v of hub.corners)for(const j of v.faces)for(const w of grid.lots[j].corners)for(const k of w.faces)lots.add(k)
 const cells=pave([...lots],'pedestrian')
 const found=fountains(cells,[...lots])
 assert.ok(found.length>=1&&found.length<=lots.size/4)
 const owners=found.map(f=>{
  const l=grid.lots[f.i]
  return l.corners.find(v=>Math.abs(v.x-l.x-f.at[0])<1e-9&&Math.abs(v.z-l.z-f.at[1])<1e-9).faces
 })
 const touched=owners.flat()
 assert.equal(new Set(touched).size,touched.length)
})

test('a covered pedestrian lot hands its fountain to a neighbour that draws it',()=>{
 const corner=hub.corners.find(v=>v.faces.length===4)
 const cells=pave(corner.faces,'pedestrian')
 const low=Math.min(...corner.faces)
 cells[low].profile=2
 const found=fountains(cells,corner.faces)
 assert.equal(found.length,1)
 assert.notEqual(found[0].i,low)
})
