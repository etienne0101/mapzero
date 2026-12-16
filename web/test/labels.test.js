import test from 'node:test'
import assert from 'node:assert/strict'
import {label} from '../src/labels.js'

test('Workshop and weather controls use English keys and retain French labels',()=>{
 for (const [key,translation] of Object.entries({'Workshop':'Atelier','Cloud shadows':'Ombres de nuages','Return to game':'Retour au jeu','Solar time':'Heure solaire'})){
  assert.equal(label(key,'en'),key)
  assert.equal(label(key,'fr'),translation)
 }
 assert.equal(label('Unknown','fr'),'Unknown')
})
