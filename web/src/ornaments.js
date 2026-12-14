import * as T from 'three'

// A single mipmapped sheet shared by every monument. The gutter keeps
// neighbouring tiles apart when the camera moves away from the facade.
export const motif={glass:0,rose:1,arabesque:2,arcade:3,shutter:4,door:5,medallion:6,lotus:7,frieze:8,carving:9,lattice:10,clock:11}
export function ornaments(){
 const sheet=document.createElement('canvas')
 sheet.width=512;sheet.height=384
 const c=sheet.getContext('2d'),pi=Math.PI,tau=pi*2
 const ink='#19283d',stone='#edcf96',bronze='#b58043',gold='#ffda75',blue='#227dac',red='#d74742',jade='#1c9584'
 function tile(n,bg){
  c.setTransform(1,0,0,1,n%4*128,Math.floor(n/4)*128)
  c.fillStyle=bg;c.fillRect(0,0,128,128)
  c.translate(64,64);c.scale(.94,.94);c.lineJoin='round'
 }
 function line(color,width,...p){
  c.beginPath();c.moveTo(...p.shift())
  for(const a of p)c.lineTo(...a)
  c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function dot(x,y,r,fill,stroke=ink,width=2){
  c.beginPath();c.arc(x,y,r,0,tau)
  c.fillStyle=fill;c.fill();c.strokeStyle=stroke;c.lineWidth=width;c.stroke()
 }
 function petal(count,r,a,b,colors){
  c.save()
  for(let j=0;j<count;j++){
   c.beginPath();c.ellipse(0,-r,a,b,0,0,tau)
   c.fillStyle=colors[j%colors.length];c.fill()
   c.strokeStyle=ink;c.lineWidth=2;c.stroke()
   c.rotate(tau/count)
  }
  c.restore()
 }
 function rim(){
  for(const [w,col] of [[8,bronze],[3,stone]]){
   c.lineWidth=w;c.strokeStyle=col;c.strokeRect(-59,-59,118,118)
  }
 }
 tile(motif.glass,'#163d65')
 for(let x=-45;x<=45;x+=18)for(let y=-54;y<60;y+=18){
  c.fillStyle=[blue,red,'#56c8cd','#3654ac'][Math.abs((x+2*y)/9)%4]
  c.beginPath();c.moveTo(x,y-9);c.lineTo(x+8,y);c.lineTo(x,y+9);c.lineTo(x-8,y);c.fill()
 }
 for(const x of [-27,27]){
  dot(x,10,21,ink,gold,3)
  c.save();c.translate(x,10);petal(6,10,5,8,[red,blue]);dot(0,0,5,gold);c.restore()
  line(stone,5,[x-24,55],[x-24,-18],[x,-45],[x+24,-18],[x+24,55])
 }
 dot(0,-36,15,blue,stone,4);dot(0,-36,8,red,gold)
 line(stone,4,[-54,37],[54,37]);rim()
 tile(motif.rose,stone)
 dot(0,0,60,ink,bronze,5)
 petal(12,39,10,19,[red,blue,'#536ac4',jade])
 petal(12,44,5,8,[gold,'#8ce7fa'])
 dot(0,0,25,blue,stone,3);petal(8,15,6,9,[red,gold]);dot(0,0,8,gold)
 for(const n of [motif.arabesque,motif.lattice,motif.lotus]){
  tile(n,n===2?'#146885':n===7?'#183956':'#803520')
  if(n===10)for(let j=-48;j<=48;j+=16){
   line(gold,3,[j,-56],[j,56]);line(stone,2,[-56,j],[56,j])
  }
  if(n===7)for(const s of [-1,1])for(let j=0;j<5;j++)line(gold,3,[0,46],[s*(10+j*10),20-j*13],[0,-46])
  else for(const x of [-31,31])for(const y of [-31,31]){
   c.save();c.translate(x,y)
   for(let j=0;j<2;j++){c.rotate(pi/4);c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(-20,-20,40,40)}
   dot(0,0,13,jade,gold);dot(0,0,5,stone);c.restore()
  }
  rim()
 }
 for(const n of [motif.arcade,motif.shutter,motif.door]){
  tile(n,ink)
  const wood=n===5
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
   c.fillStyle=wood?(i%2?'#91492b':'#743621'):['#46829a','#377391','#32647d','#204454'][j]
   c.fillRect(-49+i*25,-49+j*25,22,22)
  }
  if(n===3)for(const [r,col] of [[54,bronze],[48,stone],[41,ink]]){
   c.beginPath();c.arc(0,0,r,pi,tau);c.strokeStyle=col;c.lineWidth=6;c.stroke()
  }
  line(stone,4,[0,-54],[0,54])
  if(wood)for(const s of [-1,1])dot(s*10,13,5,gold)
  else line(stone,4,[-53,-1],[53,-1])
  rim()
 }
 tile(motif.medallion,'#a36538');dot(0,0,55,'#346374',stone,5);petal(12,27,7,20,[stone,gold]);dot(0,0,12,gold)
 tile(motif.frieze,'#8c4e2d')
 for(let x=-56;x<56;x+=56)line(gold,8,[x,46],[x,-42],[x+40,-42],[x+40,20],[x+18,20],[x+18,-14])
 rim()
 tile(motif.carving,'#792f21')
 for(const s of [-1,1]){
  dot(s*28,-18,22,stone);dot(s*24,-17,13,ink);dot(s*20,-23,4,gold)
  line(jade,10,[s*56,14],[s*28,39],[0,16])
 }
 rim()
 tile(motif.clock,stone)
 dot(0,0,56,'#f8dfa9',bronze,5)
 for(let j=0;j<12;j++){line(ink,4,[0,-49],[0,-38]);c.rotate(pi/6)}
 line(ink,6,[-22,-15],[0,0],[13,-34]);dot(0,0,6,gold)
 const map=new T.CanvasTexture(sheet)
 map.colorSpace=T.SRGBColorSpace
 return map
}
