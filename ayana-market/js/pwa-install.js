// Banner kecil "Unduh Ayana Market?" di bawah layar (muncul otomatis kalau
// browser mendukung instalasi PWA), ditambah window.AyanaInstall supaya
// halaman Pengaturan selalu punya cara manual untuk memicu/menjelaskan
// instalasi, biarpun banner otomatisnya belum pernah muncul.

const AyanaInstall = (function () {
  const DISMISS_KEY = "ayana-install-dismissed-at";
  const DISMISS_DAYS = 7;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
  let deferredPrompt = null;

  function alreadyInstalled() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function recentlyDismissed() {
    const raw = localStorage.getItem(DISMISS_KEY);
    if (!raw) return false;
    const days = (Date.now() - Number(raw)) / (1000 * 60 * 60 * 24);
    return days < DISMISS_DAYS;
  }

  function markDismissed() {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
  }

  function buildBanner({ title, actionLabel, onAction }) {
    const bar = document.createElement("div");
    bar.className = "install-banner";
    bar.innerHTML = `
      <span class="install-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="M12 18h.01"/></svg>
      </span>
      <span class="install-text">${title}</span>
      <button type="button" class="install-action">${actionLabel}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12l7 7 7-7"/></svg></button>
      <button type="button" class="install-close" aria-label="Tutup">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>
      </button>
    `;
    document.body.appendChild(bar);
    requestAnimationFrame(() => bar.classList.add("show"));

    bar.querySelector(".install-action").addEventListener("click", () => {
      onAction();
      dismiss();
    });
    bar.querySelector(".install-close").addEventListener("click", dismiss);

    function dismiss() {
      bar.classList.remove("show");
      markDismissed();
      setTimeout(() => bar.remove(), 250);
    }
    return bar;
  }

  // Tetap dengarkan beforeinstallprompt walau banner otomatis lagi "didiamkan",
  // supaya tombol manual di Pengaturan tetap bisa dipakai kapan saja.
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (alreadyInstalled() || recentlyDismissed()) return;
    buildBanner({
      title: "Unduh Ayana Market Ra cok?",
      actionLabel: "Unduh",
      onAction: async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        await deferredPrompt.userChoice;
        deferredPrompt = null;
      },
    });
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
  });

  if (isIos && !alreadyInstalled() && !recentlyDismissed()) {
    setTimeout(() => {
      if (recentlyDismissed()) return;
      buildBanner({
        title: "Tambahkan ke Layar Utama lewat tombol bagikan ia",
        actionLabel: "Oke",
        onAction: () => {},
      });
    }, 1500);
  }

  // Dipakai tombol "Instal Sekarang" di halaman Pengaturan.
  // Return: "installed" | "prompted" | "ios" | "unsupported"
  async function promptNow() {
    if (alreadyInstalled()) return "installed";
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      return "prompted";
    }
    if (isIos) return "ios";
    return "unsupported";
  }

  return { promptNow, alreadyInstalled, isIos };
})();
