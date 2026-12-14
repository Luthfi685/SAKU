export const categories=['Makan & minum','Transportasi','Belanja','Tagihan','Hiburan','Lainnya','Pemasukan','Transfer']
export const colors=['#079c77','#6392ed','#ffb755','#9b86ee','#ef8671','#93aaa7','#008960','#4875ab']
export function localDate(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export function monthStart(d=localDate()){return d.slice(0,7)+'-01'}
export function monthEnd(m){const [y,n]=m.split('-').map(Number);return localDate(new Date(y,n,0))}
export const sum=(a,key='amount')=>a.reduce((s,t)=>s+Number(t[key]||0),0)
export function balance(wallet,tx){return Number(wallet.opening_balance)+tx.reduce((s,t)=>s+(t.wallet_id===wallet.id?(t.kind==='income'?Number(t.amount):-Number(t.amount)-Number(t.fee)):t.destination_id===wallet.id?Number(t.amount):0),0)}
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
