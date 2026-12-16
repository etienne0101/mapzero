import {manifest} from './provisions.js'
import {navigateWater} from './navigation.js'
import {seaLink,portOf,openLine,remaining} from './ports.js'
import {route} from './routes.js'
import {days,fare,pave,send,roadBetween,keys,floors} from './game.js'

export function logistics(g,world,current,{esc,num,commit}){
 const dialog=document.createElement('dialog')
 document.body.append(dialog);dialog.className='post'
 dialog.onclose=()=>dialog.remove()
 const a=g.camps.indexOf(current)
 let b=g.camps.findIndex((_,i)=>seaLink(g,a,i)||roadBetween(g,a,i)),ticket,version=0
 if(b<0)b=a===0?1:0
 let sea=portOf(current)!=null
 const $=s=>dialog.querySelector(s)
 const message=m=>$('.status').textContent=m
 const cargo=(goods,books)=>[...goods,books].map((n,j)=>n?n+' '+([...keys,'livre(s)'][j]):'').filter(Boolean).join(' · ')
 function render(){
  const r=sea?seaLink(g,a,b):roadBetween(g,a,b),target=g.camps[b]
  const free=sea&&r?remaining(g,r,a):null
  const ready=target&&portOf(target)!=null&&portOf(current)!=null
  const convoy=(g.transit??[]).filter(m=>!!m.sea===sea&&(m.a===a&&m.b===b||m.a===b&&m.b===a))
  const summary=convoy.map(m=>'<div>'+(m.a===a?'↗ Départ':'↙ Arrivée')+' J'+(m.a===a?m.sent:m.due)+' · '+
   [manifest(m),cargo(m.goods,0)].filter(Boolean).join(' · ')+'</div>').join('')
  const history=g.mail.filter(m=>m.a===a||m.b===a).reverse().map(m=>`
   <article class="mail"><small>${m.received?'Livré':'En route'} ${m.sea?'· ⚓':''} · J${m.due}　${esc(g.camps[m.a].name)} → ${esc(g.camps[m.b].name)}</small>
    <div>${m.visitors?m.visitors+' voyageurs · ':''}${cargo(m.goods,m.books)} ${m.plan?' · Savoir transmis · '+esc(g.catalog[m.plan].name):''}</div>
    ${m.letter?'<blockquote>'+esc(m.letter)+'</blockquote>':''}</article>`).join('')
  dialog.innerHTML=`<header><div><small class="kicker">RELAIS DE POSTE　 /　 JOUR ${g.day}</small><h1>${esc(current.name)}</h1></div><button id="done">Fermer</button></header>
   <section><h2>Transport</h2>
   <button id="land" class="${sea?'':'gold'}">Route</button> <button id="sea" class="${sea?'gold':''}">⚓ Port</button>
   ${sea?'<p>Construis un port sur chaque rive et relie chaque quai à une rue pour voir les livraisons en ville. Navigation · 60 km/jour.</p>':''}
   ${!target?'<p>Fonde un deuxième camp pour établir une liaison.</p>':`
    <label>Destination　<select id="dest">${g.camps.map((c,i)=>i===a?'':`<option value="${i}" ${b===i?'selected':''}>${esc(c.name)}${(sea?seaLink:roadBetween)(g,a,i)?' · Relié':sea&&portOf(c)!=null?' · Port':''}</option>`).join('')}</select></label>
    ${r?`<p>${sea?'Ligne maritime ou fluviale':'Route ouverte'} · ${num(r.km)} km · Livraison au jour ${g.day+days(g,r)}</p>
     <article class="mail"><label><input type="checkbox" id="auto" ${r.paused?'':'checked'}> Échanges automatiques dans les deux sens</label>
     <p>Les visiteurs rentrent chez eux. Les surplus alimentent le voisin après mise en réserve des besoins locaux. Les trajets engagés vont à leur terme.</p>
     <small>${summary||'Aucun convoi automatique en circulation'}</small></article>
     ${sea?(r.path?'':'<button id="link">Calculer le tracé navigable</button>')+' <button id="unlink">Fermer la ligne</button>':''}
     <h2>Envoi manuel</h2><form>
     ${sea?'<label>Reste aujourd’hui · '+free.goods+' unités de fret · '+free.people+' voyageurs<br>Voyageurs en visite<input type="number" name="passengers" min="0" max="'+Math.max(0,free.people)+'" value="0"  required></label>':''}<div class="grid">${[...keys,'Livres'].map((k,j)=>`<label>${k} · ${current.stock[j]??current.books} disponibles<input type="number" name="v${j}" min="0" max="${current.stock[j]??current.books}" value="0" required></label>`).join('')}</div>
     <p><label>Transmettre un savoir　<select name="plan"><option value="">Aucun</option>${Object.entries(g.catalog).filter(([id])=>Object.values(g.catalog).some(t=>t.requires===id)&&(floors(current,id)||current.plans.includes(id))&&!target.plans.includes(id)).map(([id,t])=>`<option value="${id}">${esc(t.name)}</option>`).join('')}</select></label></p>
     <small>Une papeterie et une bibliothèque produisent des livres ensemble. Joins un livre pour transmettre un savoir et satisfaire le prérequis correspondant à destination.</small>
     <textarea name="letter" maxlength="500" aria-label="Lettre" placeholder="Écrire une lettre au camp…"></textarea>
     <button class="gold">Envoyer ${sea?'le bateau':'la calèche'}</button></form>`:sea?
     (ready?'<p><button id="link" class="gold">Ouvrir la ligne par bateau</button></p>':'<p>Il faut un port dans chacun des deux camps.</p>'):`
     ${(()=>{const w=(g.trails??[]).find(t=>t.a===a&&t.b===b||t.a===b&&t.b===a);return w?`<article class="mail"><small>Chemin naturel · ${num(w.km)} km · ${days(g,w)} j à pied${w.boats?.length?' · '+w.boats.length+' traversée'+(w.boats.length>1?'s':'')+' en barque':''}</small><p>Sans route, voyageurs et porteurs passent quand même, plus lentement et en petit nombre. Une route accélère les échanges.</p>${summary?'<small>'+summary+'</small>':''}</article>`:''})()}
     <p>Les petites routes et pistes sont prioritaires. Les tronçons manquants sont tracés en suivant le relief. Le camp de départ finance les travaux.</p>
     <div id="quote"><button id="find">Chercher un tracé</button></div>`}
   `}
   <p class="status" role="status"></p>
   <h2>Registre postal</h2>${current.plans.length?'<p>Savoirs reçus · '+current.plans.map(k=>esc(g.catalog[k].name)).join(', ')+'</p>':''}
   ${history||'<small>Aucune expédition pour ce camp.</small>'}</section>`
  $('#done').onclick=()=>dialog.close()
  $('#sea').onclick=()=>{sea=true;version++;render()}
  $('#land').onclick=()=>{sea=false;version++;render()}
  if(!target)return
  $('#dest').onchange=e=>{b=Number(e.target.value);version++;render()}
  if(current.generated||target.generated||!world?.style&&!r){
   message('Les nouvelles liaisons nécessitent deux camps sur le globe.')
   for(const button of dialog.querySelectorAll('#link,#find'))button.disabled=true
   return
  }
  if(r)$('#auto').onchange=e=>{r.paused=!e.target.checked;commit();render()}
  if(sea&&ready&&$('#link'))$('#link').onclick=async e=>{
   const n=++version
   e.target.disabled=true;message('Recherche des chenaux navigables…')
   try{
    if(!world?.style)throw Error('Carte indisponible. Réessaie une fois l’atlas chargé.')
    const route=await navigateWater(current,target,world.style)
    if(!dialog.open||n!==version||!e.target.isConnected)return
    if(r)Object.assign(r,route,{afloat:true})
    else{
     const error=openLine(g,a,b,route)
     if(error)return message(error)
    }
    world.pins(g.camps,g.roads,g.shipping)
    commit();render();message('Tracé enregistré sur le globe. Échanges automatiques dès le prochain jour.')
   }catch(err){if(n===version&&dialog.open)message(err.message)}
   finally{e.target.disabled=false}
  }
  if(sea&&!r)return
  if(sea)$('#unlink').onclick=()=>{
   g.shipping=g.shipping.filter(line=>line!==r)
   world?.pins(g.camps,g.roads,g.shipping)
   commit();render();message('Ligne fermée. Les traversées engagées continuent.')
  }
  if(!r)$('#find').onclick=async()=>{
   const n=++version
   $('#find').disabled=true;message('Recherche sur la voirie locale…')
   try{
    const result=await route(current,target,world.style,m=>{if(n===version&&dialog.open)message(m)})
    if(n!==version||!dialog.open)return
    ticket={...result,a,b}
    const [wood,stone]=fare(g,ticket)
    $('#quote').innerHTML=`<p>${num(ticket.km)} km · ${days(g,ticket)} j de voyage<br>${ticket.newKm?'À aménager · '+num(ticket.newKm)+' km　Existant · '+num(ticket.km-ticket.newKm)+' km':'Voirie existante'}<br>Bois ${wood} / ${current.stock[0]}　Pierre ${stone} / ${current.stock[1]}</p><button id="pave" class="gold">Construire la route</button>`
    message('')
    $('#pave').onclick=()=>{
     const error=pave(g,ticket)
     if(error)return message(error)
     world.pins(g.camps,g.roads);commit();render();message('Route ouverte et visible sur le globe.')
    }
   }catch(e){if(n===version&&dialog.open){message(e.message);$('#find').disabled=false}}
  }
  else $('form').onsubmit=e=>{
   e.preventDefault()
   const data=new FormData(e.target)
   const error=send(g,a,b,keys.map((_,j)=>Number(data.get('v'+j))),Number(data.get('v5')),data.get('plan'),data.get('letter'),sea,Number(data.get('passengers')))
   if(error)return message(error)
   commit();render();message((sea?'Bateau parti.':'Calèche partie.')+' Arrivée prévue au jour '+(g.day+days(g,r))+'.')
  }
 }
 render();dialog.showModal()
}
