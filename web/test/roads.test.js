import test from 'node:test'
import assert from 'node:assert/strict'
import {C,N,X,Y,ids,shape,dirs} from '../src/land.js'
import {initial,defaults,migrate,build} from '../src/game.js'
import {connect,network} from '../src/routes.js'
import {buildings} from '../src/roof.js'
import {links,roads,strokeLots} from '../src/streets.js'
import {parcels} from '../src/parcels.js'

function camp(h=()=>10){
 const field={h:Float32Array.from(ids,h),water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length)}
 return {field,site:shape(field,defaults),cells:{},stock:[90,90,90,0,0],pop:6,center:[0,0]}
}
test('boulevard en deux orientations, débit unique et retrait des deux moitiés',()=>{
 const c=camp(),g=initial()
 assert.equal(build(g,c,C,'boulevard'),'')
 assert.deepEqual(c.stock,[86,84,88,0,0])
 assert.equal(c.cells[C+N].mate,C)
 assert.ok(build(g,c,C-1,'boulevard',true))
 assert.deepEqual(c.stock,[86,84,88,0,0])
 assert.equal(c.cells[C-1],undefined)
 build(g,c,C+N,'remove')
 assert.deepEqual(c.cells,{})
 assert.equal(build(g,c,C,'boulevard',true),'')
 assert.equal(c.cells[C+1].mate,C)
 c.field.water[C+3]=1
 assert.ok(build(g,c,C+2,'boulevard',true))
 assert.equal(c.cells[C+2],undefined)
})
test('catalogue migré, tarifs conservés et aucun toit sur les rues',()=>{
 const g=initial(),c=camp()
 g.catalog.path.cost[0]=8;delete g.catalog.avenue
 migrate(g)
 assert.equal(g.catalog.path.cost[0],8)
 for(const [k,id] of roads.entries())assert.equal(build(g,c,C+k,id),'')
 assert.deepEqual(buildings(c.cells),[])
 assert.equal(links(c.cells,C+1),5)
 build(g,c,C+N+1,'roman')
 assert.equal(links(c.cells,C+1),7)
})
test('tracé rapide continu même en diagonale',()=>{
 for(const b of [C+6+12*N,C-5-3*N,C-5,C+15*N]){
  const sequence=strokeLots(C,b)
  assert.equal(sequence.at(-1),b)
  sequence.forEach((i,k)=>assert.ok(dirs.includes(i-(sequence[k-1]??C))))
 }
})
test('quartiers stables, façades jointives et sélection cohérente sur sol ondulé',()=>{
 const c=camp(i=>9*Math.sin(X(i)/8)+5*Math.cos(Y(i)/5))
 const grid=parcels(c)
 assert.equal(grid.hubs.length,5)
 assert.ok(grid.hubs.every(i=>c.site.mask[i]))
 const flat=parcels({...c,field:{...c.field,h:new Float32Array(ids.length)}})
 assert.notDeepEqual(flat.offsets,grid.offsets)
 assert.deepEqual(parcels(c).offsets,grid.offsets)
 for(const i of ids)if(c.site.mask[i]){
  const x=X(i),z=Y(i)
  assert.equal(grid.inverse(...grid.at(x+.37,z-.29)),i)
  const [a,b]=grid.at(x-.5,z-.5),[u,v]=grid.at(x+.5,z-.5),[r,s]=grid.at(x-.5,z+.5)
  assert.ok((u-a)*(s-b)-(v-b)*(r-a)>.24)
 }
})
function lattice(altitude,wet=()=>false){
 const size=64,stride=16
 const h=new Float32Array(size*size),water=new Uint8Array(h.length)
 for(let k=0;k<h.length;k++){
  h[k]=altitude(k%size,Math.floor(k/size));water[k]=Number(wet(k%size,Math.floor(k/size)))
 }
 const graph={points:new Map(),insideA:(x,y)=>x===56&&y===520,insideB:(x,y)=>x===968&&y===520,scale:1}
 return connect(graph,[{x:0,y:0,h,water}],stride)
}
test('un itinéraire sans aucune voie suit un col et reste courbe en plaine',()=>{
 const r=lattice((x,y)=>x===31&&y>18?60:0)
 assert.ok(r.newKm>.93)
 assert.equal(r.newKm,r.km)
 assert.ok(Math.max(...r.path.map(p=>p[1]))-r.path[0][1]>.0001)
 assert.ok(new Set(lattice(()=>1).path.map(p=>p[1])).size>10)
 assert.equal(lattice(()=>1,x=>x>=14&&x<=48),null)
})
test('raccord entre deux tronçons réels, réemploi des deux extrémités',()=>{
 const a=camp(),b=camp();b.center=[.026,0]
 const graph=network(a,b)
 const tile={layers:{road:{length:1,feature:()=>({type:2,extent:4096,properties:{class:'minor'},loadGeometry:()=>[
  [{x:0,y:0},{x:1100,y:0}],[{x:1350,y:0},{x:2430,y:0}]
 ]})}}}
 graph.add(tile,4096,4096)
 assert.equal(graph.search(),null)
 const r=connect(graph,[{x:4096**2,y:4096**2,h:new Float32Array(128**2),water:new Uint8Array(128**2)}],32)
 assert.ok(r.newKm>.2&&r.newKm<.6)
 assert.ok(r.km-r.newKm>1)
})
