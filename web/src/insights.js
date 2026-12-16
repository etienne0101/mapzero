// Deliberately no SDK, autocapture, cookies, replay or request proxy.
// An absent project token or region means zero PostHog traffic.
export function insights({token,region,language,compact,store,privacy,send=fetch}){
 const configured=/^phc_[a-zA-Z0-9_-]+$/.test(token)&&['eu','us'].includes(region)
 const key='mapzero.metrics',canMeasure=configured&&!privacy
 let user=canMeasure&&store.getItem(key),queue=[],timer,first=false
 const id=()=>crypto.randomUUID()
 let session=user?id():null
 const message=(event,distinct_id,properties)=>({event,timestamp:new Date().toISOString(),properties:{
  distinct_id,$geoip_disable:true,$process_person_profile:false,language,layout:compact?'compact':'wide',...properties
 }})
 async function post(batch){
  const r=await send('https://'+region+'.i.posthog.com/batch/',{
   method:'POST',body:JSON.stringify({api_key:token,batch}),keepalive:true,credentials:'omit',
   headers:{'Content-Type':'application/json'},referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)
  })
  if(!r.ok)throw Error('PostHog')
 }
 function flush(){
  clearTimeout(timer);timer=null
  if(user&&queue.length)post(queue.splice(0)).catch(()=>{})
 }
 function track(event,props={}){
  if(!user)return
  const previous=queue.at(-1)
  if(event==='build_action'&&previous?.event===event&&previous.properties.tool===props.tool&&previous.properties.result===props.result){
   previous.properties.count++;return
  }
  queue.push(message(event,user,{session_id:session,...props}))
  timer??=setTimeout(flush,20000)
  if(queue.length>=24)flush()
 }
 return {
  configured,canMeasure,enabled:()=>!!user,flush,track,
  optIn(yes){
   if(!canMeasure)return
   if(yes){user=id();session=id();store.setItem(key,user);track('metrics_enabled')}
   else{user=null;queue=[];first=false;flush();store.removeItem(key)}
  },
  build(tool,success,day){
   if(!user)return
   if(success&&!first&&tool!=='remove'){first=true;track('first_build',{day,tool})}
   track('build_action',{tool,result:success?'ok':'blocked',count:1})
  },
  async feedback(kind,text){
   if(!configured||!text.trim()||!['bug','idea'].includes(kind))throw Error('Invalid feedback')
   await post([message(kind==='bug'?'bug_reported':'feature_requested',id(),{message:text.trim().slice(0,1500)})])
  }
 }
}

export function feedbackControls(container,metrics,language){
 const t=(fr,en)=>language==='fr'?fr:en
 const bar=document.createElement('div')
 bar.className='feedback-tools'
 bar.innerHTML='<button type="button" data-feedback="bug">'+t('Signaler un bug','Report a bug')+'</button><button type="button" data-feedback="idea">'+t('Proposer une idée','Request a feature')+'</button>'
 container.after(bar)
 if(metrics.canMeasure){
  const label=document.createElement('label'),box=document.createElement('input')
  box.type='checkbox';box.checked=metrics.enabled()
  box.onchange=()=>metrics.optIn(box.checked)
  label.append(box,t(' Partager mes actions de jeu avec PostHog (identifiant aléatoire)',' Share gameplay actions with PostHog (random ID)'))
  bar.append(label)
 }
 for(const button of bar.querySelectorAll('button'))button.onclick=()=>{
  const kind=button.dataset.feedback,modal=document.createElement('dialog')
  modal.className='feedback';modal.setAttribute('aria-labelledby','feedback-title')
  const prompt=kind==='bug'?t('Que s’est-il passé ? Comment le reproduire ?','What happened? How can we reproduce it?'):t('Que veux-tu pouvoir faire ?','What would you like to do?')
  modal.innerHTML=`<form><h1 id="feedback-title">${button.textContent}</h1>
   <label>${prompt}<textarea required maxlength="1500" rows="6" autofocus></textarea></label>
   <small>${metrics.configured?t('PostHog recevra le texte, la langue et le format d’écran. Évite les informations personnelles.','PostHog receives your message, language and screen category. Leave out personal details.'):t('Envoi indisponible. Copie le message pour le partager.','Sending is unavailable. Copy your message to share it.')}</small>
   <p role="status"></p><div><button type="button">${t('Fermer','Close')}</button>
   <button class="gold">${metrics.configured?t('Envoyer','Send'):t('Copier','Copy')}</button></div></form>`
  document.body.append(modal)
  const area=modal.querySelector('textarea'),status=modal.querySelector('p'),submit=modal.querySelector('.gold')
  modal.onclose=()=>modal.remove()
  modal.querySelector('button').onclick=()=>modal.close()
  modal.querySelector('form').onsubmit=async e=>{
   e.preventDefault()
   if(submit.disabled||!area.value.trim())return
   submit.disabled=true;area.readOnly=true
   try{
    if(metrics.configured){
     await metrics.feedback(kind,area.value)
     status.textContent=t('Merci, message envoyé.','Thanks, message sent.')
    }else{
     await navigator.clipboard.writeText(button.textContent+'\n'+area.value)
     status.textContent=t('Copié. Aucun envoi.','Copied. Nothing was sent.')
     submit.disabled=area.readOnly=false
    }
   }catch{
    submit.disabled=area.readOnly=false;area.select()
    status.textContent=t('Échec. Réessaie ou copie ton texte.','Failed. Retry or copy your text.')
   }
  }
  modal.showModal()
 }
}
