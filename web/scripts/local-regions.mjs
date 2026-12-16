// Only keep an approximate climate reference for the largest polygon per code.
import {readFileSync,writeFileSync} from 'node:fs'
const regions=new Map()
for(const [code,w,s,e,n] of JSON.parse(readFileSync(new URL('../public/regions.json',import.meta.url)))){
 const area=(e-w)*(n-s)
 if((regions.get(code)?.area??-1)<area)regions.set(code,{area,point:[+( (w+e)/2 ).toFixed(2),+( (s+n)/2 ).toFixed(2)]})
}
writeFileSync(new URL('../src/localRegions.json',import.meta.url),JSON.stringify(Object.fromEntries([...regions].sort().map(([id,r])=>[id,r.point])))+'\n')
