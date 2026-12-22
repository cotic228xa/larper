
const BOT_USERNAME = "Larper_play_bot";
const APP_VERSION = "1.0";
const ADMIN_IDS = ["tg_5334002062", "5334002062"];

const firebaseConfig = {
  apiKey: "AIzaSyC13WKtJ90J-gEanvdVjQx68XEn6XOUEWU",
  authDomain: "larper-3c5e1.firebaseapp.com",
  databaseURL: "https://larper-3c5e1-default-rtdb.firebaseio.com",
  projectId: "larper-3c5e1",
  storageBucket: "larper-3c5e1.firebasestorage.app",
  messagingSenderId: "402645959784",
  appId: "1:402645959784:web:ae7c5bd4c42fdd5302e7dd"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const ROLE_LABELS = {
  larper: "🎭 Ларпер",
  leader: "🎯 Ведущий (Мирный)",
  civil: "🛡️ Мирный",
  joker: "🃏 Джокер",
  analyst: "🕵️ Аналитик (Мирный)"
};

const BASE_REACTIONS = ["🤔", "👍", "😂", "👎"];
const VIP_EXTRA_EMOJIS = ["🔥", "💎", "👑", "🫡", "🤯", "💜"];
const LEVEL_THRESHOLDS = [0, 100, 250, 500, 750, 1000, 1300, 1500, 2000, 2500, 3000];
const LEVEL_BADGES = ["⚡", "🦊", "💀", "🎯", "🌟", "🏆"];

const LEVEL_REWARDS_META = {
  1: { name: "Ур. 1 (100 XP)", colorLabel: "Зелёный ник", colorClass: "nick-lvl-1", frameLabel: "Зелёная рамка", frameClass: "frame-lvl-1", textLabel: "Мятный текст", textClass: "text-lvl-1" },
  2: { name: "Ур. 2 (250 XP)", colorLabel: "Бирюзовый ник", colorClass: "nick-lvl-2", frameLabel: "Бирюзовая рамка", frameClass: "frame-lvl-2", textLabel: "Небесный текст", textClass: "text-lvl-2" },
  3: { name: "Ур. 3 (500 XP)", colorLabel: "Фиолетовый ник", colorClass: "nick-lvl-3", frameLabel: "Фиолетовая рамка", frameClass: "frame-lvl-3", textLabel: "Лавандовый текст", textClass: "text-lvl-3" },
  4: { name: "Ур. 4 (750 XP)", colorLabel: "Оранжевый ник", colorClass: "nick-lvl-4", frameLabel: "Оранжевая рамка", frameClass: "frame-lvl-4", textLabel: "Персиковый текст", textClass: "text-lvl-4" },
  5: { name: "Ур. 5 (1000 XP)", colorLabel: "Золотой ник", colorClass: "nick-lvl-5", frameLabel: "Золотая рамка", frameClass: "frame-lvl-5", textLabel: "Кремовый текст", textClass: "text-lvl-5" },
  6: { name: "Ур. 6 (1300 XP)", colorLabel: "Изумрудный ник", colorClass: "nick-lvl-6", frameLabel: "Изумрудная рамка", frameClass: "frame-lvl-6", textLabel: "Лаймовый текст", textClass: "text-lvl-6" },
  7: { name: "Ур. 7 (1500 XP)", colorLabel: "Сапфировый ник", colorClass: "nick-lvl-7", frameLabel: "Сапфировая рамка", frameClass: "frame-lvl-7", textLabel: "Ледяной текст", textClass: "text-lvl-7" },
  8: { name: "Ур. 8 (2000 XP)", colorLabel: "Малиновый ник", colorClass: "nick-lvl-8", frameLabel: "Малиновая рамка", frameClass: "frame-lvl-8", textLabel: "Нежно-розовый текст", textClass: "text-lvl-8" },
  9: { name: "Ур. 9 (2500 XP)", colorLabel: "Янтарный ник", colorClass: "nick-lvl-9", frameLabel: "Янтарная рамка", frameClass: "frame-lvl-9", textLabel: "Песочный текст", textClass: "text-lvl-9" },
  10: { name: "Ур. 10 (3000 XP)", colorLabel: "Легендарный ник", colorClass: "nick-lvl-10", frameLabel: "Легендарная рамка", frameClass: "frame-lvl-10", textLabel: "Жемчужный текст", textClass: "text-lvl-10" }
};

const tg = window.Telegram && window.Telegram.WebApp;
if (tg) {
  tg.ready();
  tg.expand();
}

const tgUser = (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) ? tg.initDataUnsafe.user : null;
let myId = localStorage.getItem("larper_pid");
if (tgUser && tgUser.id) {
  myId = "tg_" + String(tgUser.id);
  localStorage.setItem("larper_pid", myId);
} else if (!myId) {
  myId = "p_" + Math.random().toString(36).substr(2, 9);
  localStorage.setItem("larper_pid", myId);
}

const rawTgNumId = tgUser && tgUser.id ? String(tgUser.id) : "";
const savedNick = localStorage.getItem("larper_nick") || (tgUser ? tgUser.first_name : "") || "";
document.getElementById("input-nick").value = savedNick;

const myIdEl = document.getElementById("settings-my-id");
if (myIdEl) {
  myIdEl.textContent = myId + " 📋";
  myIdEl.style.cursor = "pointer";
  myIdEl.onclick = () => {
    fallbackCopy(myId);
    myIdEl.textContent = myId + " ✅ Скопировано!";
    setTimeout(() => { myIdEl.textContent = myId + " 📋"; }, 1500);
  };
}

let nyThemeEnabled = localStorage.getItem("larper_ny_theme") !== "0";
let vibroEnabled = localStorage.getItem("larper_vibro") === "1";
let soundEnabled = localStorage.getItem("larper_sound") === "1";
let musicEnabled = localStorage.getItem("larper_music") === "1";
let audioCtx = null;
let musicTimer = null;

function applyNewYearTheme() {
  document.body.classList.toggle("theme-newyear", nyThemeEnabled);
  const snowLayer = document.getElementById("snow-layer");
  if (!snowLayer) return;
  if (!nyThemeEnabled) {
    snowLayer.innerHTML = "";
    return;
  }
  if (snowLayer.children.length === 0) {
    const flakes = ["❄", "❅", "❆", "•"];
    for (let i = 0; i < 16; i++) {
      const sp = document.createElement("span");
      sp.className = "snowflake";
      sp.textContent = flakes[i % flakes.length];
      sp.style.left = ((i * 6.3) % 98) + "%";
      sp.style.fontSize = (10 + (i % 3) * 4) + "px";
      sp.style.animationDuration = (7 + (i % 5) * 2) + "s";
      sp.style.animationDelay = ((i * 0.7) % 6) + "s";
      snowLayer.appendChild(sp);
    }
  }
}

function toggleNewYearTheme() {
  nyThemeEnabled = !nyThemeEnabled;
  localStorage.setItem("larper_ny_theme", nyThemeEnabled ? "1" : "0");
  applyNewYearTheme();
  syncMediaButtons();
  playSfx("click");
}

function applyInterfaceTextColor(cls) {
  const toRemove = [];
  document.body.classList.forEach(c => {
    if (c.startsWith("text-lvl-") || c.startsWith("text-vip-")) toRemove.push(c);
  });
  toRemove.forEach(c => document.body.classList.remove(c));
  if (cls) document.body.classList.add(cls);
}

function ensureAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
}

function playTone(freq, duration = 0.12, type = "sine", vol = 0.08) {
  if (!soundEnabled) return;
  try {
    ensureAudio();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function playSfx(kind) {
  if (!soundEnabled) return;
  if (kind === "click") playTone(520, 0.06, "sine", 0.05);
  else if (kind === "turn") { playTone(587, 0.1, "triangle", 0.09); setTimeout(() => playTone(880, 0.16, "triangle", 0.09), 110); }
  else if (kind === "tick") playTone(740, 0.05, "sine", 0.04);
  else if (kind === "win") { playTone(523, 0.12, "triangle", 0.09); setTimeout(() => playTone(659, 0.12, "triangle", 0.09), 120); setTimeout(() => playTone(784, 0.25, "triangle", 0.1), 240); }
  else if (kind === "err") playTone(210, 0.18, "sawtooth", 0.06);
}

function updateMusicLoop() {
  if (musicTimer) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  if (!musicEnabled) return;
  const notes = [261.6, 329.6, 392.0, 493.9, 392.0, 329.6];
  let step = 0;
  musicTimer = setInterval(() => {
    if (!musicEnabled) return;
    try {
      ensureAudio();
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(notes[step % notes.length], audioCtx.currentTime);
      gain.gain.setValueAtTime(0.022, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.58);
      step++;
    } catch (e) {}
  }, 650);
}

function toggleSoundSetting() {
  soundEnabled = !soundEnabled;
  localStorage.setItem("larper_sound", soundEnabled ? "1" : "0");
  syncMediaButtons();
  if (soundEnabled) playSfx("click");
}

function toggleMusicSetting() {
  musicEnabled = !musicEnabled;
  localStorage.setItem("larper_music", musicEnabled ? "1" : "0");
  syncMediaButtons();
  updateMusicLoop();
}

function toggleVibroSetting() {
  vibroEnabled = !vibroEnabled;
  localStorage.setItem("larper_vibro", vibroEnabled ? "1" : "0");
  syncMediaButtons();
  if (vibroEnabled) triggerHaptic("medium");
}

function syncMediaButtons() {
  const bNy = document.getElementById("btn-toggle-ny");
  const bSnd = document.getElementById("btn-toggle-sound");
  const bMus = document.getElementById("btn-toggle-music");
  const bVib = document.getElementById("btn-toggle-vibro");
  if (bNy) { bNy.textContent = nyThemeEnabled ? "✅ Вкл" : "❌ Выкл"; bNy.className = nyThemeEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
  if (bSnd) { bSnd.textContent = soundEnabled ? "✅ Вкл" : "❌ Выкл"; bSnd.className = soundEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
  if (bMus) { bMus.textContent = musicEnabled ? "✅ Вкл" : "❌ Выкл"; bMus.className = musicEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
  if (bVib) { bVib.textContent = vibroEnabled ? "✅ Вкл" : "❌ Выкл"; bVib.className = vibroEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
}
applyNewYearTheme();
syncMediaButtons();

function triggerHaptic(type) {
  if (!vibroEnabled) return;
  try {
    if (tg && tg.HapticFeedback) {
      if (type === "success" || type === "warning" || type === "error") tg.HapticFeedback.notificationOccurred(type);
      else tg.HapticFeedback.impactOccurred(type || "light");
    } else if (navigator.vibrate) {
      navigator.vibrate(type === "heavy" ? 60 : 25);
    }
  } catch (e) {}
}

let userProfile = {
  xp: 0,
  vipUntil: 0,
  tempFrameUntil: 0,
  levelChoices: {},
  activeColor: "",
  activeFrame: "",
  activeText: "",
  activeBadge: "",
  vipEmoji: "🔥",
  lastBonusAt: 0,
  banned: false
};

function isUserVip(prof) {
  const p = prof || userProfile;
  return Boolean(p && p.vipUntil && Number(p.vipUntil) > Date.now());
}

function getLevelFromXp(xp) {
  const val = Number(xp) || 0;
  let lvl = 0;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (val >= LEVEL_THRESHOLDS[i]) lvl = i;
  }
  return lvl;
}

function isIdAdmin(uid) {
  const s = String(uid || "");
  return ADMIN_IDS.includes(s) || ADMIN_IDS.includes(s.replace("tg_", ""));
}

function checkIsAdmin() {
  return isIdAdmin(myId) || (rawTgNumId && isIdAdmin(rawTgNumId));
}

function refreshAdminButton() {
  const btn = document.getElementById("btn-admin-open");
  if (btn) btn.classList.toggle("hidden", !checkIsAdmin());
}

function formatTimeLeft(ms) {
  if (ms <= 0) return "0 мин.";
  const totalMin = Math.floor(ms / 60000);
  const days = Math.floor(totalMin / (60 * 24));
  const hrs = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return days + " дн. " + hrs + " ч.";
  if (hrs > 0) return hrs + " ч. " + mins + " мин.";
  return mins + " мин.";
}

db.ref("users/" + myId).on("value", snap => {
  const val = snap.val() || {};
  userProfile = Object.assign({
    xp: 0,
    vipUntil: 0,
    tempFrameUntil: 0,
    levelChoices: {},
    activeColor: "",
    activeFrame: "",
    activeText: "",
    activeBadge: "",
    vipEmoji: "🔥",
    lastBonusAt: 0,
    banned: false
  }, val);

  const cleanUpd = {};
  if (userProfile.vipUntil && Number(userProfile.vipUntil) <= Date.now()) {
    cleanUpd.vipUntil = 0;
    if (userProfile.activeColor && userProfile.activeColor.startsWith("nick-vip")) cleanUpd.activeColor = "";
    if (userProfile.activeFrame && userProfile.activeFrame.startsWith("frame-vip")) cleanUpd.activeFrame = "";
    if (userProfile.activeText && userProfile.activeText.startsWith("text-vip")) cleanUpd.activeText = "";
    if (userProfile.activeBadge === "👑") cleanUpd.activeBadge = "";
  }
  if (userProfile.tempFrameUntil && Number(userProfile.tempFrameUntil) <= Date.now()) {
    cleanUpd.tempFrameUntil = 0;
    if (!isUserVip(userProfile) && userProfile.activeFrame === "frame-vip-neon") cleanUpd.activeFrame = "";
  }
  if (Object.keys(cleanUpd).length > 0) {
    db.ref("users/" + myId).update(cleanUpd);
  }

  applyInterfaceTextColor(userProfile.activeText || "");

  if (userProfile.banned) {
    document.body.innerHTML = '<div class="container" style="justify-content:center;text-align:center;"><div class="card"><h2 style="color:var(--danger);">⛔ Доступ ограничен</h2><p class="sub">Ваш аккаунт заблокирован администратором за нарушение правил.</p></div></div>';
    return;
  }

  if (!document.getElementById("modal-profile").classList.contains("hidden")) {
    renderProfileModal();
  }
});

db.ref("meta/announcement").on("value", snap => {
  const text = snap.val();
  const box = document.getElementById("global-announcement");
  if (!box) return;
  if (text && String(text).trim()) {
    box.textContent = "📢 " + String(text).trim();
    box.classList.remove("hidden");
  } else {
    box.classList.add("hidden");
  }
});

function cleanStaleRoomsBackground() {
  const cutoff = Date.now() - 45 * 60 * 1000;
  db.ref("rooms").once("value").then(snap => {
    if (!snap.exists()) return;
    const updates = {};
    snap.forEach(child => {
      const r = child.val();
      const lastAct = r.lastActivity || r.createdAt || 0;
      const pCount = r.players ? Object.keys(r.players).length : 0;
      if (!r.code || pCount === 0 || lastAct < cutoff) {
        updates[child.key] = null;
      }
    });
    if (Object.keys(updates).length > 0) {
      db.ref("rooms").update(updates);
    }
  }).catch(() => {});
}
setTimeout(cleanStaleRoomsBackground, 1200);

function renderPublicRoomsSnapshot(snap) {
  const listEl = document.getElementById("public-rooms-list");
  const cntBadge = document.getElementById("public-rooms-count");
  if (!listEl) return;

  const openRooms = [];
  const cutoff = Date.now() - 45 * 60 * 1000;
  if (snap && snap.exists()) {
    snap.forEach(child => {
      const r = child.val();
      const lastAct = r.lastActivity || r.createdAt || Date.now();
      const pls = r.players ? Object.values(r.players) : [];
      const maxP = (r.settings && r.settings.maxPlayers) || 10;
      if (r.code && r.status === "lobby" && r.settings && r.settings.isPublic && pls.length > 0 && pls.length < maxP && lastAct >= cutoff) {
        openRooms.push({
          code: r.code,
          hostName: (r.players[r.host] && r.players[r.host].name) || "Игрок",
          count: pls.length,
          max: maxP,
          vipRoom: Boolean(r.settings.vipRoom),
          extended: Boolean(r.settings.enableLeader || r.settings.enableJoker || r.settings.enableAnalyst)
        });
      }
    });
  }

  if (cntBadge) cntBadge.textContent = openRooms.length;
  listEl.innerHTML = "";
  if (openRooms.length === 0) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Пока нет открытых комнат — создай свою первым!";
    listEl.appendChild(empty);
    return;
  }

  openRooms.forEach(rm => {
    const row = document.createElement("div");
    row.className = "room-row" + (rm.vipRoom ? " frame-lvl-5" : "");

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.style.cssText = "font-weight:700; font-size:14px;";
    title.textContent = (rm.vipRoom ? "👑 VIP Комната " : "Комната ") + rm.hostName;
    const sub = document.createElement("div");
    sub.style.cssText = "font-size:12px; color:var(--hint);";
    sub.textContent = (rm.extended ? "🔥 Расширенная" : "🎯 Классика") + " • Игроков: " + rm.count + "/" + rm.max;
    info.appendChild(title);
    info.appendChild(sub);

    const btn = document.createElement("button");
    btn.className = "btn-sm btn-success";
    btn.textContent = "Войти";
    btn.onclick = () => {
      document.getElementById("input-code").value = rm.code;
      joinRoom(false);
    };

    row.appendChild(info);
    row.appendChild(btn);
    listEl.appendChild(row);
  });
}

let publicRoomsRef = db.ref("rooms");
publicRoomsRef.on("value", renderPublicRoomsSnapshot);

function manualRefreshPublicRooms() {
  triggerHaptic("light");
  playSfx("click");
  const btn = document.getElementById("btn-refresh-rooms");
  if (btn) btn.textContent = "⏳";
  db.ref("rooms").once("value").then(snap => {
    renderPublicRoomsSnapshot(snap);
    if (btn) {
      btn.textContent = "✅";
      setTimeout(() => { btn.textContent = "🔄"; }, 900);
    }
  }).catch(() => {
    if (btn) btn.textContent = "🔄";
  });
}

function toggleRulesModal(show) {
  if (show) { triggerHaptic("light"); playSfx("click"); }
  document.getElementById("modal-rules").classList.toggle("hidden", !show);
}

function toggleSettingsModal(show) {
  if (show) { triggerHaptic("light"); playSfx("click"); }
  document.getElementById("modal-settings").classList.toggle("hidden", !show);
}

function toggleProfileModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    renderProfileModal();
  }
  document.getElementById("modal-profile").classList.toggle("hidden", !show);
}

let currentFeedbackType = "idea";
function toggleFeedbackModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    document.getElementById("fb-status").classList.add("hidden");
  }
  document.getElementById("modal-feedback").classList.toggle("hidden", !show);
}

function selectFeedbackType(t) {
  currentFeedbackType = t;
  document.getElementById("fb-type-idea").classList.toggle("selected", t === "idea");
  document.getElementById("fb-type-bug").classList.toggle("selected", t === "bug");
}

function submitFeedback() {
  const inp = document.getElementById("input-feedback");
  const st = document.getElementById("fb-status");
  const text = inp.value.trim();
  if (!text) return;

  const lastFb = Number(localStorage.getItem("larper_last_fb") || 0);
  if (Date.now() - lastFb < 60000) {
    st.style.color = "var(--warn)";
    st.textContent = "Подождите минуту перед следующей отправкой.";
    st.classList.remove("hidden");
    return;
  }

  localStorage.setItem("larper_last_fb", String(Date.now()));
  db.ref("feedback").push({
    userId: myId,
    nick: getNick(),
    type: currentFeedbackType,
    text: text,
    version: APP_VERSION,
    createdAt: Date.now()
  }).then(() => {
    inp.value = "";
    st.style.color = "var(--success)";
    st.textContent = "✅ Спасибо! Сообщение отправлено разработчику.";
    st.classList.remove("hidden");
    triggerHaptic("success");
    playSfx("click");
  });
}

function openVipInfo() {
  alert("💎 VIP-статус (ЛАРПЕР 1.0):\n\n• Корона 👑 и 5 градиентов ника\n• 5 цветных неоновых рамок профиля\n• Своя 5-я реакция (🔥, 💎, 👑 и др.) в ленте\n• VIP-комната: до 12 игроков, 30 сообщений в чате и режим «✍️ Своя игра»\n• Ежедневный бесплатный бонус +100 XP каждые 24 часа");
}

function renderProfileModal() {
  const vip = isUserVip();
  const xp = Number(userProfile.xp) || 0;
  const lvl = getLevelFromXp(xp);
  const nextXp = lvl < 10 ? LEVEL_THRESHOLDS[lvl + 1] : 3000;
  const prevXp = LEVEL_THRESHOLDS[lvl] || 0;
  const pct = lvl >= 10 ? 100 : Math.min(100, Math.max(0, Math.round(((xp - prevXp) / (nextXp - prevXp)) * 100)));

  const vBadge = document.getElementById("profile-vip-badge");
  if (vip) {
    const leftVipMs = Number(userProfile.vipUntil) - Date.now();
    vBadge.textContent = "👑 VIP • " + formatTimeLeft(leftVipMs);
    vBadge.className = "badge badge-score";
  } else {
    vBadge.textContent = "Обычный";
    vBadge.className = "badge";
  }
  vBadge.style.cursor = "pointer";
  vBadge.onclick = openVipInfo;

  const hasTempFrame = Boolean(userProfile.tempFrameUntil && Number(userProfile.tempFrameUntil) > Date.now());
  const effectiveFrame = userProfile.activeFrame || (hasTempFrame ? "frame-vip-neon" : "");

  const pCard = document.getElementById("profile-preview-card");
  pCard.className = "role-box profile-preview " + effectiveFrame;
  const pName = document.getElementById("profile-preview-name");
  pName.className = "preview-nick " + (userProfile.activeColor || "");
  const badgePrefix = userProfile.activeBadge ? (userProfile.activeBadge + " ") : (vip ? "👑 " : "");
  pName.textContent = badgePrefix + getNick();

  document.getElementById("profile-level-label").textContent = lvl >= 10
    ? "Уровень 10 (MAX) • " + xp + " XP"
    : "Уровень " + lvl + " • " + xp + " / " + nextXp + " XP";
  document.getElementById("profile-xp-fill").style.width = pct + "%";

  const lvlList = document.getElementById("profile-levels-list");
  lvlList.innerHTML = "";
  const choices = userProfile.levelChoices || {};

  const levelsToShow = [];
  if (lvl >= 1) levelsToShow.push(lvl);
  if (lvl < 10) levelsToShow.push(lvl + 1);

  levelsToShow.forEach(i => {
    const meta = LEVEL_REWARDS_META[i];
    const unlocked = (lvl >= i);
    const picked = choices[i];

    const row = document.createElement("div");
    row.className = "level-reward-row";

    const left = document.createElement("div");
    left.style.fontWeight = "700";
    left.textContent = (unlocked ? "✅ " : "🔒 ") + meta.name;
    row.appendChild(left);

    const right = document.createElement("div");
    right.style.cssText = "display:flex; gap:4px; flex-wrap:wrap; justify-content:flex-end;";

    if (!unlocked) {
      const span = document.createElement("span");
      span.style.color = "var(--hint)";
      span.textContent = "Ник / Рамка / Текст";
      right.appendChild(span);
    } else if (!picked) {
      const btnC = document.createElement("button");
      btnC.className = "btn-sm";
      btnC.style.padding = "4px 6px";
      btnC.textContent = "🎨 Ник";
      btnC.onclick = () => chooseLevelReward(i, "color");

      const btnF = document.createElement("button");
      btnF.className = "btn-sm btn-sec";
      btnF.style.padding = "4px 6px";
      btnF.textContent = "🖼️ Рамка";
      btnF.onclick = () => chooseLevelReward(i, "frame");

      const btnT = document.createElement("button");
      btnT.className = "btn-sm btn-sec";
      btnT.style.padding = "4px 6px";
      btnT.textContent = "✍️ Текст";
      btnT.onclick = () => chooseLevelReward(i, "text");

      right.appendChild(btnC);
      right.appendChild(btnF);
      right.appendChild(btnT);
    } else {
      const tag = document.createElement("span");
      tag.className = "badge";
      if (picked === "color") tag.textContent = "🎨 " + meta.colorLabel;
      else if (picked === "frame") tag.textContent = "🖼️ " + meta.frameLabel;
      else tag.textContent = "✍️ " + meta.textLabel;
      right.appendChild(tag);
    }

    row.appendChild(right);
    lvlList.appendChild(row);
  });

  const colorsBox = document.getElementById("profile-active-colors");
  const framesBox = document.getElementById("profile-active-frames");
  const textsBox = document.getElementById("profile-active-texts");
  colorsBox.innerHTML = "";
  framesBox.innerHTML = "";
  textsBox.innerHTML = "";

  const availColors = [{ label: "Стандартный", cls: "" }];
  const availFrames = [{ label: "Без рамки", cls: "" }];
  const availTexts = [{ label: "Стандартный", cls: "" }];

  for (let i = 1; i <= 10; i++) {
    if (lvl >= i) {
      const meta = LEVEL_REWARDS_META[i];
      if (choices[i] === "color" || vip) availColors.push({ label: meta.colorLabel, cls: meta.colorClass });
      if (choices[i] === "frame" || vip) availFrames.push({ label: meta.frameLabel, cls: meta.frameClass });
      if (choices[i] === "text" || vip) availTexts.push({ label: meta.textLabel, cls: meta.textClass });
    }
  }
  if (hasTempFrame && !vip) {
    availFrames.push({ label: "⚡ Неон (24ч)", cls: "frame-vip-neon" });
  }
  if (vip) {
    availColors.push({ label: "👑 Неон-розовый", cls: "nick-vip-pink" });
    availColors.push({ label: "👑 Золотой", cls: "nick-vip-gold" });
    availColors.push({ label: "👑 Кибер-неон", cls: "nick-vip-cyber" });
    availColors.push({ label: "👑 Огненный", cls: "nick-vip-fire" });
    availColors.push({ label: "👑 Морозный", cls: "nick-vip-frost" });

    availFrames.push({ label: "👑 Неон-розовая", cls: "frame-vip-neon" });
    availFrames.push({ label: "👑 Изумрудная", cls: "frame-vip-emerald" });
    availFrames.push({ label: "👑 Кибер-синяя", cls: "frame-vip-cyber" });
    availFrames.push({ label: "👑 Радужная", cls: "frame-vip-rainbow" });
    availFrames.push({ label: "❄️ Новогодняя", cls: "frame-vip-newyear" });

    availTexts.push({ label: "👑 Золотой текст", cls: "text-vip-gold" });
    availTexts.push({ label: "❄️ Морозный текст", cls: "text-vip-frost" });
  }

  availColors.forEach(c => {
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeColor || "") === c.cls ? " selected" : "");
    p.textContent = c.label;
    p.onclick = () => {
      db.ref("users/" + myId + "/activeColor").set(c.cls);
      if (currentRoom) db.ref("rooms/" + currentRoom + "/players/" + myId + "/nickColor").set(c.cls);
    };
    colorsBox.appendChild(p);
  });

  availFrames.forEach(f => {
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeFrame || "") === f.cls ? " selected" : "");
    p.textContent = f.label;
    p.onclick = () => {
      db.ref("users/" + myId + "/activeFrame").set(f.cls);
      if (currentRoom) db.ref("rooms/" + currentRoom + "/players/" + myId + "/nickFrame").set(f.cls);
    };
    framesBox.appendChild(p);
  });

  availTexts.forEach(t => {
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeText || "") === t.cls ? " selected" : "");
    p.textContent = t.label;
    p.onclick = () => {
      db.ref("users/" + myId + "/activeText").set(t.cls);
    };
    textsBox.appendChild(p);
  });

  const badgesBox = document.getElementById("profile-badges-grid");
  badgesBox.innerHTML = "";
  const badgeOptions = ["Без значка", ...LEVEL_BADGES];
  if (vip) badgeOptions.push("👑");

  badgeOptions.forEach(b => {
    const val = b === "Без значка" ? "" : b;
    const isLegend = (b === "🏆");
    const unlockedBadge = isLegend ? (lvl >= 10 || vip) : (lvl >= 5 || vip);
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeBadge || "") === val ? " selected" : "");
    p.textContent = unlockedBadge ? b : ("🔒 " + b);
    p.onclick = () => {
      if (!unlockedBadge) return;
      db.ref("users/" + myId + "/activeBadge").set(val);
      if (currentRoom) db.ref("rooms/" + currentRoom + "/players/" + myId + "/nickBadge").set(val);
    };
    badgesBox.appendChild(p);
  });

  const vipReactGrid = document.getElementById("vip-reactions-grid");
  vipReactGrid.innerHTML = "";
  VIP_EXTRA_EMOJIS.forEach(em => {
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.vipEmoji || "🔥") === em ? " selected" : "");
    p.textContent = vip ? ("Реакция " + em) : ("🔒 " + em);
    p.onclick = () => {
      if (!vip) { openVipInfo(); return; }
      db.ref("users/" + myId + "/vipEmoji").set(em);
    };
    vipReactGrid.appendChild(p);
  });

  const bonusBtn = document.getElementById("btn-claim-bonus");
  const lastB = Number(userProfile.lastBonusAt) || 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  const leftMs = (lastB + cooldownMs) - Date.now();

  if (leftMs <= 0) {
    bonusBtn.disabled = false;
    bonusBtn.textContent = vip
      ? "👑 Забрать бесплатный VIP-бонус +100 XP"
      : "🎬 Бонус: +50 XP + Неон-рамка на 24ч";
  } else {
    bonusBtn.disabled = true;
    bonusBtn.textContent = "⏳ Бонус через " + formatTimeLeft(leftMs);
  }
}

function chooseLevelReward(lvlNum, type) {
  const meta = LEVEL_REWARDS_META[lvlNum];
  if (!meta) return;
  triggerHaptic("success");
  playSfx("click");
  const upd = {};
  upd["levelChoices/" + lvlNum] = type;
  if (type === "color") upd["activeColor"] = meta.colorClass;
  if (type === "frame") upd["activeFrame"] = meta.frameClass;
  if (type === "text") upd["activeText"] = meta.textClass;
  db.ref("users/" + myId).update(upd);
}

function claimProfileBonus() {
  const lastB = Number(userProfile.lastBonusAt) || 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  if (Date.now() - lastB < cooldownMs) return;

  const vip = isUserVip();
  const rewardXp = vip ? 100 : 50;
  const newXp = (Number(userProfile.xp) || 0) + rewardXp;
  const upd = { xp: newXp, lastBonusAt: Date.now() };
  if (!vip) {
    upd.tempFrameUntil = Date.now() + cooldownMs;
    upd.activeFrame = "frame-vip-neon";
  }

  triggerHaptic("success");
  playSfx("win");
  db.ref("users/" + myId).update(upd);
}

function toggleAdminModal(show) {
  if (!checkIsAdmin()) return;
  if (show) {
    triggerHaptic("light");
    loadAdminData();
  }
  document.getElementById("modal-admin").classList.toggle("hidden", !show);
}

function switchAdminTab(tab) {
  ["radar", "fb", "tools"].forEach(t => {
    document.getElementById("admin-tab-" + t).classList.toggle("selected", t === tab);
    document.getElementById("admin-pane-" + t).classList.toggle("hidden", t !== tab);
  });
  loadAdminData();
}

function loadAdminData() {
  if (!checkIsAdmin()) return;
  db.ref("rooms").once("value").then(snap => {
    const list = document.getElementById("admin-rooms-list");
    list.innerHTML = "";
    let totalOnline = 0;
    if (snap.exists()) {
      snap.forEach(ch => {
        const r = ch.val();
        const roomKey = ch.key;
        const cnt = r.players ? Object.keys(r.players).length : 0;
        totalOnline += cnt;
        const row = document.createElement("div");
        row.className = "player-item";
        const labelCode = r.code ? ("#" + r.code) : ("#битая (" + roomKey + ")");
        row.innerHTML = "<span><b>" + labelCode + "</b> (" + (r.status === "game" ? "В игре" : "Лобби") + ") • " + cnt + " чел.</span>";
        const del = document.createElement("button");
        del.className = "btn-kick";
        del.textContent = "Закрыть";
        del.onclick = () => { db.ref("rooms/" + roomKey).remove().then(loadAdminData); };
        row.appendChild(del);
        list.appendChild(row);
      });
    }
    document.getElementById("admin-online-badge").textContent = "Онлайн: " + totalOnline;
    if (!list.children.length) list.innerHTML = '<div class="sub">Активных комнат нет</div>';
  });

  db.ref("feedback").limitToLast(25).once("value").then(snap => {
    const list = document.getElementById("admin-fb-list");
    list.innerHTML = "";
    if (!snap.exists()) {
      list.innerHTML = '<div class="sub">Отзывов пока нет</div>';
      return;
    }
    const items = [];
    snap.forEach(ch => items.push(Object.assign({ key: ch.key }, ch.val())));
    items.reverse().forEach(fb => {
      const box = document.createElement("div");
      box.className = "feed-msg";
      const head = document.createElement("div");
      head.className = "feed-head";
      head.textContent = (fb.type === "bug" ? "🐞 БАГ" : "💡 ИДЕЯ") + " • " + fb.nick + " (" + fb.userId + ")";
      const body = document.createElement("div");
      body.style.cssText = "font-size:13px; margin:4px 0 8px;";
      body.textContent = fb.text;

      const actions = document.createElement("div");
      actions.className = "row";

      const btnVip = document.createElement("button");
      btnVip.className = "btn-sm btn-success";
      btnVip.textContent = "🎁 VIP 7д";
      btnVip.onclick = () => {
        db.ref("users/" + fb.userId + "/vipUntil").set(Date.now() + 7 * 24 * 60 * 60 * 1000);
        alert("VIP на 7 дней выдан игроку " + fb.nick);
      };

      const btnBan = document.createElement("button");
      btnBan.className = "btn-sm btn-danger";
      btnBan.textContent = "🔨 Бан";
      btnBan.onclick = () => {
        db.ref("users/" + fb.userId + "/banned").set(true);
        alert("Игрок " + fb.nick + " забанен");
      };

      const btnDel = document.createElement("button");
      btnDel.className = "btn-sm btn-sec";
      btnDel.textContent = "🗑️";
      btnDel.onclick = () => { db.ref("feedback/" + fb.key).remove().then(loadAdminData); };

      actions.appendChild(btnVip);
      actions.appendChild(btnBan);
      actions.appendChild(btnDel);

      box.appendChild(head);
      box.appendChild(body);
      box.appendChild(actions);
      list.appendChild(box);
    });
  });
}

function adminCleanDeadRooms() {
  cleanStaleRoomsBackground();
  setTimeout(loadAdminData, 450);
}

function adminSetAnnouncement() {
  const val = document.getElementById("admin-announce-input").value.trim();
  db.ref("meta/announcement").set(val || null);
}

function adminGrantVip(days) {
  const tid = document.getElementById("admin-vip-id").value.trim();
  if (!tid) return;
  const until = days > 0 ? (Date.now() + days * 24 * 60 * 60 * 1000) : 0;
  db.ref("users/" + tid + "/vipUntil").set(until).then(() => alert("Статус VIP обновлён!"));
}

function adminResetXp() {
  const tid = document.getElementById("admin-reset-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid).update({
    xp: 0,
    levelChoices: null,
    activeColor: "",
    activeFrame: "",
    activeText: "",
    activeBadge: ""
  }).then(() => alert("Опыт и награды игрока " + tid + " обнулены!"));
}

function adminToggleBan(state) {
  const tid = document.getElementById("admin-ban-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid + "/banned").set(state).then(() => alert(state ? "Забанен!" : "Разбанен!"));
}

let currentRoom = null;
let roomRef = null;
let roomData = null;
let timerInterval = null;
let lastNotifiedTurnKey = "";
let lastAnimatedRoleKey = "";
let turnHandledKey = "";
let lastLobbyChatAt = 0;

(function checkStartParam() {
  let startCode = "";
  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) {
    startCode = String(tg.initDataUnsafe.start_param).trim();
  } else {
    const urlParams = new URLSearchParams(window.location.search);
    startCode = (urlParams.get("tgWebAppStartParam") || urlParams.get("room") || "").trim();
  }
  if (/^\d{4}$/.test(startCode)) {
    document.getElementById("input-code").value = startCode;
    setTimeout(() => joinRoom(true), 250);
  }
  refreshAdminButton();
})();

function getNick() {
  const raw = document.getElementById("input-nick").value.trim() || "Игрок";
  localStorage.setItem("larper_nick", raw);
  return raw;
}

function normalizeWord(str) {
  return String(str || "").trim().toLowerCase().replace(/ё/g, "е");
}

function getPlayerRole(data, uid) {
  if (!data) return "civil";
  if (data.roles && data.roles[uid]) return data.roles[uid];
  if (getLarpersList(data).includes(uid)) return "larper";
  if (data.leaderId === uid) return "leader";
  return "civil";
}

function getLarpersList(data) {
  if (!data) return [];
  if (Array.isArray(data.larperIds)) return data.larperIds;
  if (data.larperIds && typeof data.larperIds === "object") return Object.values(data.larperIds);
  if (data.larperId) return [data.larperId];
  return [];
}

function isPlayerCivilTeam(data, uid) {
  const role = getPlayerRole(data, uid);
  return role === "civil" || role === "leader" || role === "analyst";
}

function showScreen(id) {
  ["screen-home", "screen-lobby", "screen-game"].forEach(s => {
    document.getElementById(s).classList.add("hidden");
  });
  document.getElementById(id).classList.remove("hidden");
}

function buildPlayerPayload(nick) {
  const vip = isUserVip();
  const hasTemp = Boolean(userProfile.tempFrameUntil && Number(userProfile.tempFrameUntil) > Date.now());
  return {
    id: myId,
    name: nick,
    alive: true,
    afkCount: 0,
    vip: vip,
    isAdmin: checkIsAdmin(),
    nickColor: userProfile.activeColor || "",
    nickFrame: userProfile.activeFrame || (hasTemp ? "frame-vip-neon" : ""),
    nickBadge: userProfile.activeBadge || (vip ? "👑" : "")
  };
}

function createRoom(isPublic = false) {
  triggerHaptic("light");
  playSfx("click");
  const nick = getNick();
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const vip = isUserVip();
  const maxPlayers = vip ? 12 : 10;

  const btnPriv = document.getElementById("btn-create-priv");
  const btnPub = document.getElementById("btn-create-pub");
  if (btnPriv) { btnPriv.disabled = true; if (!isPublic) btnPriv.textContent = "⏳ Создаём..."; }
  if (btnPub) { btnPub.disabled = true; if (isPublic) btnPub.textContent = "⏳ Создаём..."; }

  db.ref("rooms/" + code).set({
    code: code,
    host: myId,
    status: "lobby",
    createdAt: Date.now(),
    lastActivity: Date.now(),
    settings: {
      rounds: 1,
      topic: "games",
      turnTime: 45,
      isPublic: Boolean(isPublic),
      vipRoom: vip,
      maxPlayers: maxPlayers,
      enableLeader: false,
      enableJoker: false,
      enableAnalyst: false,
      customWords: ""
    },
    scores: { [myId]: 0 },
    players: {
      [myId]: buildPlayerPayload(nick)
    }
  }).then(() => {
    if (btnPriv) { btnPriv.disabled = false; btnPriv.textContent = "🔒 Приватная"; }
    if (btnPub) { btnPub.disabled = false; btnPub.textContent = "🌐 Открытая"; }
    enterRoom(code);
  }).catch(() => {
    if (btnPriv) { btnPriv.disabled = false; btnPriv.textContent = "🔒 Приватная"; }
    if (btnPub) { btnPub.disabled = false; btnPub.textContent = "🌐 Открытая"; }
  });
}

function joinRoom(isAuto = false) {
  if (!isAuto) { triggerHaptic("light"); playSfx("click"); }
  const nick = getNick();
  const code = document.getElementById("input-code").value.trim();
  if (code.length !== 4) {
    if (!isAuto) alert("Введи 4-значный код комнаты!");
    return;
  }
  const btnJoin = document.getElementById("btn-join-code");
  if (btnJoin && !isAuto) { btnJoin.disabled = true; btnJoin.textContent = "⏳ Входим..."; }

  db.ref("rooms/" + code).once("value").then(snap => {
    if (btnJoin) { btnJoin.disabled = false; btnJoin.textContent = "Войти по коду"; }
    if (!snap.exists()) {
      if (!isAuto) alert("Комната не найдена!");
      return;
    }
    const data = snap.val();
    const pls = data.players ? Object.values(data.players) : [];
    const maxP = (data.settings && data.settings.maxPlayers) || 10;

    if (data.status !== "lobby" && (!data.players || !data.players[myId])) {
      if (!isAuto) alert("Игра уже идёт!");
      return;
    }
    if (!data.players || !data.players[myId]) {
      if (pls.length >= maxP) {
        if (!isAuto) alert("Комната заполнена (максимум " + maxP + " игроков)!");
        return;
      }
    }

    const existingScore = (data.scores && typeof data.scores[myId] === "number") ? data.scores[myId] : 0;
    const updates = {};
    updates["players/" + myId] = buildPlayerPayload(nick);
    updates["scores/" + myId] = existingScore;
    updates["lastActivity"] = Date.now();
    db.ref("rooms/" + code).update(updates).then(() => enterRoom(code));
  }).catch(() => {
    if (btnJoin) { btnJoin.disabled = false; btnJoin.textContent = "Войти по коду"; }
  });
}

function enterRoom(code) {
  currentRoom = code;
  if (roomRef) roomRef.off();
  roomRef = db.ref("rooms/" + code);

  roomRef.on("value", snap => {
    if (!snap.exists()) {
      alert("Комната закрыта.");
      leaveRoom(true);
      return;
    }
    const val = snap.val();
    if (!val.players || !val.players[myId]) {
      alert("Ты вышел или был исключён из комнаты.");
      leaveRoom(true);
      return;
    }
    roomData = val;
    renderState();
  });
}

function leaveRoom(silent = false) {
  if (timerInterval) clearInterval(timerInterval);
  const codeToLeave = currentRoom;
  const dataSnap = roomData;

  if (roomRef) roomRef.off();
  currentRoom = null;
  roomData = null;
  lastNotifiedTurnKey = "";
  lastAnimatedRoleKey = "";
  turnHandledKey = "";
  showScreen("screen-home");

  if (!silent && codeToLeave && dataSnap && dataSnap.players) {
    const remainingIds = Object.keys(dataSnap.players).filter(id => id !== myId);
    if (remainingIds.length === 0) {
      db.ref("rooms/" + codeToLeave).remove();
      return;
    }

    const upd = {};
    upd["players/" + myId] = null;
    upd["lastActivity"] = Date.now();

    if (dataSnap.host === myId) {
      const nextHost = remainingIds[0];
      upd["host"] = nextHost;
      const nextHostVip = Boolean(dataSnap.players[nextHost] && dataSnap.players[nextHost].vip);
      upd["settings/vipRoom"] = nextHostVip;
      upd["settings/maxPlayers"] = nextHostVip ? 12 : 10;
    }

    if (dataSnap.status === "game" && dataSnap.phase !== "end") {
      const newOrder = (dataSnap.order || []).filter(id => id !== myId);
      upd["order"] = newOrder;
      const activeId = (dataSnap.order || [])[dataSnap.turnIndex || 0];
      if (dataSnap.phase === "turns" && activeId === myId) {
        const nextIdx = (dataSnap.turnIndex || 0) >= newOrder.length ? 0 : (dataSnap.turnIndex || 0);
        upd["turnIndex"] = nextIdx;
        upd["phaseEnd"] = Date.now() + 30000;
        upd["turnStartedAt"] = Date.now();
      }
    }

    db.ref("rooms/" + codeToLeave).update(upd);
  }
}

function confirmLeaveDuringGame() {
  if (confirm("Точно выйти из текущей партии? Ты выбудешь из раунда.")) {
    triggerHaptic("medium");
    leaveRoom(false);
  }
}

function transferHost(targetId) {
  if (!roomData || roomData.host !== myId || targetId === myId) return;
  if (!roomData.players || !roomData.players[targetId]) return;
  triggerHaptic("medium");
  playSfx("click");
  const targetVip = Boolean(roomData.players[targetId].vip);
  db.ref("rooms/" + currentRoom).update({
    host: targetId,
    "settings/vipRoom": targetVip,
    "settings/maxPlayers": targetVip ? 12 : 10,
    lastActivity: Date.now()
  });
}

function kickFromLobby(targetId) {
  if (!roomData || roomData.host !== myId || targetId === myId) return;
  triggerHaptic("medium");
  db.ref("rooms/" + currentRoom + "/players/" + targetId).remove();
}

function copyRoomCode() {
  if (!currentRoom) return;
  triggerHaptic("light");
  playSfx("click");
  const btn = document.getElementById("btn-copy");
  const markCopied = () => {
    btn.textContent = "✅ Скопировано";
    setTimeout(() => { btn.textContent = "📋 Код"; }, 1600);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(currentRoom).then(markCopied).catch(() => {
      fallbackCopy(currentRoom);
      markCopied();
    });
  } else {
    fallbackCopy(currentRoom);
    markCopied();
  }
}

function shareInviteLink() {
  if (!currentRoom) return;
  triggerHaptic("medium");
  const inviteUrl = "https://t.me/" + BOT_USERNAME + "?startapp=" + currentRoom;
  const shareText = "Заходи в ЛАРПЕР 1.0! Код комнаты: " + currentRoom;
  const tgShareUrl = "https://t.me/share/url?url=" + encodeURIComponent(inviteUrl) + "&text=" + encodeURIComponent(shareText);

  if (tg && tg.openTelegramLink) tg.openTelegramLink(tgShareUrl);
  else window.open(tgShareUrl, "_blank");
}

function fallbackCopy(text) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand("copy"); } catch (e) {}
  document.body.removeChild(ta);
}

function selectSetting(key, val) {
  if (roomData && roomData.host === myId) {
    triggerHaptic("light");
    playSfx("click");
    db.ref("rooms/" + currentRoom).update({
      ["settings/" + key]: val,
      lastActivity: Date.now()
    });
  }
}

function saveCustomWords() {
  if (!roomData || roomData.host !== myId) return;
  if (!isUserVip()) {
    openVipInfo();
    document.getElementById("input-custom-words").value = "";
    return;
  }
  const raw = document.getElementById("input-custom-words").value.trim();
  db.ref("rooms/" + currentRoom + "/settings/customWords").set(raw);
}

function applyRolePreset(preset) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("medium");
  const isExtended = (preset === "extended");
  db.ref("rooms/" + currentRoom + "/settings").update({
    enableLeader: isExtended,
    enableJoker: isExtended,
    enableAnalyst: isExtended
  });
}

function toggleExtraRole(roleKey) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  const settings = roomData.settings || {};
  if (roleKey === "leader") {
    db.ref("rooms/" + currentRoom + "/settings/enableLeader").set(!Boolean(settings.enableLeader));
  } else if (roleKey === "joker") {
    db.ref("rooms/" + currentRoom + "/settings/enableJoker").set(!Boolean(settings.enableJoker));
  } else if (roleKey === "analyst") {
    db.ref("rooms/" + currentRoom + "/settings/enableAnalyst").set(!Boolean(settings.enableAnalyst));
  }
}

function toggleAdvSettingsModal(show) {
  if (show) {
    triggerHaptic("light");
    syncAdvSettingsUI();
  }
  document.getElementById("modal-adv-settings").classList.toggle("hidden", !show);
}

function syncAdvSettingsUI() {
  if (!roomData) return;
  const isHost = (roomData.host === myId);
  const settings = roomData.settings || {};
  const leaderOn = Boolean(settings.enableLeader);
  const jokerOn = Boolean(settings.enableJoker);
  const analystOn = Boolean(settings.enableAnalyst);
  const isPublic = Boolean(settings.isPublic);

  const badge = document.getElementById("adv-mode-badge");
  if (badge) {
    badge.textContent = isHost ? "Редактирование" : "Только просмотр";
    badge.className = isHost ? "badge" : "badge badge-score";
  }

  const pClassic = document.getElementById("preset-classic");
  const pExtended = document.getElementById("preset-extended");
  if (pClassic && pExtended) {
    pClassic.classList.toggle("selected", !leaderOn && !jokerOn && !analystOn);
    pExtended.classList.toggle("selected", leaderOn && jokerOn && analystOn);
  }

  const vPriv = document.getElementById("vis-private");
  const vPub = document.getElementById("vis-public");
  if (vPriv && vPub) {
    vPriv.classList.toggle("selected", !isPublic);
    vPub.classList.toggle("selected", isPublic);
  }

  const btnLeader = document.getElementById("btn-role-leader");
  if (btnLeader) {
    btnLeader.textContent = leaderOn ? "✅ Вкл" : "❌ Выкл";
    btnLeader.className = leaderOn ? "btn-sm btn-success" : "btn-sm btn-sec";
    btnLeader.disabled = !isHost;
  }

  const btnJoker = document.getElementById("btn-role-joker");
  if (btnJoker) {
    btnJoker.textContent = jokerOn ? "✅ Вкл" : "❌ Выкл";
    btnJoker.className = jokerOn ? "btn-sm btn-success" : "btn-sm btn-sec";
    btnJoker.disabled = !isHost;
  }

  const btnAnalyst = document.getElementById("btn-role-analyst");
  if (btnAnalyst) {
    btnAnalyst.textContent = analystOn ? "✅ Вкл" : "❌ Выкл";
    btnAnalyst.className = analystOn ? "btn-sm btn-success" : "btn-sm btn-sec";
    btnAnalyst.disabled = !isHost;
  }

  const cwInp = document.getElementById("input-custom-words");
  if (cwInp) {
    cwInp.value = settings.customWords || "";
    cwInp.disabled = !isHost;
  }
}

function applyLightAutoCorrect(str) {
  const s = str.replace(/\s+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function sendLobbyChat() {
  if (!currentRoom || !roomData || roomData.status !== "lobby") return;
  const inp = document.getElementById("input-lobby-chat");
  let text = inp.value.trim();
  if (!text) return;

  const vip = isUserVip();
  const cooldown = vip ? 800 : 1800;
  if (Date.now() - lastLobbyChatAt < cooldown) {
    triggerHaptic("error");
    return;
  }
  lastLobbyChatAt = Date.now();

  if (vip) text = applyLightAutoCorrect(text);

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";

  const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
  const maxMsgs = isVipRoom ? 30 : 15;
  const existing = roomData.lobbyChat ? Object.entries(roomData.lobbyChat) : [];
  const updates = {};

  if (existing.length >= maxMsgs) {
    const toDelete = existing.slice(0, existing.length - maxMsgs + 1);
    toDelete.forEach(([k]) => { updates["lobbyChat/" + k] = null; });
  }

  const newKey = db.ref("rooms/" + currentRoom + "/lobbyChat").push().key;
  updates["lobbyChat/" + newKey] = {
    name: getNick(),
    text: text,
    vip: vip,
    isAdmin: checkIsAdmin(),
    color: userProfile.activeColor || ""
  };
  updates["lastActivity"] = Date.now();

  db.ref("rooms/" + currentRoom).update(updates);
}

function getTurnDurationMs() {
  const sec = (roomData && roomData.settings && Number(roomData.settings.turnTime)) || 45;
  return sec * 1000;
}

function pruneOldAssociations() {
  if (!roomData || !roomData.associations) return;
  const arr = Object.values(roomData.associations);
  if (!arr.length) return;

  const groups = [];
  arr.forEach(item => {
    const key = (item.stage || 1) + "_" + (item.round || 1);
    if (!groups.includes(key)) groups.push(key);
  });

  if (groups.length > 2) {
    const keep = new Set(groups.slice(-2));
    const updates = {};
    arr.forEach(item => {
      const key = (item.stage || 1) + "_" + (item.round || 1);
      if (!keep.has(key)) updates["associations/" + item.id] = null;
    });
    if (Object.keys(updates).length > 0) db.ref("rooms/" + currentRoom).update(updates);
  }
}

function pickJokerWord(currentTopic) {
  const allTopics = Object.keys(DICT);
  const otherTopics = allTopics.filter(t => t !== currentTopic);
  const sourceTopics = otherTopics.length > 0 ? otherTopics : allTopics;
  const randomTopic = sourceTopics[Math.floor(Math.random() * sourceTopics.length)];
  const list = DICT[randomTopic] || DICT.random;
  const picked = list[Math.floor(Math.random() * list.length)];
  return picked ? picked.word : "Космос";
}
function startGame() {
  if (!roomData || roomData.host !== myId) return;
  const players = Object.values(roomData.players || {});
  if (players.length < 3) return;
  triggerHaptic("heavy");
  playSfx("turn");

  const settings = roomData.settings || {};
  const topicKey = settings.topic || "games";
  const topicList = DICT[topicKey] || DICT.games;

  let customList = [];
  if (settings.customWords && settings.customWords.trim()) {
    customList = settings.customWords
      .split(",")
      .map(w => w.trim())
      .filter(w => w.length > 0 && w.length <= 32)
      .map(w => ({ word: w, hints: ["Своя игра от хоста", "Секретное слово", "Угадай по ассоциациям"] }));
  }

  const activePool = customList.length >= 4 ? customList : topicList;
  const shuffled = [...activePool].sort(() => Math.random() - 0.5);
  const candidates = shuffled.slice(0, 4);

  const ids = players.map(p => p.id).sort(() => Math.random() - 0.5);
  const larperCount = ids.length >= 9 ? 3 : (ids.length >= 6 ? 2 : 1);
  const larperIds = ids.slice(0, larperCount);
  const nonLarpers = ids.slice(larperCount);

  const roles = {};
  larperIds.forEach(lid => { roles[lid] = "larper"; });

  let cursor = 0;
  let leaderId = "";
  const leaderEnabled = Boolean(settings.enableLeader);

  if (leaderEnabled && nonLarpers.length > cursor) {
    leaderId = nonLarpers[cursor++];
    roles[leaderId] = "leader";
  }

  let jokerId = "";
  let jokerWord = "";
  if (settings.enableJoker && ids.length >= 4 && nonLarpers.length > cursor) {
    jokerId = nonLarpers[cursor++];
    roles[jokerId] = "joker";
    jokerWord = pickJokerWord(topicKey);
  }

  let analystId = "";
  if (settings.enableAnalyst && ids.length >= 4 && nonLarpers.length > cursor) {
    analystId = nonLarpers[cursor++];
    roles[analystId] = "analyst";
  }

  while (cursor < nonLarpers.length) {
    roles[nonLarpers[cursor++]] = "civil";
  }

  const updatedPlayers = {};
  players.forEach(p => {
    updatedPlayers[p.id] = { ...p, alive: true, afkCount: 0 };
  });

  const roundNum = (roomData.roundNumber || 0) + 1;
  const turnMs = getTurnDurationMs();

  if (leaderEnabled && leaderId) {
    db.ref("rooms/" + currentRoom).update({
      status: "game",
      roundNumber: roundNum,
      phase: "word_choice",
      leaderId: leaderId,
      larperId: larperIds[0],
      larperIds: larperIds,
      jokerId: jokerId,
      jokerWord: jokerWord,
      analystId: analystId,
      analystUsed: false,
      analystTarget: "",
      analystResult: "",
      roles: roles,
      wordCandidates: candidates,
      word: "",
      larperHint: "",
      stage: 1,
      order: ids,
      turnIndex: 0,
      phaseEnd: Date.now() + 20000,
      turnStartedAt: Date.now(),
      players: updatedPlayers,
      associations: null,
      chat: null,
      ghostChat: null,
      votes: null,
      eliminatedId: null,
      winner: null,
      winReason: null,
      lastTallyResult: null,
      xpAwardedRound: 0,
      lastActivity: Date.now()
    });
  } else {
    const chosen = candidates[0] || { word: "Космос", hints: ["Вселенная", "Звёзды", "Орбита"] };
    const hint = (chosen.hints && chosen.hints.length)
      ? chosen.hints[Math.floor(Math.random() * chosen.hints.length)]
      : "Общая тема";

    db.ref("rooms/" + currentRoom).update({
      status: "game",
      roundNumber: roundNum,
      phase: "turns",
      leaderId: "",
      larperId: larperIds[0],
      larperIds: larperIds,
      jokerId: jokerId,
      jokerWord: jokerWord,
      analystId: analystId,
      analystUsed: false,
      analystTarget: "",
      analystResult: "",
      roles: roles,
      wordCandidates: null,
      word: chosen.word,
      larperHint: hint,
      stage: 1,
      order: ids,
      turnIndex: 0,
      phaseEnd: Date.now() + turnMs,
      turnStartedAt: Date.now(),
      players: updatedPlayers,
      associations: null,
      chat: null,
      ghostChat: null,
      votes: null,
      eliminatedId: null,
      winner: null,
      winReason: null,
      lastTallyResult: null,
      xpAwardedRound: 0,
      lastActivity: Date.now()
    });
  }
}

function chooseSecretWord(idx) {
  if (!roomData || roomData.phase !== "word_choice" || roomData.leaderId !== myId) return;
  const cands = roomData.wordCandidates || [];
  const chosen = cands[idx] || cands[0];
  if (!chosen) return;

  triggerHaptic("success");
  playSfx("click");
  const hint = (chosen.hints && chosen.hints.length)
    ? chosen.hints[Math.floor(Math.random() * chosen.hints.length)]
    : "Общая тема";

  db.ref("rooms/" + currentRoom).update({
    word: chosen.word,
    larperHint: hint,
    phase: "turns",
    phaseEnd: Date.now() + getTurnDurationMs(),
    turnStartedAt: Date.now(),
    lastActivity: Date.now()
  });
}

function useAnalystDossier(targetId) {
  if (!roomData || roomData.phase !== "vote") return;
  if (getPlayerRole(roomData, myId) !== "analyst") return;
  if (roomData.analystUsed) return;
  const me = roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;
  if (!targetId || targetId === myId) return;

  const targetPlayer = roomData.players[targetId];
  if (!targetPlayer || !targetPlayer.alive) return;

  triggerHaptic("medium");
  playSfx("turn");
  const targetIsCivilTeam = isPlayerCivilTeam(roomData, targetId);
  const sideLabel = targetIsCivilTeam
    ? "🛡️ Команда Мирных"
    : "⚠️ Чужой (Не из команды Мирных)";
  const dossierText = "Досье на «" + targetPlayer.name + "»: " + sideLabel;

  db.ref("rooms/" + currentRoom).update({
    analystUsed: true,
    analystTarget: targetId,
    analystResult: dossierText,
    lastActivity: Date.now()
  });
}

function renderState() {
  if (!roomData) return;

  if (roomData.status === "lobby") {
    showScreen("screen-lobby");
    if (timerInterval) clearInterval(timerInterval);

    document.getElementById("lobby-code").textContent = roomData.code;
    const settings = roomData.settings || {};
    const isHost = (roomData.host === myId);
    const maxP = settings.maxPlayers || 10;
    const isVipRoom = Boolean(settings.vipRoom);

    const visBadge = document.getElementById("lobby-vis-badge");
    if (visBadge) {
      if (isVipRoom) {
        visBadge.textContent = settings.isPublic ? "👑 VIP Открытая" : "👑 VIP Приватная";
        visBadge.className = "badge badge-score";
      } else {
        visBadge.textContent = settings.isPublic ? "🌐 Открытая" : "🔒 Приватная";
        visBadge.className = "badge";
      }
    }

    const chatLimitBadge = document.getElementById("lobby-chat-limit-badge");
    if (chatLimitBadge) {
      chatLimitBadge.textContent = isVipRoom ? "👑 VIP • до 30 сообщ." : "до 15 сообщ.";
    }

    const playersList = document.getElementById("lobby-players");
    playersList.innerHTML = "";
    const players = Object.values(roomData.players || {});
    const scores = roomData.scores || {};
    document.getElementById("player-count").textContent = players.length;
    document.getElementById("player-max").textContent = maxP;

    const iAmAdmin = checkIsAdmin();

    players.forEach(p => {
      const div = document.createElement("div");
      div.className = "player-item " + (p.nickFrame || "");

      const left = document.createElement("div");
      left.style.cssText = "display:flex; align-items:center; gap:6px; flex-wrap:wrap;";
      const nameSpan = document.createElement("span");
      nameSpan.className = p.nickColor || "";
      const bPrefix = p.nickBadge ? (p.nickBadge + " ") : (p.vip ? "👑 " : "");
      nameSpan.textContent = bPrefix + p.name + (p.id === myId ? " (Ты)" : "");
      left.appendChild(nameSpan);

      if (p.isAdmin || isIdAdmin(p.id)) {
        const devTag = document.createElement("span");
        devTag.className = "badge badge-dev";
        devTag.textContent = "🛠️ Разработчик";
        left.appendChild(devTag);
      }

      if (iAmAdmin && p.id !== myId) {
        const idTag = document.createElement("span");
        idTag.style.cssText = "font-size:10px; font-family:monospace; color:var(--hint); cursor:pointer;";
        idTag.textContent = "[" + p.id + "]";
        idTag.onclick = () => {
          fallbackCopy(p.id);
          idTag.textContent = "[✅ Скопирован]";
          setTimeout(() => { idTag.textContent = "[" + p.id + "]"; }, 1200);
        };
        left.appendChild(idTag);
      }

      const right = document.createElement("div");
      right.style.cssText = "display:flex; align-items:center; gap:5px;";

      const pts = scores[p.id] || 0;
      if (pts > 0) {
        const scBadge = document.createElement("span");
        scBadge.className = "badge badge-score";
        scBadge.textContent = "🏆 " + pts;
        right.appendChild(scBadge);
      }

      if (p.id === roomData.host) {
        const hBadge = document.createElement("span");
        hBadge.className = "badge";
        hBadge.textContent = "Хост";
        right.appendChild(hBadge);
      } else if (isHost) {
        const crownBtn = document.createElement("button");
        crownBtn.className = "btn-crown";
        crownBtn.textContent = "👑";
        crownBtn.onclick = () => transferHost(p.id);
        right.appendChild(crownBtn);

        const kickBtn = document.createElement("button");
        kickBtn.className = "btn-kick";
        kickBtn.textContent = "✕";
        kickBtn.onclick = () => kickFromLobby(p.id);
        right.appendChild(kickBtn);
      }

      div.appendChild(left);
      div.appendChild(right);
      playersList.appendChild(div);
    });

    const lChatBox = document.getElementById("lobby-chat-box");
    lChatBox.innerHTML = "";
    const lMsgs = roomData.lobbyChat ? Object.values(roomData.lobbyChat) : [];
    lMsgs.forEach(m => {
      const line = document.createElement("div");
      line.className = "chat-line" + (m.vip ? " vip-msg" : "");
      const b = document.createElement("b");
      b.className = m.color || "";
      b.textContent = (m.isAdmin ? "🛠️ " : (m.vip ? "👑 " : "")) + m.name + ": ";
      line.appendChild(b);
      line.appendChild(document.createTextNode(m.text));
      lChatBox.appendChild(line);
    });
    lChatBox.scrollTop = lChatBox.scrollHeight;

    document.querySelectorAll("#set-topic .pill").forEach(el => {
      el.classList.toggle("selected", el.dataset.val === (settings.topic || "games"));
    });
    document.querySelectorAll("#set-rounds .pill").forEach(el => {
      el.classList.toggle("selected", Number(el.dataset.val) === Number(settings.rounds || 1));
    });
    document.querySelectorAll("#set-turntime .pill").forEach(el => {
      el.classList.toggle("selected", Number(el.dataset.val) === Number(settings.turnTime || 45));
    });

    if (!document.getElementById("modal-adv-settings").classList.contains("hidden")) {
      syncAdvSettingsUI();
    }

    const startBtn = document.getElementById("btn-start");
    if (!isHost) {
      startBtn.disabled = true;
      startBtn.textContent = "Ждём запуска от хоста...";
    } else if (players.length < 3) {
      startBtn.disabled = true;
      startBtn.textContent = "Нужно минимум 3 игрока (" + players.length + "/3)";
    } else {
      startBtn.disabled = false;
      startBtn.textContent = "🚀 Начать игру (" + players.length + " чел.)";
    }
    return;
  }

  showScreen("screen-game");
  const me = (roomData.players && roomData.players[myId]) || { alive: true };
  const amIAlive = Boolean(me.alive);
  const myRole = getPlayerRole(roomData, myId);
  const larpers = getLarpersList(roomData);
  const alivePlayers = Object.values(roomData.players || {}).filter(p => p.alive);
  const totalPlayersCount = Object.keys(roomData.players || {}).length;

  const currentRoleAnimKey = (roomData.roundNumber || 1) + "_" + myRole;
  if (lastAnimatedRoleKey !== currentRoleAnimKey) {
    lastAnimatedRoleKey = currentRoleAnimKey;
    const rc = document.getElementById("role-card");
    if (rc) {
      rc.classList.remove("role-flip-anim");
      void rc.offsetWidth;
      rc.classList.add("role-flip-anim");
    }
  }

  const activeRolesList = [];
  let aliveLarpersCount = 0;
  let aliveCivilsCount = 0;
  let aliveJokersCount = 0;
  alivePlayers.forEach(p => {
    const r = getPlayerRole(roomData, p.id);
    if (r === "larper") aliveLarpersCount++;
    else if (r === "joker") aliveJokersCount++;
    else aliveCivilsCount++;
  });
  if (aliveCivilsCount > 0) activeRolesList.push("🛡️ Мирные (" + aliveCivilsCount + ")");
  if (aliveLarpersCount > 0) activeRolesList.push("🎭 Ларперы (" + aliveLarpersCount + ")");
  if (aliveJokersCount > 0) activeRolesList.push("🃏 Джокер (" + aliveJokersCount + ")");
  document.getElementById("roster-roles-text").textContent = "В игре: " + (activeRolesList.join(", ") || "—");
  document.getElementById("roster-alive-text").textContent = "В строю: " + alivePlayers.length + "/" + totalPlayersCount;

  const deadBanner = document.getElementById("dead-banner");
  const ghostCard = document.getElementById("area-ghost-chat");
  if (!amIAlive && roomData.phase !== "end") {
    deadBanner.classList.remove("hidden");
    ghostCard.classList.remove("hidden");
    const gBox = document.getElementById("ghost-chat-box");
    gBox.innerHTML = "";
    const gMsgs = roomData.ghostChat ? Object.values(roomData.ghostChat) : [];
    gMsgs.forEach(m => {
      const line = document.createElement("div");
      line.className = "ghost-line";
      const b = document.createElement("b");
      b.style.color = "#c4b5fd";
      b.textContent = "👻 " + m.name + ": ";
      line.appendChild(b);
      line.appendChild(document.createTextNode(m.text));
      gBox.appendChild(line);
    });
    gBox.scrollTop = gBox.scrollHeight;
  } else {
    deadBanner.classList.add("hidden");
    ghostCard.classList.add("hidden");
  }

  const announce = document.getElementById("announce-banner");
  if (roomData.lastTallyResult && (roomData.phase === "turns" || roomData.phase === "vote")) {
    announce.textContent = roomData.lastTallyResult;
    announce.classList.remove("hidden");
  } else {
    announce.classList.add("hidden");
  }

  const roleCard = document.getElementById("role-card");
  const roleBadge = document.getElementById("role-badge");
  const secretWord = document.getElementById("secret-word");
  const roleMemo = document.getElementById("role-memo");
  const alliesBox = document.getElementById("larper-allies-box");
  const dossierBox = document.getElementById("analyst-dossier-box");

  roleCard.className = "role-box";
  roleBadge.className = "badge";
  alliesBox.classList.add("hidden");
  dossierBox.classList.add("hidden");

  const displayWord = roomData.word ? roomData.word : "⏳ Выбирается ведущим...";

  if (myRole === "larper") {
    roleCard.classList.add("role-larper");
    roleBadge.classList.add("badge-larper");
    roleBadge.textContent = ROLE_LABELS.larper;
    secretWord.textContent = "❓ Слово скрыто";

    if (larpers.length === 1) {
      const hintTxt = roomData.larperHint ? roomData.larperHint : "⏳ Ожидаем выбор слова...";
      roleMemo.textContent = "💡 Подсказка одиночки: «" + hintTxt + "». Угадай суть по словам других и не спались!";
    } else {
      const allyNames = larpers
        .filter(id => id !== myId)
        .map(id => (roomData.players[id] ? roomData.players[id].name : "Игрок"));
      alliesBox.textContent = "🤝 Напарник(и)-Ларперы: " + allyNames.join(", ");
      alliesBox.classList.remove("hidden");
      roleMemo.textContent = "Вас несколько Ларперов! Поддерживайте друг друга на голосовании и сливайте мирных.";
    }
  } else if (myRole === "leader") {
    roleCard.classList.add("role-leader");
    roleBadge.classList.add("badge-leader");
    roleBadge.textContent = ROLE_LABELS.leader;
    secretWord.textContent = "🔑 " + displayWord;
    roleMemo.textContent = "Ты Ведущий из команды Мирных! Назови яркую ассоциацию и помоги вычислить Ларперов.";
  } else if (myRole === "joker") {
    roleCard.classList.add("role-joker");
    roleBadge.classList.add("badge-joker");
    roleBadge.textContent = ROLE_LABELS.joker;
    secretWord.textContent = "🎭 " + (roomData.jokerWord || "Космос");
    roleMemo.textContent = "Ты Джокер (3-я сторона)! Твоя цель — чтобы тебя выгнали на голосовании. Веди себя подозрительно!";
  } else if (myRole === "analyst") {
    roleCard.classList.add("role-analyst");
    roleBadge.classList.add("badge-analyst");
    roleBadge.textContent = ROLE_LABELS.analyst;
    secretWord.textContent = "🔑 " + displayWord;
    roleMemo.textContent = "Ты Аналитик из команды Мирных! 1 раз за матч во время голосования можешь проверить сторону игрока.";
    if (roomData.analystResult) {
      dossierBox.textContent = "🕵️ " + roomData.analystResult;
      dossierBox.classList.remove("hidden");
    }
  } else {
    roleCard.classList.add("role-civil");
    roleBadge.classList.add("badge-civil");
    roleBadge.textContent = ROLE_LABELS.civil;
    secretWord.textContent = "🔑 " + displayWord;
    roleMemo.textContent = "Ты в команде Мирных! Напиши ассоциацию так, чтобы свои поняли, а Ларперы не догадались.";
  }

  const areaWordChoice = document.getElementById("area-word-choice");
  const areaTurns = document.getElementById("area-turns");
  const areaVote = document.getElementById("area-vote");
  const areaTally = document.getElementById("area-tally");
  const areaEnd = document.getElementById("area-end");
  const feedCard = document.getElementById("feed-card");

  areaWordChoice.classList.add("hidden");
  areaTurns.classList.add("hidden");
  areaVote.classList.add("hidden");
  areaTally.classList.add("hidden");
  areaEnd.classList.add("hidden");
  feedCard.classList.remove("hidden");

  if (roomData.phase === "word_choice") {
    document.getElementById("phase-title").textContent = "Выбор слова";
    areaWordChoice.classList.remove("hidden");
    feedCard.classList.add("hidden");

    const grid = document.getElementById("word-choice-grid");
    grid.innerHTML = "";
    const leaderName = (roomData.players[roomData.leaderId] && roomData.players[roomData.leaderId].name) || "Ведущий";

    if (roomData.leaderId === myId) {
      document.getElementById("word-choice-title").textContent = "🎯 Твой выбор слова!";
      document.getElementById("word-choice-sub").textContent = "Нажми на одно из 4 слов — оно станет тайным словом раунда:";
      (roomData.wordCandidates || []).forEach((item, idx) => {
        const btn = document.createElement("button");
        btn.className = "choice-btn";
        btn.textContent = item.word;
        btn.onclick = () => chooseSecretWord(idx);
        grid.appendChild(btn);
      });
    } else {
      document.getElementById("word-choice-title").textContent = "⏳ Ведущий выбирает слово";
      document.getElementById("word-choice-sub").textContent = leaderName + " выбирает секретное слово из 4 вариантов...";
    }
  } else if (roomData.phase === "turns") {
    const maxRounds = (roomData.settings && roomData.settings.rounds) || 1;
    document.getElementById("phase-title").textContent = "Этап " + (roomData.stage || 1) + " • Круг " + (roomData.round || 1) + "/" + maxRounds;
    areaTurns.classList.remove("hidden");

    const order = roomData.order || [];
    const activeId = order[roomData.turnIndex || 0];
    const activePlayer = roomData.players[activeId];
    document.getElementById("turn-player-name").textContent = activePlayer ? activePlayer.name : "...";

    const myInputDiv = document.getElementById("my-turn-input");
    const waitDiv = document.getElementById("wait-turn-text");
    const turnKey = (roomData.stage || 1) + "_" + (roomData.round || 1) + "_" + (roomData.turnIndex || 0) + "_" + activeId;

    if (activeId === myId && amIAlive) {
      myInputDiv.classList.remove("hidden");
      waitDiv.classList.add("hidden");
      if (lastNotifiedTurnKey !== turnKey) {
        lastNotifiedTurnKey = turnKey;
        triggerHaptic("success");
        playSfx("turn");
      }
    } else {
      myInputDiv.classList.add("hidden");
      waitDiv.classList.remove("hidden");
      waitDiv.textContent = amIAlive
        ? "Ждём ассоциацию от " + (activePlayer ? activePlayer.name : "игрока") + "..."
        : "Ты выбыл. Ждём ассоциации живых игроков...";
    }
  } else if (roomData.phase === "vote") {
    document.getElementById("phase-title").textContent = "Обсуждение и суд";
    areaVote.classList.remove("hidden");

    const chatBox = document.getElementById("chat-box");
    chatBox.innerHTML = "";
    const msgs = roomData.chat ? Object.values(roomData.chat) : [];
    msgs.forEach(m => {
      const line = document.createElement("div");
      line.className = "chat-line";
      const b = document.createElement("b");
      b.textContent = m.name + ": ";
      line.appendChild(b);
      line.appendChild(document.createTextNode(m.text));
      chatBox.appendChild(line);
    });
    chatBox.scrollTop = chatBox.scrollHeight;

    document.getElementById("alive-chat-input-row").classList.toggle("hidden", !amIAlive);
    document.getElementById("quick-chat-row").classList.toggle("hidden", !amIAlive);
    document.getElementById("vote-section").classList.toggle("hidden", !amIAlive);

    if (amIAlive) {
      const voteList = document.getElementById("vote-list");
      voteList.innerHTML = "";
      const votes = roomData.votes || {};
      const myVote = votes[myId];
      const canUseDossier = (myRole === "analyst" && !roomData.analystUsed);

      alivePlayers.forEach(p => {
        if (p.id === myId) return;
        const count = Object.values(votes).filter(v => v === p.id).length;

        const rowWrap = document.createElement("div");
        rowWrap.style.marginBottom = "6px";

        const btn = document.createElement("button");
        btn.className = "vote-btn " + (myVote === p.id ? "btn-danger" : "btn-sec");
        const leftSpan = document.createElement("span");
        leftSpan.textContent = (myVote === p.id ? "🎯 " : "") + p.name;
        const rightSpan = document.createElement("span");
        rightSpan.className = "badge";
        rightSpan.textContent = "Голосов: " + count;
        btn.appendChild(leftSpan);
        btn.appendChild(rightSpan);
        btn.onclick = () => castVote(p.id);
        rowWrap.appendChild(btn);

        if (canUseDossier) {
          const dosBtn = document.createElement("button");
          dosBtn.className = "btn-dossier";
          dosBtn.textContent = "🕵️ Проверить сторону (" + p.name + ")";
          dosBtn.onclick = () => useAnalystDossier(p.id);
          rowWrap.appendChild(dosBtn);
        }

        voteList.appendChild(rowWrap);
      });

      const skipCount = Object.values(votes).filter(v => v === "skip").length;
      const skipBtn = document.createElement("button");
      skipBtn.className = "vote-btn " + (myVote === "skip" ? "" : "btn-sec");
      skipBtn.style.marginTop = "6px";
      const sLeft = document.createElement("span");
      sLeft.textContent = (myVote === "skip" ? "✅ " : "") + "⏭️ Пропустить голосование";
      const sRight = document.createElement("span");
      sRight.className = "badge";
      sRight.textContent = "Голосов: " + skipCount;
      skipBtn.appendChild(sLeft);
      skipBtn.appendChild(sRight);
      skipBtn.onclick = () => castVote("skip");
      voteList.appendChild(skipBtn);
    }
  } else if (roomData.phase === "tally") {
    document.getElementById("phase-title").textContent = "Подсчёт голосов";
    areaTally.classList.remove("hidden");

    const tallyList = document.getElementById("tally-list");
    tallyList.innerHTML = "";
    const votes = roomData.votes || {};

    alivePlayers.forEach(p => {
      const cnt = Object.values(votes).filter(v => v === p.id).length;
      if (cnt > 0) {
        const row = document.createElement("div");
        row.className = "player-item";
        const nm = document.createElement("span");
        nm.textContent = p.name;
        const bg = document.createElement("span");
        bg.className = "badge";
        bg.textContent = cnt + " гол.";
        row.appendChild(nm);
        row.appendChild(bg);
        tallyList.appendChild(row);
      }
    });

    const skipCnt = Object.values(votes).filter(v => v === "skip").length;
    if (skipCnt > 0) {
      const row = document.createElement("div");
      row.className = "player-item";
      row.innerHTML = "<span>⏭️ Пропуск голосования</span><span class='badge'>" + skipCnt + " гол.</span>";
      tallyList.appendChild(row);
    }

    const verdictBox = document.getElementById("tally-verdict");
    verdictBox.textContent = roomData.lastTallyResult || "Подводим итог...";
    const timeLeft = Math.max(0, (roomData.phaseEnd || 0) - Date.now());
    if (timeLeft <= 2800) {
      verdictBox.classList.remove("tally-step-hidden");
      verdictBox.classList.add("tally-step-visible");
    } else {
      verdictBox.classList.add("tally-step-hidden");
      verdictBox.classList.remove("tally-step-visible");
    }
  } else if (roomData.phase === "end") {
    document.getElementById("phase-title").textContent = "Финал матча";
    areaEnd.classList.remove("hidden");

    const endTitle = document.getElementById("end-title");
    if (roomData.winner === "joker") {
      endTitle.textContent = "🃏 Соло-победа Джокера!";
    } else if (roomData.winner === "civil") {
      endTitle.textContent = "🎉 Победа Мирных!";
    } else {
      endTitle.textContent = "🎭 Победа Ларперов!";
    }

    const larperNames = larpers
      .map(id => (roomData.players[id] ? roomData.players[id].name : "Игрок"))
      .join(", ");
    const reason = roomData.winReason ? (roomData.winReason + "\n") : "";
    const jokerInfo = roomData.jokerId && roomData.players[roomData.jokerId]
      ? (" • Джокер: " + roomData.players[roomData.jokerId].name + " («" + (roomData.jokerWord || "") + "»)")
      : "";
    document.getElementById("end-desc").textContent =
      reason + "Ларперы: " + (larperNames || "—") + jokerInfo + " • Слово: «" + (roomData.word || "—") + "»";

    const titlesByPlayer = computeMatchTitles(roomData);
    awardMatchXpOnce(roomData, titlesByPlayer);

    const sbList = document.getElementById("scoreboard-list");
    sbList.innerHTML = "";
    const scores = roomData.scores || {};
    const sortedPlayers = Object.values(roomData.players || {}).sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));

    sortedPlayers.forEach((p, idx) => {
      const pRole = getPlayerRole(roomData, p.id);
      const row = document.createElement("div");
      row.className = "player-item " + (p.nickFrame || "");
      row.style.cssText = "flex-direction:column; align-items:stretch; gap:4px;";

      const topRow = document.createElement("div");
      topRow.className = "flex-between";

      const left = document.createElement("span");
      left.className = p.nickColor || "";
      const medal = idx === 0 ? "🥇 " : (idx === 1 ? "🥈 " : (idx === 2 ? "🥉 " : ""));
      left.textContent = medal + p.name + (p.id === myId ? " (Ты)" : "");

      const rightWrap = document.createElement("div");
      rightWrap.style.cssText = "display:flex; gap:5px; align-items:center;";

      const rTag = document.createElement("span");
      rTag.className = "badge badge-" + pRole;
      rTag.textContent = ROLE_LABELS[pRole] || "Игрок";

      const pts = scores[p.id] || 0;
      const ptsBadge = document.createElement("span");
      ptsBadge.className = "badge badge-score";
      ptsBadge.textContent = pts + " очк.";

      rightWrap.appendChild(rTag);
      rightWrap.appendChild(ptsBadge);
      topRow.appendChild(left);
      topRow.appendChild(rightWrap);
      row.appendChild(topRow);

      const pTitles = titlesByPlayer[p.id] || [];
      if (pTitles.length > 0) {
        const titlesRow = document.createElement("div");
        pTitles.forEach(t => {
          const pill = document.createElement("span");
          pill.className = "title-pill";
          pill.textContent = t;
          titlesRow.appendChild(pill);
        });
        row.appendChild(titlesRow);
      }

      sbList.appendChild(row);
    });

    const isHost = (roomData.host === myId);
    document.getElementById("btn-restart").classList.toggle("hidden", !isHost);
    document.getElementById("wait-host-restart").classList.toggle("hidden", isHost);
  }

  // ЛЕНТА АССОЦИАЦИЙ (НОВЫЕ СВЕРХУ ВНИЗ, ТОЛЬКО 2 ПОСЛЕДНИХ КРУГА)
  const feed = document.getElementById("assoc-feed");
  feed.innerHTML = "";
  const allAssocs = roomData.associations ? Object.values(roomData.associations) : [];
  const groupsOrder = [];
  allAssocs.forEach(a => {
    const gk = (a.stage || 1) + "_" + (a.round || 1);
    if (!groupsOrder.includes(gk)) groupsOrder.push(gk);
  });
  const allowedGroups = new Set(groupsOrder.slice(-2));
  const visibleAssocs = allAssocs.filter(a => allowedGroups.has((a.stage || 1) + "_" + (a.round || 1))).reverse();

  if (visibleAssocs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Пока пусто";
    feed.appendChild(empty);
  } else {
    const reactionList = [...BASE_REACTIONS];
    if (isUserVip()) {
      const customVipEmoji = userProfile.vipEmoji || "🔥";
      if (!reactionList.includes(customVipEmoji)) reactionList.push(customVipEmoji);
    }

    visibleAssocs.forEach(item => {
      const box = document.createElement("div");
      box.className = "feed-msg";

      const head = document.createElement("div");
      head.className = "feed-head";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = item.name;
      const roundSpan = document.createElement("span");
      roundSpan.textContent = "Этап " + (item.stage || 1) + " • Круг " + (item.round || 1);
      head.appendChild(nameSpan);
      head.appendChild(roundSpan);

      const body = document.createElement("div");
      body.className = "feed-text" + (item.skipped ? " feed-skipped" : "");
      body.textContent = item.text;

      box.appendChild(head);
      box.appendChild(body);

      if (!item.skipped) {
        const reactsDiv = document.createElement("div");
        reactsDiv.className = "reactions";
        const rMap = item.reactions || {};

        reactionList.forEach(emoji => {
          const usersObj = rMap[emoji] || {};
          const count = Object.keys(usersObj).length;
          const active = Boolean(usersObj[myId]);
          const isVipEmoji = !BASE_REACTIONS.includes(emoji);

          const rBtn = document.createElement("button");
          rBtn.className = "react-btn" + (active ? " active" : "") + (isVipEmoji ? " vip-react" : "");
          rBtn.textContent = emoji + (count > 0 ? " " + count : "");
          rBtn.onclick = () => toggleReaction(item.id, emoji, active);
          reactsDiv.appendChild(rBtn);
        });
        box.appendChild(reactsDiv);
      }

      feed.appendChild(box);
    });
  }

  startTimerLoop();
}

function awardMatchXpOnce(data, titlesByPlayer) {
  const rNum = data.roundNumber || 1;
  const storageKey = "larper_xp_done_" + currentRoom + "_" + rNum;
  if (localStorage.getItem(storageKey) === "1") return;
  localStorage.setItem(storageKey, "1");

  const myRole = getPlayerRole(data, myId);
  let earned = 5;
  if (data.winner === "joker" && myRole === "joker") earned += 20;
  else if (data.winner === "civil" && isPlayerCivilTeam(data, myId)) earned += 10;
  else if (data.winner === "larper" && myRole === "larper") earned += 10;

  const myTitles = titlesByPlayer[myId] || [];
  earned += myTitles.length * 5;

  const newXp = (Number(userProfile.xp) || 0) + earned;
  db.ref("users/" + myId + "/xp").set(newXp);
  playSfx("win");
}

function computeMatchTitles(data) {
  const titles = {};
  const players = Object.values(data.players || {});
  players.forEach(p => { titles[p.id] = []; });

  const assocs = data.associations ? Object.values(data.associations) : [];
  let maxReacts = 0;
  let starPlayerId = "";
  let fastestMs = Infinity;
  let sniperId = "";

  assocs.forEach(a => {
    if (a.skipped) return;
    let totalR = 0;
    if (a.reactions) {
      Object.values(a.reactions).forEach(uMap => {
        totalR += Object.keys(uMap || {}).length;
      });
    }
    if (totalR > maxReacts) {
      maxReacts = totalR;
      starPlayerId = a.playerId;
    }
    if (typeof a.durationMs === "number" && a.durationMs > 0 && a.durationMs < fastestMs) {
      fastestMs = a.durationMs;
      sniperId = a.playerId;
    }
  });

  if (starPlayerId && maxReacts > 0 && titles[starPlayerId]) {
    titles[starPlayerId].push("🔥 Звезда эфира");
  }
  if (sniperId && fastestMs < 15000 && titles[sniperId]) {
    titles[sniperId].push("⚡ Снайпер мысли");
  }

  const votes = data.votes || {};
  const larpers = getLarpersList(data);
  if (data.winner === "civil") {
    Object.entries(votes).forEach(([voterId, targetId]) => {
      if (larpers.includes(targetId) && isPlayerCivilTeam(data, voterId) && titles[voterId]) {
        titles[voterId].push("🕵️ Детектив");
      }
    });
  }

  if (data.winner === "larper") {
    larpers.forEach(lid => {
      const votesAgainst = Object.values(votes).filter(v => v === lid).length;
      if (votesAgainst === 0 && titles[lid]) {
        titles[lid].push("👻 Призрак");
      }
    });
  }

  return titles;
}

function startTimerLoop() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!roomData || !roomData.phaseEnd) return;
    const left = Math.max(0, Math.ceil((roomData.phaseEnd - Date.now()) / 1000));
    const min = String(Math.floor(left / 60)).padStart(2, "0");
    const sec = String(left % 60).padStart(2, "0");
    document.getElementById("timer-display").textContent = min + ":" + sec;

    if (left > 0 && left <= 5 && (roomData.phase === "turns" || roomData.phase === "vote")) {
      playSfx("tick");
    }

    if (roomData.phase === "tally") {
      const verdictBox = document.getElementById("tally-verdict");
      if (verdictBox && left <= 3) {
        verdictBox.classList.remove("tally-step-hidden");
        verdictBox.classList.add("tally-step-visible");
      }
    }

    if (left === 0 && roomData.host === myId) {
      handleTimeout();
    }
  }, 500);
}

function handleTimeout() {
  if (!roomData) return;
  const phaseKey = roomData.phase + "_" + (roomData.stage || 1) + "_" + (roomData.round || 1) + "_" + (roomData.turnIndex || 0) + "_" + (roomData.phaseEnd || 0);
  if (turnHandledKey === phaseKey) return;
  turnHandledKey = phaseKey;

  if (roomData.phase === "word_choice") {
    const cands = roomData.wordCandidates || [];
    const chosen = cands[0] || { word: "Космос", hints: ["Вселенная", "Звёзды", "Орбита"] };
    const hint = (chosen.hints && chosen.hints.length)
      ? chosen.hints[Math.floor(Math.random() * chosen.hints.length)]
      : "Общая тема";
    db.ref("rooms/" + currentRoom).update({
      word: chosen.word,
      larperHint: hint,
      phase: "turns",
      phaseEnd: Date.now() + getTurnDurationMs(),
      turnStartedAt: Date.now(),
      lastActivity: Date.now()
    });
  } else if (roomData.phase === "turns") {
    const order = roomData.order || [];
    const activeId = order[roomData.turnIndex || 0];
    if (!activeId) return;
    advanceTurn(activeId, "⏳ Не успел ответить", true);
  } else if (roomData.phase === "vote") {
    startTallyPhase();
  } else if (roomData.phase === "tally") {
    applyTallyDecision();
  }
}

function submitAssoc() {
  const inp = document.getElementById("input-assoc");
  const text = inp.value.trim();
  if (!text) return;

  const order = roomData.order || [];
  const activeId = order[roomData.turnIndex || 0];
  if (activeId !== myId) return;

  const secret = normalizeWord(roomData.word);
  const entered = normalizeWord(text);
  if (isPlayerCivilTeam(roomData, myId) && secret && (entered === secret || (secret.length >= 4 && entered.includes(secret)))) {
    triggerHaptic("error");
    playSfx("err");
    alert("Нельзя писать само загаданное слово! Назови ассоциацию.");
    return;
  }

  const assocValues = roomData.associations ? Object.values(roomData.associations) : [];
  const isDuplicate = assocValues.some(a => !a.skipped && normalizeWord(a.text) === entered);
  if (isDuplicate) {
    triggerHaptic("error");
    playSfx("err");
    alert("Такая ассоциация уже была! Придумай другую.");
    return;
  }

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  advanceTurn(myId, text, false);
}

function advanceTurn(playerId, text, isSkipped) {
  const player = roomData.players[playerId];
  const assocId = "a_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4);
  const currentStage = roomData.stage || 1;
  const currentRound = roomData.round || 1;
  const maxRounds = (roomData.settings && roomData.settings.rounds) || 1;
  const durationMs = roomData.turnStartedAt ? Math.max(500, Date.now() - roomData.turnStartedAt) : 25000;

  const updates = {};
  updates["associations/" + assocId] = {
    id: assocId,
    playerId: playerId,
    name: player ? player.name : "Игрок",
    text: text,
    skipped: isSkipped,
    stage: currentStage,
    round: currentRound,
    durationMs: durationMs
  };
  updates["lastActivity"] = Date.now();

  let newAfk = player ? (player.afkCount || 0) : 0;
  let becameDead = false;
  if (isSkipped) {
    newAfk += 1;
    updates["players/" + playerId + "/afkCount"] = newAfk;
    if (newAfk >= 2) {
      updates["players/" + playerId + "/alive"] = false;
      becameDead = true;
    }
  } else {
    updates["players/" + playerId + "/afkCount"] = 0;
  }

  const aliveAfter = Object.values(roomData.players || {}).filter(p => {
    if (p.id === playerId) return !becameDead && p.alive;
    return p.alive;
  });

  const aliveLarpers = aliveAfter.filter(p => getPlayerRole(roomData, p.id) === "larper");
  const aliveCivils = aliveAfter.filter(p => isPlayerCivilTeam(roomData, p.id));

  if (aliveLarpers.length === 0) {
    finishGame(updates, "civil", "Все Ларперы выбыли из игры!");
    db.ref("rooms/" + currentRoom).update(updates);
    return;
  }
  if (aliveCivils.length <= aliveLarpers.length) {
    finishGame(updates, "larper", "Ларперов стало не меньше, чем мирных!");
    db.ref("rooms/" + currentRoom).update(updates);
    return;
  }

  const order = roomData.order || [];
  let nextIdx = (roomData.turnIndex || 0) + 1;
  let nextRound = currentRound;

  while (nextIdx < order.length) {
    const candId = order[nextIdx];
    const candAlive = (candId === playerId) ? !becameDead : Boolean(roomData.players[candId] && roomData.players[candId].alive);
    if (candAlive) break;
    nextIdx++;
  }

  if (nextIdx >= order.length) {
    if (currentRound < maxRounds) {
      nextRound = currentRound + 1;
      nextIdx = 0;
      while (nextIdx < order.length) {
        const candId = order[nextIdx];
        const candAlive = (candId === playerId) ? !becameDead : Boolean(roomData.players[candId] && roomData.players[candId].alive);
        if (candAlive) break;
        nextIdx++;
      }
      updates["round"] = nextRound;
      updates["turnIndex"] = nextIdx;
      updates["phaseEnd"] = Date.now() + getTurnDurationMs();
      updates["turnStartedAt"] = Date.now();
    } else {
      updates["phase"] = "vote";
      updates["votes"] = null;
      updates["phaseEnd"] = Date.now() + 50000;
    }
  } else {
    updates["turnIndex"] = nextIdx;
    updates["phaseEnd"] = Date.now() + getTurnDurationMs();
    updates["turnStartedAt"] = Date.now();
  }

  db.ref("rooms/" + currentRoom).update(updates).then(() => {
    pruneOldAssociations();
  });
}

function toggleReaction(assocId, emoji, isActive) {
  triggerHaptic("light");
  playSfx("click");
  const path = "rooms/" + currentRoom + "/associations/" + assocId + "/reactions/" + emoji + "/" + myId;
  if (isActive) db.ref(path).remove();
  else db.ref(path).set(true);
}

function sendChat() {
  const me = roomData && roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;
  const inp = document.getElementById("input-chat");
  const text = inp.value.trim();
  if (!text) return;

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: getNick(),
    text: text
  });
}

function sendQuickChat(phrase) {
  const me = roomData && roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: getNick(),
    text: phrase
  });
}

function sendGhostChat() {
  const me = roomData && roomData.players && roomData.players[myId];
  if (!me || me.alive) return;
  const inp = document.getElementById("input-ghost-chat");
  const text = inp.value.trim();
  if (!text) return;

  triggerHaptic("light");
  inp.value = "";
  db.ref("rooms/" + currentRoom + "/ghostChat").push({
    name: getNick(),
    text: text
  });
}

function castVote(targetId) {
  const me = roomData && roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;
  triggerHaptic("medium");
  playSfx("click");

  db.ref("rooms/" + currentRoom + "/votes/" + myId).set(targetId).then(() => {
    db.ref("rooms/" + currentRoom).once("value").then(snap => {
      const d = snap.val();
      if (!d || d.phase !== "vote") return;
      const aliveCount = Object.values(d.players || {}).filter(p => p.alive).length;
      const voteCount = d.votes ? Object.keys(d.votes).length : 0;
      if (voteCount >= aliveCount) {
        startTallyPhase();
      }
    });
  });
}

function startTallyPhase() {
  db.ref("rooms/" + currentRoom).once("value").then(snap => {
    const d = snap.val();
    if (!d || d.phase !== "vote") return;

    const votes = d.votes || {};
    const tally = {};
    Object.values(votes).forEach(target => {
      tally[target] = (tally[target] || 0) + 1;
    });

    let maxVotes = 0;
    let topTargets = [];
    Object.entries(tally).forEach(([target, count]) => {
      if (count > maxVotes) {
        maxVotes = count;
        topTargets = [target];
      } else if (count === maxVotes) {
        topTargets.push(target);
      }
    });

    let pendingEliminated = "";
    let verdictText = "";

    if (topTargets.length !== 1 || topTargets[0] === "skip") {
      verdictText = "🤝 Голоса разделились или выбран пропуск — никто не выбыл!";
    } else {
      pendingEliminated = topTargets[0];
      const victim = d.players[pendingEliminated];
      const victimName = victim ? victim.name : "Игрок";
      const victimRole = getPlayerRole(d, pendingEliminated);
      const roleShort = ROLE_LABELS[victimRole] || "Мирный";
      verdictText = "⚖️ По итогам суда выбывает " + victimName + " — " + roleShort + "!";
    }

    db.ref("rooms/" + currentRoom).update({
      phase: "tally",
      pendingEliminated: pendingEliminated,
      lastTallyResult: verdictText,
      phaseEnd: Date.now() + 5500,
      lastActivity: Date.now()
    });
  });
}

function applyTallyDecision() {
  db.ref("rooms/" + currentRoom).once("value").then(snap => {
    const d = snap.val();
    if (!d || d.phase !== "tally") return;

    const updates = {};
    const eliminatedId = d.pendingEliminated || "";
    const aliveBefore = Object.values(d.players || {}).filter(p => p.alive);

    if (!eliminatedId) {
      startNextStage(d, updates, aliveBefore.map(p => p.id));
      db.ref("rooms/" + currentRoom).update(updates);
      return;
    }

    const victimRole = getPlayerRole(d, eliminatedId);
    updates["players/" + eliminatedId + "/alive"] = false;
    updates["eliminatedId"] = eliminatedId;

    if (victimRole === "joker") {
      const vName = (d.players[eliminatedId] && d.players[eliminatedId].name) || "Джокер";
      finishGame(updates, "joker", "Вы выгнали Джокера (" + vName + ") — он забирает соло-победу!", eliminatedId);
      db.ref("rooms/" + currentRoom).update(updates);
      return;
    }

    const remainingAlive = aliveBefore.filter(p => p.id !== eliminatedId);
    const remainingLarpers = remainingAlive.filter(p => getPlayerRole(d, p.id) === "larper");
    const remainingCivils = remainingAlive.filter(p => isPlayerCivilTeam(d, p.id));

    if (remainingLarpers.length === 0) {
      finishGame(updates, "civil", "Все Ларперы разоблачены!");
      db.ref("rooms/" + currentRoom).update(updates);
      return;
    }

    if (remainingCivils.length <= remainingLarpers.length) {
      finishGame(updates, "larper", "Ларперы перехитрили мирных и сравнялись по числу!");
      db.ref("rooms/" + currentRoom).update(updates);
      return;
    }

    startNextStage(d, updates, remainingAlive.map(p => p.id));
    db.ref("rooms/" + currentRoom).update(updates);
  });
}

function startNextStage(d, updates, aliveIds) {
  const newOrder = (d.order || []).filter(id => aliveIds.includes(id));
  updates["stage"] = (d.stage || 1) + 1;
  updates["round"] = 1;
  updates["order"] = newOrder;
  updates["turnIndex"] = 0;
  updates["votes"] = null;
  updates["chat"] = null;
  updates["phase"] = "turns";
  updates["phaseEnd"] = Date.now() + getTurnDurationMs();
  updates["turnStartedAt"] = Date.now();
  updates["lastActivity"] = Date.now();
}

function finishGame(updates, winnerTeam, reasonText, jokerWinnerId = "") {
  updates["phase"] = "end";
  updates["winner"] = winnerTeam;
  updates["winReason"] = reasonText;
  updates["lastActivity"] = Date.now();

  const currentScores = (roomData && roomData.scores) ? { ...roomData.scores } : {};
  const players = Object.values((roomData && roomData.players) || {});

  players.forEach(p => {
    const pRole = getPlayerRole(roomData, p.id);
    let add = 0;
    if (winnerTeam === "joker" && p.id === jokerWinnerId) {
      add = 3;
    } else if (winnerTeam === "civil" && isPlayerCivilTeam(roomData, p.id)) {
      add = 1;
    } else if (winnerTeam === "larper" && pRole === "larper") {
      add = 2;
    }
    currentScores[p.id] = (currentScores[p.id] || 0) + add;
  });

  updates["scores"] = currentScores;
}

function backToLobby() {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  playSfx("click");
  const updatedPlayers = {};
  Object.values(roomData.players || {}).forEach(p => {
    updatedPlayers[p.id] = { ...p, alive: true, afkCount: 0 };
  });

  db.ref("rooms/" + currentRoom).update({
    status: "lobby",
    phase: null,
    round: 1,
    stage: 1,
    word: "",
    wordCandidates: null,
    larperHint: "",
    larperId: "",
    larperIds: null,
    leaderId: "",
    jokerId: "",
    jokerWord: "",
    analystId: "",
    analystUsed: false,
    analystTarget: "",
    analystResult: "",
    roles: null,
    associations: null,
    chat: null,
    ghostChat: null,
    votes: null,
    eliminatedId: null,
    pendingEliminated: null,
    lastTallyResult: null,
    winner: null,
    winReason: null,
    players: updatedPlayers,
    lastActivity: Date.now()
  });
}

