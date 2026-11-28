# Ayana Market - Rekap Langganan

Dashboard untuk mencatat langganan/jasa pelanggan: status aktif/habis otomatis, sisa waktu, laporan omzet bulanan, logo aplikasi, dan upload screenshot login. Login dan database sama-sama pakai Supabase. Berjalan sebagai PWA beneran (installable, ada tombol "Unduh" otomatis).

## Struktur folder (penting, bukan .html lagi)

- `/` (`index.html`) - halaman login
- `/dashboard` (`dashboard/index.html`) - halaman utama setelah login
- URL-nya bersih: `namadomain.com/dashboard`, bukan `.../dashboard.html`
- `css/style.css` - semua gaya tampilan, termasuk 5 tema warna
- `js/conpig.js` - **config Supabase kamu** (tidak ikut ke git)
- `js/app.js` - logika dashboard (tabel, modal, laporan, ekspor, notifikasi)
- `js/mascot.js` - maskot kecil yang matanya mengikuti kursor/sentuhan
- `js/pwa-install.js` - banner "Unduh Ayana Market?" untuk instalasi PWA
- `supabase-schema.sql` - skrip bikin/update tabel di Supabase
- `manifest.json`, `sw.js`, `icons/` - berkas PWA

## Fitur yang ada sekarang

- Rekap langganan: customer, aplikasi (dengan logo), harga, tanggal, status otomatis, sisa waktu
- Logo aplikasi: otomatis dideteksi dari nama yang diketik (termasuk kalau ada typo, misal "cnava" tetap kebaca Canva), ambil logo asli lewat API logo publik (perlu internet di browser pengunjung), atau upload logo sendiri per langganan
- Mode Glass (glassmorphism): tampilan kaca buram transparan, warnanya ikut tema yang lagi aktif, bisa dinyalakan/dimatikan dari Pengaturan
- Jam & tanggal otomatis di sidebar, mengikuti jam perangkat pengunjung
- Upload screenshot login asli (bukan cuma tanda centang), tampil sebagai thumbnail kecil di tabel, klik untuk lihat ukuran penuh
- Laporan bulanan: jumlah order dan total omzet dikelompokkan per bulan
- Kartu "Omzet Bulan Ini" di dashboard
- Ekspor data (hasil filter/pencarian saat ini) ke CSV, dan impor data lama dari file CSV (kolom minimal: Customer, Aplikasi, Harga, Tanggal Mulai)
- Kategori langganan: Normal, Sharing, Private Full, Family Plan, No Garansi — filter sendiri dan tampil sebagai label kecil di tabel
- Tabel bisa diurutkan dengan klik judul kolom Harga, Mulai, atau Sisa Waktu
- Notifikasi OS asli lewat tombol "Aktifkan Notifikasi" di Pengaturan — catatan jujur: ini notifikasi lokal yang muncul saat dashboard dibuka/dicek (browser yang menampilkannya), bukan notifikasi push dari server yang bisa masuk walau aplikasi tertutup total. Push notification beneran butuh server pengirim terpisah (di luar cakupan situs statis seperti ini)
- PWA installable sungguhan: ada banner "Unduh Ayana Market?" otomatis di Chrome/Edge (Android & desktop); di iOS Safari muncul petunjuk "Tambahkan ke Layar Utama lewat tombol Bagikan" karena iOS tidak punya tombol install otomatis sama sekali
- Sesi login diingat (tidak perlu login ulang tiap buka web)
- Maskot kelinci pink di pojok layar: matanya mengikuti kursor/jari, bisa digeser ke posisi manapun (posisinya diingat), dan kalau dipencet dia mantul-mantul sambil ngeluarin hati-hati kecil

## Setup

### 1. Buat/update project Supabase

1. Buat project baru di [supabase.com](https://supabase.com) (atau pakai yang sudah ada)
2. SQL Editor > New query > tempel isi `supabase-schema.sql` > Run
   (aman dijalankan ulang kalau kamu sudah pernah menjalankan versi sebelumnya — otomatis menambahkan kolom logo & screenshot yang baru)
3. Authentication > Providers > pastikan **Email** aktif
4. Authentication > Users > Add user (kalau belum ada), isi:
   - Email: `admin@ayanamarket.app` (atau sesuaikan di conpig.js)
   - Password: `Ayana`
   - Centang "Auto Confirm User"
5. Project Settings > API > salin `Project URL` dan **Publishable key** (dulu disebut "anon key")

### 2. Isi config

```
cp js/conpig.example.js js/conpig.js
```

Isi `SUPABASE_URL`, `SUPABASE_ANON_KEY` (publishable key), dan `ADMIN_EMAIL`.

### 3. Deploy ke Vercel (tanpa command line)

1. Buka [vercel.com/new](https://vercel.com/new), login/daftar
2. Drag-and-drop folder `ayana-market` ke halaman itu (pilih "Other" sebagai framework, build command dikosongkan saja)
3. Deploy, tunggu selesai, buka link yang diberikan
4. Buka link itu di HP — banner "Unduh Ayana Market?" akan muncul otomatis (Android), atau ikuti petunjuk di iOS

## Catatan teknis

- Logo aplikasi & screenshot login disimpan sebagai gambar terkompresi langsung di tabel Supabase (tidak perlu bikin storage bucket terpisah). Cukup untuk pemakaian ringan/demo; kalau datanya nanti jadi ribuan baris dengan banyak screenshot, pertimbangkan pindah ke Supabase Storage untuk performa lebih baik.
- Ganti password login dan aktifkan notifikasi dari halaman Pengaturan.
- Nama toko dan tema warna tersimpan di Supabase, jadi konsisten di perangkat mana pun kamu login.
