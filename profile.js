
// ============================================================================
// ЛАРПЕР 1.0 — МОДУЛЬ ПРОФИЛЯ, УРОВНЕЙ, VIP, STARS, ADSGRAM И АДМИН-ПАНЕЛИ
// Файл 2 из 3 (подключается после words.js и перед game.js)
// ============================================================================

const BOT_USERNAME = "Larper_play_bot";
const ADMIN_IDS = ["tg_5334002062"];
const ADSGRAM_BLOCK_ID = "67146";
const STARS_WORKER_URL = "https://larper.elisejfrolin.workers.dev/create-invoice";

const firebaseConfig = {
  apiKey: "AIzaSyC13WKtJ90J-gEanvdVjQx68XEn6XOUEWU",
  authDomain: "larper-3c5e1.firebaseapp.com",
  databaseURL: "https://larper-3c5e1-default-rtdb.firebaseio.com",
  projectId: "larper-3c5e1",
  storageBucket: "larper-3c5e1.firebasestorage.app",
  messagingSenderId: "402645959784",
  appId: "1:402645959784:web:ae7c5bd4c42fdd5302e7dd"
};

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

// ============================================================================
// ИДЕНТИФИКАЦИЯ ИГРОКА И АДМИНИСТРАТОРА
// ============================================================================
let myId = "";
if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user && tg.initDataUnsafe.user.id) {
  myId = "tg_" + String(tg.initDataUnsafe.user.id);
  localStorage.setItem("larper_uid", myId);
} else {
  myId = localStorage.getItem("larper_uid");
  if (!myId) {
    myId = "guest_" + Math.random().toString(36).substring(2, 10);
    localStorage.setItem("larper_uid", myId);
  }
}

const isAdmin = ADMIN_IDS.includes(myId);

// ============================================================================
// НАСТРОЙКИ ТЕМЫ, ЗВУКА, ФОНОВОЙ МУЗЫКИ И ВИБРООТКЛИКА
// ============================================================================
let nyThemeEnabled = localStorage.getItem("larper_ny_theme") !== "0";
let soundEnabled = localStorage.getItem("larper_sound") === "1";
let musicEnabled = localStorage.getItem("larper_music") === "1";
let vibroEnabled = localStorage.getItem("larper_vibro") !== "0";

let audioCtx = null;
let bgMusicTimer = null;
let bgMusicStep = 0;

function ensureAudioContext() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playSfx(type) {
  if (!soundEnabled) return;
  try {
    const ctx = ensureAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === "click") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.06);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (type === "turn") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(660, now + 0.09);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.23);
    } else if (type === "vote") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(300, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.25);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.27);
    } else if (type === "win") {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        const t = now + idx * 0.09;
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    }
  } catch (e) {}
}

function startBgMusicLoop() {
  stopBgMusicLoop();
  if (!musicEnabled) return;
  const melody = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63, 293.66, 392.0];
  bgMusicTimer = setInterval(() => {
    if (!musicEnabled) return;
    try {
      const ctx = ensureAudioContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const freq = melody[bgMusicStep % melody.length];
      bgMusicStep++;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.025, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    } catch (e) {}
  }, 650);
}

function stopBgMusicLoop() {
  if (bgMusicTimer) {
    clearInterval(bgMusicTimer);
    bgMusicTimer = null;
  }
}

function triggerHaptic(type) {
  if (!vibroEnabled) return;
  try {
    if (tg && tg.HapticFeedback) {
      if (type === "success" || type === "warning" || type === "error") {
        tg.HapticFeedback.notificationOccurred(type);
      } else {
        tg.HapticFeedback.impactOccurred(type || "light");
      }
    } else if (navigator.vibrate) {
      navigator.vibrate(type === "heavy" ? 60 : 25);
    }
  } catch (e) {}
}

function applyNewYearTheme() {
  document.body.classList.toggle("theme-newyear", nyThemeEnabled);
  const snowLayer = document.getElementById("snow-layer");
  if (snowLayer) {
    snowLayer.classList.toggle("hidden", !nyThemeEnabled);
  }
}

function toggleNewYearTheme() {
  nyThemeEnabled = !nyThemeEnabled;
  localStorage.setItem("larper_ny_theme", nyThemeEnabled ? "1" : "0");
  applyNewYearTheme();
  syncSettingsButtons();
  triggerHaptic("light");
  playSfx("click");
}

function toggleSoundSetting() {
  soundEnabled = !soundEnabled;
  localStorage.setItem("larper_sound", soundEnabled ? "1" : "0");
  syncSettingsButtons();
  triggerHaptic("light");
  if (soundEnabled) playSfx("turn");
}

function toggleMusicSetting() {
  musicEnabled = !musicEnabled;
  localStorage.setItem("larper_music", musicEnabled ? "1" : "0");
  syncSettingsButtons();
  triggerHaptic("light");
  if (musicEnabled) startBgMusicLoop();
  else stopBgMusicLoop();
}

function toggleVibroSetting() {
  vibroEnabled = !vibroEnabled;
  localStorage.setItem("larper_vibro", vibroEnabled ? "1" : "0");
  syncSettingsButtons();
  if (vibroEnabled) triggerHaptic("medium");
}

function syncSettingsButtons() {
  const bNy = document.getElementById("btn-toggle-ny");
  if (bNy) {
    bNy.textContent = nyThemeEnabled ? "✅ Вкл" : "❌ Выкл";
    bNy.className = nyThemeEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
  }
  const bSnd = document.getElementById("btn-toggle-sound");
  if (bSnd) {
    bSnd.textContent = soundEnabled ? "✅ Вкл" : "❌ Выкл";
    bSnd.className = soundEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
  }
  const bMus = document.getElementById("btn-toggle-music");
  if (bMus) {
    bMus.textContent = musicEnabled ? "✅ Вкл" : "❌ Выкл";
    bMus.className = musicEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
  }
  const bVib = document.getElementById("btn-toggle-vibro");
  if (bVib) {
    bVib.textContent = vibroEnabled ? "✅ Вкл" : "❌ Выкл";
    bVib.className = vibroEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
  }
}

// ============================================================================
// СИСТЕМА УРОВНЕЙ (0–10, ДО 3000 XP) И НАГРАД КАСТОМИЗАЦИИ
// ============================================================================
const LEVEL_THRESHOLDS = [
  { level: 0, xp: 0, title: "Новичок" },
  { level: 1, xp: 100, title: "Сыщик-стажёр" },
  { level: 2, xp: 250, title: "Мастер намёков" },
  { level: 3, xp: 450, title: "Хитрый лис" },
  { level: 4, xp: 700, title: "Тень стола" },
  { level: 5, xp: 1000, title: "Ветеран блефа" },
  { level: 6, xp: 1350, title: "Интуиция 100%" },
  { level: 7, xp: 1750, title: "Гроза Ларперов" },
  { level: 8, xp: 2150, title: "Магистр слов" },
  { level: 9, xp: 2550, title: "Легенда арены" },
  { level: 10, xp: 3000, title: "Абсолютный Ларпер" }
];

const NICK_COLOR_OPTIONS = [
  { id: "", label: "Стандарт", reqLevel: 0, vip: false },
  { id: "nick-lvl-1", label: "Мята", reqLevel: 1, vip: false },
  { id: "nick-lvl-2", label: "Небо", reqLevel: 2, vip: false },
  { id: "nick-lvl-3", label: "Сирень", reqLevel: 3, vip: false },
  { id: "nick-lvl-4", label: "Персик", reqLevel: 4, vip: false },
  { id: "nick-lvl-5", label: "Лимон", reqLevel: 5, vip: false },
  { id: "nick-lvl-6", label: "Бирюза", reqLevel: 6, vip: false },
  { id: "nick-lvl-7", label: "Роза", reqLevel: 7, vip: false },
  { id: "nick-lvl-8", label: "Индиго", reqLevel: 8, vip: false },
  { id: "nick-lvl-9", label: "Коралл", reqLevel: 9, vip: false },
  { id: "nick-lvl-10", label: "Звезда", reqLevel: 10, vip: false },
  { id: "nick-vip-neon", label: "👑 Неон", reqLevel: 0, vip: true },
  { id: "nick-vip-gold", label: "👑 Золото", reqLevel: 0, vip: true },
  { id: "nick-vip-cyber", label: "👑 Кибер", reqLevel: 0, vip: true },
  { id: "nick-vip-fire", label: "👑 Огонь", reqLevel: 0, vip: true },
  { id: "nick-vip-frost", label: "👑 Мороз", reqLevel: 0, vip: true }
];

const FRAME_OPTIONS = [
  { id: "", label: "Без рамки", reqLevel: 0, vip: false },
  { id: "frame-lvl-1", label: "Мята", reqLevel: 1, vip: false },
  { id: "frame-lvl-2", label: "Небо", reqLevel: 2, vip: false },
  { id: "frame-lvl-3", label: "Сирень", reqLevel: 3, vip: false },
  { id: "frame-lvl-4", label: "Персик", reqLevel: 4, vip: false },
  { id: "frame-lvl-5", label: "Лимон", reqLevel: 5, vip: false },
  { id: "frame-lvl-6", label: "Бирюза", reqLevel: 6, vip: false },
  { id: "frame-lvl-7", label: "Роза", reqLevel: 7, vip: false },
  { id: "frame-lvl-8", label: "Индиго", reqLevel: 8, vip: false },
  { id: "frame-lvl-9", label: "Коралл", reqLevel: 9, vip: false },
  { id: "frame-lvl-10", label: "Звезда", reqLevel: 10, vip: false },
  { id: "frame-vip-neon", label: "👑 Неон", reqLevel: 0, vip: true },
  { id: "frame-vip-gold", label: "👑 Золото", reqLevel: 0, vip: true },
  { id: "frame-vip-cyber", label: "👑 Кибер", reqLevel: 0, vip: true },
  { id: "frame-vip-emerald", label: "👑 Изумруд", reqLevel: 0, vip: true },
  { id: "frame-vip-newyear", label: "👑 Мороз", reqLevel: 0, vip: true }
];

const TEXT_COLOR_OPTIONS = [
  { id: "", label: "Белый (стандарт)", reqLevel: 0, vip: false },
  { id: "text-lvl-1", label: "Мятный", reqLevel: 1, vip: false },
  { id: "text-lvl-2", label: "Небесный", reqLevel: 2, vip: false },
  { id: "text-lvl-3", label: "Лаванда", reqLevel: 3, vip: false },
  { id: "text-lvl-4", label: "Кремовый", reqLevel: 4, vip: false },
  { id: "text-lvl-5", label: "Солнечный", reqLevel: 5, vip: false },
  { id: "text-lvl-6", label: "Аква", reqLevel: 6, vip: false },
  { id: "text-lvl-7", label: "Пудра", reqLevel: 7, vip: false },
  { id: "text-lvl-8", label: "Индиго", reqLevel: 8, vip: false },
  { id: "text-lvl-9", label: "Персик", reqLevel: 9, vip: false },
  { id: "text-lvl-10", label: "Светло-золотой", reqLevel: 10, vip: false },
  { id: "text-vip-gold", label: "👑 Золотой", reqLevel: 0, vip: true },
  { id: "text-vip-frost", label: "👑 Морозный", reqLevel: 0, vip: true }
];

const BADGE_OPTIONS = [
  { id: "", label: "Без значка", reqLevel: 0, vip: false },
  { id: "⚡", label: "⚡ Молния", reqLevel: 5, vip: false },
  { id: "🦊", label: "🦊 Лис", reqLevel: 5, vip: false },
  { id: "🎯", label: "🎯 Снайпер", reqLevel: 10, vip: false },
  { id: "🌟", label: "🌟 Звезда", reqLevel: 10, vip: false },
  { id: "💎", label: "👑 Алмаз", reqLevel: 0, vip: true },
  { id: "🔥", label: "👑 Огонь", reqLevel: 0, vip: true },
  { id: "❄️", label: "👑 Снежинка", reqLevel: 0, vip: true },
  { id: "🏆", label: "👑 Кубок", reqLevel: 0, vip: true }
];

const VIP_EXTRA_REACTIONS = ["🔥", "💎", "👑", "🫡", "🤯", "💜"];

let userProfile = {
  xp: 0,
  vipUntil: 0,
  tempFrameUntil: 0,
  lastBonusAt: 0,
  activeColor: "",
  activeFrame: "",
  activeText: "",
  activeBadge: "",
  vipReaction: "🔥",
  banned: false
};

let currentFeedbackType = "idea";
let currentAdminTab = "radar";
let bonusTimerInterval = null;

function isUserVip() {
  return Number(userProfile.vipUntil || 0) > Date.now();
}

function getUserLevelInfo(xpVal) {
  const xp = Math.max(0, Number(xpVal) || 0);
  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1] || null;
  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].xp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] || null;
    }
  }
  return { current, next, xp };
}

function getEffectiveFrame() {
  if (userProfile.activeFrame) {
    const fObj = FRAME_OPTIONS.find(f => f.id === userProfile.activeFrame);
    if (fObj && fObj.vip && !isUserVip()) {
      if (Number(userProfile.tempFrameUntil || 0) > Date.now() && userProfile.activeFrame === "frame-vip-neon") {
        return "frame-vip-neon";
      }
      return "";
    }
    return userProfile.activeFrame;
  }
  if (Number(userProfile.tempFrameUntil || 0) > Date.now()) {
    return "frame-vip-neon";
  }
  return "";
}

function applyInterfaceTextColor() {
  const allTextClasses = TEXT_COLOR_OPTIONS.map(t => t.id).filter(Boolean);
  document.body.classList.remove(...allTextClasses);
  if (userProfile.activeText) {
    const tObj = TEXT_COLOR_OPTIONS.find(t => t.id === userProfile.activeText);
    if (!tObj || !tObj.vip || isUserVip()) {
      document.body.classList.add(userProfile.activeText);
    }
  }
}

function formatPlayerNameHtml(playerObj) {
  const rawName = String((playerObj && playerObj.name) || "Игрок")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const colorCls = (playerObj && playerObj.colorClass) ? ` class="${playerObj.colorClass}"` : "";
  const badgeStr = (playerObj && playerObj.badge) ? ` ${playerObj.badge}` : "";
  const crownStr = (playerObj && playerObj.isVip) ? `<span class="vip-crown">👑</span>` : "";
  return `${crownStr}<span${colorCls} style="font-weight:700;">${rawName}</span>${badgeStr}`;
}

// ============================================================================
// ЗАГРУЗКА ДАННЫХ ПОЛЬЗОВАТЕЛЯ, ОБЪЯВЛЕНИЙ И ОТКРЫТЫХ КОМНАТ
// ============================================================================
function initProfileSystem() {
  applyNewYearTheme();
  syncSettingsButtons();

  if (isAdmin) {
    const admBtn = document.getElementById("btn-admin-open");
    if (admBtn) admBtn.classList.remove("hidden");
  }

  const idSpan = document.getElementById("settings-my-id");
  if (idSpan) {
    idSpan.textContent = myId;
    idSpan.style.cursor = "pointer";
    idSpan.onclick = () => {
      if (typeof fallbackCopy === "function") fallbackCopy(myId);
      triggerHaptic("light");
      idSpan.textContent = myId + " ✅";
      setTimeout(() => { idSpan.textContent = myId; }, 1400);
    };
  }

  // Слушаем профиль текущего игрока в Firebase
  db.ref("users/" + myId).on("value", snap => {
    const data = snap.val() || {};
    userProfile = {
      xp: Number(data.xp) || 0,
      vipUntil: Number(data.vipUntil) || 0,
      tempFrameUntil: Number(data.tempFrameUntil) || 0,
      lastBonusAt: Number(data.lastBonusAt) || 0,
      activeColor: data.activeColor || "",
      activeFrame: data.activeFrame || "",
      activeText: data.activeText || "",
      activeBadge: data.activeBadge || "",
      vipReaction: data.vipReaction || "🔥",
      banned: Boolean(data.banned)
    };

    if (userProfile.banned) {
      document.body.innerHTML = `<div class="container" style="justify-content:center; align-items:center; text-align:center;">
        <div class="card">
          <h2 style="color:var(--danger);">⛔ Доступ ограничен</h2>
          <p class="sub" style="margin-top:8px;">Ваш аккаунт заблокирован администратором игры.</p>
        </div>
      </div>`;
      return;
    }

    // Автосброс VIP-стилей, если срок VIP истёк
    const vip = isUserVip();
    if (!vip) {
      const upd = {};
      const cObj = NICK_COLOR_OPTIONS.find(c => c.id === userProfile.activeColor);
      if (cObj && cObj.vip) upd.activeColor = "";

      const fObj = FRAME_OPTIONS.find(f => f.id === userProfile.activeFrame);
      const hasTempNeon = Number(userProfile.tempFrameUntil || 0) > Date.now() && userProfile.activeFrame === "frame-vip-neon";
      if (fObj && fObj.vip && !hasTempNeon) upd.activeFrame = "";

      const tObj = TEXT_COLOR_OPTIONS.find(t => t.id === userProfile.activeText);
      if (tObj && tObj.vip) upd.activeText = "";

      const bObj = BADGE_OPTIONS.find(b => b.id === userProfile.activeBadge);
      if (bObj && bObj.vip) upd.activeBadge = "";

      if (Object.keys(upd).length > 0) {
        db.ref("users/" + myId).update(upd);
      }
    }

    applyInterfaceTextColor();
    renderProfileModal();

    // Синхронизируем стили игрока в текущей комнате (если он в лобби/игре)
    if (typeof currentRoom !== "undefined" && currentRoom && typeof roomData !== "undefined" && roomData && roomData.players && roomData.players[myId]) {
      db.ref(`rooms/${currentRoom}/players/${myId}`).update({
        isVip: vip,
        colorClass: userProfile.activeColor || "",
        frameClass: getEffectiveFrame(),
        badge: userProfile.activeBadge || "",
        vipReaction: vip ? (userProfile.vipReaction || "🔥") : ""
      });
    }
  });

  // Глобальное объявление от админа
  db.ref("config/announcement").on("value", snap => {
    const text = snap.val();
    const box = document.getElementById("global-announcement");
    if (!box) return;
    if (text && String(text).trim().length > 0) {
      box.textContent = "📢 " + String(text).trim();
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
    }
  });

  // Подписка на открытые комнаты в сети
  subscribePublicRooms();
}

// ============================================================================
// ОТРИСОВКА ПРОФИЛЯ И ВЫБОР КАСТОМИЗАЦИИ
// ============================================================================
function toggleProfileModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    renderProfileModal();
    if (bonusTimerInterval) clearInterval(bonusTimerInterval);
    bonusTimerInterval = setInterval(updateBonusButtonState, 1000);
  } else {
    if (bonusTimerInterval) clearInterval(bonusTimerInterval);
  }
  document.getElementById("modal-profile").classList.toggle("hidden", !show);
}

function toggleRulesModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
  }
  document.getElementById("modal-rules").classList.toggle("hidden", !show);
}

function toggleSettingsModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    syncSettingsButtons();
  }
  document.getElementById("modal-settings").classList.toggle("hidden", !show);
}

function renderProfileModal() {
  const vip = isUserVip();
  const lvlInfo = getUserLevelInfo(userProfile.xp);
  const curLvl = lvlInfo.current.level;

  const vipBadge = document.getElementById("profile-vip-badge");
  if (vipBadge) {
    if (vip) {
      const daysLeft = Math.max(1, Math.ceil((userProfile.vipUntil - Date.now()) / (24 * 60 * 60 * 1000)));
      vipBadge.className = "badge badge-score";
      vipBadge.textContent = `👑 VIP (${daysLeft} дн.)`;
    } else {
      vipBadge.className = "badge";
      vipBadge.textContent = "Обычный";
    }
  }

  const nickInp = document.getElementById("input-nick");
  const displayNick = (nickInp && nickInp.value.trim()) || "Игрок";
  const previewCard = document.getElementById("profile-preview-card");
  const effFrame = getEffectiveFrame();
  if (previewCard) {
    previewCard.className = "role-box profile-preview block-gap" + (effFrame ? " " + effFrame : "");
  }

  const previewName = document.getElementById("profile-preview-name");
  if (previewName) {
    previewName.innerHTML = formatPlayerNameHtml({
      name: displayNick,
      isVip: vip,
      colorClass: userProfile.activeColor,
      badge: userProfile.activeBadge
    });
  }

  const lvlLabel = document.getElementById("profile-level-label");
  const xpFill = document.getElementById("profile-xp-fill");
  if (lvlLabel && xpFill) {
    if (lvlInfo.next) {
      const spanXp = lvlInfo.next.xp - lvlInfo.current.xp;
      const gainedXp = lvlInfo.xp - lvlInfo.current.xp;
      const pct = Math.min(100, Math.max(4, Math.round((gainedXp / spanXp) * 100)));
      lvlLabel.textContent = `Ур. ${curLvl} (${lvlInfo.current.title}) • ${lvlInfo.xp} / ${lvlInfo.next.xp} XP`;
      xpFill.style.width = pct + "%";
    } else {
      lvlLabel.textContent = `Ур. 10 (${lvlInfo.current.title}) • ${lvlInfo.xp} XP (МАКС)`;
      xpFill.style.width = "100%";
    }
  }

  // Прогресс уровней: текущий и следующий
  const lvlList = document.getElementById("profile-levels-list");
  if (lvlList) {
    let lHtml = `<div class="player-item">
      <span>⭐ Текущий: <b>Ур. ${curLvl} — ${lvlInfo.current.title}</b></span>
      <span class="badge badge-civil">Открыто</span>
    </div>`;
    if (lvlInfo.next) {
      lHtml += `<div class="player-item" style="opacity:0.75;">
        <span>🔒 Следующий: <b>Ур. ${lvlInfo.next.level} — ${lvlInfo.next.title}</b></span>
        <span class="badge">${lvlInfo.next.xp} XP</span>
      </div>`;
    }
    lvlList.innerHTML = lHtml;
  }

  // Цвета текста ника
  const colorsEl = document.getElementById("profile-active-colors");
  if (colorsEl) {
    colorsEl.innerHTML = NICK_COLOR_OPTIONS.map(c => {
      const unlocked = c.vip ? vip : (curLvl >= c.reqLevel);
      const selected = userProfile.activeColor === c.id;
      const lockText = unlocked ? "" : ` (Ур.${c.reqLevel})`;
      return `<div class="pill${selected ? " selected" : ""}" style="opacity:${unlocked ? "1" : "0.45"};"
        onclick="equipCustomization('activeColor', '${c.id}', ${unlocked})">
        <span class="${c.id}">${c.label}${lockText}</span>
      </div>`;
    }).join("");
  }

  // Рамки профиля и лобби
  const framesEl = document.getElementById("profile-active-frames");
  if (framesEl) {
    framesEl.innerHTML = FRAME_OPTIONS.map(f => {
      const hasTemp = f.id === "frame-vip-neon" && Number(userProfile.tempFrameUntil || 0) > Date.now();
      const unlocked = f.vip ? (vip || hasTemp) : (curLvl >= f.reqLevel);
      const selected = effFrame === f.id;
      const lockText = unlocked ? "" : ` (Ур.${f.reqLevel})`;
      return `<div class="pill${selected ? " selected" : ""}" style="opacity:${unlocked ? "1" : "0.45"};"
        onclick="equipCustomization('activeFrame', '${f.id}', ${unlocked})">
        ${f.label}${lockText}
      </div>`;
    }).join("");
  }

  // Цвета текста интерфейса
  const textsEl = document.getElementById("profile-active-texts");
  if (textsEl) {
    textsEl.innerHTML = TEXT_COLOR_OPTIONS.map(t => {
      const unlocked = t.vip ? vip : (curLvl >= t.reqLevel);
      const selected = userProfile.activeText === t.id;
      const lockText = unlocked ? "" : ` (Ур.${t.reqLevel})`;
      return `<div class="pill${selected ? " selected" : ""}" style="opacity:${unlocked ? "1" : "0.45"};"
        onclick="equipCustomization('activeText', '${t.id}', ${unlocked})">
        ${t.label}${lockText}
      </div>`;
    }).join("");
  }

  // Значки возле ника
  const badgesEl = document.getElementById("profile-badges-grid");
  if (badgesEl) {
    badgesEl.innerHTML = BADGE_OPTIONS.map(b => {
      const unlocked = b.vip ? vip : (curLvl >= b.reqLevel);
      const selected = userProfile.activeBadge === b.id;
      const lockText = unlocked ? "" : ` (${b.reqLevel}ур)`;
      return `<div class="pill${selected ? " selected" : ""}" style="opacity:${unlocked ? "1" : "0.45"};"
        onclick="equipCustomization('activeBadge', '${b.id}', ${unlocked})">
        ${b.label}${lockText}
      </div>`;
    }).join("");
  }

  // Выбор 5-й VIP-реакции
  const vipReactEl = document.getElementById("vip-reactions-grid");
  if (vipReactEl) {
    vipReactEl.innerHTML = VIP_EXTRA_REACTIONS.map(em => {
      const selected = (userProfile.vipReaction || "🔥") === em;
      return `<div class="pill${selected ? " selected" : ""}" style="opacity:${vip ? "1" : "0.45"};"
        onclick="selectVipReaction('${em}')">
        5-я реакция: ${em}
      </div>`;
    }).join("");
  }

  updateBonusButtonState();
}

function equipCustomization(field, value, isUnlocked) {
  if (!isUnlocked) {
    triggerHaptic("error");
    alert("Эта награда откроется на более высоком уровне или с VIP-статусом!");
    return;
  }
  triggerHaptic("light");
  playSfx("click");
  db.ref("users/" + myId + "/" + field).set(value);
}

function selectVipReaction(emoji) {
  if (!isUserVip()) {
    triggerHaptic("error");
    openVipShop();
    return;
  }
  triggerHaptic("light");
  playSfx("click");
  db.ref("users/" + myId + "/vipReaction").set(emoji);
}

// ============================================================================
// БОНУС С РЕКЛАМОЙ ADSGRAM (BLOCK ID: 67146) И ПОКУПКА VIP ЗА TELEGRAM STARS
// ============================================================================
function updateBonusButtonState() {
  const btn = document.getElementById("btn-claim-bonus");
  if (!btn) return;
  const lastB = Number(userProfile.lastBonusAt) || 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  const leftMs = cooldownMs - (Date.now() - lastB);
  const vip = isUserVip();

  if (leftMs <= 0) {
    btn.disabled = false;
    btn.textContent = vip
      ? "👑 Ежедневный VIP-бонус: +100 XP"
      : "🎬 Бонус: +50 XP + Неон-рамка на 24ч";
  } else {
    btn.disabled = true;
    const hrs = Math.floor(leftMs / (60 * 60 * 1000));
    const mins = Math.floor((leftMs % (60 * 60 * 1000)) / (60 * 1000));
    btn.textContent = `⏳ Бонус через ${hrs} ч. ${mins} мин.`;
  }
}

function giveBonusReward() {
  const vip = isUserVip();
  const rewardXp = vip ? 100 : 50;
  const newXp = (Number(userProfile.xp) || 0) + rewardXp;
  const upd = {
    xp: newXp,
    lastBonusAt: Date.now()
  };
  if (!vip) {
    upd.tempFrameUntil = Date.now() + 24 * 60 * 60 * 1000;
    upd.activeFrame = "frame-vip-neon";
  }
  triggerHaptic("success");
  playSfx("win");
  db.ref("users/" + myId).update(upd);
}

function claimProfileBonus() {
  const lastB = Number(userProfile.lastBonusAt) || 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  if (Date.now() - lastB < cooldownMs) return;

  if (isUserVip()) {
    giveBonusReward();
    return;
  }

  if (window.Adsgram) {
    try {
      const AdController = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
      AdController.show().then(() => {
        giveBonusReward();
      }).catch(() => {
        alert("Реклама не досмотрена до конца или пока нет доступных роликов. Попробуй через минуту!");
      });
    } catch (e) {
      giveBonusReward();
    }
  } else {
    giveBonusReward();
  }
}

function openVipShop() {
  triggerHaptic("light");
  playSfx("click");
  toggleVipShopModal(true);
}

function toggleVipShopModal(show) {
  document.getElementById("modal-vip-shop").classList.toggle("hidden", !show);
}

function buyVipStars(planId) {
  triggerHaptic("medium");
  playSfx("click");

  fetch(STARS_WORKER_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: myId, planId: planId })
  })
    .then(res => res.json())
    .then(data => {
      if (!data || !data.invoiceUrl) {
        alert("Не удалось создать счёт. Проверь подключение воркера или попробуй позже.");
        return;
      }
      if (tg && tg.openInvoice) {
        tg.openInvoice(data.invoiceUrl, status => {
          if (status === "paid") {
            triggerHaptic("success");
            playSfx("win");
            toggleVipShopModal(false);
            alert("🎉 Оплата прошла успешно! Статус VIP активирован.");
          }
        });
      } else {
        window.open(data.invoiceUrl, "_blank");
      }
    })
    .catch(() => {
      alert("Ошибка соединения с сервером оплаты Telegram Stars.");
    });
}

// ============================================================================
// ОБРАТНАЯ СВЯЗЬ (РАЗДЕЛЬНЫЙ ВЫБОР: ИДЕЯ / БАГ)
// ============================================================================
function toggleFeedbackModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    selectFeedbackType("idea");
    const st = document.getElementById("fb-status");
    if (st) st.classList.add("hidden");
  }
  document.getElementById("modal-feedback").classList.toggle("hidden", !show);
}

function selectFeedbackType(type) {
  currentFeedbackType = type === "bug" ? "bug" : "idea";
  const pIdea = document.getElementById("fb-type-idea");
  const pBug = document.getElementById("fb-type-bug");
  if (pIdea) pIdea.classList.toggle("selected", currentFeedbackType === "idea");
  if (pBug) pBug.classList.toggle("selected", currentFeedbackType === "bug");
}

function submitFeedback() {
  const inp = document.getElementById("input-feedback");
  const text = (inp && inp.value.trim()) || "";
  if (text.length < 3) {
    alert("Напиши хотя бы пару слов!");
    return;
  }
  const nickInp = document.getElementById("input-nick");
  const nick = (nickInp && nickInp.value.trim()) || "Игрок";

  triggerHaptic("success");
  playSfx("click");

  const ref = db.ref("feedback").push();
  ref.set({
    id: ref.key,
    uid: myId,
    nick: nick,
    type: currentFeedbackType,
    text: text,
    rewarded: false,
    ts: Date.now()
  }).then(() => {
    inp.value = "";
    const st = document.getElementById("fb-status");
    if (st) {
      st.textContent = "✅ Спасибо! Сообщение отправлено разработчику.";
      st.classList.remove("hidden");
    }
    setTimeout(() => toggleFeedbackModal(false), 1200);
  });
}

// ============================================================================
// АДМИН-ПАНЕЛЬ (РАДАР КОМНАТ, ОТЗЫВЫ С ВЫДАЧЕЙ VIP, ИНСТРУМЕНТЫ)
// ============================================================================
function toggleAdminModal(show) {
  if (!isAdmin) return;
  if (show) {
    triggerHaptic("medium");
    playSfx("click");
    loadAdminRadar();
    loadAdminFeedback();
  }
  document.getElementById("modal-admin").classList.toggle("hidden", !show);
}

function switchAdminTab(tab) {
  currentAdminTab = tab;
  ["radar", "fb", "tools"].forEach(t => {
    document.getElementById("admin-tab-" + t).classList.toggle("selected", t === tab);
    document.getElementById("admin-pane-" + t).classList.toggle("hidden", t !== tab);
  });
  if (tab === "radar") loadAdminRadar();
  if (tab === "fb") loadAdminFeedback();
}

function loadAdminRadar() {
  if (!isAdmin) return;
  db.ref("rooms").once("value").then(snap => {
    const rooms = snap.val() || {};
    const listEl = document.getElementById("admin-rooms-list");
    const keys = Object.keys(rooms);
    let totalOnline = 0;
    let html = "";

    keys.forEach(code => {
      const r = rooms[code];
      const pCount = r && r.players ? Object.keys(r.players).length : 0;
      totalOnline += pCount;
      const stLabel = r.status === "lobby" ? "Лобби" : "В игре";
      html += `<div class="player-item">
        <div>
          <b>#${code}</b> • ${stLabel} (${pCount} чел.)
          <div style="font-size:11px; color:var(--hint);">Хост: ${r.host || "—"}</div>
        </div>
        <button class="btn-kick" onclick="adminCloseRoom('${code}')">Закрыть</button>
      </div>`;
    });

    document.getElementById("admin-online-badge").textContent = "Онлайн: " + totalOnline;
    listEl.innerHTML = html || `<div class="sub">Активных комнат сейчас нет.</div>`;
  });
}

function adminCloseRoom(code) {
  if (!isAdmin) return;
  db.ref("rooms/" + code).remove().then(() => loadAdminRadar());
}

function adminCleanDeadRooms() {
  if (!isAdmin) return;
  db.ref("rooms").once("value").then(snap => {
    const rooms = snap.val() || {};
    const updates = {};
    const now = Date.now();
    Object.keys(rooms).forEach(code => {
      const r = rooms[code];
      const pCount = r && r.players ? Object.keys(r.players).length : 0;
      const ageMs = now - (Number(r.lastActivity) || 0);
      if (pCount === 0 || ageMs > 2 * 60 * 60 * 1000) {
        updates[code] = null;
      }
    });
    db.ref("rooms").update(updates).then(() => {
      alert("Зависшие и пустые комнаты очищены!");
      loadAdminRadar();
    });
  });
}

function loadAdminFeedback() {
  if (!isAdmin) return;
  db.ref("feedback").limitToLast(25).once("value").then(snap => {
    const raw = snap.val() || {};
    const items = Object.values(raw).sort((a, b) => (b.ts || 0) - (a.ts || 0));
    const listEl = document.getElementById("admin-fb-list");

    if (items.length === 0) {
      listEl.innerHTML = `<div class="sub">Отзывов и баг-репортов пока нет.</div>`;
      return;
    }

    listEl.innerHTML = items.map(item => {
      const tag = item.type === "bug" ? "🐞 Баг" : "💡 Идея";
      const safeText = String(item.text || "").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const rewardBtn = item.rewarded
        ? `<span class="badge badge-civil">🎁 VIP выдан</span>`
        : `<button class="btn-sm btn-success" onclick="adminRewardFeedback('${item.id}', '${item.uid}')">🎁 VIP 7д</button>`;
      return `<div class="feed-msg">
        <div class="feed-head">
          <span><b>${tag}</b> • ${item.nick || "Игрок"} (${item.uid})</span>
          <button class="btn-kick" onclick="adminDeleteFeedback('${item.id}')">✕</button>
        </div>
        <div class="feed-text" style="font-size:13px; margin-bottom:6px;">${safeText}</div>
        <div>${rewardBtn}</div>
      </div>`;
    }).join("");
  });
}

function adminRewardFeedback(fbId, targetUid) {
  if (!isAdmin || !targetUid) return;
  const vipEnd = Date.now() + 7 * 24 * 60 * 60 * 1000;
  db.ref("users/" + targetUid + "/vipUntil").set(vipEnd);
  db.ref("feedback/" + fbId + "/rewarded").set(true).then(() => {
    alert("Игроку выдан VIP на 7 дней за полезный отзыв!");
    loadAdminFeedback();
  });
}

function adminDeleteFeedback(fbId) {
  if (!isAdmin) return;
  db.ref("feedback/" + fbId).remove().then(() => loadAdminFeedback());
}

function adminSetAnnouncement() {
  if (!isAdmin) return;
  const val = document.getElementById("admin-announce-input").value.trim();
  db.ref("config/announcement").set(val || null).then(() => {
    alert(val ? "Объявление опубликовано!" : "Объявление убрано!");
  });
}

function adminGrantVip(days) {
  if (!isAdmin) return;
  const tid = document.getElementById("admin-vip-id").value.trim();
  if (!tid) return;
  const until = days > 0 ? (Date.now() + days * 24 * 60 * 60 * 1000) : 0;
  db.ref("users/" + tid + "/vipUntil").set(until).then(() => {
    alert(days > 0 ? `VIP на ${days} дн. выдан игроку ${tid}` : `VIP снят с игрока ${tid}`);
  });
}

function adminResetXp() {
  if (!isAdmin) return;
  const tid = document.getElementById("admin-reset-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid).update({
    xp: 0,
    lastBonusAt: 0,
    tempFrameUntil: 0,
    activeColor: "",
    activeFrame: "",
    activeText: "",
    activeBadge: ""
  }).then(() => {
    alert(`Опыт, награды и таймер бонуса игрока ${tid} полностью сброшены!`);
  });
}

function adminToggleBan(banState) {
  if (!isAdmin) return;
  const tid = document.getElementById("admin-ban-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid + "/banned").set(banState).then(() => {
    alert(banState ? `Игрок ${tid} заблокирован.` : `Игрок ${tid} разблокирован.`);
  });
}

// ============================================================================
// СПИСОК ОТКРЫТЫХ КОМНАТ НА ГЛАВНОМ ЭКРАНЕ
// ============================================================================
function subscribePublicRooms() {
  db.ref("rooms").on("value", snap => {
    renderPublicRoomsList(snap.val() || {});
  });
}

function manualRefreshPublicRooms() {
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms").once("value").then(snap => {
    renderPublicRoomsList(snap.val() || {});
  });
}

function renderPublicRoomsList(roomsObj) {
  const listEl = document.getElementById("public-rooms-list");
  const countEl = document.getElementById("public-rooms-count");
  if (!listEl || !countEl) return;

  const openRooms = Object.values(roomsObj).filter(r => {
    if (!r || r.status !== "lobby") return false;
    const isPub = r.settings && r.settings.isPublic === true;
    const pCnt = r.players ? Object.keys(r.players).length : 0;
    const maxP = (r.settings && r.settings.vipRoom) ? 12 : 10;
    return isPub && pCnt > 0 && pCnt < maxP;
  });

  countEl.textContent = openRooms.length;
  if (openRooms.length === 0) {
    listEl.innerHTML = `<div class="sub">Пока нет открытых комнат — создай свою первым!</div>`;
    return;
  }

  listEl.innerHTML = openRooms.map(r => {
    const pList = Object.values(r.players || {});
    const hostPl = r.players && r.players[r.host];
    const hostName = hostPl ? hostPl.name : "Хост";
    const maxP = (r.settings && r.settings.vipRoom) ? 12 : 10;
    const vipTag = (r.settings && r.settings.vipRoom) ? "👑 " : "";
    return `<div class="player-item">
      <div>
        <div><b>${vipTag}Комната #${r.code}</b> • ${pList.length}/${maxP} чел.</div>
        <div style="font-size:12px; color:var(--hint);">Хост: ${hostName}</div>
      </div>
      <button class="btn-sm" onclick="quickJoinPublicRoom('${r.code}')">Войти</button>
    </div>`;
  }).join("");
}

function quickJoinPublicRoom(code) {
  const inp = document.getElementById("input-code");
  if (inp) inp.value = code;
  if (typeof joinRoom === "function") {
    joinRoom(false);
  }
}

