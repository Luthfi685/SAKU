import './style.css'
import './auth.css'
import {authMarkup} from './auth'
import {icons} from './icons'
import {star,waves} from './visuals'
import {client,load,message,all} from './db'
import {categories,colors,localDate,monthStart,monthEnd,sum,balance,summary,forecast,validAmount,formatRupiah,parseRupiah,parseQuickCapture,normalizeWalletName,categoryBudgetStatus,periodComparison} from './core'
const $=s=>document.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const i=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.wallet)+'</svg>'
const rp=n=>'Rp'+Number(n||0).toLocaleString('id-ID')
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const monthLabel=m=>new Date(m+'T12:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
const tag=(n,c='#008766')=>'<span class="icon" style="background:'+c+'18;color:'+c+'">'+i(n)+'</span>'
const logo='<button class="logo row" data-action="nav" data-page="home"><img src="/icon.svg" width="35" height="35" alt="">Saku</button>'
const sym=['utensils','car-front','shopping-bag','receipt','gamepad-2','shapes','arrow-down-left','arrow-left-right']
let user=null,data={wallets:[],transactions:[],budgets:[],goals:[],bills:[],category_budgets:[]},page='home',month=monthStart(),hidden=false,busy=false,loading=false,authMode='login',recovery=location.hash.includes('type=recovery'),chats=[],chatBusy=false,filterW='',filterC='',search='',generation=0
const names={home:'Beranda',wallets:'Dompet',history:'Riwayat',reports:'Laporan',ai:'Catat Cepat',plans:'Rencana'},navIcons={home:'house',wallets:'wallet',history:'history',reports:'chart-no-axes-column',ai:'zap',plans:'calendar-days'}
const money=n=>hidden?'••••••':rp(n)
const stat=()=>summary(data.wallets,data.transactions,month)
const budgetAt=m=>data.budgets.find(b=>b.month_start===m)?.amount??null
const plan=()=>forecast(data.wallets,data.transactions,data.bills,data.goals,budgetAt(monthStart()))
const walletName=id=>data.wallets.find(w=>w.id===id)?.name||'Dompet'
const note=t=>t.note||t.category
let timer
function toast(s){$('.toast').textContent=s;$('.toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('.toast').hidden=true,4500)}
function button(label,action,cls='btn',attrs=''){return '<button class="'+cls+'" data-action="'+action+'" '+attrs+'>'+label+'</button>'}
function opts(items,value){return items.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(n)+'</option>').join('')}
function walletsOpts(value){return opts(data.wallets.filter(w=>!w.archived).map(w=>[w.id,w.name]),value)}
function amount(value=0,name='amount',zero=false){return '<input name="'+name+'" type="text" inputmode="numeric" autocomplete="off" data-money="'+(zero?'zero':'positive')+'" maxlength="15" required value="'+esc(formatRupiah(value))+'">'}
function field(label,input){return '<label>'+label+input+'</label>'}
function modal(title,body){$('dialog').innerHTML='<div class="between"><h2>'+esc(title)+'</h2>'+button(i('x'),'close','icon','aria-label="Tutup"')+'</div>'+body;if(!$('dialog').open)$('dialog').showModal()}
function close(){if(!busy)$('dialog').close()}
function errorBox(){return '<p class="form-error" role="alert" hidden></p>'}
function setError(f,s){const e=f.querySelector('.form-error');if(e){e.hidden=false;e.textContent=s}else toast(s)}
function authView(){
 $('#app').innerHTML=authMarkup({mode:authMode,recovery,icon:i})
}
function render(){
 if(!user||recovery)return authView()
 const name=user.user_metadata?.full_name||user.email?.split('@')[0]||'Kamu',initial=esc(name.slice(0,2).toUpperCase())
 const nav=k=>button(i(navIcons[k])+names[k],'nav','nav '+(page===k?'active':''),'data-page="'+k+'"')
 $('#app').innerHTML='<aside>'+logo+Object.keys(names).map(nav).join('')+'<button class="profile row" data-action="profile"><span class="avatar">'+initial+'</span><div>'+esc(name)+'<small>Akun pribadi</small></div></button></aside><div class="wrap"><main><header><div><h1>'+(page==='home'?'Halo, '+esc(name)+'!':names[page])+'</h1><small>'+dateLabel(localDate())+'</small></div><div class="row">'+button(i('refresh-cw'),'refresh','icon outline','aria-label="Sinkronkan data"')+button(initial,'profile','avatar','aria-label="Akun"')+button(i('plus')+'Catat transaksi','tx','btn desktop')+'</div></header>'+(loading?'<p class="loading" role="status">Menyinkronkan data…</p>':'')+({home, wallets:walletsPage, history:historyPage,reports,plans,ai:aiPage}[page]())+'</main></div><footer>'+nav('home')+nav('wallets')+button(i('plus'),'tx','plus','aria-label="Catat transaksi"')+nav('reports')+nav('ai')+'</footer>'
 if(page==='ai')$('.thread').scrollTop=$('.thread').scrollHeight
}
function monthPicker(){return '<label class="monthpick"><span class="sr-only">Bulan laporan</span><input type="month" value="'+month.slice(0,7)+'" data-change="month"></label>'}
function hero(){const s=stat();return '<section class="box hero">'+waves+'<div class="row label">Total saldo '+button(i(hidden?'eye-off':'eye'),'hide','','aria-label="Sembunyikan saldo"')+'</div><div class="money">'+money(s.total)+'</div><div class="flows">'+['Pemasukan','Pengeluaran'].map((n,k)=>'<div class="row"><span class="icon">'+i(k?'arrow-up-right':'arrow-down-left')+'</span><div><small>'+n+' · '+monthLabel(month)+'</small><b>'+money(k?s.expense:s.income)+'</b></div></div>').join('')+'</div></section>'}
function aiPrompt(){return '<form class="prompt" data-form="chat"><input name="q" maxlength="1000" required aria-label="Pesan asisten" placeholder="Tanya atau catat pengeluaran…" '+(chatBusy?'disabled':'')+'><button class="icon" aria-label="Kirim" '+(chatBusy?'disabled':'')+'>'+i('arrow-up')+'</button></form>'}
function home(){const f=plan();return '<div class="between periodrow"><span class="muted">Ringkasan bulanan</span>'+monthPicker()+'</div><div class="grid">'+hero()+'<section class="box assist">'+star+'<h2>Catat Cepat</h2><p>Catat pemasukan dan pengeluaran lewat kalimat sederhana.</p>'+aiPrompt()+'</section><button class="box between planlink" data-action="nav" data-page="plans"><span class="row">'+tag('calendar-days')+'<span>Rencana bulan ini<small>'+f.pending.length+' tagihan tersisa</small></span></span><span class="right">'+money(f.daily)+'<small>per hari '+i('chevron-right')+'</small></span></button>'+graph()+categoryBox()+recent()+walletBox()+'</div>'}
function graph(){const s=stat(),n=Number(monthEnd(month).slice(-2)),values=Array.from({length:n},(_,j)=>sum(s.selected.filter(t=>t.occurred_on.slice(-2)===String(j+1).padStart(2,'0')&&t.kind==='expense'))+sum(s.selected.filter(t=>t.occurred_on.slice(-2)===String(j+1).padStart(2,'0')),'fee')),max=Math.max(1,...values)
 return '<section class="box"><div class="between"><h2>Pengeluaran harian</h2><small>'+monthLabel(month)+'</small></div><div class="chartTop">'+money(s.expense)+'</div><div class="bars">'+values.map((v,k)=>'<button data-action="day" data-date="'+month.slice(0,7)+'-'+String(k+1).padStart(2,'0')+'" aria-label="'+(k+1)+' '+monthLabel(month)+', '+money(v)+'" title="'+(k+1)+': '+money(v)+'"><span style="height:'+Math.max(2,120*v/max)+'px"></span></button>').join('')+'</div><div class="between muted"><span>1</span><span>'+monthLabel(month)+'</span><span>'+n+'</span></div><small>Ketuk batang untuk melihat transaksi.</small></section>'}
function categoryBox(){const s=stat(),values=categories.slice(0,6).map((n,k)=>({n,k,a:sum(s.selected.filter(t=>t.kind==='expense'&&t.category===n))}));const other=sum(s.selected.filter(t=>t.kind==='expense'&&!categories.includes(t.category)))+sum(s.selected,'fee');values[5].a+=other;const v=values.filter(x=>x.a).sort((a,b)=>b.a-a.a);let start=0;const gradient=v.map(x=>{let end=start+x.a*100/s.expense,r=colors[x.k]+' '+start+'% '+end+'%';start=end;return r}).join(',')
 return '<section class="box catbox"><h2>Per kategori</h2>'+(v.length?'<div class="donutblock"><div class="donut" style="background:conic-gradient('+gradient+')"><div class="hole"><small>Transaksi</small>'+s.selected.filter(t=>t.kind==='expense').length+'</div></div><div class="legend">'+v.map(x=>'<div class="between"><span class="row"><span class="spot" style="background:'+colors[x.k]+'"></span>'+x.n.split(' &')[0]+'</span><b>'+Math.round(x.a*100/s.expense)+'%</b></div>').join('')+'</div></div>':'<p class="empty">Belum ada pengeluaran bulan ini.</p>')+budgetBox()+'</section>'}
function budgetBox(){const b=budgetAt(month),s=stat(),pct=b?Math.round(s.expense*100/b):0;return '<button class="compact full" data-action="budget"><div class="between"><span>Anggaran bulanan</span><span class="link">'+(b?pct+'%':'Atur budget')+i('chevron-right')+'</span></div>'+(b?'<div class="budgetLine"><div style="width:'+Math.min(100,pct)+'%"></div></div><div class="between muted"><span>'+money(s.expense)+'</span><span>dari '+money(b)+'</span></div>':'')+'</button>'}
function txRows(list){return [...list].sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)||b.created_at.localeCompare(a.created_at)).map(t=>{let k=t.kind==='adjustment'?5:t.kind==='transfer'?7:t.kind==='income'?6:Math.max(0,categories.indexOf(t.category));return '<button class="item between" data-action="'+(t.kind==='adjustment'?'walletDetail':'tx')+'" '+(t.kind==='adjustment'?'data-id="'+t.wallet_id+'"':'data-id="'+t.id+'"')+'><span class="row">'+tag(t.kind==='adjustment'?'scale':'',colors[k])+'<span>'+esc(t.kind==='adjustment'?'Penyesuaian saldo: '+(t.note||'Saldo disesuaikan'):note(t))+'<small>'+esc(walletName(t.wallet_id))+(t.destination_id?' → '+esc(walletName(t.destination_id)):'')+' · '+dateLabel(t.occurred_on)+'</small></span></span><span class="right '+(t.kind==='income'?'positive':t.kind==='adjustment'&&Number(t.adjustment_delta)>0?'positive':'')+'">'+(hidden?'':t.kind==='adjustment'?((Number(t.adjustment_delta)>0?'+':'')+rp(Number(t.adjustment_delta))):t.kind==='income'?'+':t.kind==='expense'?'-':'')+(t.kind==='adjustment'?'':money(t.amount))+(!t.kind?.includes('adjustment')&&Number(t.fee)?'<small>Biaya '+money(t.fee)+'</small>':'')+'</span></button>'}).join('')||'<p class="empty">Belum ada transaksi.</p>'}
function recent(){return '<section class="box recent"><div class="between"><h2>Transaksi terbaru</h2>'+button('Lihat semua '+i('chevron-right'),'nav','link','data-page="history"')+'</div>'+txRows([...data.transactions].sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)||b.created_at.localeCompare(a.created_at)).slice(0,4))+'</section>'}
function walletBox(){return '<section class="box walletbox"><div class="between"><h2>Dompet saya</h2>'+button(i('plus')+'Tambah','wallet','link')+'</div>'+data.wallets.filter(w=>!w.archived).map(w=>'<button class="item between" data-action="walletDetail" data-id="'+w.id+'"><span class="row">'+tag(w.kind==='Bank'?'landmark':w.kind==='Tunai'?'banknote':'wallet',w.kind==='Bank'?'#326bd5':w.kind==='Tunai'?'#069768':'#159dc3')+'<span>'+esc(w.name)+'<small>'+w.kind+'</small></span></span>'+money(balance(w,data.transactions))+'</button>').join('')+(!data.wallets.length?'<p class="empty">Mulai dengan menambahkan dompet pertama.</p>':'')+'</section>'}
function walletsPage(){return '<div class="grid"><div class="stack">'+hero()+button(i('arrow-left-right')+'Transfer antardompet','transfer','btn')+'</div>'+walletBox()+'</div>'}
function filtered(){return stat().selected.filter(t=>(!filterW||t.wallet_id===filterW||t.destination_id===filterW)&&(!filterC||t.category===filterC)&&note(t).toLowerCase().includes(search.toLowerCase()))}
function historyPage(){return '<section class="box"><div class="filters">'+monthPicker()+'<input aria-label="Cari transaksi" placeholder="Cari transaksi…" value="'+esc(search)+'" data-input="search"><select aria-label="Dompet" data-change="wallet"><option value="">Semua dompet</option>'+walletsOpts(filterW)+'</select><select aria-label="Kategori" data-change="category"><option value="">Semua kategori</option>'+opts(categories.map(c=>[c,c]),filterC)+'</select></div><div id="historyRows">'+txRows(filtered())+'</div></section>'}
function reports(){
 const isRunning=month===monthStart(localDate())
 const currentStart=month
 const currentEnd=isRunning?localDate():monthEnd(month)
 const year=Number(month.slice(0,4)),monthNumber=Number(month.slice(5,7))
 const previous=new Date(year,monthNumber-2,1)
 const previousStart=localDate(previous)
 const previousFullEnd=monthEnd(previousStart)
 const previousEnd=isRunning?previousFullEnd.slice(0,8)+String(Math.min(Number(currentEnd.slice(-2)),Number(previousFullEnd.slice(-2)))).padStart(2,'0'):previousFullEnd
 const comparison=periodComparison(data.transactions,data.wallets,currentStart,currentEnd,previousStart,previousEnd)
 const currentTransactions=data.transactions.filter(t=>t.occurred_on>=currentStart&&t.occurred_on<=currentEnd&&t.kind==='expense')
 const largest=categories.slice(0,6).map(category=>({category,amount:sum(currentTransactions.filter(t=>t.category===category))})).sort((a,b)=>b.amount-a.amount)[0]
 const periodLabel=isRunning?'rentang tanggal setara bulan berjalan':'periode terpilih'
 const changeText=(change,kind)=>{
  if(change===null)return 'Perbandingan '+kind+' tidak dapat dinilai karena periode sebelumnya bernilai nol.'
  const direction=change.value>0?'naik':change.value<0?'turun':'tetap'
  return kind+' '+direction+' Rp'+Math.abs(change.value).toLocaleString('id-ID')+' ('+(change.percent===null?'perubahan tidak dapat dihitung':Math.abs(change.percent)+'%')+')'
 }
 const summaryText=comparison.expense>0&&largest?.amount>0
  ?'Pengeluaran terbesar pada '+periodLabel+' ada di '+largest.category+'.'
  :'Belum ada pengeluaran pada '+periodLabel+' untuk diringkas.'
 return '<div class="between periodrow">'+monthPicker()+button(i('download')+'Export CSV','export','pill')+'</div><div class="grid"><section class="box stack"><h2>Ringkasan pola keuangan</h2><small>'+dateLabel(currentStart)+' sampai '+dateLabel(currentEnd)+'</small><div class="math">'+
 '<div class="between"><span>Total pemasukan</span><b>'+rp(comparison.income)+'</b></div>'+
 '<div class="between"><span>Total pengeluaran</span><b>'+rp(comparison.expense)+'</b></div>'+
 '<div class="between"><span>Selisih</span><b>'+rp(comparison.difference)+'</b></div>'+
 '<div class="between"><span>Kategori terbesar</span><b>'+esc(largest?.amount?largest.category:'Belum ada')+'</b></div></div><p>'+summaryText+'</p></section><section class="box stack"><h2>Perbandingan periode sebelumnya</h2><small>'+dateLabel(previousStart)+' sampai '+dateLabel(previousEnd)+(isRunning?' · rentang tanggal setara':'')+'</small><p>'+changeText(comparison.incomeChange,'Pemasukan')+'</p><p>'+changeText(comparison.expenseChange,'Pengeluaran')+'</p></section>'+graph()+categoryBox()+recent()+'</div>'
}
function plans(){
 const f=plan(),m=monthStart(),budget=budgetAt(m)
 const line=(n,v)=>'<div class="between"><span>'+n+'</span><b>'+rp(v)+'</b></div>'
 const catRows=(data.category_budgets||[]).filter(b=>b.month_start===m).map(b=>{
  const used=sum(stat().selected.filter(t=>t.kind==='expense'&&t.category===b.category))
  const status=categoryBudgetStatus(b.amount,used)
  const warning=status.status==='limit'?'<small class="warning">Sudah mencapai/melampaui batas'+(status.over?' · Kelebihan '+rp(status.over):'')+'.</small>':status.status==='warning'?'<small class="warning">Sudah mencapai 80% budget.</small>':''
   const barClass=(status.status==='warning'||status.status==='limit')?'warn':''
   return '<button class="goal full" data-action="categoryBudget" data-category="'+esc(b.category)+'"><div class="between"><b>'+esc(b.category)+'</b><span>'+status.percent+'%</span></div><div class="budgetLine"><div class="'+barClass+'" style="width:'+Math.min(100,status.percent)+'%"></div></div><div class="between muted"><span>'+rp(used)+' terpakai</span><span>'+rp(status.remaining)+' sisa</span></div>'+warning+'</button>'
 })
 const categoryBox='<section class="box"><div class="between"><h2>Budget per kategori</h2>'+button(i('plus')+'Tambah','categoryBudget','link')+'</div>'+catRows.join('')+(catRows.length?'':'<p class="empty">Belum ada budget kategori untuk bulan ini.</p>')+'</section>'
 return '<div class="grid planning"><section class="box stack daily"><h2>Jatah belanja harian</h2><div class="money">'+rp(f.daily)+'</div><small>'+f.days+' hari tersisa termasuk hari ini</small><div class="math">'+line('Saldo di luar tabungan',stat().total-f.reserved)+(budget!=null?line('Sisa anggaran',budget-summary(data.wallets,data.transactions,m).expense):'<span>Anggaran belum diatur.</span>')+line('Tagihan tersisa',f.due)+line(f.left>=0?'Bisa dibelanjakan':'Kekurangan dana',Math.abs(f.left))+'</div><p class="muted">Sisa anggaran dan saldo di luar tabungan dibandingkan, lalu nilai terkecil dikurangi tagihan dan dibagi sisa hari bulan ini.</p>'+button('Atur anggaran bulan ini','currentBudget','btn soft')+'</section><div class="stack">'+categoryBox+'<section class="box"><div class="between"><h2>Tagihan bulanan</h2>'+button(i('plus')+'Tambah','bill','link')+'</div>'+data.bills.filter(b=>b.active).map(b=>{let paid=data.transactions.some(t=>t.bill_id===b.id&&t.bill_month===m);return '<button class="item between" data-action="billDetail" data-id="'+b.id+'"><span>'+esc(b.name)+'<small>'+(paid?'Lunas bulan ini':'Jatuh tempo '+Math.min(b.due_day,Number(monthEnd(m).slice(-2)))+' '+monthLabel(m))+'</small></span><span>'+rp(b.amount)+'<small>'+(paid?'Lihat pembayaran':'Catat bayar')+'</small></span></button>'}).join('')+(!data.bills.some(b=>b.active)?'<p class="empty">Belum ada tagihan.</p>':'')+'</section><section class="box"><div class="between"><h2>Target tabungan</h2>'+button(i('plus')+'Tambah','goal','link')+'</div>'+data.goals.map(g=>'<button class="goal full" data-action="goal" data-id="'+g.id+'"><div class="between"><b>'+esc(g.name)+'</b><span>'+Math.floor(g.saved*100/g.target)+'%</span></div><div class="budgetLine"><div style="width:'+g.saved*100/g.target+'%"></div></div><div class="between muted"><span>'+rp(g.saved)+'</span><span>dari '+rp(g.target)+'</span></div></button>').join('')+'<p class="muted compact">Dana yang disisihkan tetap ada di dompet.</p></section></div></div>'
}
const providers=[['ShopeePay','E-wallet'],['DANA','E-wallet'],['OVO','E-wallet'],['GoPay','E-wallet'],['LinkAja','E-wallet'],['i.saku','E-wallet'],['BCA','Bank'],['Mandiri','Bank'],['BRI','Bank'],['BNI','Bank'],['Jenius','Bank'],['SeaBank','Bank']]
function walletPicker(){modal('Tambah dompet','<div class="picker"><div class="providers">'+providers.map(([n,k],j)=>button(tag(k==='Bank'?'landmark':'wallet')+n,'walletForm','','data-provider="'+j+'" '+(data.wallets.some(w=>w.name.toLowerCase()===n.toLowerCase()&&!w.archived)?'disabled':''))).join('')+'</div>'+button(i('plus')+'Dompet lain atau tunai','walletForm','btn soft full')+'</div>')}
function walletForm(j){const p=providers[j];modal('Tambah dompet','<form class="stack" data-form="wallet">'+field('Nama dompet','<input name="name" required maxlength="60" value="'+esc(p?.[0]||'')+'">')+field('Jenis','<select name="kind">'+opts(['Bank','E-wallet','Tunai'].map(x=>[x,x]),p?.[1]||'E-wallet')+'</select>')+field('Saldo awal (Rp)',amount(0,'opening_balance',true))+'<small>Isi saldo saat mulai mencatat. Saldo awal tidak dihitung sebagai pemasukan.</small>'+errorBox()+'<button class="btn">Tambah dompet</button></form>')}
function walletDetail(id){
 const w=data.wallets.find(w=>w.id===id)
 if(!w)return
 const current=balance(w,data.transactions)
 modal(w.name,'<div class="stack"><h2>'+rp(current)+'</h2><small>Saldo menurut catatan</small>'+button('Cocokkan saldo','matchBalance','btn soft','data-id="'+id+'"')+button('Lihat transaksi','walletHistory','btn','data-id="'+id+'"')+'<p class="muted">Penyesuaian tercatat terpisah dan tidak masuk pemasukan atau pengeluaran.</p></div>')
}
function matchBalanceForm(id){
 const w=data.wallets.find(w=>w.id===id)
 if(!w)return
 modal('Cocokkan saldo','<form class="stack" data-form="matchPreview" data-id="'+id+'">'+field('Saldo aktual (Rp)',amount(balance(w,data.transactions),'actual',true))+field('Alasan penyesuaian','<input name="reason" required maxlength="500" placeholder="Contoh: saldo cek rekening">')+errorBox()+'<button class="btn">Tinjau selisih</button></form>')
}
let editing=null
function txForm(id,kind){
 if(!data.wallets.length){toast('Tambahkan dompet dulu');return walletPicker()}
 const t=id?data.transactions.find(t=>t.id===id):editing||{}
 editing={...t,kind:kind||t.kind||'expense'}
 const e=editing
 if(e.kind==='transfer'&&data.wallets.length<2){toast('Transfer perlu dua dompet');return walletPicker()}
 modal(t.id?'Edit transaksi':'Catat transaksi','<form class="stack" data-form="tx"><div class="segment">'+['expense','income','transfer'].map((k,j)=>'<button type="button" class="'+(e.kind===k?'on':'')+'" data-action="txKind" data-kind="'+k+'">'+['Pengeluaran','Pemasukan','Transfer'][j]+'</button>').join('')+'</div>'+field('Nominal (Rp)',amount(e.amount||''))+field(e.kind==='transfer'?'Dari dompet':'Dompet','<select name="wallet_id">'+walletsOpts(e.wallet_id||filterW)+'</select>')+(e.kind==='transfer'?field('Ke dompet','<select name="destination_id">'+walletsOpts(e.destination_id||data.wallets.find(w=>w.id!==(e.wallet_id||data.wallets[0].id))?.id)+'</select>')+field('Biaya admin (Rp)',amount(e.fee||0,'fee',true)):e.kind==='expense'?field('Kategori','<select name="category">'+opts(categories.slice(0,6).map(x=>[x,x]),e.category)+'</select>'):'')+field('Catatan','<input name="note" maxlength="500" value="'+esc(e.note)+'">')+field('Tanggal','<input type="date" name="occurred_on" required max="'+localDate()+'" value="'+(e.occurred_on||localDate())+'">')+errorBox()+'<button class="btn">Simpan transaksi</button>'+(t.id?button('Hapus transaksi','delete','danger','type="button" data-table="transactions" data-id="'+t.id+'"'):'')+'</form>')
}
function budgetForm(){modal('Anggaran '+monthLabel(month),'<form class="stack" data-form="budget">'+field('Batas pengeluaran (Rp)',amount(budgetAt(month)||''))+errorBox()+'<button class="btn">Simpan anggaran</button></form>')}
function categoryBudgetForm(category){
 const existing=(data.category_budgets||[]).find(b=>b.month_start===month&&b.category===category)
 modal(category?'Budget '+category:'Budget per kategori','<form class="stack" data-form="categoryBudget">'+(category?'<input type="hidden" name="category" value="'+esc(category)+'">'+field('Kategori','<select name="categoryDisplay" disabled>'+opts([[category,category]],category)+'</select>'):'<label>Kategori<select name="category">'+opts(categories.slice(0,6).map(c=>[c,c]),categories[0])+'</select></label>')+field('Batas budget (Rp)',amount(existing?.amount||0,'amount',true))+errorBox()+'<button class="btn">'+(existing?'Simpan perubahan':'Tambah budget')+'</button>'+(existing?button('Hapus budget','deleteCategoryBudget','danger','type="button" data-id="'+existing.id+'"'):'')+'</form>')
}
function billForm(){modal('Tagihan bulanan','<form class="stack" data-form="bill">'+field('Nama tagihan','<input name="name" maxlength="80" required>')+field('Nominal (Rp)',amount(''))+field('Tanggal jatuh tempo','<input name="due_day" type="number" min="1" max="31" required inputmode="numeric">')+'<small>Bulan pendek memakai tanggal terakhir. Pengingat muncul di Saku, belum berupa notifikasi HP.</small>'+errorBox()+'<button class="btn">Simpan tagihan</button></form>')}
function billDetail(id){const b=data.bills.find(b=>b.id===id),paid=data.transactions.find(t=>t.bill_id===id&&t.bill_month===monthStart());modal(b.name,'<div class="stack"><h2>'+rp(b.amount)+'</h2>'+(paid?'<p>Dibayar '+dateLabel(paid.occurred_on)+' dari '+esc(walletName(paid.wallet_id))+'.</p>'+button('Lihat transaksi','billTx','btn soft','data-id="'+paid.id+'"'):!data.wallets.length?'<p>Tambahkan dompet sebelum mencatat pembayaran.</p>':'<form class="stack" data-form="payment" data-id="'+id+'">'+field('Dompet','<select name="wallet_id">'+walletsOpts()+'</select>')+'<small>Ini mencatat pembayaran yang sudah lo lakukan. Saku tidak mengirim uang ke penyedia layanan.</small>'+errorBox()+'<button class="btn">Catat sudah dibayar</button></form>')+button('Nonaktifkan jadwal','archiveBill','danger','data-id="'+id+'"')+'</div>')}
function goalForm(id){const g=data.goals.find(g=>g.id===id);modal(g?'Atur target':'Target tabungan','<form class="stack" data-form="goal" data-id="'+(id||'')+'">'+field('Nama target','<input name="name" maxlength="80" required value="'+esc(g?.name)+'">')+field('Target (Rp)',amount(g?.target||'','target'))+field('Total yang disisihkan (Rp)',amount(g?.saved||0,'saved',true))+'<small>Alokasi tabungan tetap berada di saldo dompet.</small>'+errorBox()+'<button class="btn">Simpan target</button>'+(id?button('Hapus target','delete','danger','type="button" data-table="goals" data-id="'+id+'"'):'')+'</form>')}
function profile(){modal('Akun Saku','<div class="stack"><p>'+esc(user.email)+'</p><p class="muted">Data tersimpan di Supabase. Sinkronisasi juga berjalan saat kembali ke halaman ini.</p>'+button('Ganti password','password','btn soft')+button(i('download')+'Export semua transaksi','exportAll','btn soft')+button(i('log-out')+'Keluar','logout','btn')+'</div>')}
function passwordForm(){modal('Ganti password','<form class="stack" data-form="password">'+field('Password saat ini','<input type="password" name="current" required autocomplete="current-password">')+field('Password baru','<input type="password" name="password" required minlength="8" maxlength="128" autocomplete="new-password">')+errorBox()+'<button class="btn">Simpan password</button></form>')}
function aiPage(){return '<div class="chat"><div class="thread"><div class="chatbrand">'+tag('zap')+'<h2>Catat cepat</h2><p class="muted">Tulis transaksi seperti biasa. Pratinjau dapat diedit sebelum disimpan.</p></div><div class="examples">'+['pemasukan 100k cash','nongkrong 50k cash','beli bensin 50.000 bca'].map((x,j)=>button(x,'example','pill','data-example="'+j+'"')).join('')+chats.map((m,j)=>'<div class="bubble '+(m.mine?'mine':'')+'">'+esc(m.text)+(m.choices?.length?'<div class="examples">'+m.choices.map((walletId,k)=>button(esc(walletName(walletId)),'quickWallet','pill','data-index="'+j+'" data-wallet="'+walletId+'"')).join('')+'</div>':'')+(m.drafts?'<form class="draft stack" data-form="drafts" data-index="'+j+'">'+m.drafts.map((d,k)=>'<div><b>Pratinjau transaksi</b>'+field('Jenis','<select name="kind'+k+'">'+opts([['income','Pemasukan'],['expense','Pengeluaran']],d.kind)+'</select>')+field('Nominal (Rp)',amount(d.amount,'amount'+k))+field('Dompet','<select name="wallet'+k+'" required><option value="">Pilih dompet</option>'+walletsOpts(d.wallet_id)+'</select>')+field('Kategori','<select name="category'+k+'">'+opts(categories.slice(0,6).map(c=>[c,c]),d.category)+'</select>')+field('Catatan','<input name="note'+k+'" maxlength="500" value="'+esc(d.note)+'">')+field('Tanggal','<input type="date" name="date'+k+'" required max="'+localDate()+'" value="'+d.occurred_on+'">')+'</div>').join('')+errorBox()+'<button class="btn">Konfirmasi dan simpan</button>'+button('Batal','cancelDraft','link','type="button" data-index="'+j+'"')+'</form>':'')+'</div>').join('')+(chatBusy?'<div class="bubble" role="status">Memeriksa kalimat…</div>':'')+'</div>'+aiPrompt()+'</div>'}
async function ask(q){
 if(chatBusy||!q.trim())return
 const owner=user.id;page='ai';chats.push({mine:true,text:q});chatBusy=true;render()
 const parsed=parseQuickCapture(q,data.wallets,localDate())
 if(user?.id!==owner)return
 if(parsed.status==='transfer')chats.push({text:parsed.message})
 else if(parsed.status==='ready')chats.push({text:'Pratinjau siap diperiksa.',drafts:[parsed]})
 else if(parsed.status==='choices')chats.push({text:parsed.message,choices:parsed.walletChoices,query:q})
 else chats.push({text:parsed.message})
 chatBusy=false;render()
}
async function sync({quiet=false}={}){
 if(!user)return
 const gen=++generation,id=user.id
 if(!quiet){loading=true;render()}
 try{const fresh=await load(id);if(gen!==generation||user?.id!==id)return;data=fresh;loading=false;render()}
 catch(e){if(gen===generation){loading=false;render();toast(message(e))}throw e}
}
async function write(table,record,{id,remove=false,upsert=false,upsertConflict='user_id,month_start'}={}){
 let q=client.from('saku_'+table)
 if(remove)q=q.delete().eq('id',id).eq('user_id',user.id)
 else if(id)q=q.update(record).eq('id',id).eq('user_id',user.id)
 else if(upsert)q=q.upsert({...record,user_id:user.id},{onConflict:upsertConflict})
 else q=q.insert(Array.isArray(record)?record.map(r=>({...r,user_id:user.id})):{...record,user_id:user.id})
 const {data:rows,error}=await q.select()
 if(error)throw error
 if(!rows?.length)throw Error('Data berubah di perangkat lain. Muat ulang lalu coba lagi.')
 return rows
}
async function mutation(form,fn){
 if(busy)return
 busy=true;const buttons=[...document.querySelectorAll('dialog button,form[data-form="drafts"] button')];buttons.forEach(b=>b.disabled=true)
 let committed=false
 try{await fn();committed=true;$('dialog').close();await sync();toast('Tersimpan di akunmu')}
 catch(e){if(committed){toast('Data tersimpan, tetapi tampilan belum tersinkron. Tekan sinkronkan.')}else if(form?.isConnected)setError(form,message(e));else toast(message(e))}
 finally{busy=false;buttons.forEach(b=>b.disabled=false)}
}
async function authSubmit(f){
 const submit=f.querySelector('button[type="submit"]');if(submit.disabled)return
 const controls=[...document.querySelectorAll('.auth [data-action="authmode"]')]
 submit.disabled=true;f.setAttribute('aria-busy','true');controls.forEach(b=>b.disabled=true)
 try{
  const email=f.elements.email?.value.trim(),password=f.elements.password?.value
  let r
  if(recovery){r=await client.auth.updateUser({password});if(r.error)throw r.error;recovery=false;await client.auth.signOut();user=null;history.replaceState(null,'',location.pathname);authMode='login';render();toast('Password diperbarui. Silakan masuk.');return}
  if(authMode==='signup')r=await client.auth.signUp({email,password,options:{emailRedirectTo:location.origin+'/',data:{full_name:f.elements.name.value.trim()}}})
  else if(authMode==='forgot')r=await client.auth.resetPasswordForEmail(email,{redirectTo:location.origin+'/?recovery=1'})
  else r=await client.auth.signInWithPassword({email,password})
  if(r.error)throw r.error
  if(authMode==='forgot'){setError(f,'Kalau email terdaftar, link pemulihan akan dikirim. Periksa inbox dan spam.');return}
  if(authMode==='signup'&&!r.data.session){authMode='login';authView();toast('Cek email untuk konfirmasi akun sebelum masuk.');return}
  user=r.data.user;render();await sync()
 }catch(e){setError(f,message(e))}finally{submit.disabled=false;f.removeAttribute('aria-busy');controls.forEach(b=>b.disabled=false)}
}
document.addEventListener('submit',async ev=>{
 const f=ev.target;if(!f.dataset.form)return;ev.preventDefault()
 if(f.dataset.form==='auth')return authSubmit(f)
 if(!user)return
 if(f.dataset.form==='chat')return ask(f.q.value)
 const v=Object.fromEntries(new FormData(f))
 if(f.dataset.form==='matchPreview'){
  const wallet=data.wallets.find(w=>w.id===f.dataset.id)
  if(!wallet)return setError(f,'Dompet tidak ditemukan.')
  const actual=parseRupiah(v.actual)
  if(actual===null)return setError(f,'Saldo aktual harus angka rupiah bulat.')
  const reason=v.reason.trim()
  if(!reason)return setError(f,'Alasan penyesuaian wajib diisi.')
  all('transactions',user.id).then(fresh=>{
   const current=balance(wallet,fresh),delta=actual-current
   if(delta===0){modal('Saldo sudah cocok','<div class="stack"><p>Saldo menurut catatan dan saldo aktual sama-sama '+rp(current)+'. Tidak ada penyesuaian yang perlu disimpan.</p>'+button('Tutup','close','btn soft')+'</div>');return}
   const token=crypto.randomUUID()
   modal('Konfirmasi penyesuaian','<form class="stack" data-form="matchBalance" data-id="'+wallet.id+'" data-token="'+token+'"><input type="hidden" name="actual" value="'+actual+'"><input type="hidden" name="reason" value="'+esc(reason)+'"><div class="math">'+'<div class="between"><span>Saldo menurut catatan</span><b>'+rp(current)+'</b></div>'+'<div class="between"><span>Saldo aktual</span><b>'+rp(actual)+'</b></div>'+'<div class="between"><span>Selisih</span><b>'+ (delta>0?'+':'')+rp(delta)+'</b></div>'+'<div class="between"><span>Saldo akhir</span><b>'+rp(actual)+'</b></div>'+'</div>'+errorBox()+'<button class="btn">Konfirmasi penyesuaian</button>'+button('Kembali','close','btn soft','type="button"')+'</form>')
  }).catch(e=>setError(f,message(e)))
  return
 }
 await mutation(f,async()=>{
  switch(f.dataset.form){
   case 'wallet': {if(!v.name.trim())throw Error('Isi nama dompet.');const opening=parseRupiah(v.opening_balance);if(opening===null)throw Error('Saldo awal harus berupa angka rupiah bulat.');await write('wallets',{name:v.name.trim(),kind:v.kind,opening_balance:opening});break}
   case 'budget':{const amount=parseRupiah(v.amount);if(amount===null||amount<1)throw Error('Anggaran bulanan harus lebih dari nol.');await write('budgets',{month_start:month,amount},{upsert:true});break}
   case 'categoryBudget':{const category=v.category,amount=parseRupiah(v.amount);if(!category||amount===null)throw Error('Pilih kategori dan isi batas budget yang valid.');await write('category_budgets',{month_start:month,category,amount},{upsert:true,upsertConflict:'user_id,month_start,category'});break}
   case 'bill':{const billAmount=parseRupiah(v.amount);if(billAmount===null||billAmount<1)throw Error('Nominal tagihan harus lebih dari nol.');await write('bills',{name:v.name.trim(),amount:billAmount,due_day:Number(v.due_day)});break}
   case 'payment':{const b=data.bills.find(b=>b.id===f.dataset.id);await write('transactions',{wallet_id:v.wallet_id,kind:'expense',amount:b.amount,category:'Tagihan',note:b.name,occurred_on:localDate(),bill_id:b.id,bill_month:monthStart()});break}
   case 'goal':{const target=parseRupiah(v.target),saved=parseRupiah(v.saved);if(target===null||target<1||saved===null)throw Error('Nominal target dan tabungan harus angka rupiah bulat.');const others=sum(data.goals.filter(g=>g.id!==f.dataset.id),'saved');if(saved>target||saved>Math.max(0,stat().total-others))throw Error('Alokasi tabungan melebihi target atau saldo tersedia.');await write('goals',{name:v.name.trim(),target,saved},{id:f.dataset.id||undefined});break}
   case 'tx':{
    const kind=editing.kind,destination_id=kind==='transfer'?v.destination_id:null
    if(destination_id===v.wallet_id)throw Error('Pilih dompet tujuan yang berbeda.')
    if(v.occurred_on>localDate())throw Error('Tanggal transaksi belum terjadi.')
    const parsedAmount=parseRupiah(v.amount),parsedFee=parseRupiah(v.fee||'0')
    if(parsedAmount===null||parsedAmount<1||(kind==='transfer'&&parsedFee===null))throw Error('Nominal harus angka rupiah bulat dan lebih dari nol.')
    const r={wallet_id:v.wallet_id,destination_id,kind,amount:parsedAmount,fee:kind==='transfer'?parsedFee:0,category:kind==='expense'?v.category:kind==='income'?'Pemasukan':'Transfer',note:v.note.trim(),occurred_on:v.occurred_on}
    if(editing.bill_id&&kind==='expense'){r.bill_id=editing.bill_id;r.bill_month=editing.bill_month}else{r.bill_id=null;r.bill_month=null}
    await write('transactions',r,{id:editing.id});editing=null;break}
   case 'drafts':{const m=chats[+f.dataset.index];if(!m?.drafts)throw Error('Pratinjau sudah diproses.');const rows=m.drafts.map((d,k)=>{const amount=parseRupiah(v['amount'+k]);if(amount===null)throw Error('Nominal pratinjau harus angka rupiah bulat.');const occurred=v['date'+k];if(occurred>localDate())throw Error('Tanggal transaksi belum terjadi.');return {wallet_id:v['wallet'+k],amount,kind:v['kind'+k],category:v['category'+k],note:v['note'+k].trim(),occurred_on:occurred}});if(rows.some(d=>!validAmount(d.amount)||!data.wallets.some(w=>w.id===d.wallet_id)))throw Error('Periksa nominal dan dompet.');await write('transactions',rows);m.drafts=null;m.text='Transaksi tersimpan di akunmu.';break}
   case 'matchPreview':{const wallet=data.wallets.find(w=>w.id===f.dataset.id);if(!wallet)throw Error('Dompet tidak ditemukan.');const actual=parseRupiah(v.actual);if(actual===null)throw Error('Saldo aktual harus angka rupiah bulat.');const reason=v.reason.trim();if(!reason)throw Error('Alasan penyesuaian wajib diisi.');const fresh=await all('transactions',user.id),current=balance(wallet,fresh),delta=actual-current;if(delta===0){modal('Saldo sudah cocok','<div class="stack"><p>Saldo menurut catatan dan saldo aktual sama-sama '+rp(current)+'. Tidak ada penyesuaian yang perlu disimpan.</p>'+button('Tutup','close','btn soft')+'</div>');return}const token=crypto.randomUUID();modal('Konfirmasi penyesuaian','<form class="stack" data-form="matchBalance" data-id="'+wallet.id+'" data-token="'+token+'"><input type="hidden" name="actual" value="'+actual+'"><input type="hidden" name="reason" value="'+esc(reason)+'"><div class="math">'+'<div class="between"><span>Saldo menurut catatan</span><b>'+rp(current)+'</b></div>'+'<div class="between"><span>Saldo aktual</span><b>'+rp(actual)+'</b></div>'+'<div class="between"><span>Selisih</span><b>'+ (delta>0?'+':'')+rp(delta)+'</b></div>'+'<div class="between"><span>Saldo akhir</span><b>'+rp(actual)+'</b></div>'+'</div>'+errorBox()+'<button class="btn">Konfirmasi penyesuaian</button>'+button('Kembali','close','btn soft','type="button"')+'</form>');return}
   case 'matchBalance':{const wallet=data.wallets.find(w=>w.id===f.dataset.id);if(!wallet)throw Error('Dompet tidak ditemukan.');const actual=parseRupiah(v.actual);if(actual===null)throw Error('Saldo aktual harus angka rupiah bulat.');const reason=v.reason.trim();if(!reason)throw Error('Alasan penyesuaian wajib diisi.');const fresh=await all('transactions',user.id),current=balance(wallet,fresh),delta=actual-current;if(delta===0)throw Error('Saldo sudah cocok. Tidak ada penyesuaian yang perlu disimpan.');const key='adjust:'+wallet.id+':'+f.dataset.token;if(fresh.some(t=>t.deduction_key===key))throw Error('Penyesuaian ini sudah pernah disimpan.');await write('transactions',{wallet_id:wallet.id,kind:'adjustment',amount:Math.abs(delta),fee:0,category:'Penyesuaian',note:reason,occurred_on:localDate(),adjustment_delta:delta,deduction_key:key});break}
   case 'password':{const r=await client.auth.signInWithPassword({email:user.email,password:v.current});if(r.error)throw r.error;const updated=await client.auth.updateUser({password:v.password,current_password:v.current});if(updated.error)throw updated.error;break}
   case 'delete':await write(v.table,null,{id:v.id,remove:true});break
   case 'archiveBill':await write('bills',{active:false},{id:v.id});break
  }
 })
})
function exportCSV(all=false){const list=all?data.transactions:stat().selected;const cell=s=>'"'+String(s??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';const rows=[['Tanggal','Jenis','Dompet','Tujuan','Kategori','Catatan','Nominal','Biaya'],...list.map(t=>[t.occurred_on,t.kind,walletName(t.wallet_id),t.destination_id?walletName(t.destination_id):'',t.category,t.note,t.amount,t.fee])];const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='saku-'+(all?'semua':month.slice(0,7))+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),500)}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-action]');if(!b||b.disabled)return
 const a=b.dataset.action,id=b.dataset.id
 if(busy&&a!=='hide')return
 switch(a){
 case 'close':close();break
 case 'authmode':authMode=b.dataset.mode;authView();break
 case 'toggle-password':{const input=document.getElementById(b.getAttribute('aria-controls')),visible=input.type==='password';input.type=visible?'text':'password';b.setAttribute('aria-label',visible?'Sembunyikan password':'Tampilkan password');b.setAttribute('aria-pressed',String(visible));b.innerHTML=i(visible?'eye-off':'eye');break}
 case 'nav':if(!user)return;page=b.dataset.page;render();scrollTo(0,0);break
 case 'refresh':await sync().catch(()=>{});break
 case 'hide':hidden=!hidden;render();break
 case 'profile':profile();break
 case 'wallet':walletPicker();break
 case 'walletForm':walletForm(b.dataset.provider);break
 case 'walletDetail':walletDetail(id);break
 case 'matchBalance':matchBalanceForm(id||b.closest('[data-id]')?.dataset.id);break
 case 'walletHistory':filterW=id;page='history';render();break
 case 'tx':editing=null;txForm(id);break
 case 'transfer':editing=null;txForm(null,'transfer');break
 case 'txKind':editing={...editing,...Object.fromEntries(new FormData(b.closest('form')))};txForm(null,b.dataset.kind);break
 case 'budget':budgetForm();break
 case 'currentBudget':month=monthStart();budgetForm();break
 case 'categoryBudget':categoryBudgetForm(b.dataset.category||'');break
 case 'deleteCategoryBudget':modal('Hapus budget kategori?','<form class="stack" data-form="delete"><input type="hidden" name="table" value="category_budgets"><input type="hidden" name="id" value="'+id+'"><p>Budget kategori ini akan dihapus. Budget total bulanan tidak berubah.</p>'+errorBox()+'<button class="btn">Ya, hapus</button></form>');break
 case 'bill':billForm();break
 case 'billDetail':billDetail(id);break
 case 'billTx':editing=null;txForm(id);break
 case 'goal':goalForm(id);break
 case 'password':passwordForm();break
 case 'delete':case 'archiveBill':modal(a==='delete'?'Hapus data ini?':'Nonaktifkan jadwal?','<form class="stack" data-form="'+a+'"><input type="hidden" name="table" value="'+esc(b.dataset.table)+'"><input type="hidden" name="id" value="'+id+'"><p>'+ (a==='archiveBill'?'Riwayat pembayaran tetap tersimpan.':'Tindakan ini akan memperbarui perhitungan terkait.')+'</p>'+errorBox()+'<button class="btn">Ya, lanjutkan</button></form>');break
 case 'day':modal(dateLabel(b.dataset.date),txRows(data.transactions.filter(t=>t.occurred_on===b.dataset.date)));break
 case 'export':exportCSV();break
 case 'exportAll':exportCSV(true);break
 case 'example':ask(['pemasukan 100k cash','nongkrong 50k cash','beli bensin 50.000 bca'][+b.dataset.example]);break
 case 'quickWallet':{const m=chats[+b.dataset.index];if(!m?.query)break;const parsed=parseQuickCapture(m.query,data.wallets,localDate());const draft={...parsed,wallet_id:b.dataset.wallet};m.choices=null;m.query=null;m.drafts=[draft];m.text='Pratinjau siap diperiksa.';render();break}
 case 'cancelDraft':chats[+b.dataset.index]={text:'Pencatatan dibatalkan.'};render();break
 case 'logout':{const {error}=await client.auth.signOut();if(error)return toast(message(error));user=null;generation++;data={wallets:[],transactions:[],budgets:[],goals:[],bills:[],category_budgets:[]};chats=[];recovery=false;history.replaceState(null,'',location.pathname);close();authMode='login';render();break}
 }
})
document.addEventListener('change',ev=>{const e=ev.target;if(e.dataset.change==='month'&&e.value)month=e.value+'-01';else if(e.dataset.change==='wallet')filterW=e.value;else if(e.dataset.change==='category')filterC=e.value;else return;render()})
document.addEventListener('input',ev=>{
 if(ev.target.dataset.money){
  const input=ev.target,before=input.selectionStart??input.value.length
  const digitsBefore=(input.value.slice(0,before).match(/\d/g)||[]).length
  const raw=input.value.replace(/[^\d]/g,'')
  if(!raw){input.value='';return}
  const parsed=Number(raw)
  if(!Number.isSafeInteger(parsed)||parsed>999999999999){input.value=formatRupiah(input.value);return}
  input.value=formatRupiah(raw)
  let seen=0,position=0
  for(;position<input.value.length&&seen<digitsBefore;position++)if(/\d/.test(input.value[position]))seen++
  input.setSelectionRange(position,position)
 }
 if(ev.target.dataset.input==='search'){search=ev.target.value;$('#historyRows').innerHTML=txRows(filtered())}
})
document.addEventListener('beforeinput',ev=>{
 if(!ev.target.dataset?.money)return
 if(ev.inputType==='insertText'&&!/^\d+$/.test(ev.data||'')){ev.preventDefault();toast('Nominal hanya boleh berupa angka bulat tanpa koma atau tanda negatif.')}
})
document.addEventListener('paste',ev=>{
 if(!ev.target.dataset?.money)return
 ev.preventDefault()
 const text=(ev.clipboardData||window.clipboardData)?.getData('text')||''
 const parsed=parseRupiah(text)
 if(parsed===null){toast('Nominal yang ditempel tidak valid.');return}
 ev.target.value=formatRupiah(parsed)
 ev.target.dispatchEvent(new Event('input',{bubbles:true}))
})
$('dialog').addEventListener('cancel',ev=>{if(busy)ev.preventDefault()})
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&user&&!busy&&!recovery)sync({quiet:true}).catch(()=>{})})
async function start(){
 if(!client){$('#app').innerHTML='<main><h1>Konfigurasi Supabase belum lengkap</h1><p>Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY lalu build ulang.</p></main>';return}
 client.auth.onAuthStateChange((event,session)=>{
  if(event==='PASSWORD_RECOVERY'){recovery=true;user=session?.user;render()}
  if(event==='SIGNED_OUT'){$('.toast').hidden=true;clearTimeout(timer);user=null;generation++;chats=[];data={wallets:[],transactions:[],budgets:[],goals:[],bills:[],category_budgets:[]};$('dialog').close();render()}
  if(event==='TOKEN_REFRESHED')user=session?.user||null
 })
 const {data:s,error}=await client.auth.getSession()
 if(error)toast(message(error))
 user=s.session?.user||null
 if(new URLSearchParams(location.search).get('recovery')==='1'&&user)recovery=true
 render()
 const linkError=new URLSearchParams(location.hash.slice(1)).get('error_description');if(linkError){toast(linkError);history.replaceState(null,'',location.pathname)}
 if(user&&!recovery)await sync().catch(()=>{})
}
start()
