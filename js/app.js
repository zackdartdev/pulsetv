/* ==========================================================================
   PULSETV v3.0 — INTERATIVIDADE DO SITE OFICIAL
   ========================================================================== */
(() => {
  "use strict";


  const SCREENS = [
    {
      src: "assets/screens/inicio.png",
      badge: "TELA REAL 01 / 07",
      title: "Início & Destaques Cinematográficos",
      desc: "Explore os destaques e retome seus filmes e séries em Continuar Assistindo.",
      glow: "radial-gradient(circle, rgba(229,9,20,0.52) 0%, rgba(255,255,255,0.14) 55%, transparent 80%)"
    },
    {
      src: "assets/screens/filmes-grade.png",
      badge: "TELA REAL 02 / 07",
      title: "Filmes e filtros",
      desc: "Filtre por gênero e encontre algo para assistir.",
      glow: "radial-gradient(circle, rgba(255,36,56,0.5) 0%, rgba(229,9,20,0.2) 55%, transparent 80%)"
    },
    {
      src: "assets/screens/perfis-netflix.png",
      badge: "TELA REAL 03 / 07",
      title: "Quem está assistindo?",
      desc: "Até 6 perfis individuais com avatares ilustrados, proteção por PIN e modo infantil.",
      glow: "radial-gradient(circle, rgba(229,9,20,0.52) 0%, rgba(185,28,28,0.25) 55%, transparent 80%)"
    },
    {
      src: "assets/screens/series.png",
      badge: "TELA REAL 04 / 07",
      title: "Séries · Temporadas & Em Alta",
      desc: "Explore séries e navegue pelas temporadas.",
      glow: "radial-gradient(circle, rgba(255,255,255,0.28) 0%, rgba(229,9,20,0.34) 55%, transparent 80%)"
    },
    {
      src: "assets/screens/desenhos.png",
      badge: "TELA REAL 05 / 07",
      title: "Animes Dublados PT-BR & Kids",
      desc: "Explore animes e desenhos e encontre opções dubladas em português.",
      glow: "radial-gradient(circle, rgba(255,36,56,0.48) 0%, rgba(251,146,60,0.22) 55%, transparent 80%)"
    },
    {
      src: "assets/screens/login-auth.png",
      badge: "TELA REAL 06 / 07",
      title: "Tela de login por código",
      desc: "Use seu código de acesso para entrar no PulseTV.",
      glow: "radial-gradient(circle, rgba(229,9,20,0.55) 0%, rgba(255,255,255,0.12) 55%, transparent 80%)"
    },
    {
      src: "assets/screens/detalhes.png",
      badge: "TELA REAL 07 / 07",
      title: "Detalhes do título",
      desc: "Confira a sinopse, o elenco e os episódios disponíveis.",
      glow: "radial-gradient(circle, rgba(229,9,20,0.48) 0%, rgba(255,255,255,0.16) 55%, transparent 80%)"
    }
  ];

  const REL = "https://github.com/zackdartdev/pulsetv/releases/download/v3.0.0";

  const DOWNLOADS = {
    android: {
      badge: "● Versão 3.0.0",
      size: "APK Universal · Mobile & TV",
      title: "PulseTV para Celular & Tablet Android",
      desc: "Baixe direto no celular ou aponte a câmera para o QR Code ao lado. Depois de instalar, entre com seu código de acesso.",
      mainUrl: `${REL}/PulseTV-Android.apk`,
      mainLabel: "Baixar PulseTV Android (.apk)",
      variants: [
        { label: "ARM64 Leve (64-bit)", url: `${REL}/PulseTV-3.0.0-ARM64.apk` }
      ],
      steps: [
        "Aponte a câmera do celular para o QR Code ou toque em <strong>Baixar PulseTV Android</strong>.",
        "Abra o arquivo <code>PulseTV-Android.apk</code> e permita <strong>Instalar apps desconhecidos</strong>.",
        `Abra o PulseTV, faça login com seu código de acesso e escolha seu perfil.`
      ],
      qr: "assets/qr/qr-android.svg",
      qrTitle: "Aponte a câmera do celular",
      qrSub: "Baixa o instalador oficial v3.0.0 direto no telefone.",
      showQrSwitch: true
    },
    firestick: {
      badge: "● Versão 3.0.0",
      size: "APK 32 bits Leve · Fire OS",
      title: "PulseTV para Amazon Fire TV Stick",
      desc: "Baixe a versão para Fire TV Stick e entre com seu código de acesso.",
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
      qrTitle: "QR Code · Fire TV Stick (32-bit)",
      qrSub: "Link direto da versão leve 32 bits para Fire Stick.",
      showQrSwitch: false
    },
    androidtv: {
      badge: "● Versão 3.0.0",
      size: "APK para TV",
      title: "PulseTV para Android TV & Google TV",
      desc: "Navegue no PulseTV com o controle remoto da sua TV.",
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
      badge: "● Versão 3.0.0",
      size: "Instalador Windows · 7 ao 11",
      title: "PulseTV para Windows (7 ao 11)",
      desc: "Aplicativo nativo com janela cinema dedicada sem barras de navegador, compatível do Windows 7 ao Windows 11.",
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
      badge: "● Versão 3.0.0",
      size: "Perfil iOS WebClip + WebApp",
      title: "PulseTV para iPhone (iOS)",
      desc: "Abra no Safari ou adicione o PulseTV à Tela de Início.",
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

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const entranceCurve = "cubic-bezier(.2,.75,.17,1)";
  const interactionAnimations = new WeakMap();
  const runningInteractions = new Set();

  function animateInteraction(element, keyframes, duration = 260) {
    interactionAnimations.get(element)?.cancel();
    if (motionPreference.matches || !element.animate) return;

    const animation = element.animate(keyframes, { duration, easing: entranceCurve });
    interactionAnimations.set(element, animation);
    runningInteractions.add(animation);
    animation.finished.then(
      () => runningInteractions.delete(animation),
      () => runningInteractions.delete(animation)
    );
  }

  motionPreference.addEventListener("change", () => {
    if (motionPreference.matches) runningInteractions.forEach((animation) => animation.cancel());
  });

  const toastEl = document.getElementById("toast");
  const toastText = document.getElementById("toastText");
  let toastTimer = null;

  function showToast(msg) {
    if (!toastEl || !toastText) return;
    toastText.textContent = msg;
    toastEl.hidden = false;
    animateInteraction(toastEl, [
      { opacity: .35, translate: "0 8px" },
      { opacity: 1, translate: "0 0" }
    ], 220);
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
      if (label) {
        label.textContent = buttonText;
        button.setAttribute("aria-label", buttonText);
      } else {
        button.setAttribute("aria-label", accessCode ? "Código " + accessCode + ", copiar" : "Código de acesso. " + buttonText);
      }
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
    menuToggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    if (open) {
      animateInteraction(mobileDrawer, [
        { opacity: .65, translate: "0 -8px", scale: ".985" },
        { opacity: 1, translate: "0 0", scale: "1" }
      ], 240);
    }
  }

  menuToggle.addEventListener("click", () => setMenu(mobileDrawer.hidden));
  mobileDrawer.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    setMenu(false);
    if (link.hash) document.getElementById(link.hash.slice(1))?.focus({ preventScroll: true });
  });
  if ("ResizeObserver" in window) {
    const menuVisibility = new ResizeObserver(([entry]) => {
      if (!entry.contentRect.width && !mobileDrawer.hidden) setMenu(false);
    });
    menuVisibility.observe(menuToggle);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || mobileDrawer.hidden) return;
    setMenu(false);
    menuToggle.focus();
  });

  const previewRequests = new WeakMap();
  const previewAnimations = new WeakMap();

  function updatePreview(target, src, alt) {
    if (!target) return;
    const request = new Image();
    previewRequests.set(target, request);
    request.onload = () => {
      if (previewRequests.get(target) !== request) return;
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

  const heroStage = document.getElementById("heroStage");
  const heroScreen = document.getElementById("heroScreen");
  const heroPreviewImg = document.getElementById("heroPreviewImg");
  const heroOutgoingImg = document.getElementById("heroOutgoingImg");
  const heroScene = document.getElementById("heroScene");
  const heroCounter = document.getElementById("heroCounter");
  const heroToggle = document.getElementById("heroToggle");
  const heroProgress = document.getElementById("heroProgress");
  const heroControls = [...heroStage.querySelectorAll("[data-hero-screen]")];
  const stageColors = ["#ff274b", "#ff9b37", "#ff426e", "#d65bff", "#ff6f45", "#ea2449"];
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
  const canAutoPlay = Boolean(heroProgress.animate && "IntersectionObserver" in window);
  const sceneDuration = 6200;
  let heroIndex = 0;
  let selectedIndex = 0;
  let autoplay = canAutoPlay && !motionPreference.matches;
  let heroVisible = false;
  let hoveringScreen = false;
  let progressAnimation;
  let sceneAnimation;
  let sceneRequest = 0;

  function syncAutoplay() {
    const playing = autoplay && heroVisible && !document.hidden && !hoveringScreen;
    heroToggle.hidden = !canAutoPlay || motionPreference.matches;
    heroToggle.dataset.playing = String(autoplay);
    heroToggle.setAttribute("aria-label", autoplay ? "Pausar prévia automática" : "Reproduzir prévia automaticamente");
    heroScene.setAttribute("aria-live", autoplay ? "off" : "polite");
    if (!playing) {
      progressAnimation?.pause();
      return;
    }
    if (progressAnimation) {
      progressAnimation.play();
      return;
    }
    progressAnimation = heroProgress.animate(
      [{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: sceneDuration, fill: "forwards" }
    );
    progressAnimation.onfinish = () => selectHeroScene(heroIndex + 1, 1);
  }

  function pausePreview() {
    autoplay = false;
    syncAutoplay();
  }

  async function selectHeroScene(index, direction = Math.sign(index - heroIndex)) {
    const next = (index + heroControls.length) % heroControls.length;
    selectedIndex = next;
    const requestId = ++sceneRequest;
    progressAnimation?.cancel();
    progressAnimation = undefined;
    if (next === heroIndex) {
      syncAutoplay();
      return;
    }

    const control = heroControls[next];
    const source = control.dataset.heroScreen;
    const image = new Image();
    image.src = source;
    try {
      await image.decode();
    } catch (_) {
      if (requestId !== sceneRequest) return;
      selectedIndex = heroIndex;
      pausePreview();
      return;
    }
    if (requestId !== sceneRequest) return;

    const caption = control.textContent.trim();
    heroOutgoingImg.hidden = true;
    sceneAnimation?.cancel();
    if (!motionPreference.matches && heroOutgoingImg.animate) {
      heroOutgoingImg.src = heroPreviewImg.src;
      heroOutgoingImg.width = heroPreviewImg.width;
      heroOutgoingImg.height = heroPreviewImg.height;
      heroOutgoingImg.hidden = false;
      sceneAnimation = heroOutgoingImg.animate([
        { clipPath: "inset(0 0 0 0)", transform: "scale(1)", opacity: 1 },
        { clipPath: direction < 0 ? "inset(0 0 0 100%)" : "inset(0 100% 0 0)", transform: "scale(1.045)", opacity: .45 }
      ], { duration: 540, easing: "cubic-bezier(.2,.75,.17,1)", fill: "forwards" });
      sceneAnimation.onfinish = () => { heroOutgoingImg.hidden = true; };
    }
    heroIndex = next;
    heroPreviewImg.src = source;
    heroPreviewImg.alt = caption + " — tela do PulseTV";
    heroPreviewImg.width = image.naturalWidth;
    heroPreviewImg.height = image.naturalHeight;
    heroCounter.textContent = String(next + 1).padStart(2, "0") + " / " + String(heroControls.length).padStart(2, "0");
    heroScene.textContent = caption;
    heroStage.style.setProperty("--scene-light", stageColors[next]);
    heroControls.forEach((button, position) => button.setAttribute("aria-pressed", String(position === next)));
    syncAutoplay();
  }

  function stepHero(direction) {
    pausePreview();
    selectHeroScene(selectedIndex + direction, direction);
  }

  heroControls.forEach((button, index) => {
    button.addEventListener("click", () => {
      pausePreview();
      selectHeroScene(index);
    });
  });
  document.getElementById("heroPrev").addEventListener("click", () => stepHero(-1));
  document.getElementById("heroNext").addEventListener("click", () => stepHero(1));
  heroToggle.addEventListener("click", () => {
    autoplay = !autoplay;
    syncAutoplay();
  });
  heroStage.addEventListener("focusin", (event) => {
    if (event.target !== heroToggle && !heroStage.contains(event.relatedTarget)) pausePreview();
  });
  heroStage.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    stepHero(event.key === "ArrowLeft" ? -1 : 1);
  });
  if (canAutoPlay) {
    const stageObserver = new IntersectionObserver(([entry]) => {
      heroVisible = entry.intersectionRatio >= .35;
      syncAutoplay();
    }, { threshold: .35 });
    stageObserver.observe(heroScreen);
  }
  document.addEventListener("visibilitychange", syncAutoplay);
  motionPreference.addEventListener("change", () => {
    sceneAnimation?.cancel();
    heroOutgoingImg.hidden = true;
    pausePreview();
  });
  syncAutoplay();

  heroScreen.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || motionPreference.matches) return;
    if (!hoveringScreen) {
      hoveringScreen = true;
      syncAutoplay();
    }
    const bounds = heroScreen.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    heroStage.style.setProperty("--glare-x", x * 100 + "%");
    heroStage.style.setProperty("--glare-y", y * 100 + "%");
    heroStage.style.setProperty("--tilt-x", (0.5 - y) * 5 + "deg");
    heroStage.style.setProperty("--tilt-y", (x - 0.5) * 6 + "deg");
    heroStage.classList.add("is-reacting");
  });
  heroScreen.addEventListener("pointerleave", () => {
    hoveringScreen = false;
    heroStage.classList.remove("is-reacting");
    syncAutoplay();
  });
  let swipeStart;
  heroScreen.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch" || !event.isPrimary) return;
    swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY };
    heroScreen.setPointerCapture(event.pointerId);
  });
  heroScreen.addEventListener("pointerup", (event) => {
    if (swipeStart?.id !== event.pointerId) return;
    const distance = event.clientX - swipeStart.x;
    const vertical = event.clientY - swipeStart.y;
    swipeStart = undefined;
    if (Math.abs(distance) >= 45 && Math.abs(distance) > Math.abs(vertical)) stepHero(distance > 0 ? -1 : 1);
  });
  heroScreen.addEventListener("pointercancel", () => { swipeStart = undefined; });

  let currentScreen = 0;
  const showcaseImg = document.getElementById("showcaseImg");
  const showcaseBadge = document.getElementById("showcaseBadge");
  const showcaseTitle = document.getElementById("showcaseTitle");
  const showcaseDesc = document.getElementById("showcaseDesc");
  const showcaseAmbilight = document.getElementById("showcaseAmbilight");
  const showcaseTabs = document.querySelectorAll(".showcase-tab");
  const mosaicCards = document.querySelectorAll("[data-mosaic-index]");

  function setScreen(index) {
    const idx = ((index % SCREENS.length) + SCREENS.length) % SCREENS.length;
    currentScreen = idx;
    const item = SCREENS[idx];
    updatePreview(showcaseImg, item.src, item.title + " — tela do PulseTV");
    if (showcaseBadge) showcaseBadge.textContent = item.badge;
    if (showcaseTitle) showcaseTitle.textContent = item.title;
    if (showcaseDesc) showcaseDesc.textContent = item.desc;
    if (showcaseAmbilight) showcaseAmbilight.style.background = item.glow;

    showcaseTabs.forEach((t, i) => {
      const active = i === idx;
      t.classList.toggle("is-active", active);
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

  let lightboxTrigger;
  function openLightbox(event) {
    updateLightbox();
    lightboxTrigger = event.currentTarget;
    lightbox.showModal();
    document.body.style.overflow = "hidden";
  }

  openLightboxBtn.addEventListener("click", openLightbox);
  mosaicCards.forEach((card) => {
    card.addEventListener("click", (event) => {
      setScreen(Number(card.dataset.mosaicIndex));
      openLightbox(event);
    });
  });
  document.querySelectorAll("[data-showcase-link]").forEach((link) => {
    link.addEventListener("click", () => {
      setScreen(Number(link.dataset.showcaseLink));
      document.getElementById("telas-reais").focus({ preventScroll: true });
    });
  });
  lightboxClose.addEventListener("click", () => lightbox.close());
  lightbox.addEventListener("close", () => {
    document.body.style.overflow = "";
    lightboxTrigger.focus();
  });
  lightbox.addEventListener("click", (event) => {
    if (event.target === lightbox) lightbox.close();
  });

  function moveLightbox(direction) {
    setScreen(currentScreen + direction);
    updateLightbox();
    if (!motionPreference.matches && lightboxImg.animate) {
      lightboxImg.getAnimations().forEach((animation) => animation.cancel());
      lightboxImg.animate([
        { opacity: .6, transform: "translateX(" + (direction * 16) + "px)" },
        { opacity: 1, transform: "translateX(0)" }
      ], { duration: 300, easing: "cubic-bezier(.2,.75,.17,1)" });
    }
  }

  lightboxPrev.addEventListener("click", () => moveLightbox(-1));
  lightboxNext.addEventListener("click", () => moveLightbox(1));
  lightbox.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    moveLightbox(event.key === "ArrowLeft" ? -1 : 1);
  });

  const ytStep2Title = document.getElementById("ytStep2Title");
  const ytStep2Desc = document.getElementById("ytStep2Desc");
  const ytMiniUi = document.getElementById("ytMiniUi");
  const miniUiTrigger = document.getElementById("miniUiTrigger");
  document.querySelectorAll("[data-yt-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.ytMode;
      document.querySelectorAll("[data-yt-mode]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      if (ytMiniUi.dataset.mode !== mode) {
        ytMiniUi.dataset.mode = mode;
        animateInteraction(ytMiniUi, [
          { scale: ".975", translate: "0 5px", opacity: .78 },
          { scale: "1", translate: "0 0", opacity: 1 }
        ], 320);
      }
      if (mode === "tv") {
        if (ytStep2Title) ytStep2Title.textContent = "Abra o menu lateral da TV";
        if (ytStep2Desc) ytStep2Desc.textContent = "No Fire Stick ou Android TV, use a seta esquerda do controle remoto e selecione YouTube.";
        if (miniUiTrigger) miniUiTrigger.textContent = "Menu lateral › YouTube";
      } else {
        if (ytStep2Title) ytStep2Title.textContent = "Toque em Menu na barra inferior";
        if (ytStep2Desc) ytStep2Desc.textContent = "No celular Android e no iPhone, toque em Menu na barra inferior e escolha YouTube.";
        if (miniUiTrigger) miniUiTrigger.textContent = "Menu › Central";
      }
    });
  });

  const dlBody = document.querySelector(".dl-body");
  const qrCard = document.querySelector(".qr-card");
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
      t.classList.toggle("is-active", active);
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
    qrPills.forEach((pill) => {
      const active = pill.dataset.qr === data.qr;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });
  }

  document.querySelectorAll(".dl-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.getAttribute("aria-pressed") === "true") return;
      selectPlatform(tab.dataset.platform);
      animateInteraction(dlBody, [
        { opacity: .78, translate: "0 7px" },
        { opacity: 1, translate: "0 0" }
      ], 300);
    });
  });

  qrPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      if (pill.getAttribute("aria-pressed") === "true") return;
      qrPills.forEach((option) => {
        option.classList.toggle("is-active", option === pill);
        option.setAttribute("aria-pressed", String(option === pill));
      });
      if (dlQrImg) dlQrImg.src = pill.dataset.qr;
      if (dlQrTitle) dlQrTitle.textContent = pill.dataset.qrTitle;
      if (dlQrSub) dlQrSub.textContent = pill.dataset.qrSub;
      animateInteraction(qrCard, [
        { opacity: .78, scale: ".98" },
        { opacity: 1, scale: "1" }
      ], 240);
    });
  });

  document.querySelectorAll(".spotlight-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      if (!finePointer.matches || motionPreference.matches) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  document.querySelectorAll(".faq-item").forEach((item) => {
    const btn = item.querySelector(".faq-q");
    const ans = item.querySelector(".faq-answer");
    if (!btn || !ans) return;
    btn.addEventListener("click", () => {
      const willOpen = ans.inert;
      ans.inert = !willOpen;
      item.classList.toggle("is-open", willOpen);
      btn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) {
        animateInteraction(ans, [
          { clipPath: "inset(0 0 32% 0)", opacity: .78, translate: "0 -4px" },
          { clipPath: "inset(0)", opacity: 1, translate: "0 0" }
        ], 240);
      }
    });
  });

  if ("IntersectionObserver" in window) {
    const revealTargets = document.querySelectorAll(".reveal");
    const entrySides = new WeakMap();
    const seen = new WeakSet();
    const activeReveals = new WeakMap();

    // Rearm only beyond the travel distance. An animated edge can cross the
    // viewport boundary again, but it cannot start a second reveal there.
    const clearObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) continue;
        entrySides.set(entry.target, entry.boundingClientRect.top < 0 ? -1 : 1);
      }
    }, { rootMargin: "64px 0px" });

    const revealObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target;
        if (!seen.has(element)) {
          seen.add(element);
          if (!entry.isIntersecting) {
            entrySides.set(element, entry.boundingClientRect.top < 0 ? -1 : 1);
          }
        }
        if (!entry.isIntersecting) continue;
        const side = entrySides.get(element);
        entrySides.delete(element);
        if (!side || motionPreference.matches || element.contains(document.activeElement)) continue;

        activeReveals.get(element)?.cancel();
        const animation = element.animate([
          { opacity: .86, transform: "translateY(" + (side * 16) + "px)" },
          { opacity: 1, transform: "none" }
        ], { duration: 400, easing: entranceCurve });
        activeReveals.set(element, animation);
      }
    });

    function observeReveals() {
      for (const element of revealTargets) {
        entrySides.delete(element);
        seen.delete(element);
        activeReveals.get(element)?.cancel();
        if (!motionPreference.matches && element.animate) {
          clearObserver.observe(element);
          revealObserver.observe(element);
        } else {
          clearObserver.unobserve(element);
          revealObserver.unobserve(element);
        }
      }
    }
    document.addEventListener("focusin", (event) => {
      const element = event.target.closest(".reveal");
      if (element) activeReveals.get(element)?.cancel();
    });
    motionPreference.addEventListener("change", observeReveals);
    observeReveals();
  }
})();
