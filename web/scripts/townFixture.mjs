import {townMesh} from '../src/mesh.js'
import {shape,ids} from '../src/land.js'
import {defaults,initial} from '../src/game.js'
import {zonePlan,reserve} from '../src/zones.js'

export function townFixture(W,n){
  const field={water:new Uint8Array(ids.length),cover:new Uint8Array(ids.length),h:new Float32Array(ids.length)}
  for(let i=0;i<ids.length;i++){field.h[i]=8*Math.sin(i%145/9)+6*Math.cos(Math.floor(i/145)/11);field.cover[i]=(i*7919%13)<4?1:0}
  const game=initial()
  const c={field,center:[2,47],site:shape(field,defaults),cells:{},style:'loire',pop:36*n,gridVersion:3,stock:[1e6,1e6,1e6,1e6,1e6]}
  game.camps.push(c)
  const grid=townMesh(c),l=grid.lots[grid.hubs[0]],lot=(x,z)=>grid.lotAt(l.col+x,l.row+z)
  const kinds=['saw','market','paper','kiln','library','iron','school','bakery','cafe']
  let k=0
  for(let row=0;row<n;row++){
   const z=(row-Math.floor(n/2))*3
   for(let x=-W;x<=W;x++){
    const a=lot(x,z);if(!a)continue
    c.cells[a.i]={id:'roman',h:1}
    for(const j of [-1,1]){const b=lot(x,z+j);if(b&&x)c.cells[b.i]={id:x%3?'home':kinds[k++%kinds.length],h:1+(k*31%4)}}
   }
   for(const d of [-1,1]){const b=lot(0,z+d);if(b)c.cells[b.i]={id:'avenue',h:1}}
  }
  // a garden and a monument beside the town
  for(const [id,kind,dx] of [['garden','formal',W+3],['monument','cathedral',-W-12]]){
   const zone=zonePlan(grid,c.cells,lot(dx,-4),lot(dx+7,3),id,kind,[1])
   if(!zone.error){zone.done=zone.days;reserve(c,zone)}
  }
  const cells=Object.keys(c.cells).length
  return {game,c,field,grid,lot,cells}
}
