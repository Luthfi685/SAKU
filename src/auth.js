export function authMarkup({mode,recovery,icon}) {
 const signup=mode==='signup'&&!recovery,forgot=mode==='forgot'&&!recovery
 const title=recovery?'Buat password baru.':forgot?'Kembali ke ceritamu.':signup?'Cerita baik dimulai di sini.':'Senang kamu kembali.'
 const description=recovery?'Simpan password baru untuk akun Saku.':forgot?'Masukkan emailmu. Kami kirim link untuk membuat password baru.':signup?'Satu akun untuk setiap langkah keuanganmu.':'Masuk dan lanjutkan cerita keuanganmu hari ini.'
 const action=recovery?'Simpan password':forgot?'Kirim link pemulihan':signup?'Buat akun':'Masuk'
 return `<main class="auth">
  <section class="auth-story" aria-label="Tentang Saku">
   <div class="logo row"><img src="/icon.svg" width="35" height="35" alt="">Saku<span class="auth-logo-dot">.</span></div>
   <div class="auth-story-copy"><p class="auth-eyebrow">RUANG UNTUK SETIAP RENCANA</p><h2>Uangmu punya cerita.<em>Kenali setiap langkahnya.</em></h2><p class="auth-description">Dari kopi pagi sampai mimpi besar. Simpan semua catatan keuanganmu di satu tempat.</p></div>
   <div class="auth-art" aria-hidden="true"><div class="auth-orbit"></div><div class="auth-orbit second"></div><div class="auth-wallet"><div class="auth-wallet-brand">${icon('wallet')} Saku</div><span>Rencana kecil, mimpi besar.</span><div class="auth-wallet-seam"></div><div class="auth-wallet-clasp"><span></span></div></div><div class="auth-float auth-float-note">${icon('plus')}<span>Catat hari ini<small>Langkah kecil yang berarti.</small></span></div><div class="auth-float auth-float-chart">${icon('chart-no-axes-column')}<span>Lihat gambaran besarnya<small>Lebih kenal, lebih tenang.</small></span></div><span class="auth-art-star">${icon('sparkles')}</span></div>
   <p class="auth-story-foot">Sedikit demi sedikit, lebih dekat dengan mimpimu.</p>
  </section>
  <section class="auth-form-panel" aria-labelledby="auth-title"><div class="auth-form-content">
   <div class="authmark">${icon('wallet')}</div><p class="auth-eyebrow">${recovery?'LANGKAH BARU DI SAKU':forgot?'SELALU ADA JALAN KEMBALI':signup?'MULAI CERITAMU DI SAKU':'SELAMAT DATANG DI SAKU'}</p>
   <h1 id="auth-title">${title}</h1><p class="subtitle">${description}</p>
   <form class="stack" data-form="auth">
    ${signup?'<label for="auth-name">Nama</label><input id="auth-name" name="name" required maxlength="60" autocomplete="name" placeholder="Nama panggilanmu">':''}
    ${!recovery?'<div class="auth-field"><label for="auth-email">Email</label><input id="auth-email" type="email" name="email" required autocomplete="email" placeholder="nama@email.com"></div>':''}
    ${!forgot?`<div class="auth-field"><div class="auth-label-row"><label for="auth-password">${recovery?'Password baru':'Password'}</label>${!signup&&!recovery?'<button type="button" class="link" data-action="authmode" data-mode="forgot">Lupa password?</button>':''}</div><div class="auth-password"><input id="auth-password" type="password" name="password" minlength="8" maxlength="128" required autocomplete="${signup||recovery?'new-password':'current-password'}" placeholder="${signup||recovery?'Minimal 8 karakter':'Masukkan passwordmu'}"><button type="button" data-action="toggle-password" aria-controls="auth-password" aria-label="Tampilkan password" aria-pressed="false">${icon('eye')}</button></div></div>`:''}
    <p class="form-error" role="alert" hidden></p><button type="submit" class="btn auth-submit"><span>${action}</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></button>
   </form>
   <div class="authlinks">${recovery?'<button type="button" class="link" data-action="logout">Kembali ke masuk</button>':`<button type="button" class="link" data-action="authmode" data-mode="${signup||forgot?'login':'signup'}">${forgot?'Kembali masuk':signup?'Sudah punya akun? <strong>Masuk</strong>':'Belum punya akun? <strong>Daftar</strong>'}</button>`}</div>
   <p class="auth-sync-note">${icon('wallet')}<span>Catatanmu ikut ke mana pun kamu pergi. Masuk ke akun yang sama di HP atau laptop.</span></p>
  </div></section>
 </main>`
}
