// Render small mono loops once, locally. Different periods keep the
// breakers, conversations, dishes, hammers and hoofbeats out of sync.
export function track(kind,random=Math.random){
 const rate=22050,length=Math.round((6+random()*3)*rate)
 const data=new Float32Array(length),tau=Math.PI*2
 if(kind==='surf'||kind==='voices'){
  let bass=0,mid=0,treble=0
  for(let i=0;i<length;i++){
   const x=2*random()-1,t=tau*i/length
   bass+=.029*(x-bass);mid+=.16*(x-mid);treble+=.52*(x-treble)
   const swell=.5-.33*Math.cos(2*t)-.17*Math.sin(3*t)
   data[i]=kind==='surf'?(.42+.62*swell)*bass+.19*mid*swell+.15*(treble-mid)*swell**3:.09*(mid-bass)
  }
 }
 function note(at,duration,freq,volume,decay,glide=0,noise=0){
  const start=Math.floor(at*rate)
  for(let j=0;j<duration*rate;j++){
   const u=j/(duration*rate),env=Math.min(1,j/85)*(1-u)**decay
   const phase=tau*freq*(1+glide*u)*j/rate
   data[(start+j)%length]+=volume*env*(Math.sin(phase)+noise*(random()-.5))
  }
 }
 if(kind==='voices'||kind==='market'){
  for(let i=0;i<(kind==='market'?9:36);i++){
   const base=100+random()*130,at=random()*length/rate
   for(let j=0;j<3;j++){
    const pitch=base*(.95+random()*.18),start=at+.167*j,d=.14+random()*.19
    for(const h of [1,2,3,5,8])note(start,d,pitch*h,.02/(1+h*.4),1.5,j===1?.135:-.077)
   }
  }
 }else if(kind!=='surf'){
  const [freq,ratio,duration,volume,noise]={
   hooves:[106,2.47,.077,.17,.84],wood:[236,1.63,.109,.13,1.32],forge:[564,2.67,.48,.076,.38],
   china:[1360,1.81,.23,.052,.22],silver:[2015,1.49,.32,.044,.11]
  }[kind]
  for(let at=.2;at<length/rate;at+=kind==='hooves'?.74:1.39+random()*1.88){
   for(const delay of kind==='hooves'?[0,.105,.338,.465]:[0,.087+random()*.21]){
    const f=freq*(.87+random()*.3),v=volume*(.48+random()*.52)
    note(at+delay,duration,f,v,4,0,noise)
    note(at+delay,duration*.47,f*ratio,v*.62,4)
   }
  }
 }
 const fade=rate*.02
 for(let i=0;i<fade;i++){data[i]*=i/fade;data[length-1-i]*=i/fade}
 return {data,rate}
}
