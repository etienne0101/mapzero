// Both sides of the relay use the same closed set. Never forward raw URLs,
// arbitrary utm values, search terms or paths to the analytics project.
const sites={
 reddit:'reddit.com',tiktok:'tiktok.com',github:'github.com',youtube:'youtube.com',
 instagram:'instagram.com',facebook:'facebook.com',linkedin:'linkedin.com',
 x:'x.com',bluesky:'bsky.app',google:'google.com',bing:'bing.com',duckduckgo:'duckduckgo.com',
 internal:'plop.town'
}
const aliases=new Map([
 ['com.reddit.frontpage','reddit'],['redd.it','reddit'],['youtu.be','youtube'],
 ['twitter.com','x'],['t.co','x'],['google.ca','google'],['google.fr','google']
])
export function channel(search,referrer){
 const tag=new URLSearchParams(search).get('utm_source')?.toLowerCase()
 if(tag&&Object.hasOwn(sites,tag)&&tag!=='internal')return tag
 if(!referrer)return 'direct'
 try{
  const host=new URL(referrer).hostname
  if(aliases.has(host))return aliases.get(host)
  for(const [source,domain] of Object.entries(sites)){
   if(host===domain||host.endsWith('.'+domain))return source
  }
 }catch{}
 return 'other'
}
export function pageProperties(source){
 const domain=Object.hasOwn(sites,source)?sites[source]:null
 return {$current_url:'https://plop.town/',$host:'plop.town',$pathname:'/',
  entry_source:domain?source:source==='direct'?'direct':'other',
  ...(domain?{$referring_domain:domain,$referrer:'https://'+domain+'/'}:{})}
}
