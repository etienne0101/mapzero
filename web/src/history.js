// Keep only changed lots, never copies of the elevation map. Restore the
// contents of cells in place because the renderer keeps that reference.
export function edits(c){
 const past=[],future=[]
 let before
 const snapshot=()=>structuredClone({cells:c.cells,corners:c.corners??{},zones:c.zones??{},stock:c.stock,pop:c.pop,style:c.style})
 function begin(){before??=snapshot()}
 function end(){
  if(!before)return
  const after=snapshot()
  for(const type of ['cells','zones','corners']){
   for(const k of new Set([...Object.keys(before[type]),...Object.keys(after[type])])){
    if(JSON.stringify(before[type][k])===JSON.stringify(after[type][k])){
     delete before[type][k];delete after[type][k]
    }else{
     before[type][k]??=null;after[type][k]??=null
    }
   }
  }
  if(Object.keys(before.corners).length||Object.keys(before.cells).length||Object.keys(before.zones).length||before.style!==after.style){
   past.push({before,after});future.length=0
   if(past.length>60)past.shift()
  }
  before=null
 }
 function move(redo=false){
  end()
  const entry=(redo?future:past).pop()
  if(!entry)return false
  const state=structuredClone(redo?entry.after:entry.before)
  c.zones??={};c.corners??={}
  for(const type of ['cells','zones','corners'])for(const [key,value] of Object.entries(state[type])){
   if(value)c[type][key]=value
   else delete c[type][key]
  }
  c.stock=state.stock;c.pop=state.pop;c.style=state.style
  ;(redo?past:future).push(entry)
  return true
 }
 return {begin,end,move,clear(){past.length=future.length=0;before=null}}
}
