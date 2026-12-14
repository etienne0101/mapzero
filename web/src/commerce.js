// The original market ID is kept for existing saves and trade routes.
export const shops={
 market:{name:'Halles',color:0x225d58,jobs:5},
 grocer:{name:'Marché alimentaire',color:0x597f38,jobs:3},
 bakery:{name:'Boulangerie',color:0xc68633,jobs:2},
 cafe:{name:'Café',color:0x266d88,jobs:2,terrace:true},
 bar:{name:'Taverne · Bar',color:0x803748,jobs:3,terrace:true},
 restaurant:{name:'Restaurant',color:0xb44128,jobs:4,terrace:true}
}
export const isShop=id=>Object.hasOwn(shops,id)
export const isResidence=id=>id==='home'||id==='manor'||id==='castle'
export const usableFloors=c=>c.h-(c.homes??0)-Number(c.porch!=null)
export const residences=c=>isResidence(c.id)?usableFloors(c):c.homes??0
export const hallName=n=>n>=9?'Grandes halles':n>=4?'Halles couvertes':n>=2?'Halles de quartier':'Halle'

// The ground-floor business sets the use of each additional storey.
// Residential levels, if present, always sit above the commercial levels.
const uses={
 market:['Réserve des halles','Galerie marchande','Salle des négociants','Comptoir des guildes','Réserve des étoffes','Bourse des marchands'],
 grocer:['Réserve alimentaire','Comptoir des épices','Entrepôt','Maison de thé','Réserve de fruits secs','Salon de dégustation'],
 bakery:['Fournil','Grenier à farine','Salon de thé','Atelier des pâtissiers','Réserve de grains','Salon des confiseurs'],
 cafe:['Salon de thé','Salon de lecture','Salle de réception','Galerie de musique','Salon des artistes','Grand salon'],
 bar:['Salle de jeux','Salle de musique','Salon privé','Salle de danse','Salon des voyageurs','Salle de fête'],
 restaurant:['Salle de réception','Salon privé','Salle de banquet','Cuisine des fêtes','Cave des maîtres','Salon panoramique']
}
export function shopLevel(id,n){
 return n?uses[id][n-1]:shops[id].name
}
export function shopTitle(c){
 const n=usableFloors(c)
 const names={
  bakery:['Maison du pain','Grande boulangerie'],grocer:['Épicerie fine','Maison des épices'],
  cafe:['Café de quartier','Grand café'],restaurant:['Table de quartier','Grand restaurant'],
  bar:['Auberge','Grande auberge'],market:['Halles couvertes','Grandes halles']
 }
 return !n?'Logement sur porche':n===1?shops[c.id].name:names[c.id][n>=3?1:0]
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
