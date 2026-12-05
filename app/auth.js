/* ==========================================================================
   PULSETV v4.0 — SECURE AUTH ENGINE (FAIL-CLOSED)
   - Firebase Authentication (Email/Password + Google OAuth) via Firebase v11
   - Client PBKDF2-SHA256 (120k iterações) + Server Bcrypt (Supabase pgcrypto)
   - Cloud Firestore (/users/{uid}, /usernames/{usernameLower})
   - Zero client-side bypass · Zero static authHash · Nonce-bound Android OAuth
   © 2026 Zack Studios. Todos os direitos reservados.
   ========================================================================== */
(function () {
  "use strict";

  const SEED = window.PULSE_SEED || {};
  const Native = window.PulseNative || window.AshNative || null;
  const hasNative = Boolean(Native);
  const isFileProto = window.location.protocol === "file:";

  const FB_CFG = SEED.firebase || null;
  const SB_CFG = SEED.supabase || null;

  let fbAuth = null;
  let fbDb = null;
  let googleProvider = null;

  if (window.firebase && FB_CFG && FB_CFG.apiKey && FB_CFG.projectId) {
    try {
      if (!window.firebase.apps || !window.firebase.apps.length) {
        window.firebase.initializeApp(FB_CFG);
      }
      fbAuth = window.firebase.auth();
      if (typeof window.firebase.firestore === "function") {
        fbDb = window.firebase.firestore();
      }
      googleProvider = new window.firebase.auth.GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: "select_account" });
    } catch (err) {
      console.error("[PulseAuth] Firebase init failed:", err);
    }
  }

  /* ---------- Storage Helpers (ONLY opaque server session token, NEVER auth boolean) ---------- */
  function getStore(key) {
    try {
      if (hasNative && typeof Native.getPref === "function") {
        return Native.getPref(key, "") || "";
      }
      return localStorage.getItem("pulsetv_" + key) || "";
    } catch (_) {
      return "";
    }
  }

  function setStore(key, val) {
    try {
      const s = val ? String(val) : "";
      if (hasNative && typeof Native.setPref === "function") Native.setPref(key, s);
      if (s) localStorage.setItem("pulsetv_" + key, s);
      else localStorage.removeItem("pulsetv_" + key);
    } catch (_) {}
  }

  function clearLegacyAuthKeys() {
    const legacy = [
      "pulsetv_auth_hash_v31",
      "pulsetv_sb_session_id",
      "pulsetv_web_access_code_v1",
      "pulsetv_web_visitor_v1"
    ];
    legacy.forEach((k) => {
      try { localStorage.removeItem(k); } catch (_) {}
    });
    if (hasNative && typeof Native.setPref === "function") {
      try {
        Native.setPref("auth_hash_v31", "");
        Native.setPref("sb_session_id", "");
      } catch (_) {}
    }
  }

  clearLegacyAuthKeys();

  function getDeviceLabel() {
    if (hasNative && typeof Native.getDeviceInfo === "function") {
      try { return JSON.parse(Native.getDeviceInfo()).model || "Android APK"; } catch (_) {}
    }
    if (window.__PULSE_DESKTOP_BRIDGE__) return "Windows Desktop";
    return (navigator.userAgent || "Web").slice(0, 64);
  }

  /* ---------- Cryptographic Password Derivation (PBKDF2-SHA256 120,000 iterations) ---------- */
  function pureSha256Hex(ascii) {
    function rightRotate(v, amount) { return (v >>> amount) | (v << (32 - amount)); }
    const mathPow = Math.pow, maxWord = mathPow(2, 32);
    let result = "";
    const words = [];
    const bytes = unescape(encodeURIComponent(ascii));
    const asciiBitLength = bytes.length * 8;
    let hash = [], k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    let str = bytes + "\x80";
    while ((str.length % 64) - 56) str += "\x00";
    for (let i = 0; i < str.length; i++) {
      const j = str.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length;) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 =
          hash[7] +
          (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
          ((e & hash[5]) ^ (~e & hash[6])) +
          k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] +
            (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
            w[i - 7] +
            (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        const temp2 =
          (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
          ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? "0" : "") + b.toString(16);
      }
    }
    return result;
  }

  function bytesToHex(buf) {
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function derivePasswordHash(email, rawPassword) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    const saltStr = "PULSETV_ZACK_AUTH_V4:" + cleanEmail;
    if (window.crypto && window.crypto.subtle) {
      const enc = new TextEncoder();
      const keyMat = await window.crypto.subtle.importKey(
        "raw",
        enc.encode(String(rawPassword)),
        { name: "PBKDF2" },
        false,
        ["deriveBits"]
      );
      const bits = await window.crypto.subtle.deriveBits(
        {
          name: "PBKDF2",
          salt: enc.encode(saltStr),
          iterations: 120000,
          hash: "SHA-256"
        },
        keyMat,
        256
      );
      return bytesToHex(bits);
    }
    let h = saltStr + ":" + String(rawPassword);
    for (let i = 0; i < 2048; i++) h = pureSha256Hex(h + ":" + i);
    return h;
  }

  async function sha256Text(text) {
    if (window.crypto && window.crypto.subtle) {
      const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(String(text)));
      return bytesToHex(digest);
    }
    return pureSha256Hex(String(text));
  }

  function randomHex(byteCount) {
    const arr = new Uint8Array(byteCount || 24);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < arr.length; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return bytesToHex(arr);
  }

  /* ---------- Zero-Trust Auth Gate (Edge Function verifies Google Firebase JWT server-side) ---------- */
  async function authGateCall(action, idToken, extra) {
    if (!SB_CFG || !SB_CFG.url || !SB_CFG.anonKey) {
      return { ok: false, reason: "Serviço de segurança indisponível." };
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 11000);
    try {
      const res = await fetch(`${SB_CFG.url.replace(/\/+$/, "")}/functions/v1/pulse-auth-gate`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          "apikey": SB_CFG.anonKey
        },
        body: JSON.stringify(Object.assign({
          action: action,
          idToken: idToken,
          deviceModel: getDeviceLabel()
        }, extra || {}))
      });
      clearTimeout(t);
      const data = await res.json().catch(() => null);
      if (!data) return { ok: false, reason: `Erro no servidor (${res.status}).` };
      return data;
    } catch (_) {
      clearTimeout(t);
      return { ok: false, reason: "Sem conexão com o servidor de autenticação. Verifique sua internet." };
    }
  }

  /* ---------- Supabase Read/Session RPC Bridge ---------- */
  async function sbRpc(fnName, payload) {
    if (!SB_CFG || !SB_CFG.url || !SB_CFG.anonKey) {
      return { ok: false, reason: "Serviço de segurança indisponível." };
    }
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(`${SB_CFG.url.replace(/\/+$/, "")}/rest/v1/rpc/${fnName}`, {
        method: "POST",
        signal: ctrl.signal,
        headers: {
          "Content-Type": "application/json",
          "apikey": SB_CFG.anonKey,
          "Authorization": `Bearer ${SB_CFG.anonKey}`
        },
        body: JSON.stringify(payload || {})
      });
      clearTimeout(t);
      if (!res.ok) {
        return { ok: false, reason: `Erro no servidor (${res.status}).` };
      }
      return await res.json();
    } catch (_) {
      clearTimeout(t);
      return { ok: false, reason: "Sem conexão com o servidor de autenticação. Verifique sua internet." };
    }
  }

  /* ---------- Firebase Auth REST Fallback (for file:// Android WebView Email/Password) ---------- */
  async function firebaseRestAuth(endpoint, payload) {
    if (!FB_CFG || !FB_CFG.apiKey) return { ok: false, reason: "Firebase não configurado." };
    const url = `https://identitytoolkit.googleapis.com/v1/accounts:${endpoint}?key=${encodeURIComponent(FB_CFG.apiKey)}`;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(url, {
        method: "POST",
        signal: ctrl.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      clearTimeout(t);
      const data = await res.json();
      if (!res.ok || data.error) {
        const msg = (data.error && data.error.message) || "AUTH_ERROR";
        return { ok: false, code: msg, reason: mapRestError(msg) };
      }
      return { ok: true, data };
    } catch (_) {
      clearTimeout(t);
      return { ok: false, reason: "Sem conexão com o Firebase." };
    }
  }

  function mapRestError(msg) {
    const m = String(msg || "");
    if (m.includes("EMAIL_EXISTS")) return "Este e-mail já possui uma conta cadastrada.";
    if (m.includes("INVALID_EMAIL")) return "E-mail inválido.";
    if (m.includes("WEAK_PASSWORD")) return "Senha muito fraca.";
    if (m.includes("EMAIL_NOT_FOUND") || m.includes("INVALID_PASSWORD") || m.includes("INVALID_LOGIN_CREDENTIALS")) {
      return "Usuário, e-mail ou senha incorretos.";
    }
    if (m.includes("TOO_MANY_ATTEMPTS")) return "Muitas tentativas. Aguarde alguns minutos.";
    return "Falha na autenticação. Verifique suas credenciais.";
  }

  /* ---------- Input Validation ---------- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const USER_RE = /^[a-zA-Z0-9._-]{3,24}$/;

  function validateUsername(u) {
    const clean = String(u || "").trim().replace(/^@+/, "");
    if (!USER_RE.test(clean)) {
      return { ok: false, reason: "Usuário deve ter 3 a 24 caracteres (letras, números, . _ -)." };
    }
    return { ok: true, value: clean, lower: clean.toLowerCase() };
  }

  function validateEmail(e) {
    const clean = String(e || "").trim().toLowerCase();
    if (!EMAIL_RE.test(clean) || clean.length > 160) {
      return { ok: false, reason: "Informe um e-mail válido." };
    }
    return { ok: true, value: clean };
  }

  function validatePassword(p) {
    const raw = String(p || "");
    if (raw.length < 8) return { ok: false, reason: "A senha deve ter no mínimo 8 caracteres." };
    if (raw.length > 128) return { ok: false, reason: "A senha excede o tamanho permitido." };
    if (!/[a-zA-Z]/.test(raw) || !/\d/.test(raw)) {
      return { ok: false, reason: "A senha deve conter letras e números." };
    }
    return { ok: true, value: raw };
  }

  function mapFirebaseError(err) {
    const code = err && err.code ? String(err.code) : "";
    if (code === "auth/email-already-in-use") return "Este e-mail já possui uma conta cadastrada.";
    if (code === "auth/invalid-email") return "E-mail inválido.";
    if (code === "auth/weak-password") return "Senha muito fraca. Use letras e números (mín. 8 caracteres).";
    if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
      return "Usuário, e-mail ou senha incorretos.";
    }
    if (code === "auth/too-many-requests") return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
    if (code === "auth/popup-closed-by-user") return "Login com Google cancelado.";
    if (code === "auth/unauthorized-domain") return "Domínio não autorizado no Firebase.";
    if (code === "auth/network-request-failed") return "Sem conexão com a internet para autenticar.";
    return "Falha na autenticação. Verifique suas credenciais e tente novamente.";
  }

  /* ---------- Private Verified Session State (Strictly inside closure) ---------- */
  let verifiedSession = null;
  let pendingNativeNonce = "";
  const listeners = new Set();

  function emitChange() {
    const snap = getCurrentUser();
    listeners.forEach((fn) => {
      try { fn(snap); } catch (_) {}
    });
  }

  function commitVerifiedSession(sess) {
    verifiedSession = {
      uid: String(sess.uid),
      username: String(sess.username),
      email: String(sess.email),
      role: String(sess.role || "member"),
      provider: String(sess.provider || "password"),
      sessionToken: String(sess.sessionToken)
    };
    setStore("auth_session_v4", verifiedSession.sessionToken);
    setStore("auth_uid_v4", verifiedSession.uid);
    emitChange();
  }

  function clearVerifiedSession() {
    verifiedSession = null;
    setStore("auth_session_v4", "");
    setStore("auth_uid_v4", "");
    clearLegacyAuthKeys();
    emitChange();
  }

  async function resolveIdentifierToEmail(identifier) {
    const clean = String(identifier || "").trim().replace(/^@+/, "");
    if (!clean) return { ok: false, reason: "Informe seu e-mail ou nome de usuário." };
    if (clean.includes("@")) {
      const ev = validateEmail(clean);
      if (!ev.ok) return ev;
      return { ok: true, email: ev.value };
    }
    const uv = validateUsername(clean);
    if (!uv.ok) return { ok: false, reason: "Usuário, e-mail ou senha incorretos." };

    const sbRes = await sbRpc("pulse_resolve_username", { p_username: uv.lower });
    if (sbRes && sbRes.ok && sbRes.email) {
      return { ok: true, email: String(sbRes.email).toLowerCase() };
    }
    if (fbDb) {
      try {
        const snap = await fbDb.collection("usernames").doc(uv.lower).get();
        if (snap.exists && snap.data() && snap.data().email) {
          return { ok: true, email: String(snap.data().email).toLowerCase() };
        }
      } catch (_) {}
    }
    return { ok: false, reason: "Usuário, e-mail ou senha incorretos." };
  }

  /* ---------- 1. Register (Username + Email + Password via Hash) ---------- */
  async function registerAccount({ username, email, password, confirmPassword }) {
    const uv = validateUsername(username);
    if (!uv.ok) return uv;
    const ev = validateEmail(email);
    if (!ev.ok) return ev;
    const pv = validatePassword(password);
    if (!pv.ok) return pv;
    if (String(password) !== String(confirmPassword)) {
      return { ok: false, reason: "As senhas não coincidem." };
    }

    const existingCheck = await sbRpc("pulse_resolve_username", { p_username: uv.lower });
    if (existingCheck && existingCheck.ok) {
      return { ok: false, reason: "Este nome de usuário já está em uso." };
    }

    const clientHash = await derivePasswordHash(ev.value, pv.value);
    const firestoreHashDigest = await sha256Text("FS_V4:" + clientHash);

    let uid = "";
    let idToken = "";
    let createdFbUser = null;

    if (fbAuth && !isFileProto) {
      try {
        const cred = await fbAuth.createUserWithEmailAndPassword(ev.value, clientHash);
        createdFbUser = cred.user;
        uid = createdFbUser.uid;
        await createdFbUser.updateProfile({ displayName: uv.value });
        idToken = await createdFbUser.getIdToken(true);
      } catch (err) {
        return { ok: false, reason: mapFirebaseError(err) };
      }
    } else {
      const rest = await firebaseRestAuth("signUp", {
        email: ev.value,
        password: clientHash,
        returnSecureToken: true
      });
      if (!rest.ok) return { ok: false, reason: rest.reason };
      uid = rest.data.localId;
      idToken = rest.data.idToken;
    }

    const sbReg = await authGateCall("register", idToken, {
      username: uv.value,
      clientHash: clientHash
    });

    if (!sbReg || !sbReg.ok || !sbReg.session_token) {
      if (createdFbUser) {
        try { await createdFbUser.delete(); } catch (_) { try { await fbAuth.signOut(); } catch (__) {} }
      }
      return { ok: false, reason: (sbReg && sbReg.reason) || "Não foi possível concluir o cadastro." };
    }

    if (fbDb && createdFbUser) {
      try {
        const ts = window.firebase.firestore.FieldValue.serverTimestamp();
        await fbDb.collection("users").doc(uid).set({
          uid: uid,
          username: uv.value,
          usernameLower: uv.lower,
          email: ev.value,
          passwordHash: firestoreHashDigest,
          hashAlgo: "PBKDF2-SHA256-v4",
          provider: "password",
          role: "member",
          active: true,
          createdAt: ts,
          updatedAt: ts
        });
        await fbDb.collection("usernames").doc(uv.lower).set({
          uid: uid,
          email: ev.value,
          createdAt: ts
        });
      } catch (fsErr) {
        console.warn("[PulseAuth] Firestore profile sync warning:", fsErr);
      }
    }

    commitVerifiedSession({
      uid: uid,
      username: sbReg.username || uv.value,
      email: sbReg.email || ev.value,
      role: sbReg.role || "member",
      provider: "password",
      sessionToken: sbReg.session_token
    });

    return { ok: true, user: getCurrentUser() };
  }

  /* ---------- 2. Login (Email OR Username + Password via Hash) ---------- */
  async function loginWithCredentials({ identifier, password }) {
    if (!String(password || "").length) {
      return { ok: false, reason: "Digite sua senha." };
    }

    const resolved = await resolveIdentifierToEmail(identifier);
    if (!resolved.ok) return { ok: false, reason: resolved.reason };

    const clientHash = await derivePasswordHash(resolved.email, password);
    let uid = "";
    let idToken = "";

    if (fbAuth && !isFileProto) {
      try {
        const cred = await fbAuth.signInWithEmailAndPassword(resolved.email, clientHash);
        uid = cred.user.uid;
        idToken = await cred.user.getIdToken(true);
      } catch (err) {
        clearVerifiedSession();
        return { ok: false, reason: mapFirebaseError(err) };
      }
    } else {
      const rest = await firebaseRestAuth("signInWithPassword", {
        email: resolved.email,
        password: clientHash,
        returnSecureToken: true
      });
      if (!rest.ok) {
        clearVerifiedSession();
        return { ok: false, reason: rest.reason };
      }
      uid = rest.data.localId;
      idToken = rest.data.idToken;
    }

    const sbLogin = await authGateCall("login", idToken, {
      clientHash: clientHash
    });

    if (!sbLogin || !sbLogin.ok || !sbLogin.session_token) {
      if (fbAuth) try { await fbAuth.signOut(); } catch (_) {}
      clearVerifiedSession();
      return { ok: false, reason: (sbLogin && sbLogin.reason) || "Usuário, e-mail ou senha incorretos." };
    }

    commitVerifiedSession({
      uid: uid,
      username: sbLogin.username || resolved.email.split("@")[0],
      email: sbLogin.email || resolved.email,
      role: sbLogin.role || "member",
      provider: "password",
      sessionToken: sbLogin.session_token
    });

    return { ok: true, user: getCurrentUser() };
  }

  /* ---------- 3. Login with Google (Web / Windows / iOS + Android OAuth Bridge) ---------- */
  async function finalizeGoogleFirebaseUser(user) {
    if (!user || !user.email) {
      return { ok: false, reason: "Conta Google sem e-mail verificado." };
    }
    const idToken = await user.getIdToken(true);

    const sbSync = await authGateCall("google_sync", idToken);

    if (!sbSync || !sbSync.ok || !sbSync.session_token) {
      if (fbAuth) try { await fbAuth.signOut(); } catch (_) {}
      clearVerifiedSession();
      return { ok: false, reason: (sbSync && sbSync.reason) || "Acesso Google bloqueado." };
    }

    if (fbDb) {
      try {
        const uRef = fbDb.collection("users").doc(user.uid);
        const existing = await uRef.get();
        if (!existing.exists) {
          const ts = window.firebase.firestore.FieldValue.serverTimestamp();
          const uname = sbSync.username || ("pulse_" + user.uid.slice(0, 6).toLowerCase());
          await uRef.set({
            uid: user.uid,
            username: uname,
            usernameLower: uname.toLowerCase(),
            email: user.email.toLowerCase(),
            passwordHash: "GOOGLE_OIDC_MANAGED",
            hashAlgo: "GOOGLE-OIDC",
            provider: "google",
            role: "member",
            active: true,
            createdAt: ts,
            updatedAt: ts
          });
        }
      } catch (fsErr) {
        console.warn("[PulseAuth] Firestore Google sync note:", fsErr);
      }
    }

    commitVerifiedSession({
      uid: user.uid,
      username: sbSync.username,
      email: sbSync.email,
      role: sbSync.role || "member",
      provider: "google",
      sessionToken: sbSync.session_token
    });

    return { ok: true, user: getCurrentUser() };
  }

  async function loginWithGoogle() {
    if (hasNative && typeof Native.startGoogleSignIn === "function") {
      pendingNativeNonce = randomHex(24);
      setStore("pending_oauth_nonce", pendingNativeNonce);
      Native.startGoogleSignIn(pendingNativeNonce);
      return { ok: false, pending: true, reason: "Conclua o login com Google no navegador seguro aberto…" };
    }

    if (!fbAuth || !googleProvider) {
      return { ok: false, reason: "Login com Google indisponível neste ambiente." };
    }

    if (isFileProto) {
      return { ok: false, reason: "Abra o PulseTV pelo aplicativo oficial ou navegador HTTPS para entrar com Google." };
    }

    try {
      const result = await fbAuth.signInWithPopup(googleProvider);
      return await finalizeGoogleFirebaseUser(result.user);
    } catch (err) {
      const code = err && err.code ? String(err.code) : "";
      if (code === "auth/popup-blocked" || code === "auth/operation-not-supported-in-this-environment") {
        try {
          await fbAuth.signInWithRedirect(googleProvider);
          return { ok: false, pending: true, reason: "Redirecionando para o Google…" };
        } catch (redirErr) {
          return { ok: false, reason: mapFirebaseError(redirErr) };
        }
      }
      return { ok: false, reason: mapFirebaseError(err) };
    }
  }

  /* ---------- 4. Android Native Google OAuth Callback Completion ---------- */
  async function completeNativeHandoff(code, nonce) {
    const expectedNonce = pendingNativeNonce || getStore("pending_oauth_nonce");
    if (!code || !nonce || !expectedNonce || nonce !== expectedNonce) {
      return { ok: false, reason: "Validação anti-CSRF (nonce) inválida no retorno do Google." };
    }
    pendingNativeNonce = "";
    setStore("pending_oauth_nonce", "");

    const res = await sbRpc("pulse_consume_handoff", { p_code: code, p_nonce: nonce });
    if (!res || !res.ok || !res.session_token || !res.uid) {
      return { ok: false, reason: (res && res.reason) || "Código de login Google expirado." };
    }

    const valid = await sbRpc("pulse_validate_session", {
      p_session_token: res.session_token,
      p_firebase_uid: res.uid
    });

    if (!valid || !valid.ok || !valid.active) {
      clearVerifiedSession();
      return { ok: false, reason: (valid && valid.reason) || "Sessão não autorizada." };
    }

    commitVerifiedSession({
      uid: valid.uid,
      username: valid.username,
      email: valid.email,
      role: valid.role || "member",
      provider: "google",
      sessionToken: res.session_token
    });
    return { ok: true, user: getCurrentUser() };
  }

  /* ---------- 5. Fail-Closed Session Verification on Boot ---------- */
  function waitForFirebaseAuthInit() {
    if (!fbAuth) return Promise.resolve(null);
    return new Promise((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) { settled = true; resolve(fbAuth.currentUser || null); }
      }, 3500);
      const unsub = fbAuth.onAuthStateChanged((user) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          unsub();
          resolve(user || null);
        }
      });
    });
  }

  async function verifyExistingSession() {
    if (fbAuth && !isFileProto) {
      try {
        const redir = await fbAuth.getRedirectResult();
        if (redir && redir.user) {
          const fin = await finalizeGoogleFirebaseUser(redir.user);
          if (fin.ok) return { ok: true, user: fin.user };
        }
      } catch (_) {}
    }

    const savedToken = getStore("auth_session_v4");
    const savedUid = getStore("auth_uid_v4");

    if (!savedToken || savedToken.length < 32 || !savedUid) {
      if (fbAuth && fbAuth.currentUser) {
        try { await fbAuth.signOut(); } catch (_) {}
      }
      clearVerifiedSession();
      return { ok: false };
    }

    if (!isFileProto && fbAuth) {
      const fbUser = await waitForFirebaseAuthInit();
      if (!fbUser || fbUser.uid !== savedUid) {
        if (fbUser) try { await fbAuth.signOut(); } catch (_) {}
        clearVerifiedSession();
        return { ok: false };
      }
      try {
        const idToken = await fbUser.getIdToken(true);
        if (!idToken || idToken.length < 40) {
          await fbAuth.signOut();
          clearVerifiedSession();
          return { ok: false };
        }
      } catch (_) {
        try { await fbAuth.signOut(); } catch (__) {}
        clearVerifiedSession();
        return { ok: false };
      }
    }

    const check = await sbRpc("pulse_validate_session", {
      p_session_token: savedToken,
      p_firebase_uid: savedUid
    });

    if (!check || !check.ok || !check.active) {
      if (fbAuth && fbAuth.currentUser) {
        try { await fbAuth.signOut(); } catch (_) {}
      }
      clearVerifiedSession();
      return { ok: false, reason: (check && check.reason) || "Sessão expirada." };
    }

    commitVerifiedSession({
      uid: check.uid,
      username: check.username,
      email: check.email,
      role: check.role || "member",
      provider: check.provider || "password",
      sessionToken: savedToken
    });
    return { ok: true, user: getCurrentUser() };
  }

  /* ---------- 6. Logout ---------- */
  async function logout() {
    const tok = (verifiedSession && verifiedSession.sessionToken) || getStore("auth_session_v4");
    if (tok && tok.length >= 32) {
      await sbRpc("pulse_revoke_session", { p_session_token: tok });
    }
    if (fbAuth) {
      try { await fbAuth.signOut(); } catch (_) {}
    }
    clearVerifiedSession();
    return { ok: true };
  }

  function isAuthenticated() {
    return Boolean(verifiedSession && verifiedSession.uid && verifiedSession.sessionToken);
  }

  function getCurrentUser() {
    if (!verifiedSession) return null;
    return Object.freeze({
      uid: verifiedSession.uid,
      username: verifiedSession.username,
      email: verifiedSession.email,
      role: verifiedSession.role,
      provider: verifiedSession.provider
    });
  }

  function onChange(cb) {
    if (typeof cb === "function") listeners.add(cb);
    return () => listeners.delete(cb);
  }

  /* ---------- Export Frozen, Non-Configurable Public API ---------- */
  Object.defineProperty(window, "PulseAuth", {
    value: Object.freeze({
      registerAccount,
      loginWithCredentials,
      loginWithGoogle,
      completeNativeHandoff,
      verifyExistingSession,
      logout,
      isAuthenticated,
      getCurrentUser,
      onChange,
      derivePasswordHash
    }),
    writable: false,
    configurable: false
  });
})();
