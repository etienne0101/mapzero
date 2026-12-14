import {C,M,N,X,Y,dirs,ids} from './land.js'

// Neighbourhoods stay fixed when the camp expands. A broad, gently sloping
// clearing is a better secondary centre than a point on a cliff or a bank.
export function centres(camp){
 const {site:{anchor,mask},field:{h}}=camp
 const hubs=[anchor]
 for(let k=1;k<5;k++){
  let best=-Infinity,next
  for(const i of ids){
   if(!mask[i])continue
   const d=Math.min(...hubs.map(j=>Math.hypot(X(j)-X(i),Y(j)-Y(i))))
   if(d<16)continue
   let score=Math.min(30,d)-.18*Math.hypot(X(i)-X(anchor),Y(i)-Y(anchor))
   for(const j of dirs){
    score-=mask[i+6*j]?Math.min(3,Math.abs(h[i+6*j]-h[i])*.13):5
   }
   if(score>best){best=score;next=i}
  }
  if(next==null)break
  hubs.push(next)
 }
 return hubs
}
export function parcels(camp){
 const {field:{h,water},site}=camp
 const hubs=camp.hubs??=centres(camp)
 const W=N+1,offsets=new Float32Array(W*W*2)
 // Distance to fixed shores, bridge abutments and the survey boundary.
 const fixed=new Set(site.bridges.flat())
 const margin=Uint8Array.from(ids,i=>water[i]||fixed.has(i)?0:Math.min(8,M-Math.max(Math.abs(X(i)),Math.abs(Y(i)))))
 for(let r=0;r<8;r++)for(const i of ids)if(margin[i]>r+1&&dirs.some(d=>margin[i+d]===r))margin[i]=r+1
 for(let z=4;z<N-3;z++)for(let x=4;x<N-3;x++){
  const i=z*N+x,u=x-M-.5,v=z-M-.5
  const edge=Math.min(margin[i],margin[i-1],margin[i-N],margin[i-N-1])/8
  if(!edge)continue
  let dx=0,dz=0
  for(const [k,j] of hubs.entries()){
   const a=u-X(j),b=v-Y(j),r=Math.hypot(a,b)
   const strength=Math.exp(-r*r/200)
   // Bow both families of streets into rounded rings. A small rotation
   // changes the local alignment without a seam between neighbourhoods.
   const twist=(k%2?-.24:.24)*strength
   dx-=strength*a*.48*b*b/(a*a+b*b+3)+twist*b
   dz-=strength*b*.48*a*a/(a*a+b*b+3)-twist*a
  }
  // Displace steep rows toward their local contour using a smoothed gradient.
  const gx=h[i+3]-h[i-3],gz=h[i+3*N]-h[i-3*N]
  const local=(h[i+3]+h[i-3]+h[i+3*N]+h[i-3*N])*.25-h[i]
  const influence=local/(12+gx*gx+gz*gz)
  const k=2*(z*W+x)
  offsets[k]=edge*(dx+.52*Math.sin(v*.21+u*.058)+gx*influence*2)
  offsets[k+1]=edge*(dz+.47*Math.cos(u*.23-v*.047)+gz*influence*2)
 }
 // Short relaxation and a Lipschitz bound keep all four corners ordered.
 const scratch=offsets.slice()
 for(let pass=0;pass<5;pass++){
  for(let k=2*W+2;k<offsets.length-2*W-2;k++)
   scratch[k]=(offsets[k]*4+offsets[k-2]+offsets[k+2]+offsets[k-2*W]+offsets[k+2*W])/8
  offsets.set(scratch)
 }
 for(let pass=0;pass<8;pass++){
  for(let k=2*W;k<offsets.length-2*W;k+=2)for(const d of [2,2*W]){
   const a=offsets[k+d]-offsets[k],b=offsets[k+d+1]-offsets[k+1],len=Math.hypot(a,b)
   if(len<=.37)continue
   const q=.5*(len-.37)/len
   offsets[k]+=a*q;offsets[k+1]+=b*q;offsets[k+d]-=a*q;offsets[k+d+1]-=b*q
  }
 }
 function at(x,z){
  const a=x+M+.5,b=z+M+.5,u=Math.floor(a),v=Math.floor(b)
  if(u<0||v<0||u>=N||v>=N)return [x,z]
  const k=2*(u+W*v),s=a-u,t=b-v
  const blend=j=>(1-t)*((1-s)*offsets[j]+s*offsets[j+2])+t*((1-s)*offsets[j+2*W]+s*offsets[j+2*W+2])
  return [x+blend(k),z+blend(k+1)]
 }
 function inverse(x,z){
  let a=x,b=z
  for(let n=0;n<10;n++){
   const [u,v]=at(a,b)
   a+=x-u;b+=z-v
  }
  return C+Math.round(a)+N*Math.round(b)
 }
 return {at,inverse,offsets,hubs}
}
