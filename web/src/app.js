import {label} from './labels.js'
import {readSave,revive} from './saves.js'
import {keySlot} from './atlasKey.js'
import {insights,feedbackControls} from './insights.js'
import {terrainPicker} from './localLand.js'
import {modules,garrison} from './defence.js'
let fortified=false,fortPart=0
import {profiles,restyle} from './urban.js'
import {language,localize,translate} from './i18n.js'
import {icon,toolButton,resource} from './hud.js'
import {isShop} from './commerce.js'
import {edits} from './history.js'
import {isZone,gardens,monuments,zoneName,reserve,suggestions,instalment} from './zones.js'
import {isLine} from './lines.js'
import {terrace,finishes} from './roadside.js'
import {isStreet,widthLabel} from './streets.js'
import gameStyles from './style.css?inline'
// Keep the controls legible even when the browser blocks the separate CSS request.
const styleSheet=document.createElement('style')
styleSheet.textContent=gameStyles
document.head.append(styleSheet)
const compactUI=matchMedia('(max-width: 850px), (max-height: 580px)')
import {survey} from './tiles'
import {region,options,styles} from './styles.js'
import {logistics} from './logistics.js'
import {statistics} from './stats.js'
import {portLevel} from './ports.js'
import {naturalPath,navigateWater} from './navigation.js'
import {bridgeTypes} from './waterfront.js'
import {landscape} from './biomes.js'
import {shape,overlaps,extendToward,enlarge} from './land'
import {initial,migrate,keys,capacity,production,build,reason,advance,population,bounds,applyRules,quoteLine,removeCamp} from './game'
const $=q=>document.querySelector(q)
const layer=$('aside'),tools=$('#tools'),dock=$('#dock'),dialog=$('#editor')
const english=language==='en'
const welcome=layer.innerHTML
const guide=(english?'<a class="guide" href="/guide/">How to play Plop Town</a>':'<a class="guide" href="/fr/">Guide de Plop Town</a>')+' · <a class="guide" href="/about/'+(english?'':'#fr')+'">'+(english?'Our story':'Le projet')+'</a>'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const num=n=>n.toLocaleString(language,{maximumFractionDigits:2})
const labels=['Bois','Pierre','Briques','Fer','Or']
const glyphs=['♠','⬟','▤','⬢','◆']
const relays=[['Étang',1.304,47.5833],['Forêt',1.2795,47.578]]
const island=[1.3165,47.5741]
const presets=[['Val du Pô',10.32,45.12],['Saint-Laurent',-73.57,45.52],['Nil',31.25,30.05],['Loire',1.33,47.58]]
const btn=(act,text,cl='',attrs='')=>'<button data-act="'+act+'" class="'+cl+'" '+attrs+'>'+text+'</button>'
const restoreButton=()=>btn('restore',english?'Open a save (.json)':'Ouvrir une sauvegarde (.json)','full restore','type="button"')
const trial=new URLSearchParams(location.search).has('essai')
const storage=trial?sessionStorage:localStorage
const store='mapzero.solo.1'
const g=migrate(JSON.parse(storage.getItem(store)||'null',revive)??initial())
localize(g)
const metrics=insights({token:trial?'':import.meta.env.VITE_POSTHOG_TOKEN,region:import.meta.env.VITE_POSTHOG_REGION,
 language,compact:compactUI.matches,store:localStorage,privacy:navigator.doNotTrack==='1'||navigator.globalPrivacyControl})
metrics.track('game_opened',{returning:g.camps.length>0,day:g.day})
document.addEventListener('visibilitychange',()=>{if(document.hidden)metrics.flush()})
addEventListener('pagehide',metrics.flush)
document.addEventListener('change',e=>{
 if(e.target.matches('.weather select'))metrics.track('weather_changed',{weather:e.target.value})
})
let offline=new URLSearchParams(location.search).has('local')||sessionStorage.getItem('mapzero.offline')==='1'
const local=c=>c.generated?Object.keys(styles):options(c.code,c.center[1])
let atlasStatus=Number(sessionStorage.getItem('mapzero.status'))
function atlasHelp(){
 const limited=[402,429].includes(atlasStatus)
 const message=limited?(english?'MapTiler request limit reached.':'Limite de requêtes MapTiler atteinte.'):
 [401,403].includes(atlasStatus)?(english?'Key or website not authorized.':'Clé ou domaine non autorisé.'):
 atlasStatus?(english?'Globe unavailable.':'Globe indisponible.'):''
 return (message?'<p role="status">'+message+' '+(english?'Your camps are still available.':'Tes camps restent accessibles.')+'</p>':'')+
 '<details class="atlas-help"><summary>'+(english?'Use my MapTiler key':'Utiliser ma clé MapTiler')+'</summary>'+
 '<ol><li><a target="_blank" rel="noopener noreferrer" href="https://cloud.maptiler.com/account/keys/">'+(english?'Sign in or create an account':'Se connecter ou créer un compte')+' ↗</a></li><li>'+
 (english?'Choose New key. Allow this origin':'Choisis New key. Autorise cette origine')+' <code>'+esc(location.origin)+'</code></li><li>'+
 (english?'Paste the public API key only. This tab will use your quota.':'Colle uniquement la clé API publique. Cet onglet utilisera ton quota.')+'</li></ol>'+
 '<input id="atlas-key" type="password" autocomplete="off" spellcheck="false" aria-label="MapTiler API key" placeholder="MapTiler API key">'+
 btn('connect',english?'Open globe':'Ouvrir le globe','full gold')+'</details>'+
 (sessionStorage.getItem(keySlot)?btn('forget',english?'Forget my key':'Oublier ma clé','sub'):'')
}
function withoutAtlas(status=0){
 if(offline)return
 atlasStatus=status;sessionStorage.setItem('mapzero.status',String(status))
 offline=true
 sessionStorage.setItem('mapzero.offline','1')
 world?.dispose();world=null
 request++;proposal=null;busy=false
 render()
}
function variants(c){
 const ids=local(c)
 return '<label class="local"><small>Architecture · '+esc(c.code||'Locale')+'</small><select id="architecture">'+ids.map(id=>'<option value="'+id+'" '+(id===(c.style||ids[0])?'selected':'')+'>'+styles[id].name+'</option>').join('')+'</select></label>'
}
document.addEventListener('change',e=>{
 if(current&&e.target.id==='architecture'){
  historyLog.begin();current.style=e.target.value;historyLog.end();model.refresh();model.redraw();save();render()
 }
})

let historyLog,dragging=false
const finish={woodDeck:0,flowerDeck:0}
const streetStyles={}
let routeMode=''
let followStreet=false
let elevated=false,porchMode=false
let tab='buildings',variant='vegetable',bridgeKind='wood',panel=false,snap=true,linear=false,folded=false
const categories={buildings:'Bâtir',ways:'Voirie',shops:'Commerces',garden:'Jardins',monument:'Monuments'}
const shortcuts=Object.keys(categories)
const lastTool={}
function navigate(){
 folded=true;selected='nav';model.refresh();render()
}
function undo(redo=false){
 model.refresh()
 if(historyLog.move(redo)){model.redraw();render();save();say(redo?'Modification rétablie':'Modification annulée')}
 else say(redo?'Rien à rétablir':'Aucune modification à annuler aujourd’hui')
}
const inTab=(id,group=tab)=>group==='shops'?isShop(id):group==='ways'?terrace(id)||isStreet(id)||id==='wall':group==='buildings'?id!=='pasture'&&!terrace(id)&&!isShop(id)&&!isStreet(id)&&!isZone(id)&&id!=='wall':group===id
function matching(c){
 return suggestions(c.code,c.style||local(c)[0])
}
function projects(c){
 const active=Object.values(c.zones??{}).filter(z=>z.done<z.days)
 if(!active.length)return ''
 return '<section class="works"><small>Chantiers · '+active.length+'</small>'+active.map(z=>{
  const due=instalment(z)
  const need=due.map((v,j)=>v>c.stock[j]?(v-c.stock[j])+' '+labels[j].toLowerCase():'').filter(Boolean)
  return '<div><b>'+zoneName(z)+'</b> '+z.done+' / '+z.days+' j</div><progress max="'+z.days+'" value="'+z.done+'"></progress>'+(need.length?'<small class="error">Manque '+need.join(', ')+'</small>':'')
 }).join('')+'</section>'
}
function toolbar(c){
 const category=Object.entries(categories).map(([id,label],j)=>btn(id,icon(id)+'<span>'+label+'</span><kbd>'+(j+1)+'</kbd>',!folded&&tab===id&&selected!=='remove'?'chosen':'','title="'+label+' · '+(j+1)+'" aria-label="'+label+'"')).join('')
 const crossing=selected==='bridge'||selected==='quay'
 const ordinary=isStreet(selected)&&!isLine(selected)&&!crossing
 const arches=(tab==='buildings'||tab==='shops')&&g.catalog[selected]&&!['port','marina','quarry','gold'].includes(selected)
 const porch=arches?btn('porch','Porche','mode','aria-pressed="'+porchMode+'"'):''
 const design=profiles[selected]&&selected!=='cycleway'&&!(selected==='boulevard'&&streetStyles.boulevard===2)&&(!elevated||selected==='pedestrian'&&streetStyles.pedestrian===2)?'<select class="street-style" aria-label="Profil de rue">'+profiles[selected].map((name,k)=>'<option value="'+k+'" '+(k===(streetStyles[selected]??0)?'selected':'')+'>'+name+'</option>').join('')+'</select>':terrace(selected)?finishes[selected].map((label,k)=>btn('finish:'+k,label,'mode','aria-pressed="'+(finish[selected]===k)+'"')).join(''):arches&&!porchMode?btn('follow','Suivre la rue','mode','aria-pressed="'+followStreet+'"'):''
 const bridgeMode=isStreet(selected)&&!crossing?btn('elevated','Pont','mode','aria-pressed="'+elevated+'"'):''
 const duty=['wall','fortress'].includes(selected)?garrison(c.cells):null
 const military=selected==='wall'?['Mur simple','Mur fortifié'].map((s,k)=>btn('walltype:'+k,s,'mode','aria-pressed="'+(!!k===fortified)+'"')).join(''):selected==='fortress'?modules.map((s,k)=>btn('module:'+k,s,'mode','aria-pressed="'+(fortPart===k)+'"')).join(''):''
 const hint=selected==='marina'?'Deux points · Les familles aisées amarrent leurs bateaux ici.':!snap&&['quay','port'].includes(selected)?'Deux clics · Tracé libre depuis la rive, jusque sur l’eau':duty?'Gardes mobilisés '+duty.needed+' / '+duty.available+(selected==='wall'?' · 1 par tranche de 15 cases':''):selected==='manor'?'Une famille par manoir, ailes comprises':selected==='castle'?'Deux familles par étage habitable et par case':selected==='pasture'?'Clic pour ajouter une parcelle · Glisser pour délimiter un pré · Clic droit pour retirer':bridgeMode&&elevated&&selected==='pedestrian'&&streetStyles.pedestrian===2?'Passerelle couverte · Deux appuis':bridgeMode&&elevated?'Deux appuis · Pente maxi '+g.rules.bridgeGrade+' % · Pierre puis bois':terrace(selected)?'Glisser pour regrouper':arches&&followStreet&&!porchMode?'Glisser le long du trottoir':arches&&porchMode?'Clic pour percer · Glisser pour traverser ou prolonger · Clic droit pour refermer':!snap&&g.catalog[selected]&&!isStreet(selected)&&!isLine(selected)&&!isZone(selected)&&!['gold','port','quarry'].includes(selected)?'Glisser pour tracer · Clic pour surélever · Maj pour déplacer la vue':selected==='cycleway'?'Deux clics · Diagonales et trajets rapides à vélo':crossing?(selected==='bridge'?bridgeTypes[bridgeKind].name+' · Clique sur deux rives, dans n’importe quelle direction · '+g.rules.span+' m au plus':'Quai · Deux clics près de l’eau, même sur la mer'):selected==='port'?'Port · Clique à côté pour étendre, dessus pour surélever':selected==='quarry'?'Carrière · Clique sur une case libre pour extraire de la pierre':isLine(selected)||ordinary&&(linear||!snap||selected==='cycleway'||selected==='pedestrian'&&streetStyles.pedestrian===3)?'A puis B · Maj au dernier clic pour continuer':isZone(selected)?'Deux coins opposés · Clic droit pour annuler':selected==='remove'?'Cliquer ou glisser pour effacer':tab==='shops'?'Gauche · Agrandir   /   Maison pour un logement   /   Droit · Retirer':ordinary?'Glisser pour tracer · Clic droit pour effacer':'Gauche · Bâtir ou surélever   /   Droit · Creuser ou retirer'
 const toggle=btn('snap',icon('grid',15)+(snap?'Grille ✓':'Libre'),'mode','aria-pressed="'+snap+'" title="Grille ou tracé libre"')
 const mode=ordinary&&snap&&selected!=='cycleway'?btn('mode',icon(linear?'free':'route',15)+(linear?'Tracé libre':'Point à point'),'mode','title="Changer de tracé · X"'):''
 const shape=selected==='path'&&!elevated&&c.footprints?.length?btn('trail','Aménager le chemin','mode','aria-pressed="'+!!routeMode+'"'):''
 const action=toolButton('nav','Explorer · Échap','nav',folded?'chosen':'')+toolButton('undo','Annuler · ⌘ Z')+toolButton('redo','Rétablir · ⌘ Y')
 let items=''
 if(isZone(tab)){
  if(tab==='garden'&&g.catalog.pasture.enabled){
   const b=g.catalog.pasture,why=reason(g,c,'pasture')
   items+=btn('choose:pasture',esc(b.name)+'<small>'+(esc(why)||costMarkup(b)+' / case')+'</small>',selected==='pasture'?'gold':'',why?'disabled':'')
  }
  const names=tab==='garden'?gardens:monuments
  const choices=tab==='garden'?[]:matching(c)
  const b=g.catalog[tab],why=reason(g,c,tab)
  for(const id of new Set([...choices,...Object.keys(names)])){
   const local=choices.includes(id)
   const note=esc(why)||((local?'★ ':'')+costMarkup(b)+' / case')
   items+=btn('variant:'+id,esc(names[id])+'<small>'+note+'</small>',selected===tab&&variant===id?'gold':local?'match':'',why?'disabled':'')
  }
 }else for(const [id,b] of Object.entries(g.catalog)){
  if(!b.enabled||!inTab(id))continue
  const why=reason(g,c,id)
  const sample=tab==='ways'?'<i class="pave '+id+'"></i>':''
  const width=id==='wall'?'1 bord':isStreet(id)?widthLabel(id):''
  if(id==='bridge'){
   // One button per bridge type, each with its own price per parcel.
   for(const [k,t] of Object.entries(bridgeTypes))items+=btn('span:'+k,'<strong>'+esc(t.name)+'</strong><small>'+(why?'◇ '+esc(why):'≤ '+g.rules.span+' m · '+price({cost:t.cost}))+'</small>',selected==='bridge'&&bridgeKind===k?'gold':'',why?'disabled':'')
   continue
  }
  if(id==='boulevard'&&g.catalog.cycleway.enabled)items+=btn('greenway','<i class="pave greenway"></i><strong>Boulevard cyclable</strong><small>2 cases · '+costMarkup(b)+'</small>',selected===id&&streetStyles[id]===2?'gold':'',why||reason(g,c,'cycleway')?'disabled':'')
  items+=btn('choose:'+id,sample+'<strong>'+esc(b.name)+'</strong>'+'<small>'+(why?'◇ '+esc(why):(width?width+' · ':'')+costMarkup(b))+'</small>',id===selected&&!(id==='boulevard'&&streetStyles[id]===2)?'gold':'',why?'disabled':id==='quarry'?'title="Carrière · R"':'')
 }
 const palette=folded?'':'<div class="palette">'+toolButton('prev','Outils précédents')+'<div class="items">'+items+'</div>'+toolButton('more','Outils suivants')+'</div>'
 return palette+'<div class="belt"><div class="edit">'+action+'</div><div class="switch">'+category+'</div>'+toolButton('choose:remove','Gomme · G','remove',selected==='remove'?'chosen':'')+'</div>'+(folded?'':'<div class="hint">'+toggle+bridgeMode+(bridgeMode&&elevated||routeMode?'':mode)+military+porch+design+shape+(shape&&routeMode?'Clique sur un sentier':hint)+'</div>')+(c.generated?'':'<small class="credit">© MapTiler · © OpenStreetMap contributors</small>')
}
let world,current=null,model,proposal,busy=false,request=0,zoom=1,selected='home',notice
// Every pair of camps within reach gets a natural way, surveyed in the
// background over the relief and the water: footpaths, and rowing boats
// where no bridge crosses. Trade and visits use it until a road is built.
let linking=false
const unlinked=new Set()
// Heavy surveys wait until the player is back on the globe and the browser
// is idle, so they never stall play inside a camp.
const calm=async()=>{
 while(current||document.hidden)await new Promise(r=>setTimeout(r,3000))
 await new Promise(r=>(window.requestIdleCallback??setTimeout)(r,{timeout:1500}))
}
async function linkCamps(){
 if(linking||!world?.style)return
 linking=true
 try{
  g.trails??=[]
  // Lines surveyed before river routes kept to the water: trace them again.
  for(const r of g.shipping??[]){
   if(!r.path||r.afloat)continue
   await calm()
   try{Object.assign(r,await navigateWater(g.camps[r.a],g.camps[r.b],world.style),{afloat:true});world.pins(g.camps,g.roads,g.shipping,g.trails);save()}
   catch(error){r.afloat=true;console.warn('Ligne fluviale',error.message)}
  }
  for(let a=0;a<g.camps.length;a++)for(let b=a+1;b<g.camps.length;b++){
   const A=g.camps[a],B=g.camps[b]
   if(A.generated||B.generated)continue
   const km=111.32*Math.hypot((A.center[0]-B.center[0])*Math.cos(A.center[1]*Math.PI/180),A.center[1]-B.center[1])
   if(km>120||unlinked.has(a+':'+b)||g.trails.some(r=>r.a===a&&r.b===b||r.a===b&&r.b===a))continue
   await calm()
   if(g.camps[a]!==A||g.camps[b]!==B)break
   try{
    const way=await naturalPath(A,B,world.style)
    g.trails.push({a,b,natural:true,...way})
    world.pins(g.camps,g.roads,g.shipping,g.trails);save()
    if(!current)render()
   }catch(error){unlinked.add(a+':'+b);console.warn('Chemin naturel',A.name,B.name,error.message)}
  }
 }finally{linking=false}
}
// Deleting a camp is final: confirm in a modal that states what is lost.
function confirmDrop(k){
 const c=g.camps[k]
 if(!c||current)return
 const built=Object.values(c.cells).filter(v=>v.zone==null).length
 const links=[...g.roads,...(g.shipping??[])].filter(r=>r.a===k||r.b===k).length
 const trips=[...(g.transit??[]),...g.mail].filter(m=>(m.a===k||m.b===k)&&!m.received).length
 const many=(n,word,tail='')=>n+' '+word+(n>1?'s':'')+(tail?' '+tail+(n>1?'s':''):'')
 const lost=[many(c.pop,'habitant'),many(built,'construction'),links?many(links,'liaison','fermée'):'',trips?many(trips,'envoi','en route perdu'):'','ses réserves']
 dialog.className='confirm'
 dialog.innerHTML='<form method="dialog"><header><div><small class="kicker">SUPPRIMER UN CAMP</small><h1>Êtes-vous sûr ?</h1></div></header><section><p><b>'+esc(c.name)+'</b> sera supprimé définitivement avec '+lost.filter(Boolean).join(', ')+'.</p><p>Cette action ne peut pas être annulée.</p></section><footer><button value="cancel" autofocus>Annuler</button><button value="drop" class="danger">Supprimer '+esc(c.name)+'</button></footer></form>'
 dialog.returnValue=''
 dialog.onclose=()=>{
  dialog.onclose=null;dialog.className=''
  if(dialog.returnValue!=='drop'||g.camps[k]!==c)return
  removeCamp(g,k)
  world?.pins(g.camps,g.roads,g.shipping)
  save();render();say(c.name+' supprimé')
 }
 dialog.showModal()
}
function say(text){clearTimeout(notice);$('#message').textContent=text;notice=setTimeout(()=>$('#message').textContent='',4600)}
// Terrain arrays are large and rarely change: keep their JSON text and
// reuse it while their bytes are unchanged. Saves after each action are
// grouped and written when the browser is idle.
const arrays=new WeakMap()
function arrayText(v){
 const bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength)
 let h=2166136261
 for(let i=0;i<bytes.length;i++)h=Math.imul(h^bytes[i],16777619)
 const known=arrays.get(v)
 if(known?.h===h&&known.n===bytes.length)return known.text
 const text=JSON.stringify(Array.from(v,x=>Math.round(x*10)/10))
 arrays.set(v,{h,n:bytes.length,text})
 return text
}
let saving=0,unexported=false,reloading=false
function serialize(){
  const parts=[]
  const text=JSON.stringify(g,(k,v)=>ArrayBuffer.isView(v)?'\u0001'+(parts.push(arrayText(v))-1)+'\u0001':v)
  return text.replace(/"\\u0001(\d+)\\u0001"/g,(_,i)=>parts[i])
}
function download(){
 const url=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}))
 const a=document.createElement('a')
 a.href=url;a.download='Plop-Town-'+new Date().toISOString().slice(0,10)+'-D'+g.day+'.json'
 a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
 unexported=false
}
function openSave(){
 const input=document.createElement('input')
 input.type='file';input.accept='.json,application/json'
 input.onchange=async()=>{
  const file=input.files[0]
  if(!file)return
  let text,next
  try{
   if(file.size>32*1024*1024)throw Error()
   text=await file.text()
   next=readSave(text)
  }catch{
   alert(english?'Invalid or incompatible Plop Town save. Your game is unchanged.':'Sauvegarde Plop Town invalide ou incompatible. Ta partie reste intacte.')
   return
  }
  const summary=(english?'Day ':'Jour ')+next.day+' · '+next.camps.map(c=>c.name).join(', ')
  if(g.camps.length){
   if(!confirm(summary+'\n'+(english?'Replace this game? A copy of the current game will download first.':'Remplacer cette partie ? Une copie de la partie actuelle sera téléchargée avant.')))return
   download()
  }
  try{storage.setItem(store,JSON.stringify(JSON.parse(text)))}
  catch{alert(english?'Not enough storage. Your game is unchanged.':'Stockage insuffisant. Ta partie reste intacte.');return}
  reloading=true;clearTimeout(saving)
  storage.removeItem(viewKey)
  // The game may fill the quota. A missing view still opens the camp list.
  try{if(next.camps.length===1)storage.setItem(viewKey,JSON.stringify({camp:0}))}catch{}
  location.reload()
 }
 input.click()
}
function leaveCamp(){
 saveNow();remember()
 const en=language==='en'
 dialog.className='confirm'
 dialog.innerHTML='<form method="dialog"><header><h1>'+(offline?(en?'Leave this camp?':'Quitter ce camp ?'):(en?'Return to the globe?':'Retour au globe ?'))+'</h1></header><section><p>'+(en?'Autosaves stay in this browser. Download a copy before leaving?':'La sauvegarde reste dans ce navigateur. Télécharger une copie avant de quitter ?')+'</p></section><footer><button value="cancel">Annuler</button><button value="leave">'+(en?'Leave':'Quitter')+'</button><button class="gold" value="export">'+(en?'Export &amp; leave':'Exporter et quitter')+'</button></footer></form>'
 dialog.returnValue=''
 return new Promise(resolve=>{
  dialog.onclose=()=>{
   dialog.className='';dialog.onclose=null
   if(dialog.returnValue==='export')download()
   resolve(['export','leave'].includes(dialog.returnValue))
  }
  dialog.showModal()
 })
}
function saveNow(){
 if(reloading)return
 clearTimeout(saving);saving=0
 try{
  storage.setItem(store,serialize())
  return true
 }
 catch{metrics.track('save_failed');say('Stockage local saturé. Les dernières modifications ne sont pas sauvegardées.')}
}
function save(){
 unexported=true
 if(!saving)saving=setTimeout(saveNow,700)
}
function totals(){
 const income=keys.map(()=>0)
 const camps=current?[current]:g.camps
 const stock=camps.length?keys.map((_,j)=>camps.reduce((n,c)=>n+c.stock[j],0)):g.stock
 camps.forEach(c=>production(g,c).forEach((v,j)=>income[j]+=v))
 const compact=n=>n>=10000?num(Math.round(n/100)/10)+'k':n
 $('#stock').title=current?'Réserves de '+current.name:'Total des réserves'
 const signed=n=>n>0?'+'+compact(n):compact(n)
 $('#stock').innerHTML=stock.map((v,j)=>{
  const records=camps.map(c=>c.balance?.materials?.[j])
  const known=records.length&&records.every(Boolean)
  const change=known?records.reduce((n,r)=>n+r.net,0):income[j]
  let detail=labels[j]+' · '+v+' · Production brute '+signed(income[j])+' / j'
  if(known){
   const sum=key=>records.reduce((n,r)=>n+r[key],0)
   const exports=camps.reduce((n,c)=>n+c.balance.externalGoods[j],0)
   detail+=' · Dernier jour '+signed(change)+' (Production '+signed(sum('made'))+' · Échanges '+signed(sum('trade'))+' · Chantiers '+signed(-sum('works'))+' · Export '+signed(-exports)+')'
  }
  return '<div title="'+detail+'"><em>'+resource(j)+'</em><span>'+labels[j]+'</span><b>'+compact(v)+'</b><small>'+signed(change)+'</small></div>'
 }).join('')
 if(current){
  const b=current.balance
  const detail=b?'Récolte '+b.harvest+' · Consommation '+b.consumed+' / '+b.need+' · Import '+b.imported+' · Export '+(b.exported+(b.outside??0)):'Le bilan sera disponible au prochain jour'
  $('#stock').innerHTML+='<button data-act="food" class="food" title="Vivres · '+detail+'" aria-label="Vivres · Voir le bilan"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 10Q0 2 11 8Q10 2 17 2L14 9Q22 5 20 11" fill="#54804b"/><path d="M2 10h20l-3 11H5Z" fill="#af6732"/><path d="M2 12h20M6 16h12" stroke="#f0ba63" stroke-width="2"/></svg><b>'+compact(current.food??0)+'</b>'+(b&&b.consumed<b.need?'<i>!</i>':'')+'</button>'
 }
}
const info=(name,value)=>'<div class="row"><span>'+name+'</span><b>'+value+'</b></div>'
function render(){
 const savedTab=dock.querySelector('.switch')?.scrollLeft||0
 const savedScroll=dock.querySelector('.items')?.scrollLeft||0
 totals()
 $('#map').hidden=!!current||offline
 document.body.classList.toggle('mapless',offline&&!current)
 $('#village').hidden=!current
 document.body.classList.toggle('inside',!!current)
 const count=g.camps.length
 const needed=count&&!g.expandFree?Math.max(0,g.rules.expand-population(g)):0
 document.body.classList.toggle('intro',!current&&!count&&!busy&&!proposal)
 document.body.classList.toggle('sheet-open',!!current&&panel)
 const day='<div class="day">Jour '+g.day+btn('next','Jour suivant  →','gold')+'</div>'
 if(current){
  const c=current
  const works=projects(c)
  const active=g.camps.indexOf(c)
  const nearby=[...new Set([...g.roads,...(g.shipping??[])].flatMap(r=>r.a===active?[r.b]:r.b===active?[r.a]:[]))]
  const switches=nearby.map(i=>btn('camp:'+i,'Rejoindre '+esc(g.camps[i].name)+' ↗','full')).join('')
  const identity=btn('campPanel','<b>'+esc(c.name)+'</b>'+icon('down',14)+'<small>'+icon('people',14)+c.pop+' / '+capacity(g,c)+(works?' · Travaux en cours':'')+'</small>','identity','aria-expanded="'+panel+'"')
  layer.innerHTML='<div class="campbar">'+toolButton('back','Retour au globe')+identity+'</div><div class="camp-actions">'+toolButton('post','Routes, ports et poste')+toolButton('stats','Statistiques et vivres')+toolButton('studio',label('Workshop'))+'</div>'+(panel?'<div class="sheet"><p>'+landscape(c).name+' · '+c.site.region+' · '+num(c.site.area)+' km²</p>'+info('Habitants',c.pop+' / '+capacity(g,c))+info('Ponts · Livres',c.site.bridges.length+' · '+c.books)+variants(c)+btn('expand','Agrandir · +0,20 km²　◆ '+g.rules.goldCost,'full')+switches+works+'</div>':'')
  tools.innerHTML=btn('extras','•••','extras','aria-label="Afficher les outils" aria-expanded="'+document.body.classList.contains('extras-open')+'"')+'<div class="sun">'+icon('day',21)+'<b>Jour '+g.day+'</b>'+btn('next','<span>Suivant</span>'+icon('more',17),'gold','title="Jour suivant" aria-label="Jour suivant"')+'</div><div class="camera">'+toolButton('focus','Recentrer · C')+toolButton('district','Quartier suivant · Q')+toolButton('overview','Territoire · T')+'<hr>'+toolButton('plus','Zoom avant · +')+toolButton('minus','Zoom arrière · −')+'<hr>'+toolButton('left','Tourner à gauche · A')+toolButton('right','Tourner à droite · D')+'</div>'
  if(g.day===1||panel)tools.querySelector('.sun').insertAdjacentHTML('beforeend','<div class="day-help">Construis à ton rythme. Avance d’un jour quand tu veux.</div>')
  dock.innerHTML=toolbar(c)
  document.body.classList.toggle('explore',folded)
  const row=dock.querySelector('.items')
  if(row){
   row.scrollLeft=savedScroll
   if(row.scrollWidth<=row.clientWidth+1)row.parentElement.classList.add('fits')
  }
  dock.querySelector('.switch').scrollLeft=savedTab
  return
 }
 document.body.classList.remove('explore','extras-open')
 dock.innerHTML=''
 tools.innerHTML=btn('atlasMenu','☰','atlas-menu','aria-label="Afficher les outils" aria-expanded="'+document.body.classList.contains('atlas-open')+'"')+btn('studio',label('Workshop'))
 const camps=g.camps.map((c,i)=>'<div class="camprow">'+btn('camp:'+i,esc(c.name)+'<span>'+c.pop+' hab.  ↗</span>','camp')+btn('drop:'+i,icon('remove',17),'drop','title="Supprimer '+esc(c.name)+'" aria-label="Supprimer '+esc(c.name)+'"')+'</div>').join('')
 let block='<small class="kicker">ATLAS TERRESTRE　 /　 SOLO</small><h1>'+(count?'Mes camps':'Premier camp')+'</h1>'+(count?'<details class="camp-list"><summary>Choisir un camp · '+count+'</summary>'+camps+'</details>':'')+(count?btn('stats',icon('overview',16)+' Statistiques des camps','full stats-open'):'')
 if(!count)block=''
 if(offline&&!busy){
  tools.innerHTML=''
  layer.innerHTML=block+restoreButton()+atlasHelp()+'<h2>Jouer sans carte</h2><div class="local-start"><input id="name" maxlength="27" aria-label="Nom du camp" value="Camp '+(count+1)+'"><button data-create class="gold full" '+(needed?'disabled':'')+'>Établir le camp  →</button></div>'+(needed?'<p>Encore '+needed+' habitants pour fonder un autre camp.</p>':'')+(count?day:'')+btn('retry','Revenir au globe','sub')+guide
  terrainPicker(layer.querySelector('.local-start'),language,land=>{
   try{proposal={...land,site:shape(land.field,g.rules)};found()}
   catch(error){say(error.message)}
  })
  return
 }
 if(busy)block+='<p>'+esc(busy)+'</p>'
 else if(proposal){
  const {site,center}=proposal
  block+='<h2>Site proposé</h2><p>'+center[1].toFixed(4)+'° · '+center[0].toFixed(4)+'°</p>'
  if(proposal.owner){
   block+='<p>Clique sur la carte du côté à agrandir. Chaque clic déplace l’aperçu.</p>'
   if(!site){layer.innerHTML=block+'<p>'+esc(proposal.error||'')+'</p>'+btn('return','Annuler','sub');return}
   for(const r of proposal.links)block+=info('Raccord',esc(g.camps[r.b].name))
   block+=info('Surface après extension',num(site.area)+' km²')+info('Or disponible',proposal.owner.stock[4])+btn('buy','Agrandir · '+g.rules.goldCost+' or','gold full',proposal.owner.stock[4]<g.rules.goldCost?'disabled':'')+btn('return','Annuler','sub')
   layer.innerHTML=block;return
  }
  if(site)block+='<details class="terrain-info"><summary>Terrain et architecture</summary>'+info('Surface utile',num(site.area)+' km²')+info('Architecture',styles[local(proposal)[0]].name)+info('Milieu',site.region)+info('Paysage',landscape(proposal).name)+info('Altitude',Math.round(site.min)+' | '+Math.round(site.max)+' m')+info('Pente moyenne',num(site.slope)+' %')+info('Ponts automatiques',site.bridges.length)+'</details><input id="name" maxlength="27" aria-label="Nom du camp" value="Camp '+(count+1)+'">'+btn('found','Établir le camp  →','gold full',needed?'disabled':'')
  else block+='<p class="error">'+esc(proposal.error)+'</p>'+btn('local','Jouer sans carte','full')
  block+=btn('cancel','Autre emplacement','sub')
 }else{
  if(!count&&zoom>=0)block=english?welcome:'<h1>Plop Town</h1><p>Un jeu de construction tranquille pour les amoureux des cartes. Gratuit et open source.</p><p>Choisis un lieu sur le globe pour commencer.</p>'+guide
  else block+='<p>'+(zoom<0?'Accès MapTiler refusé. Vérifie la clé et les domaines autorisés.':zoom<10.5?'Clique sur le globe pour te rapprocher, ou explore une région ci-dessous.':'Clique sur une terre pour tracer une zone d’environ '+num(g.rules.area)+' km².')+'</p>'
  block+='<details class="locations"><summary>Explorer des régions</summary>'+btn('local','Jouer sans carte','full')+'<div class="regions">'+presets.map(([name],i)=>btn('preset:'+i,name+' ↗')).join('')+'</div>'+btn('island','Île de Loire · site à deux bras','full')+'<div class="relays"><small>Deux sites proches pour essayer la poste</small><div class="regions">'+relays.map(([name],i)=>btn('relay:'+i,name+' ↗')).join('')+'</div></div></details>'
 }
 if(needed)block+='<p>Encore '+needed+' habitants pour fonder un autre camp.</p>'
 if(count)block+=day+guide
 layer.innerHTML=block+(!busy&&!proposal?restoreButton():'')
}
function costMarkup(b){
 return b.cost.map((v,j)=>v?'<span class="cost" title="'+labels[j]+'">'+resource(j)+v+'</span>':'').join('')||'Gratuit'
}
function price(b){return b.cost.map((v,j)=>v?glyphs[j]+v:'').filter(Boolean).join('  ')||'Gratuit'}
async function pick(center,style){
 if(proposal?.owner){
  const {owner}=proposal
  try{
   const {site,links}=extendToward(owner,g.camps,g.rules,center)
   proposal={owner,site,links,center:owner.center}
   world.show(site,owner.center)
  }catch(error){proposal={owner,center:owner.center,error:error.message};world.show(owner.site,owner.center)}
  render();return
 }
 const token=++request
 proposal=null;world.show();busy='Lecture des altitudes et des rives…';render()
 try{
  const [field,code]=await Promise.all([survey(center,style),region(center)])
  if(request!==token)return
  const site=shape(field,g.rules)
  if(g.camps.some(c=>!c.generated&&overlaps(center,site,c)))throw Error('Cette zone empiète sur un autre camp.')
  proposal={site,center,field,code}
  world.show(site,center)
  world.map.easeTo({center,zoom:14,duration:750})
 }catch(e){if(token===request){if([401,402,403,429].includes(e.status))return withoutAtlas(e.status);proposal={center,error:e.message}}}
 finally{if(token===request){busy=false;render()}}
}
async function found(){
  if(!proposal?.site||busy||proposal.owner)return
  const camp={...proposal,stock:g.camps.length?initial().stock:[...g.stock],books:0,plans:[],pop:g.rules.settlers,cells:{},name:$('#name').value.trim()||'Camp '+(g.camps.length+1)}
  g.camps.push(camp);metrics.track('camp_founded',{terrain:camp.generated?'generated':'atlas',number:g.camps.length});world?.pins(g.camps);save();linkCamps();await enter(camp)
}
async function enter(c){
 if(c.generated&&!offline)withoutAtlas()
 request++;proposal=null;busy=false
 const token=request
 busy='Préparation du terrain…';render()
 const [{village},code]=await Promise.all([import('./village'),c.code??region(c.center)])
 if(token!==request)return
 c.code=code;busy=false
 current=c;routeMode='';elevated=porchMode=false;panel=false;folded=compactUI.matches;selected=folded?'nav':'home';tab='buildings';historyLog=edits(c);dragging=false;render()
 function modify(i,grid,edge,plan,erase=false){
  if(plan?.restyle){
   if(!restyle(c.cells,grid,i,streetStyles[selected]??0).length)return false
   save();model.redraw(selected);render();return true
  }
  if(plan?.building){
   for(const j of i)c.cells[j]=plan.next.cells[j]
   c.stock=plan.next.stock
   c.pop=Math.min(c.pop,capacity(g,c))
   Object.assign(c.corners??={},plan.offsets)
   save();render();model.redraw(selected)
   return true
  }
  if(plan){
   const error=(isLine(selected)||isStreet(selected)||selected==='port'||selected==='marina')?quoteLine(g,c,selected,plan,true).error:reason(g,c,selected)||reserve(c,plan)
   if(error){say(error);return false}
   save();render();model.redraw(selected)
   if(isZone(selected))say(zoneName(plan)+' · Chantier lancé pour '+plan.days+' jours de travail')
   return true
  }
  const existing=Array.isArray(i)?null:c.cells[i]
  const action=erase?'remove':selected
  const zone=c.zones?.[existing?.zone]
  if(action==='remove'&&zone&&!confirm(translate('Retirer toute la zone « '+zoneName(zone)+' » ('+zone.lots.length+' cases) sans remboursement ?')))return false
  let changed=false
  for(const j of Array.isArray(i)?i:[i]){
   const error=j<0?'Hors du périmètre.':build(g,c,j,action,false,grid,edge,fortPart)
   if(error){say(error);break}
   if(streetStyles[action]&&c.cells[j]?.id===action)c.cells[j].profile=streetStyles[action]
   changed=true
  }
  if(changed&&action==='port')say((c.cells[i].wing!=null?'Aile du port niveau ':'Port niveau ')+c.cells[i].h+' · capacité totale '+portLevel(c)+' · Relie-le à une rue puis ouvre Routes, ports et poste.')
  if(changed){if(!dragging){save();render()}model.redraw(action)}
  return changed
 }
 model=village($('#village'),c,(...args)=>{
  if(!dragging)historyLog.begin()
  const result=modify(...args)
  metrics.build(args[4]?'remove':selected,result,g.day)
  if(!dragging)historyLog.end()
  return result
 },false,()=>({id:selected,fortified,fortPart,profile:streetStyles[selected]??0,routeMode,finish:finish[selected],follow:followStreet&&['buildings','shops'].includes(tab),elevated:elevated&&isStreet(selected)&&!['bridge','quay'].includes(selected),porch:porchMode&&!folded&&!!g.catalog[selected]&&['buildings','shops'].includes(tab)&&!['port','marina','gold','quarry'].includes(selected),kind:selected==='bridge'?bridgeKind:variant,free:!snap,linear:linear||selected==='pedestrian'&&streetStyles.pedestrian===3||!!routeMode||!snap||selected==='cycleway',unit:g.catalog[selected]?.cost,price,quote:plan=>quoteLine(g,c,selected,plan)}),{
  game:g,save,
  suggest(id){
   if(id==='nav')return navigate()
   if(id==='remove'){folded=false;selected=id;model.refresh();render();return}
   selected=id;tab=isShop(id)?'shops':inTab(id,'ways')?'ways':'buildings'
   folded=elevated=porchMode=followStreet=linear=false;snap=true;routeMode=''
   if(id!=='remove')lastTool[tab]=id
   model.refresh();render()
   dock.querySelector('.items .gold')?.scrollIntoView({block:'nearest',inline:'nearest'})
  },
  begin(){historyLog.begin();dragging=true},
  end(){historyLog.end();dragging=false;save();render()}
 })
}
function cancel(){
 request++;proposal=null;busy=false;world?.show();render()
}
document.addEventListener('click',async e=>{
 const action=e.target.closest('[data-act]')?.dataset.act
 if(!action)return
 const [kind,id]=action.split(':')
 switch(kind){
 case 'atlasMenu':document.body.classList.toggle('atlas-open');render();break
 case 'extras':panel=false;document.body.classList.toggle('extras-open');render();break
 case 'campPanel':document.body.classList.remove('extras-open');panel=!panel;render();break
 case 'finish':finish[selected]=+id;model.refresh();render();break
 case 'follow':followStreet=!followStreet;model.refresh();render();break
 case 'elevated':routeMode='';elevated=!elevated;model.refresh();render();break
 case 'porch':porchMode=!porchMode;model.refresh();render();break
 case 'snap':snap=!snap;model.refresh();render();break
 case 'trail':routeMode=routeMode?'':'trail';model.refresh();render();break
 case 'mode':linear=!linear;model.refresh();render();break
 case 'undo':case 'redo':undo(kind==='redo');break
 case 'nav':panel=false;document.body.classList.remove('extras-open');navigate();break
 case 'plus':case 'minus':case 'left':case 'right':model.cameraStep(kind);break
 case 'prev':case 'more':{
  const row=dock.querySelector('.items')
  row.scrollBy({left:(kind==='prev'?-1:1)*row.clientWidth*.77,behavior:'smooth'})
  break
 }
 case 'studio':{
  const {workshop}=await import('./workshop.js')
  try{await workshop(current?.style||(current?local(current)[0]:'alsace'))}catch{say(label('Workshop unavailable'))}return}
 case 'camp':if(current){model.dispose();current=null}world?.show();return enter(g.camps[id])
 case 'drop':return confirmDrop(+id)
 case 'food':case 'stats':return statistics(g,dialog,current,esc)
 case 'relay':if(world){
  const point=relays[id].slice(1)
  world.map.jumpTo({center:point,zoom:13,pitch:0})
  pick(point,world.style)
 }break
 case 'island':if(world){world.map.jumpTo({center:island,zoom:13,pitch:18});pick(island,world.style)}break
 case 'preset':cancel();world?.map.flyTo({center:presets[id].slice(1),zoom:12.5,pitch:20,duration:1500});break
 case 'cancel':cancel();break
 case 'local':withoutAtlas();break
 case 'restore':return openSave()
 case 'forget':sessionStorage.removeItem(keySlot);render();break
 case 'connect':{
  const key=$('#atlas-key').value.trim()
  if(!/^[a-zA-Z0-9_-]{8,128}$/.test(key))return say(english?'Paste only the public API key.':'Colle uniquement la clé API publique.')
  sessionStorage.setItem(keySlot,key)
  // Continue with the same retry path.
 }
 case 'retry':
  atlasStatus=0;sessionStorage.removeItem('mapzero.status')
  offline=false;sessionStorage.removeItem('mapzero.offline')
  zoom=1;render();await loadAtlas();break
 case 'found':return found()
 case 'next':{
  const due=g.mail.filter(m=>!m.received&&m.due===g.day+1)
  advance(g)
  metrics.track('day_advanced',{day:g.day,camps:g.camps.length,population:population(g)})
  if(current){
   model.refresh()
   historyLog.clear();model.redraw('day')
  }
  save();render()
  if(due.length)say('Courrier livré à '+[...new Set(due.map(m=>g.camps[m.b].name))].join(', '))
  break}
 case 'post':{
  const c=current
  if(g.camps.length>1&&!world&&!c.generated)await loadAtlas()
  if(current!==c)return
  return logistics(g,world,current,{esc,num,commit(){historyLog.clear();model.refresh();model.redraw('post');save();render()}})
 }
 case 'expand':{
  try{
   const owner=current,site=owner.site
   if(offline||owner.generated){
    const next=enlarge(owner,owner.generated?[owner]:g.camps.filter(c=>!c.generated),g.rules)
    if(owner.stock[4]<g.rules.goldCost){say('Or insuffisant');return}
    if(!confirm(translate('Agrandir · +0,20 km²　◆ ')+g.rules.goldCost))return
    owner.stock[4]-=g.rules.goldCost;owner.site=next
    save();model.dispose();current=null;await enter(owner);return
   }
   if(!await loadAtlas()||current!==owner)return
   model.dispose();current=null
   proposal={owner,center:owner.center}
   render();world.map.resize();world.map.jumpTo({center:owner.center,zoom:14,pitch:0})
   world.show(site,owner.center)
  }catch(error){say(error.message)}
  break}
 case 'buy':{
  const {owner,site}=proposal
  if(owner.stock[4]<g.rules.goldCost||g.camps.some(c=>c!==owner&&!c.generated&&overlaps(owner.center,site,c)))return
  owner.stock[4]-=g.rules.goldCost
  owner.site=site
  for(const r of proposal.links)if(!g.roads.some(t=>t.a===r.a&&t.b===r.b||t.a===r.b&&t.b===r.a))g.roads.push(r)
  world.pins(g.camps,g.roads,g.shipping,g.trails);save()
  world.show();await enter(owner);say('Territoire agrandi de 0,20 km²');break}
 case 'return':world.show();return enter(proposal.owner)

 case 'back':if(!await leaveCamp())return
  unexported=false
  const last=g.camps.indexOf(current);model.dispose();current=null;cancel();await loadAtlas();world?.map.resize()
  const routes=[...g.roads,...(g.shipping??[]).filter(r=>r.path)]
  if(world&&routes.length){
   const paths=routes.filter(r=>r.a===last||r.b===last).flatMap(r=>r.path)
   if(paths.length){
    const ends=routes.filter(r=>r.a===last||r.b===last).flatMap(r=>[g.camps[r.a].center,g.camps[r.b].center])
    const points=paths.concat(ends)
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1])
    world.map.stop()
    world.map.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:100,maxZoom:14,bearing:0,pitch:0,duration:0})
   }
  }
  break
 case 'ways':case 'shops':case 'buildings':case 'garden':case 'monument':{
  panel=false;document.body.classList.remove('extras-open')
  if(tab===kind&&!folded&&selected!=='remove'){navigate();break}
  routeMode='';porchMode=false;folded=false;tab=kind
  const old=lastTool[tab]
  selected=old&&g.catalog[old]?.enabled&&!reason(g,current,old)?old:Object.keys(g.catalog).find(k=>g.catalog[k].enabled&&inTab(k)&&!reason(g,current,k))||'remove'
  if(isZone(selected))variant=old||(tab==='garden'?'vegetable':matching(current)[0])
  render()
  const row=dock.querySelector('.items')
  row.scrollLeft=0
  row.querySelector('.gold')?.scrollIntoView({block:'nearest',inline:'nearest'})
  dock.querySelector('.chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
  model.refresh();break}
 case 'variant':lastTool[tab]=variant=id;selected=tab;render();model.refresh();break
 case 'span':bridgeKind=id;selected=lastTool[tab]='bridge';folded=false;render();model.refresh();break
 case 'module':fortPart=+id;render();model.refresh();break
 case 'walltype':fortified=!!+id;render();model.refresh();break
 case 'greenway':
  routeMode=''
  streetStyles.boulevard=2;selected=lastTool.ways='boulevard';elevated=false;folded=false
  render();model.refresh();break
 case 'choose':
  routeMode=''
  if(id==='boulevard'&&streetStyles[id]===2)streetStyles[id]=0
  porchMode=false;folded=false;selected=id
  if(id!=='remove')lastTool[tab]=id
  render();model.refresh()
  if(id==='port'&&snap)say(model.coast())
  if(id==='marina'||id==='quay')say(model.shoreFocus())
  break
 case 'district':say('Centre de quartier '+model.district());break
 case 'overview':model.focus(true);break
 case 'focus':model.focus();break
 }
})
document.addEventListener('keydown',e=>{
 if(!current||dragging||document.querySelector('dialog[open],.studio')||e.target.matches('input,select,textarea,[contenteditable]'))return
 if(e.key==='Escape'){
  if(panel){panel=false;render()}
  else if(model.planning())model.refresh()
  else navigate()
  return
 }
 const k=e.key.toLowerCase()
 if(!e.altKey&&!e.metaKey&&!e.ctrlKey){
  if(k==='r'&&!e.repeat&&g.catalog.quarry.enabled){
   e.preventDefault()
   const why=reason(g,current,'quarry')
   if(why)return say('Carrière · '+why)
   tab='buildings';folded=false;render()
   const quarry=dock.querySelector('[data-act="choose:quarry"]')
   quarry.click()
   dock.querySelector('.items .gold').scrollIntoView({block:'nearest',inline:'nearest'})
   return
  }
  const action=shortcuts[Number(k)-1]||({c:'focus',t:'overview',q:'district',a:'left',d:'right','+':'plus','=':'plus','-':'minus',g:'choose:remove',x:'mode'})[k]
  if(action&&!e.repeat){e.preventDefault();document.querySelector('[data-act="'+action+'"]')?.click()}
  if(k==='f'||k==='p')if(!e.repeat)document.querySelector('#village '+(k==='f'?'.density':'.run'))?.click()
 }
 if((e.metaKey||e.ctrlKey)&&['z','y'].includes(k)){
  e.preventDefault()
  undo(k==='y'||e.shiftKey)
 }
})
function input(name,v,min=0,max=9999,step=1){
 return '<input name="'+name+'" type="number" required value="'+v+'" min="'+min+'" max="'+max+'" step="'+step+'">'
}
function check(name,v){return '<input name="'+name+'" type="checkbox" '+(v?'checked':'')+'>'}
dock.addEventListener('change',e=>{
 if(!e.target.matches('.street-style'))return
 streetStyles[selected]=+e.target.value
 if(selected==='pedestrian'&&streetStyles.pedestrian===3)routeMode=''
 model.refresh();render()
})
dock.addEventListener('wheel',e=>{
 const row=dock.querySelector('.items')
 if(row&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){row.scrollLeft+=e.deltaY;e.preventDefault()}
},{passive:false})
$('#admin').onclick=()=>{
 const bridges=['span','bridgeGrade','stoneLimit']
 const ruleFields=isBridge=>Object.entries(bounds).filter(([id])=>bridges.includes(id)===isBridge).map(([id,[label,...args]])=>'<label>'+label+input(id,g.rules[id],...args)+'</label>').join('')
 const list=Object.entries(g.catalog)
 const reserves=g.camps.length?g.camps:[{stock:g.stock,name:'Départ'}]
 dialog.innerHTML='<form><header><div><small class="kicker">ÉDITEUR LOCAL</small><h1>Réglages du jeu</h1></div><button type="button" id="close">Fermer</button></header><section><h2>Ponts</h2><p>La pente et le choix du matériau concernent les nouveaux ponts routiers et cyclables.</p><div class="grid">'+ruleFields(true)+'</div><h2>Territoires et population</h2><p>Les limites géographiques et la population de départ concernent les prochains camps.</p><div class="grid">'+ruleFields(false)+'</div><p><label>'+check('expandFree',g.expandFree)+' Autoriser les nouveaux camps sans condition</label></p><h2>Réserves locales</h2>'+reserves.map((c,i)=>'<h3>'+esc(c.name)+'</h3><div class="grid">'+keys.map((k,j)=>'<label>'+k+input('stock'+i+'-'+j,c.stock[j],0,1e9)+'</label>').join('')+(g.camps.length?'<label>Livres'+input('books'+i,c.books,0,1e9)+'</label>':'')+'</div>').join('')+'<h2>Rendements régionaux</h2><p>Multiplicateurs appliqués à chaque journée de production.</p><table><tr><th>Région</th>'+keys.map(k=>'<th>'+k+'</th>').join('')+'</tr>'+Object.entries(g.rates).map(([r,values])=>'<tr><th>'+r+'</th>'+values.map((v,j)=>'<td>'+input(r+j,v,0,10,.05)+'</td>').join('')+'</tr>').join('')+'</table><h2>Catalogue de construction</h2><p>Libre ignore les prérequis, mais conserve les coûts. Les cinq colonnes de ressources indiquent le coût par étage. Le rendement est exprimé par jour, avant modulation régionale.</p><table><tr><th>Nom</th><th>Actif</th><th>Libre</th><th>Hab.</th><th>Prérequis</th>'+keys.map(k=>'<th>'+k+'</th>').join('')+'<th>Rendement</th></tr>'+list.map(([id,b])=>'<tr><td><input name="'+id+'" maxlength="25" required value="'+esc(translate(b.name))+'"></td><td>'+check(id+'en',b.enabled)+'</td><td>'+check(id+'open',b.open)+'</td><td>'+input(id+'pop',b.pop)+'</td><td><select name="'+id+'req"><option value="">Aucun</option>'+list.filter(([k])=>k!==id).map(([k,item])=>'<option value="'+k+'" '+(b.requires===k?'selected':'')+'>'+esc(item.name)+'</option>').join('')+'</select></td>'+b.cost.map((v,j)=>'<td>'+input(id+j,v)+'</td>').join('')+'<td>'+(b.yielding?input(id+'rate',b.yielding[1])+' '+keys[b.yielding[0]]:'·')+'</td></tr>').join('')+'</table></section><footer><span></span><button class="gold">Enregistrer les règles</button></footer></form>'
 const section=dialog.querySelector('section')
 section.insertAdjacentHTML('afterbegin','<div class="save-tools"><select aria-label="Language" id="language"><option value="en">English</option><option value="fr">Français</option></select><button type="button" id="export">'+(language==='en'?'Export game (.json)':'Exporter la partie (.json)')+'</button></div>')
 $('#language').value=language
 $('#language').onchange=e=>{
  if(!saveNow()){e.target.value=language;return}
  remember();localStorage.setItem('mapzero.language',e.target.value)
  reloading=true;location.reload()
 }
 $('#export').onclick=download
 $('#export').insertAdjacentHTML('afterend',restoreButton())
 if(sessionStorage.getItem(keySlot)){
  const forget=document.createElement('button')
  forget.type='button';forget.textContent=english?'Forget MapTiler key':'Oublier la clé MapTiler'
  forget.onclick=()=>{sessionStorage.removeItem(keySlot);withoutAtlas();forget.remove()}
  $('#export').after(forget)
 }
 feedbackControls(section.querySelector('.save-tools'),metrics,language)
 section.classList.add('settings')
 function fold(title){
  const card=document.createElement('details'),summary=document.createElement('summary')
  summary.textContent=title.textContent
  title.replaceWith(card);card.append(summary)
  while(card.nextElementSibling&&!card.nextElementSibling.matches('h2,h3'))card.append(card.nextElementSibling)
 }
 section.querySelectorAll('h3').forEach(fold)
 section.querySelectorAll('h2').forEach(fold)
 const catalog=section.lastElementChild.querySelector('table')
 const search=document.createElement('input')
 search.type='search';search.placeholder='Filtrer les constructions…'
 search.oninput=()=>{
  for(const row of [...catalog.rows].slice(1))row.hidden=!row.querySelector('input').value.toLowerCase().includes(search.value.toLowerCase())
 }
 catalog.before(search)
 section.addEventListener('invalid',e=>{
  search.value='';search.oninput()
  for(let p=e.target;p!==section;p=p.parentElement)if(p.matches('details'))p.open=true
 },true)
 $('#close').onclick=()=>dialog.close()
 dialog.querySelector('form').onsubmit=e=>{
  e.preventDefault()
  const f=new FormData(e.target),draft=initial()
  for(const k of Object.keys(bounds))draft.rules[k]=Number(f.get(k))
  draft.stock=g.camps.length?g.stock:keys.map((_,j)=>+f.get('stock0-'+j))
  draft.expandFree=f.has('expandFree')
  for(const [r,v] of Object.entries(draft.rates))draft.rates[r]=v.map((_,j)=>+f.get(r+j))
  for(const [id,b] of Object.entries(draft.catalog)){
   Object.assign(b,{name:f.get(id)===translate(g.catalog[id].name)?g.catalog[id].name:f.get(id).trim()||b.name,enabled:f.has(id+'en'),open:f.has(id+'open'),pop:+f.get(id+'pop'),requires:f.get(id+'req'),cost:b.cost.map((_,j)=>+f.get(id+j))})
   if(b.yielding)b.yielding[1]=+f.get(id+'rate')
  }
  const error=applyRules(g,draft)
  if(error){dialog.querySelector('footer span').textContent=error;return}
  g.camps.forEach((c,i)=>{
   c.stock=keys.map((_,j)=>+f.get('stock'+i+'-'+j))
   c.books=+f.get('books'+i)
  })
  if(!folded&&!g.catalog[selected]?.enabled)selected=Object.keys(g.catalog).find(id=>g.catalog[id].enabled&&inTab(id))||"remove"
  if(current){historyLog.clear();model.refresh();model.redraw()}
  save();dialog.close();cancel();say('Règles enregistrées')
 }
 dialog.showModal()
}
// Where the player was: camp and camera, or the globe view. Restored after a
// reload (also after an update of the game) instead of starting on the globe.
const viewKey='mapzero.view.1'
function remember(){
 if(reloading)return
 try{
  const map=world?.map
  storage.setItem(viewKey,JSON.stringify({
   camp:current?g.camps.indexOf(current):null,
   camera:current?model?.view?.():null,
   globe:map?{center:map.getCenter().toArray(),zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing()}:JSON.parse(storage.getItem(viewKey)||'{}').globe
  }))
 }catch{}
}
const lastView=JSON.parse(storage.getItem(viewKey)||'{}')
addEventListener('pagehide',()=>{saveNow();remember()})
addEventListener('beforeunload',e=>{
 saveNow();remember()
 if(unexported&&!reloading&&g.camps.length){e.preventDefault();e.returnValue=true}
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveNow();remember()}})
setInterval(remember,4000)
// Autosave every five minutes, on top of the save after each action.
setInterval(()=>{if(saveNow())say('Partie sauvegardée')},300000)
// Restoring a saved camp only needs the local terrain and simulation.
// Defer MapLibre, style and tile requests until the player needs the atlas.
let atlasRequest
async function loadAtlas(){
 if(offline)return
 if(world)return world
 if(atlasRequest)return atlasRequest
 atlasRequest=import('./world').then(({globe})=>globe(pick,(z,status)=>{
  if(z<0){withoutAtlas(status);return}
  zoom=z
  if(!offline&&!current&&!proposal)render()
 },i=>{world?.show();return enter(g.camps[i])})).then(w=>{
  if(offline){w.dispose();atlasRequest=null;return}
  world=w
  atlasRequest=null
  if(lastView.globe?.center)w.map.jumpTo(lastView.globe)
  w.pins(g.camps,g.roads,g.shipping,g.trails)
  linkCamps()
  if(trial)window.mapzeroWorld={world:w,game:()=>g,linkCamps}
  w.fleet(()=>g)
  return w
 }).catch(err=>{
  atlasRequest=null
  withoutAtlas(err.status||-1)
 })
 return atlasRequest
}
if(g.camps[lastView.camp])enter(g.camps[lastView.camp]).then(()=>{if(current&&lastView.camera)model.setView(lastView.camera)})
else{render();loadAtlas()}
