// ===== Guard: kalau belum login, lempar balik ke halaman login =====
let currentSession = null;

async function checkSession() {
  const { data } = await supabaseClient.auth.getSession();
  if (!data.session) {
    window.location.replace("/");
    return false;
  }
  currentSession = data.session;
  return true;
}

supabaseClient.auth.onAuthStateChange((_event, session) => {
  currentSession = session;
  if (!session) window.location.replace("/");
});

// ===== State =====
let subscriptions = [];
let siteName = "Ayana Market";
let sortKey = null;
let sortDir = 1;
let customCategories = []; // [{ value, label }], kategori yang diketik sendiri sama admin
const THEMES = ["pink", "lavender", "mint", "peach", "sky"];

// ===== Modal konfirmasi custom (ganti window.confirm bawaan browser) =====
function showConfirm({ title, body, confirmLabel }) {
  return new Promise((resolve) => {
    const overlay = $("confirmModal");
    $("confirmTitle").textContent = title || "Yakin?";
    $("confirmBody").textContent = body || "";
    const okBtn = $("confirmOkBtn");
    const cancelBtn = $("confirmCancelBtn");
    okBtn.textContent = confirmLabel || "Hapus";
    overlay.style.display = "flex";

    function cleanup(result) {
      overlay.style.display = "none";
      okBtn.removeEventListener("click", onOk);
      cancelBtn.removeEventListener("click", onCancel);
      overlay.removeEventListener("click", onBackdrop);
      resolve(result);
    }
    function onOk() {
      cleanup(true);
    }
    function onCancel() {
      cleanup(false);
    }
    function onBackdrop(e) {
      if (e.target === overlay) cleanup(false);
    }
    okBtn.addEventListener("click", onOk);
    cancelBtn.addEventListener("click", onCancel);
    overlay.addEventListener("click", onBackdrop);
  });
}

// ===== Util =====
const $ = (id) => document.getElementById(id);

const ICON_EDIT =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M17 3a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_TRASH =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="15" height="15"><path d="M3 6h18"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6M14 11v6"/></svg>';
const ICON_BELL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M18 8a6 6 0 0 0-12 0c0 6-2.5 8-2.5 8h17S18 14 18 8Z"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>';
const ICON_CLOSE =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const ICON_UPLOAD =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="13" height="13"><path d="M12 15V3m0 0 4 4m-4-4-4 4"/><path d="M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/></svg>';

const rupiah = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID", { maximumFractionDigits: 0 });

function toast(msg, kind) {
  const t = $("toast");
  const heart =
    kind === "success"
      ? '<span class="toast-heart"><svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor"><path d="M12 21s-7.5-4.6-10-9.3C.4 8.2 2 4.5 5.6 4c2-.3 3.9.7 5 2.3C11.7 4.7 13.6 3.7 15.6 4c3.6.5 5.2 4.2 3.6 7.7C19.5 16.4 12 21 12 21Z"/></svg></span> '
      : "";
  t.innerHTML = heart + escapeHtml(msg);
  t.classList.add("show");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => t.classList.remove("show"), 2200);
}

function addDays(dateStr, days, expireTime) {
  const time = expireTime && /^\d{2}:\d{2}$/.test(expireTime) ? expireTime : "23:59";
  const d = new Date(`${dateStr}T${time}:00`);
  d.setDate(d.getDate() + Number(days));
  return d;
}

function formatDate(d) {
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDateTime(d) {
  const datePart = formatDate(d);
  const timePart = d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  return `${datePart}, ${timePart}`;
}

function remainingLabel(endDate) {
  const now = new Date();
  const diffMs = endDate.getTime() - now.getTime();
  const diffH = diffMs / (1000 * 60 * 60);

  if (diffMs <= 0) return { text: "Habis", kind: "expired" };

  const days = Math.floor(diffH / 24);
  const hours = Math.floor(diffH % 24);

  if (days >= 1) {
    return { text: `${days} hari`, kind: days <= 3 ? "soon" : "active" };
  }
  return { text: `${hours} jam`, kind: "soon" };
}

function statusInfo(sub) {
  const endDate = addDays(sub.purchase_date, sub.duration_days, sub.expire_time);
  const remaining = remainingLabel(endDate);

  if (sub.category === "no_garansi" && remaining.kind === "expired") {
    return { endDate, remaining, statusKey: "no_garansi", label: "No Garansi", pill: "pill-gray" };
  }
  if (remaining.kind === "expired") {
    return { endDate, remaining, statusKey: "expired", label: "Sudah Habis", pill: "pill-red" };
  }
  if (remaining.kind === "soon") {
    return { endDate, remaining, statusKey: "soon", label: "Hampir Habis", pill: "pill-amber" };
  }
  return { endDate, remaining, statusKey: "active", label: "Masih Langganan", pill: "pill-green" };
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ===== Logo aplikasi: otomatis (inisial berwarna) atau upload manual =====
const AUTO_COLORS = ["#ff6aa3", "#9a6aff", "#2bc99a", "#fc723a", "#2f93f0", "#e8548c", "#7f54e8"];

function colorForName(name) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AUTO_COLORS[Math.abs(hash) % AUTO_COLORS.length];
}

function autoIconSvg(appName) {
  const initial = (appName.trim()[0] || "?").toUpperCase();
  const color = colorForName(appName || "?");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${color}"/><text x="32" y="42" font-family="Poppins, sans-serif" font-size="30" font-weight="700" fill="#fff" text-anchor="middle">${escapeHtml(initial)}</text></svg>`;
  return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
}

// Mengecilkan gambar yang diupload supaya ringan disimpan sebagai data URL di Supabase.
function fileToResizedDataUrl(file, maxDim, mimeType, quality) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Gagal membaca gambar"));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        canvas.getContext("2d").drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL(mimeType, quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

// ===== Navigasi sidebar =====
const views = ["dashboard", "reminder", "report", "settings"];
function showView(name) {
  views.forEach((v) => {
    $(`view-${v}`).style.display = v === name ? "" : "none";
  });
  document.querySelectorAll(".nav-link[data-view]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.view === name);
  });
  closeSidebar();
  if (name === "reminder") renderReminder();
  if (name === "report") renderReport();
}

document.querySelectorAll(".nav-link[data-view]").forEach((btn) => {
  btn.addEventListener("click", () => showView(btn.dataset.view));
});

function openSidebar() {
  $("sidebar").classList.add("open");
  $("sidebarOverlay").classList.add("show");
}
function closeSidebar() {
  $("sidebar").classList.remove("open");
  $("sidebarOverlay").classList.remove("show");
}
["hamburgerBtn", "hamburgerBtn2", "hamburgerBtn3", "hamburgerBtn4"].forEach((id) => {
  const el = $(id);
  if (el) el.addEventListener("click", openSidebar);
});
$("sidebarOverlay").addEventListener("click", closeSidebar);

$("logoutBtn").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  window.location.replace("/");
});

// ===== Load data dari Supabase =====
async function loadSettings() {
  const { data, error } = await supabaseClient.from("settings").select("*").eq("id", 1).single();
  if (!error && data) {
    siteName = data.site_name || "Ayana Market";
    $("sidebarSiteName").textContent = siteName;
    $("pageTitle").textContent = `Dashboard - ${siteName}`;
    $("siteNameInput").value = siteName;
    applyTheme(data.theme || "pink");
    const checkedRadio = document.querySelector(
      `input[name="themeSelect"][value="${data.theme || "pink"}"]`
    );
    if (checkedRadio) checkedRadio.checked = true;
    applyGlass(!!data.glass_enabled);
    const glassToggleEl = $("glassToggle");
    if (glassToggleEl) glassToggleEl.checked = !!data.glass_enabled;
    customCategories = Array.isArray(data.custom_categories) ? data.custom_categories : [];
    populateCategoryOptions();
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme-color", THEMES.includes(theme) ? theme : "pink");
}

function applyGlass(enabled) {
  document.documentElement.toggleAttribute("data-glass", enabled);
}

// ===== Jam otomatis (ikut jam & zona waktu perangkat pengunjung) =====
function tickClock() {
  const clockTime = $("clockTime");
  const clockDate = $("clockDate");
  if (!clockTime || !clockDate) return;
  const now = new Date();
  clockTime.textContent = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  clockDate.textContent = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short" });
}

async function loadSubscriptions() {
  const { data, error } = await supabaseClient
    .from("subscriptions")
    .select("*")
    .order("purchase_date", { ascending: false });

  if (error) {
    $("tableBody").innerHTML = `<tr><td colspan="9" class="empty-state">Gagal memuat data: ${error.message}</td></tr>`;
    return;
  }
  subscriptions = data || [];
  renderTable();
  renderStats();
  renderNotifBanner();
  renderDailyTip();
  checkAndNotify();
}

function sortRows(rows) {
  if (!sortKey) return rows;
  return [...rows].sort((a, b) => {
    let va, vb;
    if (sortKey === "remaining") {
      va = a.info.endDate.getTime();
      vb = b.info.endDate.getTime();
    } else if (sortKey === "price") {
      va = a.sub.price;
      vb = b.sub.price;
    } else {
      va = a.sub[sortKey];
      vb = b.sub[sortKey];
    }
    if (va < vb) return -1 * sortDir;
    if (va > vb) return 1 * sortDir;
    return 0;
  });
}

function getFilteredRows() {
  const search = $("searchInput").value.trim().toLowerCase();
  const filter = $("filterStatus").value;
  const catFilter = $("filterCategory") ? $("filterCategory").value : "all";

  return subscriptions
    .map((sub) => ({ sub, info: statusInfo(sub) }))
    .filter(({ sub, info }) => {
      const matchSearch =
        !search ||
        sub.customer_name.toLowerCase().includes(search) ||
        sub.app_name.toLowerCase().includes(search);
      const matchFilter = filter === "all" || info.statusKey === filter;
      const matchCategory = catFilter === "all" || (sub.category || "normal") === catFilter;
      return matchSearch && matchFilter && matchCategory;
    });
}

const CATEGORY_LABELS = {
  normal: "Normal",
  sharing: "Sharing",
  private: "Private Full",
  famplan: "Family Plan",
  renew: "Renew",
  no_garansi: "No Garansi",
};

function categoryLabel(value) {
  if (!value) return "";
  if (CATEGORY_LABELS[value]) return CATEGORY_LABELS[value];
  const custom = customCategories.find((c) => c.value === value);
  if (custom) return custom.label;
  return value;
}

function slugifyCategory(label) {
  const base = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return base || "kategori_" + Date.now();
}

// Nambahin <option> kategori custom ke dua select (modal + filter), kalau
// belum ada. Dipanggil tiap settings dimuat ulang atau ada kategori baru.
function populateCategoryOptions() {
  const categorySelect = $("category");
  const filterSelect = $("filterCategory");

  customCategories.forEach(({ value, label }) => {
    if (categorySelect && !categorySelect.querySelector(`option[value="${value}"]`)) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      categorySelect.insertBefore(opt, categorySelect.querySelector('option[value="__custom__"]'));
    }
    if (filterSelect && !filterSelect.querySelector(`option[value="${value}"]`)) {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      filterSelect.appendChild(opt);
    }
  });
}

async function addCustomCategory(label) {
  const value = slugifyCategory(label);
  if (!CATEGORY_LABELS[value] && !customCategories.some((c) => c.value === value)) {
    customCategories.push({ value, label: label.trim() });
    populateCategoryOptions();
    await supabaseClient.from("settings").update({ custom_categories: customCategories }).eq("id", 1);
  }
  return value;
}

// ===== Render tabel dashboard =====
function renderTable() {
  const rows = sortRows(getFilteredRows());

  if (rows.length === 0) {
    $("tableBody").innerHTML = `<tr><td colspan="9" class="empty-state"><div class="empty-illustration"><svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="25" cy="18" rx="6" ry="15" transform="rotate(-14 25 18)"/><ellipse cx="39" cy="18" rx="6" ry="15" transform="rotate(14 39 18)"/><circle cx="32" cy="38" r="20"/><circle cx="25" cy="36" r="1.6" fill="currentColor"/><circle cx="39" cy="36" r="1.6" fill="currentColor"/><path d="M28 44q4 3 8 0"/></svg></div><p>Gak ketemu, coba kata kunci lain</p></td></tr>`;
    return;
  }

  $("tableBody").innerHTML = rows
    .map(({ sub, info }) => {
      const iconSrc = resolveIconSrc(sub);
      const ssCell = sub.ss_login_url
        ? `<button class="ss-thumb-btn" data-id="${sub.id}" data-action="view-ss" title="Lihat screenshot">
             <img src="${sub.ss_login_url}" alt="Screenshot login ${escapeHtml(sub.app_name)}" />
           </button>`
        : `<button class="ss-toggle" data-id="${sub.id}" data-action="upload-ss">${ICON_UPLOAD} Upload</button>`;

      const initials = (sub.customer_name || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase();

      return `
      <tr>
        <td>
          <div class="customer-cell">
            <span class="customer-avatar" style="background:${colorForName(sub.customer_name || "?")}">${escapeHtml(initials)}</span>
            <div class="customer-cell-text">
              <span>${escapeHtml(sub.customer_name)}</span>
              ${sub.notes ? `<span class="note-tag" title="${escapeHtml(sub.notes)}">${escapeHtml(sub.notes)}</span>` : ""}
            </div>
          </div>
        </td>
        <td>
          <div class="app-cell">
            <img class="app-icon" src="${iconSrc}" data-app-name="${escapeHtml(sub.app_name)}" alt="" />
            <div class="app-cell-text">
              <span>${escapeHtml(sub.app_name)}</span>
              ${sub.category && sub.category !== "normal" ? `<span class="cat-tag">${escapeHtml(categoryLabel(sub.category))}</span>` : ""}
            </div>
          </div>
        </td>
        <td class="num">${rupiah(sub.price)}</td>
        <td>${formatDate(new Date(sub.purchase_date + "T00:00:00"))}</td>
        <td>${formatDateTime(info.endDate)}</td>
        <td><span class="pill ${info.pill}">${info.remaining.text}</span></td>
        <td><span class="pill ${info.pill}">${info.label}</span></td>
        <td>${ssCell}</td>
        <td>
          <div class="row-actions">
            <button class="icon-btn" data-id="${sub.id}" data-action="edit" title="Edit">${ICON_EDIT}</button>
            <button class="icon-btn danger" data-id="${sub.id}" data-action="delete" title="Hapus">${ICON_TRASH}</button>
          </div>
        </td>
      </tr>`;
    })
    .join("");

  $("tableBody").querySelectorAll(".app-icon").forEach((img) => {
    applyFallbackChain(img, img.dataset.appName);
  });
}

function renderStats() {
  let total = subscriptions.length;
  let active = 0, soon = 0, expired = 0;
  const now = new Date();
  let monthRevenue = 0;

  subscriptions.forEach((sub) => {
    const info = statusInfo(sub);
    if (info.statusKey === "active") active++;
    else if (info.statusKey === "soon") soon++;
    else if (info.statusKey === "expired") expired++;

    const purchased = new Date(sub.purchase_date + "T00:00:00");
    if (purchased.getFullYear() === now.getFullYear() && purchased.getMonth() === now.getMonth()) {
      monthRevenue += Number(sub.price) || 0;
    }
  });

  $("statTotal").textContent = total;
  $("statActive").textContent = active;
  $("statSoon").textContent = soon;
  $("statExpired").textContent = expired;
  $("statRevenue").textContent = rupiah(monthRevenue);

  if (window.AyanaMascot) window.AyanaMascot.setMood(expired > 0 ? "sad" : "idle");
}

function renderNotifBanner() {
  const soonOrExpired = subscriptions.filter((sub) => {
    const info = statusInfo(sub);
    return info.statusKey === "soon" || info.statusKey === "expired";
  });
  const banner = $("notifBanner");
  if (soonOrExpired.length === 0) {
    banner.innerHTML = "";
    return;
  }
  const soonCount = soonOrExpired.filter((s) => statusInfo(s).statusKey === "soon").length;
  const expCount = soonOrExpired.filter((s) => statusInfo(s).statusKey === "expired").length;

  let msgParts = [];
  if (soonCount > 0) msgParts.push(`${soonCount} langganan hampir habis`);
  if (expCount > 0) msgParts.push(`${expCount} sudah habis`);

  banner.innerHTML = `
    <div class="notif-banner">
      <span class="notif-icon">${ICON_BELL}</span>
      <span>${msgParts.join(", ")}. Lihat detailnya di halaman Pengingat.</span>
      <button class="close-notif" id="closeNotifBtn">${ICON_CLOSE}</button>
    </div>`;
  $("closeNotifBtn").addEventListener("click", () => (banner.innerHTML = ""));
}

// ===== Kartu tips harian =====
// Bukan kata-kata motivasi generik, isinya tips praktis buat jualan
// langganan premium. Gantian tiap hari, bisa ditutup (ingat sampai besok).
const DAILY_TIPS = [
  "Customer yang udah langganan 3 bulan lebih biasanya mau ditawarin paket lebih panjang, coba chat duluan sebelum dia lupa.",
  "Simpan selalu screenshot bukti transfer & login, kalau ada komplain tinggal buka dari sini.",
  "Yang kategorinya No Garansi, kasih tau customer dari awal biar nggak nagih pas akunnya kena.",
  "Cek halaman Pengingat tiap pagi, biar nggak ada langganan yang lewat tanpa ditagih.",
  "Family Plan biasanya lebih awet dari Sharing, cocok ditawarin ke customer yang beli berulang.",
  "Harga naik dikit buat slot terbatas nggak masalah, asal kasih tau alasannya ke customer.",
  "Backup data penting? Ekspor CSV rutin tiap akhir bulan, nggak ribet dan ada laporannya.",
];

function dailyTipDismissedToday() {
  const key = "ayana-tip-dismissed";
  const today = new Date().toDateString();
  return localStorage.getItem(key) === today;
}

function dismissDailyTipToday() {
  localStorage.setItem("ayana-tip-dismissed", new Date().toDateString());
}

function renderDailyTip() {
  const card = $("dailyTipCard");
  if (!card) return;
  if (dailyTipDismissedToday()) {
    card.innerHTML = "";
    return;
  }
  const dayIndex = Math.floor(Date.now() / 86400000) % DAILY_TIPS.length;
  const tip = DAILY_TIPS[dayIndex];
  card.innerHTML = `
    <div class="notif-banner daily-tip">
      <span class="notif-icon daily-tip-icon">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" width="18" height="18"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3v.5h6v-.5c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2Z"/></svg>
      </span>
      <span>${escapeHtml(tip)}</span>
      <button class="close-notif" id="closeDailyTipBtn">${ICON_CLOSE}</button>
    </div>`;
  $("closeDailyTipBtn").addEventListener("click", () => {
    dismissDailyTipToday();
    card.innerHTML = "";
  });
}

function renderReminder() {
  const list = subscriptions
    .map((sub) => ({ sub, info: statusInfo(sub) }))
    .filter(({ info }) => info.statusKey === "soon" || info.statusKey === "expired")
    .sort((a, b) => a.info.endDate - b.info.endDate);

  if (list.length === 0) {
    $("reminderBody").innerHTML = `<tr><td colspan="5" class="empty-state"><div class="empty-illustration"><svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="25" cy="18" rx="6" ry="15" transform="rotate(-14 25 18)"/><ellipse cx="39" cy="18" rx="6" ry="15" transform="rotate(14 39 18)"/><circle cx="32" cy="38" r="20"/><circle cx="25" cy="36" r="1.6" fill="currentColor"/><circle cx="39" cy="36" r="1.6" fill="currentColor"/><path d="M28 44q4 3 8 0"/></svg></div><p>Aman, belum ada yang perlu ditagih</p></td></tr>`;
    return;
  }

  $("reminderBody").innerHTML = list
    .map(
      ({ sub, info }) => `
      <tr>
        <td>${escapeHtml(sub.customer_name)}</td>
        <td>${escapeHtml(sub.app_name)}</td>
        <td>${formatDateTime(info.endDate)}</td>
        <td><span class="pill ${info.pill}">${info.remaining.text}</span></td>
        <td><span class="pill ${info.pill}">${info.label}</span></td>
      </tr>`
    )
    .join("");
}

// ===== Laporan bulanan =====
function renderReport() {
  const byMonth = new Map();
  subscriptions.forEach((sub) => {
    const d = new Date(sub.purchase_date + "T00:00:00");
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const label = d.toLocaleDateString("id-ID", { month: "long", year: "numeric" });
    if (!byMonth.has(key)) byMonth.set(key, { label, count: 0, total: 0 });
    const entry = byMonth.get(key);
    entry.count += 1;
    entry.total += Number(sub.price) || 0;
  });

  const rows = [...byMonth.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));

  if (rows.length === 0) {
    $("reportBody").innerHTML = `<tr><td colspan="3" class="empty-state"><div class="empty-illustration"><svg viewBox="0 0 64 64" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="25" cy="18" rx="6" ry="15" transform="rotate(-14 25 18)"/><ellipse cx="39" cy="18" rx="6" ry="15" transform="rotate(14 39 18)"/><circle cx="32" cy="38" r="20"/><circle cx="25" cy="36" r="1.6" fill="currentColor"/><circle cx="39" cy="36" r="1.6" fill="currentColor"/><path d="M28 44q4 3 8 0"/></svg></div><p>Belum ada transaksi buat dilaporin</p></td></tr>`;
    return;
  }

  $("reportBody").innerHTML = rows
    .map(
      ([, v]) => `
      <tr>
        <td>${escapeHtml(v.label)}</td>
        <td>${v.count}</td>
        <td>${rupiah(v.total)}</td>
      </tr>`
    )
    .join("");
}

// ===== Ekspor CSV =====
$("exportCsvBtn").addEventListener("click", () => {
  const rows = sortRows(getFilteredRows());
  if (rows.length === 0) return toast("Tidak ada data untuk diekspor");

  const header = ["Customer", "Aplikasi", "Harga", "Tanggal Mulai", "Jam Habis", "Tanggal Berakhir", "Sisa Waktu", "Status", "Kategori"];
  const lines = rows.map(({ sub, info }) => {
    const cells = [
      sub.customer_name,
      sub.app_name,
      sub.price,
      sub.purchase_date,
      sub.expire_time || "23:59",
      info.endDate.toISOString().slice(0, 10),
      info.remaining.text,
      info.label,
      sub.category,
    ];
    return cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",");
  });
  const csv = [header.join(","), ...lines].join("\n");
  const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `rekap-langganan-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
});

// ===== Impor CSV =====
// Nerima file CSV dengan kolom: Customer, Aplikasi, Harga, Tanggal Mulai
// (YYYY-MM-DD), lalu salah satu dari Durasi (hari) ATAU Tanggal Berakhir,
// dan Kategori (opsional). Header boleh beda-beda, dicocokkan tanpa peduli
// huruf besar/kecil dan beberapa nama alias yang umum.
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const clean = text.replace(/^﻿/, "");

  for (let i = 0; i < clean.length; i++) {
    const c = clean[i];
    if (inQuotes) {
      if (c === '"' && clean[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && clean[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim() !== ""));
}

const CATEGORY_LABEL_TO_VALUE = Object.fromEntries(
  Object.entries(CATEGORY_LABELS).map(([value, label]) => [label.toLowerCase(), value])
);

function findCol(headerRow, aliases) {
  const normalized = headerRow.map((h) => h.trim().toLowerCase());
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias);
    if (idx !== -1) return idx;
  }
  return -1;
}

function parseIndoOrIsoDate(value) {
  const v = value.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10);
  const d = new Date(v);
  if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return null;
}

$("importCsvBtn").addEventListener("click", () => $("importCsvInput").click());

$("importCsvInput").addEventListener("change", async () => {
  const file = $("importCsvInput").files[0];
  if (!file) return;
  $("importCsvInput").value = "";

  const text = await file.text();
  const rows = parseCsv(text);
  if (rows.length < 2) return toast("File CSV kosong atau formatnya nggak kebaca");

  const headerRow = rows[0];
  const idxCustomer = findCol(headerRow, ["customer", "nama", "nama customer"]);
  const idxApp = findCol(headerRow, ["aplikasi", "app", "nama aplikasi"]);
  const idxPrice = findCol(headerRow, ["harga", "price"]);
  const idxStart = findCol(headerRow, ["tanggal mulai", "purchase_date", "tanggal pembelian"]);
  const idxDuration = findCol(headerRow, ["durasi (hari)", "durasi", "duration_days"]);
  const idxEnd = findCol(headerRow, ["tanggal berakhir", "berakhir", "end_date"]);
  const idxExpireTime = findCol(headerRow, ["jam habis", "expire_time", "waktu habis"]);
  const idxCategory = findCol(headerRow, ["kategori", "category"]);

  if (idxCustomer === -1 || idxApp === -1 || idxPrice === -1 || idxStart === -1) {
    return toast("Kolom wajib nggak ketemu: minimal harus ada Customer, Aplikasi, Harga, Tanggal Mulai");
  }

  const toInsert = [];
  let skipped = 0;

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const customerName = (r[idxCustomer] || "").trim();
    const appName = (r[idxApp] || "").trim();
    const purchaseDate = parseIndoOrIsoDate(r[idxStart] || "");
    if (!customerName || !appName || !purchaseDate) {
      skipped++;
      continue;
    }

    let durationDays = 30;
    if (idxDuration !== -1 && r[idxDuration] && !isNaN(Number(r[idxDuration]))) {
      durationDays = Number(r[idxDuration]);
    } else if (idxEnd !== -1 && r[idxEnd]) {
      const endDate = parseIndoOrIsoDate(r[idxEnd]);
      if (endDate) {
        const diffDays = Math.round((new Date(endDate) - new Date(purchaseDate)) / (1000 * 60 * 60 * 24));
        if (diffDays > 0) durationDays = diffDays;
      }
    }

    let category = "normal";
    if (idxCategory !== -1 && r[idxCategory]) {
      const raw = r[idxCategory].trim().toLowerCase();
      category = CATEGORY_LABELS[raw] ? raw : CATEGORY_LABEL_TO_VALUE[raw] || "normal";
    }

    let expireTime = "23:59";
    if (idxExpireTime !== -1 && /^\d{1,2}:\d{2}$/.test((r[idxExpireTime] || "").trim())) {
      expireTime = r[idxExpireTime].trim();
    }

    toInsert.push({
      customer_name: customerName,
      app_name: appName,
      price: Number(String(r[idxPrice] || "0").replace(/[^\d.-]/g, "")) || 0,
      duration_days: durationDays,
      purchase_date: purchaseDate,
      expire_time: expireTime,
      category,
      notes: null,
      icon_data_url: null,
      ss_login_url: null,
      updated_at: new Date().toISOString(),
    });
  }

  if (toInsert.length === 0) return toast("Nggak ada baris valid buat diimpor");

  const importBtn = $("importCsvBtn");
  importBtn.disabled = true;
  importBtn.textContent = "Mengimpor...";

  const { error } = await supabaseClient.from("subscriptions").insert(toInsert);

  importBtn.disabled = false;
  importBtn.textContent = "Impor CSV";

  if (error) return toast("Gagal impor: " + error.message);

  toast(
    skipped > 0
      ? `${toInsert.length} data masuk, ${skipped} baris dilewati (data nggak lengkap)`
      : `${toInsert.length} data berhasil diimpor`,
    "success"
  );
  await loadSubscriptions();
  renderTable();
  renderStats();
  renderNotifBanner();
});

// ===== Sort kolom tabel =====
document.querySelectorAll("th.sortable").forEach((th) => {
  th.addEventListener("click", () => {
    const key = th.dataset.sort;
    if (sortKey === key) {
      sortDir *= -1;
    } else {
      sortKey = key;
      sortDir = 1;
    }
    document.querySelectorAll("th.sortable").forEach((h) => h.classList.remove("sort-asc", "sort-desc"));
    th.classList.add(sortDir === 1 ? "sort-asc" : "sort-desc");
    renderTable();
  });
});

$("searchInput").addEventListener("input", renderTable);
$("filterStatus").addEventListener("change", renderTable);
if ($("filterCategory")) $("filterCategory").addEventListener("change", renderTable);

// ===== Delegasi klik tabel (upload SS / lihat SS / edit / delete) =====
$("tableBody").addEventListener("click", async (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  const sub = subscriptions.find((s) => String(s.id) === String(id));
  if (!sub) return;

  if (action === "upload-ss") {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async () => {
      const file = input.files[0];
      if (!file) return;
      btn.disabled = true;
      try {
        const dataUrl = await fileToResizedDataUrl(file, 480, "image/jpeg", 0.7);
        const { error } = await supabaseClient
          .from("subscriptions")
          .update({ ss_login_url: dataUrl, updated_at: new Date().toISOString() })
          .eq("id", id);
        if (error) throw error;
        sub.ss_login_url = dataUrl;
        renderTable();
        toast("Screenshot tersimpan", "success");
      } catch (err) {
        toast("Gagal upload: " + err.message);
      }
      btn.disabled = false;
    };
    input.click();
  }

  if (action === "view-ss") {
    $("lightboxImg").src = sub.ss_login_url;
    $("lightbox").style.display = "flex";
  }

  if (action === "edit") openEditModal(sub);

  if (action === "delete") {
    const ok = await showConfirm({
      title: "Hapus langganan ini?",
      body: `${sub.customer_name} - ${sub.app_name} bakal dihapus permanen, nggak bisa dibalikin.`,
      confirmLabel: "Ya, Hapus",
    });
    if (!ok) return;
    const { error } = await supabaseClient.from("subscriptions").delete().eq("id", id);
    if (error) return toast("Gagal hapus: " + error.message);
    toast("Data dihapus", "success");
    loadSubscriptions();
  }
});

$("closeLightboxBtn").addEventListener("click", () => {
  $("lightbox").style.display = "none";
});
$("lightbox").addEventListener("click", (e) => {
  if (e.target.id === "lightbox") $("lightbox").style.display = "none";
});

// ===== Modal tambah / edit =====
const modal = $("orderModal");

function renderIconPreview(appName, manualDataUrl) {
  const src = manualDataUrl || resolveIconSrc({ app_name: appName, icon_data_url: null });
  $("iconPreview").innerHTML = `<img src="${src}" alt="Logo aplikasi" />`;
  if (!manualDataUrl) {
    applyFallbackChain($("iconPreview").querySelector("img"), appName);
  }
}

function openAddModal() {
  $("modalTitle").textContent = "Tambah Langganan";
  $("orderForm").reset();
  $("orderId").value = "";
  $("iconDataUrl").value = "";
  $("ssDataUrl").value = "";
  $("duration").value = 30;
  $("purchaseDate").value = new Date().toISOString().slice(0, 10);
  $("expireTime").value = "23:59";
  $("ssPreviewWrap").hidden = true;
  $("categoryCustomInput").hidden = true;
  $("categoryCustomInput").value = "";
  renderIconPreview("?");
  modal.style.display = "flex";
}

function openEditModal(sub) {
  $("modalTitle").textContent = "Edit Langganan";
  $("orderId").value = sub.id;
  $("customerName").value = sub.customer_name;
  $("appName").value = sub.app_name;
  $("price").value = sub.price;
  $("duration").value = sub.duration_days;
  $("purchaseDate").value = sub.purchase_date;
  $("expireTime").value = sub.expire_time || "23:59";
  $("categoryCustomInput").hidden = true;
  $("categoryCustomInput").value = "";
  const categorySelect = $("category");
  const catValue = sub.category || "normal";
  if (!categorySelect.querySelector(`option[value="${catValue}"]`)) {
    const opt = document.createElement("option");
    opt.value = catValue;
    opt.textContent = categoryLabel(catValue);
    categorySelect.insertBefore(opt, categorySelect.querySelector('option[value="__custom__"]'));
  }
  categorySelect.value = catValue;
  $("notes").value = sub.notes || "";
  $("iconDataUrl").value = sub.icon_data_url || "";
  $("ssDataUrl").value = sub.ss_login_url || "";
  renderIconPreview(sub.app_name, sub.icon_data_url);
  if (sub.ss_login_url) {
    $("ssPreviewImg").src = sub.ss_login_url;
    $("ssPreviewWrap").hidden = false;
  } else {
    $("ssPreviewWrap").hidden = true;
  }
  modal.style.display = "flex";
}

function closeModal() {
  modal.style.display = "none";
}

$("category").addEventListener("change", () => {
  if ($("category").value === "__custom__") {
    $("categoryCustomInput").hidden = false;
    $("categoryCustomInput").focus();
  } else {
    $("categoryCustomInput").hidden = true;
  }
});

async function commitCustomCategory() {
  const label = $("categoryCustomInput").value.trim();
  if (!label) {
    $("category").value = "normal";
    $("categoryCustomInput").hidden = true;
    return;
  }
  const value = await addCustomCategory(label);
  $("category").value = value;
  $("categoryCustomInput").hidden = true;
}

$("categoryCustomInput").addEventListener("blur", commitCustomCategory);
$("categoryCustomInput").addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    commitCustomCategory();
  }
});

$("openAddBtn").addEventListener("click", openAddModal);
$("cancelModalBtn").addEventListener("click", closeModal);
modal.addEventListener("click", (e) => {
  if (e.target === modal) closeModal();
});

$("appName").addEventListener("input", () => {
  if (!$("iconDataUrl").value) renderIconPreview($("appName").value || "?");
});

$("iconAutoBtn").addEventListener("click", () => {
  $("iconDataUrl").value = "";
  renderIconPreview($("appName").value || "?");
});

$("iconUpload").addEventListener("change", async () => {
  const file = $("iconUpload").files[0];
  if (!file) return;
  try {
    const dataUrl = await fileToResizedDataUrl(file, 128, "image/png", 0.9);
    $("iconDataUrl").value = dataUrl;
    renderIconPreview(dataUrl);
  } catch (err) {
    toast("Gagal upload logo: " + err.message);
  }
});

$("ssUpload").addEventListener("change", async () => {
  const file = $("ssUpload").files[0];
  if (!file) return;
  try {
    const dataUrl = await fileToResizedDataUrl(file, 480, "image/jpeg", 0.7);
    $("ssDataUrl").value = dataUrl;
    $("ssPreviewImg").src = dataUrl;
    $("ssPreviewWrap").hidden = false;
  } catch (err) {
    toast("Gagal upload screenshot: " + err.message);
  }
});

$("ssRemoveBtn").addEventListener("click", () => {
  $("ssDataUrl").value = "";
  $("ssUpload").value = "";
  $("ssPreviewWrap").hidden = true;
});

$("orderForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const saveBtn = $("saveOrderBtn");
  saveBtn.disabled = true;
  saveBtn.textContent = "Menyimpan...";

  const payload = {
    customer_name: $("customerName").value.trim(),
    app_name: $("appName").value.trim(),
    price: Number($("price").value) || 0,
    duration_days: Number($("duration").value) || 30,
    purchase_date: $("purchaseDate").value,
    expire_time: $("expireTime").value || "23:59",
    category: $("category").value,
    notes: $("notes").value.trim() || null,
    icon_data_url: $("iconDataUrl").value || null,
    ss_login_url: $("ssDataUrl").value || null,
    updated_at: new Date().toISOString(),
  };

  const id = $("orderId").value;
  let error;
  if (id) {
    ({ error } = await supabaseClient.from("subscriptions").update(payload).eq("id", id));
  } else {
    ({ error } = await supabaseClient.from("subscriptions").insert(payload));
  }

  saveBtn.disabled = false;
  saveBtn.textContent = "Simpan";

  if (error) return toast("Gagal simpan: " + error.message);
  toast(id ? "Perubahan disimpan" : "Langganan ditambahkan", "success");
  closeModal();
  loadSubscriptions();
});

// ===== Pengaturan: nama situs =====
$("saveSiteNameBtn").addEventListener("click", async () => {
  const newName = $("siteNameInput").value.trim();
  if (!newName) return;
  const { error } = await supabaseClient
    .from("settings")
    .update({ site_name: newName, updated_at: new Date().toISOString() })
    .eq("id", 1);
  const msg = $("siteNameMsg");
  if (error) {
    msg.style.color = "var(--red)";
    msg.textContent = "Gagal simpan: " + error.message;
    return;
  }
  siteName = newName;
  $("sidebarSiteName").textContent = newName;
  $("pageTitle").textContent = `Dashboard - ${newName}`;
  msg.style.color = "var(--green)";
  msg.textContent = "Nama toko disimpan";
  setTimeout(() => (msg.textContent = ""), 2500);
});

// ===== Pengaturan: ganti password (lewat Supabase Auth, reauth dulu) =====
$("savePasswordBtn").addEventListener("click", async () => {
  const oldPass = $("oldPassword").value;
  const newPass = $("newPassword").value;
  const msg = $("passwordMsg");
  msg.style.color = "var(--red)";

  if (!oldPass || !newPass) {
    msg.textContent = "Isi password lama dan baru dulu ya.";
    return;
  }
  if (newPass.length < 6) {
    msg.textContent = "Password baru minimal 6 karakter.";
    return;
  }

  const { error: reauthError } = await supabaseClient.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: oldPass,
  });
  if (reauthError) {
    msg.textContent = "Password lama salah.";
    return;
  }

  const { error } = await supabaseClient.auth.updateUser({ password: newPass });
  if (error) {
    msg.textContent = "Gagal ganti password: " + error.message;
    return;
  }
  msg.style.color = "var(--green)";
  msg.textContent = "Password berhasil diganti";
  $("oldPassword").value = "";
  $("newPassword").value = "";
});

// ===== Pengaturan: tema warna =====
document.querySelectorAll('input[name="themeSelect"]').forEach((radio) => {
  radio.addEventListener("change", async () => {
    if (!radio.checked) return;
    const theme = radio.value;
    applyTheme(theme);
    const { error } = await supabaseClient
      .from("settings")
      .update({ theme, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      toast("Gagal simpan tema: " + error.message);
      return;
    }
    toast("Tema disimpan", "success");
  });
});

// ===== Pengaturan: mode glass =====
const glassToggleEl = $("glassToggle");
if (glassToggleEl) {
  glassToggleEl.addEventListener("change", async () => {
    const enabled = glassToggleEl.checked;
    applyGlass(enabled);
    const { error } = await supabaseClient
      .from("settings")
      .update({ glass_enabled: enabled, updated_at: new Date().toISOString() })
      .eq("id", 1);
    if (error) {
      toast("Gagal simpan mode glass: " + error.message);
      return;
    }
    toast(enabled ? "Mode glass aktif" : "Mode glass dimatikan", "success");
  });
}

// ===== Pengaturan: instal ke perangkat =====
const installNowBtn = $("installNowBtn");
if (installNowBtn && window.AyanaInstall) {
  installNowBtn.addEventListener("click", async () => {
    const msg = $("installMsg");
    const result = await window.AyanaInstall.promptNow();
    msg.style.color = "var(--green)";
    if (result === "installed") {
      msg.textContent = "Ayana Market sudah terpasang di perangkat ini.";
    } else if (result === "prompted") {
      msg.textContent = "Ikuti kotak dialog yang muncul untuk menyelesaikan instalasi.";
    } else if (result === "ios") {
      msg.textContent = "Tekan tombol Bagikan di Safari, lalu pilih \"Tambah ke Layar Utama\".";
    } else {
      msg.style.color = "var(--red)";
      msg.textContent =
        "Browser ini belum menawarkan instalasi otomatis. Pakai langkah manual di bawah ya.";
    }
  });
}

// ===== Pengaturan: notifikasi =====
$("enableNotifBtn").addEventListener("click", async () => {
  const msg = $("notifMsg");
  if (!("Notification" in window)) {
    msg.style.color = "var(--red)";
    msg.textContent = "Browser ini tidak mendukung notifikasi.";
    return;
  }
  const permission = await Notification.requestPermission();
  if (permission === "granted") {
    msg.style.color = "var(--green)";
    msg.textContent = "Notifikasi aktif. Kamu akan diberi tahu saat ada langganan hampir/sudah habis selama dashboard ini dibuka.";
  } else {
    msg.style.color = "var(--red)";
    msg.textContent = "Izin notifikasi ditolak. Aktifkan lagi lewat pengaturan browser kalau berubah pikiran.";
  }
});

function updateNotifSettingLabel() {
  const msg = $("notifMsg");
  if (!("Notification" in window)) return;
  if (Notification.permission === "granted") {
    msg.style.color = "var(--green)";
    msg.textContent = "Notifikasi sudah aktif.";
  }
}

// Kirim notifikasi OS (lewat service worker) untuk langganan yang hampir/sudah
// habis, maksimal satu kali per langganan per hari supaya tidak spam.
async function checkAndNotify() {
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (!("serviceWorker" in navigator)) return;

  const today = new Date().toISOString().slice(0, 10);
  const sentKey = "ayana-notified-" + today;
  const sentIds = new Set(JSON.parse(localStorage.getItem(sentKey) || "[]"));

  const toNotify = subscriptions.filter((sub) => {
    const info = statusInfo(sub);
    return (info.statusKey === "soon" || info.statusKey === "expired") && !sentIds.has(sub.id);
  });
  if (toNotify.length === 0) return;

  const reg = await navigator.serviceWorker.ready;
  toNotify.slice(0, 5).forEach((sub) => {
    const info = statusInfo(sub);
    reg.active?.postMessage({
      type: "SHOW_NOTIFICATION",
      payload: {
        title: `${sub.app_name} - ${info.label}`,
        body: `${sub.customer_name}: sisa waktu ${info.remaining.text}`,
        tag: "ayana-" + sub.id,
      },
    });
    sentIds.add(sub.id);
  });
  localStorage.setItem(sentKey, JSON.stringify([...sentIds]));
}

// ===== Service worker (PWA) =====
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  });
}

// ===== Init =====
(async function init() {
  const ok = await checkSession();
  if (!ok) return;
  updateNotifSettingLabel();
  await loadSettings();
  await loadSubscriptions();
  tickClock();
  setInterval(tickClock, 1000);
  // Refresh tampilan tiap menit biar sisa waktu & status ke-update otomatis
  setInterval(() => {
    renderTable();
    renderStats();
    renderNotifBanner();
    checkAndNotify();
  }, 60 * 1000);
})();
