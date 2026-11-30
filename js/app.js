/* ==========================================================================
   PULSETV v3.0 — INTERATIVIDADE DO SITE OFICIAL
   ========================================================================== */
(() => {
  "use strict";


  const SCREENS = [
    {
      src: "assets/screens/inicio.png",
      title: "Início e destaques",
      desc: "Veja o que está em destaque e retome seus filmes e séries em Continuar Assistindo."
    },
    {
      src: "assets/screens/filmes-grade.png",
      title: "Filmes",
      desc: "Explore os filmes por gênero para escolher o que assistir."
    },
    {
      src: "assets/screens/perfis-netflix.png",
      title: "Perfis",
      desc: "Cada pessoa pode ter sua lista e seu progresso. Proteja perfis com PIN ou configure o modo infantil."
    },
    {
      src: "assets/screens/series.png",
      title: "Séries",
      desc: "Encontre suas séries e navegue pelas temporadas."
    },
    {
      src: "assets/screens/desenhos.png",
      title: "Animes e infantil",
      desc: "Explore animes e desenhos e encontre opções dubladas em português."
    },
    {
      src: "assets/screens/login-auth.png",
      title: "Login",
      desc: "Use seu código de acesso para entrar no PulseTV."
    },
    {
      src: "assets/screens/detalhes.png",
      title: "Detalhes",
      desc: "Confira a sinopse e escolha o episódio que quer assistir."
    }
  ];

  const REL = "https://github.com/zackdartdev/pulsetv/releases/download/v3.0.0";

  const DOWNLOADS = {
    android: {
      badge: "Versão 3.0.0",
      size: "APK Universal",
      title: "PulseTV para celular e tablet Android",
      desc: "Baixe no aparelho ou leia o QR Code com a câmera do celular.",
      mainUrl: `${REL}/PulseTV-Android.apk`,
      mainLabel: "Baixar PulseTV Android (.apk)",
      variants: [
        { label: "ARM64 (64 bits)", url: `${REL}/PulseTV-3.0.0-ARM64.apk` }
      ],
      steps: [
        "Aponte a câmera do celular para o QR Code ou toque em <strong>Baixar PulseTV Android</strong>.",
        "Abra o arquivo <code>PulseTV-Android.apk</code> e permita <strong>Instalar apps desconhecidos</strong>.",
        `Abra o PulseTV, faça login com seu código de acesso e escolha seu perfil.`
      ],
      qr: "assets/qr/qr-android.svg",
      qrTitle: "Aponte a câmera do celular",
      qrSub: "Abre o download no celular.",
      showQrSwitch: true
    },
    firestick: {
      badge: "Versão 3.0.0",
      size: "APK · 32 bits",
      title: "PulseTV para Amazon Fire TV Stick",
      desc: "Baixe a versão para Fire TV Stick.",
      mainUrl: `${REL}/PulseTV-3.0.0-FireStick.apk`,
      mainLabel: "Baixar versão Fire Stick (.apk)",
      variants: [
        { label: "Universal (.apk)", url: `${REL}/PulseTV-Android.apk` }
      ],
      steps: [
        "Na loja da Amazon no Fire Stick, instale o app gratuito <strong>Downloader</strong>.",
        "Ative a permissão de instalar apps pelo Downloader nas opções de desenvolvedor.",
        `Escaneie o QR Code ao lado e faça login com seu código de acesso.`
      ],
      qr: "assets/qr/qr-firestick.svg",
      qrTitle: "QR Code · Fire TV Stick",
      qrSub: "Link direto da versão leve 32 bits para Fire Stick.",
      showQrSwitch: false
    },
    androidtv: {
      badge: "Versão 3.0.0",
      size: "APK para TV",
      title: "PulseTV para Android TV & Google TV",
      desc: "Use o controle remoto para navegar no PulseTV na sua TV.",
      mainUrl: `${REL}/PulseTV-Android.apk`,
      mainLabel: "Baixar para Android TV (.apk)",
      variants: [
        { label: "32-bit TV Leve", url: `${REL}/PulseTV-3.0.0-FireStick.apk` }
      ],
      steps: [
        "Na Play Store da sua TV, instale o app <strong>Downloader</strong> ou Send Files to TV.",
        "Baixe o APK pelo botão ao lado ou escaneie o QR Code.",
        `Abra o PulseTV e entre com seu código de acesso.`
      ],
      qr: "assets/qr/qr-android.svg",
      qrTitle: "QR Code · Android TV",
      qrSub: "Escaneie no celular para baixar e enviar para sua TV.",
      showQrSwitch: false
    },
    windows: {
      badge: "Versão 3.0.0",
      size: "Instalador Windows · 7 ao 11",
      title: "PulseTV para Windows (7 ao 11)",
      desc: "Escolha o instalador ou uma das versões portáteis para Windows.",
      mainUrl: `${REL}/Instalar-PulseTV-3.0.0.exe`,
      mainLabel: "Baixar Instalador Windows (.exe)",
      variants: [
        { label: "Portátil x64 (.zip)", url: `${REL}/PulseTV-3.0.0-Win64.zip` },
        { label: "Portátil Win7 32-bit (.zip)", url: `${REL}/PulseTV-3.0.0-Win7-x86.zip` }
      ],
      steps: [
        "Baixe e execute <code>Instalar-PulseTV-3.0.0.exe</code> (ou extraia a versão Portátil).",
        "O aplicativo abre automaticamente em janela dedicada.",
        `Digite seu código de acesso e escolha seu perfil.`
      ],
      qr: "assets/qr/qr-site.svg",
      qrTitle: "Abrir site oficial no celular",
      qrSub: "Compartilhe o link oficial do PulseTV.",
      showQrSwitch: false
    },
    iphone: {
      badge: "Versão 3.0.0",
      size: "Perfil para iPhone",
      title: "PulseTV para iPhone (iOS)",
      desc: "Abra no Safari ou adicione o PulseTV à sua Tela de Início.",
      mainUrl: `${REL}/PulseTV-3.0.0-iPhone.mobileconfig`,
      mainLabel: "Baixar Perfil PulseTV iPhone",
      variants: [
        { label: "Abrir Direto no Safari", url: "app/index.html" }
      ],
      steps: [
        "Baixe o perfil <code>PulseTV-3.0.0-iPhone.mobileconfig</code> ou toque em <strong>Abrir Direto no Safari</strong>.",
        "No Safari, você também pode tocar em <em>Compartilhar › Adicionar à Tela de Início</em>.",
        `Entre com seu código de acesso e aproveite.`
      ],
      qr: "assets/qr/qr-site.svg",
      qrTitle: "Abrir no iPhone",
      qrSub: "Escaneie com a câmera do iPhone para abrir na hora.",
      showQrSwitch: false
    }
  };

  const toastEl = document.getElementById("toast");
  const toastText = document.getElementById("toastText");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl || !toastText) return;
    toastText.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2800);
  }

  const accessButtons = Array.from(document.querySelectorAll(".copy-code-btn"));
  const accessStatus = document.getElementById("visitCodeStatus");
  const codeFields = document.querySelectorAll("[data-visit-code]");
  const codePattern = /^P[A-F0-9]{11}$/;
  const visitorKey = "pulsetv_web_visitor_v1";
  const codeKey = "pulsetv_web_access_code_v1";
  let accessCode = "";
  let visitorId;

  function showAccessState(message, buttonText, disabled) {
    accessStatus.textContent = message;
    for (const button of accessButtons) {
      button.disabled = disabled;
      const label = button.querySelector(".copy-label");
      if (label) label.textContent = buttonText;
      button.setAttribute("aria-label", buttonText);
    }
  }

  function showAccessCode(code) {
    accessCode = code;
    for (const field of codeFields) field.textContent = code;
    showAccessState("Use este código no PulseTV em até três dispositivos.", "Copiar código", false);
  }

  async function requestAccessCode() {
    showAccessState("Gerando seu código de acesso…", "Aguarde", true);
    try {
      const savedCode = localStorage.getItem(codeKey);
      if (codePattern.test(savedCode || "")) {
        showAccessCode(savedCode);
        return;
      }
      visitorId ||= localStorage.getItem(visitorKey);
    } catch (_) {
      // In browsers with restricted storage, the code still works on this visit.
    }

    try {
      if (!/^[a-f0-9-]{36}$/i.test(visitorId || "")) visitorId = crypto.randomUUID();
      try { localStorage.setItem(visitorKey, visitorId); } catch (_) {}
      const config = window.PULSE_SEED.supabase;
      const response = await fetch(config.url + "/rest/v1/rpc/issue_pulse_web_code", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": config.anonKey,
          "Authorization": "Bearer " + config.anonKey
        },
        body: JSON.stringify({ p_visitor_id: visitorId }),
        signal: AbortSignal.timeout(8000)
      });
      if (!response.ok) throw new Error("Code service unavailable");
      const result = await response.json();
      if (!result.ok || !codePattern.test(result.code || "")) {
        if (result.reason === "capacity") {
          showAccessState("Todos os códigos desta rodada foram emitidos.", "Códigos esgotados", true);
          return;
        }
        throw new Error("Code not issued");
      }
      try { localStorage.setItem(codeKey, result.code); } catch (_) {}
      showAccessCode(result.code);
    } catch (_) {
      showAccessState("Não foi possível gerar seu código agora.", "Tentar novamente", false);
    }
  }

  accessButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      if (!accessCode) {
        await requestAccessCode();
        return;
      }
      try {
        await navigator.clipboard.writeText(accessCode);
        showToast("Código copiado. Use no login do PulseTV.");
      } catch (_) {
        showToast("Não foi possível copiar. Selecione o código e copie manualmente.");
      }
    });
  });
  if (accessStatus) requestAccessCode();

  document.querySelectorAll(".copy-pix-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const pix = btn.dataset.pix || "";
      try {
        await navigator.clipboard.writeText(pix);
      } catch (_) {
        showToast("Não foi possível copiar. Abra o QR Code no app do seu banco.");
        return;
      }
      const prev = btn.textContent;
      btn.textContent = "Copiado ✓";
      setTimeout(() => { btn.textContent = prev; }, 2200);
      showToast(btn.dataset.toast || "Chave Pix copiada.");
    });
  });

  const menuToggle = document.getElementById("menuToggle");
  const mobileDrawer = document.getElementById("mobileDrawer");

  function setMenu(open) {
    mobileDrawer.hidden = !open;
    menuToggle.setAttribute("aria-expanded", String(open));
  }

  menuToggle.addEventListener("click", () => setMenu(mobileDrawer.hidden));
  mobileDrawer.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    setMenu(false);
    if (link.hash) document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || mobileDrawer.hidden) return;
    setMenu(false);
    menuToggle.focus();
  });
  window.matchMedia("(max-width: 53rem)").addEventListener("change", () => setMenu(false));

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const previewRequests = new WeakMap();
  const previewAnimations = new WeakMap();

  function updatePreview(target, src, alt) {
    if (!target) return;
    const request = new Image();
    previewRequests.set(target, request);
    request.onload = () => {
      if (previewRequests.get(target) !== request) return;
      target.width = request.naturalWidth;
      target.height = request.naturalHeight;
      target.src = src;
      target.alt = alt;
      previewAnimations.get(target)?.cancel();
      if (!motionPreference.matches && target.animate) {
        previewAnimations.set(target, target.animate([
          { opacity: 0.45, transform: "scale(1.025)" },
          { opacity: 1, transform: "scale(1)" }
        ], { duration: 380, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }));
      }
    };
    request.src = src;
  }

  const heroPreviewImg = document.getElementById("heroPreviewImg");
  const heroControls = document.querySelectorAll("[data-hero-screen]");
  heroControls.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.getAttribute("aria-pressed") === "true") return;
      heroControls.forEach((control) => {
        control.setAttribute("aria-pressed", String(control === btn));
      });
      const screen = SCREENS.find((entry) => entry.src === btn.dataset.heroScreen);
      updatePreview(heroPreviewImg, btn.dataset.heroScreen, screen.title + " — tela do PulseTV");
    });
  });

  let currentScreen = 0;
  const showcaseImg = document.getElementById("showcaseImg");
  const showcaseTitle = document.getElementById("showcaseTitle");
  const showcaseDesc = document.getElementById("showcaseDesc");
  const showcaseTabs = document.querySelectorAll(".showcase-tab");

  function setScreen(index) {
    const idx = ((index % SCREENS.length) + SCREENS.length) % SCREENS.length;
    currentScreen = idx;
    const item = SCREENS[idx];
    updatePreview(showcaseImg, item.src, item.title + " — tela do PulseTV");
    if (showcaseTitle) showcaseTitle.textContent = item.title;
    if (showcaseDesc) showcaseDesc.textContent = item.desc;

    showcaseTabs.forEach((t, i) => {
      const active = i === idx;
      t.setAttribute("aria-pressed", String(active));
    });
  }

  showcaseTabs.forEach((tab) => {
    tab.addEventListener("click", () => setScreen(Number(tab.dataset.index || 0)));
  });

  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const openLightboxBtn = document.getElementById("openLightboxBtn");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");

  function updateLightbox() {
    const item = SCREENS[currentScreen];
    if (lightboxImg) {
      lightboxImg.src = item.src;
      lightboxImg.alt = item.title;
    }
    if (lightboxCaption) lightboxCaption.textContent = `${item.title} — ${item.desc}`;
  }

  openLightboxBtn.addEventListener("click", () => {
    updateLightbox();
    lightbox.showModal();
    document.body.style.overflow = "hidden";
  });
  lightbox.addEventListener("close", () => {
    document.body.style.overflow = "";
    openLightboxBtn.focus();
  });
  lightboxClose.addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  function moveLightbox(offset) {
    setScreen(currentScreen + offset);
    updateLightbox();
  }

  lightboxPrev.addEventListener("click", () => moveLightbox(-1));
  lightboxNext.addEventListener("click", () => moveLightbox(1));
  lightbox.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    moveLightbox(event.key === "ArrowLeft" ? -1 : 1);
  });

  const ytStep2Desc = document.getElementById("ytStep2Desc");
  const ytModes = document.querySelectorAll("[data-yt-mode]");
  ytModes.forEach((button) => {
    button.addEventListener("click", () => {
      ytModes.forEach((mode) => mode.setAttribute("aria-pressed", String(mode === button)));
      ytStep2Desc.innerHTML = button.dataset.ytMode === "tv"
        ? "Use a seta esquerda do controle para abrir o <strong>menu lateral</strong>."
        : "Toque em <strong>Menu</strong> na barra inferior.";
    });
  });

  const dlBadge = document.getElementById("dlBadge");
  const dlSize = document.getElementById("dlSize");
  const dlTitle = document.getElementById("dlTitle");
  const dlDesc = document.getElementById("dlDesc");
  const dlMainBtn = document.getElementById("dlMainBtn");
  const dlMainBtnLabel = document.getElementById("dlMainBtnLabel");
  const dlVariants = document.getElementById("dlVariants");
  const dlSteps = document.getElementById("dlSteps");
  const dlQrImg = document.getElementById("dlQrImg");
  const dlQrTitle = document.getElementById("dlQrTitle");
  const dlQrSub = document.getElementById("dlQrSub");
  const qrSwitch = document.getElementById("qrSwitch");
  const qrPills = qrSwitch.querySelectorAll(".qr-pill");

  function selectPlatform(key) {
    const data = DOWNLOADS[key];
    if (!data) return;
    document.querySelectorAll(".dl-tab").forEach((t) => {
      const active = t.dataset.platform === key;
      t.setAttribute("aria-pressed", String(active));
    });
    if (dlBadge) dlBadge.textContent = data.badge;
    if (dlSize) dlSize.textContent = data.size;
    if (dlTitle) dlTitle.textContent = data.title;
    if (dlDesc) dlDesc.textContent = data.desc;
    if (dlMainBtn) dlMainBtn.href = data.mainUrl;
    if (dlMainBtnLabel) dlMainBtnLabel.textContent = data.mainLabel;

    if (dlVariants) {
      dlVariants.innerHTML = "";
      data.variants.forEach((v) => {
        const a = document.createElement("a");
        a.className = "variant-link";
        a.href = v.url;
        a.textContent = `↓ ${v.label}`;
        dlVariants.appendChild(a);
      });
    }
    if (dlSteps) dlSteps.innerHTML = data.steps.map((s) => `<li>${s}</li>`).join("");
    if (dlQrImg) dlQrImg.src = data.qr;
    if (dlQrTitle) dlQrTitle.textContent = data.qrTitle;
    if (dlQrSub) dlQrSub.textContent = data.qrSub;
    qrSwitch.hidden = !data.showQrSwitch;
    qrPills.forEach((pill) => pill.setAttribute("aria-pressed", String(pill.dataset.qr === data.qr)));
  }

  document.querySelectorAll(".dl-tab").forEach((tab) => {
    tab.addEventListener("click", () => selectPlatform(tab.dataset.platform));
  });

  qrPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      qrPills.forEach((option) => option.setAttribute("aria-pressed", String(option === pill)));
      if (dlQrImg) dlQrImg.src = pill.dataset.qr;
      if (dlQrTitle) dlQrTitle.textContent = pill.dataset.qrTitle;
      if (dlQrSub) dlQrSub.textContent = pill.dataset.qrSub;
    });
  });

  document.querySelectorAll(".faq-item").forEach((item) => {
    const btn = item.querySelector(".faq-q");
    const ans = item.querySelector(".faq-a");
    if (!btn || !ans) return;
    btn.addEventListener("click", () => {
      const willOpen = ans.hidden;
      ans.hidden = !willOpen;
      btn.setAttribute("aria-expanded", String(willOpen));
    });
  });

})();
