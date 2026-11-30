// Maskot kelinci chibi: SVG asli (bukan aset dari situs lain, biar aman dari
// hak cipta dan biar warnanya otomatis ikut tema yang dipilih admin), dibuat
// gede dan detail (pita, telapak tangan, mata berkilau ganda) biar keliatan
// niat, bukan asal gambar kecil. Matanya ngikutin kursor/sentuhan, bisa
// digeser ke posisi manapun (posisinya diingat), dan kalau dipencet dia
// mantul-mantul kegirangan sambil ngeluarin hati-hati kecil beterbangan.

(function () {
  const root = document.getElementById("mascot");
  if (!root) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const POS_KEY = "ayana-mascot-pos";

  root.innerHTML = `
    <div class="mascot-stage">
      <svg class="mascot-sparkles" viewBox="0 0 220 220" aria-hidden="true"></svg>
      <svg class="mascot-figure" viewBox="0 0 220 220" aria-hidden="true">
        <defs>
          <radialGradient id="mascotShade" cx="33%" cy="26%" r="78%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="mascotEarInner" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--pink-500)"/>
            <stop offset="100%" stop-color="var(--pink-300)"/>
          </linearGradient>
          <radialGradient id="mascotBodyShine" cx="50%" cy="100%" r="70%">
            <stop offset="0%" stop-color="#000000" stop-opacity="0.08"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
          </radialGradient>
        </defs>

        <ellipse class="mascot-shadow" cx="110" cy="200" rx="46" ry="8" fill="#000" opacity="0.12"/>

        <g class="mascot-bob">
          <!-- telinga -->
          <g class="mascot-ear mascot-ear-left">
            <ellipse cx="78" cy="48" rx="18" ry="42" fill="var(--pink-200)" transform="rotate(-14 78 48)"/>
            <ellipse cx="78" cy="54" rx="9" ry="28" fill="url(#mascotEarInner)" opacity="0.55" transform="rotate(-14 78 54)"/>
          </g>
          <g class="mascot-ear mascot-ear-right">
            <ellipse cx="142" cy="48" rx="18" ry="42" fill="var(--pink-200)" transform="rotate(14 142 48)"/>
            <ellipse cx="142" cy="54" rx="9" ry="28" fill="url(#mascotEarInner)" opacity="0.55" transform="rotate(14 142 54)"/>
          </g>

          <!-- pita -->
          <g class="mascot-bow" transform="translate(110 70)">
            <path d="M0 0 L-16 -11 L-18 7 Z" fill="var(--pink-500)"/>
            <path d="M0 0 L16 -11 L18 7 Z" fill="var(--pink-500)"/>
            <circle cx="0" cy="0" r="5.5" fill="var(--pink-700)"/>
          </g>

          <!-- badan/kepala -->
          <circle cx="110" cy="130" r="66" fill="var(--pink-300)"/>
          <circle cx="110" cy="130" r="66" fill="url(#mascotBodyShine)"/>
          <circle cx="110" cy="130" r="66" fill="url(#mascotShade)"/>

          <!-- telapak tangan -->
          <ellipse class="mascot-paw mascot-paw-left" cx="60" cy="168" rx="14" ry="11" fill="var(--pink-100)"/>
          <ellipse class="mascot-paw mascot-paw-right" cx="160" cy="168" rx="14" ry="11" fill="var(--pink-100)"/>

          <!-- pipi blush -->
          <ellipse cx="78" cy="148" rx="13" ry="8.5" fill="var(--pink-500)" opacity="0.45"/>
          <ellipse cx="142" cy="148" rx="13" ry="8.5" fill="var(--pink-500)" opacity="0.45"/>

          <!-- mata -->
          <g class="mascot-eye" data-eye="left">
            <ellipse cx="88" cy="122" rx="12" ry="14" fill="#3a2234"/>
            <circle class="mascot-pupil" cx="88" cy="122" r="4.6" fill="#fff"/>
            <circle cx="84" cy="116" r="3.2" fill="#fff" opacity="0.95"/>
            <circle cx="91" cy="128" r="1.6" fill="#fff" opacity="0.7"/>
          </g>
          <g class="mascot-eye" data-eye="right">
            <ellipse cx="132" cy="122" rx="12" ry="14" fill="#3a2234"/>
            <circle class="mascot-pupil" cx="132" cy="122" r="4.6" fill="#fff"/>
            <circle cx="128" cy="116" r="3.2" fill="#fff" opacity="0.95"/>
            <circle cx="135" cy="128" r="1.6" fill="#fff" opacity="0.7"/>
          </g>

          <!-- kelopak mata merem (buat mood malu/shy) -->
          <path class="mascot-eyelid mascot-eyelid-left" d="M78 122q10 -7 20 0" stroke="#3a2234" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path class="mascot-eyelid mascot-eyelid-right" d="M122 122q10 -7 20 0" stroke="#3a2234" stroke-width="3" fill="none" stroke-linecap="round"/>

          <!-- air mata (buat mood sedih) -->
          <path class="mascot-tear mascot-tear-left" d="M84 134q-4 7 0 12q4 3 7 0q4-5 0-12q-3-4-7 0Z" fill="#8ec9f2"/>
          <path class="mascot-tear mascot-tear-right" d="M128 134q-4 7 0 12q4 3 7 0q4-5 0-12q-3-4-7 0Z" fill="#8ec9f2"/>

          <!-- hidung + mulut -->
          <ellipse cx="110" cy="138" rx="3.2" ry="2.4" fill="#d1537a"/>
          <path class="mascot-mouth mascot-mouth-happy" d="M100 144q10 9 20 0" stroke="#3a2234" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path class="mascot-mouth mascot-mouth-sad" d="M100 150q10 -8 20 0" stroke="#3a2234" stroke-width="3" fill="none" stroke-linecap="round"/>
        </g>
      </svg>
    </div>
  `;

  const stage = root.querySelector(".mascot-stage");
  const eyes = root.querySelectorAll(".mascot-eye");
  const sparkleLayer = root.querySelector(".mascot-sparkles");

  eyes.forEach((eye) => {
    const pupil = eye.querySelector(".mascot-pupil");
    pupil.dataset.baseX = pupil.getAttribute("cx");
    pupil.dataset.baseY = pupil.getAttribute("cy");
  });

  function trackPointer(clientX, clientY) {
    eyes.forEach((eye) => {
      const pupil = eye.querySelector(".mascot-pupil");
      const rect = eye.querySelector("circle").getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const angle = Math.atan2(dy, dx);
      const dist = Math.min(3.2, Math.hypot(dx, dy) / 40);
      const baseX = Number(pupil.dataset.baseX);
      const baseY = Number(pupil.dataset.baseY);
      pupil.setAttribute("cx", baseX + Math.cos(angle) * dist);
      pupil.setAttribute("cy", baseY + Math.sin(angle) * dist);
    });
  }

  if (!reduceMotion) {
    window.addEventListener("mousemove", (e) => trackPointer(e.clientX, e.clientY), { passive: true });
    window.addEventListener(
      "touchmove",
      (e) => {
        if (e.touches[0]) trackPointer(e.touches[0].clientX, e.touches[0].clientY);
      },
      { passive: true }
    );
  }

  // ---- Reaksi kalau dipencet/disentuh: mantul + kilauan kecil ----
  const HEART_PATH = "M0 2.4C-2.6-1 -8-1 -8 3.6C-8 7.6 -2.4 11 0 13.2C2.4 11 8 7.6 8 3.6C8 -1 2.6-1 0 2.4Z";

  function burstSparkles() {
    const colors = ["var(--pink-300)", "var(--pink-500)", "#fff"];
    for (let i = 0; i < 8; i++) {
      const s = document.createElementNS("http://www.w3.org/2000/svg", "path");
      const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const dist = 70 + Math.random() * 28;
      const scale = 0.7 + Math.random() * 0.7;
      s.setAttribute("d", HEART_PATH);
      s.setAttribute("fill", colors[i % colors.length]);
      s.style.setProperty("--tx", `${Math.cos(angle) * dist}px`);
      s.style.setProperty("--ty", `${Math.sin(angle) * dist}px`);
      s.style.setProperty("--s", scale.toFixed(2));
      s.classList.add("mascot-spark");
      sparkleLayer.appendChild(s);
      s.addEventListener("animationend", () => s.remove());
    }
  }

  function react() {
    if (root.classList.contains("mascot-poked")) return;
    root.classList.add("mascot-poked");
    const shy = Math.random() < 0.35;
    if (shy) root.classList.add("mascot-shy");
    if (!reduceMotion) burstSparkles();
    setTimeout(() => {
      root.classList.remove("mascot-poked");
      root.classList.remove("mascot-shy");
    }, 650);
  }

  // ---- Mood (ikut kondisi data, bukan cuma reaksi sentuhan) ----
  // "sad": ada langganan yang kelewat jatuh tempo belum ditagih (mata sembab +
  // air mata). "idle": aman, default senyum biasa.
  function setMood(mood) {
    root.dataset.mood = mood === "sad" ? "sad" : "idle";
  }

  window.AyanaMascot = { setMood, react };

  // ---- Bisa digeser (drag) ke posisi mana saja, posisi diingat ----
  function applyStoredPosition() {
    try {
      const raw = localStorage.getItem(POS_KEY);
      if (!raw) return;
      const { right, bottom } = JSON.parse(raw);
      if (typeof right === "number" && typeof bottom === "number") {
        root.style.right = right + "px";
        root.style.bottom = bottom + "px";
        root.style.left = "auto";
        root.style.top = "auto";
      }
    } catch (_) {}
  }
  applyStoredPosition();

  let dragging = false;
  let moved = false;
  let startX = 0, startY = 0, startRight = 0, startBottom = 0;

  function currentOffsets() {
    const rect = root.getBoundingClientRect();
    return {
      right: window.innerWidth - rect.right,
      bottom: window.innerHeight - rect.bottom,
    };
  }

  function onPointerDown(e) {
    dragging = true;
    moved = false;
    const point = e.touches ? e.touches[0] : e;
    startX = point.clientX;
    startY = point.clientY;
    const offsets = currentOffsets();
    startRight = offsets.right;
    startBottom = offsets.bottom;
    root.classList.add("mascot-dragging");
  }

  function onPointerMove(e) {
    if (!dragging) return;
    const point = e.touches ? e.touches[0] : e;
    const dx = point.clientX - startX;
    const dy = point.clientY - startY;
    if (Math.hypot(dx, dy) > 6) moved = true;
    if (!moved) return;
    const newRight = Math.min(
      Math.max(startRight - dx, 4),
      window.innerWidth - root.offsetWidth - 4
    );
    const newBottom = Math.min(
      Math.max(startBottom - dy, 4),
      window.innerHeight - root.offsetHeight - 4
    );
    root.style.right = newRight + "px";
    root.style.bottom = newBottom + "px";
    root.style.left = "auto";
    root.style.top = "auto";
  }

  function onPointerUp() {
    if (!dragging) return;
    dragging = false;
    root.classList.remove("mascot-dragging");
    if (moved) {
      const offsets = currentOffsets();
      localStorage.setItem(POS_KEY, JSON.stringify(offsets));
    } else {
      react();
    }
  }

  stage.addEventListener("mousedown", onPointerDown);
  window.addEventListener("mousemove", onPointerMove);
  window.addEventListener("mouseup", onPointerUp);
  stage.addEventListener(
    "touchstart",
    (e) => {
      onPointerDown(e);
    },
    { passive: true }
  );
  window.addEventListener(
    "touchmove",
    (e) => {
      onPointerMove(e);
    },
    { passive: true }
  );
  window.addEventListener("touchend", onPointerUp);
})();
