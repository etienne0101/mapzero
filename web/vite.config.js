import {defineConfig} from 'vite'

// Serve public directory indexes before the development server falls
// back to the game. Keep the same URLs as the static deployment.
function publicPages(server){
 server.middlewares.use((req,res,next)=>{
  if(/^\/(guide|about|fr|fr\/about)\/(?=\?|$)/.test(req.url)){
   req.url=req.url.replace(/\/(?=\?|$)/,'/index.html')
  }
  next()
 })
}

export default defineConfig({
 plugins:[{name:'public-pages',configureServer:publicPages,configurePreviewServer:publicPages}]
})
