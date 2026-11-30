const CACHE_NAME = "ayana-market-v7";
const PRECACHE_URLS = [
  "/",
  "/dashboard",
  "/css/style.css",
  "/js/conpig.js",
  "/js/supabase-init.js",
  "/js/auth.js",
  "/js/app.js",
  "/js/mascot.js",
  "/js/pwa-install.js",
  "/js/app-brands.js",
  "/manifest.json",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .catch(() => {}) // kalau salah satu gagal (mis. belum online penuh), jangan gagalkan instalasi
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
    )
  );
  self.clients.claim();
});

// Network-first untuk panggilan Supabase, cache-first untuk file statis
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const isApi = url.hostname.includes("supabase");

  if (isApi) {
    event.respondWith(fetch(event.request).catch(() => caches.match(event.request)));
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request)
          .then((response) => {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
            return response;
          })
          .catch(() => caches.match("/"))
      );
    })
  );
});

// Notifikasi lokal: dipanggil dari app.js lewat navigator.serviceWorker.ready
// supaya notifikasi tampil lewat OS (bukan cuma banner di dalam halaman).
self.addEventListener("message", (event) => {
  if (event.data?.type !== "SHOW_NOTIFICATION") return;
  const { title, body, tag } = event.data.payload || {};
  self.registration.showNotification(title || "Ayana Market", {
    body: body || "",
    tag: tag || "ayana-reminder",
    icon: "/icons/icon-192.png",
    badge: "/icons/icon-192.png",
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow("/dashboard");
    })
  );
});
