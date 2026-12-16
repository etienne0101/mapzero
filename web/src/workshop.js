import {gardens,monuments,zonePlan,reserve,zoneName} from './zones.js'
import {turn,appendEdge,planEdge} from './lines.js'
import {ids,shape} from './land.js'
import {defaults,initial as newGame,build} from './game.js'
import {styles} from './styles.js'

const plans={
 'Bocage':null,'Cour fleurie':['11111','1...1','1...1','1...1','11111'],'Terrasse ombragée':['22222','21112','21112','21112','22222'],'Université':['2222222','2.....2','2.....2','2223222'],'Commerces en étage':['23232'],'Maison à porche':['222'],'Manoir':['22222','32223'],'Forteresse':['42223','2...2','2...2','32323'],'Château':['32223','2...2','2...2','32323'],'Heure de pointe':null,'Place des Halles':null,'Quartier et voirie':null,'Maison':['1'],'Angle':['11','1.'],'Carré':['11','11'],'Maison en T':['111','.1.','.1.'],
 'Longère':['1111'],'Ailes en U':['1.1','1.1','111'],'Corps central':['121','121'],
 'Terrasse':['111','111','111'],'Patio':['222','212','222'],'Croix':['.1.','111','.1.'],
 'Hôtel particulier':['2222','2222'],'Tour et dépendances':['311','1..','11.']
}
export async function workshop(initial){
 const {village}=await import('./village.js')
 if(document.querySelector('.studio'))return
 const root=document.createElement('div')
 root.className='studio'
 const options=Object.keys(plans).map(k=>'<option value="'+k+'">'+k+'</option>').join('')+
  [['Jardins',gardens],['Monuments',monuments]].map(([name,list])=>'<optgroup label="'+name+'">'+Object.entries(list).map(([id,title])=>'<option value="'+id+'">'+title+'</option>').join('')+'</optgroup>').join('')
 root.innerHTML=`<div class="preview"></div><header><h1>Atelier d’architecture</h1>
 <select aria-label="Style">${Object.entries(styles).map(([id,t])=>'<option value="'+id+'">'+t.name+'</option>').join('')}</select>
 <select aria-label="Plan">${options}</select>
 <select aria-label="Emprise" hidden><option value="compare">Comparer les tailles</option>${[[1,1],[2,2],[2,3],[3,4],[4,4],[5,5],[8,8],[10,10],[12,12],[15,12]].map(([w,d])=>'<option value="'+w+'x'+d+'">'+w+' × '+d+' · '+w*d+' case'+(w*d>1?'s':'')+'</option>').join('')}</select><button type="button" class="exit-workshop">Retour au jeu</button></header>
 <div class="notes">Aperçu libre · Gauche pour bâtir ou surélever · Droit pour retirer · Glisser pour déplacer ou pivoter · Molette pour zoomer</div>`
 const previous=document.activeElement
 const background=[...document.querySelectorAll('body > :is(main,header,aside,section):not([inert])')]
 let view
 function escape(event){
  if(event.key==='Escape'){event.preventDefault();event.stopPropagation();close()}
 }
 function close(){
  document.removeEventListener('keydown',escape,true)
  try{view?.dispose()}finally{
   root.remove()
   for(const element of background)element.inert=false
   previous?.focus()
  }
 }
 const exit=root.querySelector('.exit-workshop')
 exit.onclick=close
 document.addEventListener('keydown',escape,true)
 for(const element of background)element.inert=true
 document.body.append(root)
 exit.focus()
 try{
 const [palette,plan,size]=root.querySelectorAll('select')
 const notes=root.querySelector('.notes'),help=notes.textContent
 size.value='5x5'
 palette.value=initial;plan.value='Cour fleurie'
 const field={water:new Uint8Array(ids.length),h:new Float32Array(ids.length),cover:new Uint8Array(ids.length)}
 const camp={name:"Workshop",stock:[0,0,0,0,0],books:0,plans:[],pop:0,gridVersion:3,center:[7.5,48.5],cells:{},field,site:shape(field,defaults),style:initial}
 const game=newGame();game.camps.push(camp)
 view=village(root.firstChild,camp,(i,grid,edge,_,erase)=>{
  if(camp.demo||i<0||!view.grid.lots[i]?.open||camp.cells[i]?.zone!=null)return
  if(erase)build(game,camp,i,'remove',false,grid,edge)
  else if(!camp.cells[i])camp.cells[i]={id:plan.value==='Bocage'?'pasture':plan.value==='Université'?'college':plan.value==='Forteresse'?'fortress':plan.value==='Château'?'castle':plan.value==='Manoir'?'manor':'home',h:1}
  else if(plan.value!=='Bocage'&&camp.cells[i].h<7)camp.cells[i].h++
  view.redraw()
 },true,()=>({}),{game,save(){},demo:true})
 function reset(){
  const layout=plans[plan.value]
  for(const k in camp.cells)delete camp.cells[k]
  const grid=view.grid,{lots}=grid
  camp.zones={}
  const kind=plan.value
  notes.textContent=help;size.hidden=true
  const square=kind==='Place des Halles'
  camp.demo=square||kind==='Heure de pointe';camp.pop=camp.demo?36:0
  if(kind==='Bocage'){
   const l=lots[grid.hubs[0]]
   for(let x=-4;x<=4;x++)for(let z=-3;z<=3;z++)
    camp.cells[grid.lotAt(l.col+x,l.row+z).i]={id:z===2?'path':'pasture',h:1}
   notes.textContent='Bocage · Cliquer pour agrandir le pré · Clic droit pour diviser une parcelle'
  }else if(camp.demo){
   const hub=lots[grid.hubs[0]]
   const place=(x,z,id,h=1)=>camp.cells[grid.lotAt(hub.col+x,hub.row+z).i]={id,h}
   if(square){
    for(let x=-5;x<=5;x++){
     for(let z=-1;z<=1;z++)place(x,z,x< -2?'avenue':x<=2?'roman':'pedestrian')
     if(x< -2||x>2)place(x,2,'home',2)
    }
    for(let x=-1;x<=1;x++)for(let z=-4;z<=-2;z++)place(x,z,'market')
    for(const [x,id] of [[-5,'grocer'],[-4,'bakery'],[-3,'cafe'],[-2,'bar'],[2,'restaurant'],[3,'cafe'],[4,'bar'],[5,'saw']]){
     place(x,-2,id)
     if(x===-3||x===3||x===4)Object.assign(camp.cells[grid.lotAt(hub.col+x,hub.row-2).i],{h:2,homes:1})
    }
    notes.textContent='Grandes halles · Marché alimentaire · Cafés, restaurants et logements en étage'
   }else{
    for(let j=-5;j<=5;j++)place(j,0,'roman')
    for(let j=-3;j<=3;j++)place(0,j,'avenue')
    for(let j=-5;j<0;j++){place(j,-1,'home',2);place(j,1,'home')}
    for(const [n,id] of ['saw','quarry','kiln','paper','market'].entries())place(n+1,-1,id,2)
    place(4,1,'market');place(3,1,'library')
    notes.textContent='Trajets domicile–travail et livraisons · Cliquer sur l’heure pour avancer · Flux pour la densité'
   }
  }else if(gardens[kind]||monuments[kind]){
   size.hidden=false
   const center=lots[grid.hubs[0]]
   function add(w,d,col,row){
    const x=center.col+col,y=center.row+row
    const project=zonePlan(grid,camp.cells,grid.lotAt(x,y),grid.lotAt(x+w-1,y+d-1),gardens[kind]?'garden':'monument',kind,[])
    project.done=project.days
    reserve(camp,project)
    return project
   }
   if(size.value==='compare'){
    const projects=[add(1,1,-9,3),add(2,3,-7,1),add(4,4,-4,0),add(8,8,1,-4)]
    notes.textContent=projects.map(z=>zoneName(z)+' · '+z.lots.length).join('　 /　 ')+' cases'
   }else{
    const [w,d]=size.value.split('x').map(Number)
    const project=add(w,d,-Math.floor(w/2),-Math.floor(d/2))
    notes.textContent=zoneName(project)+' · '+project.days+' jours de travail · Modifier l’emprise pour comparer'
   }
  }else if(!layout){
   function trace(id,x,z,actions){
    let edge=lots[grid.nearest(x,z)].edges[3],tip=edge.p
    for(const kind of ['start',...actions]){
     if(kind!=='start'){
      const next=turn(edge,tip,kind)??turn(edge,tip,'straight')
      if(!next)break
      edge=next.edge;tip=next.tip
     }
     const plan=planEdge(grid,camp.cells,edge,id)
     if(plan.error)break
     appendEdge(camp.cells,plan,id)
    }
   }
   trace('boulevard',-3,1,['straight','straight','straight','left','straight','straight','right','straight'])
   trace('wall',-3,-3,['straight','straight','right','straight','straight'])
   for(const [k,id] of ['path','roman','avenue','pedestrian','cycleway'].entries()){
    let i=grid.nearest(-4+k*2.1,3,l=>!camp.cells[l.i])
    for(let j=0;j<3;j++){
     if(i<0||camp.cells[i])break
     camp.cells[i]={id,h:1,vertical:true}
     i=lots[i].neighbors[1]
    }
   }
   for(const x of [-3,0,3])camp.cells[grid.nearest(x,-1,l=>!camp.cells[l.i])]={id:'home',h:1}
  }else{
   if(kind==='Université')notes.textContent='Université · Cour des facultés, galeries et grand amphithéâtre sous la coupole'
   if(kind==='Commerces en étage')notes.textContent='Fournil · Restaurant · Réserve alimentaire · Taverne · Salon de thé'
   // Use a local patch of the real mesh with the requested adjacencies.
   const w=layout[0].length,h=layout.length
   const starts=lots.filter(l=>Math.hypot(l.x,l.z)<23).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z))
   for(const l of starts){
    const patch=[l.i]
    let ok=true
    for(let i=1;i<w*h;i++){
     const left=i%w?lots[patch[i-1]].neighbors[0]:null
     const above=i>=w?lots[patch[i-w]].neighbors[1]:null
     if(left!=null&&above!=null&&left!==above){ok=false;break}
     patch.push(left??above)
    }
    if(!ok||new Set(patch).size!==patch.length)continue
    layout.forEach((row,j)=>[...row].forEach((h,i)=>{
     if(+h)camp.cells[patch[i+j*w]]={id:kind==='Université'?'college':kind==='Commerces en étage'?['bakery','restaurant','grocer','bar','cafe'][i]:kind==='Manoir'?'manor':kind==='Forteresse'?'fortress':kind==='Château'?'castle':'home',h:+h}
     if(kind==='Maison à porche'&&i===1||['Château','Forteresse'].includes(kind)&&i===2&&j===3)camp.cells[patch[i+j*w]].porch=1
     if(kind==='Forteresse'&&+h){
      const cell=camp.cells[patch[i+j*w]]
      cell.parts=Array(+h).fill(0)
      cell.parts[h-1]=h>=3?1:!j&&i===2?2:i===4?3:0
     }
    }))
    if(kind==='Université'){
     const garden=zonePlan(grid,camp.cells,lots[patch[w+1]],lots[patch[3*w-2]],'garden','formal',[])
     if(!garden.error){garden.done=garden.days;reserve(camp,garden)}
    }
    break
   }
  }
  view.refresh();view.redraw();view.focus()
 }
 plan.onchange=()=>{
  if(gardens[plan.value])size.value='8x8'
  reset()
 }
 size.onchange=reset
 palette.onchange=()=>{camp.style=palette.value;view.redraw()}
 reset()
 }catch(error){close();throw error}
}
