import {defineConfig,loadEnv} from 'vite'
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'')
 for(const k of ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','VITE_SUPABASE_URL','VITE_SUPABASE_PUBLISHABLE_KEY'])if(env[k])process.env[k]=env[k]
 return {plugins:[],server:{host:'0.0.0.0',allowedHosts:['.preview.chatgpt.site']}}
})
