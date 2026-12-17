import {pageProperties} from './src/audience.js'

const site='https://plop.town'
const reply=status=>new Response(null,{status,headers:{'Cache-Control':'no-store'}})

// No request body, client identifier or arbitrary fields are accepted.
// The random IDs required by PostHog exist for a single page load only.
export async function countOpen(request,env,send=fetch){
 const h=request.headers
 if(request.method!=='POST'||h.get('Origin')!==site||(request.body!==null&&h.get('Content-Length')!=='0')||
    (h.has('Sec-Fetch-Site')&&h.get('Sec-Fetch-Site')!=='same-origin'))return reply(403)
 if(h.get('DNT')==='1'||h.get('Sec-GPC')==='1')return reply(204)
 const source=h.get('X-Plop-Source')
 const props=pageProperties(source)
 if(!source||source!==props.entry_source)return reply(400)
 const {POSTHOG_TOKEN:token,POSTHOG_REGION:region}=env
 if(!/^phc_[a-zA-Z0-9_-]+$/.test(token)||!['us','eu'].includes(region))return reply(503)
 const id=crypto.randomUUID()
 const session=Date.now().toString(16).padStart(12,'0')
 const event={event:'$pageview',uuid:crypto.randomUUID(),properties:{
  ...props,distinct_id:id,$session_id:session.slice(0,8)+'-'+session.slice(8)+'-7'+crypto.randomUUID().slice(15),
  $process_person_profile:false,$geoip_disable:true,$ip:'0.0.0.0',
  app:'plop.town',environment:'production',schema_version:2,measurement:'basic'
 }}
 try{
  // Build a fresh request. Do not reuse the visitor's headers or IP.
  const response=await send('https://'+region+'.i.posthog.com/batch/',{
   method:'POST',redirect:'manual',signal:AbortSignal.timeout(5000),
   headers:{'Content-Type':'application/json','CF-Connecting-IP':'0.0.0.0',
    'X-Real-IP':'0.0.0.0','X-Forwarded-For':'0.0.0.0'},
   body:JSON.stringify({api_key:token,batch:[event]})
  })
  return reply(response.ok?204:502)
 }catch{return reply(502)}
}
export default {
 fetch(request,env){
  const url=new URL(request.url)
  if(url.pathname!=='/_audience')return env.ASSETS.fetch(request)
  return url.origin===site&&!url.search?countOpen(request,env):reply(404)
 }
}
