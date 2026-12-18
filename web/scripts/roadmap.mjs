// Builds ROADMAP.md and the roadmap section of both About pages from
// web/roadmap.json, so one edit updates every copy.
//   node scripts/roadmap.mjs          write the files
//   node scripts/roadmap.mjs --check  fail if a copy is out of date
import {readFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {dirname,join} from 'node:path'

const web=join(dirname(fileURLToPath(import.meta.url)),'..')
export const paths={
 data:join(web,'roadmap.json'),
 markdown:join(web,'..','ROADMAP.md'),
 en:join(web,'public','about','index.html'),
 fr:join(web,'public','fr','about','index.html')
}
const start='<!-- roadmap:start -->',end='<!-- roadmap:end -->'
const months={
 en:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
 fr:['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.']
}
const escape=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
const day=d=>d.split('-').reverse().join('/')
const short=(d,lang)=>{const [,m,dd]=d.split('-').map(Number);return lang==='en'?months.en[m-1]+' '+dd:dd+' '+months.fr[m-1]}
const open=items=>items.filter(i=>i.status!=='done').sort((a,b)=>(a.priority??9)-(b.priority??9))
const finished=items=>items.filter(i=>i.status==='done').sort((a,b)=>b.done.localeCompare(a.done))

export function markdown({items}){
 const line=i=>'- **P'+(i.priority??3)+'** '+i.fr+' *'+(i.by==='Claude'?'Proposé par Claude':'Demandé par '+i.by)+' le '+day(i.asked)+'.*'+(i.note?'\n  '+i.note:'')
 const out=['# Roadmap de Plop Town','',
  'Plop Town est un jeu contemplatif et généreux : on ajoute de la matière, pas des règles. Pas de jauges, de menus ou de systèmes en plus, rien qui alourdisse le jeu.','',
  'Ce fichier est généré. Pour le changer, modifier `web/roadmap.json` puis lancer `npm run roadmap` dans `web/`. La même liste s\'affiche aux joueurs dans les pages À propos (`/about/` et `/fr/about/`). Chaque passage d\'amélioration pioche dans « À faire » (priorité P1 d\'abord, ce qu\'Etienne demande avant le reste), regroupe les idées proches et déplace ce qui est livré dans « Fait » avec la date et le commit.','',
  '## En cours','']
 const doing=open(items).filter(i=>i.status==='doing')
 out.push(...(doing.length?doing.map(line):['Rien pour l\'instant.']),'','## À faire','')
 const todo=open(items).filter(i=>i.status==='todo')
 const themes=[...new Set(todo.map(i=>i.theme))]
 for(const t of themes)out.push('### '+t,'',...todo.filter(i=>i.theme===t).map(line),'')
 out.push('## Fait','','| Date | Changement | Commit |','|---|---|---|',
  ...finished(items).map(i=>'| '+day(i.done)+' | '+i.fr+' | '+i.commit+' |'),'')
 return out.join('\n')
}

const words={
 en:{title:'Roadmap',lead:'Plop Town grows a little at a time. Here is what is coming and what arrived recently.',doing:'Being built',next:'Coming next',done:'Recently added',idea:'Have an idea? <a href="https://github.com/etienne0101/plop.town/issues/new">Share it</a>.'},
 fr:{title:'Feuille de route',lead:'Plop Town grandit petit à petit. Voici ce qui arrive et ce qui vient d’arriver.',doing:'En chantier',next:'Bientôt',done:'Arrivé récemment',idea:'Une idée ? <a href="https://github.com/etienne0101/plop.town/issues/new">Partage-la</a>.'}
}
export function section({items},lang){
 const w=words[lang],li=i=>'<li>'+escape(i[lang])+'</li>'
 const list=(title,rows)=>rows.length?['<h3>'+w[title]+'</h3>','<ul class="roadmap">',...rows,'</ul>']:[]
 return [start,'<h2 id="roadmap">'+w.title+'</h2>','<p>'+w.lead+'</p>',
  ...list('doing',open(items).filter(i=>i.status==='doing').map(li)),
  ...list('next',open(items).filter(i=>i.status==='todo').map(li)),
  ...list('done',finished(items).slice(0,6).map(i=>'<li>'+escape(i[lang])+' <time datetime="'+i.done+'">'+short(i.done,lang)+'</time></li>')),
  '<p>'+w.idea+'</p>',end].join('\n')
}
export function place(html,block){
 const a=html.indexOf(start),b=html.indexOf(end)
 if(a<0||b<a)throw new Error('roadmap markers missing')
 return html.slice(0,a)+block+html.slice(b+end.length)
}
export function build(read=p=>readFileSync(p,'utf8')){
 const data=JSON.parse(read(paths.data))
 return {
  [paths.markdown]:markdown(data),
  [paths.en]:place(read(paths.en),section(data,'en')),
  [paths.fr]:place(read(paths.fr),section(data,'fr'))
 }
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const files=build(),check=process.argv.includes('--check')
 let stale=0
 for(const [path,text] of Object.entries(files)){
  let old='';try{old=readFileSync(path,'utf8')}catch{}
  if(old===text)continue
  stale++
  if(check)console.error('Out of date: '+path)
  else writeFileSync(path,text)
 }
 if(check&&stale){console.error('Run npm run roadmap in web/.');process.exit(1)}
 console.log(check?'Roadmap copies are up to date.':'Roadmap written ('+stale+' file(s) changed).')
}
