
const BOT_USERNAME = "Larper_play_bot";
const APP_VERSION = "1.0-beta";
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
const LEVEL_THRESHOLDS = [0, 100, 250, 500, 750, 1000];
const LEVEL_BADGES = ["⚡", "🦊", "💀", "🎯", "🌟"];

const LEVEL_REWARDS_META = {
  1: { name: "Ур. 1 (100 XP)", colorLabel: "Зелёный ник", colorClass: "nick-lvl-1", frameLabel: "Зелёная рамка", frameClass: "frame-lvl-1" },
  2: { name: "Ур. 2 (250 XP)", colorLabel: "Бирюзовый ник", colorClass: "nick-lvl-2", frameLabel: "Бирюзовая рамка", frameClass: "frame-lvl-2" },
  3: { name: "Ур. 3 (500 XP)", colorLabel: "Фиолетовый ник", colorClass: "nick-lvl-3", frameLabel: "Фиолетовая рамка", frameClass: "frame-lvl-3" },
  4: { name: "Ур. 4 (750 XP)", colorLabel: "Оранжевый ник", colorClass: "nick-lvl-4", frameLabel: "Оранжевая рамка", frameClass: "frame-lvl-4" },
  5: { name: "Ур. 5 (1000 XP)", colorLabel: "Золотой ник", colorClass: "nick-lvl-5", frameLabel: "Золотая рамка", frameClass: "frame-lvl-5" }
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

let vibroEnabled = localStorage.getItem("larper_vibro") === "1";
let soundEnabled = localStorage.getItem("larper_sound") === "1";
let musicEnabled = localStorage.getItem("larper_music") === "1";
let audioCtx = null;
let musicTimer = null;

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
  const bSnd = document.getElementById("btn-toggle-sound");
  const bMus = document.getElementById("btn-toggle-music");
  const bVib = document.getElementById("btn-toggle-vibro");
  if (bSnd) { bSnd.textContent = soundEnabled ? "✅ Вкл" : "❌ Выкл"; bSnd.className = soundEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
  if (bMus) { bMus.textContent = musicEnabled ? "✅ Вкл" : "❌ Выкл"; bMus.className = musicEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
  if (bVib) { bVib.textContent = vibroEnabled ? "✅ Вкл" : "❌ Выкл"; bVib.className = vibroEnabled ? "btn-sm btn-success" : "btn-sm btn-sec"; }
}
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
    if (userProfile.activeBadge === "👑") cleanUpd.activeBadge = "";
  }
  if (userProfile.tempFrameUntil && Number(userProfile.tempFrameUntil) <= Date.now()) {
    cleanUpd.tempFrameUntil = 0;
    if (!isUserVip(userProfile) && userProfile.activeFrame === "frame-vip-neon") cleanUpd.activeFrame = "";
  }
  if (Object.keys(cleanUpd).length > 0) {
    db.ref("users/" + myId).update(cleanUpd);
  }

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
          extended: Boolean(r.settings.enableJoker || r.settings.enableAnalyst)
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

function refreshPublicRooms() {
  const btn = document.getElementById("btn-refresh-rooms");
  if (btn) btn.textContent = "⏳";
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms").once("value").then(snap => {
    renderPublicRoomsSnapshot(snap);
    if (btn) btn.textContent = "🔄";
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
  alert("💎 VIP-статус (ЛАРПЕР 1.0 Beta):\n\n• Корона 👑 и градиентные ники\n• Цветные неоновые рамки профиля\n• Своя 5-я реакция (🔥, 💎 и др.) в ленте\n• VIP-комната: до 12 игроков, 30 сообщений в чате и режим «✍️ Своя игра»\n• Ежедневный бесплатный бонус +100 XP каждые 24 часа");
}

function renderProfileModal() {
  const vip = isUserVip();
  const xp = Number(userProfile.xp) || 0;
  const lvl = getLevelFromXp(xp);
  const nextXp = lvl < 5 ? LEVEL_THRESHOLDS[lvl + 1] : 1000;
  const prevXp = LEVEL_THRESHOLDS[lvl] || 0;
  const pct = lvl >= 5 ? 100 : Math.min(100, Math.max(0, Math.round(((xp - prevXp) / (nextXp - prevXp)) * 100)));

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

  document.getElementById("profile-level-label").textContent = lvl >= 5
    ? "Уровень 5 (MAX) • " + xp + " XP"
    : "Уровень " + lvl + " • " + xp + " / " + nextXp + " XP";
  document.getElementById("profile-xp-fill").style.width = pct + "%";

  const lvlList = document.getElementById("profile-levels-list");
  lvlList.innerHTML = "";
  const choices = userProfile.levelChoices || {};

  for (let i = 1; i <= 5; i++) {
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
    right.style.cssText = "display:flex; gap:5px;";

    if (!unlocked) {
      const span = document.createElement("span");
      span.style.color = "var(--hint)";
      span.textContent = "Цвет или Рамка";
      right.appendChild(span);
    } else if (!picked) {
      const btnC = document.createElement("button");
      btnC.className = "btn-sm";
      btnC.style.padding = "5px 8px";
      btnC.textContent = "🎨 Цвет";
      btnC.onclick = () => chooseLevelReward(i, "color");

      const btnF = document.createElement("button");
      btnF.className = "btn-sm btn-sec";
      btnF.style.padding = "5px 8px";
      btnF.textContent = "🖼️ Рамка";
      btnF.onclick = () => chooseLevelReward(i, "frame");

      right.appendChild(btnC);
      right.appendChild(btnF);
    } else {
      const tag = document.createElement("span");
      tag.className = "badge";
      tag.textContent = picked === "color" ? ("🎨 " + meta.colorLabel) : ("🖼️ " + meta.frameLabel);
      right.appendChild(tag);
    }

    row.appendChild(right);
    lvlList.appendChild(row);
  }

  const colorsBox = document.getElementById("profile-active-colors");
  const framesBox = document.getElementById("profile-active-frames");
  colorsBox.innerHTML = "";
  framesBox.innerHTML = "";

  const availColors = [{ label: "Стандартный", cls: "" }];
  const availFrames = [{ label: "Без рамки", cls: "" }];

  for (let i = 1; i <= 5; i++) {
    if (lvl >= i) {
      const meta = LEVEL_REWARDS_META[i];
      if (choices[i] === "color" || vip) availColors.push({ label: meta.colorLabel, cls: meta.colorClass });
      if (choices[i] === "frame" || vip) availFrames.push({ label: meta.frameLabel, cls: meta.frameClass });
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

    availFrames.push({ label: "👑 Неон-розовая", cls: "frame-vip-neon" });
    availFrames.push({ label: "👑 Изумрудная", cls: "frame-vip-emerald" });
    availFrames.push({ label: "👑 Кибер-синяя", cls: "frame-vip-cyber" });
    availFrames.push({ label: "👑 Радужная", cls: "frame-vip-rainbow" });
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

  const badgesBox = document.getElementById("profile-badges-grid");
  badgesBox.innerHTML = "";
  const canUseBadges = (lvl >= 5 || vip);
  const badgeOptions = ["Без значка", ...LEVEL_BADGES];
  if (vip) badgeOptions.push("👑");

  badgeOptions.forEach(b => {
    const val = b === "Без значка" ? "" : b;
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeBadge || "") === val ? " selected" : "");
    p.textContent = canUseBadges ? b : ("🔒 " + b);
    p.onclick = () => {
      if (!canUseBadges) return;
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
      btnVip.textContent = "🎁 VIP 30д";
      btnVip.onclick = () => {
        db.ref("users/" + fb.userId + "/vipUntil").set(Date.now() + 30 * 24 * 60 * 60 * 1000);
        alert("VIP выдан игроку " + fb.nick);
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
  if (btnJoin && !isAuto) { btnJoin.disabled = true; btnJoin.textContent = "⏳..."; }

  db.ref("rooms/" + code).once("value").then(snap => {
    if (btnJoin) { btnJoin.disabled = false; btnJoin.textContent = "Войти"; }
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
    if (btnJoin) { btnJoin.disabled = false; btnJoin.textContent = "Войти"; }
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
  const shareText = "Заходи в ЛАРПЕР 1.0 Beta! Код комнаты: " + currentRoom;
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
    enableJoker: isExtended,
    enableAnalyst: isExtended
  });
}

function toggleExtraRole(roleKey) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  const settings = roomData.settings || {};
  if (roleKey === "joker") {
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
    pClassic.classList.toggle("selected", !jokerOn && !analystOn);
    pExtended.classList.toggle("selected", jokerOn && analystOn);
  }

  const vPriv = document.getElementById("vis-private");
  const vPub = document.getElementById("vis-public");
  if (vPriv && vPub) {
    vPriv.classList.toggle("selected", !isPublic);
    vPub.classList.toggle("selected", isPublic);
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
  const pls = Object.values(roomData.players || {});
  if (pls.length < 3) return;
  triggerHaptic("heavy");
  playSfx("turn");

  const topic = (roomData.settings && roomData.settings.topic) || "games";
  const settings = roomData.settings || {};
  const jokerEnabled = Boolean(settings.enableJoker) && pls.length >= 4;
  const analystEnabled = Boolean(settings.enableAnalyst) && pls.length >= 4;

  const customRaw = (settings.customWords || "").trim();
  const customArr = customRaw ? customRaw.split(",").map(s => s.trim()).filter(Boolean) : [];
  let choices = [];

  if (settings.vipRoom && customArr.length >= 4) {
    const shuffledCustom = [...customArr].sort(() => Math.random() - 0.5).slice(0, 4);
    choices = shuffledCustom.map(w => ({ word: w, hints: ["Тема от VIP-хоста"] }));
  } else {
    const list = DICT[topic] || DICT.games;
    choices = [...list].sort(() => Math.random() - 0.5).slice(0, 4);
  }

  const order = pls.map(p => p.id).sort(() => Math.random() - 0.5);
  const larperCount = pls.length >= 9 ? 3 : (pls.length >= 6 ? 2 : 1);

  const roleDeck = [];
  for (let i = 0; i < larperCount; i++) roleDeck.push("larper");
  roleDeck.push("leader");
  if (jokerEnabled) roleDeck.push("joker");
  if (analystEnabled) roleDeck.push("analyst");
  while (roleDeck.length < pls.length) roleDeck.push("civil");

  roleDeck.sort(() => Math.random() - 0.5);

  const rolesMap = {};
  const larperIds = [];
  let leaderId = "";

  pls.forEach((p, idx) => {
    const r = roleDeck[idx];
    rolesMap[p.id] = r;
    if (r === "larper") larperIds.push(p.id);
    if (r === "leader") leaderId = p.id;
  });

  if (!leaderId) {
    leaderId = pls[0].id;
    rolesMap[leaderId] = "leader";
  }

  const jokerWord = jokerEnabled ? pickJokerWord(topic) : "";
  const resetPlayers = {};
  pls.forEach(p => {
    resetPlayers[p.id] = Object.assign({}, p, { alive: true, afkCount: 0 });
  });

  lastAnimatedRoleKey = "";
  turnHandledKey = "";

  db.ref("rooms/" + currentRoom).update({
    status: "game",
    phase: "choose",
    stage: 1,
    round: 1,
    order: order,
    roles: rolesMap,
    larperIds: larperIds,
    larperId: larperIds[0] || "",
    leaderId: leaderId,
    wordChoices: choices,
    word: "",
    hint: "",
    jokerWord: jokerWord,
    analystTarget: null,
    analystUsed: false,
    turnIndex: 0,
    turnStartedAt: 0,
    lastHandledTurnKey: "",
    players: resetPlayers,
    associations: null,
    votes: null,
    chat: null,
    ghostChat: null,
    tallyInfo: null,
    lastChanceLarperId: null,
    winnerText: null,
    winnerTeam: null,
    titles: null,
    xpAwarded: false,
    systemNotice: "🎯 Ведущий выбирает секретное слово на раунд...",
    lastActivity: Date.now(),
    phaseEnd: Date.now() + 25000
  });
}

function selectLeaderWord(idx) {
  if (!roomData || roomData.phase !== "choose" || roomData.leaderId !== myId) return;
  const choices = roomData.wordChoices || [];
  const chosen = choices[idx] || choices[0];
  if (!chosen) return;

  triggerHaptic("medium");
  playSfx("click");
  const hintsArr = Array.isArray(chosen.hints) && chosen.hints.length > 0 ? chosen.hints : [chosen.hint || "Без подсказки"];
  const pickedHint = hintsArr[Math.floor(Math.random() * hintsArr.length)];

  db.ref("rooms/" + currentRoom).update({
    word: chosen.word,
    hint: pickedHint,
    wordChoices: null,
    phase: "intro",
    systemNotice: null,
    lastActivity: Date.now(),
    phaseEnd: Date.now() + 9000
  });
}

function forceNextPhase() {
  if (!roomData || roomData.host !== myId) return;
  if (roomData.phase === "intro") {
    const dur = getTurnDurationMs();
    db.ref("rooms/" + currentRoom).update({
      phase: "turns",
      turnIndex: 0,
      turnStartedAt: Date.now(),
      lastHandledTurnKey: "",
      phaseEnd: Date.now() + dur
    });
  }
}

function submitAssociation() {
  if (!roomData || roomData.phase !== "turns") return;
  const activeId = (roomData.order || [])[roomData.turnIndex || 0];
  if (activeId !== myId) return;

  const inp = document.getElementById("input-assoc");
  const text = inp.value.trim();
  if (!text) return;

  const myRole = getPlayerRole(roomData, myId);
  const secretNorm = normalizeWord(roomData.word);
  const jokerNorm = normalizeWord(roomData.jokerWord);
  const inputNorm = normalizeWord(text);

  const isForbiddenWord = (myRole === "joker")
    ? (inputNorm === jokerNorm || inputNorm.includes(jokerNorm))
    : (inputNorm === secretNorm || inputNorm.includes(secretNorm));

  if (isForbiddenWord) {
    triggerHaptic("error");
    playSfx("err");
    document.getElementById("assoc-error").classList.remove("hidden");
    return;
  }

  triggerHaptic("light");
  playSfx("click");
  document.getElementById("assoc-error").classList.add("hidden");
  inp.value = "";

  const newKey = db.ref("rooms/" + currentRoom + "/associations").push().key;
  db.ref("rooms/" + currentRoom + "/associations/" + newKey).set({
    id: newKey,
    uid: myId,
    name: getNick(),
    vip: isUserVip(),
    isAdmin: checkIsAdmin(),
    color: userProfile.activeColor || "",
    text: text,
    skipped: false,
    stage: roomData.stage || 1,
    round: roomData.round || 1,
    timeMs: Date.now() - (roomData.turnStartedAt || Date.now()),
    reactions: {}
  }).then(() => {
    advanceTurn(false);
  });
}

function advanceTurn(isAfkSkip) {
  const order = roomData.order || [];
  let nextIdx = (roomData.turnIndex || 0) + 1;
  let nextRound = roomData.round || 1;
  const maxRounds = (roomData.settings && roomData.settings.rounds) || 1;

  while (nextIdx < order.length && !(roomData.players[order[nextIdx]] && roomData.players[order[nextIdx]].alive)) {
    nextIdx++;
  }

  if (nextIdx >= order.length) {
    if (nextRound < maxRounds) {
      nextRound++;
      nextIdx = 0;
      while (nextIdx < order.length && !(roomData.players[order[nextIdx]] && roomData.players[order[nextIdx]].alive)) {
        nextIdx++;
      }
      const dur = getTurnDurationMs();
      db.ref("rooms/" + currentRoom).update({
        round: nextRound,
        turnIndex: nextIdx,
        turnStartedAt: Date.now(),
        lastHandledTurnKey: "",
        systemNotice: isAfkSkip ? null : "🔄 Начался Круг " + nextRound + "!",
        lastActivity: Date.now(),
        phaseEnd: Date.now() + dur
      });
    } else {
      db.ref("rooms/" + currentRoom).update({
        phase: "vote",
        votes: null,
        systemNotice: "🗳 Время споров! Обсудите ассоциации и выберите Ларпера.",
        lastActivity: Date.now(),
        phaseEnd: Date.now() + 75000
      });
    }
  } else {
    const dur = getTurnDurationMs();
    db.ref("rooms/" + currentRoom).update({
      turnIndex: nextIdx,
      turnStartedAt: Date.now(),
      lastHandledTurnKey: "",
      systemNotice: isAfkSkip ? roomData.systemNotice : null,
      lastActivity: Date.now(),
      phaseEnd: Date.now() + dur
    });
  }
}

function toggleReaction(assocId, emoji) {
  if (!roomData || !roomData.associations || !roomData.associations[assocId]) return;
  triggerHaptic("light");
  playSfx("click");
  const cur = (roomData.associations[assocId].reactions && roomData.associations[assocId].reactions[emoji]) || {};
  const nextVal = cur[myId] ? null : true;
  db.ref("rooms/" + currentRoom + "/associations/" + assocId + "/reactions/" + emoji + "/" + myId).set(nextVal);
}

function sendChat() {
  if (!roomData || roomData.phase !== "vote") return;
  const me = roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;

  const inp = document.getElementById("input-chat");
  const text = inp.value.trim();
  if (!text) return;

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  pushChatMessage("chat", text);
}

function sendQuickChat(templateText) {
  if (!roomData || roomData.phase !== "vote") return;
  const me = roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;
  triggerHaptic("light");
  playSfx("click");
  pushChatMessage("chat", templateText);
}

function pushChatMessage(branch, text) {
  const existing = roomData[branch] ? Object.entries(roomData[branch]) : [];
  const updates = {};
  if (existing.length >= 25) {
    existing.slice(0, existing.length - 24).forEach(([k]) => { updates[branch + "/" + k] = null; });
  }
  const newKey = db.ref("rooms/" + currentRoom + "/" + branch).push().key;
  updates[branch + "/" + newKey] = {
    uid: myId,
    name: getNick(),
    vip: isUserVip(),
    isAdmin: checkIsAdmin(),
    color: userProfile.activeColor || "",
    text: text
  };
  db.ref("rooms/" + currentRoom).update(updates);
}

function sendGhostChat() {
  if (!roomData || roomData.status !== "game") return;
  const me = roomData.players && roomData.players[myId];
  if (!me || me.alive) return;

  const inp = document.getElementById("input-ghost-chat");
  const text = inp.value.trim();
  if (!text) return;

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  pushChatMessage("ghostChat", text);
}

function castVote(targetId) {
  if (!roomData || roomData.phase !== "vote") return;
  const me = roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;

  triggerHaptic("medium");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/votes/" + myId).set(targetId).then(() => {
    checkAllVoted();
  });
}

function useAnalystDossier(targetId) {
  if (!roomData || roomData.phase !== "vote") return;
  const me = roomData.players && roomData.players[myId];
  if (!me || !me.alive) return;
  if (getPlayerRole(roomData, myId) !== "analyst") return;
  if ((roomData.stage || 1) !== 1 || roomData.analystUsed) return;
  if (targetId === myId) return;

  triggerHaptic("heavy");
  playSfx("turn");
  db.ref("rooms/" + currentRoom).update({
    analystUsed: true,
    analystTarget: targetId,
    ["votes/" + myId]: "DOSSIER"
  }).then(() => {
    checkAllVoted();
  });
}

function checkAllVoted() {
  db.ref("rooms/" + currentRoom).once("value").then(snap => {
    const data = snap.val();
    if (!data || data.phase !== "vote") return;
    const alivePlayers = Object.values(data.players || {}).filter(p => p.alive);
    const votes = data.votes || {};
    const votedCount = alivePlayers.filter(p => Boolean(votes[p.id])).length;
    if (votedCount >= alivePlayers.length) {
      tallyVotes(data);
    }
  });
}

function tallyVotes(data) {
  if (data.phase !== "vote") return;
  const votes = data.votes || {};
  const alivePlayers = Object.values(data.players || {}).filter(p => p.alive);
  const tally = {};

  alivePlayers.forEach(p => {
    const v = votes[p.id] || "SKIP";
    if (v !== "SKIP" && v !== "DOSSIER") {
      tally[v] = (tally[v] || 0) + 1;
    }
  });

  let maxVotes = 0;
  let candidate = null;
  let isTie = false;

  Object.entries(tally).forEach(([uid, cnt]) => {
    if (cnt > maxVotes) {
      maxVotes = cnt;
      candidate = uid;
      isTie = false;
    } else if (cnt === maxVotes && cnt > 0) {
      isTie = true;
    }
  });

  const votePairs = alivePlayers.map(p => {
    const target = votes[p.id] || "SKIP";
    let targetLabel = "Пропустил ⏭️";
    if (target === "DOSSIER") targetLabel = "Тайное действие 🕵️";
    else if (target !== "SKIP" && data.players[target]) targetLabel = data.players[target].name;
    return { voterName: p.name, targetLabel: targetLabel };
  });

  let outcome = "tie";
  let verdictTitle = "⚖️ Ничья или пропуск!";
  let verdictDesc = "Никто не выбыл. Игра продолжается!";

  if (candidate && !isTie) {
    const cRole = getPlayerRole(data, candidate);
    const cName = data.players[candidate].name;

    if (cRole === "joker") {
      outcome = "joker_win";
      verdictTitle = "🃏 ВЫГНАН ДЖОКЕР — " + cName + "!";
      verdictDesc = "Джокер заставил всех поверить, что он Ларпер, и забирает мгновенную соло-победу (+2 очка, +20 XP)!";
    } else if (cRole === "larper") {
      outcome = "larper_caught";
      verdictTitle = "🎭 ПОЙМАН ЛАРПЕР — " + cName + "!";
      verdictDesc = "У самозванца остался последний шанс угадать секретное слово!";
    } else {
      outcome = "civil_out";
      verdictTitle = "🛡️ ВЫБЫЛ МИРНЫЙ — " + cName + "!";
      verdictDesc = "Роль игрока: " + ROLE_LABELS[cRole] + ". Ларпер всё ещё на свободе!";
    }
  }

  db.ref("rooms/" + currentRoom).update({
    phase: "tally",
    tallyInfo: {
      startedAt: Date.now(),
      votes: votePairs,
      outcome: outcome,
      candidateId: candidate || "",
      verdictTitle: verdictTitle,
      verdictDesc: verdictDesc
    },
    phaseEnd: Date.now() + 8000
  });
}

function finalizeTallyOutcome() {
  if (!roomData || roomData.phase !== "tally" || !roomData.tallyInfo) return;
  const info = roomData.tallyInfo;
  const candidate = info.candidateId;

  if (info.outcome === "joker_win" && candidate) {
    const newScores = Object.assign({}, roomData.scores || {});
    newScores[candidate] = (newScores[candidate] || 0) + 2;
    finishMatch(roomData, "🃏 Соло-победа Джокера (" + roomData.players[candidate].name + ")! Все поверили, что он Ларпер!", "joker", candidate, newScores);
    return;
  }

  if (info.outcome === "larper_caught" && candidate) {
    db.ref("rooms/" + currentRoom).update({
      phase: "lastchance",
      lastChanceLarperId: candidate,
      tallyInfo: null,
      systemNotice: "⚡ Пойман Ларпер: " + roomData.players[candidate].name + "! Последний шанс угадать слово.",
      phaseEnd: Date.now() + 20000
    });
    return;
  }

  if (info.outcome === "civil_out" && candidate) {
    const updatedPlayers = Object.assign({}, roomData.players);
    updatedPlayers[candidate].alive = false;
    const aliveList = Object.values(updatedPlayers).filter(p => p.alive);
    const larpersAlive = aliveList.filter(p => getPlayerRole(roomData, p.id) === "larper");
    const civilsAlive = aliveList.filter(p => isPlayerCivilTeam(roomData, p.id));

    if (larpersAlive.length >= civilsAlive.length) {
      const newScores = Object.assign({}, roomData.scores || {});
      getLarpersList(roomData).forEach(lid => { newScores[lid] = (newScores[lid] || 0) + 2; });
      finishMatch(Object.assign({}, roomData, { players: updatedPlayers }), "🎭 Ларперы сравнялись по числу с Мирными и победили (+2 очка)!", "larper", "", newScores);
      return;
    }

    startNextStage(updatedPlayers, "❌ Выбыл мирный " + roomData.players[candidate].name + " (" + ROLE_LABELS[getPlayerRole(roomData, candidate)] + ")! Этап " + ((roomData.stage || 1) + 1) + ".");
    return;
  }

  startNextStage(roomData.players, "⚖️ Ничья или пропуск! Никто не выбыл. Начинается Этап " + ((roomData.stage || 1) + 1) + ".");
}

function startNextStage(updatedPlayers, noticeText) {
  const order = roomData.order || [];
  let firstAliveIdx = 0;
  while (firstAliveIdx < order.length && !(updatedPlayers[order[firstAliveIdx]] && updatedPlayers[order[firstAliveIdx]].alive)) {
    firstAliveIdx++;
  }
  const dur = getTurnDurationMs();
  db.ref("rooms/" + currentRoom).update({
    phase: "turns",
    stage: (roomData.stage || 1) + 1,
    round: 1,
    turnIndex: firstAliveIdx,
    turnStartedAt: Date.now(),
    lastHandledTurnKey: "",
    players: updatedPlayers,
    votes: null,
    tallyInfo: null,
    systemNotice: noticeText,
    lastActivity: Date.now(),
    phaseEnd: Date.now() + dur
  });
}

function submitLastChance() {
  if (!roomData || roomData.phase !== "lastchance" || roomData.lastChanceLarperId !== myId) return;
  const guess = normalizeWord(document.getElementById("input-guess").value);
  if (!guess) return;
  const secret = normalizeWord(roomData.word);
  document.getElementById("input-guess").value = "";

  if (guess === secret) {
    const newScores = Object.assign({}, roomData.scores || {});
    getLarpersList(roomData).forEach(lid => { newScores[lid] = (newScores[lid] || 0) + 2; });
    finishMatch(roomData, "🔥 Ларпер угадал слово «" + roomData.word + "» в последний момент и вырвал победу (+2 очка)!", "larper", "", newScores);
  } else {
    handleCaughtLarperFail(roomData, "💥 Ларпер не угадал слово (назвал «" + guess + "»).");
  }
}

function handleCaughtLarperFail(data, prefixMsg) {
  const caughtId = data.lastChanceLarperId;
  const updatedPlayers = Object.assign({}, data.players);
  if (caughtId && updatedPlayers[caughtId]) {
    updatedPlayers[caughtId].alive = false;
  }

  const remainingLarpers = getLarpersList(data).filter(lid => updatedPlayers[lid] && updatedPlayers[lid].alive);
  if (remainingLarpers.length === 0) {
    const newScores = Object.assign({}, data.scores || {});
    Object.values(updatedPlayers).forEach(p => {
      if (isPlayerCivilTeam(data, p.id)) newScores[p.id] = (newScores[p.id] || 0) + 1;
    });
    finishMatch(Object.assign({}, data, { players: updatedPlayers }), prefixMsg + " Все Ларперы пойманы — победа Мирных (+1 очко)!", "civil", "", newScores);
  } else {
    const order = data.order || [];
    let firstAliveIdx = 0;
    while (firstAliveIdx < order.length && !(updatedPlayers[order[firstAliveIdx]] && updatedPlayers[order[firstAliveIdx]].alive)) {
      firstAliveIdx++;
    }
    const dur = getTurnDurationMs();
    db.ref("rooms/" + currentRoom).update({
      phase: "turns",
      stage: (data.stage || 1) + 1,
      round: 1,
      turnIndex: firstAliveIdx,
      turnStartedAt: Date.now(),
      lastHandledTurnKey: "",
      players: updatedPlayers,
      votes: null,
      lastChanceLarperId: null,
      systemNotice: prefixMsg + " Но в игре остался ещё один Ларпер!",
      lastActivity: Date.now(),
      phaseEnd: Date.now() + dur
    });
  }
}

function computeMatchTitles(data) {
  const pls = Object.values(data.players || {});
  const assocs = data.associations ? Object.values(data.associations) : [];
  const titles = {};
  pls.forEach(p => { titles[p.id] = []; });

  let fastest = null;
  assocs.forEach(a => {
    if (!a.skipped && typeof a.timeMs === "number" && a.timeMs > 200) {
      if (!fastest || a.timeMs < fastest.timeMs) fastest = a;
    }
  });
  if (fastest && titles[fastest.uid]) {
    titles[fastest.uid].push("⚡ Молния (" + Math.max(1, Math.round(fastest.timeMs / 1000)) + "с)");
  }

  let topReact = null;
  let maxReacts = 0;
  assocs.forEach(a => {
    if (a.reactions) {
      let sum = 0;
      Object.values(a.reactions).forEach(usersMap => { sum += Object.keys(usersMap || {}).length; });
      if (sum > maxReacts) {
        maxReacts = sum;
        topReact = a;
      }
    }
  });
  if (topReact && maxReacts > 0 && titles[topReact.uid]) {
    titles[topReact.uid].push("🔥 Душа компании");
  }

  let shortest = null;
  assocs.forEach(a => {
    if (!a.skipped && a.text) {
      if (!shortest || a.text.length < shortest.text.length) shortest = a;
    }
  });
  if (shortest && titles[shortest.uid]) {
    titles[shortest.uid].push("🎯 Мастер намёков");
  }

  getLarpersList(data).forEach(lid => {
    if (data.players[lid] && data.players[lid].alive && titles[lid]) {
      titles[lid].push("👻 Неуловимый");
    }
  });

  if (data.analystTarget && data.players) {
    const analystObj = pls.find(p => getPlayerRole(data, p.id) === "analyst");
    if (analystObj && titles[analystObj.id]) {
      titles[analystObj.id].push("🕵️ Детектив");
    }
  }

  return titles;
}

function finishMatch(data, msg, winTeam, soloWinnerId, newScores) {
  const titles = computeMatchTitles(data);
  db.ref("rooms/" + currentRoom).update({
    phase: "end",
    winnerText: msg,
    winnerTeam: winTeam,
    soloWinnerId: soloWinnerId || "",
    scores: newScores,
    titles: titles,
    tallyInfo: null,
    systemNotice: null,
    lastActivity: Date.now()
  });
}

function grantMatchXpIfNeeded(data) {
  if (!data || data.phase !== "end" || !data.players || !data.players[myId]) return;
  const awardKey = "larper_xp_" + currentRoom + "_" + (data.word || "");
  if (localStorage.getItem(awardKey) === "1") return;
  localStorage.setItem(awardKey, "1");

  let earned = 5;
  const myRole = getPlayerRole(data, myId);
  const winTeam = data.winnerTeam || "";

  if (winTeam === "joker" && data.soloWinnerId === myId) earned += 20;
  else if (winTeam === "larper" && myRole === "larper") earned += 10;
  else if (winTeam === "civil" && isPlayerCivilTeam(data, myId)) earned += 10;

  const myTitles = (data.titles && data.titles[myId]) || [];
  earned += myTitles.length * 5;

  db.ref("users/" + myId + "/xp").transaction(cur => (Number(cur) || 0) + earned);
}

function backToLobby() {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom).update({
    status: "lobby",
    phase: null,
    word: null,
    hint: null,
    jokerWord: null,
    analystTarget: null,
    analystUsed: false,
    wordChoices: null,
    roles: null,
    larperId: null,
    larperIds: null,
    leaderId: null,
    associations: null,
    votes: null,
    chat: null,
    ghostChat: null,
    tallyInfo: null,
    titles: null,
    winnerText: null,
    winnerTeam: null,
    systemNotice: null,
    lastActivity: Date.now()
  });
}

function renderState() {
  if (!roomData) return;
  const isHost = (roomData.host === myId);
  const pls = Object.values(roomData.players || {});
  const scores = roomData.scores || {};
  const settings = roomData.settings || {};

  if (roomData.status === "lobby") {
    if (timerInterval) clearInterval(timerInterval);
    showScreen("screen-lobby");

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
    const capBadge = document.getElementById("lobby-capacity-badge");
    if (capBadge) capBadge.textContent = pls.length + " / " + maxP;
    const pMaxEl = document.getElementById("players-max");
    if (pMaxEl) pMaxEl.textContent = maxP;

    const chatBadge = document.getElementById("lobby-chat-limit-badge");
    if (chatBadge) chatBadge.textContent = isVipRoom ? "👑 VIP • до 30 сообщ." : "до 15 сообщ.";

    document.getElementById("lobby-code").textContent = roomData.code;
    document.getElementById("players-count").textContent = pls.length;

    const listEl = document.getElementById("lobby-players");
    listEl.innerHTML = "";
    pls.forEach(p => {
      const item = document.createElement("div");
      item.className = "player-item " + (p.nickFrame || "");

      const left = document.createElement("div");
      left.style.cssText = "display:flex; align-items:center; gap:6px; flex-wrap:wrap;";
      const nameSpan = document.createElement("span");
      nameSpan.className = p.nickColor || "";
      const bPref = p.nickBadge ? (p.nickBadge + " ") : (p.vip ? "👑 " : "");
      nameSpan.textContent = bPref + p.name + (p.id === myId ? " (Ты)" : "");
      left.appendChild(nameSpan);

      if (p.isAdmin || isIdAdmin(p.id)) {
        const devTag = document.createElement("span");
        devTag.className = "badge badge-dev";
        devTag.textContent = "🛠️ Разработчик";
        left.appendChild(devTag);
      }

      const sc = scores[p.id] || 0;
      if (sc > 0) {
        const scoreTag = document.createElement("span");
        scoreTag.className = "badge badge-score";
        scoreTag.textContent = "🏆 " + sc;
        left.appendChild(scoreTag);
      }

      const right = document.createElement("div");
      right.style.cssText = "display:flex; align-items:center; gap:5px;";

      if (p.id === roomData.host) {
        const b = document.createElement("span");
        b.className = "badge";
        b.textContent = "Хост";
        right.appendChild(b);
      } else if (isHost) {
        const crownBtn = document.createElement("button");
        crownBtn.className = "btn-crown";
        crownBtn.textContent = "👑";
        crownBtn.title = "Передать права хоста";
        crownBtn.onclick = () => transferHost(p.id);
        right.appendChild(crownBtn);

        const kickBtn = document.createElement("button");
        kickBtn.className = "btn-kick";
        kickBtn.textContent = "✕";
        kickBtn.title = "Выгнать из комнаты";
        kickBtn.onclick = () => kickFromLobby(p.id);
        right.appendChild(kickBtn);
      }

      item.appendChild(left);
      item.appendChild(right);
      listEl.appendChild(item);
    });

    const lobbyChatEl = document.getElementById("lobby-chat-feed");
    if (lobbyChatEl) {
      const lMsgs = roomData.lobbyChat ? Object.values(roomData.lobbyChat) : [];
      lobbyChatEl.innerHTML = "";
      if (!lMsgs.length) {
        lobbyChatEl.innerHTML = '<div class="sub">Напишите привет в чат лобби...</div>';
      } else {
        lMsgs.forEach(m => {
          const line = document.createElement("div");
          line.className = "chat-line" + (m.vip ? " vip-msg" : "");
          const b = document.createElement("b");
          b.className = m.color || "";
          b.textContent = (m.isAdmin ? "🛠️ " : (m.vip ? "👑 " : "")) + m.name + ": ";
          line.appendChild(b);
          line.appendChild(document.createTextNode(m.text));
          lobbyChatEl.appendChild(line);
        });
        lobbyChatEl.scrollTop = lobbyChatEl.scrollHeight;
      }
    }

    const r = settings.rounds || 1;
    const t = settings.topic || "games";
    const tt = settings.turnTime || 45;
    const jokerOn = Boolean(settings.enableJoker);
    const analystOn = Boolean(settings.enableAnalyst);
    const topicNames = { games: "Игры", movies: "Кино", food: "Еда", jobs: "Профессии", travel: "Мир", random: "Разное" };
    const modeLabel = (jokerOn || analystOn) ? "Расширенная" : "Классика";

    if (isHost) {
      document.getElementById("host-settings").classList.remove("hidden");
      document.getElementById("guest-settings").classList.add("hidden");
      document.querySelectorAll("#turntime-pills .pill").forEach(el => {
        el.classList.toggle("selected", Number(el.dataset.val) === tt);
      });
      document.querySelectorAll("#rounds-pills .pill").forEach(el => {
        el.classList.toggle("selected", Number(el.dataset.val) === r);
      });
      document.querySelectorAll("#topic-pills .pill").forEach(el => {
        el.classList.toggle("selected", el.dataset.val === t);
      });

      const startBtn = document.getElementById("btn-start");
      startBtn.classList.remove("hidden");
      startBtn.disabled = (pls.length < 3);
      startBtn.textContent = pls.length < 3 ? "Нужно минимум 3 игрока (" + pls.length + "/3)" : "Начать игру (" + pls.length + " игр.)";
    } else {
      document.getElementById("host-settings").classList.add("hidden");
      document.getElementById("guest-settings").classList.remove("hidden");
      document.getElementById("btn-start").classList.add("hidden");
      document.getElementById("guest-settings-info").textContent =
        modeLabel + " • " + tt + "с • " + r + " кр. • " + (topicNames[t] || t);
    }

    if (!document.getElementById("modal-adv-settings").classList.contains("hidden")) {
      syncAdvSettingsUI();
    }
    return;
  }

  showScreen("screen-game");
  const me = roomData.players[myId] || { alive: true };
  const myRole = getPlayerRole(roomData, myId);
  const allLarpers = getLarpersList(roomData);
  const order = roomData.order || [];
  const myOrderPos = order.indexOf(myId) + 1;
  const activeRoles = pls.map(p => getPlayerRole(roomData, p.id));

  const larperCnt = activeRoles.filter(r => r === "larper").length;
  const jokerCnt = activeRoles.filter(r => r === "joker").length;
  const analystCnt = activeRoles.filter(r => r === "analyst").length;
  const civilCnt = pls.length - larperCnt - jokerCnt;

  const rosterParts = ["🛡️" + civilCnt, "🎭" + larperCnt];
  if (jokerCnt > 0) rosterParts.push("🃏" + jokerCnt);
  if (analystCnt > 0) rosterParts.push("🕵️" + analystCnt);
  document.getElementById("roster-info").textContent = "Состав: " + rosterParts.join(" • ");

  const aliveCnt = pls.filter(p => p.alive).length;
  document.getElementById("alive-counter").textContent = "В живых: " + aliveCnt + "/" + pls.length;

  const roleCard = document.getElementById("role-card");
  const roleBadge = document.getElementById("role-badge");
  const wordBox = document.getElementById("secret-word-box");
  const allyBox = document.getElementById("larper-ally-box");
  const dossierBox = document.getElementById("analyst-dossier-box");
  const memoBox = document.getElementById("role-memo");

  document.getElementById("order-badge").textContent = myOrderPos > 0 ? ("Ход #" + myOrderPos) : "Выбыл";
  allyBox.classList.add("hidden");
  dossierBox.classList.add("hidden");

  const currentRoleKey = (roomData.word || "choosing") + "_" + myRole + "_" + (roomData.analystTarget || "");
  if (lastAnimatedRoleKey !== currentRoleKey) {
    lastAnimatedRoleKey = currentRoleKey;
    roleCard.classList.remove("role-flip-anim");
    void roleCard.offsetWidth;
    roleCard.classList.add("role-flip-anim");
  }

  if (myRole === "larper") {
    roleCard.className = "role-box role-larper";
    roleBadge.className = "badge badge-larper";
    roleBadge.textContent = "🎭 ТЫ — ЛАРПЕР";
    const larperPos = allLarpers.indexOf(myId);
    if (roomData.phase === "choose") {
      wordBox.textContent = "⏳ Ведущий выбирает слово...";
      memoBox.textContent = "Ты самозванец. Дождись выбора слова Ведущим.";
    } else if (larperPos === 0) {
      wordBox.textContent = "Намёк: " + (roomData.hint || "...");
      memoBox.textContent = "Ты первый Ларпер — тебе дан общий намёк! Подстройся под остальных.";
    } else {
      wordBox.textContent = "Слово неизвестно";
      memoBox.textContent = "Слушай чужие ассоциации, блефуй и не выдай себя!";
    }
    if (allLarpers.length > 1) {
      const partnerId = allLarpers.find(id => id !== myId);
      const partnerName = (roomData.players[partnerId] && roomData.players[partnerId].name) || "Напарник";
      allyBox.textContent = "🤝 Твой напарник-Ларпер: " + partnerName;
      allyBox.classList.remove("hidden");
    }
  } else if (myRole === "joker") {
    roleCard.className = "role-box role-joker";
    roleBadge.className = "badge badge-joker";
    roleBadge.textContent = "🃏 ТЫ — ДЖОКЕР";
    wordBox.textContent = "Слово: " + (roomData.jokerWord || "...");
    memoBox.textContent = "3-я сторона! У тебя слово из ДРУГОЙ темы. Веди себя подозрительно: если тебя выгонят на голосовании — ты сразу победишь (+2 очка, +20 XP)!";
  } else if (myRole === "analyst") {
    roleCard.className = "role-box role-analyst";
    roleBadge.className = "badge badge-analyst";
    roleBadge.textContent = "🕵️ ТЫ — АНАЛИТИК";
    wordBox.textContent = roomData.phase === "choose" ? "⏳ Ведущий выбирает слово..." : ("Слово: " + roomData.word);
    memoBox.textContent = "Ты за Мирных. На 1-м голосовании можешь нажать «🎯 Взять досье» вместо голоса и во 2-м раунде узнать роль игрока!";
    if (roomData.analystTarget && (roomData.stage || 1) >= 2) {
      const tId = roomData.analystTarget;
      const tName = (roomData.players[tId] && roomData.players[tId].name) || "Игрок";
      const tRole = getPlayerRole(roomData, tId);
      dossierBox.textContent = "📁 Досье готово: " + tName + " — это " + ROLE_LABELS[tRole] + "!";
      dossierBox.classList.remove("hidden");
    }
  } else if (myRole === "leader") {
    roleCard.className = "role-box role-leader";
    roleBadge.className = "badge badge-leader";
    roleBadge.textContent = "🎯 ТЫ — ВЕДУЩИЙ";
    wordBox.textContent = roomData.phase === "choose" ? "Выбери слово ниже 👇" : ("Слово: " + roomData.word);
    memoBox.textContent = "Ты играешь за Мирных. Называй ассоциации, не выдавая слово напрямую.";
  } else {
    roleCard.className = "role-box role-civil";
    roleBadge.className = "badge badge-civil";
    roleBadge.textContent = "🛡️ ТЫ — МИРНЫЙ";
    wordBox.textContent = roomData.phase === "choose" ? "⏳ Ведущий выбирает слово..." : ("Слово: " + roomData.word);
    memoBox.textContent = "Называй ассоциации так, чтобы свои поняли, а Ларпер не догадался.";
  }

  const banner = document.getElementById("system-banner");
  if (roomData.systemNotice) {
    banner.textContent = roomData.systemNotice;
    banner.classList.remove("hidden");
  } else {
    banner.classList.add("hidden");
  }

  ["phase-choose", "phase-intro", "phase-turns", "phase-vote", "phase-tally", "phase-lastchance", "screen-end"].forEach(p => {
    document.getElementById(p).classList.add("hidden");
  });

  const ghostCard = document.getElementById("ghost-chat-card");
  if (ghostCard) {
    const showGhost = (roomData.status === "game" && !me.alive && roomData.phase !== "end");
    ghostCard.classList.toggle("hidden", !showGhost);
    if (showGhost) {
      const gFeed = document.getElementById("ghost-chat-feed");
      const gMsgs = roomData.ghostChat ? Object.values(roomData.ghostChat) : [];
      gFeed.innerHTML = "";
      if (!gMsgs.length) {
        gFeed.innerHTML = '<div class="sub">Здесь могут общаться только выбывшие игроки...</div>';
      } else {
        gMsgs.forEach(m => {
          const line = document.createElement("div");
          line.className = "ghost-line";
          const b = document.createElement("b");
          b.textContent = "👻 " + m.name + ": ";
          line.appendChild(b);
          line.appendChild(document.createTextNode(m.text));
          gFeed.appendChild(line);
        });
        gFeed.scrollTop = gFeed.scrollHeight;
      }
    }
  }

  const phase = roomData.phase;

  if (phase === "choose") {
    document.getElementById("phase-label").textContent = "Выбор слова";
    document.getElementById("phase-choose").classList.remove("hidden");
    const isLeader = (roomData.leaderId === myId);
    const leaderName = (roomData.players[roomData.leaderId] && roomData.players[roomData.leaderId].name) || "Ведущий";
    const optsEl = document.getElementById("choose-options");
    optsEl.innerHTML = "";

    if (isLeader) {
      document.getElementById("choose-desc").textContent = "Выбери одно из 4 слов для этого раунда:";
      (roomData.wordChoices || []).forEach((item, idx) => {
        const btn = document.createElement("div");
        btn.className = "choice-btn";
        btn.textContent = item.word;
        btn.onclick = () => selectLeaderWord(idx);
        optsEl.appendChild(btn);
      });
    } else {
      document.getElementById("choose-desc").textContent = "Ведущий (" + leaderName + ") выбирает секретное слово из 4 вариантов...";
    }
  } else if (phase === "intro") {
    document.getElementById("phase-label").textContent = "Изучаем роли";
    document.getElementById("phase-intro").classList.remove("hidden");
    document.getElementById("btn-skip-intro").classList.toggle("hidden", !isHost);
  } else if (phase === "turns") {
    const maxR = (roomData.settings && roomData.settings.rounds) || 1;
    document.getElementById("phase-label").textContent = "Этап " + (roomData.stage || 1) + " • Круг " + (roomData.round || 1) + "/" + maxR;
    document.getElementById("phase-turns").classList.remove("hidden");

    const activeId = order[roomData.turnIndex || 0];
    const activePlayer = roomData.players[activeId] || { name: "..." };
    const isMyTurn = (activeId === myId && me.alive);

    const turnKey = (roomData.stage || 1) + "_" + (roomData.round || 1) + "_" + (roomData.turnIndex || 0);
    if (isMyTurn && lastNotifiedTurnKey !== turnKey) {
      lastNotifiedTurnKey = turnKey;
      triggerHaptic("heavy");
      playSfx("turn");
    }

    document.getElementById("turn-who").textContent = isMyTurn
      ? "🔥 ТВОЙ ХОД! Впиши ассоциацию:"
      : "⏳ Сейчас ходит: " + activePlayer.name;
    document.getElementById("my-turn-controls").classList.toggle("hidden", !isMyTurn);

    const feed = document.getElementById("assoc-feed");
    const assocs = roomData.associations ? Object.values(roomData.associations) : [];
    const currentStageAssocs = assocs.filter(a => (a.stage || 1) === (roomData.stage || 1));
    feed.innerHTML = "";

    const myVipEmoji = isUserVip() ? (userProfile.vipEmoji || "🔥") : null;

    if (!currentStageAssocs.length) {
      feed.innerHTML = '<div class="sub">Ждём первую ассоциацию...</div>';
    } else {
      currentStageAssocs.forEach(a => {
        const box = document.createElement("div");
        box.className = "feed-msg";

        const head = document.createElement("div");
        head.className = "feed-head";
        const nameSpan = document.createElement("span");
        nameSpan.className = a.color || "";
        nameSpan.textContent = (a.isAdmin ? "🛠️ " : (a.vip ? "👑 " : "")) + a.name;
        const roundSpan = document.createElement("span");
        roundSpan.textContent = "Круг " + a.round;
        head.appendChild(nameSpan);
        head.appendChild(roundSpan);

        const body = document.createElement("div");
        body.className = "feed-text" + (a.skipped ? " feed-skipped" : "");
        body.textContent = a.text;

        const reacts = document.createElement("div");
        reacts.className = "reactions";

        const emojisToRender = [...BASE_REACTIONS];
        if (myVipEmoji && !emojisToRender.includes(myVipEmoji)) emojisToRender.push(myVipEmoji);
        if (a.reactions) {
          Object.keys(a.reactions).forEach(rk => {
            if (!emojisToRender.includes(rk) && Object.keys(a.reactions[rk] || {}).length > 0) {
              emojisToRender.push(rk);
            }
          });
        }

        emojisToRender.forEach(em => {
          const users = (a.reactions && a.reactions[em]) || {};
          const count = Object.keys(users).length;
          const isExtra = !BASE_REACTIONS.includes(em);
          const btn = document.createElement("button");
          btn.className = "react-btn" + (users[myId] ? " active" : "") + (isExtra ? " vip-react" : "");
          btn.textContent = em + (count > 0 ? " " + count : "");
          btn.onclick = () => toggleReaction(a.id, em);
          reacts.appendChild(btn);
        });

        box.appendChild(head);
        box.appendChild(body);
        if (!a.skipped) box.appendChild(reacts);
        feed.appendChild(box);
      });
    }
  } else if (phase === "vote") {
    document.getElementById("phase-label").textContent = "Голосование";
    document.getElementById("phase-vote").classList.remove("hidden");

    const chatEl = document.getElementById("chat-feed");
    const msgs = roomData.chat ? Object.values(roomData.chat) : [];
    chatEl.innerHTML = "";
    msgs.forEach(m => {
      const line = document.createElement("div");
      line.className = "chat-line" + (m.vip ? " vip-msg" : "");
      const b = document.createElement("b");
      b.className = m.color || "";
      b.textContent = (m.isAdmin ? "🛠️ " : (m.vip ? "👑 " : "")) + m.name + ": ";
      line.appendChild(b);
      line.appendChild(document.createTextNode(m.text));
      chatEl.appendChild(line);
    });
    chatEl.scrollTop = chatEl.scrollHeight;

    document.getElementById("chat-controls").classList.toggle("hidden", !me.alive);
    document.getElementById("quick-chat-templates").classList.toggle("hidden", !me.alive);

    const votes = roomData.votes || {};
    const myVote = votes[myId];
    const alivePlayers = pls.filter(p => p.alive);
    const canUseDossier = (myRole === "analyst" && (roomData.stage || 1) === 1 && !roomData.analystUsed && me.alive);

    const analystBanner = document.getElementById("analyst-vote-banner");
    if (canUseDossier) {
      analystBanner.textContent = "🕵️ Способность Аналитика: ты можешь нажать «🎯 Взять досье» на любого игрока вместо голоса!";
      analystBanner.classList.remove("hidden");
    } else if (myRole === "analyst" && roomData.analystUsed && (roomData.stage || 1) === 1) {
      analystBanner.textContent = "📁 Досье заказано! Имя и роль игрока откроются тебе в начале Этапа 2.";
      analystBanner.classList.remove("hidden");
    } else {
      analystBanner.classList.add("hidden");
    }

    const vList = document.getElementById("vote-list");
    vList.innerHTML = "";

    alivePlayers.forEach(p => {
      const wrap = document.createElement("div");
      const btn = document.createElement("button");
      btn.className = "vote-btn " + (myVote === p.id ? "" : "btn-sec");
      btn.disabled = !me.alive;
      btn.innerHTML = "<span>" + (p.isAdmin ? "🛠️ " : (p.vip ? "👑 " : "")) + p.name + (p.id === myId ? " (Ты)" : "") + "</span><span>" + (myVote === p.id ? "✅ Твой голос" : "Голосовать") + "</span>";
      btn.onclick = () => castVote(p.id);
      wrap.appendChild(btn);

      if (canUseDossier && p.id !== myId) {
        const dBtn = document.createElement("button");
        dBtn.className = "btn-dossier" + (roomData.analystTarget === p.id ? " active" : "");
        dBtn.textContent = roomData.analystTarget === p.id ? "✅ Досье взято на " + p.name : "🎯 Взять досье на " + p.name + " (вместо голоса)";
        dBtn.onclick = () => useAnalystDossier(p.id);
        wrap.appendChild(dBtn);
      }

      vList.appendChild(wrap);
    });

    const skipBtn = document.getElementById("btn-skip-vote");
    skipBtn.disabled = !me.alive;
    skipBtn.textContent = myVote === "SKIP" ? "✅ Ты выбрал: Пропустить голосование" : "Пропустить голосование";

    const votedCnt = alivePlayers.filter(p => Boolean(votes[p.id])).length;
    document.getElementById("vote-status").textContent = "Проголосовало: " + votedCnt + " из " + alivePlayers.length;
  } else if (phase === "tally") {
    document.getElementById("phase-label").textContent = "Подсчёт голосов";
    document.getElementById("phase-tally").classList.remove("hidden");
    const info = roomData.tallyInfo || {};

    const vListEl = document.getElementById("tally-votes-list");
    vListEl.innerHTML = "";
    (info.votes || []).forEach(vp => {
      const row = document.createElement("div");
      row.className = "player-item";
      row.innerHTML = "<span>" + vp.voterName + "</span><span class='badge'>" + vp.targetLabel + "</span>";
      vListEl.appendChild(row);
    });

    const vBox = document.getElementById("tally-verdict-box");
    vBox.innerHTML = "<div style='font-size:17px; font-weight:800; margin-bottom:6px;'>" + (info.verdictTitle || "") + "</div><div style='font-size:13px; color:var(--hint);'>" + (info.verdictDesc || "") + "</div>";

    const elapsed = Date.now() - (info.startedAt || 0);
    const step1 = document.getElementById("tally-step-votes");
    const step2 = document.getElementById("tally-step-verdict");
    step1.className = "tally-step-box " + (elapsed >= 700 ? "tally-step-visible" : "tally-step-hidden");
    step2.className = "tally-step-box " + (elapsed >= 3200 ? "tally-step-visible" : "tally-step-hidden");
  } else if (phase === "lastchance") {
    document.getElementById("phase-label").textContent = "Последний шанс";
    document.getElementById("phase-lastchance").classList.remove("hidden");
    const caughtId = roomData.lastChanceLarperId;
    const isCaughtMe = (caughtId === myId);
    const caughtName = (roomData.players[caughtId] && roomData.players[caughtId].name) || "Ларпер";

    document.getElementById("lastchance-desc").textContent = isCaughtMe
      ? "Тебя раскрыли! Введи секретное слово Мирных — если угадаешь, Ларперы победят!"
      : "Игрок " + caughtName + " оказался Ларпером и сейчас пытается угадать секретное слово...";
    document.getElementById("lastchance-controls").classList.toggle("hidden", !isCaughtMe);
  } else if (phase === "end") {
    document.getElementById("phase-label").textContent = "Итоги партии";
    document.getElementById("screen-end").classList.remove("hidden");
    triggerHaptic("success");
    playSfx("win");
    grantMatchXpIfNeeded(roomData);

    document.getElementById("end-title").textContent = "🏁 Игра окончена";
    document.getElementById("end-desc").textContent = roomData.winnerText || "";

    const revEl = document.getElementById("end-reveal");
    revEl.innerHTML = "Секретное слово: <b>" + (roomData.word || "—") + "</b>" +
      (roomData.jokerWord ? "<br><span style='font-size:13px; color:#ffb74d;'>Слово Джокера: <b>" + roomData.jokerWord + "</b></span>" : "");

    const sb = document.getElementById("end-scoreboard");
    const titlesMap = roomData.titles || {};
    sb.innerHTML = "<div style='font-size:12px; color:var(--hint); margin-bottom:4px;'>Роли, титулы и счёт за сессию:</div>";
    pls.sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0)).forEach(p => {
      const pRole = getPlayerRole(roomData, p.id);
      const roleClass = "badge-" + pRole;
      const pTitles = titlesMap[p.id] || [];

      const row = document.createElement("div");
      row.className = "player-item " + (p.nickFrame || "");
      row.style.alignItems = "flex-start";

      const leftCol = document.createElement("div");
      const nameLine = document.createElement("div");
      nameLine.className = p.nickColor || "";
      nameLine.textContent = (p.isAdmin ? "🛠️ " : (p.vip ? "👑 " : "")) + p.name;
      leftCol.appendChild(nameLine);

      const roleLine = document.createElement("div");
      roleLine.style.marginTop = "4px";
      const rBadge = document.createElement("span");
      rBadge.className = "badge " + roleClass;
      rBadge.textContent = ROLE_LABELS[pRole];
      roleLine.appendChild(rBadge);
      leftCol.appendChild(roleLine);

      if (pTitles.length > 0) {
        const tWrap = document.createElement("div");
        pTitles.forEach(tStr => {
          const tp = document.createElement("span");
          tp.className = "title-pill";
          tp.textContent = tStr;
          tWrap.appendChild(tp);
        });
        leftCol.appendChild(tWrap);
      }

      const rightBadge = document.createElement("span");
      rightBadge.className = "badge badge-score";
      rightBadge.textContent = "🏆 " + (scores[p.id] || 0) + " очк.";

      row.appendChild(leftCol);
      row.appendChild(rightBadge);
      sb.appendChild(row);
    });

    document.getElementById("btn-restart").classList.toggle("hidden", !isHost);
  }

  startTimerLoop();
}

function startTimerLoop() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!roomData || roomData.status !== "game" || roomData.phase === "end") return;

    if (roomData.phase === "tally") {
      const info = roomData.tallyInfo || {};
      const elapsed = Date.now() - (info.startedAt || 0);
      const step1 = document.getElementById("tally-step-votes");
      const step2 = document.getElementById("tally-step-verdict");
      if (step1 && elapsed >= 700) step1.className = "tally-step-box tally-step-visible";
      if (step2 && elapsed >= 3200) step2.className = "tally-step-box tally-step-visible";
    }

    const left = Math.max(0, Math.ceil(((roomData.phaseEnd || 0) - Date.now()) / 1000));
    document.getElementById("timer-display").textContent = left + "с";

    if (left <= 5 && left > 0) playSfx("tick");

    if (left === 0 && roomData.host === myId) {
      clearInterval(timerInterval);
      handleTimeout();
    }
  }, 500);
}

function handleTimeout() {
  if (!roomData || roomData.host !== myId) return;
  const phase = roomData.phase;

  if (phase === "choose") {
    const choices = roomData.wordChoices || [];
    const autoWord = choices[0] || { word: "Космос", hints: ["Вселенная"] };
    const hintsArr = Array.isArray(autoWord.hints) && autoWord.hints.length > 0 ? autoWord.hints : [autoWord.hint || "Без подсказки"];
    const pickedHint = hintsArr[Math.floor(Math.random() * hintsArr.length)];
    db.ref("rooms/" + currentRoom).update({
      word: autoWord.word,
      hint: pickedHint,
      wordChoices: null,
      phase: "intro",
      systemNotice: "⏱ Ведущий не успел выбрать — слово назначено автоматически.",
      phaseEnd: Date.now() + 8000
    });
  } else if (phase === "intro") {
    forceNextPhase();
  } else if (phase === "turns") {
    handleTurnTimeout();
  } else if (phase === "vote") {
    tallyVotes(roomData);
  } else if (phase === "tally") {
    finalizeTallyOutcome();
  } else if (phase === "lastchance") {
    handleCaughtLarperFail(roomData, "⏱ Время вышло! Ларпер не успел назвать слово.");
  }
}

function handleTurnTimeout() {
  const order = roomData.order || [];
  const activeId = order[roomData.turnIndex || 0];
  if (!activeId || !roomData.players || !roomData.players[activeId]) return;

  const currentTurnKey = (roomData.stage || 1) + "_" + (roomData.round || 1) + "_" + (roomData.turnIndex || 0) + "_" + activeId + "_" + (roomData.phaseEnd || 0);
  if (turnHandledKey === currentTurnKey || roomData.lastHandledTurnKey === currentTurnKey) return;
  turnHandledKey = currentTurnKey;
  db.ref("rooms/" + currentRoom + "/lastHandledTurnKey").set(currentTurnKey);

  const player = roomData.players[activeId];
  const nextAfk = (player.afkCount || 0) + 1;
  const skipKey = db.ref("rooms/" + currentRoom + "/associations").push().key;

  db.ref("rooms/" + currentRoom + "/associations/" + skipKey).set({
    id: skipKey,
    uid: activeId,
    name: player.name,
    text: "⏳ Пропуск хода (АФК)",
    skipped: true,
    stage: roomData.stage || 1,
    round: roomData.round || 1,
    reactions: {}
  });

  if (nextAfk >= 2) {
    const updatedPlayers = Object.assign({}, roomData.players);
    updatedPlayers[activeId].afkCount = nextAfk;
    updatedPlayers[activeId].alive = false;

    const aliveList = Object.values(updatedPlayers).filter(p => p.alive);
    const larpersAlive = aliveList.filter(p => getPlayerRole(roomData, p.id) === "larper");
    const civilsAlive = aliveList.filter(p => isPlayerCivilTeam(roomData, p.id));

    if (larpersAlive.length === 0) {
      const newScores = Object.assign({}, roomData.scores || {});
      Object.values(updatedPlayers).forEach(p => {
        if (isPlayerCivilTeam(roomData, p.id)) newScores[p.id] = (newScores[p.id] || 0) + 1;
      });
      finishMatch(Object.assign({}, roomData, { players: updatedPlayers }), "💤 Ларпер (" + player.name + ") уснул и был исключён — победа Мирных (+1 очко)!", "civil", "", newScores);
      return;
    }

    if (larpersAlive.length >= civilsAlive.length) {
      const newScores = Object.assign({}, roomData.scores || {});
      getLarpersList(roomData).forEach(lid => { newScores[lid] = (newScores[lid] || 0) + 2; });
      finishMatch(Object.assign({}, roomData, { players: updatedPlayers }), "💤 Из-за АФК Мирных Ларперы остались в большинстве и победили (+2 очка)!", "larper", "", newScores);
      return;
    }

    db.ref("rooms/" + currentRoom).update({
      players: updatedPlayers,
      systemNotice: "💤 Игрок " + player.name + " исключён за 2 пропуска хода (АФК)."
    }).then(() => {
      advanceTurn(true);
    });
  } else {
    db.ref("rooms/" + currentRoom).update({
      ["players/" + activeId + "/afkCount"]: nextAfk,
      systemNotice: "⚠️ " + player.name + " пропустил ход (1/2). Следующий пропуск — исключение!"
    }).then(() => {
      advanceTurn(true);
    });
  }
}

