import './style.css'
import {icons} from './icons'
import {star,waves} from './visuals'
import {client,load,message} from './db'
import {categories,colors,localDate,monthStart,monthEnd,sum,balance,summary,forecast,validAmount} from './core'
const $=s=>document.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const i=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.wallet)+'</svg>'
const rp=n=>'Rp'+Number(n||0).toLocaleString('id-ID')
const dateLabel=d=>new Date(d+'T12:00:00').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric'})
const monthLabel=m=>new Date(m+'T12:00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})
const tag=(n,c='#008766')=>'<span class="icon" style="background:'+c+'18;color:'+c+'">'+i(n)+'</span>'
const logo='<button class="logo row" data-action="nav" data-page="home"><img src="/icon.svg" width="35" height="35" alt="">Saku</button>'
const sym=['utensils','car-front','shopping-bag','receipt','gamepad-2','shapes','arrow-down-left','arrow-left-right']
let user=null,data={wallets:[],transactions:[],budgets:[],goals:[],bills:[]},page='home',month=monthStart(),hidden=false,busy=false,loading=false,authMode='login',recovery=location.hash.includes('type=recovery'),chats=[],chatBusy=false,filterW='',filterC='',search='',generation=0
const names={home:'Beranda',wallets:'Dompet',history:'Riwayat',reports:'Laporan',ai:'Asisten AI',plans:'Rencana'},navIcons={home:'house',wallets:'wallet',history:'history',reports:'chart-no-axes-column',ai:'sparkles',plans:'calendar-days'}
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
function amount(value=0,name='amount',zero=false){return '<input name="'+name+'" type="number" step="1" min="'+(zero?0:1)+'" max="999999999999" inputmode="numeric" required value="'+value+'">'}
function field(label,input){return '<label>'+label+input+'</label>'}
function modal(title,body){$('dialog').innerHTML='<div class="between"><h2>'+esc(title)+'</h2>'+button(i('x'),'close','icon','aria-label="Tutup"')+'</div>'+body;if(!$('dialog').open)$('dialog').showModal()}
function close(){if(!busy)$('dialog').close()}
function errorBox(){return '<p class="form-error" role="alert" hidden></p>'}
function setError(f,s){const e=f.querySelector('.form-error');if(e){e.hidden=false;e.textContent=s}else toast(s)}
function authView(){
 const reset=authMode==='forgot',signup=authMode==='signup',change=recovery
 $('#app').innerHTML='<main class="auth">'+logo+'<section class="box"><div class="authmark">'+i('wallet')+'</div><h1>'+(change?'Buat password baru':reset?'Lupa password?':signup?'Mulai atur uangmu':'Selamat datang kembali')+'</h1><p class="subtitle">'+(change?'Simpan password baru untuk akun Saku.':reset?'Kami kirim link pemulihan ke emailmu.':signup?'Satu akun untuk catatan di HP dan laptop.':'Masuk untuk melihat dompet dan catatanmu.')+'</p><form class="stack" data-form="auth">'+(!reset&&!change&&signup?field('Nama', '<input name="name" required maxlength="60" autocomplete="name">'):'')+(!change?field('Email','<input type="email" name="email" required autocomplete="email">'):'')+(!reset?field('Password','<input type="password" name="password" minlength="8" maxlength="128" required autocomplete="'+(signup||change?'new-password':'current-password')+'">'):'')+errorBox()+'<button class="btn">'+(change?'Simpan password':reset?'Kirim link pemulihan':signup?'Buat akun':'Masuk')+'</button></form><div class="authlinks">'+(!change?button(reset?'Kembali masuk':signup?'Sudah punya akun? Masuk':'Belum punya akun? Daftar','authmode','link','data-mode="'+(reset||signup?'login':'signup')+'"')+(!signup&&!reset?button('Lupa password?','authmode','link','data-mode="forgot"'):''):button('Kembali ke masuk','logout','link'))+'</div></section><p class="muted">Catatan keuangan pribadi, tersimpan di akunmu.</p></main>'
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
function home(){const f=plan();return '<div class="between periodrow"><span class="muted">Ringkasan bulanan</span>'+monthPicker()+'</div><div class="grid">'+hero()+'<section class="box assist">'+star+'<h2>Asisten AI</h2><p>Catat pengeluaran dan pahami kebiasaan belanjamu.</p>'+aiPrompt()+'</section><button class="box between planlink" data-action="nav" data-page="plans"><span class="row">'+tag('calendar-days')+'<span>Rencana bulan ini<small>'+f.pending.length+' tagihan tersisa</small></span></span><span class="right">'+money(f.daily)+'<small>per hari '+i('chevron-right')+'</small></span></button>'+graph()+categoryBox()+recent()+walletBox()+'</div>'}
function graph(){const s=stat(),n=Number(monthEnd(month).slice(-2)),values=Array.from({length:n},(_,j)=>sum(s.selected.filter(t=>t.occurred_on.slice(-2)===String(j+1).padStart(2,'0')&&t.kind==='expense'))+sum(s.selected.filter(t=>t.occurred_on.slice(-2)===String(j+1).padStart(2,'0')),'fee')),max=Math.max(1,...values)
 return '<section class="box"><div class="between"><h2>Pengeluaran harian</h2><small>'+monthLabel(month)+'</small></div><div class="chartTop">'+money(s.expense)+'</div><div class="bars">'+values.map((v,k)=>'<button data-action="day" data-date="'+month.slice(0,7)+'-'+String(k+1).padStart(2,'0')+'" aria-label="'+(k+1)+' '+monthLabel(month)+', '+money(v)+'" title="'+(k+1)+': '+money(v)+'"><span style="height:'+Math.max(2,120*v/max)+'px"></span></button>').join('')+'</div><div class="between muted"><span>1</span><span>'+monthLabel(month)+'</span><span>'+n+'</span></div><small>Ketuk batang untuk melihat transaksi.</small></section>'}
function categoryBox(){const s=stat(),values=categories.slice(0,6).map((n,k)=>({n,k,a:sum(s.selected.filter(t=>t.kind==='expense'&&t.category===n))}));const other=sum(s.selected.filter(t=>t.kind==='expense'&&!categories.includes(t.category)))+sum(s.selected,'fee');values[5].a+=other;const v=values.filter(x=>x.a).sort((a,b)=>b.a-a.a);let start=0;const gradient=v.map(x=>{let end=start+x.a*100/s.expense,r=colors[x.k]+' '+start+'% '+end+'%';start=end;return r}).join(',')
 return '<section class="box catbox"><h2>Per kategori</h2>'+(v.length?'<div class="donutblock"><div class="donut" style="background:conic-gradient('+gradient+')"><div class="hole"><small>Transaksi</small>'+s.selected.filter(t=>t.kind==='expense').length+'</div></div><div class="legend">'+v.map(x=>'<div class="between"><span class="row"><span class="spot" style="background:'+colors[x.k]+'"></span>'+x.n.split(' &')[0]+'</span><b>'+Math.round(x.a*100/s.expense)+'%</b></div>').join('')+'</div></div>':'<p class="empty">Belum ada pengeluaran bulan ini.</p>')+budgetBox()+'</section>'}
function budgetBox(){const b=budgetAt(month),s=stat(),pct=b?Math.round(s.expense*100/b):0;return '<button class="compact full" data-action="budget"><div class="between"><span>Anggaran bulanan</span><span class="link">'+(b?pct+'%':'Atur budget')+i('chevron-right')+'</span></div>'+(b?'<div class="budgetLine"><div style="width:'+Math.min(100,pct)+'%"></div></div><div class="between muted"><span>'+money(s.expense)+'</span><span>dari '+money(b)+'</span></div>':'')+'</button>'}
function txRows(list){return [...list].sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)||b.created_at.localeCompare(a.created_at)).map(t=>{let k=t.kind==='transfer'?7:t.kind==='income'?6:Math.max(0,categories.indexOf(t.category));return '<button class="item between" data-action="tx" data-id="'+t.id+'"><span class="row">'+tag(sym[k],colors[k])+'<span>'+esc(note(t))+'<small>'+esc(walletName(t.wallet_id))+(t.destination_id?' → '+esc(walletName(t.destination_id)):'')+' · '+dateLabel(t.occurred_on)+'</small></span></span><span class="right '+(t.kind==='income'?'positive':'')+'">'+(hidden?'':t.kind==='income'?'+':t.kind==='expense'?'−':'')+money(t.amount)+(Number(t.fee)?'<small>Biaya '+money(t.fee)+'</small>':'')+'</span></button>'}).join('')||'<p class="empty">Belum ada transaksi.</p>'}
function recent(){return '<section class="box recent"><div class="between"><h2>Transaksi terbaru</h2>'+button('Lihat semua '+i('chevron-right'),'nav','link','data-page="history"')+'</div>'+txRows([...data.transactions].sort((a,b)=>b.occurred_on.localeCompare(a.occurred_on)||b.created_at.localeCompare(a.created_at)).slice(0,4))+'</section>'}
function walletBox(){return '<section class="box walletbox"><div class="between"><h2>Dompet saya</h2>'+button(i('plus')+'Tambah','wallet','link')+'</div>'+data.wallets.filter(w=>!w.archived).map(w=>'<button class="item between" data-action="walletHistory" data-id="'+w.id+'"><span class="row">'+tag(w.kind==='Bank'?'landmark':w.kind==='Tunai'?'banknote':'wallet',w.kind==='Bank'?'#326bd5':w.kind==='Tunai'?'#069768':'#159dc3')+'<span>'+esc(w.name)+'<small>'+w.kind+'</small></span></span>'+money(balance(w,data.transactions))+'</button>').join('')+(!data.wallets.length?'<p class="empty">Mulai dengan menambahkan dompet pertama.</p>':'')+'</section>'}
function walletsPage(){return '<div class="grid"><div class="stack">'+hero()+button(i('arrow-left-right')+'Transfer antardompet','transfer','btn')+'</div>'+walletBox()+'</div>'}
function filtered(){return stat().selected.filter(t=>(!filterW||t.wallet_id===filterW||t.destination_id===filterW)&&(!filterC||t.category===filterC)&&note(t).toLowerCase().includes(search.toLowerCase()))}
function historyPage(){return '<section class="box"><div class="filters">'+monthPicker()+'<input aria-label="Cari transaksi" placeholder="Cari transaksi…" value="'+esc(search)+'" data-input="search"><select aria-label="Dompet" data-change="wallet"><option value="">Semua dompet</option>'+walletsOpts(filterW)+'</select><select aria-label="Kategori" data-change="category"><option value="">Semua kategori</option>'+opts(categories.map(c=>[c,c]),filterC)+'</select></div><div id="historyRows">'+txRows(filtered())+'</div></section>'}
function reports(){return '<div class="between periodrow">'+monthPicker()+button(i('download')+'Export CSV','export','pill')+'</div><div class="grid">'+graph()+categoryBox()+recent()+'</div>'}
function plans(){const f=plan(),m=monthStart(),budget=budgetAt(m),line=(n,v)=>'<div class="between"><span>'+n+'</span><b>'+rp(v)+'</b></div>';return '<div class="grid planning"><section class="box stack daily"><h2>Jatah belanja harian</h2><div class="money">'+rp(f.daily)+'</div><small>'+f.days+' hari tersisa termasuk hari ini</small><div class="math">'+line('Saldo di luar tabungan',stat().total-f.reserved)+(budget!=null?line('Sisa anggaran',budget-summary(data.wallets,data.transactions,m).expense):'<span>Anggaran belum diatur.</span>')+line('Tagihan tersisa',f.due)+line(f.left>=0?'Bisa dibelanjakan':'Kekurangan dana',Math.abs(f.left))+'</div><p class="muted">Sisa anggaran dan saldo di luar tabungan dibandingkan, lalu nilai terkecil dikurangi tagihan dan dibagi sisa hari bulan ini.</p>'+button('Atur anggaran bulan ini','currentBudget','btn soft')+'</section><div class="stack"><section class="box"><div class="between"><h2>Tagihan bulanan</h2>'+button(i('plus')+'Tambah','bill','link')+'</div>'+data.bills.filter(b=>b.active).map(b=>{let paid=data.transactions.some(t=>t.bill_id===b.id&&t.bill_month===m);return '<button class="item between" data-action="billDetail" data-id="'+b.id+'"><span>'+esc(b.name)+'<small>'+(paid?'Lunas bulan ini':'Jatuh tempo '+Math.min(b.due_day,Number(monthEnd(m).slice(-2)))+' '+monthLabel(m))+'</small></span><span>'+rp(b.amount)+'<small>'+(paid?'Lihat pembayaran':'Catat bayar')+'</small></span></button>'}).join('')+(!data.bills.some(b=>b.active)?'<p class="empty">Belum ada tagihan.</p>':'')+'</section><section class="box"><div class="between"><h2>Target tabungan</h2>'+button(i('plus')+'Tambah','goal','link')+'</div>'+data.goals.map(g=>'<button class="goal full" data-action="goal" data-id="'+g.id+'"><div class="between"><b>'+esc(g.name)+'</b><span>'+Math.floor(g.saved*100/g.target)+'%</span></div><div class="budgetLine"><div style="width:'+g.saved*100/g.target+'%"></div></div><div class="between muted"><span>'+rp(g.saved)+'</span><span>dari '+rp(g.target)+'</span></div></button>').join('')+'<p class="muted compact">Dana yang disisihkan tetap ada di dompet.</p></section></div></div>'}
const providers=[['ShopeePay','E-wallet'],['DANA','E-wallet'],['OVO','E-wallet'],['GoPay','E-wallet'],['LinkAja','E-wallet'],['i.saku','E-wallet'],['BCA','Bank'],['Mandiri','Bank'],['BRI','Bank'],['BNI','Bank'],['Jenius','Bank'],['SeaBank','Bank']]
function walletPicker(){modal('Tambah dompet','<div class="picker"><div class="providers">'+providers.map(([n,k],j)=>button(tag(k==='Bank'?'landmark':'wallet')+n,'walletForm','','data-provider="'+j+'" '+(data.wallets.some(w=>w.name.toLowerCase()===n.toLowerCase()&&!w.archived)?'disabled':''))).join('')+'</div>'+button(i('plus')+'Dompet lain atau tunai','walletForm','btn soft full')+'</div>')}
function walletForm(j){const p=providers[j];modal('Tambah dompet','<form class="stack" data-form="wallet">'+field('Nama dompet','<input name="name" required maxlength="60" value="'+esc(p?.[0]||'')+'">')+field('Jenis','<select name="kind">'+opts(['Bank','E-wallet','Tunai'].map(x=>[x,x]),p?.[1]||'E-wallet')+'</select>')+field('Saldo awal (Rp)',amount(0,'opening_balance',true))+'<small>Isi saldo saat mulai mencatat. Saldo awal tidak dihitung sebagai pemasukan.</small>'+errorBox()+'<button class="btn">Tambah dompet</button></form>')}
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
function billForm(){modal('Tagihan bulanan','<form class="stack" data-form="bill">'+field('Nama tagihan','<input name="name" maxlength="80" required>')+field('Nominal (Rp)',amount(''))+field('Tanggal jatuh tempo','<input name="due_day" type="number" min="1" max="31" required inputmode="numeric">')+'<small>Bulan pendek memakai tanggal terakhir. Pengingat muncul di Saku, belum berupa notifikasi HP.</small>'+errorBox()+'<button class="btn">Simpan tagihan</button></form>')}
function billDetail(id){const b=data.bills.find(b=>b.id===id),paid=data.transactions.find(t=>t.bill_id===id&&t.bill_month===monthStart());modal(b.name,'<div class="stack"><h2>'+rp(b.amount)+'</h2>'+(paid?'<p>Dibayar '+dateLabel(paid.occurred_on)+' dari '+esc(walletName(paid.wallet_id))+'.</p>'+button('Lihat transaksi','billTx','btn soft','data-id="'+paid.id+'"'):!data.wallets.length?'<p>Tambahkan dompet sebelum mencatat pembayaran.</p>':'<form class="stack" data-form="payment" data-id="'+id+'">'+field('Dompet','<select name="wallet_id">'+walletsOpts()+'</select>')+'<small>Ini mencatat pembayaran yang sudah lo lakukan. Saku tidak mengirim uang ke penyedia layanan.</small>'+errorBox()+'<button class="btn">Catat sudah dibayar</button></form>')+button('Nonaktifkan jadwal','archiveBill','danger','data-id="'+id+'"')+'</div>')}
function goalForm(id){const g=data.goals.find(g=>g.id===id);modal(g?'Atur target':'Target tabungan','<form class="stack" data-form="goal" data-id="'+(id||'')+'">'+field('Nama target','<input name="name" maxlength="80" required value="'+esc(g?.name)+'">')+field('Target (Rp)',amount(g?.target||'','target'))+field('Total yang disisihkan (Rp)',amount(g?.saved||0,'saved',true))+'<small>Alokasi tabungan tetap berada di saldo dompet.</small>'+errorBox()+'<button class="btn">Simpan target</button>'+(id?button('Hapus target','delete','danger','type="button" data-table="goals" data-id="'+id+'"'):'')+'</form>')}
function profile(){modal('Akun Saku','<div class="stack"><p>'+esc(user.email)+'</p><p class="muted">Data tersimpan di Supabase. Sinkronisasi juga berjalan saat kembali ke halaman ini.</p>'+button('Ganti password','password','btn soft')+button(i('download')+'Export semua transaksi','exportAll','btn soft')+button(i('log-out')+'Keluar','logout','btn')+'</div>')}
function passwordForm(){modal('Ganti password','<form class="stack" data-form="password">'+field('Password saat ini','<input type="password" name="current" required autocomplete="current-password">')+field('Password baru','<input type="password" name="password" required minlength="8" maxlength="128" autocomplete="new-password">')+errorBox()+'<button class="btn">Simpan password</button></form>')}
function aiPage(){return '<div class="chat"><div class="thread"><div class="chatbrand">'+tag('sparkles')+'<h2>Asisten keuanganmu</h2><p class="muted">Tanya catatanmu atau tulis transaksi. Pratinjau transaksi selalu diperiksa sebelum disimpan.</p></div><div class="examples">'+['Pengeluaran bulan ini berapa?','Tagihan apa yang belum dibayar?','Makan 30 ribu pakai GoPay'].map((x,j)=>button(x,'example','pill','data-example="'+j+'"')).join('')+chats.map((m,j)=>'<div class="bubble '+(m.mine?'mine':'')+'">'+esc(m.text)+(m.drafts?'<form class="draft stack" data-form="drafts" data-index="'+j+'">'+m.drafts.map((d,k)=>'<div><b>'+esc(d.note||d.category)+'</b><small>'+esc(d.kind==='income'?'Pemasukan':'Pengeluaran')+' · '+dateLabel(d.occurred_on)+'</small>'+field('Nominal',amount(d.amount,'amount'+k))+field('Dompet','<select name="wallet'+k+'" required><option value="">Pilih dompet</option>'+walletsOpts(d.wallet_id)+'</select>')+'</div>').join('')+errorBox()+'<button class="btn">Simpan '+m.drafts.length+' transaksi</button>'+button('Batal','cancelDraft','link','type="button" data-index="'+j+'"')+'</form>':'')+'</div>').join('')+(chatBusy?'<div class="bubble" role="status">Sedang membaca catatanmu…</div>':'')+'</div>'+aiPrompt()+'</div>'}
async function ask(q){
 if(chatBusy||!q.trim())return
 const owner=user.id;page='ai';chats.push({mine:true,text:q});chatBusy=true;render()
 try{
  const {data:s,error}=await client.auth.getSession();if(error)throw error
  const r=await fetch('/api/assistant',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+s.session.access_token},body:JSON.stringify({message:q,today:localDate()})})
  const out=await r.json().catch(()=>({error:'Asisten belum tersedia di server ini.'}))
  if(!r.ok)throw Error(out.error||'Asisten belum bisa menjawab.')
  if(user?.id!==owner)return;chats.push({text:out.text,drafts:out.drafts?.length?out.drafts:null})
 }catch(e){if(user?.id===owner)chats.push({text:e.message})}finally{chatBusy=false;if(user?.id===owner)render()}
}
async function sync({quiet=false}={}){
 if(!user)return
 const gen=++generation,id=user.id
 if(!quiet){loading=true;render()}
 try{const fresh=await load(id);if(gen!==generation||user?.id!==id)return;data=fresh;loading=false;render()}
 catch(e){if(gen===generation){loading=false;render();toast(message(e))}throw e}
}
async function write(table,record,{id,remove=false,upsert=false}={}){
 let q=client.from('saku_'+table)
 if(remove)q=q.delete().eq('id',id).eq('user_id',user.id)
 else if(id)q=q.update(record).eq('id',id).eq('user_id',user.id)
 else if(upsert)q=q.upsert({...record,user_id:user.id},{onConflict:'user_id,month_start'})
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
 const submit=f.querySelector('button');submit.disabled=true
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
 }catch(e){setError(f,message(e))}finally{submit.disabled=false}
}
document.addEventListener('submit',async ev=>{
 const f=ev.target;if(!f.dataset.form)return;ev.preventDefault()
 if(f.dataset.form==='auth')return authSubmit(f)
 if(!user)return
 if(f.dataset.form==='chat')return ask(f.q.value)
 const v=Object.fromEntries(new FormData(f))
 await mutation(f,async()=>{
  switch(f.dataset.form){
   case 'wallet': if(!v.name.trim())throw Error('Isi nama dompet.');await write('wallets',{name:v.name.trim(),kind:v.kind,opening_balance:Number(v.opening_balance)});break
   case 'budget':await write('budgets',{month_start:month,amount:Number(v.amount)},{upsert:true});break
   case 'bill':await write('bills',{name:v.name.trim(),amount:Number(v.amount),due_day:Number(v.due_day)});break
   case 'payment':{const b=data.bills.find(b=>b.id===f.dataset.id);await write('transactions',{wallet_id:v.wallet_id,kind:'expense',amount:b.amount,category:'Tagihan',note:b.name,occurred_on:localDate(),bill_id:b.id,bill_month:monthStart()});break}
   case 'goal':{const others=sum(data.goals.filter(g=>g.id!==f.dataset.id),'saved');if(Number(v.saved)>Number(v.target)||Number(v.saved)>Math.max(0,stat().total-others))throw Error('Alokasi tabungan melebihi target atau saldo tersedia.');await write('goals',{name:v.name.trim(),target:Number(v.target),saved:Number(v.saved)},{id:f.dataset.id||undefined});break}
   case 'tx':{
    const kind=editing.kind,destination_id=kind==='transfer'?v.destination_id:null
    if(destination_id===v.wallet_id)throw Error('Pilih dompet tujuan yang berbeda.')
    if(v.occurred_on>localDate())throw Error('Tanggal transaksi belum terjadi.')
    const r={wallet_id:v.wallet_id,destination_id,kind,amount:Number(v.amount),fee:kind==='transfer'?Number(v.fee):0,category:kind==='expense'?v.category:kind==='income'?'Pemasukan':'Transfer',note:v.note.trim(),occurred_on:v.occurred_on}
    if(editing.bill_id&&kind==='expense'){r.bill_id=editing.bill_id;r.bill_month=editing.bill_month}else{r.bill_id=null;r.bill_month=null}
    await write('transactions',r,{id:editing.id});editing=null;break}
   case 'drafts':{const m=chats[+f.dataset.index];if(!m?.drafts)throw Error('Pratinjau sudah diproses.');const rows=m.drafts.map((d,k)=>({wallet_id:v['wallet'+k],amount:Number(v['amount'+k]),kind:d.kind,category:d.category,note:d.note,occurred_on:d.occurred_on}));if(rows.some(d=>!validAmount(d.amount)||!data.wallets.some(w=>w.id===d.wallet_id)))throw Error('Periksa nominal dan dompet.');await write('transactions',rows);m.drafts=null;m.text='Transaksi tersimpan di akunmu.';break}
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
 case 'nav':if(!user)return;page=b.dataset.page;render();scrollTo(0,0);break
 case 'refresh':await sync().catch(()=>{});break
 case 'hide':hidden=!hidden;render();break
 case 'profile':profile();break
 case 'wallet':walletPicker();break
 case 'walletForm':walletForm(b.dataset.provider);break
 case 'walletHistory':filterW=id;page='history';render();break
 case 'tx':editing=null;txForm(id);break
 case 'transfer':editing=null;txForm(null,'transfer');break
 case 'txKind':editing={...editing,...Object.fromEntries(new FormData(b.closest('form')))};txForm(null,b.dataset.kind);break
 case 'budget':budgetForm();break
 case 'currentBudget':month=monthStart();budgetForm();break
 case 'bill':billForm();break
 case 'billDetail':billDetail(id);break
 case 'billTx':editing=null;txForm(id);break
 case 'goal':goalForm(id);break
 case 'password':passwordForm();break
 case 'delete':case 'archiveBill':modal(a==='delete'?'Hapus data ini?':'Nonaktifkan jadwal?','<form class="stack" data-form="'+a+'"><input type="hidden" name="table" value="'+esc(b.dataset.table)+'"><input type="hidden" name="id" value="'+id+'"><p>'+ (a==='archiveBill'?'Riwayat pembayaran tetap tersimpan.':'Tindakan ini akan memperbarui perhitungan terkait.')+'</p>'+errorBox()+'<button class="btn">Ya, lanjutkan</button></form>');break
 case 'day':modal(dateLabel(b.dataset.date),txRows(data.transactions.filter(t=>t.occurred_on===b.dataset.date)));break
 case 'export':exportCSV();break
 case 'exportAll':exportCSV(true);break
 case 'example':ask(['Pengeluaran bulan ini berapa?','Tagihan apa yang belum dibayar?','Makan 30 ribu pakai GoPay'][+b.dataset.example]);break
 case 'cancelDraft':chats[+b.dataset.index]={text:'Pencatatan dibatalkan.'};render();break
 case 'logout':{const {error}=await client.auth.signOut();if(error)return toast(message(error));user=null;generation++;data={wallets:[],transactions:[],budgets:[],goals:[],bills:[]};chats=[];recovery=false;history.replaceState(null,'',location.pathname);close();authMode='login';render();break}
 }
})
document.addEventListener('change',ev=>{const e=ev.target;if(e.dataset.change==='month'&&e.value)month=e.value+'-01';else if(e.dataset.change==='wallet')filterW=e.value;else if(e.dataset.change==='category')filterC=e.value;else return;render()})
document.addEventListener('input',ev=>{if(ev.target.dataset.input==='search'){search=ev.target.value;$('#historyRows').innerHTML=txRows(filtered())}})
$('dialog').addEventListener('cancel',ev=>{if(busy)ev.preventDefault()})
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&user&&!busy&&!recovery)sync({quiet:true}).catch(()=>{})})
async function start(){
 if(!client){$('#app').innerHTML='<main><h1>Konfigurasi Supabase belum lengkap</h1><p>Isi VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY lalu build ulang.</p></main>';return}
 client.auth.onAuthStateChange((event,session)=>{
  if(event==='PASSWORD_RECOVERY'){recovery=true;user=session?.user;render()}
  if(event==='SIGNED_OUT'){$('.toast').hidden=true;clearTimeout(timer);user=null;generation++;chats=[];data={wallets:[],transactions:[],budgets:[],goals:[],bills:[]};$('dialog').close();render()}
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
