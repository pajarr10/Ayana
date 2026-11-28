// ====== TEMPLATE CONFIG — aman di-commit ke git ======
// 1. Copy file ini jadi "conpig.js" (di folder yang sama)
// 2. Isi nilai GANTI_... di bawah dengan punya kamu
// 3. File "conpig.js" TIDAK akan ikut ke-push ke git (sudah ada di .gitignore)
//    jadi kredensial asli kamu aman dan tidak ke-upload ke GitHub publik.

// Ambil dari: Supabase Dashboard > Project Settings > API
const SUPABASE_URL = "https://GANTI_PROJECT.supabase.co";
const SUPABASE_ANON_KEY = "GANTI_ANON_KEY";

// Email akun admin (satu akun admin saja).
// Buat user ini sekali di Supabase Dashboard > Authentication > Users > Add user,
// dengan email di bawah ini dan password: Ayana
// (password bisa diganti lagi lewat halaman Pengaturan di dashboard)
const ADMIN_EMAIL = "admin@ayanamarket.app";
