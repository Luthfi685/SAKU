# Saku

Web pencatatan keuangan pribadi dengan email/password Supabase, data per akun, dan Catat Cepat lokal. Antarmuka memakai JavaScript, CSS, dan Vite. Penyimpanan memakai tabel Supabase yang sudah dibuat dalam proyek Saku.

## Jalankan lokal

1. Pasang Node.js 22 atau lebih baru.
2. Jalankan npm install.
3. Salin .env.example menjadi .env.local.
4. Jalankan npm run dev.
5. Tambahkan URL lokal yang dipakai ke Supabase Authentication → URL Configuration → Redirect URLs.

Publishable key dalam .env.example adalah key frontend yang memang boleh dipublikasikan. Akses data dibatasi oleh RLS. Jangan pernah memasukkan service_role atau secret key Supabase ke frontend.

## Deploy ke Vercel dari GitHub

1. Buat repository GitHub untuk Saku.
2. Unggah ISI folder proyek, termasuk package.json, package-lock.json, index.html, vite.config.js, vercel.json, src, api, public, dan supabase. Jangan unggah node_modules, dist, .env.local, atau file ZIP.
3. Di Vercel pilih Add New → Project → Import repository.
4. Framework Preset adalah Vite. Root Directory adalah folder yang berisi package.json. Build Command adalah npm run build. Output Directory adalah dist.
5. Tambahkan environment variables dari .env.example. VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY diperlukan untuk login.
6. Deploy. Setelah mengubah environment variable, redeploy agar frontend memakai nilai baru.

## Supabase

schema.sql di folder supabase adalah skema yang sudah dijalankan dalam proyek ini. Tidak perlu menjalankannya lagi bila lima tabel saku sudah ada.

- Authentication → Sign In / Providers → Email diaktifkan.
- Konfirmasi email tetap diaktifkan.
- Authentication → URL Configuration → Site URL diisi URL Vercel produksi.
- Tambahkan URL_VERCEL/ dan URL_VERCEL/?recovery=1 sebagai Redirect URLs.
- Jika menguji Cloud preview, tambahkan URL preview yang sama persis dengan tautan aplikasi, dengan / dan /?recovery=1.
- Siapkan SMTP di Authentication → Email/SMTP Settings agar email konfirmasi dan pemulihan bisa dikirim ke alamat pengguna. Pengirim bawaan Supabase membatasi penerima ke anggota organisasi dan memiliki rate limit.
- Google OAuth tidak diperlukan.

Pendaftaran mengirim email konfirmasi. Pemulihan mengirim link reset password. Mengubah password dari profil meminta password saat ini. Pengguna baru memulai tanpa transaksi contoh.

## Perilaku data

Saldo adalah saldo awal + pemasukan - pengeluaran - transfer keluar - biaya admin + transfer masuk. Transfer utama tidak dihitung sebagai belanja. Biaya admin dihitung sebagai pengeluaran. Laporan dikelompokkan berdasarkan tanggal transaksi dan bulan yang dipilih.

Tagihan jatuh tempo pada tanggal terakhir bulan jika tanggal yang dipilih tidak ada pada bulan tersebut. Pembayaran dicatat sebagai transaksi dengan pasangan tagihan dan bulan yang unik. Menonaktifkan jadwal tetap mempertahankan pembayaran lama. Target tabungan adalah alokasi saldo, tidak memindahkan dana bank.

Tanggal mengikuti tanggal lokal perangkat. Aplikasi membutuhkan koneksi untuk baca/tulis data. Sinkronisasi dilakukan setelah perubahan, ketika halaman kembali aktif, dan lewat tombol sinkronkan. Perubahan pada baris yang sama memakai perubahan terakhir. Tidak ada notifikasi push, koneksi otomatis ke bank, atau penjadwalan debit sungguhan.

## Catat Cepat

Catat Cepat memakai parser kata kunci lokal di browser. Tidak ada panggilan layanan AI/API berbayar. Nominal dan dompet cocokkan dengan data pengguna, pratinjau dapat diedit, dan penyimpanan baru terjadi setelah konfirmasi.

## Pengujian dan status

npm test menguji perhitungan, biaya transfer, tagihan, pergantian bulan, parser Catat Cepat, format nominal, budget kategori, dan ringkasan periode. npm run build membuat bundle produksi.

Pengujian browser menggunakan API simulasi untuk registrasi, login, pembuatan dompet, transaksi, kegagalan simpan, dan logout. Skema diuji secara lokal dengan PostgreSQL kompatibel PGlite, termasuk isolasi dua akun. Koneksi nyata ke endpoint pengaturan Supabase berhasil. Login, pengiriman email, penulisan transaksi nyata, dan fitur baru belum diuji end-to-end dengan akun pemilik.

## Layar utama HP

Web manifest tersedia untuk tampilan standalone jika browser mendukung Add to Home Screen. Aplikasi tetap membutuhkan internet, tidak menyimpan antrean transaksi offline.

## Lisensi aset

Plus Jakarta Sans memakai SIL Open Font License, lihat public/font-license.txt.
Ikon Lucide memakai ISC License, lihat public/icons-license.txt.
