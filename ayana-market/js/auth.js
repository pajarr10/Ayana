// Logika halaman login (index.html)

const form = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const errorBox = document.getElementById("loginError");
const loginBtn = document.getElementById("loginBtn");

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
