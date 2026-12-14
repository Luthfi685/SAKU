import json,time,uuid
from playwright.sync_api import sync_playwright, expect
uid=str(uuid.uuid4())
user={'id':uid,'aud':'authenticated','role':'authenticated','email':'uji@example.com','user_metadata':{'full_name':'Uji'},'created_at':'2026-01-01T00:00:00Z'}
state={t:[] for t in ['wallets','transactions','bills','budgets','goals']}
failed=False
def route(r):
 global failed
 req=r.request
 if '/auth/v1/' in req.url:
  if 'signup' in req.url:r.fulfill(json={'user':user,'session':None});return
  if 'logout' in req.url:r.fulfill(status=204);return
  if 'token' in req.url:r.fulfill(json={'access_token':'test-access','refresh_token':'test-refresh','token_type':'bearer','expires_in':3600,'expires_at':int(time.time())+3600,'user':user});return
  r.fulfill(json=user);return
 table=req.url.split('saku_')[1].split('?')[0]
 if req.method=='GET':r.fulfill(json=state[table]);return
 if failed:r.fulfill(status=500,json={'message':'Test connection failure'});return
 payload=req.post_data_json
 if req.method=='POST':
  rows=payload if isinstance(payload,list) else [payload]
  for x in rows:
   x['id']=str(uuid.uuid4());x['created_at']='2026-12-13T10:00:00Z'
   state[table].append(x)
  r.fulfill(json=rows);return
 r.fulfill(json=[])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 p=b.new_page(viewport={'width':390,'height':844})
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('https://*.supabase.co/**',route)
 p.goto('http://localhost:3001/')
 p.get_by_role('button',name='Belum punya akun? Daftar').click()
 p.get_by_label('Nama',exact=True).fill('Uji')
 p.get_by_label('Email',exact=True).fill('uji@example.com')
 p.get_by_label('Password',exact=True).fill('contoh-rahasia123')
 p.get_by_role('button',name='Buat akun').click()
 p.get_by_label('Email',exact=True).fill('uji@example.com')
 p.get_by_label('Password',exact=True).fill('contoh-rahasia123')
 p.get_by_role('button',name='Masuk',exact=True).click()
 p.wait_for_selector('.hero')
 p.click('footer [data-page=wallets]')
 p.click('.walletbox [data-action=wallet]')
 p.click('dialog [data-provider="1"]')
 p.fill('dialog [name=opening_balance]','100000')
 p.get_by_role('button',name='Tambah dompet',exact=True).click()
 p.wait_for_selector('.walletbox .item')
 expect(p.locator('.money')).to_have_text('Rp100.000')
 p.click('footer .plus')
 p.fill('dialog [name=amount]','20000')
 p.fill('dialog [name=note]','Makan')
 p.get_by_role('button',name='Simpan transaksi').click()
 p.wait_for_function("!document.querySelector('dialog').open")
 assert len(state['transactions'])==1
 expect(p.locator('.money')).to_have_text('Rp80.000')
 p.click('footer [data-page=home]')
 p.screenshot(path='/workspace/work/live-home.png')
 p.set_viewport_size({'width':1366,'height':960})
 p.screenshot(path='/workspace/work/live-desktop.png')
 p.set_viewport_size({'width':390,'height':844})
 failed=True
 p.click('footer .plus')
 p.fill('dialog [name=amount]','20000')
 p.get_by_role('button',name='Simpan transaksi').click()
 p.wait_for_selector('.form-error:not([hidden])')
 assert len(state['transactions'])==1
 p.click('dialog [data-action=close]')
 failed=False
 p.get_by_role('button',name='Akun',exact=True).click()
 p.get_by_role('button',name='Keluar',exact=True).click()
 p.wait_for_selector('.auth')
 assert 'DANA' not in p.locator('#app').inner_text()
 p.screenshot(path='/workspace/work/login.png')
 assert not errors,errors
 print('Browser OK — signup, login, wallet, expense, failed write, logout')
