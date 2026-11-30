// Logika halaman login (index.html)

const form = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const errorBox = document.getElementById("loginError");
const loginBtn = document.getElementById("loginBtn");

const THEMES = ["pink", "lavender", "mint", "peach", "sky"];

// Nama toko, tema warna, dan mode glass ikut pengaturan yang disimpan admin
// di halaman Pengaturan, bukan di-hardcode. Query ini jalan tanpa login
// (anon), makanya ada policy baca terpisah buat tabel settings.
async function applyBrandSettings() {
  try {
    const { data, error } = await supabaseClient.from("settings").select("*").eq("id", 1).single();
    if (error || !data) return;

    const siteName = data.site_name || "Ayana Market";
    document.title = `Login - ${siteName}`;
    const brandEl = document.querySelector(".login-brand");
    if (brandEl) {
      brandEl.textContent = "";
      const mark = document.createElement("span");
      mark.className = "brand-mark";
      mark.textContent = (siteName[0] || "A").toUpperCase();
      brandEl.appendChild(mark);
      brandEl.appendChild(document.createTextNode(" " + siteName));
    }

    const theme = THEMES.includes(data.theme) ? data.theme : "pink";
    document.documentElement.setAttribute("data-theme-color", theme);
    document.documentElement.toggleAttribute("data-glass", !!data.glass_enabled);
  } catch (_) {
    // Offline / gagal fetch: biarkan tampil default pink, nggak perlu block halaman login
  }
}
applyBrandSettings();

// Kalau sudah login sebelumnya, langsung lempar ke dashboard
supabaseClient.auth.getSession().then(({ data }) => {
  if (data.session) {
    window.location.replace("/dashboard");
  }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  errorBox.textContent = "";
  loginBtn.disabled = true;
  loginBtn.textContent = "Memeriksa...";

  const password = passwordInput.value;

  const { error } = await supabaseClient.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password,
  });

  if (!error) {
    window.location.replace("/dashboard");
    return;
  }

  let msg = "Password salah. Coba lagi.";
  if (error.message?.includes("Invalid login credentials")) {
    msg = "Password salah atau akun admin belum dibuat di Supabase.";
  } else if (error.message?.toLowerCase().includes("network")) {
    msg = "Koneksi gagal. Cek internet kamu.";
  } else if (error.message?.toLowerCase().includes("email not confirmed")) {
    msg = "Akun admin belum dikonfirmasi di Supabase. Buka Authentication > Users dan confirm emailnya.";
  }
  errorBox.textContent = msg;
  loginBtn.disabled = false;
  loginBtn.textContent = "Masuk";
});

// Daftarkan service worker (buat PWA / Add to Home Screen).
// Didaftarkan dari path root ("/sw.js") supaya scope-nya mencakup seluruh situs,
// termasuk halaman /dashboard.
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  });
}
