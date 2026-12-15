import {createClient} from '@supabase/supabase-js'
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const client=url&&key?createClient(url,key,{auth:{detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}}):null
export async function all(table,userId){
 let out=[]
 for(let offset=0;;offset+=1000){
  const {data,error}=await client.from('saku_'+table).select('*').eq('user_id',userId).order(table==='budgets'?'month_start':'id').range(offset,offset+999)
  if(error)throw error
  out.push(...data)
  if(data.length<1000)return out
 }
}
export async function load(userId){
 const tables=['wallets','transactions','budgets','goals','bills','category_budgets']
 const results=await Promise.all(tables.map(async t=>{
  try{return await all(t,userId)}catch(e){
   if(t==='category_budgets'&&(e?.code==='PGRST205'||e?.code==='42P01'))return []
   throw e
  }
 }))
 return Object.fromEntries(tables.map((t,i)=>[t,results[i]]))
}
export function message(e){
 const code=e?.code
 if(code==='23505')return 'Data ini sudah ada. Muat ulang untuk melihat perubahan terbaru.'
 if(code==='23503')return 'Data masih terhubung ke transaksi lain.'
 if(code==='42501'||code==='PGRST301')return 'Akses ditolak. Coba masuk kembali.'
 if(code==='23514')return 'Periksa nominal, tanggal, dan dompet tujuan.'
 if(code==='invalid_credentials')return 'Email atau password belum cocok.'
 if(code==='email_not_confirmed')return 'Konfirmasi email dulu sebelum masuk.'
 if(code==='over_email_send_rate_limit')return 'Batas pengiriman email tercapai. Tunggu sebentar lalu coba lagi.'
 if(code==='same_password')return 'Gunakan password baru yang berbeda.'
 if(code==='weak_password')return 'Password belum memenuhi aturan keamanan akun.'
 if(code==='reauthentication_needed')return 'Masuk ulang sebelum mengganti password.'
 if(code==='email_address_not_authorized')return 'Pengirim email Supabase belum dikonfigurasi untuk alamat ini.'
 return 'Proses belum berhasil. '+(e?.message||'Periksa koneksi lalu coba lagi.')
}
