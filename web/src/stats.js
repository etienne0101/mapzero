import {pastureYield} from './pastures.js'
import {portionsPerLot} from './provisions.js'
import {census,byType,maxShelters,perShelter} from './society.js'
import {production,keys} from './game.js'

// Statistics: one row per camp, then supply and demand for each camp.
// Workplaces create the demand for housing, homes and noble seats the offer.
const glyphs=['♠','⬟','▤','⬢','◆']
const plural=(n,word,many=word+'s')=>n+' '+(n>1?many:word)
function bar(have,need,label){
 const top=Math.max(have,need,1),short=Math.max(0,need-have)
 return '<div class="meter" role="img" aria-label="'+label+' : offre '+have+', demande '+need+'"><i style="width:'+(100*Math.min(have,need)/top)+'%"></i>'+
  (short?'<i class="short" style="width:'+(100*short/top)+'%"></i>':'')+(have>need?'<i class="spare" style="width:'+(100*(have-need)/top)+'%"></i>':'')+'</div>'
}
function details(g,c,open,esc){
 const s=census(g,c),{elite}=s
 const l=c.balance
 const materials=l?.materials?'<h3>Dernier jour</h3><table><thead><tr><th></th><th>Production</th><th>Échanges</th><th>Chantiers</th><th>Export</th><th>Solde</th></tr></thead><tbody>'+
  l.materials.map(({made,trade,works,net},i)=>'<tr><th>'+keys[i]+'</th>'+[made,trade,-works,-l.externalGoods[i],net].map(n=>'<td>'+(n>0?'+':'')+n+'</td>').join('')+'</tr>').join('')+'</tbody></table>':''
 const food='<h3>Vivres · '+(c.food??0)+' portions en réserve</h3>'+(l?
  bar(l.consumed,l.need,'Repas servis')+
  '<div class="split"><ul><li>Récolte <b>+'+l.harvest+'</b></li><li>Importations <b>+'+l.imported+'</b></li><li>Vers les camps <b>−'+l.exported+'</b></li><li>Hors territoire <b>−'+(l.outside??0)+'</b></li></ul>'+
  '<ul><li>Repas servis <b>'+l.consumed+' / '+l.need+'</b></li><li>Touristes arrivés <b>'+l.tourists+'</b></li><li>Étudiants arrivés <b>'+l.students+'</b></li></ul></div>'+
  (l.arrival?'<p>Escale extérieure · '+l.arrival.tourists+' touristes · '+l.arrival.food+' portions · '+l.arrival.goods.map((n,k)=>n?keys[k]+' +'+n:'').filter(Boolean).join(' ')+'</p>':'')+
  (l.livestock?'<p>Élevages · '+l.livestock+' portions comprises dans la récolte.</p>':'')+
  (l.externalGoods?.some(Boolean)?'<p>Matériaux exportés hors territoire · '+l.externalGoods.map((q,k)=>q?keys[k]+' '+q:'').filter(Boolean).join(' · ')+'</p>':'')+
  (l.freight?'<p>Départs hors territoire · '+l.river+' unités par bateau, '+(l.freight-l.river)+' par terre.</p>':'')+
  (l.need>l.consumed?'<p class="warn">Il manque '+(l.need-l.consumed)+' portions. Agrandis les prés ou les potagers, ou relie le camp à un producteur.</p>':''):
  '<p>Bilan disponible au prochain jour.</p>')+
  '<p>Chaque case de potager achevée fournit '+portionsPerLot+' portions par jour. Une parcelle de prairie en fournit '+pastureYield+'. Les repas locaux passent avant les camps reliés, puis le surplus est exporté.</p>'
 const jobs=byType(g,s.jobs).map(r=>'<li><span>'+esc(r.name)+(r.count>1?' ×'+r.count:'')+'</span><b>'+r.slots+'</b></li>').join('')||'<li><span>Aucun lieu de travail</span><b>0</b></li>'
 const homes=[['Colons du camp',g.rules.settlers],['Maisons',s.homes.home],['Manoirs',s.homes.manor],['Châteaux',s.homes.castle]].filter(([,n],k)=>n||!k)
  .map(([name,n])=>'<li><span>'+name+'</span><b>'+n+'</b></li>').join('')
 const notables=byType(g,elite.sources).map(r=>'<li><span>'+esc(r.name)+(r.count>1?' ×'+r.count:'')+'</span><b>'+r.slots+'</b></li>').join('')
 let verdict
 if(s.unhoused)verdict='<p class="warn">'+plural(s.unhoused,'travailleur')+' sans logement : '+plural(s.shelters,'abri')+' de fortune autour des ateliers'+(s.shelters>=maxShelters?' (étendue maximale atteinte)':'')+'. Construire des maisons les remplace.</p>'
 else verdict='<p class="ok">Tous les emplois trouvent un logement'+(s.housing>s.demand?' · '+(s.housing-s.demand)+' places libres':'')+'.</p>'
 let noble=''
 if(elite.demand||elite.supply){
  noble='<h3>Notables · manoirs et châteaux</h3>'+bar(elite.supply,elite.demand,'Demeures nobles')+
   '<div class="split"><ul><li class="head"><span>Demande (familles)</span><b>'+elite.demand+'</b></li>'+notables+'</ul>'+
   '<ul><li class="head"><span>Offre (familles)</span><b>'+elite.supply+'</b></li><li><span>Manoir · 1 par domaine</span></li><li><span>Château · 2 par étage</span></li></ul></div>'+
   (elite.demand>elite.supply?'<p class="warn">'+plural(elite.demand-elite.supply,'famille')+' de notables cherche'+(elite.demand-elite.supply>1?'nt':'')+' une demeure. Un manoir ou un château les attire.</p>':
    '<p class="ok">Notables logés : leurs quartiers s’animent de promeneurs.</p>')
 }
 return '<details '+(open?'open':'')+'><summary><b>'+esc(c.name)+'</b><span>'+c.pop+' hab. · '+s.housing+' places · '+s.demand+' emplois</span></summary>'+materials+food+
  '<h3>Logement · offre et demande</h3>'+bar(s.housing,s.demand,'Logement')+
  '<div class="split"><ul><li class="head"><span>Demande · emplois</span><b>'+s.demand+'</b></li>'+jobs+'</ul>'+
  '<ul><li class="head"><span>Offre · places</span><b>'+s.housing+'</b></li>'+homes+'</ul></div>'+verdict+noble+'</details>'
}
export function statistics(g,dialog,current,esc){
 const rows=g.camps.map(c=>{
  const s=census(g,c),income=production(g,c)
  return {c,s,income}
 })
 const sum=k=>rows.reduce((n,r)=>n+k(r),0)
 const cell=v=>'<td>'+v+'</td>'
 const table='<table><thead><tr><th>Camp</th><th>Habitants</th><th>Logements</th><th>Emplois</th><th>Sans-logis</th><th>Notables</th><th>Production par jour</th></tr></thead><tbody>'+
  rows.map(({c,s,income})=>'<tr'+(c===current?' class="active"':'')+'><th>'+esc(c.name)+'</th>'+cell(c.pop)+cell(s.housing)+cell(s.demand)+cell(s.unhoused||'—')+
   cell(s.elite.demand||s.elite.supply?s.elite.supply+' / '+s.elite.demand:'—')+cell(income.map((v,j)=>v?glyphs[j]+' '+v:'').filter(Boolean).join('  ')||'—')+'</tr>').join('')+
  '</tbody>'+(rows.length>1?'<tfoot><tr><th>Total</th>'+cell(sum(r=>r.c.pop))+cell(sum(r=>r.s.housing))+cell(sum(r=>r.s.demand))+cell(sum(r=>r.s.unhoused)||'—')+cell(sum(r=>r.s.elite.supply)+' / '+sum(r=>r.s.elite.demand))+
   cell(keys.map((_,j)=>sum(r=>r.income[j])).map((v,j)=>v?glyphs[j]+' '+v:'').filter(Boolean).join('  '))+'</tr></tfoot>':'')+'</table>'
 const order=current?[current,...g.camps.filter(c=>c!==current)]:g.camps
 dialog.className='stats'
 dialog.innerHTML='<form method="dialog"><header><div><small class="kicker">JOUR '+g.day+' · '+plural(g.camps.length,'camp')+'</small><h1>Statistiques</h1></div><button value="close">Fermer</button></header><section>'+
  (g.camps.length?'<h2>Tous les camps</h2>'+table+'<p class="legend">Chaque emploi demande un logement (une place). Notables : offre / demande de familles, créée par l’université et les commerces de prestige. Un abri de fortune loge '+perShelter+' personnes, '+maxShelters+' abris au plus par camp.</p><h2>'+(current?'Camp actif':'Détail par camp')+'</h2>'+order.map((c,k)=>details(g,c,k===0,esc)).join(''):'<p>Aucun camp fondé.</p>')+
  '</section></form>'
 dialog.onclose=()=>{dialog.onclose=null;dialog.className=''}
 dialog.showModal()
}
