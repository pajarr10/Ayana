// Inisialisasi Supabase pakai const dari conpig.js (jangan taruh config di sini).
// persistSession + autoRefreshToken aktif eksplisit biar sesi login diingat
// (nggak perlu login ulang tiap buka web, kecuali memang logout manual).
const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
    storageKey: "ayana-market-auth",
  },
});
