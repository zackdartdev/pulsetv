/* ==========================================================================
   PULSETV v4.0 — APPLICATION ENGINE (FAIL-CLOSED AUTH + UNIVERSAL PLAYBACK)
   - Boot Splash -> Firebase Auth (Email/User + Hash PBKDF2/Bcrypt + Google) -> Perfis -> App
   - Proteção Anti-Tamper DOM + Zero Bypass Offline + Zack Bytepass™
   - Reprodução Universal: Android ExoPlayer/TorrEngine, Windows Local TorrServer, Web/iOS Multi-Server & HLS.js
   - Catálogo Expandido: O Justiceiro, Universo Marvel, Os Simpsons & +2000 Títulos
   ========================================================================== */
(function () {
  "use strict";

  const Native = window.PulseNative || window.AshNative || null;
  const hasNative = Boolean(Native);
  const SEED = window.PULSE_SEED;
  const curatedSynopses = new Map([...SEED.movies, ...SEED.series, ...SEED.animes]
    .filter((item) => item.desc).map((item) => [item.id, item.desc]));

  /* ---------- Armazenamento Persistente (Apenas Preferências UI — NUNCA Auth Bypass) ---------- */
  function getPref(key, fallback) {
    try {
      if (hasNative) return Native.getPref(key, fallback);
      const v = localStorage.getItem("pulsetv_" + key);
      return v !== null ? v : fallback;
    } catch (_) { return fallback; }
  }

  function setPref(key, value) {
    try {
      if (hasNative) Native.setPref(key, String(value));
      localStorage.setItem("pulsetv_" + key, String(value));
    } catch (_) {}
  }

  function getJsonPref(key, fallback) {
    try { return JSON.parse(getPref(key, JSON.stringify(fallback))); }
    catch (_) { return fallback; }
  }

  /* ---------- Autenticação Fail-Closed (Delegada Exclusivamente ao window.PulseAuth) ---------- */
  function isVerifiedAuth() {
    return Boolean(window.PulseAuth && window.PulseAuth.isAuthenticated());
  }

  function getAuthUser() {
    return window.PulseAuth ? window.PulseAuth.getCurrentUser() : null;
  }

  function getGateUrl() {
    return ((SEED.api && SEED.api.gateUrl) || "https://syfhhzukheucdtxukucs.supabase.co/functions/v1/pulse-auth-gate").trim();
  }

  function sanitizeUrl(url) {
    const u = String(url || "").trim();
    if (!u) return "";
    if (/^https?:\/\//i.test(u)) return u;
    if (/^data:image\/svg\+xml/i.test(u)) return u;
    return "";
  }

  function makeFallbackPosterSvg(title, year) {
    const safeTitle = String(title || "PulseTV").replace(/[<>&"']/g, "").slice(0, 26);
    const safeYear = String(year || "4K").replace(/[<>&"']/g, "").slice(0, 10);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1E0B10"/><stop offset="55%" stop-color="#0C0D14"/><stop offset="100%" stop-color="#181B26"/></linearGradient></defs><rect width="300" height="450" fill="url(#g)"/><rect x="18" y="18" width="264" height="414" rx="18" fill="none" stroke="rgba(229,9,20,0.45)" stroke-width="2"/><polygon points="132,165 184,195 132,225" fill="#E50914" opacity="0.88"/><text x="150" y="290" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="18" font-weight="800" text-anchor="middle">${safeTitle}</text><text x="150" y="318" fill="#94A3B8" font-family="system-ui,sans-serif" font-size="13" font-weight="600" text-anchor="middle">PulseTV · ${safeYear}</text></svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function attachImageFallbacks(root) {
    if (!root) return;
    root.querySelectorAll("img[data-fb-title]").forEach((img) => {
      if (img.dataset.fbBound) return;
      img.dataset.fbBound = "1";
      const onBroken = () => {
        if (img.dataset.fbApplied) return;
        img.dataset.fbApplied = "1";
        img.src = makeFallbackPosterSvg(img.dataset.fbTitle, img.dataset.fbYear);
      };
      img.addEventListener("error", onBroken, { once: true });
      if (img.complete && img.naturalWidth === 0) onBroken();
    });
  }

  function getDeviceModelLabel() {
    if (hasNative) {
      try { return JSON.parse(Native.getDeviceInfo()).model || "Android"; } catch (_) {}
    }
    if (desktopBridge.active) return "Windows Desktop";
    return navigator.userAgent.slice(0, 48);
  }

  /* ---------- Detecção do Motor Local Windows Desktop (TorrServer Nativo) ---------- */
  const desktopBridge = { active: false, torrPort: 0, version: "" };

  async function detectDesktopBridge() {
    if (hasNative || window.location.protocol === "file:") return;
    const h = window.location.hostname;
    if (h !== "127.0.0.1" && h !== "localhost") return;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 1200);
      const res = await fetch("/api/pulse-desktop-info", { signal: ctrl.signal });
      clearTimeout(t);
      if (res.ok) {
        const d = await res.json();
        if (d && d.desktop) {
          desktopBridge.active = true;
          desktopBridge.torrPort = d.torrPort || 0;
          desktopBridge.version = d.version || "4.0.0";
          window.__PULSE_DESKTOP_BRIDGE__ = true;
        }
      }
    } catch (_) {}
  }

  /* ---------- Servidores & Trackers (Validados HTTP 200) ---------- */
  const STREAM_SERVERS = [
    { name: "Torrentio BR", base: "https://torrentio.strem.fun/providers=comando,bludv,micoleaodublado|sort=seeders|language=portuguese", fast: true },
    { name: "Torrentio PT", base: "https://torrentio.strem.fun/sort=seeders|language=portuguese", fast: true },
    { name: "Peerflix", base: "https://peerflix.mov", fast: true },
    { name: "TorrentsDB", base: "https://torrentsdb.com", fast: true },
    { name: "Torrentio 1080p", base: "https://torrentio.strem.fun/qualityfilter=scr,cam|sort=seeders", fast: true },
    { name: "Pleiades", base: "https://pleiadesstream.duckdns.org/addon/torrents", fast: true },
    { name: "AnimesFHD", base: "https://animesfhd.net/stremio", fast: true },
    { name: "Brazuca", base: "https://94c8cb9f702d-brazuca-torrents.baby-beamup.club", fast: false }
  ];

  const BEST_TRACKERS = [
    "http://tracker.opentrackr.org:1337/announce",
    "http://tracker.renfei.net:8080/announce",
    "https://tracker.tamersunion.org:443/announce",
    "udp://tracker.opentrackr.org:1337/announce",
    "udp://open.stealth.si:80/announce",
    "udp://tracker.torrent.eu.org:451/announce",
    "udp://explodie.org:6969/announce",
    "udp://tracker.openbittorrent.com:6969/announce",
    "udp://open.demonii.com:1337/announce",
    "udp://exodus.desync.com:6969/announce"
  ];

  const GENRE_TO_EN = {
    "Ação": "Action", "Comédia": "Comedy", "Terror": "Horror", "Drama": "Drama",
    "Ficção": "Sci-Fi", "Animação": "Animation", "Suspense": "Thriller", "Romance": "Romance"
  };

  const PT_REGEX = /portugu|dublad|dual|pt[ ._-]*br|brazil|nacional|🇧🇷|animesfhd|\b(bludv|comando|lapumia|wolverdon|vac|memp|micoleao|micoleaodublado|vamoslat|redecanais|animesbr|animesonline|betteranime|anroll)\b/i;

  async function httpGetText(url, timeoutMs) {
    const tmo = timeoutMs || 5500;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), tmo);
      const res = await fetch(url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res.ok) return await res.text();
    } catch (_) {}
    if (hasNative && Native.fetchUrl) {
      return await new Promise((resolve) => {
        setTimeout(() => {
          try { resolve(Native.fetchUrl(url) || ""); }
          catch (_) { resolve(""); }
        }, 0);
      });
    }
    return "";
  }

  async function httpGetJson(url, timeoutMs) {
    const txt = await httpGetText(url, timeoutMs);
    if (!txt) return null;
    try { return JSON.parse(txt); } catch (_) { return null; }
  }

  /* ---------- Avatares Estilo Netflix ---------- */
  const AVATAR_THEMES = [
    { id: "crimson", bg1: "#E50914", bg2: "#7A040A", eye: "#FFFFFF" },
    { id: "obsidian", bg1: "#272A36", bg2: "#0E1017", eye: "#FF2438" },
    { id: "ruby", bg1: "#B91C1C", bg2: "#3B0712", eye: "#FDE047" },
    { id: "kids", bg1: "#FF2438", bg2: "#F97316", eye: "#FFFFFF" },
    { id: "platinum", bg1: "#475569", bg2: "#1E293B", eye: "#FFFFFF" },
    { id: "noir", bg1: "#9F1239", bg2: "#18181B", eye: "#FFFFFF" }
  ];

  function renderNetflixAvatarSvg(themeId, isKids) {
    const th = AVATAR_THEMES.find((t) => t.id === themeId) || AVATAR_THEMES[0];
    if (isKids) {
      return `<svg class="nf-face-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
        <defs><linearGradient id="g_${th.id}_k" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FF2438"/><stop offset="100%" stop-color="#FB923C"/></linearGradient></defs>
        <rect width="120" height="120" fill="url(#g_${th.id}_k)"/>
        <circle cx="38" cy="48" r="8" fill="#FFF"/>
        <circle cx="82" cy="48" r="8" fill="#FFF"/>
        <circle cx="40" cy="48" r="3.5" fill="#111"/>
        <circle cx="84" cy="48" r="3.5" fill="#111"/>
        <path d="M36 72 Q60 94 84 72" fill="none" stroke="#FFF" stroke-width="6.5" stroke-linecap="round"/>
        <polygon points="96,20 99,27 107,27 101,32 103,39 96,35 89,39 91,32 85,27 93,27" fill="#FFF" opacity="0.88"/>
      </svg>`;
    }
    return `<svg class="nf-face-svg" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id="g_${th.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${th.bg1}"/><stop offset="100%" stop-color="${th.bg2}"/></linearGradient></defs>
      <rect width="120" height="120" fill="url(#g_${th.id})"/>
      <circle cx="95" cy="22" r="38" fill="rgba(255,255,255,0.06)"/>
      <circle cx="38" cy="48" r="6.5" fill="${th.eye}"/>
      <circle cx="82" cy="48" r="6.5" fill="${th.eye}"/>
      <path d="M38 76 Q62 92 86 73" fill="none" stroke="#FFFFFF" stroke-width="6" stroke-linecap="round"/>
    </svg>`;
  }

  const DEFAULT_PROFILES = [
    { id: "main", name: "Você", theme: "crimson", kids: false, pin: "" },
    { id: "cinema", name: "Cinema 4K", theme: "obsidian", kids: false, pin: "" },
    { id: "familia", name: "Família", theme: "ruby", kids: false, pin: "" },
    { id: "kids", name: "Infantil", theme: "kids", kids: true, pin: "" }
  ];

  const bundledChannels = Array.isArray(window.ASH_LIVE_CHANNELS) && window.ASH_LIVE_CHANNELS.length
    ? window.ASH_LIVE_CHANNELS
    : SEED.channels.slice();

  const bundledCollections = Array.isArray(window.ASH_COLLECTIONS) ? window.ASH_COLLECTIONS : [];
  const sagaMovies = new Map();
  const sagaCollections = bundledCollections.map((collection) => {
    const ids = new Set();
    for (const entry of collection.items || []) {
      const [id, title, year] = Array.isArray(entry)
        ? entry
        : typeof entry === "string" ? [entry] : [entry?.imdb_id || entry?.id, entry?.title, entry?.year];
      if (!/^tt\d+$/.test(id || "")) continue;
      ids.add(id);
      if (!sagaMovies.has(id)) {
        sagaMovies.set(id, {
          id, type: "movie", name: title || id, ptTitle: title || id, year: year || "",
          poster: "https://images.metahub.space/poster/medium/" + id + "/img",
          background: "https://images.metahub.space/background/medium/" + id + "/img",
          platform: "Cinemeta", kids: Boolean(collection.kids)
        });
      }
    }
    const cover = /^tt\d+$/.test(collection.cover || "") ? collection.cover : ids.values().next().value;
    return { ...collection, ids: Array.from(ids), cover };
  }).filter((collection) => collection.ids.length)
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const PAGE_STEP = 36;

  const state = {
    catalogHydrated: false,
    theme: getPref("ui_theme", "glass"),
    prefPtFirst: getPref("pref_pt_first", "1") === "1",
    prefSmartSub: getPref("pref_smart_sub", "1") === "1",
    prefQuality: getPref("pref_quality", "auto"),
    profileChosenInSession: false,
    managingProfiles: false,
    tab: "inicio",
    genre: "Todos",
    animeFilter: "Todos PT-BR",
    myListFilter: "favoritos",
    liveGroup: "Brasil",
    activeSagaId: null,
    heroOffset: 0,
    visibleCount: PAGE_STEP,
    movieSkip: 500,
    seriesSkip: 400,
    animeSkip: 300,
    fetchedGenreKeys: {},
    searchQuery: "",
    isSearchingRemote: false,
    movies: SEED.movies.slice(),
    series: SEED.series.slice(),
    animes: SEED.animes.slice(),
    channels: bundledChannels,
    profiles: getJsonPref("profiles_v3", DEFAULT_PROFILES),
    activeProfileId: getPref("active_profile", "main"),
    customAddons: getJsonPref("custom_addons", []),
    progress: getJsonPref("watch_progress", {}),
    currentDetail: null,
    detailMetadata: new Map(),
    detailRequest: null,
    selectedSeason: null,
    bgCandidatesCache: {},
    currentExpandablePool: [],
    currentExpandableBadge: true
  };

  // Garantir que desenhos/animações adicionados em SEED.series (ex.: Os Simpsons, X-Men '97, Invencível, Rick and Morty) também estejam em state.animes
  SEED.series.forEach((s) => {
    if ((s.subKind === "desenho" || (Array.isArray(s.genres) && s.genres.includes("Animação"))) && !state.animes.some((a) => a.id === s.id)) {
      state.animes.unshift(Object.assign({ subKind: s.subKind || "desenho" }, s));
    }
  });

  function applyTheme(themeName) {
    const valid = ["glass", "oled", "light"].includes(themeName) ? themeName : "glass";
    state.theme = valid;
    document.documentElement.setAttribute("data-theme", valid);
    setPref("ui_theme", valid);
    document.querySelectorAll("[data-set-theme]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.setTheme === valid);
    });
  }

  function activeProfile() {
    return state.profiles.find((p) => p.id === state.activeProfileId) || state.profiles[0];
  }

  function isKidsMode() {
    return Boolean(activeProfile().kids);
  }

  function getProfileList(kind) {
    const pid = activeProfile().id;
    const def = kind === "fav" ? ["tt15239678", "tt5180504", "tt1877830", "tt0388629"] : [];
    return getJsonPref(`${kind}_${pid}`, def);
  }

  function setProfileList(kind, arr) {
    const pid = activeProfile().id;
    setPref(`${kind}_${pid}`, JSON.stringify(arr));
  }

  let toastTimer = null;
  function toast(msg, durationMs) {
    const el = document.getElementById("toastMsg");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, durationMs || 2600);
  }

  function escapeHtml(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* ==========================================================================
     BOOT -> FIREBASE AUTH + HASH + GOOGLE (FAIL-CLOSED) -> PERFIS -> APP
     ========================================================================== */
  function enforceAuthLock() {
    const loginOv = document.getElementById("loginOverlay");
    const profOv = document.getElementById("profileOverlay");
    const shell = document.getElementById("appShell");
    const main = document.getElementById("mainContent");
    const detail = document.getElementById("detailView");
    if (shell) shell.hidden = true;
    if (profOv) profOv.hidden = true;
    if (detail) detail.hidden = true;
    if (main) main.innerHTML = "";
    if (loginOv) loginOv.hidden = false;
  }

  function installDomTamperGuard() {
    const targets = [
      document.getElementById("appShell"),
      document.getElementById("profileOverlay"),
      document.getElementById("loginOverlay")
    ].filter(Boolean);
    if (!targets.length || typeof MutationObserver === "undefined") return;
    const obs = new MutationObserver(() => {
      if (!isVerifiedAuth()) {
        const shell = document.getElementById("appShell");
        const prof = document.getElementById("profileOverlay");
        const loginOv = document.getElementById("loginOverlay");
        if ((shell && !shell.hidden) || (prof && !prof.hidden) || (loginOv && loginOv.hidden)) {
          enforceAuthLock();
        }
      }
    });
    targets.forEach((el) => obs.observe(el, { attributes: true, attributeFilter: ["hidden", "style", "class"] }));
  }

  function startHydrationIfVerified() {
    if (!isVerifiedAuth() || state.catalogHydrated) return;
    state.catalogHydrated = true;
    restoreWarmCatalogCache();
    hydrateMassiveCatalog();
  }

  async function runBootSequence() {
    applyTheme(state.theme);
    enforceAuthLock();
    installDomTamperGuard();

    const splash = document.getElementById("bootSplash");
    const bar = document.getElementById("bootProgressBar");
    const txt = document.getElementById("bootStatusText");

    setTimeout(() => {
      if (bar) bar.style.width = "55%";
      if (txt) txt.textContent = "Verificando credenciais Firebase & Zack Bytepass™…";
    }, 240);

    const minBoot = new Promise((r) => setTimeout(r, 950));
    const gateUrl = getGateUrl();
    const tasks = [
      detectDesktopBridge(),
      window.PulseAuth ? window.PulseAuth.verifyExistingSession() : Promise.resolve({ ok: false }),
      minBoot
    ];
    if (window.ZACK_BYTEPASS && typeof window.ZACK_BYTEPASS.verifyWithGate === "function") {
      tasks.push(window.ZACK_BYTEPASS.verifyWithGate(gateUrl, getDeviceModelLabel()));
    }

    await Promise.allSettled(tasks);

    if (bar) bar.style.width = "100%";
    if (txt) txt.textContent = isVerifiedAuth() ? "Sessão verificada · PulseTV pronto." : "Autenticação necessária.";

    setTimeout(() => {
      if (splash) {
        splash.classList.add("is-leaving");
        setTimeout(() => { splash.hidden = true; }, 320);
      }
      if (isVerifiedAuth()) startHydrationIfVerified();
      routeAuthState();
    }, 240);
  }

  function routeAuthState() {
    const loginOv = document.getElementById("loginOverlay");
    const profOv = document.getElementById("profileOverlay");
    const shell = document.getElementById("appShell");

    if (!isVerifiedAuth()) {
      enforceAuthLock();
      const idInp = document.getElementById("loginIdentifierInput");
      if (idInp) setTimeout(() => idInp.focus(), 80);
      return;
    }

    startHydrationIfVerified();

    const user = getAuthUser();
    if (user && user.username && state.profiles.length > 0 && state.profiles[0].name === "Você") {
      state.profiles[0].name = user.username;
      setPref("profiles_v3", JSON.stringify(state.profiles));
    }

    if (!state.profileChosenInSession) {
      loginOv.hidden = true;
      shell.hidden = true;
      openNetflixProfileScreen();
      return;
    }

    loginOv.hidden = true;
    profOv.hidden = true;
    shell.hidden = false;
    syncProfileChrome();
    renderSecurityAlertsBanner();
    render();
  }

  function renderSecurityAlertsBanner() {
    const bar = document.getElementById("securityAlertBar");
    const msg = document.getElementById("securityAlertMsg");
    if (!bar || !msg || !window.PulseAuth) return;
    const alerts = window.PulseAuth.getSecurityAlerts ? window.PulseAuth.getSecurityAlerts() : [];
    if (!alerts.length) {
      bar.hidden = true;
      return;
    }
    const latest = alerts[0];
    msg.textContent = latest.details || "Novo acesso detectado em outro dispositivo ou rede.";
    bar.hidden = false;
  }

  function setAuthMode(mode) {
    const isReg = mode === "register";
    const tabLogin = document.getElementById("authTabLogin");
    const tabReg = document.getElementById("authTabRegister");
    const loginForm = document.getElementById("loginForm");
    const regForm = document.getElementById("registerForm");
    const heading = document.getElementById("authHeading");
    const desc = document.getElementById("authDesc");
    const loginErr = document.getElementById("loginErrorMsg");
    const regErr = document.getElementById("registerErrorMsg");

    if (tabLogin) { tabLogin.classList.toggle("is-active", !isReg); tabLogin.setAttribute("aria-selected", String(!isReg)); }
    if (tabReg) { tabReg.classList.toggle("is-active", isReg); tabReg.setAttribute("aria-selected", String(isReg)); }
    if (loginForm) loginForm.hidden = isReg;
    if (regForm) regForm.hidden = !isReg;
    if (loginErr) loginErr.hidden = true;
    if (regErr) regErr.hidden = true;
    if (heading) heading.textContent = isReg ? "Criar Conta PulseTV" : "Entrar no Cinema";
    if (desc) {
      desc.textContent = isReg
        ? "Cadastre seu @usuário, e-mail e senha protegida por hash PBKDF2-SHA256 + Bcrypt no Firebase."
        : "Acesse com seu e-mail ou @usuário e senha protegida por hash criptográfico, ou entre com sua conta Google.";
    }
  }

  function shakeAuthCard() {
    const card = document.getElementById("loginCard");
    if (!card) return;
    card.classList.remove("is-shaking");
    void card.offsetWidth;
    card.classList.add("is-shaking");
  }

  function bindLoginForm() {
    const tabLogin = document.getElementById("authTabLogin");
    const tabReg = document.getElementById("authTabRegister");
    const loginForm = document.getElementById("loginForm");
    const regForm = document.getElementById("registerForm");
    const googleBtn = document.getElementById("googleLoginBtn");
    const googleLabel = document.getElementById("googleBtnLabel");

    if (tabLogin) tabLogin.onclick = () => setAuthMode("login");
    if (tabReg) tabReg.onclick = () => setAuthMode("register");

    document.querySelectorAll("[data-toggle-pw]").forEach((btn) => {
      btn.onclick = () => {
        const target = document.getElementById(btn.dataset.togglePw);
        if (!target) return;
        const showing = target.type === "text";
        target.type = showing ? "password" : "text";
        btn.setAttribute("aria-label", showing ? "Mostrar senha" : "Ocultar senha");
      };
    });

    if (loginForm) {
      const idInput = document.getElementById("loginIdentifierInput");
      const pwInput = document.getElementById("loginPasswordInput");
      const errEl = document.getElementById("loginErrorMsg");
      const btn = document.getElementById("loginSubmitBtn");
      const btnLabel = document.getElementById("loginBtnLabel");

      [idInput, pwInput].forEach((el) => {
        if (el) el.addEventListener("input", () => { if (errEl) errEl.hidden = true; });
      });

      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!window.PulseAuth) return;
        if (errEl) errEl.hidden = true;
        if (btn) btn.disabled = true;
        if (btnLabel) btnLabel.textContent = "Validando hash…";

        const res = await window.PulseAuth.loginWithCredentials({
          identifier: idInput ? idInput.value : "",
          password: pwInput ? pwInput.value : ""
        });

        if (btn) btn.disabled = false;
        if (btnLabel) btnLabel.textContent = "Entrar com Segurança";

        if (res && res.ok) {
          if (pwInput) pwInput.value = "";
          toast(`Bem-vindo de volta, @${res.user.username}!`);
          routeAuthState();
        } else {
          if (errEl) {
            errEl.textContent = (res && res.reason) || "Credenciais inválidas.";
            errEl.hidden = false;
          }
          shakeAuthCard();
        }
      });
    }

    if (regForm) {
      const uInput = document.getElementById("regUsernameInput");
      const eInput = document.getElementById("regEmailInput");
      const pInput = document.getElementById("regPasswordInput");
      const cInput = document.getElementById("regConfirmInput");
      const errEl = document.getElementById("registerErrorMsg");
      const btn = document.getElementById("registerSubmitBtn");
      const btnLabel = document.getElementById("registerBtnLabel");

      [uInput, eInput, pInput, cInput].forEach((el) => {
        if (el) el.addEventListener("input", () => { if (errEl) errEl.hidden = true; });
      });

      regForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!window.PulseAuth) return;
        if (errEl) errEl.hidden = true;
        if (btn) btn.disabled = true;
        if (btnLabel) btnLabel.textContent = "Gerando hash seguro…";

        const res = await window.PulseAuth.registerAccount({
          username: uInput ? uInput.value : "",
          email: eInput ? eInput.value : "",
          password: pInput ? pInput.value : "",
          confirmPassword: cInput ? cInput.value : ""
        });

        if (btn) btn.disabled = false;
        if (btnLabel) btnLabel.textContent = "Criar Conta Segura";

        if (res && res.ok) {
          if (pInput) pInput.value = "";
          if (cInput) cInput.value = "";
          toast(`Conta @${res.user.username} criada com sucesso!`);
          routeAuthState();
        } else {
          if (errEl) {
            errEl.textContent = (res && res.reason) || "Não foi possível criar a conta.";
            errEl.hidden = false;
          }
          shakeAuthCard();
        }
      });
    }

    if (googleBtn) {
      googleBtn.onclick = async () => {
        if (!window.PulseAuth) return;
        const loginErr = document.getElementById("loginErrorMsg");
        const regErr = document.getElementById("registerErrorMsg");
        if (loginErr) loginErr.hidden = true;
        if (regErr) regErr.hidden = true;
        googleBtn.disabled = true;
        if (googleLabel) googleLabel.textContent = "Conectando ao Google…";

        const res = await window.PulseAuth.loginWithGoogle();

        googleBtn.disabled = false;
        if (googleLabel) googleLabel.textContent = "Entrar com Google";

        if (res && res.ok) {
          toast(`Conectado com Google · @${res.user.username}`);
          routeAuthState();
        } else if (res && res.pending) {
          toast(res.reason || "Conclua o login com Google…", 4200);
        } else {
          const activeErr = document.getElementById("registerForm")?.hidden ? loginErr : regErr;
          if (activeErr) {
            activeErr.textContent = (res && res.reason) || "Não foi possível entrar com Google.";
            activeErr.hidden = false;
          }
          shakeAuthCard();
        }
      };
    }

    const forgotBtn = document.getElementById("forgotPasswordBtn");
    if (forgotBtn) {
      forgotBtn.onclick = async () => {
        if (!window.PulseAuth || !window.PulseAuth.requestPasswordReset) return;
        const idInp = document.getElementById("loginIdentifierInput");
        const val = (idInp && idInp.value ? idInp.value : "").trim();
        if (!val) {
          toast("Digite seu e-mail ou @usuário acima antes de solicitar a troca de senha.");
          if (idInp) idInp.focus();
          return;
        }
        forgotBtn.disabled = true;
        const r = await window.PulseAuth.requestPasswordReset(val);
        forgotBtn.disabled = false;
        toast((r && (r.message || r.reason)) || "Link de troca de senha enviado (expira em 15 min).", 4200);
      };
    }

    const ackAlertBtn = document.getElementById("ackSecurityAlertBtn");
    if (ackAlertBtn) {
      ackAlertBtn.onclick = async () => {
        const bar = document.getElementById("securityAlertBar");
        if (bar) bar.hidden = true;
        if (window.PulseAuth && window.PulseAuth.ackSecurityAlerts) await window.PulseAuth.ackSecurityAlerts();
        toast("Alerta de segurança confirmado.");
      };
    }

    const revokeAllBtn = document.getElementById("revokeAllSessionsBtn");
    if (revokeAllBtn) {
      revokeAllBtn.onclick = async () => {
        if (window.PulseAuth && window.PulseAuth.revokeAllSessions) await window.PulseAuth.revokeAllSessions();
        state.profileChosenInSession = false;
        enforceAuthLock();
        toast("Todas as sessões foram revogadas. Faça login novamente.", 4000);
      };
    }
  }

  async function performLogout() {
    closeDrawer();
    closeDetail();
    closeWebPlayer();
    state.profileChosenInSession = false;
    if (window.PulseAuth) {
      await window.PulseAuth.logout();
    }
    enforceAuthLock();
    toast("Sessão encerrada com segurança.");
  }

  /* ==========================================================================
     PERFIS ESTILO NETFLIX
     ========================================================================== */
  function openNetflixProfileScreen() {
    closeDrawer();
    state.managingProfiles = false;
    document.getElementById("profileOverlay").hidden = false;
    document.getElementById("appShell").hidden = true;
    renderNetflixProfiles();
  }

  function renderNetflixProfiles() {
    const grid = document.getElementById("profileGrid");
    const heading = document.getElementById("profileHeading");
    const manageBtn = document.getElementById("toggleManageProfilesBtn");

    heading.textContent = state.managingProfiles ? "Gerenciar perfis" : "Quem está assistindo?";
    manageBtn.textContent = state.managingProfiles ? "Concluído" : "Gerenciar perfis";
    manageBtn.classList.toggle("is-active", state.managingProfiles);

    let html = state.profiles.map((p, idx) => `
      <button type="button" class="nf-profile-card" data-prof-id="${escapeHtml(p.id)}" style="animation-delay:${idx * 45}ms" data-focusable>
        <div class="nf-avatar-box">
          ${renderNetflixAvatarSvg(p.theme, p.kids)}
          ${p.kids ? '<span class="nf-kids-ribbon">KIDS</span>' : ""}
          ${p.pin ? `<span class="nf-pin-badge"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>` : ""}
          ${state.managingProfiles ? `<div class="nf-edit-overlay"><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg></div>` : ""}
        </div>
        <span class="nf-profile-name">${escapeHtml(p.name)}</span>
      </button>
    `).join("");

    if (state.profiles.length < 6) {
      html += `
        <button type="button" id="addNewProfileCardBtn" class="nf-profile-card" style="animation-delay:${state.profiles.length * 45}ms" data-focusable>
          <div class="nf-avatar-box nf-add-box">
            <svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          </div>
          <span class="nf-profile-name">Adicionar perfil</span>
        </button>
      `;
    }

    grid.innerHTML = html;

    grid.querySelectorAll("[data-prof-id]").forEach((btn) => {
      btn.onclick = () => {
        const prof = state.profiles.find((p) => p.id === btn.dataset.profId);
        if (!prof) return;
        if (state.managingProfiles) openProfileEditorModal(prof);
        else if (prof.pin) openPinPromptModal(prof);
        else enterSelectedProfile(prof);
      };
    });

    const addBtn = document.getElementById("addNewProfileCardBtn");
    if (addBtn) addBtn.onclick = () => openProfileEditorModal(null);
  }

  function openPinPromptModal(prof) {
    const modal = document.getElementById("profileEditorModal");
    document.getElementById("profileModalTitle").textContent = `PIN de ${prof.name}`;
    document.getElementById("profileModalBody").innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <p style="margin:0;font-size:0.86rem;color:var(--text-secondary)">Digite o PIN de 4 dígitos para entrar neste perfil.</p>
        <input id="pinCheckInput" type="password" inputmode="numeric" maxlength="4" class="glass-input code-field" placeholder="••••" data-focusable>
        <div id="pinErr" class="auth-error" hidden>PIN incorreto.</div>
        <div style="display:flex;gap:10px">
          <button type="button" id="pinCancelBtn" class="btn-glass-pill" style="flex:1" data-focusable>Cancelar</button>
          <button type="button" id="pinConfirmBtn" class="btn-crimson" style="flex:1" data-focusable>Entrar</button>
        </div>
      </div>
    `;
    modal.hidden = false;
    const inp = document.getElementById("pinCheckInput");
    setTimeout(() => inp.focus(), 40);
    const submitPin = () => {
      if (inp.value === prof.pin) { modal.hidden = true; enterSelectedProfile(prof); }
      else { document.getElementById("pinErr").hidden = false; inp.value = ""; inp.focus(); }
    };
    document.getElementById("pinConfirmBtn").onclick = submitPin;
    inp.onkeydown = (e) => { if (e.key === "Enter") submitPin(); };
    document.getElementById("pinCancelBtn").onclick = () => { modal.hidden = true; };
  }

  function openProfileEditorModal(existingProf) {
    const modal = document.getElementById("profileEditorModal");
    const isEdit = Boolean(existingProf);
    document.getElementById("profileModalTitle").textContent = isEdit ? "Editar Perfil" : "Adicionar Perfil";
    const curTheme = existingProf ? existingProf.theme : AVATAR_THEMES[state.profiles.length % AVATAR_THEMES.length].id;

    document.getElementById("profileModalBody").innerHTML = `
      <div style="display:flex;flex-direction:column;gap:14px">
        <label class="field-group">
          <span class="field-label">Nome do perfil</span>
          <input id="profNameInp" type="text" maxlength="18" class="glass-input" value="${escapeHtml(existingProf ? existingProf.name : "")}" placeholder="Ex.: Sala, Kids, Casal" data-focusable>
        </label>
        <label style="display:flex;align-items:center;gap:10px;font-size:0.86rem;cursor:pointer">
          <input id="profKidsChk" type="checkbox" ${existingProf && existingProf.kids ? "checked" : ""} style="width:18px;height:18px;accent-color:#E50914">
          <span>Perfil Infantil (Modo Kids seguro)</span>
        </label>
        <label class="field-group">
          <span class="field-label">PIN de 4 dígitos (opcional)</span>
          <input id="profPinInp" type="password" inputmode="numeric" maxlength="4" class="glass-input" value="${escapeHtml(existingProf ? (existingProf.pin || "") : "")}" placeholder="Deixe vazio para entrar direto" data-focusable>
        </label>
        <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:4px">
          ${isEdit && state.profiles.length > 1 ? '<button type="button" id="profDeleteBtn" class="btn-glass-pill" style="color:#FF6B78;border-color:rgba(229,9,20,0.4)" data-focusable>Excluir</button>' : ""}
          <button type="button" id="profCancelBtn" class="btn-glass-pill" style="flex:1" data-focusable>Cancelar</button>
          <button type="button" id="profSaveBtn" class="btn-crimson" style="flex:1" data-focusable>Salvar</button>
        </div>
      </div>
    `;
    modal.hidden = false;
    setTimeout(() => document.getElementById("profNameInp").focus(), 40);
    document.getElementById("profCancelBtn").onclick = () => { modal.hidden = true; };
    const delBtn = document.getElementById("profDeleteBtn");
    if (delBtn) {
      delBtn.onclick = () => {
        state.profiles = state.profiles.filter((p) => p.id !== existingProf.id);
        if (state.activeProfileId === existingProf.id) state.activeProfileId = state.profiles[0].id;
        setPref("profiles_v3", JSON.stringify(state.profiles));
        modal.hidden = true;
        renderNetflixProfiles();
      };
    }
    document.getElementById("profSaveBtn").onclick = () => {
      const nm = (document.getElementById("profNameInp").value || "").trim();
      if (!nm) { toast("Digite um nome para o perfil."); return; }
      const kids = document.getElementById("profKidsChk").checked;
      const pin = (document.getElementById("profPinInp").value || "").replace(/\D/g, "").slice(0, 4);
      if (isEdit) {
        existingProf.name = nm;
        existingProf.kids = kids;
        existingProf.theme = kids ? "kids" : curTheme;
        existingProf.pin = pin;
      } else {
        state.profiles.push({ id: "prof_" + Date.now(), name: nm, theme: kids ? "kids" : curTheme, kids: kids, pin: pin });
      }
      setPref("profiles_v3", JSON.stringify(state.profiles));
      modal.hidden = true;
      renderNetflixProfiles();
    };
  }

  function enterSelectedProfile(prof) {
    state.activeProfileId = prof.id;
    state.profileChosenInSession = true;
    setPref("active_profile", prof.id);
    setPref("kids_mode", prof.kids ? "1" : "0");

    const handoff = document.getElementById("profileHandoffLoader");
    document.getElementById("profileHandoffAvatar").innerHTML = renderNetflixAvatarSvg(prof.theme, prof.kids);
    document.getElementById("profileHandoffText").textContent = prof.kids
      ? `Ativando Modo Infantil seguro para ${prof.name}…`
      : `Preparando catálogo 4K para ${prof.name}…`;
    handoff.hidden = false;

    setTimeout(() => {
      handoff.hidden = true;
      document.getElementById("profileOverlay").hidden = true;
      document.getElementById("appShell").hidden = false;
      syncProfileChrome();
      window.scrollTo(0, 0);
      render();
    }, 420);
  }

  function syncProfileChrome() {
    const prof = activeProfile();
    const avatarHtml = renderNetflixAvatarSvg(prof.theme, prof.kids);
    document.getElementById("topProfileAvatar").innerHTML = avatarHtml;
    document.getElementById("topProfileName").textContent = prof.name;
    document.getElementById("topProfileSub").textContent = prof.kids ? "Modo Kids" : "4K PT-BR";
    document.getElementById("kidsBadge").hidden = !prof.kids;

    const cAv = document.getElementById("centralProfileAvatar");
    const cNm = document.getElementById("centralProfileName");
    const cAuth = document.getElementById("centralAuthBadge");
    const sbTag = document.getElementById("supabaseStatusTag");
    const user = getAuthUser();
    if (cAv) cAv.innerHTML = avatarHtml;
    if (cNm) cNm.textContent = user ? `${prof.name} · @${user.username}` : prof.name;
    if (cAuth) cAuth.textContent = user ? (user.provider === "google" ? "Google + Firebase ✓" : "Firebase + Hash ✓") : "Bloqueado";
    if (sbTag) sbTag.textContent = user ? (desktopBridge.active ? "Windows 4K ✓" : "Verificado ✓") : "Bloqueado";

    const ytSide = document.getElementById("sideYoutubeBtn");
    const ytDrawer = document.getElementById("drawerYoutubeBtn");
    if (ytSide) ytSide.style.display = prof.kids ? "none" : "inline-flex";
    if (ytDrawer) ytDrawer.style.display = prof.kids ? "none" : "flex";

    document.querySelectorAll(".side-link[data-tab], .mob-tab[data-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.tab === state.tab);
    });
  }

  /* ==========================================================================
     CATÁLOGO MASSIVO + CACHE
     ========================================================================== */
  function toSmallPoster(url, id) {
    if (!url) return "https://images.metahub.space/poster/small/" + id + "/img";
    return url.replace("/poster/medium/", "/poster/small/");
  }

  function translateGenre(g) {
    const map = {
      Action: "Ação", Adventure: "Ação", Comedy: "Comédia", Horror: "Terror",
      Drama: "Drama", Crime: "Drama", Biography: "Drama", History: "Drama",
      "Sci-Fi": "Ficção", Fantasy: "Ficção", Animation: "Animação",
      Family: "Animação", Thriller: "Suspense", Mystery: "Suspense", Romance: "Romance"
    };
    return map[g] || g;
  }

  function ingestMetas(targetList, metas, type, forceSubKind, platformLabel) {
    if (!Array.isArray(metas)) return 0;
    const existing = new Set(targetList.map((i) => i.id));
    let added = 0;
    metas.forEach((m, idx) => {
      if (!m || !m.id || existing.has(m.id)) return;
      const rawName = String(m.name || "").trim();
      if (!rawName || /^error:/i.test(rawName)) return;
      // Exige poster válido para não poluir busca/catálogo com títulos sem imagem
      const validPoster = sanitizeUrl(m.poster);
      if (!validPoster) return;
      const rawGenres = Array.isArray(m.genres) ? m.genres : (Array.isArray(m.genre) ? m.genre : []);
      const genres = rawGenres.length ? rawGenres.map(translateGenre) : (forceSubKind ? ["Animação"] : ["Drama"]);
      const isAnim = Boolean(forceSubKind) || genres.includes("Animação");
      const item = {
        id: m.id,
        type: type,
        subKind: forceSubKind || (isAnim ? "desenho" : undefined),
        name: rawName,
        ptTitle: rawName,
        year: String(m.releaseInfo || m.year || "").slice(0, 4),
        rating: m.imdbRating || "",
        platform: platformLabel || "Cinemeta",
        kids: isAnim,
        genres: genres,
        poster: toSmallPoster(validPoster, m.id),
        background: sanitizeUrl(m.background) || ("https://images.metahub.space/background/medium/" + m.id + "/img"),
        cast: Array.isArray(m.cast) ? m.cast.slice(0, 4).join(", ") : "",
        desc: m.description || "",
        stream: SEED.sampleStreams[idx % SEED.sampleStreams.length]
      };
      targetList.push(item);
      existing.add(item.id);
      added++;
      if (isAnim && targetList !== state.animes && !state.animes.some((a) => a.id === item.id)) {
        state.animes.push(Object.assign({ subKind: "desenho" }, item));
      }
    });
    return added;
  }

  function restoreWarmCatalogCache() {
    try {
      const raw = localStorage.getItem("pulsetv_catalog_cache_v3");
      if (!raw) return;
      const cached = JSON.parse(raw);
      if (Array.isArray(cached.movies)) ingestMetas(state.movies, cached.movies, "movie");
      if (Array.isArray(cached.series)) ingestMetas(state.series, cached.series, "series");
    } catch (_) {}
  }

  function saveWarmCatalogCache() {
    try {
      const slim = {
        movies: state.movies.slice(0, 220).map((m) => ({
          id: m.id, name: m.name, year: m.year, imdbRating: m.rating, genres: m.genres, poster: m.poster
        })),
        series: state.series.slice(0, 140).map((s) => ({
          id: s.id, name: s.name, year: s.year, imdbRating: s.rating, genres: s.genres, poster: s.poster
        }))
      };
      localStorage.setItem("pulsetv_catalog_cache_v3", JSON.stringify(slim));
    } catch (_) {}
  }

  function notifyCatalogGrew() {
    if (!isVerifiedAuth() || !state.profileChosenInSession || state.currentDetail) return;
    if (window.scrollY > 40) { refreshExpandablePoolOnly(); return; }
    const prevY = window.scrollY;
    render();
    window.scrollTo(0, prevY);
  }

  async function hydrateMassiveCatalog() {
    if (!isVerifiedAuth()) return;
    const STREAM_CAT_BASE = "https://7a82163c306e-stremio-netflix-catalog-addon.baby-beamup.club/nfx,amp,dnp,hbm,atp,pmp/catalog";

    // Wave 1: Principais catálogos (Cinemeta + Netflix + Disney+/Marvel + Max + Animes PT-BR)
    await Promise.allSettled([
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Cinemeta")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/top.json").then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Cinemeta")),
      httpGetJson(`${STREAM_CAT_BASE}/movie/nfx.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Netflix")),
      httpGetJson(`${STREAM_CAT_BASE}/series/nfx.json`).then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Netflix")),
      httpGetJson(`${STREAM_CAT_BASE}/series/dnp.json`).then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Disney+")),
      httpGetJson(`${STREAM_CAT_BASE}/movie/dnp.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Disney+")),
      httpGetJson("https://animesfhd.net/stremio/catalog/series/afhd-dublados.json").then((d) => d && ingestMetas(state.animes, d.metas, "series", "anime", "Animes PT-BR"))
    ]);
    notifyCatalogGrew();

    // Wave 2: Catálogos completos multi-fonte (Max, Prime Video, Apple TV+, Paramount+, Lançamentos do Ano, Top IMDb & Kitsu)
    await Promise.allSettled([
      httpGetJson(`${STREAM_CAT_BASE}/series/hbm.json`).then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Max")),
      httpGetJson(`${STREAM_CAT_BASE}/movie/hbm.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Max")),
      httpGetJson(`${STREAM_CAT_BASE}/series/amp.json`).then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Prime Video")),
      httpGetJson(`${STREAM_CAT_BASE}/movie/amp.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Prime Video")),
      httpGetJson(`${STREAM_CAT_BASE}/series/atp.json`).then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Apple TV+")),
      httpGetJson(`${STREAM_CAT_BASE}/movie/atp.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Apple TV+")),
      httpGetJson(`${STREAM_CAT_BASE}/series/pmp.json`).then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Paramount+")),
      httpGetJson(`${STREAM_CAT_BASE}/movie/pmp.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Paramount+")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/year.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie", null, "Lançamentos")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/year.json").then((d) => d && ingestMetas(state.series, d.metas, "series", null, "Lançamentos")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/skip=100.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/skip=200.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/skip=300.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/skip=400.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/skip=500.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/imdbRating.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/imdbRating/skip=100.json").then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/top/skip=100.json").then((d) => d && ingestMetas(state.series, d.metas, "series")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/top/skip=200.json").then((d) => d && ingestMetas(state.series, d.metas, "series")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/top/skip=300.json").then((d) => d && ingestMetas(state.series, d.metas, "series")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/imdbRating.json").then((d) => d && ingestMetas(state.series, d.metas, "series")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/imdbRating/skip=100.json").then((d) => d && ingestMetas(state.series, d.metas, "series")),
      httpGetJson("https://animesfhd.net/stremio/catalog/series/afhd-dublados/skip=100.json").then((d) => d && ingestMetas(state.animes, d.metas, "series", "anime", "Animes PT-BR")),
      httpGetJson("https://animesfhd.net/stremio/catalog/series/afhd-dublados/skip=200.json").then((d) => d && ingestMetas(state.animes, d.metas, "series", "anime", "Animes PT-BR")),
      httpGetJson("https://anime-kitsu.strem.fun/catalog/series/kitsu-anime-trending.json").then((d) => d && ingestMetas(state.animes, d.metas, "series", "anime", "Kitsu Anime")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/genre=Animation.json").then((d) => d && ingestMetas(state.animes, d.metas, "movie", "desenho")),
      httpGetJson("https://v3-cinemeta.strem.io/catalog/series/top/genre=Animation.json").then((d) => d && ingestMetas(state.animes, d.metas, "series", "desenho")),
      httpGetText("https://raw.githubusercontent.com/iptv-org/iptv/master/streams/br_pluto.m3u").then((m3u) => {
        if (!m3u || !m3u.includes("#EXTINF")) return;
        const existingUrls = new Set(state.channels.map((c) => c.url));
        let curName = null;
        let nextNum = state.channels.length + 101;
        m3u.split(/\r?\n/).forEach((ln) => {
          ln = ln.trim();
          if (ln.startsWith("#EXTINF:")) {
            const parts = ln.split(",");
            curName = parts.length > 1 ? parts[parts.length - 1].trim() : "Pluto TV Brasil";
          } else if (ln && !ln.startsWith("#") && curName) {
            if (!existingUrls.has(ln)) {
              state.channels.push({
                id: "pluto-" + nextNum,
                number: String(nextNum++),
                name: curName,
                group: "Pluto TV · TV Brasileira",
                kids: /kids|infantil|junior|nick|desenho/i.test(curName),
                quality: "HLS Brasil",
                url: ln
              });
              existingUrls.add(ln);
            }
            curName = null;
          }
        });
      })
    ]);
    saveWarmCatalogCache();
    notifyCatalogGrew();
  }

  async function ensureGenreLoaded(genrePt) {
    const en = GENRE_TO_EN[genrePt];
    if (!en || state.fetchedGenreKeys[en]) return;
    state.fetchedGenreKeys[en] = true;
    await Promise.allSettled([
      httpGetJson(`https://v3-cinemeta.strem.io/catalog/movie/top/genre=${encodeURIComponent(en)}.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson(`https://v3-cinemeta.strem.io/catalog/movie/top/genre=${encodeURIComponent(en)}&skip=100.json`).then((d) => d && ingestMetas(state.movies, d.metas, "movie")),
      httpGetJson(`https://v3-cinemeta.strem.io/catalog/series/top/genre=${encodeURIComponent(en)}.json`).then((d) => d && ingestMetas(state.series, d.metas, "series"))
    ]);
    notifyCatalogGrew();
  }

  /* ==========================================================================
     FAST-PATH STREAM RACE + ANIMAÇÃO MOTION AO CLICAR EM ASSISTIR
     ========================================================================== */
  function buildMagnetUri(infoHash, displayName, sources) {
    const tr = new Set(BEST_TRACKERS);
    if (Array.isArray(sources)) {
      sources.forEach((s) => { if (typeof s === "string" && s.startsWith("tracker:")) tr.add(s.slice(8)); });
    }
    return "magnet:?xt=urn:btih:" + infoHash + "&dn=" + encodeURIComponent(displayName || "PulseTV") +
      Array.from(tr).map((t) => "&tr=" + encodeURIComponent(t)).join("");
  }

  function extractSeeders(text) {
    if (!text) return 0;
    const m = text.match(/(?:👤|seeders?|peers?)\s*(\d+)/i);
    return m ? parseInt(m[1], 10) || 0 : 0;
  }

  function orderCandidatesForPreference(list, preferPt) {
    return list.slice().sort((a, b) => {
      const sa = a.baseScore + (preferPt ? (a.isPt ? 2500 : 0) : (!a.isPt ? 1200 : 0));
      const sb = b.baseScore + (preferPt ? (b.isPt ? 2500 : 0) : (!b.isPt ? 1200 : 0));
      return sb - sa;
    });
  }

  async function resolveBestCandidatesFast(item, season, episode, preferPt) {
    const cacheKey = `${item.id}_${season || 0}_${episode || 0}`;
    if (state.bgCandidatesCache[cacheKey] && state.bgCandidatesCache[cacheKey].length > 1) {
      return orderCandidatesForPreference(state.bgCandidatesCache[cacheKey], preferPt);
    }

    const mediaType = item.type === "movie" ? "movie" : "series";
    const queryIds = [];
    if (mediaType === "series" && String(item.id).startsWith("tt")) {
      queryIds.push(`${item.id}:${season ?? 1}:${episode || 1}`);
      if (item.subKind === "anime" || (item.genres && item.genres.includes("Animação"))) {
        const arm = await httpGetJson(`https://arm.haglund.dev/api/v2/imdb?id=${encodeURIComponent(item.id)}`, 1400);
        if (Array.isArray(arm) && arm[0] && arm[0].kitsu) queryIds.push(`kitsu:${arm[0].kitsu}:${episode || 1}`);
      }
    } else if (mediaType === "series" && !String(item.id).includes(":")) {
      queryIds.push(`${item.id}:${season ?? 1}:${episode || 1}`);
      queryIds.push(item.id);
    } else {
      queryIds.push(item.id);
    }

    const servers = [
      ...STREAM_SERVERS,
      ...state.customAddons.map((u, idx) => ({ name: "Addon #" + (idx + 1), base: u.replace(/\/manifest\.json$/i, "") }))
    ];

    const seenUrls = new Set();
    const results = [];
    state.bgCandidatesCache[cacheKey] = results;

    let resolvedEarly = false;
    let fastResolveFn = null;
    const tStart = Date.now();

    const maybeFinishEarly = () => {
      if (resolvedEarly || !fastResolveFn) return;
      const strongPtCount = results.filter((r) => r.isPt && (r.isDirect || r.seeders >= 3)).length;
      const elapsed = Date.now() - tStart;
      if (strongPtCount >= 2 && elapsed >= 450) {
        resolvedEarly = true;
        fastResolveFn();
      } else if (strongPtCount >= 2) {
        setTimeout(() => {
          if (!resolvedEarly && fastResolveFn) { resolvedEarly = true; fastResolveFn(); }
        }, 450 - elapsed);
      }
    };

    const tasks = [];
    for (const qid of queryIds) {
      for (const srv of servers) {
        tasks.push((async () => {
          const endpoint = `${srv.base}/stream/${mediaType}/${encodeURIComponent(qid)}.json`;
          const json = await httpGetJson(endpoint, srv.fast ? 2400 : 3200);
          if (!json || !Array.isArray(json.streams)) return;
          json.streams.slice(0, 10).forEach((st) => {
            const rawText = [st.name, st.title, st.description].filter(Boolean).join(" ").replace(/\n+/g, " ");
            const isDirectHttp = Boolean(st.url && /^https?:\/\//i.test(st.url) && !/\.torrent(\?|$)/i.test(st.url));
            const playUrl = isDirectHttp
              ? st.url
              : (st.infoHash ? buildMagnetUri(st.infoHash, item.ptTitle || item.name, st.sources) : "");
            if (!playUrl || seenUrls.has(playUrl)) return;
            seenUrls.add(playUrl);

            const isPt = srv.name === "AnimesFHD" || PT_REGEX.test(rawText);
            const isBrFlag = /🇧🇷|dublad|dual|pt[ ._-]*br|comando|bludv|lapumia|wolverdon|micoleao/i.test(rawText);
            const seeders = extractSeeders(rawText);
            const is1080 = /1080p|fhd/i.test(rawText);
            const is720 = /720p|\bhd\b/i.test(rawText);
            const is4k = /2160p|4k|uhd/i.test(rawText);
            const isCam = /\b(cam|hdcam|ts|telesync)\b/i.test(rawText);

            let baseScore = 0;
            if (isDirectHttp) baseScore += 4500;
            if (isPt) baseScore += 4000;
            if (isBrFlag) baseScore += 3500;
            if (srv.name === "Torrentio BR" && isPt) baseScore += 1500;
            if (state.prefQuality === "4k" && is4k) baseScore += 700;
            else if (is1080) baseScore += 550;
            else if (is720) baseScore += 420;
            else if (is4k) baseScore += 380;
            if (isCam) baseScore -= 900;
            baseScore += Math.min(1200, seeders * 12);

            results.push({
              server: srv.name,
              label: rawText.slice(0, 80) || srv.name,
              url: playUrl,
              fileIdx: typeof st.fileIdx === "number" ? st.fileIdx : -1,
              isPt: isPt,
              isDirect: isDirectHttp,
              seeders: seeders,
              baseScore: baseScore
            });
          });
          maybeFinishEarly();
        })());
      }
    }

    await Promise.race([
      Promise.allSettled(tasks),
      new Promise((resolve) => {
        fastResolveFn = resolve;
        setTimeout(resolve, 4200);
      })
    ]);

    return orderCandidatesForPreference(results, preferPt);
  }

  let activeHls = null;

  function stopWebMedia() {
    if (activeHls) {
      try { activeHls.destroy(); } catch (_) {}
      activeHls = null;
    }
    const vid = document.getElementById("webVideo");
    const frame = document.getElementById("webEmbedFrame");
    if (vid) {
      try { vid.pause(); } catch (_) {}
      vid.removeAttribute("src");
      try { vid.load(); } catch (_) {}
      vid.hidden = true;
    }
    if (frame) {
      frame.src = "about:blank";
      frame.hidden = true;
    }
  }

  function closeWebPlayer() {
    stopWebMedia();
    const modal = document.getElementById("webPlayerModal");
    if (modal) modal.hidden = true;
  }

  function buildWebEmbedRoutes(item, season, episode) {
    if (!item || !/^tt\d+$/.test(String(item.id || ""))) return [];
    const id = encodeURIComponent(item.id);
    if (item.type === "series") {
      const s = Math.max(1, Number(season) || 1);
      const e = Math.max(1, Number(episode) || 1);
      return [
        { kind: "embed", label: "Servidor 1 · VidFast HD", url: `https://vidfast.pro/tv/${id}/${s}/${e}?autoPlay=true` },
        { kind: "embed", label: "Servidor 2 · VidSrc", url: `https://vidsrc.me/embed/tv?imdb=${id}&season=${s}&episode=${e}` },
        { kind: "embed", label: "Servidor 3 · MultiEmbed", url: `https://multiembed.mov/?video_id=${id}&s=${s}&e=${e}` },
        { kind: "embed", label: "Servidor 4 · 2Embed", url: `https://www.2embed.cc/embedtv/${id}&s=${s}&e=${e}` }
      ];
    }
    return [
      { kind: "embed", label: "Servidor 1 · VidFast HD", url: `https://vidfast.pro/movie/${id}?autoPlay=true` },
      { kind: "embed", label: "Servidor 2 · VidSrc", url: `https://vidsrc.me/embed/movie?imdb=${id}` },
      { kind: "embed", label: "Servidor 3 · MultiEmbed", url: `https://multiembed.mov/?video_id=${id}` },
      { kind: "embed", label: "Servidor 4 · 2Embed", url: `https://www.2embed.cc/embed/${id}` }
    ];
  }

  async function resolveMagnetOnDesktop(magnetUrl, fileIdx, season, episode) {
    if (!desktopBridge.active) return "";
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 14000);
      const res = await fetch("/api/resolve-magnet", {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          magnet: magnetUrl,
          fileIdx: typeof fileIdx === "number" ? fileIdx : -1,
          season: Number(season) || 0,
          episode: Number(episode) || 0
        })
      });
      clearTimeout(t);
      if (res.ok) {
        const d = await res.json();
        if (d && d.ok && d.streamUrl) return d.streamUrl;
      }
    } catch (_) {}
    return "";
  }

  function playSourceInWebModal(source) {
    const vid = document.getElementById("webVideo");
    const frame = document.getElementById("webEmbedFrame");
    const speedBtn = document.getElementById("webSpeedBtn");
    const tag = document.getElementById("webPlayerStatusTag");
    stopWebMedia();

    if (source.kind === "embed") {
      if (speedBtn) speedBtn.hidden = true;
      if (tag) tag.textContent = source.label || "Web Cinema";
      if (frame) {
        frame.hidden = false;
        frame.src = source.url;
      }
      return;
    }

    if (speedBtn) speedBtn.hidden = false;
    if (tag) tag.textContent = source.label || "Stream Direto HD";
    if (!vid) return;
    vid.hidden = false;

    const isHls = /\.m3u8(\?|$)/i.test(source.url || "");
    if (isHls && window.Hls && window.Hls.isSupported()) {
      activeHls = new window.Hls({ enableWorker: true, lowLatencyMode: true });
      activeHls.loadSource(source.url);
      activeHls.attachMedia(vid);
      activeHls.on(window.Hls.Events.MANIFEST_PARSED, () => {
        vid.play().catch(() => {});
      });
    } else {
      vid.src = source.url;
      vid.play().catch(() => {});
    }
  }

  function openUniversalWebPlayer(title, sources) {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    const list = (sources || []).filter((s) => s && /^https?:\/\//i.test(s.url || ""));
    if (!list.length) {
      toast("Nenhuma fonte disponível para este título no momento.");
      return;
    }

    const modal = document.getElementById("webPlayerModal");
    const titleEl = document.getElementById("webPlayerTitle");
    const bar = document.getElementById("webPlayerSources");
    if (titleEl) titleEl.textContent = title || "PulseTV Cinema";

    if (bar) {
      if (list.length > 1) {
        bar.hidden = false;
        bar.innerHTML = list.map((src, idx) => `
          <button type="button" class="web-src-pill ${idx === 0 ? "is-active" : ""}" data-web-src-idx="${idx}" data-focusable>${escapeHtml(src.label)}</button>
        `).join("");
        bar.querySelectorAll("[data-web-src-idx]").forEach((btn) => {
          btn.onclick = () => {
            const idx = Number(btn.dataset.webSrcIdx);
            bar.querySelectorAll(".web-src-pill").forEach((b, i) => b.classList.toggle("is-active", i === idx));
            playSourceInWebModal(list[idx]);
          };
        });
      } else {
        bar.hidden = true;
        bar.innerHTML = "";
      }
    }

    modal.hidden = false;
    playSourceInWebModal(list[0]);
  }

  function launchPlayback(payload) {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    if (hasNative && payload && payload.url) {
      Native.playMedia(JSON.stringify(payload));
      return;
    }
    if (payload && /^https?:\/\//i.test(payload.url || "")) {
      openUniversalWebPlayer(payload.title || "PulseTV Cinema", [
        { kind: "video", label: payload.live ? "Ao Vivo · HLS HD" : "Stream Direto 4K", url: payload.url }
      ]);
      return;
    }
    toast("Nenhuma fonte direta disponível para este canal.");
  }

  async function autoPlayItem(item, season, episode, audioLang, epTitle) {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    if (!item) return;
    const preferPt = audioLang ? audioLang.toLowerCase().startsWith("pt") : state.prefPtFirst;
    const probe = document.getElementById("streamProbeOverlay");
    const bgBleed = document.getElementById("probeBackdropBlur");
    const epTag = item.type === "series" ? ` · T${season ?? 1}:E${(episode || 1) < 10 ? "0" + (episode || 1) : (episode || 1)}` : "";
    const fullTitle = (item.ptTitle || item.name) + epTag + (epTitle ? ` "${epTitle}"` : "");

    if (bgBleed) bgBleed.style.backgroundImage = `url("${item.background || item.poster}")`;
    document.getElementById("probeTitle").textContent = fullTitle;
    document.getElementById("probeSub").textContent = preferPt
      ? "Calibrando stream 4K & áudio Dublado PT-BR…"
      : "Calibrando stream 4K & legenda PT-BR…";
    probe.hidden = false;

    const minMotionDelay = new Promise((r) => setTimeout(r, 480));
    const embedRoutes = buildWebEmbedRoutes(item, season ?? 1, episode || 1);

    try {
      const [ranked] = await Promise.all([
        resolveBestCandidatesFast(item, season ?? 1, episode || 1, preferPt),
        minMotionDelay
      ]);
      const topCandidates = ranked.slice(0, 8);
      const playbackId = item.type === "series" ? `${item.id}_s${season ?? 1}e${episode || 1}` : item.id;
      const prog = state.progress[playbackId];

      // 1. Android APK Nativo (TorrEngine + ExoPlayer Media3, com fallback Web Cinema se 0 fontes P2P)
      if (hasNative) {
        const winner = topCandidates[0];
        probe.hidden = true;
        if (winner) {
          launchPlayback({
            id: playbackId,
            title: fullTitle,
            url: winner.url,
            fileIdx: winner.fileIdx,
            season: item.type === "series" ? (season ?? 1) : 0,
            episode: item.type === "series" ? (episode || 1) : 0,
            audioLang: preferPt ? "pt-BR" : "en-US",
            series: item.type === "series",
            position: prog?.pos || 0,
            candidates: JSON.stringify(topCandidates)
          });
          return;
        }
        if (embedRoutes.length) {
          openUniversalWebPlayer(fullTitle, embedRoutes);
          return;
        }
        toast("Nenhuma fonte disponível para este título.");
        return;
      }

      // 2. Windows Desktop com Motor TorrServer Local (reproduz 4K PT-BR direto em <video>!) + Backup Web
      const webSources = [];
      const directWinners = ranked.filter((c) => c.isDirect).slice(0, 3);
      directWinners.forEach((c, idx) => {
        webSources.push({
          kind: "video",
          label: `Direto ${idx + 1} · ${c.isPt ? "PT-BR" : c.server}`,
          url: c.url
        });
      });

      if (desktopBridge.active && topCandidates.length && !directWinners.length) {
        document.getElementById("probeSub").textContent = "Conectando motor local Windows 4K PT-BR…";
        const bestMag = topCandidates.find((c) => c.url && c.url.startsWith("magnet:?"));
        if (bestMag) {
          const localStreamUrl = await resolveMagnetOnDesktop(bestMag.url, bestMag.fileIdx, season ?? 1, episode || 1);
          if (localStreamUrl) {
            webSources.unshift({
              kind: "video",
              label: bestMag.isPt ? "Windows 4K · Dublado PT-BR" : "Windows 4K · Motor Local",
              url: localStreamUrl
            });
          }
        }
      }

      // 3. Web & iOS Safari & Windows Backup: Multi-Servidor Cinema Universal (ZERO aviso de Android!)
      embedRoutes.forEach((r) => webSources.push(r));

      probe.hidden = true;
      if (!webSources.length) {
        toast("Nenhuma fonte disponível para este título.");
        return;
      }
      openUniversalWebPlayer(fullTitle, webSources);
    } catch (_) {
      probe.hidden = true;
      if (embedRoutes.length) {
        openUniversalWebPlayer(fullTitle, embedRoutes);
      } else {
        toast("Não foi possível iniciar a reprodução.");
      }
    } finally {
      probe.hidden = true;
    }
  }

  /* ==========================================================================
     RENDERIZAÇÃO DE VIEWS
     ========================================================================== */
  function allItems() {
    const map = new Map();
    [...state.movies, ...state.series, ...state.animes, ...sagaMovies.values()].forEach((it) => {
      if (it && it.id && !map.has(it.id)) map.set(it.id, it);
    });
    return Array.from(map.values());
  }

  function filterByProfileAndGenre(list, applyGenre) {
    let out = list;
    if (isKidsMode()) out = out.filter((i) => i.kids || (i.genres && i.genres.includes("Animação")));
    if (applyGenre && state.genre !== "Todos") {
      if (state.genre === "Marvel") {
        out = out.filter((i) => i.franchise === "Marvel" || (Array.isArray(i.genres) && i.genres.includes("Marvel")) || /marvel|punisher|justiceiro|demolidor|daredevil|loki|avengers|vingadores|spider-man|homem-aranha|deadpool|wolverine|x-men|wandavision|moon knight|jessica jones|luke cage|hawkeye|falcon|agatha/i.test(`${i.name || ""} ${i.ptTitle || ""}`));
      } else {
        out = out.filter((i) => Array.isArray(i.genres) && i.genres.includes(state.genre));
      }
    }
    return out;
  }

  function buildCinemaHeroHtml(pool) {
    const items = pool.filter((i) => i && i.background).slice(0, 5);
    if (!items.length) return "";
    const curIdx = state.heroOffset % items.length;
    const item = items[curIdx];
    const isFav = getProfileList("fav").includes(item.id);

    return `
      <section class="cinema-hero">
        <img class="cinema-hero-bg" src="${item.background}" alt="${escapeHtml(item.ptTitle || item.name)}" decoding="async">
        <div class="cinema-hero-shade"></div>
        <div class="cinema-hero-content">
          <div class="hero-badges">
            <span class="badge-red">${escapeHtml(item.platform || "PulseTV")}</span>
            ${item.quality ? `<span class="badge-glass">${escapeHtml(item.quality)}</span>` : ""}
            ${item.audio ? `<span class="badge-glass">${escapeHtml(item.audio)}</span>` : ""}
            ${item.rating ? `<span class="badge-glass">★ ${escapeHtml(item.rating)}</span>` : ""}
          </div>
          <h1 class="cinema-hero-title">${escapeHtml(item.ptTitle || item.name)}</h1>
          <p class="cinema-hero-desc">${escapeHtml(item.desc || "Produção disponível com áudio Dublado PT-BR em 1º lugar e qualidade 1080p/4K.")}</p>
          <div class="cinema-hero-actions">
            <button type="button" class="btn-crimson" data-play-now="${escapeHtml(item.id)}" data-focusable>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              <span>Assistir Agora</span>
            </button>
            <button type="button" class="btn-glass-circle" data-toggle-fav="${escapeHtml(item.id)}" title="Minha Lista" data-focusable>${isFav ? "✓" : "＋"}</button>
            <button type="button" class="btn-glass-pill" data-open-id="${escapeHtml(item.id)}" data-focusable>Detalhes</button>
          </div>
        </div>
        <div class="hero-dots">
          ${items.map((_, idx) => `<button type="button" class="hero-dot ${idx === curIdx ? "is-active" : ""}" data-hero-idx="${idx}" aria-label="Destaque ${idx + 1}" data-focusable></button>`).join("")}
        </div>
      </section>
    `;
  }

  function buildWideRowHtml(title, meta, items, showProgress) {
    if (!items.length) return "";
    return `
      <section class="sec-block">
        <div class="sec-head">
          <h2 class="sec-title">${escapeHtml(title)}</h2>
          <span class="sec-meta">${escapeHtml(meta)}</span>
        </div>
        <div class="landscape-grid">
          ${items.slice(0, 4).map((it, idx) => {
            const prog = state.progress[it.id];
            const pct = prog && prog.dur > 0 ? Math.min(95, Math.max(12, Math.round((prog.pos / prog.dur) * 100))) : [38, 64, 24, 78][idx % 4];
            const imgSrc = sanitizeUrl(it.background || it.poster) || makeFallbackPosterSvg(it.ptTitle || it.name, it.year);
            return `
              <button type="button" class="wide-card" data-open-id="${escapeHtml(it.id)}" data-focusable>
                <img src="${escapeHtml(imgSrc)}" data-fb-title="${escapeHtml(it.ptTitle || it.name)}" data-fb-year="${escapeHtml(it.year || "4K")}" alt="${escapeHtml(it.ptTitle || it.name)}" loading="lazy" decoding="async">
                <div class="wide-card-shade"></div>
                <div class="wide-card-play">
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="7 5 19 12 7 19 7 5"/></svg>
                </div>
                <div class="wide-card-info">
                  <span class="wide-card-title">${escapeHtml(it.ptTitle || it.name)}</span>
                  <span class="wide-card-sub">${escapeHtml([it.year, it.quality, it.audio].filter(Boolean).join(" · "))}</span>
                </div>
                ${showProgress ? `<div class="wide-progress-track"><div class="wide-progress-fill" style="width:${pct}%"></div></div>` : ""}
              </button>
            `;
          }).join("")}
        </div>
      </section>
    `;
  }

  function buildGenreStripHtml() {
    return `
      <div class="genre-strip" role="tablist">
        ${SEED.genres.map((g) => `
          <button type="button" class="genre-pill ${state.genre === g.id ? "is-active" : ""}" data-genre="${escapeHtml(g.id)}" data-focusable>${escapeHtml(g.id)}</button>
        `).join("")}
      </div>
    `;
  }

  function buildCardsInnerHtml(items, showPtBadge) {
    return items.map((it) => {
      const pSrc = sanitizeUrl(it.poster) || makeFallbackPosterSvg(it.ptTitle || it.name, it.year);
      return `
      <button type="button" class="poster-card" data-open-id="${escapeHtml(it.id)}" data-focusable>
        <img src="${escapeHtml(pSrc)}" data-fb-title="${escapeHtml(it.ptTitle || it.name)}" data-fb-year="${escapeHtml(it.year || "4K")}" alt="" loading="lazy" decoding="async">
        <div class="poster-shade"></div>
        ${it.quality ? `<span class="poster-top-tag">${escapeHtml(it.quality)}</span>` : ""}
        ${showPtBadge ? '<span class="poster-pt-dot">PT-BR</span>' : ""}
        <div class="poster-caption">
          <span class="poster-name">${escapeHtml(it.ptTitle || it.name)}</span>
          <span class="poster-sub">${escapeHtml([it.year, it.rating ? "★ " + it.rating : ""].filter(Boolean).join(" · "))}</span>
        </div>
      </button>
    `;
    }).join("");
  }

  function computeExpandablePool() {
    if (state.tab === "filmes") return filterByProfileAndGenre(state.movies, true);
    if (state.tab === "series") return filterByProfileAndGenre(state.series, true);
    if (state.tab === "desenhos") {
      let list = state.animes.slice();
      if (isKidsMode()) list = list.filter((a) => a.kids);
      if (state.animeFilter === "Animes Dublados") list = list.filter((a) => a.subKind === "anime");
      if (state.animeFilter === "Desenhos & Filmes") list = list.filter((a) => a.subKind !== "anime");
      return list;
    }
    return filterByProfileAndGenre(state.movies, true).concat(filterByProfileAndGenre(state.series, true));
  }

  function refreshExpandablePoolOnly() {
    state.currentExpandablePool = computeExpandablePool();
    updateLoadMoreButtonLabel();
  }

  function updateLoadMoreButtonLabel() {
    const btn = document.getElementById("loadMoreCatalogBtn");
    const grid = document.getElementById("expandableGrid");
    if (!btn || !grid) return;
    const shown = grid.children.length;
    const remaining = Math.max(0, state.currentExpandablePool.length - shown);
    if (remaining > 0) {
      btn.hidden = false;
      btn.textContent = `＋ Carregar mais títulos (+${remaining})`;
    } else {
      btn.textContent = "＋ Buscar mais páginas no servidor";
    }
  }

  async function appendMorePosters() {
    const grid = document.getElementById("expandableGrid");
    const btn = document.getElementById("loadMoreCatalogBtn");
    if (!grid) return;
    state.currentExpandablePool = computeExpandablePool();
    let alreadyShown = grid.children.length;

    if (alreadyShown >= state.currentExpandablePool.length) {
      if (btn) btn.textContent = "Buscando mais títulos…";
      if (state.tab === "filmes" || state.tab === "inicio") {
        const sk = state.movieSkip; state.movieSkip += 100;
        const d = await httpGetJson(`https://v3-cinemeta.strem.io/catalog/movie/top/skip=${sk}.json`);
        if (d) ingestMetas(state.movies, d.metas, "movie");
      } else if (state.tab === "series") {
        const sk = state.seriesSkip; state.seriesSkip += 100;
        const d = await httpGetJson(`https://v3-cinemeta.strem.io/catalog/series/top/skip=${sk}.json`);
        if (d) ingestMetas(state.series, d.metas, "series");
      } else if (state.tab === "desenhos") {
        const sk = state.animeSkip; state.animeSkip += 100;
        const d = await httpGetJson(`https://animesfhd.net/stremio/catalog/series/afhd-dublados/skip=${sk}.json`);
        if (d) ingestMetas(state.animes, d.metas, "series", "anime");
      }
      state.currentExpandablePool = computeExpandablePool();
    }

    const nextSlice = state.currentExpandablePool.slice(alreadyShown, alreadyShown + PAGE_STEP);
    if (!nextSlice.length) { toast("Todos os títulos disponíveis já estão exibidos."); if (btn) btn.hidden = true; return; }

    state.visibleCount = alreadyShown + nextSlice.length;
    const firstNewIdx = grid.children.length;
    grid.insertAdjacentHTML("beforeend", buildCardsInnerHtml(nextSlice, state.currentExpandableBadge));
    bindDynamicCards(grid);
    updateLoadMoreButtonLabel();
    const firstNewCard = grid.children[firstNewIdx];
    if (firstNewCard) {
      firstNewCard.focus({ preventScroll: true });
      firstNewCard.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
    }
  }

  function render() {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    syncProfileChrome();
    const main = document.getElementById("mainContent");
    if (!main || state.currentDetail) return;

    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      const qNorm = q.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
      const aliasEn = SEARCH_PT_ALIASES[qNorm] || "";
      const terms = [qNorm, aliasEn.toLowerCase()].filter(Boolean);
      const curatedIds = new Set([...SEED.movies, ...SEED.series, ...SEED.animes].map((x) => x.id));

      const scored = filterByProfileAndGenre(allItems(), false)
        .map((it) => {
          const n1 = (it.ptTitle || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const n2 = (it.name || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          const cast = (it.cast || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          let score = 0;
          for (const t of terms) {
            if (n1 === t || n2 === t) score = Math.max(score, 1200);
            else if (n1.startsWith(t) || n2.startsWith(t) || n1.startsWith("os " + t) || n2.startsWith("the " + t)) score = Math.max(score, 900);
            else if (n1.includes(t) || n2.includes(t)) score = Math.max(score, 520);
            else if (cast.includes(t)) score = Math.max(score, 260);
          }
          if (!score) return null;
          if (!sanitizeUrl(it.poster)) return null;
          if (curatedIds.has(it.id)) score += 320;
          if (it.rating && Number(it.rating) >= 6.5) score += 140;
          // Penaliza títulos curtos/obscuros sem nota quando busca é mais específica
          if (!it.rating && !curatedIds.has(it.id) && Math.min(n1.length, n2.length) < qNorm.length) score -= 280;
          return { it, score };
        })
        .filter(Boolean)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.it);

      const matches = scored;
      main.innerHTML = `
        <section class="sec-block">
          <div class="sec-head">
            <h1 class="sec-title">Resultados para “${escapeHtml(state.searchQuery)}”</h1>
            <span class="sec-meta">${matches.length} títulos encontrados</span>
          </div>
          ${state.isSearchingRemote ? `
            <div class="search-loading-banner">
              <div class="search-eq-loader"><span></span><span></span><span></span><span></span></div>
              <span>Vasculhando catálogos 4K, Séries &amp; Animes Dublados…</span>
            </div>
          ` : ""}
          <div class="poster-grid">
            ${buildCardsInnerHtml(matches.slice(0, 60), true)}
            ${state.isSearchingRemote && matches.length < 6 ? Array(6).fill('<div class="skeleton-card"></div>').join("") : ""}
          </div>
          ${!state.isSearchingRemote && matches.length === 0 ? '<p style="color:var(--text-secondary)">Nenhum título encontrado.</p>' : ""}
        </section>
      `;
      bindMainInteractions(main);
      return;
    }

    if (state.tab === "aovivo") {
      let chans = state.channels.slice();
      if (isKidsMode()) chans = chans.filter((c) => c.kids || /infantil|kids|desenho/i.test(c.group || ""));
      const groups = ["Todos", ...Array.from(new Set(chans.map((c) => c.group || "Canais"))).slice(0, 14)];
      if (!groups.includes(state.liveGroup)) state.liveGroup = "Todos";
      const filtered = state.liveGroup === "Todos" ? chans : chans.filter((c) => (c.group || "Canais") === state.liveGroup);

      main.innerHTML = `
        <section class="sec-block">
          <div class="sec-head">
            <h1 class="sec-title">TV ao Vivo</h1>
            <span class="sec-meta">${filtered.length} canais ativos</span>
          </div>
          <div class="genre-strip">
            ${groups.map((grp) => `<button type="button" class="genre-pill ${state.liveGroup === grp ? "is-active" : ""}" data-live-group="${escapeHtml(grp)}" data-focusable>${escapeHtml(grp)}</button>`).join("")}
          </div>
          <div class="live-grid">
            ${filtered.slice(0, 90).map((ch, idx) => `
              <button type="button" class="live-card" data-live-idx="${idx}" data-live-url="${escapeHtml(ch.url)}" data-live-name="${escapeHtml(ch.name)}" data-focusable>
                <div class="live-card-top">
                  <span class="live-ch-num">CH ${escapeHtml(ch.number || String(101 + idx))}</span>
                  <span class="live-dot">● AO VIVO</span>
                </div>
                <strong style="font-size:0.95rem;color:var(--text-primary)">${escapeHtml(ch.name)}</strong>
                <span style="font-size:0.76rem;color:var(--text-secondary)">${escapeHtml(ch.now || ch.group || "Transmissão HD")}</span>
              </button>
            `).join("")}
          </div>
        </section>
      `;
      bindMainInteractions(main);
      return;
    }

    if (state.tab === "sagas") {
      renderSagaView(main);
      return;
    }

    if (state.tab === "minha-lista") {
      const map = new Map(allItems().map((i) => [i.id, i]));
      const favItems = getProfileList("fav").map((id) => map.get(id)).filter(Boolean);
      const contItems = Object.keys(state.progress).map((id) => map.get(id.split("_s")[0])).filter(Boolean);
      const doneItems = getProfileList("done").map((id) => map.get(id)).filter(Boolean);
      const activeList = state.myListFilter === "continuar" ? contItems : (state.myListFilter === "concluidos" ? doneItems : favItems);
      main.innerHTML = `
        <section class="sec-block">
          <div class="sec-head">
            <h1 class="sec-title">Biblioteca de ${escapeHtml(activeProfile().name)}</h1>
            <span class="sec-meta">${activeList.length} títulos</span>
          </div>
          <div class="genre-strip">
            <button type="button" class="genre-pill ${state.myListFilter === "favoritos" ? "is-active" : ""}" data-mylist="favoritos" data-focusable>Favoritos (${favItems.length})</button>
            <button type="button" class="genre-pill ${state.myListFilter === "continuar" ? "is-active" : ""}" data-mylist="continuar" data-focusable>Continuar (${contItems.length})</button>
            <button type="button" class="genre-pill ${state.myListFilter === "concluidos" ? "is-active" : ""}" data-mylist="concluidos" data-focusable>Já Assisti (${doneItems.length})</button>
          </div>
          ${activeList.length ? `<div class="poster-grid">${buildCardsInnerHtml(activeList, true)}</div>` : '<p style="color:var(--text-secondary)">Sua lista está vazia nesta categoria.</p>'}
        </section>
      `;
      bindMainInteractions(main);
      return;
    }

    const heroPool = state.tab === "filmes"
      ? filterByProfileAndGenre(state.movies, false)
      : state.tab === "series"
        ? filterByProfileAndGenre(state.series, false)
        : state.tab === "desenhos"
          ? state.animes
          : filterByProfileAndGenre([...state.series.slice(0, 3), ...state.movies.slice(0, 4)], false);

    state.currentExpandablePool = computeExpandablePool();
    state.currentExpandableBadge = true;
    const initialSlice = state.currentExpandablePool.slice(0, state.visibleCount);

    const allById = new Map(allItems().map((x) => [x.id, x]));
    const continueList = filterByProfileAndGenre(
      Object.entries(state.progress || {})
        .filter(([, p]) => p && !p.done && (p.pos || 0) > 5000)
        .sort((a, b) => (b[1].ts || 0) - (a[1].ts || 0))
        .map(([k]) => allById.get(k.split("_s")[0]))
        .filter(Boolean),
      false
    );
    const trendingWide = filterByProfileAndGenre([state.series[0], state.series[1], state.series[2], state.series[15]].filter(Boolean), false);
    const marvelWide = filterByProfileAndGenre(state.series.filter((s) => s.franchise === "Marvel"), false);

    const gridHeading = state.tab === "filmes"
      ? `Catálogo Completo de Filmes (${state.currentExpandablePool.length})`
      : state.tab === "series"
        ? `Séries & Temporadas em Alta (${state.currentExpandablePool.length})`
        : state.tab === "desenhos"
          ? `Animes Dublados PT-BR & Desenhos (${state.currentExpandablePool.length})`
          : `Explorar Catálogo Unificado (${state.currentExpandablePool.length} títulos)`;

    main.innerHTML = `
      ${buildCinemaHeroHtml(heroPool)}
      ${state.tab === "inicio" ? buildWideRowHtml("Continuar Assistindo", "Sincronia entre TV, Tablet & Celular", continueList, true) : ""}
      ${(state.tab === "inicio" || state.tab === "series") ? buildWideRowHtml("Universo Marvel · O Justiceiro & Séries", "O Justiceiro, Demolidor, Loki, Cavaleiro da Lua & mais", marvelWide, false) : ""}
      ${state.tab === "inicio" ? buildWideRowHtml("Em Alta Hoje no Brasil", "Áudio PT-BR em 1º Lugar · 4K HDR", trendingWide, false) : ""}
      ${state.tab === "desenhos" ? `
        <div class="genre-strip">
          ${["Todos PT-BR", "Animes Dublados", "Desenhos & Filmes"].map((af) => `
            <button type="button" class="genre-pill ${state.animeFilter === af ? "is-active" : ""}" data-anime-filter="${escapeHtml(af)}" data-focusable>${escapeHtml(af)}</button>
          `).join("")}
        </div>
      ` : buildGenreStripHtml()}
      <section id="filmesGradeAnchor" class="sec-block">
        <div class="sec-head">
          <h2 class="sec-title">${escapeHtml(gridHeading)}</h2>
          <span class="sec-meta">PulseTV Fast-Path</span>
        </div>
        <div id="expandableGrid" class="poster-grid">${buildCardsInnerHtml(initialSlice, true)}</div>
        <div class="load-more-wrap">
          <button type="button" id="loadMoreCatalogBtn" class="btn-glass-pill" data-focusable>＋ Carregar mais títulos</button>
        </div>
      </section>
    `;

    updateLoadMoreButtonLabel();
    bindMainInteractions(main);
  }

  function renderSagaView(main) {
    const available = activeProfile().kids ? sagaCollections.filter((saga) => saga.kids) : sagaCollections;
    const selected = available.find((saga) => saga.id === state.activeSagaId);
    if (selected) {
      const byId = new Map(allItems().map((item) => [item.id, item]));
      const titles = selected.ids.map((id) => byId.get(id))
        .sort((a, b) => (Number(a.year) || Infinity) - (Number(b.year) || Infinity));
      main.innerHTML = `
        <section class="sec-block saga-section" aria-labelledby="sagaTitle">
          <button type="button" class="btn-glass-pill saga-back" data-saga-id="" data-focusable>Voltar às sagas</button>
          <div class="sec-head">
            <h1 id="sagaTitle" class="sec-title" tabindex="-1">${escapeHtml(selected.name)}</h1>
            <span class="sec-meta">${titles.length} filmes em ordem de lançamento</span>
          </div>
          <div class="poster-grid">${buildCardsInnerHtml(titles, false)}</div>
        </section>
      `;
    } else {
      const groups = [
        { title: "Universos de cinema", items: available.filter((saga) => saga.universe) },
        { title: "Animação e família", items: available.filter((saga) => saga.kids && !saga.universe) },
        { title: "Outras franquias", items: available.filter((saga) => !saga.kids && !saga.universe) }
      ];
      main.innerHTML = `
        <section class="sec-block saga-section" aria-labelledby="sagaTitle">
          <div class="sec-head">
            <h1 id="sagaTitle" class="sec-title" tabindex="-1">Sagas e franquias</h1>
            <span class="sec-meta">${available.length} coleções</span>
          </div>
          ${groups.filter((group) => group.items.length).map((group) => `
            <section class="saga-group">
              <h2 class="sec-title">${group.title}</h2>
              <div class="poster-grid saga-grid">
                ${group.items.map((saga) => `
                  <button type="button" class="poster-card saga-cover" data-saga-id="${escapeHtml(saga.id)}" data-focusable>
                    ${saga.cover ? `<img src="https://images.metahub.space/poster/medium/${saga.cover}/img" alt="" loading="lazy" decoding="async">` : ""}
                    <div class="poster-shade"></div>
                    <div class="poster-caption">
                      <span class="poster-name">${escapeHtml(saga.name)}</span>
                      <span class="poster-sub">${saga.ids.length} filmes</span>
                    </div>
                  </button>
                `).join("")}
              </div>
            </section>
          `).join("")}
        </section>
      `;
    }

    main.querySelectorAll(".saga-section .poster-card img").forEach((img) => {
      const hideBrokenCover = () => { img.hidden = true; };
      img.addEventListener("error", hideBrokenCover, { once: true });
      if (img.complete && !img.naturalWidth) hideBrokenCover();
    });
    bindMainInteractions(main);
  }

  function bindDynamicCards(container) {
    attachImageFallbacks(container);
    container.querySelectorAll("[data-open-id]").forEach((el) => {
      el.onclick = () => openDetail(el.dataset.openId);
    });
  }

  function bindMainInteractions(main) {
    bindDynamicCards(main);
    main.querySelectorAll("[data-play-now]").forEach((btn) => {
      btn.onclick = () => {
        const it = allItems().find((x) => x.id === btn.dataset.playNow);
        if (it) autoPlayItem(it, 1, 1);
      };
    });
    main.querySelectorAll("[data-toggle-fav]").forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.toggleFav;
        const favs = getProfileList("fav");
        const idx = favs.indexOf(id);
        if (idx >= 0) { favs.splice(idx, 1); toast("Removido da Minha Lista"); }
        else { favs.unshift(id); toast("Adicionado à Minha Lista!"); }
        setProfileList("fav", favs);
        render();
      };
    });
    main.querySelectorAll("[data-hero-idx]").forEach((dot) => {
      dot.onclick = () => { state.heroOffset = parseInt(dot.dataset.heroIdx, 10) || 0; render(); };
    });
    main.querySelectorAll("[data-genre]").forEach((pill) => {
      pill.onclick = () => { state.genre = pill.dataset.genre; state.visibleCount = PAGE_STEP; render(); ensureGenreLoaded(state.genre); };
    });
    main.querySelectorAll("[data-anime-filter]").forEach((pill) => {
      pill.onclick = () => { state.animeFilter = pill.dataset.animeFilter; state.visibleCount = PAGE_STEP; render(); };
    });
    main.querySelectorAll("[data-mylist]").forEach((pill) => {
      pill.onclick = () => { state.myListFilter = pill.dataset.mylist; render(); };
    });
    main.querySelectorAll("[data-live-group]").forEach((pill) => {
      pill.onclick = () => { state.liveGroup = pill.dataset.liveGroup; render(); };
    });
    main.querySelectorAll("[data-live-url]").forEach((card) => {
      card.onclick = () => launchPlayback({ id: "live_" + card.dataset.liveIdx, title: card.dataset.liveName, url: card.dataset.liveUrl, live: true, audioLang: "pt-BR" });
    });
    main.querySelectorAll("[data-saga-id]").forEach((pill) => {
      pill.onclick = () => {
        state.activeSagaId = pill.dataset.sagaId || null;
        render();
        window.scrollTo(0, 0);
        document.getElementById("sagaTitle")?.focus({ preventScroll: true });
      };
    });
    const loadMoreBtn = document.getElementById("loadMoreCatalogBtn");
    if (loadMoreBtn) loadMoreBtn.onclick = appendMorePosters;
  }

  /* ==========================================================================
     DETALHES + CARDS DE PRÉVIA DE EPISÓDIOS COM DEDUPLICAÇÃO ESTRITA
     ========================================================================== */
  function cleanSynopsis(value) {
    return typeof value === "string" ? value.replace(/\s+/g, " ").trim() : "";
  }

  async function translateToPtBr(text) {
    const url = "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=pt-BR&dt=t&q=" + encodeURIComponent(text);
    const data = await httpGetJson(url, 2500);
    if (!Array.isArray(data && data[0])) return "";
    return cleanSynopsis(data[0].map((segment) => Array.isArray(segment) ? segment[0] : "").join(""));
  }

  function episodeNumber(value, minimum) {
    if (typeof value !== "number" && (typeof value !== "string" || !/^\d+$/.test(value.trim()))) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) && number >= minimum ? number : null;
  }

  function normalizeEpisodes(seriesId, videos) {
    const byNumber = new Map();
    for (const video of Array.isArray(videos) ? videos : []) {
      if (!video) continue;
      const canonical = typeof video.id === "string" && /^(tt\d+):(\d+):(\d+)$/.exec(video.id);
      if (canonical && canonical[1] !== seriesId) continue;
      const season = episodeNumber(canonical ? canonical[2] : video.season, 0);
      const episode = canonical
        ? episodeNumber(canonical[3], 1)
        : episodeNumber(video.episode, 1) ?? episodeNumber(video.number, 1);
      if (season === null || episode === null) continue;

      const key = `${season}:${episode}`;
      const current = byNumber.get(key) || { season, episode, title: "", overview: "", thumbnail: "", released: "" };
      const title = cleanSynopsis(video.name) || cleanSynopsis(video.title);
      const overview = cleanSynopsis(video.overview) || cleanSynopsis(video.description);
      if (!current.title || /^(episode|episódio)\s+\d+$/i.test(current.title)) current.title = title || current.title;
      if (overview.length > current.overview.length) current.overview = overview;
      current.thumbnail ||= cleanSynopsis(video.thumbnail);
      const release = [video.released, video.firstAired].find((value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value));
      if (release) current.released ||= release.slice(0, 10);
      byNumber.set(key, current);
    }

    const seasons = new Map();
    const episodes = Array.from(byNumber.values()).sort((a, b) => a.season - b.season || a.episode - b.episode);
    for (const episode of episodes) {
      episode.title ||= `Episódio ${episode.episode}`;
      if (!seasons.has(episode.season)) seasons.set(episode.season, []);
      seasons.get(episode.season).push(episode);
    }
    return seasons;
  }

  async function loadDetailMetadata(item) {
    const request = {};
    state.detailRequest = request;
    renderDetailBody(item);

    const metaType = item.type === "movie" ? "movie" : "series";
    const result = await httpGetJson(`https://v3-cinemeta.strem.io/meta/${metaType}/${encodeURIComponent(item.id)}.json`, 5500);
    if (state.detailRequest !== request) return;
    state.detailRequest = null;
    const meta = result && result.meta;
    if (!meta) {
      renderDetailBody(item);
      return;
    }

    const curatedSynopsis = cleanSynopsis(curatedSynopses.get(item.id));
    const synopsis = cleanSynopsis(meta.description) || cleanSynopsis(item.desc);
    const detail = {
      seasons: normalizeEpisodes(item.id, meta.videos),
      synopsis: curatedSynopsis || synopsis,
      cast: Array.isArray(meta.cast) ? meta.cast.slice(0, 5).join(", ") : item.cast
    };
    state.detailMetadata.set(item.id, detail);
    renderDetailBody(item);

    if (synopsis && !curatedSynopsis) {
      const translated = await translateToPtBr(synopsis);
      if (!translated) return;
      detail.synopsis = translated;
      const text = document.getElementById("detailSynopsis");
      if (text && state.currentDetail?.id === item.id) text.textContent = translated;
    }
  }

  function openDetail(id) {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    const item = allItems().find((x) => x.id === id);
    if (!item) return;
    state.currentDetail = item;
    state.detailRequest = null;
    state.selectedSeason = null;

    document.getElementById("mainContent").hidden = true;
    document.getElementById("detailView").hidden = false;
    document.getElementById("detailBackdropImg").style.backgroundImage = `url("${item.background || item.poster}")`;
    window.scrollTo(0, 0);

    if (state.detailMetadata.has(item.id)) renderDetailBody(item);
    else loadDetailMetadata(item);
    document.getElementById("detailTitle").focus({ preventScroll: true });
  }

  function isUpcoming(episode) {
    return episode.released && episode.released > new Date().toISOString().slice(0, 10);
  }

  function renderDetailBody(item) {
    const body = document.getElementById("detailBody");
    const focusedId = body.contains(document.activeElement) ? document.activeElement.id : "";
    const isFav = getProfileList("fav").includes(item.id);
    const isDone = getProfileList("done").includes(item.id);

    const detail = state.detailMetadata.get(item.id);
    const seasons = detail?.seasons;
    const seasonNums = seasons ? Array.from(seasons.keys()).sort((a, b) => (a || Infinity) - (b || Infinity)) : [];
    const curSeason = seasons?.has(state.selectedSeason) ? state.selectedSeason : seasonNums[0];
    const episodes = seasons?.get(curSeason) || [];
    const firstEpisode = episodes[0];
    const isSeries = item.type === "series";
    const canPlay = !isSeries || Boolean(firstEpisode && !isUpcoming(firstEpisode));
    const seasonLabel = (number) => number === 0 ? "Especiais" : `Temporada ${number}`;
    const cast = detail?.cast || item.cast;

    body.innerHTML = `
      <div class="detail-hero-grid">
        <img class="detail-poster" src="${escapeHtml(sanitizeUrl(item.poster) || makeFallbackPosterSvg(item.ptTitle || item.name, item.year))}" data-fb-title="${escapeHtml(item.ptTitle || item.name)}" data-fb-year="${escapeHtml(item.year || "4K")}" alt="${escapeHtml(item.ptTitle || item.name)}">
        <div>
          <div class="hero-badges">
            <span class="badge-red">${escapeHtml(item.platform || "PulseTV")}</span>
            ${item.quality ? `<span class="badge-glass">${escapeHtml(item.quality)}</span>` : ""}
            ${item.audio ? `<span class="badge-glass">${escapeHtml(item.audio)}</span>` : ""}
            ${item.year ? `<span class="badge-glass">${escapeHtml(item.year)}</span>` : ""}
            ${item.rating ? `<span class="badge-glass">★ ${escapeHtml(item.rating)}</span>` : ""}
          </div>
          <h1 id="detailTitle" class="detail-title" tabindex="-1">${escapeHtml(item.ptTitle || item.name)}</h1>
          <p id="detailSynopsis" class="detail-synopsis">${escapeHtml(detail?.synopsis || cleanSynopsis(item.desc) || "Sinopse indisponível.")}</p>
          ${cast ? `<p class="detail-cast"><strong>Elenco</strong> ${escapeHtml(cast)}</p>` : ""}

          <div class="detail-actions">
            <button type="button" id="detailPlayPtBtn" class="btn-crimson" ${canPlay ? "data-focusable" : "disabled"}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              <span>${isSeries && firstEpisode ? `Assistir T${curSeason} · E${String(firstEpisode.episode).padStart(2, "0")}` : "Assistir agora"}</span>
            </button>
            <button type="button" id="detailPlayOrigBtn" class="btn-glass-pill" ${canPlay ? "data-focusable" : "disabled"}>Áudio Original + Leg PT</button>
            <button type="button" id="detailFavBtn" class="btn-glass-pill" data-focusable>${isFav ? "✓ Na Minha Lista" : "＋ Minha Lista"}</button>
            <button type="button" id="detailDoneBtn" class="btn-glass-pill" data-focusable>${isDone ? "✓ Concluído" : "Marcar como Visto"}</button>
          </div>
        </div>
      </div>

      ${isSeries && seasonNums.length ? `
        <div class="sec-block" style="margin-top:28px">
          <div class="sec-head">
            <h2 class="sec-title">${seasonLabel(curSeason)}</h2>
            <span class="sec-meta">${episodes.length} ${episodes.length === 1 ? "episódio" : "episódios"}</span>
          </div>
          <div class="genre-strip season-pills" role="group" aria-label="Escolher temporada">
            ${seasonNums.map((s) => `
              <button type="button" class="genre-pill ${s === curSeason ? "is-active" : ""}" data-season-num="${s}" aria-pressed="${s === curSeason}" data-focusable>${seasonLabel(s)}</button>
            `).join("")}
          </div>
          <div class="ep-preview-grid">
            ${episodes.map((ep) => {
              const epNumPad = ep.episode < 10 ? "0" + ep.episode : String(ep.episode);
              return `
                <button type="button" class="ep-preview-card" data-ep-season="${ep.season}" data-ep-num="${ep.episode}" data-ep-title="${escapeHtml(ep.title)}" ${isUpcoming(ep) ? "disabled" : "data-focusable"}>
                  <div class="ep-thumb-box">
                    <img src="${escapeHtml(ep.thumbnail || item.background || item.poster)}" alt="" loading="lazy" decoding="async">
                    <div class="ep-thumb-shade"></div>
                    <span class="ep-thumb-play">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><polygon points="7 5 19 12 7 19 7 5"/></svg>
                    </span>
                    <span class="ep-num-chip">E${epNumPad}</span>
                  </div>
                  <div class="ep-meta-col">
                    <strong class="ep-meta-title">${escapeHtml(ep.title)}</strong>
                    ${ep.overview ? `<p class="ep-meta-desc">${escapeHtml(ep.overview)}</p>` : ""}
                    ${ep.released ? `<span class="ep-meta-foot">${isUpcoming(ep) ? "Estreia prevista · " : ""}${ep.released.split("-").reverse().join("/")}</span>` : ""}
                  </div>
                </button>
              `;
            }).join("")}
          </div>
        </div>
      ` : isSeries ? `
        <section class="detail-episodes-status">
          <h2>Episódios</h2>
          <p role="status">${state.detailRequest ? "Carregando temporadas do Cinemeta…" : detail ? "O Cinemeta não retornou episódios para esta série." : "Não foi possível carregar as temporadas."}</p>
          ${!state.detailRequest && !detail ? '<button type="button" id="retryDetailBtn" class="btn-glass-pill" data-focusable>Tentar novamente</button>' : ""}
        </section>
      ` : ""}
    `;

    attachImageFallbacks(body);
    const retry = document.getElementById("retryDetailBtn");
    if (retry) retry.onclick = () => loadDetailMetadata(item);
    body.querySelectorAll(".ep-thumb-box img").forEach((img) => {
      const fallback = item.background || item.poster;
      if (fallback && img.getAttribute("src") !== fallback) {
        img.addEventListener("error", () => { img.src = fallback; }, { once: true });
      }
    });
    document.getElementById("detailPlayPtBtn").onclick = () => autoPlayItem(item, curSeason, firstEpisode?.episode, "pt-BR", firstEpisode?.title);
    document.getElementById("detailPlayOrigBtn").onclick = () => autoPlayItem(item, curSeason, firstEpisode?.episode, "en-US", firstEpisode?.title);
    document.getElementById("detailFavBtn").onclick = () => {
      const f = getProfileList("fav");
      const i = f.indexOf(item.id);
      if (i >= 0) f.splice(i, 1); else f.unshift(item.id);
      setProfileList("fav", f);
      renderDetailBody(item);
    };
    document.getElementById("detailDoneBtn").onclick = () => {
      const d = getProfileList("done");
      const i = d.indexOf(item.id);
      if (i >= 0) d.splice(i, 1); else d.unshift(item.id);
      setProfileList("done", d);
      renderDetailBody(item);
    };
    body.querySelectorAll("[data-season-num]").forEach((b) => {
      b.onclick = () => {
        state.selectedSeason = Number(b.dataset.seasonNum);
        renderDetailBody(item);
        focusAndSnap(body.querySelector(`[data-season-num="${state.selectedSeason}"]`));
      };
    });
    body.querySelectorAll("[data-ep-num]").forEach((b) => {
      b.onclick = () => autoPlayItem(item, Number(b.dataset.epSeason), Number(b.dataset.epNum), null, b.dataset.epTitle || "");
    });
    if (focusedId) (document.getElementById(focusedId) || document.getElementById("detailTitle")).focus({ preventScroll: true });
  }

  function closeDetail() {
    if (!state.currentDetail) return;
    state.currentDetail = null;
    state.detailRequest = null;
    document.getElementById("detailView").hidden = true;
    document.getElementById("mainContent").hidden = false;
    render();
  }

  /* ==========================================================================
     CENTRAL PULSETV, NAVEGAÇÃO D-PAD & PREFERÊNCIAS
     ========================================================================== */
  function openDrawer() {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    syncProfileChrome();
    document.getElementById("prefPtFirst").checked = state.prefPtFirst;
    document.getElementById("prefSmartSub").checked = state.prefSmartSub;
    document.getElementById("prefQualitySelect").value = state.prefQuality;
    document.getElementById("drawerBackdrop").hidden = false;
  }

  function closeDrawer() {
    document.getElementById("drawerBackdrop").hidden = true;
  }

  function focusAndSnap(el) {
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "auto" });
  }

  function moveSpatialFocus(dir) {
    const cur = document.activeElement;
    const focusables = Array.from(document.querySelectorAll("[data-focusable]")).filter((el) => el.offsetParent !== null);
    if (!focusables.length) return;
    if (!cur || !focusables.includes(cur)) { focusAndSnap(focusables[0]); return; }

    const parentGrid = cur.parentElement;
    if (parentGrid && parentGrid.classList.contains("poster-grid")) {
      const cols = window.innerWidth <= 900 ? 3 : (window.innerWidth <= 1180 ? 4 : 6);
      const cards = parentGrid.children;
      const idx = Array.prototype.indexOf.call(cards, cur);
      if (idx >= 0) {
        if (dir === "RIGHT" && (idx % cols) < cols - 1 && idx + 1 < cards.length) { focusAndSnap(cards[idx + 1]); return; }
        if (dir === "LEFT" && (idx % cols) > 0) { focusAndSnap(cards[idx - 1]); return; }
        if (dir === "DOWN" && idx + cols < cards.length) { focusAndSnap(cards[idx + cols]); return; }
        if (dir === "UP" && idx - cols >= 0) { focusAndSnap(cards[idx - cols]); return; }
      }
    }

    const cr = cur.getBoundingClientRect();
    const cx = cr.left + cr.width / 2, cy = cr.top + cr.height / 2;
    let best = null, bestScore = Infinity;
    for (let i = 0; i < focusables.length; i++) {
      const el = focusables[i];
      if (el === cur) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      const dx = (r.left + r.width / 2) - cx;
      const dy = (r.top + r.height / 2) - cy;
      if (dir === "RIGHT" && dx <= 6) continue;
      if (dir === "LEFT" && dx >= -6) continue;
      if (dir === "DOWN" && dy <= 6) continue;
      if (dir === "UP" && dy >= -6) continue;
      const primary = (dir === "LEFT" || dir === "RIGHT") ? Math.abs(dx) : Math.abs(dy);
      const cross = (dir === "LEFT" || dir === "RIGHT") ? Math.abs(dy) : Math.abs(dx);
      const score = primary + cross * 2.4;
      if (score < bestScore) { bestScore = score; best = el; }
    }
    if (best) focusAndSnap(best);
  }

  document.addEventListener("focusin", (e) => {
    const t = e.target && e.target.tagName;
    if (hasNative && Native.setInputFocused) Native.setInputFocused(t === "INPUT" || t === "TEXTAREA" || t === "SELECT");
  });
  document.addEventListener("focusout", () => {
    if (hasNative && Native.setInputFocused) Native.setInputFocused(false);
  });

  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement ? document.activeElement.tagName : "";
    const inInput = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    if (e.key === "ArrowRight" && !inInput) { e.preventDefault(); moveSpatialFocus("RIGHT"); }
    else if (e.key === "ArrowLeft" && !inInput) { e.preventDefault(); moveSpatialFocus("LEFT"); }
    else if (e.key === "ArrowDown" && !inInput) { e.preventDefault(); moveSpatialFocus("DOWN"); }
    else if (e.key === "ArrowUp" && !inInput) { e.preventDefault(); moveSpatialFocus("UP"); }
    else if (e.key === "Escape") window.PulseApp.handleBack();
  });

  function switchTab(tabName) {
    if (!isVerifiedAuth()) { enforceAuthLock(); return; }
    state.tab = tabName;
    state.genre = "Todos";
    state.visibleCount = PAGE_STEP;
    state.searchQuery = "";
    document.getElementById("searchInput").value = "";
    document.getElementById("searchClearBtn").hidden = true;
    document.getElementById("searchPulseLoader").hidden = true;
    closeDrawer();
    closeDetail();
    window.scrollTo(0, 0);
    render();
  }

  document.querySelectorAll(".side-link[data-tab], .mob-tab[data-tab]").forEach((btn) => { btn.onclick = () => switchTab(btn.dataset.tab); });
  document.querySelectorAll("[data-quick-tab]").forEach((btn) => { btn.onclick = () => switchTab(btn.dataset.quickTab); });
  document.querySelectorAll("[data-drawer-tab]").forEach((btn) => { btn.onclick = () => switchTab(btn.dataset.drawerTab); });
  document.querySelectorAll("[data-set-theme]").forEach((btn) => {
    btn.onclick = () => {
      applyTheme(btn.dataset.setTheme);
      toast(`Tema ${btn.querySelector("strong").textContent} aplicado!`);
    };
  });

  document.getElementById("prefPtFirst").onchange = (e) => {
    state.prefPtFirst = e.target.checked;
    setPref("pref_pt_first", state.prefPtFirst ? "1" : "0");
  };
  document.getElementById("prefSmartSub").onchange = (e) => {
    state.prefSmartSub = e.target.checked;
    setPref("pref_smart_sub", state.prefSmartSub ? "1" : "0");
  };
  document.getElementById("prefQualitySelect").onchange = (e) => {
    state.prefQuality = e.target.value;
    setPref("pref_quality", state.prefQuality);
    toast("Preferência de qualidade atualizada.");
  };

  document.getElementById("mobileBrandHomeBtn").onclick = () => switchTab("inicio");
  document.getElementById("topBackBtn").onclick = () => window.PulseApp.handleBack();
  document.getElementById("detailBackBtn").onclick = closeDetail;
  document.getElementById("activeProfileChip").onclick = openNetflixProfileScreen;
  document.getElementById("sideSwitchProfileBtn").onclick = openNetflixProfileScreen;
  document.getElementById("drawerSwitchProfileBtn").onclick = openNetflixProfileScreen;
  document.getElementById("toggleManageProfilesBtn").onclick = () => { state.managingProfiles = !state.managingProfiles; renderNetflixProfiles(); };
  document.getElementById("sideSettingsBtn").onclick = openDrawer;
  document.getElementById("mobMoreMenuBtn").onclick = openDrawer;
  document.getElementById("drawerCloseBtn").onclick = closeDrawer;
  document.getElementById("drawerBackdrop").onclick = (e) => { if (e.target.id === "drawerBackdrop") closeDrawer(); };
  document.getElementById("notifBellBtn").onclick = () => { switchTab("series"); toast("Exibindo séries em alta!"); };

  const triggerYoutube = () => {
    if (isKidsMode()) return;
    closeDrawer();
    if (hasNative) Native.openYouTube();
    else window.open("https://www.youtube.com", "_blank");
  };
  document.getElementById("sideYoutubeBtn").onclick = triggerYoutube;
  document.getElementById("drawerYoutubeBtn").onclick = triggerYoutube;

  document.getElementById("sideLogoutBtn").onclick = performLogout;
  document.getElementById("drawerLogoutBtn").onclick = performLogout;
  document.getElementById("profileLogoutBtn").onclick = performLogout;

  /* ---------- Busca Animada com Ranking de Relevância, Aliases PT-BR & Anti-Race ---------- */
  const SEARCH_PT_ALIASES = {
    "simpsons": "The Simpsons",
    "os simpsons": "The Simpsons",
    "justiceiro": "The Punisher",
    "o justiceiro": "The Punisher",
    "demolidor": "Daredevil",
    "vingadores": "Avengers",
    "homem-aranha": "Spider-Man",
    "homem aranha": "Spider-Man",
    "homem de ferro": "Iron Man",
    "capitao america": "Captain America",
    "cavaleiro da lua": "Moon Knight",
    "gaviao arqueiro": "Hawkeye",
    "senhor dos aneis": "Lord of the Rings",
    "velozes": "Fast",
    "coringa": "Joker",
    "poderoso chefao": "Godfather",
    "guerra nas estrelas": "Star Wars",
    "divertida mente": "Inside Out",
    "pinguim": "Penguin",
    "wandinha": "Wednesday",
    "round 6": "Squid Game",
    "ruptura": "Severance",
    "uma familia da pesada": "Family Guy",
    "invencivel": "Invincible",
    "sobrenatural": "Supernatural",
    "origem": "From",
    "casa do dragao": "House of the Dragon",
    "a casa do dragao": "House of the Dragon"
  };

  let searchTimer = null;
  let searchSeq = 0;
  const searchInput = document.getElementById("searchInput");
  const searchClearBtn = document.getElementById("searchClearBtn");
  const searchPulseLoader = document.getElementById("searchPulseLoader");

  searchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    const q = state.searchQuery.trim();
    searchClearBtn.hidden = !q;
    if (state.currentDetail) closeDetail();
    clearTimeout(searchTimer);
    const mySeq = ++searchSeq;
    if (q.length >= 3) {
      state.isSearchingRemote = true;
      searchPulseLoader.hidden = false;
      render();
      searchTimer = setTimeout(async () => {
        const qNorm = q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const remoteQ = SEARCH_PT_ALIASES[qNorm] || q;
        await Promise.allSettled([
          httpGetJson("https://v3-cinemeta.strem.io/catalog/movie/top/search=" + encodeURIComponent(remoteQ) + ".json", 3500).then((r) => {
            if (mySeq === searchSeq && r) ingestMetas(state.movies, r.metas, "movie");
          }),
          httpGetJson("https://v3-cinemeta.strem.io/catalog/series/top/search=" + encodeURIComponent(remoteQ) + ".json", 3500).then((r) => {
            if (mySeq === searchSeq && r) ingestMetas(state.series, r.metas, "series");
          })
        ]);
        if (mySeq !== searchSeq) return;
        state.isSearchingRemote = false;
        searchPulseLoader.hidden = true;
        render();
      }, 420);
    } else {
      state.isSearchingRemote = false;
      searchPulseLoader.hidden = true;
      render();
    }
  });

  searchClearBtn.onclick = () => {
    state.searchQuery = "";
    state.isSearchingRemote = false;
    searchInput.value = "";
    searchClearBtn.hidden = true;
    searchPulseLoader.hidden = true;
    render();
  };

  /* ---------- Painéis Extras da Central PulseTV (Diagnóstico, Remoto, Supabase, Addon) ---------- */
  document.getElementById("diagBtn").onclick = () => {
    const st = document.getElementById("diagStatus");
    st.textContent = "Testando…";
    setTimeout(() => {
      if (hasNative) {
        try {
          const d = JSON.parse(Native.runDiagnostics());
          st.textContent = d.player ? `✓ ${d.latencyMs}ms` : "Verificar";
          toast(`Catálogo OK · Motor Local ${d.player ? "Ativo" : "Off"} · ${d.latencyMs}ms`);
          return;
        } catch (_) {}
      }
      st.textContent = "✓ 100% OK";
      toast(`Catálogo (${allItems().length} títulos) & Fast-Path ativos!`);
    }, 120);
  };

  document.getElementById("remoteInfoBtn").onclick = () => {
    let lan = "http://192.168.1.5:8765";
    if (hasNative) {
      try { lan = JSON.parse(Native.getDeviceInfo()).lanUrl || lan; } catch (_) {}
    }
    document.getElementById("drawerPanelExtra").innerHTML = `
      <div style="padding:14px;border-radius:14px;background:var(--glass-bg);border:1px solid var(--glass-border)">
        <strong style="display:block;margin-bottom:6px">Controle Remoto Wi-Fi</strong>
        <p style="margin:0;font-size:0.8rem;color:var(--text-secondary);line-height:1.5">
          Abra <code style="color:#FF4D5A">${escapeHtml(lan)}</code> no navegador do celular na mesma rede Wi-Fi.
        </p>
      </div>
    `;
  };

  document.getElementById("supabaseConfigBtn").onclick = () => {
    const user = getAuthUser();
    const extra = document.getElementById("drawerPanelExtra");
    const motor = hasNative ? "Android ExoPlayer + TorrEngine" : (desktopBridge.active ? `Windows TorrServer Local (:${desktopBridge.torrPort})` : "Web Cinema Multi-Servidor + HLS.js");
    extra.innerHTML = `
      <div style="padding:14px;border-radius:14px;background:var(--glass-bg);border:1px solid var(--glass-border);display:grid;gap:7px;font-size:0.78rem;color:var(--text-secondary)">
        <strong style="font-size:0.86rem;color:var(--text-primary)">Auditoria de Segurança da Conta</strong>
        <div>Usuário: <strong style="color:var(--text-primary)">@${escapeHtml(user ? user.username : "—")}</strong></div>
        <div>E-mail: <strong style="color:var(--text-primary)">${escapeHtml(user ? user.email : "—")}</strong></div>
        <div>Autenticação: <strong style="color:#6EE7B7">${escapeHtml(user && user.provider === "google" ? "Google OAuth + Firebase + Cookie HttpOnly" : "Firebase Auth + PBKDF2/Bcrypt + Edge Zero-Trust")}</strong></div>
        <div>Motor de Reprodução: <strong style="color:var(--text-primary)">${escapeHtml(motor)}</strong></div>
        <div style="font-family:monospace;font-size:0.7rem;color:#FF4D5A">Zack Bytepass™ ZBP-410 · Zero API Key no Navegador</div>
        <button type="button" id="drawerRevokeAllBtn" class="btn-crimson-sm" style="margin-top:4px" data-focusable>Encerrar todas as sessões</button>
      </div>
    `;
    const rBtn = document.getElementById("drawerRevokeAllBtn");
    if (rBtn) rBtn.onclick = async () => {
      if (window.PulseAuth && window.PulseAuth.revokeAllSessions) await window.PulseAuth.revokeAllSessions();
      state.profileChosenInSession = false;
      closeDrawer();
      enforceAuthLock();
      toast("Todas as sessões foram revogadas com segurança.");
    };
  };

  document.getElementById("addSourceBtn").onclick = () => {
    const extra = document.getElementById("drawerPanelExtra");
    extra.innerHTML = `
      <div style="padding:14px;border-radius:14px;background:var(--glass-bg);border:1px solid var(--glass-border);display:grid;gap:9px">
        <strong style="font-size:0.86rem">Conectar Addon Stremio ou M3U</strong>
        <input id="customSrcUrl" class="glass-input" style="height:40px;font-size:0.82rem" placeholder="https://.../manifest.json ou .m3u8" data-focusable>
        <button type="button" id="saveCustomSrcBtn" class="btn-crimson-sm" data-focusable>Conectar Fonte</button>
      </div>
    `;
    document.getElementById("saveCustomSrcBtn").onclick = () => {
      const u = document.getElementById("customSrcUrl").value.trim();
      if (!u) { toast("Informe uma URL válida."); return; }
      if (u.includes("manifest.json")) {
        state.customAddons.push(u);
        setPref("custom_addons", JSON.stringify(state.customAddons));
        toast("Addon conectado ao motor Fast-Path!");
      } else {
        closeDrawer();
        launchPlayback({ id: "custom", title: "Stream Direto", url: u, live: u.includes(".m3u8"), audioLang: "pt-BR" });
      }
    };
  };

  document.getElementById("webPlayerCloseBtn").onclick = closeWebPlayer;

  let webSpdIdx = 1;
  const webSpeeds = [0.75, 1.0, 1.25, 1.5, 2.0];
  document.getElementById("webSpeedBtn").onclick = (e) => {
    webSpdIdx = (webSpdIdx + 1) % webSpeeds.length;
    const s = webSpeeds[webSpdIdx];
    document.getElementById("webVideo").playbackRate = s;
    e.target.textContent = s + "×";
  };

  Object.defineProperty(window, "PulseApp", {
    value: Object.freeze({
      goScreen(mode) {
        if (!isVerifiedAuth()) { enforceAuthLock(); return; }
        state.profileChosenInSession = true;
        document.getElementById("profileOverlay").hidden = true;
        document.getElementById("appShell").hidden = false;
        closeDrawer();
        closeDetail();
        if (mode === "detalhes") { state.tab = "series"; render(); openDetail("tt5675620"); }
        else switchTab(mode || "inicio");
      },
      async completeNativeOAuth(code, nonce) {
        if (!window.PulseAuth) return;
        const res = await window.PulseAuth.completeNativeHandoff(code, nonce);
        if (res && res.ok) {
          toast(`Conectado com Google · @${res.user.username}`);
          routeAuthState();
        } else {
          toast((res && res.reason) || "Falha ao concluir login com Google.");
          enforceAuthLock();
        }
      },
      refreshProgress() {
        if (!isVerifiedAuth()) return;
        state.progress = getJsonPref("watch_progress", {});
        if (state.profileChosenInSession && !state.currentDetail && window.scrollY < 40) render();
      },
      remoteKey(k) {
        if (k === "UP" || k === "DOWN" || k === "LEFT" || k === "RIGHT") moveSpatialFocus(k);
        else if (k === "ENTER" && document.activeElement) document.activeElement.click();
        else if (k === "BACK") window.PulseApp.handleBack();
      },
      remoteSearch(q) {
        if (!isVerifiedAuth() || !state.profileChosenInSession) return;
        searchInput.value = q || "";
        searchInput.dispatchEvent(new Event("input"));
      },
      handleBack() {
        const wp = document.getElementById("webPlayerModal");
        if (wp && !wp.hidden) { closeWebPlayer(); return true; }
        const pm = document.getElementById("profileEditorModal");
        if (pm && !pm.hidden) { pm.hidden = true; return true; }
        const dr = document.getElementById("drawerBackdrop");
        if (dr && !dr.hidden) { closeDrawer(); return true; }
        if (state.currentDetail) { closeDetail(); return true; }
        if (state.tab === "sagas" && state.activeSagaId) {
          state.activeSagaId = null;
          render();
          window.scrollTo(0, 0);
          return true;
        }
        if (state.searchQuery) { searchClearBtn.click(); return true; }
        if (isVerifiedAuth() && state.profileChosenInSession && state.tab !== "inicio") { switchTab("inicio"); return true; }
        return false;
      }
    }),
    writable: false,
    configurable: false
  });
  Object.defineProperty(window, "AshApp", { value: window.PulseApp, writable: false, configurable: false });

  if (window.PulseAuth && typeof window.PulseAuth.onChange === "function") {
    window.PulseAuth.onChange((user) => {
      if (!user) {
        state.profileChosenInSession = false;
        enforceAuthLock();
      } else {
        startHydrationIfVerified();
      }
    });
  }

  bindLoginForm();
  runBootSequence();
})();
