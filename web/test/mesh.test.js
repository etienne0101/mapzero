import test from 'node:test'
import assert from 'node:assert/strict'
import {C,N,X,Y,ids,shape} from '../src/land.js'
import {defaults} from '../src/game.js'
import {townMesh,convert} from '../src/mesh.js'
import {turn} from '../src/lines.js'

function camp(h=()=>10,center=[2.31,47.2]){
 const field={h:Float32Array.from(ids,h),water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length)}
 return {field,site:shape(field,defaults),cells:{},stock:[90,90,90,0,0],pop:6,center}
}
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x)
for(const [name,h] of [['plat',()=>10],['ondulé',i=>9*Math.sin(X(i)/8)+5*Math.cos(Y(i)/5)]])test('grille régulière, parcelles convexes et longues lignes, sol '+name,()=>{
 const grid=townMesh(camp(h))
 let valence4=0,inner=0,minArea=Infinity,maxArea=0
 for(const l of grid.lots){
  const [a,b,c,d]=l.corners
  for(const [p,q,r] of [[a,b,c],[b,c,d],[c,d,a],[d,a,b]])assert.ok(cross(p,q,r)>0,'parcelle concave')
  const area=(cross(a,b,c)+cross(a,c,d))/2
  minArea=Math.min(minArea,area);maxArea=Math.max(maxArea,area)
 }
 for(const v of new Set(grid.lots.flatMap(l=>l.corners)))if(v.faces.length===4){inner++;if(v.edges.length===4)valence4++}
 assert.equal(valence4,inner)
 assert.ok(minArea>.45&&maxArea<2,minArea+' '+maxArea)
 // Follow the straightest continuation from the centre: a full row.
 const lot=grid.lots[grid.nearest(0,0)]
 let e=lot.edges[0],tip=e.q,steps=0
 while(steps<300){const n=turn(e,tip,'straight');if(!n)break;e=n.edge;tip=n.tip;steps++}
 assert.ok(steps>60,'ligne de '+steps)
})
test('migration d’une sauvegarde v2 vers la grille régulière',()=>{
 const c=camp()
 c.gridVersion=2
 const old=townMesh(c,true)
 const a=old.nearest(0,0),b=old.nearest(3,1)
 c.cells={[a]:{id:'home',h:2},[b]:{id:'school',h:1}}
 const e=old.lots[a].edges[0]
 const grid=townMesh(c)
 convert(c,grid)
 assert.equal(c.gridVersion,3)
 const homes=Object.entries(c.cells).filter(([,v])=>v.id==='home')
 assert.equal(homes.length,1)
 assert.equal(homes[0][1].h,2)
 assert.ok(Math.hypot(grid.lots[homes[0][0]].x-old.lots[a].x,grid.lots[homes[0][0]].z-old.lots[a].z)<1.2)
 assert.ok(e)
})
