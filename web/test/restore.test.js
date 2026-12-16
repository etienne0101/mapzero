import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/game.js'
import {ids,shape} from '../src/land.js'
import {generateLand} from '../src/localLand.js'
import {readSave} from '../src/saves.js'
import {personalStyle} from '../src/atlasKey.js'

function fixture(){
 const game=initial(), land=generateLand('AD',1,false,.42)
 game.camps.push({...land,name:'Camp 1',site:shape(land.field,game.rules),cells:{},pop:6})
 return JSON.parse(JSON.stringify(game,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v))
}
test('old exports restore terrain arrays and migrate shared stock',()=>{
 const game=readSave(JSON.stringify(fixture()))
 const c=game.camps[0]
 assert.ok(c.field.h instanceof Float32Array)
 assert.ok(c.site.mask instanceof Uint8Array)
 assert.equal(c.field.water.length,ids.length)
 assert.deepEqual(c.stock,game.stock)
})
test('reject incomplete saves before changing browser storage',()=>{
 const g=fixture()
 g.camps[0].field.h.pop()
 for(const value of [g,{},null,[],{...initial(),camps:[{}]}])assert.throws(()=>readSave(JSON.stringify(value)))
})
test('personal globe uses only public tile endpoints with the supplied key',()=>{
 const style=personalStyle('test_key')
 for(const source of Object.values(style.sources)){
  const url=new URL(source.url)
  assert.equal(url.origin,'https://api.maptiler.com')
  assert.equal(url.searchParams.get('key'),'test_key')
 }
})

import {townFixture} from '../scripts/townFixture.mjs'
test('dense exports keep all plots and zones',()=>{
 const {game,c,cells}=townFixture(18,24)
 c.name='Montréal'
 const text=JSON.stringify(game,(_,v)=>ArrayBuffer.isView(v)?Array.from(v):v)
 const loaded=readSave(text).camps[0]
 assert.equal(Object.keys(loaded.cells).length,cells)
 assert.deepEqual(loaded.zones,c.zones)
})
