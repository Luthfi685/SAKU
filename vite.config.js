import {defineConfig,loadEnv} from 'vite'
import handler from './api/assistant.js'
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'')
 for(const k of ['GEMINI_API_KEY','GEMINI_MODEL','SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'])if(env[k])process.env[k]=env[k]
 return {plugins:[{name:'local-api',configureServer(server){
 server.middlewares.use('/api/assistant',async(req,res)=>{
 let raw=''
 try{for await(const chunk of req){raw+=chunk;if(raw.length>10000){res.statusCode=413;res.end();return}}req.body=raw;await handler(req,res)}catch{res.statusCode=500;res.end('{"error":"Server gagal memproses pesan."}')}
 })
 }}],server:{host:'0.0.0.0',allowedHosts:['.preview.chatgpt.site']}}
})
