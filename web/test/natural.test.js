import {test} from 'node:test'
import assert from 'node:assert/strict'
import {initial,advance,days} from '../src/game.js'
import {ids,X,shape} from '../src/land.js'
import {townMesh} from '../src/mesh.js'
import {trafficPlan,gatesFor} from '../src/traffic.js'
import {naturalSearch} from '../src/navigation.js'

test('un chemin naturel contourne une colline et prend la barque pour traverser',()=>{
 const w=60,water=new Uint8Array(w*w),height=new Float32Array(w*w)
 for(let i=0;i<w*w;i++){const x=i%w,y=Math.floor(i/w);height[i]=400*Math.exp(-((x-30)**2+(y-30)**2)/60)}
 const path=naturalSearch(water,height,w,5+30*w,55+30*w,30)
 assert.ok(path.every(([x,y])=>height[x+y*w]<150),'le sentier évite le sommet')
 // A river running north–south across the whole map: one rowing crossing.
 for(let y=0;y<w;y++)for(let x=40;x<44;x++)water[x+y*w]=1
 const across=naturalSearch(water,height,w,5+30*w,55+30*w,30)
 const wet=across.map(([x,y])=>water[x+y*w])
 assert.ok(wet.some(Boolean))
 assert.equal(wet.filter((v,k)=>v&&!wet[k-1]).length,1)
})
test('sans route, deux camps échangent quand même par le chemin naturel, plus lentement',()=>{
 const field={water:new Uint8Array(ids.length),h:new Float32Array(ids.length),cover:new Uint8Array(ids.length)}
 const site=shape(field,initial().rules)
 const camp=(lon,name)=>({center:[lon,43.5],name,style:'provence',field,site,stock:[200,30,0,0,0],cells:{},books:0,plans:[],pop:40,gridVersion:3})
 const g=initial()
 g.camps.push(camp(5.4,'Amont'),camp(5.6,'Aval'))
 g.camps[1].stock=[0,0,0,0,0]
 const path=[[5.4,43.5],[5.45,43.52],[5.5,43.49],[5.6,43.5]]
 g.trails=[{a:0,b:1,natural:true,path,km:18,boats:[]}]
 assert.ok(days(g,g.trails[0])>days(g,{km:18}))
 advance(g)
 const trip=g.transit.find(m=>m.natural)
 assert.ok(trip,'un convoi part à pied')
 assert.ok(trip.visitors<=3&&trip.goods.reduce((a,b)=>a+b,0)<=20)
 // Arrival: travellers walk in from the edge of the camp facing the other.
 const c=g.camps[1],grid=townMesh(c)
 while(g.day<trip.due)advance(g)
 const gates=gatesFor(g,c,grid)
 const gate=gates.find(x=>x.ground)
 assert.ok(gate&&grid.lots[gate.i].x<0,'entrée à l’ouest, côté Amont')
 const walks=trafficPlan(c,grid,g,gates).trips.filter(t=>t.ground&&t.gate===0)
 assert.ok(walks.length>0)
})
