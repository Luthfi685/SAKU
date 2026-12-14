# Saku

Web pencatatan keuangan pribadi dengan email/password Supabase, data per akun, dan Gemini di server. Antarmuka memakai JavaScript, CSS, dan Vite. Penyimpanan memakai tabel Supabase yang sudah dibuat dalam proyek Saku.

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
5. Tambahkan environment variables dari .env.example. VITE_SUPABASE_URL dan VITE_SUPABASE_PUBLISHABLE_KEY diperlukan untuk login. SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY dipakai endpoint Gemini.
6. GEMINI_API_KEY hanya diisi di environment variable server Vercel. Jangan beri awalan VITE_. GEMINI_MODEL memiliki default gemini-2.5-flash dan boleh disesuaikan dengan model yang tersedia di akun.
7. Deploy. Setelah mengubah environment variable, redeploy agar frontend memakai nilai baru.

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

## AI

/api/assistant memverifikasi token Supabase, membaca data melalui RLS pengguna tersebut, lalu menghubungi Gemini. Key Gemini tidak masuk bundle frontend. Pratinjau pengeluaran/pemasukan divalidasi dan harus dikonfirmasi pengguna. Data keuangan terkait dikirim ke Gemini saat pengguna mengirim pesan. Jawaban menerima ringkasan bulan ini dan paling banyak 150 transaksi terbaru.

Tanpa GEMINI_API_KEY, UI menjelaskan bahwa Gemini belum aktif. Rate limit dasar delapan permintaan/menit/akun bersifat per proses. Untuk layanan publik dengan banyak pengguna, pasang rate limit terdistribusi dan pembatasan biaya sesuai kebutuhan.

## Pengujian dan status

npm test menguji perhitungan, biaya transfer, tagihan, pergantian bulan, dan validasi pratinjau AI. npm run build membuat bundle produksi.

Pengujian browser menggunakan API simulasi untuk registrasi, login, pembuatan dompet, transaksi, kegagalan simpan, dan logout. Skema diuji secara lokal dengan PostgreSQL kompatibel PGlite, termasuk isolasi dua akun. Koneksi nyata ke endpoint pengaturan Supabase berhasil. Login, pengiriman email, penulisan transaksi nyata, dan Gemini belum diuji end-to-end dengan akun pemilik.

## Layar utama HP

Web manifest tersedia untuk tampilan standalone jika browser mendukung Add to Home Screen. Aplikasi tetap membutuhkan internet, tidak menyimpan antrean transaksi offline.

## Lisensi aset

Plus Jakarta Sans memakai SIL Open Font License, lihat public/font-license.txt.
Ikon Lucide memakai ISC License, lihat public/icons-license.txt.
