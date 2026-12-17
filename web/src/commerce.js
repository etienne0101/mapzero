// The original market ID is kept for existing saves and trade routes.
export const shops={
 doctor:{name:'Médecin',color:0x2d796c,jobs:2},
 playhouse:{name:'Théâtre',color:0x892c3e,jobs:5},
 pastry:{name:'Pâtisserie',color:0xb96168,jobs:2},
 butcher:{name:'Boucherie',color:0x973831,jobs:2},
 cheese:{name:'Fromagerie',color:0xba852e,jobs:2},
 parish:{name:'Paroisse',color:0x574d75,jobs:2},
 abbey:{name:'Abbaye',color:0x74513a,jobs:4},
 brewery:{name:'Brasserie de bière',color:0x95531e,jobs:4},
 cellar:{name:'Cave à vin',color:0x653452,jobs:2},
 distillery:{name:'Distillerie',color:0x406157,jobs:3},
 brothel:{name:'Maison close',color:0x872e44,jobs:3,discreet:true},
 fence:{name:'Receleur',color:0x433d35,jobs:1,discreet:true},
 market:{name:'Halles',color:0x225d58,jobs:5},
 grocer:{name:'Marché alimentaire',color:0x597f38,jobs:3},
 bakery:{name:'Boulangerie',color:0xc68633,jobs:2},
 cafe:{name:'Café',color:0x266d88,jobs:2,terrace:true},
 bar:{name:'Taverne · Bar',color:0x803748,jobs:3,terrace:true},
 restaurant:{name:'Restaurant',color:0xb44128,jobs:4,terrace:true},
 // Prestige houses: sober, rich fronts that draw notables to the town.
 jeweler:{name:'Bijouterie',color:0x24345e,jobs:2,prestige:true},
 bank:{name:'Banque',color:0x27463a,jobs:5,prestige:true},
 post:{name:'Bureau de poste',color:0x285a87,jobs:4,prestige:true},
 notary:{name:'Étude de notaire',color:0x5b2a37,jobs:3,prestige:true}
}
export const isShop=id=>Object.hasOwn(shops,id)
export const isResidence=id=>id==='home'||id==='manor'||id==='castle'
export const clearance=c=>c.porch==null?0:c.gap??1
export const usableFloors=c=>c.h-(c.homes??0)-clearance(c)
export const residences=c=>isResidence(c.id)?usableFloors(c):c.homes??0
export const hallName=n=>n>=9?'Grandes halles':n>=4?'Halles couvertes':n>=2?'Halles de quartier':'Halle'

// The ground-floor business sets the use of each additional storey.
// Residential levels, if present, always sit above the commercial levels.
const uses={
 doctor:['Cabinet médical','Clinique'],playhouse:['Balcon','Loges'],parish:['Sacristie'],abbey:['Scriptorium','Dortoir'],
 pastry:['Laboratoire','Salon de thé'],butcher:['Fumoir'],cheese:['Salle d’affinage'],
 brewery:['Salle des cuves','Malterie'],cellar:['Salon de dégustation'],distillery:['Salle des alambics'],
 brothel:['Salon privé'],fence:['Réserve'],

 market:['Réserve des halles','Galerie marchande','Salle des négociants','Comptoir des guildes','Réserve des étoffes','Bourse des marchands'],
 grocer:['Réserve alimentaire','Comptoir des épices','Entrepôt','Maison de thé','Réserve de fruits secs','Salon de dégustation'],
 bakery:['Fournil','Grenier à farine','Salon de thé','Atelier des pâtissiers','Réserve de grains','Salon des confiseurs'],
 cafe:['Salon de thé','Salon de lecture','Salle de réception','Galerie de musique','Salon des artistes','Grand salon'],
 bar:['Salle de jeux','Salle de musique','Salon privé','Salle de danse','Salon des voyageurs','Salle de fête'],
 restaurant:['Salle de réception','Salon privé','Salle de banquet','Cuisine des fêtes','Cave des maîtres','Salon panoramique'],
 jeweler:['Atelier d’orfèvre','Salon des joailliers','Cabinet des gemmes','Atelier de sertissage','Salon privé','Galerie des parures'],
 bank:['Salle des coffres','Bureau des changes','Salle du conseil','Bureau des prêts','Archives','Salon des actionnaires'],
 post:['Salle de tri','Télégraphe','Bureau des colis','Salle des mandats','Archives postales','Bureau du receveur'],
 notary:['Salle des actes','Bibliothèque juridique','Cabinet du notaire','Salle des signatures','Archives','Salon des successions']
}
export function shopLevel(id,n){
 return n?uses[id]?.[n-1]??uses[id]?.at(-1)??shops[id].name:shops[id].name
}
export function shopTitle(c){
 const n=usableFloors(c)
 const names={
  bakery:['Maison du pain','Grande boulangerie'],grocer:['Épicerie fine','Maison des épices'],
  cafe:['Café de quartier','Grand café'],restaurant:['Table de quartier','Grand restaurant'],
  bar:['Auberge','Grande auberge'],market:['Halles couvertes','Grandes halles'],
  jeweler:['Joaillerie','Maison de haute joaillerie'],bank:['Comptoir de banque','Banque centrale'],
  post:['Poste de quartier','Hôtel des postes'],notary:['Étude','Grande étude notariale']
 }
 return !n?'Logement sur porche':n===1?shops[c.id].name:names[c.id]?.[n>=3?1:0]??shops[c.id].name
}
export function shopFacade(id,j,detail,pane,front){
 const color=shops[id].color,wood=0x67442d,gold=0xe6b962,cream=0xf7e3ba
 const storage=(id==='market'&&(j===1||j===5))||(id==='grocer'&&j%2===1)||
  (id==='bakery'&&(j<=2||j===5))||(id==='restaurant'&&j===5)
 detail(0,.011,1,.038,.082,color)
 detail(0,.451,1,.039,.085,color)
 detail(0,.417,1,.017,.026,gold,.54)
 if(storage){
  for(const a of [-.307,0,.307]){
   detail(a,.113,.225,.223,.034,cream,.516)
   detail(a,.131,.185,.186,.024,wood,.536)
   for(const s of [-1,1])detail(a+s*.042,.136,.072,.176,.023,0x936339,.556)
   detail(a,.212,.222,.026,.024,wood,.57)
  }
  if(front){
   detail(0,.046,.448,.044,.222,wood,.61)
   detail(0,.33,.035,.116,.039,wood,.68)
   detail(0,.38,.054,.047,.31,wood,.636)
   detail(.017,.314,.068,.063,.054,gold,.761)
  }
  return
 }
 const balcony=front&&j%2===1
 for(const a of [-.31,0,.31]){
  pane(a,.071,.219,.324,cream)
  for(const s of [-1,1])detail(a+s*.117,.089,.023,.292,.026,color,.532)
  detail(a,.372,.248,.027,.073,gold,.525)
 }
 if(balcony){
  detail(0,.017,.95,.047,.216,cream,.6)
  detail(0,.16,.918,.024,.026,color,.69)
  for(let n=-4;n<=4;n++)detail(n*.11,.061,.017,.103,.022,color,.693)
  for(const s of [-1,1])detail(s*.44,.172,.032,.032,.03,gold,.69)
 }
}

// Prestige houses dress in the finest manner of their region: lancet
// windows and pinnacles in the north, arcades and iron balconies in the
// south, pilasters and pediments elsewhere. Details stay sober and fine.
const north='brique flamand baltic fachwerk alsace normand breton red england east danube bavaria'.split(' ')
const south='provence tuscan ligure apulia catalan castile south greek adobe po basque creole'.split(' ')
export const manner=style=>north.includes(style)?'gothic':south.includes(style)?'south':'classic'
export function prestigeFacade(id,j,detail,pane,front,style,last){
 const color=shops[id].color,gold=0xe0b35a,stone=0xe9dcc2,glass=0x2c4656,iron=0x1f2326,wood=0x4a2e20
 const kind=manner(style)
 // Arches as stepped voussoirs: pointed in the north, round elsewhere.
 const arch=(a,b,w,c=stone,out=.545)=>{
  const steps=kind==='gothic'?[[.5,0],[.36,.03],[.22,.06],[.09,.09]]:[[.5,0],[.42,.018],[.3,.032],[.15,.04]]
  for(const [x,y] of steps)for(const s of [-1,1])detail(a+s*w*(x-.07),b+y,w*.16,.03,.03,c,out)
  detail(a,b+steps.at(-1)[1]+.02,w*.2,.022,.03,c,out)
 }
 detail(0,.452,1,.04,.06,stone,.52)
 if(!j){
  detail(0,0,1.02,.06,.07,kind==='gothic'?0x8f8577:0xc9bca4,.52)
  if(kind==='south'){
   // Ground-floor arcade: shaded loggia behind three round arches.
   for(const a of [-.31,0,.31]){
    pane(a,.06,.2,.27,0x3a3227)
    arch(a,.335,.22)
   }
   for(const a of [-.155,.155,-.465,.465])detail(a,.06,.05,.3,.07,stone,.55)
  }else{
   for(const a of [-.33,.33]){
    pane(a,.09,.2,.25,glass)
    if(kind==='gothic'){arch(a,.35,.2);detail(a,.09,.012,.27,.02,stone,.56)}
    else{detail(a,.36,.25,.03,.045,stone,.56);detail(a,.4,.18,.02,.03,stone,.56);detail(a,.42,.09,.02,.03,stone,.56)}
   }
   for(const a of [-.48,-.17,.17,.48])detail(a,.06,.05,.39,.05,stone,.55)
  }
  // Door: tall, dark wood, with the house's own sign above it.
  detail(0,.06,.2,.3,.03,wood,.56)
  detail(0,.065,.012,.29,.02,0x2c1b12,.575)
  if(kind==='gothic')arch(0,.36,.22,gold,.57);else detail(0,.36,.24,.03,.03,gold,.57)
  detail(0,.405,.62,.045,.03,color,.555)
  for(let k=-4;k<=4;k++)detail(k*.06,.42,.022,.014,.02,gold,.575)
  if(id==='jeweler')for(const a of [-.33,.33]){detail(a,.1,.17,.04,.02,0x271d33,.56);for(const s of [-1,0,1])detail(a+s*.05,.145,.018,.018,.02,[gold,0xd5e6ef,0xc7344a][s+1],.57)}
  if(id==='bank')for(const a of [-.17,.17]){detail(a,.06,.07,.39,.09,stone,.58);detail(a,.43,.1,.03,.1,stone,.58)}
  if(id==='post'){detail(.43,.24,.1,.1,.03,0xe3b23c,.58);detail(.43,.262,.06,.06,.02,0x24507a,.6);detail(0,.43,.11,.11,.03,0xf3ecd9,.6)}
  if(id==='notary')for(const s of [-1,1])detail(s*.16,.2,.06,.08,.02,gold,.57)
  return
 }
 // Upper storeys: paired windows, string course, crowning detail on top.
 detail(0,.0,1,.026,.04,stone,.53)
 for(const a of [-.27,.27]){
  if(kind==='gothic'){
   for(const s of [-1,1])pane(a+s*.055,.08,.085,.27,glass)
   detail(a,.08,.02,.27,.02,stone,.55)
   arch(a,.37,.2)
   detail(a,.06,.22,.022,.035,stone,.55)
  }else if(kind==='south'){
   pane(a,.06,.16,.33,glass)
   for(const s of [-1,1])detail(a+s*.115,.06,.06,.33,.02,color,.54)
   arch(a,.405,.18)
   if(front){
    detail(a,.04,.26,.02,.15,stone,.6)
    detail(a,.135,.26,.012,.012,iron,.67)
    for(let k=-2;k<=2;k++)detail(a+k*.06,.05,.008,.09,.008,iron,.67)
    for(const s of [-1,1])detail(a+s*.1,.06,.04,.04,.04,s>0?0xc84b3a:0x5f8c45,.64)
   }
  }else{
   pane(a,.08,.16,.28,glass)
   detail(a,.06,.22,.025,.045,stone,.55)
   detail(a,.39,.24,.022,.035,stone,.56);detail(a,.412,.15,.02,.03,stone,.56);detail(a,.432,.06,.018,.03,stone,.56)
   for(const s of [-1,1])detail(a+s*.1,.08,.022,.28,.02,stone,.55)
  }
 }
 for(const s of [-1,1])detail(s*.49,0,.04,.5,.05,stone,.53)
 if(last){
  detail(0,.42,1.04,.05,.08,stone,.55)
  if(kind==='gothic')for(const s of [-1,0,1])detail(s*.46,.46,.04,.14,.04,stone,.55)
  else if(kind==='classic')for(let k=-4;k<=4;k++)detail(k*.11,.44,.03,.06,.03,stone,.56)
  if(id==='post'&&front)detail(0,.18,.14,.14,.03,0xf3ecd9,.58)
 }
}
