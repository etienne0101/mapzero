// Orthographic camera: scale the falloff with the visible ground depth.
// A high overhead view and the territory overview both stay clear.
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export function mistStrength(zoom,polar){
 return smooth((zoom-.32)/.46)*smooth((polar-.87)/.43)
}
