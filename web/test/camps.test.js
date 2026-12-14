import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,removeCamp} from '../src/game.js'
test('supprimer un camp ferme ses liaisons et renumérote les autres',()=>{
 const g=initial()
 g.camps=['A','B','C','D'].map(name=>({name}))
 g.roads=[{a:0,b:1},{a:2,b:3},{a:1,b:3}]
 g.shipping=[{a:1,b:2},{a:0,b:3}]
 g.transit=[{a:3,b:0,due:4}]
 g.mail=[{a:1,b:0},{a:3,b:2}]
 assert.equal(removeCamp(g,1).name,'B')
 assert.deepEqual(g.camps.map(c=>c.name),['A','C','D'])
 assert.deepEqual(g.roads,[{a:1,b:2}])
 assert.deepEqual(g.shipping,[{a:0,b:2}])
 assert.deepEqual(g.transit,[{a:2,b:0,due:4}])
 assert.deepEqual(g.mail,[{a:2,b:1}])
})
