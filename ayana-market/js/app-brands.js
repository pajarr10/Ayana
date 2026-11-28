// Deteksi logo aplikasi dari nama yang diketik admin (misal "canva", "Canva Pro",
// "akun capcut" semua dikenali sebagai Canva/CapCut). Logonya diambil langsung dari
// internet lewat layanan favicon publik (Google favicon service, dengan DuckDuckGo
// sebagai cadangan), jadi ini perlu koneksi internet di browser pengunjung — kalau
// gagal dimuat, otomatis jatuh ke ikon inisial berwarna.
// Catatan: sebelumnya pakai Clearbit Logo API, tapi layanan gratisnya sudah
// ditutup Desember 2025, jadi diganti ke yang masih aktif.

const BRAND_DOMAINS = {
  canva: "canva.com",
  capcut: "capcut.com",
  netflix: "netflix.com",
  "disney": "disneyplus.com",
  hotstar: "hotstar.com",
  spotify: "spotify.com",
  "youtube music": "music.youtube.com",
  youtube: "youtube.com",
  chatgpt: "openai.com",
  openai: "openai.com",
  "microsoft 365": "microsoft.com",
  office: "microsoft.com",
  excel: "microsoft.com",
  photoshop: "adobe.com",
  "premiere": "adobe.com",
  "adobe": "adobe.com",
  lightroom: "adobe.com",
  zoom: "zoom.us",
  discord: "discord.com",
  figma: "figma.com",
  notion: "notion.so",
  grammarly: "grammarly.com",
  duolingo: "duolingo.com",
  coursera: "coursera.org",
  udemy: "udemy.com",
  linkedin: "linkedin.com",
  "prime video": "primevideo.com",
  amazon: "amazon.com",
  hbo: "max.com",
  max: "max.com",
  "apple music": "music.apple.com",
  "apple tv": "tv.apple.com",
  icloud: "icloud.com",
  iqiyi: "iq.com",
  viu: "viu.com",
  wetv: "wetv.vip",
  vidio: "vidio.com",
  "vision+": "visionplus.id",
  genflix: "genflix.id",
  rcti: "rctiplus.com",
  catchplay: "catchplay.com",
  steam: "steampowered.com",
  playstation: "playstation.com",
  "xbox": "xbox.com",
  dropbox: "dropbox.com",
  "google one": "one.google.com",
  nordvpn: "nordvpn.com",
  expressvpn: "expressvpn.com",
  telegram: "telegram.org",
  whatsapp: "whatsapp.com",
  tiktok: "tiktok.com",
  instagram: "instagram.com",
  twitter: "twitter.com",
  "x premium": "x.com",
  github: "github.com",
  midjourney: "midjourney.com",
  claude: "claude.ai",
  gemini: "gemini.google.com",
  perplexity: "perplexity.ai",
  envato: "envato.com",
  freepik: "freepik.com",
  shutterstock: "shutterstock.com",
  storyblocks: "storyblocks.com",
  "epidemic sound": "epidemicsound.com",
  artlist: "artlist.io",
  vpn: "nordvpn.com",
};

// Jarak edit sederhana (Levenshtein), dipakai supaya nama yang ketik typo
// ("cnava", "netflx", "spotfy") tetap kedetek sebagai brand yang dimaksud.
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] =
        a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j - 1], dp[i - 1][j], dp[i][j - 1]);
    }
  }
  return dp[m][n];
}

function detectBrandDomain(appName) {
  const normalized = (appName || "").toLowerCase().trim();
  if (!normalized) return null;

  // 1) Cocok persis sebagai substring (paling akurat). Key terpanjang dulu
  //    supaya "youtube music" cocok sebelum "youtube".
  const keys = Object.keys(BRAND_DOMAINS).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (normalized.includes(key)) return BRAND_DOMAINS[key];
  }

  // 2) Fuzzy: cek tiap kata yang diketik admin terhadap tiap nama brand,
  //    toleransi typo makin besar untuk nama yang lebih panjang.
  const words = normalized.split(/[\s,._-]+/).filter(Boolean);
  let bestKey = null;
  let bestDist = Infinity;
  for (const key of keys) {
    for (const word of words) {
      if (word.length < 3) continue;
      const dist = levenshtein(word, key);
      const tolerance = key.length <= 5 ? 1 : key.length <= 8 ? 2 : 3;
      if (dist <= tolerance && dist < bestDist) {
        bestDist = dist;
        bestKey = key;
      }
    }
  }
  return bestKey ? BRAND_DOMAINS[bestKey] : null;
}

function brandLogoUrl(domain) {
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;
}

function brandLogoFallbackUrl(domain) {
  return `https://icons.duckduckgo.com/ip3/${domain}.ico`;
}

// Mengembalikan src gambar terbaik untuk ditampilkan: upload manual > logo brand
// terdeteksi > inisial berwarna. Dipakai saat render maupun saat preview di modal.
// `applyFallbackChain(imgEl, appName)` dipasang supaya kalau logo brand gagal
// dimuat (offline / API down), otomatis beralih ke favicon lalu ke inisial.
function resolveIconSrc(sub) {
  if (sub.icon_data_url) return sub.icon_data_url;
  const domain = detectBrandDomain(sub.app_name);
  if (domain) return brandLogoUrl(domain);
  return autoIconSvg(sub.app_name);
}

function applyFallbackChain(imgEl, appName) {
  const domain = detectBrandDomain(appName);
  if (!domain) return;
  let stage = 0;
  imgEl.addEventListener("error", function handler() {
    stage += 1;
    if (stage === 1) {
      imgEl.src = brandLogoFallbackUrl(domain);
    } else {
      imgEl.removeEventListener("error", handler);
      imgEl.src = autoIconSvg(appName);
    }
  });
}
