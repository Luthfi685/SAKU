export const categories=['Makan & minum','Transportasi','Belanja','Tagihan','Hiburan','Lainnya','Pemasukan','Transfer']
export const colors=['#079c77','#6392ed','#ffb755','#9b86ee','#ef8671','#93aaa7','#008960','#4875ab']
export function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function monthStart(d=localDate()){return d.slice(0,7)+'-01'}
export function monthEnd(m){const [y,n]=m.split('-').map(Number);return localDate(new Date(y,n,0))}
export const sum=(a,key='amount')=>a.reduce((s,t)=>s+Number(t[key]||0),0)
export function balance(wallet,tx){return Number(wallet.opening_balance)+tx.reduce((s,t)=>s+(t.kind==='adjustment'&&t.wallet_id===wallet.id?Number(t.adjustment_delta||0):t.wallet_id===wallet.id?(t.kind==='income'?Number(t.amount):t.kind==='expense'?-Number(t.amount)-Number(t.fee||0):t.kind==='transfer'?-Number(t.amount)-Number(t.fee||0):0):t.destination_id===wallet.id?Number(t.amount):0),0)}
export function summary(wallets,tx,month){
 const selected=tx.filter(t=>t.occurred_on.slice(0,7)===month.slice(0,7))
 return {total:wallets.reduce((s,w)=>s+balance(w,tx),0),income:sum(selected.filter(t=>t.kind==='income')),expense:sum(selected.filter(t=>t.kind==='expense'))+sum(selected,'fee'),selected}
}
export function forecast(wallets,tx,bills,goals,budget,today=localDate()){
 const m=monthStart(today),s=summary(wallets,tx,m),pending=bills.filter(b=>b.active&&!tx.some(t=>t.bill_id===b.id&&t.bill_month===m))
 const reserved=sum(goals,'saved'),due=sum(pending),available=s.total-reserved
 const left=(budget==null?available:Math.min(available,Number(budget)-s.expense))-due
 const days=Number(monthEnd(m).slice(-2))-Number(today.slice(-2))+1
 return {pending,reserved,due,left,days,daily:Math.max(0,Math.floor(left/days))}
}
export function validAmount(x,zero=false){return Number.isSafeInteger(Number(x))&&Number(x)>=(zero?0:1)&&Number(x)<=999999999999}

export function parseRupiah(value){
 if(typeof value==='number')return Number.isFinite(value)&&Number.isInteger(value)&&value>=0&&value<=999999999999?value:null
 if(typeof value!=='string')return null
 const trimmed=value.trim()
 if(trimmed.includes(',')||trimmed.includes(' '))return null
 if(trimmed.includes('.')&&!/^\d{1,3}(?:\.\d{3})+$/.test(trimmed))return null
 const cleaned=trimmed.replace(/\./g,'')
 if(!/^\d+$/.test(cleaned))return null
 const parsed=Number(cleaned)
 return Number.isSafeInteger(parsed)&&parsed<=999999999999?parsed:null
}

export function formatRupiah(value){
 if(value===null||value===undefined||value==='')return ''
 const parsed=parseRupiah(String(value).replace(/[^\d]/g,''))
 return parsed===null?'':parsed.toLocaleString('id-ID')
}

export function formatRupiahInput(input){
 const formatAtCaret=()=>{
  const before=input.selectionStart??input.value.length
  const digitsBefore=(input.value.slice(0,before).match(/\d/g)||[]).length
  const raw=input.value.replace(/[^\d]/g,'')
  if(!raw){input.value='';return}
  const parsed=Number(raw)
  if(!Number.isSafeInteger(parsed)||parsed>999999999999){
   input.value=input.value.replace(/[^\d]/g,'').slice(0,12)
  }
  input.value=formatRupiah(input.value)
  let seen=0,position=0
  for(;position<input.value.length&&seen<digitsBefore;position++)if(/\d/.test(input.value[position]))seen++
  input.setSelectionRange(position,position)
 }
 input.type='text'
 input.inputMode='numeric'
 input.autocomplete='off'
 input.addEventListener('input',formatAtCaret)
 if(input.value)formatAtCaret()
 return input
}

export function normalizeWalletName(name){
 return String(name||'').toLowerCase()
  .replace(/[^a-z0-9]+/g,'')
  .replace(/^shoppepay$/,'shopeepay')
}

export function parseQuickAmount(text){
 const normalized=String(text).toLowerCase()
 let match=normalized.match(/(?:^|\s)(\d+(?:[.,]\d+)?)\s*(k|rb|ribu|juta|jt)\b/)
 if(!match){
  match=normalized.match(/(?:^|\s)(\d{1,3}(?:\.\d{3})+|\d{1,12})(?:$|\s|(?:[^\w]))/)
  if(!match)return null
 }
 let amount
 if(match[2]){
  const base=Number(match[1].replace(',','.'))
  if(!Number.isFinite(base))return null
  const unit=match[2]
  amount=base*(unit==='k'||unit==='rb'||unit==='ribu'?1000:1000000)
 }else{
  const raw=match[1]
  amount=raw.includes('.')?Number(raw.replace(/\./g,'')):Number(raw)
 }
 if(!Number.isSafeInteger(amount)||amount<1||amount>999999999999)return null
 return amount
}

export function quickCategory(text){
 if(/\b(gaji|uang masuk|pemasukan|pendapatan)\b/i.test(text))return 'Pemasukan'
 if(/\b(makan|minum|nongkrong|kopi|sarapan|makan siang|makan malam)\b/i.test(text))return 'Makan & minum'
 if(/\b(bensin|transport|ojek|taksi|parkir|tol|kereta|bus)\b/i.test(text))return 'Transportasi'
 if(/\b(belanja|beli|belanjaan)\b/i.test(text))return 'Belanja'
 if(/\b(bayar|tagihan|listrik|air|internet|wifi|pulsa)\b/i.test(text))return 'Tagihan'
 if(/\b(nonton|game|hiburan|bioskop|spotify)\b/i.test(text))return 'Hiburan'
 return null
}

export function parseQuickCapture(text,wallets,today=localDate()){
 const clean=String(text||'').trim()
 if(!clean)return {status:'missing',message:'Tuliskan jenis transaksi dan nominal, misalnya “pemasukan 100k cash”.'}
 if(/\btransfer\b|transfer antar/i.test(clean))return {status:'transfer',message:'Transfer ditangani lewat form Transfer antardompet.'}
 const incoming=/\b(pemasukan|gaji|uang masuk|pendapatan)\b/i.test(clean)
 const outgoing=/\b(pengeluaran|beli|bayar|makan|minum|nongkrong|bensin|transport|ojek|taksi|tagihan)\b/i.test(clean)
 let kind=incoming&&!outgoing?'income':outgoing&&!incoming?'expense':incoming&&outgoing?'':null
 const amount=parseQuickAmount(clean)
 if(!kind)return {status:'missing',kind:null,amount,message:'Jenis transaksi belum jelas. Tambahkan “pemasukan” atau “pengeluaran”.'}
 if(amount===null)return {status:'missing',kind,amount:null,message:'Nominal belum jelas atau tidak valid. Contoh: 100k atau 100.000.'}
 const active=wallets.filter(w=>!w.archived)
 const compact=normalizeWalletName(clean)
 const matches=active.filter(w=>{
  const normalized=normalizeWalletName(w.name)
  if(!normalized)return false
  return compact.includes(normalized)
   || normalized==='shopeepay'&&/\bshoppepay\b/i.test(clean)
   || compact.includes(normalizeWalletName(w.name.replace(/shopeepay/i,'shoppepay')))
 }).map(w=>w.id)
 if(!matches.length)return {status:'missing',kind,amount,walletChoices:[],message:'Dompet belum jelas. Pilih dompet aktif dari daftar; jangan ketik dompet baru.'}
 if(matches.length>1)return {status:'choices',kind,amount,walletChoices:matches,message:'Ada beberapa dompet yang mungkin cocok. Pilih salah satu.'}
 const category=kind==='income'?'Pemasukan':quickCategory(clean)
 if(kind==='expense'&&!category)return {status:'missing',kind,amount,wallet_id:matches[0],walletChoices:matches,message:'Kategori belum jelas. Sebutkan makan, transport, belanja, tagihan, atau hiburan.'}
 return {status:'ready',kind,amount,wallet_id:matches[0],walletChoices:matches,category,note:clean.replace(/\b\d+(?:[.,]\d+)?(?:k|rb|ribu|jt|juta)?\b/gi,'').trim().replace(/\s+/g,' ').slice(0,500)||category,occurred_on:today}
}

export function categoryBudgetStatus(limit,used){
 const safeLimit=Number(limit||0),safeUsed=Number(used||0)
 if(safeLimit<=0)return {percent:0,status:'none',remaining:0,over:0}
 const percent=Math.round(safeUsed*100/safeLimit),remaining=safeLimit-safeUsed
 return {percent,status:safeUsed>=safeLimit?'limit':percent>=80?'warning':'ok',remaining:remaining>=0?remaining:0,over:remaining<0?-remaining:0}
}

export function periodComparison(transactions,wallets,periodStart,periodEnd,previousStart,previousEnd){
 const totalInPeriod=(start,end)=>{
  const selected=transactions.filter(t=>t.occurred_on>=start&&t.occurred_on<=end)
  return {
   income:selected.filter(t=>t.kind==='income').reduce((s,t)=>s+Number(t.amount||0),0),
    expense:selected.reduce((s,t)=>s+(t.kind==='expense'?Number(t.amount||0):t.kind==='transfer'?Number(t.fee||0):0),0)
  }
 }
 const current=totalInPeriod(periodStart,periodEnd),previous=totalInPeriod(previousStart,previousEnd)
 const change=(now,old)=>old===0?null:{value:now-old,percent:old===0?null:Math.round((now-old)*100/old)}
 return {income:current.income,expense:current.expense,difference:current.income-current.expense,previousIncome:previous.income,previousExpense:previous.expense,incomeChange:change(current.income,previous.income),expenseChange:change(current.expense,previous.expense)}
}
