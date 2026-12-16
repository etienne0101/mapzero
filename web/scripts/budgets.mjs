import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { architecture } from '../src/architecture.js'
import { defaults } from '../src/game.js'
import { ids, shape } from '../src/land.js'
import { townMesh } from '../src/mesh.js'
import { styles } from '../src/styles.js'

function check(label, value, limit) {
  console.log(`${label} : ${value} / ${limit}`)
  if (!(value > 0 && value <= limit)) {
    console.error(`Budget exceeded or empty measurement for ${label}`)
    process.exitCode = 1
  }
}

// Count every local asset, even a new lazy chunk or a file in public/.
const dir = process.argv[2] ?? 'dist'
let raw = 0, compressed = 0, js = 0
for (const file of readdirSync(dir, { recursive: true, withFileTypes: true })) {
  if (!file.isFile()) continue
  const data = readFileSync(join(file.parentPath, file.name))
  const bytes = gzipSync(data, { level: 6 }).length
  raw += data.length
  compressed += bytes
  if (/\.m?js$/i.test(file.name)) js += bytes
}
check('Raw build (bytes)', raw, 6000000)
check('Build gzip (bytes)', compressed, 2000000)
check('JavaScript gzip (bytes)', js, 900000)

// Same flat 21 × 21 district for every palette. Count generated parts,
// not GPU draw calls (the renderer batches many parts together).
const field = { h: new Float32Array(ids.length), water: new Uint8Array(ids.length), cover: new Uint8Array(ids.length) }
const camp = { center: [2, 47], field, site: shape(field, defaults), cells: {}, gridVersion: 3 }
const grid = townMesh(camp)
const hub = grid.lots[grid.hubs[0]]
for (let z = -10; z <= 10; z++) {
  for (let x = -10; x <= 10; x++) {
    const lot = grid.lotAt(hub.col + x, hub.row + z)
    camp.cells[lot.i] = z % 3 === 0 ? { id: 'roman', h: 1 } :
      { id: x % 4 === 0 ? 'cafe' : 'home', h: 3 }
  }
}
const samples = Object.keys(styles).map(style => {
  let parts = 0
  const count = () => { parts++ }
  const geometry = architecture({ ...camp, style }, new Float32Array(grid.lots.length), count, count, grid)
  const vertices = geometry?.attributes.position.count ?? 0
  geometry?.dispose()
  if (!parts) throw new Error(`Empty district for ${style}`)
  return { style, parts, vertices }
})
for (const [metric, limit] of Object.entries({ parts: 58000, vertices: 8200 })) {
  const worst = samples.reduce((a, b) => a[metric] >= b[metric] ? a : b)
  check(`${metric} max (${worst.style})`, worst[metric], limit)
}
