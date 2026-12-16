import {track} from './sounds.js'

self.onmessage=({data:kind})=>{
 const {data,rate}=track(kind)
 self.postMessage({kind,data,rate},[data.buffer])
}
