
const BOT_USERNAME = "Larper_play_bot";
const APP_VERSION = "1.0-beta";

// Укажи свой постоянный числовой Telegram ID (узнать можно в Настройках -> Твой ID внутри игры)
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
const VIP_EXTRA_EMOJIS = ["🔥", "💎", "🤡", "🫡", "💀", "⚡"];
const LEVEL_THRESHOLDS = [0, 100, 250, 500, 750, 1000];
const LEVEL_BADGES = ["🔥", "⚡", "🦊", "💀", "🎯"];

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
document.getElementById("settings-my-id").textContent = myId;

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

function checkIsAdmin() {
  if (ADMIN_IDS.includes(myId) || (rawTgNumId && ADMIN_IDS.includes(rawTgNumId))) return true;
  if (localStorage.getItem("larper_admin_unlocked") === "1") return true;
  return false;
}

function refreshAdminButton() {
  const btn = document.getElementById("btn-admin-open");
  if (btn) btn.classList.toggle("hidden", !checkIsAdmin());
}

db.ref("users/" + myId).on("value", snap => {
  const val = snap.val() || {};
  userProfile = Object.assign({
    xp: 0,
    vipUntil: 0,
    levelChoices: {},
    activeColor: "",
    activeFrame: "",
    activeBadge: "",
    vipEmoji: "🔥",
    lastBonusAt: 0,
    banned: false
  }, val);

  if (userProfile.vipUntil && Number(userProfile.vipUntil) <= Date.now()) {
    const cleanUpd = { vipUntil: 0 };
    if (userProfile.activeColor && userProfile.activeColor.startsWith("nick-vip")) cleanUpd.activeColor = "";
    if (userProfile.activeFrame && userProfile.activeFrame.startsWith("frame-vip")) cleanUpd.activeFrame = "";
    if (userProfile.activeBadge === "👑") cleanUpd.activeBadge = "";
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
      if (pCount === 0 || (lastAct > 0 && lastAct < cutoff)) {
        updates[child.key] = null;
      }
    });
    if (Object.keys(updates).length > 0) {
      db.ref("rooms").update(updates);
    }
  }).catch(() => {});
}
setTimeout(cleanStaleRoomsBackground, 1200);

let publicRoomsRef = db.ref("rooms");
publicRoomsRef.on("value", snap => {
  const listEl = document.getElementById("public-rooms-list");
  const cntBadge = document.getElementById("public-rooms-count");
  if (!listEl) return;

  const openRooms = [];
  const cutoff = Date.now() - 45 * 60 * 1000;
  if (snap.exists()) {
    snap.forEach(child => {
      const r = child.val();
      const lastAct = r.lastActivity || r.createdAt || Date.now();
      const pls = r.players ? Object.values(r.players) : [];
      const maxP = (r.settings && r.settings.maxPlayers) || 10;
      if (r.status === "lobby" && r.settings && r.settings.isPublic && pls.length > 0 && pls.length < maxP && lastAct >= cutoff) {
        openRooms.push({
          code: r.code,
          hostName: (r.players[r.host] && r.players[r.host].name) || "Игрок",
          count: pls.length,
          max: maxP,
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
    row.className = "room-row";

    const info = document.createElement("div");
    const title = document.createElement("div");
    title.style.cssText = "font-weight:700; font-size:14px;";
    title.textContent = "Комната " + rm.hostName;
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
});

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
  alert("💎 VIP-статус (ЛАРПЕР 1.0 Beta):\n\n• Корона 👑 и градиентные ники\n• Своя 5-я реакция в ленте ассоциаций\n• Расширение лобби до 12 игроков\n• Режим «✍️ Своя игра» (свои слова хоста)\n• Ежедневный бонус +100 XP каждые 24 часа\n\nНа стадии Beta VIP выдаётся тестерам и авторам лучших идей через кнопку 💡!");
}

function renderProfileModal() {
  const vip = isUserVip();
  const xp = Number(userProfile.xp) || 0;
  const lvl = getLevelFromXp(xp);
  const nextXp = lvl < 5 ? LEVEL_THRESHOLDS[lvl + 1] : 1000;
  const prevXp = LEVEL_THRESHOLDS[lvl] || 0;
  const pct = lvl >= 5 ? 100 : Math.min(100, Math.max(0, Math.round(((xp - prevXp) / (nextXp - prevXp)) * 100)));

  const vBadge = document.getElementById("profile-vip-badge");
  vBadge.textContent = vip ? "👑 VIP Активен" : "Обычный";
  vBadge.className = vip ? "badge badge-score" : "badge";

  const pCard = document.getElementById("profile-preview-card");
  pCard.className = "role-box profile-preview " + (userProfile.activeFrame || "");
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

  const stylesBox = document.getElementById("profile-active-styles");
  stylesBox.innerHTML = "";

  const availColors = [{ label: "Стандартный ник", cls: "" }];
  const availFrames = [{ label: "Без рамки", cls: "" }];

  for (let i = 1; i <= 5; i++) {
    if (lvl >= i) {
      const meta = LEVEL_REWARDS_META[i];
      if (choices[i] === "color" || vip) availColors.push({ label: meta.colorLabel, cls: meta.colorClass });
      if (choices[i] === "frame" || vip) availFrames.push({ label: meta.frameLabel, cls: meta.frameClass });
    }
  }
  if (vip) {
    availColors.push({ label: "👑 Неон-розовый", cls: "nick-vip-pink" });
    availColors.push({ label: "👑 Золотой градиент", cls: "nick-vip-gold" });
    availFrames.push({ label: "👑 VIP Неон-рамка", cls: "frame-vip-neon" });
  }

  availColors.forEach(c => {
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeColor || "") === c.cls ? " selected" : "");
    p.textContent = c.label;
    p.onclick = () => db.ref("users/" + myId + "/activeColor").set(c.cls);
    stylesBox.appendChild(p);
  });

  availFrames.forEach(f => {
    const p = document.createElement("div");
    p.className = "pill" + ((userProfile.activeFrame || "") === f.cls ? " selected" : "");
    p.textContent = f.label;
    p.onclick = () => db.ref("users/" + myId + "/activeFrame").set(f.cls);
    stylesBox.appendChild(p);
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
  const rewardXp = vip ? 100 : 50;

  if (leftMs <= 0) {
    bonusBtn.disabled = false;
    bonusBtn.textContent = vip
      ? "👑 Забрать бесплатный VIP-бонус +" + rewardXp + " XP"
      : "🎁 Забрать ежедневный бонус +" + rewardXp + " XP";
  } else {
    bonusBtn.disabled = true;
    const hrs = Math.ceil(leftMs / (60 * 60 * 1000));
    bonusBtn.textContent = "⏳ Бонус через ~" + hrs + " ч.";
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

  triggerHaptic("success");
  playSfx("win");
  db.ref("users/" + myId).update({
    xp: newXp,
    lastBonusAt: Date.now()
  });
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
        const cnt = r.players ? Object.keys(r.players).length : 0;
        totalOnline += cnt;
        const row = document.createElement("div");
        row.className = "player-item";
        row.innerHTML = "<span><b>#" + r.code + "</b> (" + (r.status === "game" ? "В игре" : "Лобби") + ") • " + cnt + " чел.</span>";
        const del = document.createElement("button");
        del.className = "btn-kick";
        del.textContent = "Закрыть";
        del.onclick = () => { db.ref("rooms/" + r.code).remove().then(loadAdminData); };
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
  setTimeout(loadAdminData, 400);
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
  if (raw === "#admin777") {
    localStorage.setItem("larper_admin_unlocked", "1");
    refreshAdminButton();
    document.getElementById("input-nick").value = "Админ";
    return "Админ";
  }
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
  return {
    id: myId,
    name: nick,
    alive: true,
    afkCount: 0,
    vip: vip,
    nickColor: userProfile.activeColor || "",
    nickFrame: userProfile.activeFrame || "",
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
  if (btnPriv) btnPriv.disabled = true;
  if (btnPub) btnPub.disabled = true;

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
    if (btnPriv) btnPriv.disabled = false;
    if (btnPub) btnPub.disabled = false;
    enterRoom(code);
  }).catch(() => {
    if (btnPriv) btnPriv.disabled = false;
    if (btnPub) btnPub.disabled = false;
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
  db.ref("rooms/" + code).once("value").then(snap => {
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
  });
}

function enterRoom(code) {
  currentRoom = code;
  if (roomRef) roomRef.off();
  roomRef = db.ref("rooms/" + code);

  db.ref("rooms/" + code + "/players/" + myId + "/online").onDisconnect().set(false);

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
      const nextHostVip = dataSnap.players[nextHost] && dataSnap.players[nextHost].vip;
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

function sendLobbyChat() {
  if (!currentRoom || !roomData || roomData.status !== "lobby") return;
  const inp = document.getElementById("input-lobby-chat");
  const text = inp.value.trim();
  if (!text) return;

  const vip = isUserVip();
  const cooldown = vip ? 800 : 1800;
  if (Date.now() - lastLobbyChatAt < cooldown) {
    triggerHaptic("error");
    return;
  }
  lastLobbyChatAt = Date.now();

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";

  const isPublic = Boolean(roomData.settings && roomData.settings.isPublic);
  const maxMsgs = isPublic ? 30 : 15;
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
// ==========================================
// ЧАСТЬ 2: ИГРОВОЙ ЦИКЛ, РОЛИ, ГОЛОСОВАНИЕ И РЕНДЕР
// ==========================================

function startGame() {
  if (!roomData || roomData.host !== myId) return;
  const pls = Object.values(roomData.players || {});
  if (pls.length < 3) {
    alert("Нужно минимум 3 игрока!");
    return;
  }
  triggerHaptic("medium");
  playSfx("turn");

  const settings = roomData.settings || {};
  const topic = settings.topic || "games";

  // Поддержка VIP-режима «Своя игра» (свои слова хоста через запятую)
  let candidates = [];
  const rawCustom = String(settings.customWords || "").trim();
  const customList = rawCustom
    ? rawCustom.split(",").map(w => w.trim()).filter(w => w.length > 0)
    : [];

  if (customList.length >= 4) {
    const shuffledCustom = [...customList].sort(() => Math.random() - 0.5).slice(0, 4);
    candidates = shuffledCustom.map(w => ({ word: w, hint: "Тема от хоста" }));
  } else {
    const pool = [...(DICT[topic] || DICT.games)].sort(() => Math.random() - 0.5);
    candidates = pool.slice(0, 4).map(item => {
      const h = item.hints[Math.floor(Math.random() * item.hints.length)];
      return { word: item.word, hint: h };
    });
  }

  const order = pls.map(p => p.id).sort(() => Math.random() - 0.5);
  // Баланс Ларперов: 3-5 -> 1, 6-8 -> 2, 9-12 -> 3
  const larperCount = pls.length >= 9 ? 3 : (pls.length >= 6 ? 2 : 1);
  const roleDeck = [...order].sort(() => Math.random() - 0.5);

  const larperIds = roleDeck.slice(0, larperCount);
  let deckCursor = larperCount;
  const leaderId = roleDeck[deckCursor++];

  let jokerId = null;
  let analystId = null;
  let jokerWord = "";

  if (pls.length >= 4) {
    if (settings.enableJoker && deckCursor < roleDeck.length) {
      jokerId = roleDeck[deckCursor++];
      jokerWord = pickJokerWord(topic);
    }
    if (settings.enableAnalyst && deckCursor < roleDeck.length) {
      analystId = roleDeck[deckCursor++];
    }
  }

  const roles = {};
  let civilSideCount = 0;
  pls.forEach(p => {
    if (larperIds.includes(p.id)) {
      roles[p.id] = "larper";
    } else if (p.id === leaderId) {
      roles[p.id] = "leader";
      civilSideCount++;
    } else if (p.id === jokerId) {
      roles[p.id] = "joker";
    } else if (p.id === analystId) {
      roles[p.id] = "analyst";
      civilSideCount++;
    } else {
      roles[p.id] = "civil";
      civilSideCount++;
    }
  });

  const rosterParts = ["🟢" + civilSideCount, "🔴" + larperIds.length];
  if (jokerId) rosterParts.push("🃏1");
  if (analystId) rosterParts.push("🕵️1");
  const initialRoster = rosterParts.join(" • ");

  const updPlayers = {};
  pls.forEach(p => {
    updPlayers[p.id] = Object.assign({}, p, { alive: true, afkCount: 0 });
  });

  turnHandledKey = "";

  db.ref("rooms/" + currentRoom).update({
    status: "game",
    phase: "choose",
    phaseEnd: Date.now() + 20000,
    lastActivity: Date.now(),
    lastHandledTurnKey: "",
    turnStartedAt: null,
    initialRoster: initialRoster,
    wordCandidates: candidates,
    secretWord: "",
    larperHint: "",
    jokerWord: jokerWord,
    roles: roles,
    larperIds: larperIds,
    larperId: larperIds[0],
    leaderId: leaderId,
    jokerId: jokerId,
    analystId: analystId,
    analystDossier: null,
    targetLarperId: null,
    tallyData: null,
    players: updPlayers,
    order: order,
    turnIndex: 0,
    currentRound: 1,
    stage: 1,
    sysMsg: null,
    associations: null,
    chat: null,
    ghostChat: null,
    votes: null,
    voteHistory: null,
    winner: null,
    winReason: null
  });
}

function chooseWord(index) {
  if (!roomData || roomData.phase !== "choose") return;
  const isLeader = getPlayerRole(roomData, myId) === "leader";
  const isHost = roomData.host === myId;
  if (!isLeader && !isHost) return;

  triggerHaptic("medium");
  playSfx("click");
  const list = Array.isArray(roomData.wordCandidates)
    ? roomData.wordCandidates
    : Object.values(roomData.wordCandidates || {});
  const picked = list[index] || list[0];
  if (!picked) return;

  db.ref("rooms/" + currentRoom).update({
    phase: "intro",
    phaseEnd: Date.now() + 7000,
    secretWord: picked.word,
    larperHint: picked.hint,
    wordCandidates: null
  });
}

function forceNextPhase() {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  playSfx("click");
  const aliveOrder = (roomData.order || []).filter(id => roomData.players[id] && roomData.players[id].alive);
  const now = Date.now();
  db.ref("rooms/" + currentRoom).update({
    phase: "turns",
    phaseEnd: now + getTurnDurationMs(),
    turnStartedAt: now,
    order: aliveOrder,
    turnIndex: 0,
    currentRound: 1,
    chat: null
  });
}

function submitAssociation() {
  if (!roomData || roomData.phase !== "turns") return;
  const activeId = (roomData.order || [])[roomData.turnIndex || 0];
  if (activeId !== myId) return;

  const inp = document.getElementById("input-assoc");
  const err = document.getElementById("assoc-error");
  const text = inp.value.trim();
  if (!text) return;

  const myRole = getPlayerRole(roomData, myId);
  const normText = normalizeWord(text);

  if (myRole === "joker") {
    const normJoker = normalizeWord(roomData.jokerWord);
    if (normJoker && (normText === normJoker || (normJoker.length > 3 && normText.includes(normJoker)))) {
      err.textContent = "Нельзя писать само секретное слово!";
      err.classList.remove("hidden");
      triggerHaptic("error");
      playSfx("err");
      return;
    }
  } else if (myRole !== "larper") {
    const normSecret = normalizeWord(roomData.secretWord);
    if (normText === normSecret || (normSecret.length > 3 && normText.includes(normSecret))) {
      err.textContent = "Нельзя писать само загаданное слово!";
      err.classList.remove("hidden");
      triggerHaptic("error");
      playSfx("err");
      return;
    }
  }

  triggerHaptic("success");
  playSfx("click");
  err.classList.add("hidden");
  inp.value = "";
  advanceTurn(myId, text, false);
}

function advanceTurn(pid, text, isSkipped) {
  const order = roomData.order || [];
  const maxRounds = (roomData.settings && roomData.settings.rounds) || 1;
  const pl = roomData.players[pid];
  const turnMs = getTurnDurationMs();
  const now = Date.now();

  let elapsedSec = null;
  if (!isSkipped) {
    const startedAt = roomData.turnStartedAt || (roomData.phaseEnd ? (roomData.phaseEnd - turnMs) : now);
    elapsedSec = Math.max(0.2, Math.min(turnMs / 1000, (now - startedAt) / 1000));
  }

  const ref = db.ref("rooms/" + currentRoom + "/associations").push();
  ref.set({
    id: ref.key,
    playerId: pid,
    playerName: pl ? pl.name : "Игрок",
    playerColor: (pl && pl.nickColor) || "",
    playerBadge: (pl && pl.nickBadge) || "",
    stage: roomData.stage || 1,
    round: roomData.currentRound || 1,
    text: text,
    skipped: Boolean(isSkipped),
    timeSec: elapsedSec,
    reactions: {}
  }).then(() => pruneOldAssociations());

  const nextIdx = (roomData.turnIndex || 0) + 1;
  const curRound = roomData.currentRound || 1;

  if (nextIdx >= order.length) {
    if (curRound < maxRounds) {
      db.ref("rooms/" + currentRoom).update({
        turnIndex: 0,
        currentRound: curRound + 1,
        phaseEnd: now + turnMs,
        turnStartedAt: now,
        lastActivity: now
      });
    } else {
      db.ref("rooms/" + currentRoom).update({
        phase: "review",
        phaseEnd: now + 4000,
        turnStartedAt: null,
        lastActivity: now
      });
    }
  } else {
    db.ref("rooms/" + currentRoom).update({
      turnIndex: nextIdx,
      phaseEnd: now + turnMs,
      turnStartedAt: now,
      lastActivity: now
    });
  }
}

function startVotePhase() {
  if (!roomData || roomData.host !== myId) return;
  db.ref("rooms/" + currentRoom).update({
    phase: "vote",
    phaseEnd: Date.now() + 20000,
    votes: null,
    chat: null
  });
}

function checkBalanceAfterElimination(eliminatedId, reasonPrefix) {
  const players = Object.values(roomData.players || {});
  const alivePlayers = players.filter(p => p.alive && p.id !== eliminatedId);

  const aliveLarpers = alivePlayers.filter(p => getPlayerRole(roomData, p.id) === "larper");
  const aliveNonLarpers = alivePlayers.filter(p => getPlayerRole(roomData, p.id) !== "larper");

  if (aliveLarpers.length === 0) {
    finishGame("civils", reasonPrefix + " Все Ларперы выбыли — победа Мирных!");
    return true;
  }
  if (aliveLarpers.length >= aliveNonLarpers.length) {
    finishGame("larper", reasonPrefix + " Ларперов осталось не меньше, чем остальных игроков — победа Ларперов!");
    return true;
  }
  return false;
}

function handleTurnTimeout(pid) {
  if (!roomData || roomData.host !== myId || roomData.phase !== "turns" || !pid) return;

  const currentTurnKey = (roomData.stage || 1) + "_" + (roomData.currentRound || 1) + "_" + (roomData.turnIndex || 0) + "_" + pid + "_" + (roomData.phaseEnd || 0);
  if (turnHandledKey === currentTurnKey || roomData.lastHandledTurnKey === currentTurnKey) return;
  turnHandledKey = currentTurnKey;

  const pl = roomData.players[pid];
  const name = pl ? pl.name : "Игрок";
  const prevAfk = (pl && typeof pl.afkCount === "number") ? pl.afkCount : 0;

  if (prevAfk === 0) {
    db.ref("rooms/" + currentRoom).update({
      ["players/" + pid + "/afkCount"]: 1,
      lastHandledTurnKey: currentTurnKey,
      sysMsg: "⏭ " + name + " не успел написать за время (1/2 пропуска) — ход переходит дальше!"
    });
    advanceTurn(pid, "⏭ Не успел написать", true);
    return;
  }

  const role = getPlayerRole(roomData, pid);
  const roleWord = ROLE_LABELS[role] || "Мирный";
  const turnSec = Math.round(getTurnDurationMs() / 1000);

  if (checkBalanceAfterElimination(pid, "⏳ " + name + " (" + roleWord + ") не успел второй раз (" + turnSec + "с) и выбыл за АФК!")) {
    db.ref("rooms/" + currentRoom + "/players/" + pid + "/alive").set(false);
    return;
  }

  const newOrder = (roomData.order || []).filter(id => id !== pid);
  const idx = roomData.turnIndex || 0;
  const rnd = roomData.currentRound || 1;
  const maxR = (roomData.settings && roomData.settings.rounds) || 1;
  const turnMs = getTurnDurationMs();
  const now = Date.now();

  const upd = {};
  upd["players/" + pid + "/alive"] = false;
  upd.lastHandledTurnKey = currentTurnKey;
  upd.order = newOrder;
  upd.sysMsg = "⏳ " + name + " (" + roleWord + ") не успел второй раз и выбыл из игры!";

  if (idx >= newOrder.length) {
    if (rnd < maxR) {
      upd.turnIndex = 0;
      upd.currentRound = rnd + 1;
      upd.phaseEnd = now + turnMs;
      upd.turnStartedAt = now;
    } else {
      upd.phase = "review";
      upd.phaseEnd = now + 4000;
      upd.turnStartedAt = null;
    }
  } else {
    upd.turnIndex = idx;
    upd.phaseEnd = now + turnMs;
    upd.turnStartedAt = now;
  }

  db.ref("rooms/" + currentRoom).update(upd);
}

function getMyAvailableReactions() {
  if (isUserVip()) {
    return [...BASE_REACTIONS, userProfile.vipEmoji || "🔥"];
  }
  return BASE_REACTIONS;
}

function toggleReaction(mid, emoji) {
  if (!currentRoom || !roomData || !roomData.associations || !roomData.associations[mid]) return;
  const msg = roomData.associations[mid];
  const reacts = msg.reactions || {};
  const alreadyHasThis = Boolean(reacts[emoji] && reacts[emoji][myId]);
  const maxReacts = isUserVip() ? 3 : 2;

  if (!alreadyHasThis) {
    let myReactCount = 0;
    Object.keys(reacts).forEach(r => {
      if (reacts[r] && reacts[r][myId]) myReactCount++;
    });
    if (myReactCount >= maxReacts) {
      triggerHaptic("error");
      playSfx("err");
      return;
    }
  }

  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/associations/" + mid + "/reactions/" + emoji + "/" + myId).set(alreadyHasThis ? null : true);
}

function trimChatBuffer(pathName, maxKeep = 25) {
  if (!roomData || !roomData[pathName]) return;
  const entries = Object.keys(roomData[pathName]);
  if (entries.length > maxKeep) {
    const upd = {};
    entries.slice(0, entries.length - maxKeep).forEach(k => { upd[k] = null; });
    db.ref("rooms/" + currentRoom + "/" + pathName).update(upd);
  }
}

function sendChat() {
  const inp = document.getElementById("input-chat");
  const text = inp.value.trim();
  if (!text || !currentRoom || !roomData.players[myId] || !roomData.players[myId].alive) return;
  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: roomData.players[myId].name,
    text: text,
    vip: isUserVip(),
    color: userProfile.activeColor || ""
  }).then(() => trimChatBuffer("chat", 25));
}

function sendQuickChat(templateText) {
  if (!templateText || !currentRoom || !roomData || !roomData.players[myId] || !roomData.players[myId].alive) return;
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: roomData.players[myId].name,
    text: templateText,
    vip: isUserVip(),
    color: userProfile.activeColor || ""
  }).then(() => trimChatBuffer("chat", 25));
}

function sendGhostChat() {
  const inp = document.getElementById("input-ghost-chat");
  const text = inp.value.trim();
  if (!text || !currentRoom || !roomData || !roomData.players[myId] || roomData.players[myId].alive) return;
  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  db.ref("rooms/" + currentRoom + "/ghostChat").push({
    name: roomData.players[myId].name,
    text: text
  }).then(() => trimChatBuffer("ghostChat", 25));
}

function isAnalystBlockedFromVoting(data, uid) {
  if (!data || getPlayerRole(data, uid) !== "analyst") return false;
  const stage = data.stage || 1;
  if (stage !== 2) return false;
  const dossier = data.analystDossier;
  if (!dossier || !dossier.targetId) return false;
  const targetPl = data.players && data.players[dossier.targetId];
  return Boolean(targetPl && targetPl.alive);
}

function checkAllVotesSubmitted(votesObj) {
  if (!roomData || roomData.host !== myId) return;
  const pls = Object.values(roomData.players || {});
  const eligibleVoters = pls.filter(p => p.alive && !isAnalystBlockedFromVoting(roomData, p.id));
  const submittedCount = eligibleVoters.filter(p => Boolean(votesObj[p.id])).length;
  if (submittedCount >= eligibleVoters.length) {
    startTallyPhase(votesObj);
  }
}

function castVote(targetId) {
  if (!roomData || roomData.phase !== "vote" || !roomData.players[myId] || !roomData.players[myId].alive) return;
  if (isAnalystBlockedFromVoting(roomData, myId)) return;

  triggerHaptic("medium");
  playSfx("click");
  const updates = {};
  updates["votes/" + myId] = targetId;

  if (getPlayerRole(roomData, myId) === "analyst" && (roomData.stage || 1) === 1) {
    updates["analystDossier"] = null;
  }

  db.ref("rooms/" + currentRoom).update(updates).then(() => {
    const mergedVotes = Object.assign({}, roomData.votes || {}, { [myId]: targetId });
    checkAllVotesSubmitted(mergedVotes);
  });
}

function takeAnalystDossier(targetId) {
  if (!roomData || roomData.phase !== "vote") return;
  if (getPlayerRole(roomData, myId) !== "analyst") return;
  if ((roomData.stage || 1) !== 1) return;
  if (!roomData.players[myId] || !roomData.players[myId].alive) return;
  if (targetId === myId || !roomData.players[targetId] || !roomData.players[targetId].alive) return;

  triggerHaptic("success");
  playSfx("turn");
  const targetRole = getPlayerRole(roomData, targetId);
  const targetName = roomData.players[targetId].name;

  const updates = {};
  updates["votes/" + myId] = "DOSSIER";
  updates["analystDossier"] = {
    analystId: myId,
    targetId: targetId,
    targetName: targetName,
    targetRole: targetRole
  };

  db.ref("rooms/" + currentRoom).update(updates).then(() => {
    const mergedVotes = Object.assign({}, roomData.votes || {}, { [myId]: "DOSSIER" });
    checkAllVotesSubmitted(mergedVotes);
  });
}

function startTallyPhase(votes) {
  if (!roomData || roomData.host !== myId || roomData.phase !== "vote") return;

  const stage = roomData.stage || 1;
  const voteEntries = [];
  const cnt = {};

  Object.entries(votes || {}).forEach(([voterId, targetId]) => {
    const voterPl = roomData.players[voterId];
    const voterName = voterPl ? voterPl.name : "Игрок";
    let targetLabel = "";

    if (targetId === "SKIP") {
      targetLabel = "Пропуск голосования";
      cnt["SKIP"] = (cnt["SKIP"] || 0) + 1;
    } else if (targetId === "DOSSIER") {
      targetLabel = "🕵️ Взял досье (вместо голоса)";
    } else {
      const targetPl = roomData.players[targetId];
      targetLabel = targetPl ? targetPl.name : "Игрок";
      cnt[targetId] = (cnt[targetId] || 0) + 1;
    }

    voteEntries.push({
      voterId: voterId,
      voterName: voterName,
      targetId: targetId,
      targetLabel: targetLabel
    });
  });

  const prevHistory = Array.isArray(roomData.voteHistory)
    ? roomData.voteHistory
    : Object.values(roomData.voteHistory || {});
  const stageVotes = voteEntries
    .filter(e => e.targetId && e.targetId !== "SKIP" && e.targetId !== "DOSSIER")
    .map(e => ({ voterId: e.voterId, targetId: e.targetId }));

  let max = 0;
  let lead = null;
  let tie = false;

  for (const [k, c] of Object.entries(cnt)) {
    if (c > max) {
      max = c;
      lead = k;
      tie = false;
    } else if (c === max) {
      tie = true;
    }
  }

  let outcome = "skip";
  let verdictTitle = "⚖️ Никого не выгнали";
  let verdictDesc = "Голоса разделились или большинство выбрало пропуск.";
  let eliminatedId = null;
  let eliminatedRole = null;

  if (lead && lead !== "SKIP" && !tie) {
    eliminatedId = lead;
    eliminatedRole = getPlayerRole(roomData, lead);
    const kickedPl = roomData.players[lead];
    const kickedName = kickedPl ? kickedPl.name : "Игрок";
    const roleTitle = ROLE_LABELS[eliminatedRole] || "Мирный";

    if (eliminatedRole === "joker") {
      outcome = "joker_win";
      verdictTitle = "🃏 Выгнан " + kickedName + " — это ДЖОКЕР!";
      verdictDesc = "Джокер добился своего изгнания и мгновенно побеждает (+2 очка, +20 XP)!";
    } else if (eliminatedRole === "larper") {
      outcome = "larper_caught";
      verdictTitle = "🎯 Раскрыт " + kickedName + " (" + roleTitle + ")!";
      verdictDesc = "У Ларпера есть «Последний шанс» угадать секретное слово!";
    } else {
      outcome = "civil_kicked";
      verdictTitle = "❌ Выгнан " + kickedName;
      verdictDesc = "Его роль: " + roleTitle + ". Он не был Ларпером!";
    }
  }

  const totalTallyMs = 7200;
  const phaseEnd = Date.now() + totalTallyMs;

  const tallyData = {
    id: "tally_" + stage + "_" + Date.now(),
    totalDurationMs: totalTallyMs,
    entries: voteEntries,
    outcome: outcome,
    verdictTitle: verdictTitle,
    verdictDesc: verdictDesc,
    eliminatedId: eliminatedId,
    eliminatedRole: eliminatedRole
  };

  db.ref("rooms/" + currentRoom).update({
    phase: "tally",
    phaseEnd: phaseEnd,
    tallyData: tallyData,
    voteHistory: prevHistory.concat(stageVotes),
    sysMsg: null
  });
}

function finalizeTallyOutcome() {
  if (!roomData || roomData.host !== myId || roomData.phase !== "tally") return;
  const td = roomData.tallyData;
  if (!td) return;

  const turnMs = getTurnDurationMs();
  const now = Date.now();

  if (td.outcome === "skip") {
    db.ref("rooms/" + currentRoom).update({
      phase: "turns",
      phaseEnd: now + turnMs,
      turnStartedAt: now,
      turnIndex: 0,
      currentRound: 1,
      stage: (roomData.stage || 1) + 1,
      votes: null,
      chat: null,
      tallyData: null,
      sysMsg: "⚖️ Голоса разделились или выбран пропуск — никого не выгнали, игра идёт дальше!"
    });
    return;
  }

  if (td.outcome === "joker_win") {
    const jokerPl = roomData.players[td.eliminatedId];
    const jokerName = jokerPl ? jokerPl.name : "Джокер";
    db.ref("rooms/" + currentRoom + "/players/" + td.eliminatedId + "/alive").set(false);
    finishGame("joker", "🃏 Джокер (" + jokerName + ") спровоцировал своё изгнание на голосовании и победил один (+2 очка)!");
    return;
  }

  if (td.outcome === "larper_caught") {
    db.ref("rooms/" + currentRoom).update({
      phase: "lastchance",
      targetLarperId: td.eliminatedId,
      phaseEnd: now + 25000,
      tallyData: null,
      sysMsg: null
    });
    return;
  }

  const lead = td.eliminatedId;
  const kicked = roomData.players[lead];
  const kickedName = kicked ? kicked.name : "Игрок";
  const roleLabel = ROLE_LABELS[td.eliminatedRole] || "Мирный";

  if (checkBalanceAfterElimination(lead, "❌ Выгнан " + kickedName + " (" + roleLabel + ")!")) {
    db.ref("rooms/" + currentRoom + "/players/" + lead + "/alive").set(false);
    return;
  }

  const nextOrder = (roomData.order || []).filter(id => id !== lead);
  const upd = {};
  upd["players/" + lead + "/alive"] = false;
  upd.order = nextOrder;
  upd.phase = "turns";
  upd.phaseEnd = now + turnMs;
  upd.turnStartedAt = now;
  upd.turnIndex = 0;
  upd.currentRound = 1;
  upd.stage = (roomData.stage || 1) + 1;
  upd.votes = null;
  upd.chat = null;
  upd.tallyData = null;
  upd.sysMsg = "❌ Выгнан " + kickedName + " (" + roleLabel + ")! Игра продолжается.";
  db.ref("rooms/" + currentRoom).update(upd);
}

function eliminateCaughtLarper(caughtId, reasonMsg) {
  if (checkBalanceAfterElimination(caughtId, reasonMsg)) {
    db.ref("rooms/" + currentRoom + "/players/" + caughtId + "/alive").set(false);
    return;
  }

  const nextOrder = (roomData.order || []).filter(id => id !== caughtId);
  const now = Date.now();
  const upd = {};
  upd["players/" + caughtId + "/alive"] = false;
  upd.targetLarperId = null;
  upd.order = nextOrder;
  upd.phase = "turns";
  upd.phaseEnd = now + getTurnDurationMs();
  upd.turnStartedAt = now;
  upd.turnIndex = 0;
  upd.currentRound = 1;
  upd.stage = (roomData.stage || 1) + 1;
  upd.votes = null;
  upd.chat = null;
  upd.tallyData = null;
  upd.sysMsg = reasonMsg + " Но в игре ещё остался Ларпер — продолжаем!";
  db.ref("rooms/" + currentRoom).update(upd);
}

function submitLastChance() {
  if (!roomData || roomData.phase !== "lastchance") return;
  const targetId = roomData.targetLarperId || roomData.larperId;
  if (targetId !== myId) return;

  const guess = normalizeWord(document.getElementById("input-guess").value);
  const secret = normalizeWord(roomData.secretWord);
  if (!guess) return;

  document.getElementById("input-guess").value = "";
  const caughtName = roomData.players[targetId] ? roomData.players[targetId].name : "Ларпер";

  if (guess === secret) {
    triggerHaptic("success");
    finishGame("larper", "Ларпер (" + caughtName + ") был раскрыт, но угадал секретное слово «" + roomData.secretWord + "»!");
  } else {
    triggerHaptic("error");
    playSfx("err");
    eliminateCaughtLarper(targetId, "🎯 Ларпер " + caughtName + " раскрыт и не угадал слово!");
  }
}

function computePlayerTitles(data) {
  const titlesMap = {};
  const pls = Object.values(data.players || {});
  pls.forEach(p => { titlesMap[p.id] = []; });

  const assocs = Object.values(data.associations || {}).filter(a => !a.skipped && a.text);
  const voteHist = Array.isArray(data.voteHistory)
    ? data.voteHistory
    : Object.values(data.voteHistory || {});
  const larpers = getLarpersList(data);

  if (data.winner === "joker" && data.jokerId && titlesMap[data.jokerId] && titlesMap[data.jokerId].length < 2) {
    titlesMap[data.jokerId].push("🤡 Мастер блефа");
  }
  const votesAgainstCount = {};
  voteHist.forEach(v => {
    if (v.targetId) votesAgainstCount[v.targetId] = (votesAgainstCount[v.targetId] || 0) + 1;
  });
  larpers.forEach(lid => {
    const lPl = data.players && data.players[lid];
    if (lPl && lPl.alive && (votesAgainstCount[lid] || 0) === 0 && titlesMap[lid] && titlesMap[lid].length < 2) {
      titlesMap[lid].push("🤡 Мастер блефа");
    }
  });

  const charCount = {};
  assocs.forEach(a => {
    const len = String(a.text || "").trim().length;
    charCount[a.playerId] = (charCount[a.playerId] || 0) + len;
  });
  let maxChars = 0;
  Object.values(charCount).forEach(c => { if (c > maxChars) maxChars = c; });
  if (maxChars > 0) {
    pls.forEach(p => {
      if ((charCount[p.id] || 0) === maxChars && titlesMap[p.id].length < 2) {
        titlesMap[p.id].push("✍️ Писатель");
      }
    });
  }

  const larperHits = {};
  voteHist.forEach(v => {
    if (larpers.includes(v.targetId)) larperHits[v.voterId] = (larperHits[v.voterId] || 0) + 1;
  });
  let maxHits = 0;
  Object.values(larperHits).forEach(h => { if (h > maxHits) maxHits = h; });
  if (maxHits > 0) {
    pls.forEach(p => {
      if ((larperHits[p.id] || 0) === maxHits && titlesMap[p.id].length < 2) {
        titlesMap[p.id].push("🛡️ Герой");
      }
    });
  }

  const timeSum = {};
  const timeCnt = {};
  assocs.forEach(a => {
    if (typeof a.timeSec === "number" && a.timeSec > 0) {
      timeSum[a.playerId] = (timeSum[a.playerId] || 0) + a.timeSec;
      timeCnt[a.playerId] = (timeCnt[a.playerId] || 0) + 1;
    }
  });
  let minAvgSec = Infinity;
  const avgSecMap = {};
  pls.forEach(p => {
    if (timeCnt[p.id] > 0) {
      const avg = timeSum[p.id] / timeCnt[p.id];
      avgSecMap[p.id] = avg;
      if (avg < minAvgSec) minAvgSec = avg;
    }
  });
  if (minAvgSec < Infinity) {
    pls.forEach(p => {
      if (typeof avgSecMap[p.id] === "number" && Math.abs(avgSecMap[p.id] - minAvgSec) < 0.05 && titlesMap[p.id].length < 2) {
        titlesMap[p.id].push("⚡ Молния");
      }
    });
  }

  const aliveWithAssocs = pls.filter(p => p.alive && charCount[p.id] > 0);
  if (aliveWithAssocs.length > 0) {
    let minAvg = Infinity;
    const avgMap = {};
    aliveWithAssocs.forEach(p => {
      const pAssocs = assocs.filter(a => a.playerId === p.id);
      const avg = charCount[p.id] / pAssocs.length;
      avgMap[p.id] = avg;
      if (avg < minAvg) minAvg = avg;
    });
    aliveWithAssocs.forEach(p => {
      if (Math.abs(avgMap[p.id] - minAvg) < 0.001 && titlesMap[p.id].length < 2) {
        titlesMap[p.id].push("🎭 Мистер Загадка");
      }
    });
  }

  return titlesMap;
}

// Завершение матча + начисление очков и XP (+5 участие, +10 победа, +20 соло Джокер, +5 за каждый титул)
function finishGame(winner, winReason) {
  if (!roomData || roomData.phase === "end") return;
  playSfx("win");
  const currentScores = Object.assign({}, roomData.scores || {});
  const pls = Object.values(roomData.players || {});
  const titlesMap = computePlayerTitles(roomData);
  const xpEarnedMap = {};

  pls.forEach(p => {
    const role = getPlayerRole(roomData, p.id);
    let delta = 0;
    let xpGain = 5; // +5 XP за участие до конца

    if (winner === "joker") {
      if (role === "joker") { delta = 2; xpGain += 20; }
    } else if (winner === "larper") {
      if (role === "larper") { delta = 1; xpGain += 10; }
    } else if (winner === "civils") {
      if (isPlayerCivilTeam(roomData, p.id)) { delta = 1; xpGain += 10; }
    }

    const pTitles = titlesMap[p.id] || [];
    xpGain += pTitles.length * 5; // +5 XP за каждый титул

    const prev = typeof currentScores[p.id] === "number" ? currentScores[p.id] : 0;
    currentScores[p.id] = prev + delta;
    xpEarnedMap[p.id] = xpGain;

    // Атомарное начисление XP в профиль игрока
    db.ref("users/" + p.id + "/xp").transaction(cur => (Number(cur) || 0) + xpGain);
  });

  db.ref("rooms/" + currentRoom).update({
    phase: "end",
    winner: winner,
    winReason: winReason,
    scores: currentScores,
    xpEarned: xpEarnedMap,
    tallyData: null,
    sysMsg: null,
    lastActivity: Date.now()
  });
}

function backToLobby() {
  if (roomData && roomData.host === myId) {
    triggerHaptic("light");
    playSfx("click");
    turnHandledKey = "";
    db.ref("rooms/" + currentRoom).update({
      status: "lobby",
      phase: null,
      sysMsg: null,
      chat: null,
      ghostChat: null,
      votes: null,
      voteHistory: null,
      associations: null,
      targetLarperId: null,
      tallyData: null,
      analystDossier: null,
      initialRoster: null,
      turnStartedAt: null,
      xpEarned: null,
      jokerWord: "",
      wordCandidates: null,
      lastActivity: Date.now()
    });
  }
}

function triggerRoleCardFlip(roleKey) {
  if (lastAnimatedRoleKey === roleKey) return;
  lastAnimatedRoleKey = roleKey;
  const wrap = document.getElementById("role-flip-wrap");
  if (!wrap) return;
  wrap.classList.remove("role-flip-anim");
  void wrap.offsetWidth;
  wrap.classList.add("role-flip-anim");
}

function renderState() {
  if (!roomData) return;
  const isHost = (roomData.host === myId);
  const pls = Object.values(roomData.players || {});
  const scores = roomData.scores || {};

  if (roomData.status === "lobby") {
    lastNotifiedTurnKey = "";
    lastAnimatedRoleKey = "";
    turnHandledKey = "";
    showScreen("screen-lobby");

    const settings = roomData.settings || {};
    const isPublic = Boolean(settings.isPublic);
    const maxP = settings.maxPlayers || 10;

    document.getElementById("lobby-vis-badge").textContent = isPublic ? "🌐 Открытая" : "🔒 Приватная";
    document.getElementById("lobby-capacity-badge").textContent = pls.length + " / " + maxP;
    document.getElementById("lobby-code").textContent = roomData.code;
    document.getElementById("players-count").textContent = pls.length;
    document.getElementById("players-max").textContent = maxP;

    let hintTxt = "От 3 игроков (6+ — 2 Ларпера, 9+ — 3 Ларпера)";
    if (pls.length >= 9) hintTxt = "🔥 В комнате 9+ игроков — будет 3 Ларпера!";
    else if (pls.length >= 6) hintTxt = "🔥 В комнате 6+ игроков — будет 2 Ларпера!";
    document.getElementById("lobby-hint-players").textContent = hintTxt;

    document.getElementById("host-settings").classList.toggle("hidden", !isHost);
    document.getElementById("guest-settings").classList.toggle("hidden", isHost);
    document.getElementById("btn-start").classList.toggle("hidden", !isHost);

    const rnd = settings.rounds || 1;
    const top = settings.topic || "games";
    const tTime = Number(settings.turnTime) || 45;

    document.querySelectorAll("#turntime-pills .pill").forEach(e => {
      e.classList.toggle("selected", Number(e.dataset.val) === tTime);
    });
    document.querySelectorAll("#rounds-pills .pill").forEach(e => {
      e.classList.toggle("selected", Number(e.dataset.val) === rnd);
    });
    document.querySelectorAll("#topic-pills .pill").forEach(e => {
      e.classList.toggle("selected", e.dataset.val === top);
    });

    const hasCustom = Boolean(settings.customWords && settings.customWords.split(",").filter(w => w.trim()).length >= 4);
    document.getElementById("guest-settings-info").textContent = (hasCustom ? "✍️ Своя игра" : (TOPIC_NAMES[top] || top)) + " • " + rnd + " круг(а) • " + tTime + "с";

    syncAdvSettingsUI();

    // Список игроков в лобби с рамками, цветами, передачей хоста и киком
    const le = document.getElementById("lobby-players");
    le.innerHTML = "";
    pls.forEach(p => {
      const d = document.createElement("div");
      d.className = "player-item " + (p.nickFrame || "");

      const nameSpan = document.createElement("span");
      nameSpan.className = p.nickColor || "";
      const bdg = p.nickBadge ? (p.nickBadge + " ") : "";
      nameSpan.textContent = bdg + p.name + (p.id === myId ? " (Ты)" : "");
      d.appendChild(nameSpan);

      const rightWrap = document.createElement("div");
      rightWrap.style.cssText = "display:flex; align-items:center; gap:5px;";

      const sc = typeof scores[p.id] === "number" ? scores[p.id] : 0;
      const scBadge = document.createElement("span");
      scBadge.className = "badge badge-score";
      scBadge.textContent = "🏆 " + sc;
      rightWrap.appendChild(scBadge);

      if (p.id === roomData.host) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = "Хост";
        rightWrap.appendChild(badge);
      } else if (isHost) {
        const crownBtn = document.createElement("button");
        crownBtn.className = "btn-crown";
        crownBtn.title = "Передать права хоста";
        crownBtn.textContent = "👑";
        crownBtn.onclick = () => transferHost(p.id);
        rightWrap.appendChild(crownBtn);

        const kickBtn = document.createElement("button");
        kickBtn.className = "btn-kick";
        kickBtn.textContent = "✕";
        kickBtn.onclick = () => kickFromLobby(p.id);
        rightWrap.appendChild(kickBtn);
      }
      d.appendChild(rightWrap);
      le.appendChild(d);
    });

    // Рендер чата лобби (15 / 30 сообщений)
    document.getElementById("lobby-chat-limit-badge").textContent = isPublic ? "до 30 сообщ." : "до 15 сообщ.";
    const lcBox = document.getElementById("lobby-chat-feed");
    const lcMsgs = Object.values(roomData.lobbyChat || {});
    lcBox.innerHTML = "";
    if (!lcMsgs.length) {
      const emp = document.createElement("div");
      emp.className = "sub";
      emp.textContent = "Поболтайте, пока собирается комната...";
      lcBox.appendChild(emp);
    } else {
      lcMsgs.forEach(m => {
        const line = document.createElement("div");
        line.className = "chat-line" + (m.vip ? " vip-msg" : "");
        const st = document.createElement("strong");
        if (m.color) st.className = m.color;
        st.textContent = (m.vip ? "👑 " : "") + m.name + ": ";
        line.appendChild(st);
        line.appendChild(document.createTextNode(m.text));
        lcBox.appendChild(line);
      });
      lcBox.scrollTop = lcBox.scrollHeight;
    }
    return;
  }

  showScreen("screen-game");
  const me = roomData.players[myId];
  const isAlive = Boolean(me && me.alive);
  const myRole = getPlayerRole(roomData, myId);
  const isLarper = (myRole === "larper");
  const isLeader = (myRole === "leader");
  const isJoker = (myRole === "joker");
  const isAnalyst = (myRole === "analyst");
  const larpers = getLarpersList(roomData);
  const order = roomData.order || [];
  const myIdx = order.indexOf(myId);
  const ph = roomData.phase;
  const stage = roomData.stage || 1;

  const aliveCount = pls.filter(p => p.alive).length;
  const totalCount = pls.length;
  document.getElementById("roster-info").textContent = "Состав: " + (roomData.initialRoster || "—");
  document.getElementById("alive-counter").textContent = "В живых: " + aliveCount + " / " + totalCount;

  const ghostCard = document.getElementById("ghost-chat-card");
  if (!isAlive && ph !== "end") {
    ghostCard.classList.remove("hidden");
    renderGhostChat();
  } else {
    ghostCard.classList.add("hidden");
  }

  triggerRoleCardFlip(myRole + "_" + (ph === "choose" ? "choose" : "play"));

  const sm = document.getElementById("system-banner");
  sm.classList.toggle("hidden", !roomData.sysMsg);
  if (roomData.sysMsg) sm.textContent = roomData.sysMsg;

  const rc = document.getElementById("role-card");
  const rb = document.getElementById("role-badge");
  const allyBox = document.getElementById("larper-ally-box");
  const dossierBox = document.getElementById("analyst-dossier-box");

  allyBox.classList.add("hidden");
  dossierBox.classList.add("hidden");

  if (isLarper) {
    rc.className = "role-box role-larper";
    rb.className = "badge badge-larper";
    rb.textContent = "🎭 ТЫ — ЛАРПЕР";
  } else if (isLeader) {
    rc.className = "role-box role-leader";
    rb.className = "badge badge-leader";
    rb.textContent = "🎯 ТЫ — ВЕДУЩИЙ (Мирный)";
  } else if (isJoker) {
    rc.className = "role-box role-joker";
    rb.className = "badge badge-joker";
    rb.textContent = "🃏 ТЫ — ДЖОКЕР (3-я сторона)";
  } else if (isAnalyst) {
    rc.className = "role-box role-analyst";
    rb.className = "badge badge-analyst";
    rb.textContent = "🕵️ ТЫ — АНАЛИТИК (Мирный)";
  } else {
    rc.className = "role-box role-civil";
    rb.className = "badge badge-civil";
    rb.textContent = "🛡️ МИРНЫЙ ИГРОК";
  }

  document.getElementById("order-badge").textContent = !isAlive
    ? "💀 Выбыл"
    : (myIdx >= 0 ? "Ты " + (myIdx + 1) + "-й в очереди" : "Наблюдатель");

  if (ph === "choose") {
    if (isLeader) {
      document.getElementById("secret-word-box").textContent = "Выбери слово ниже 👇";
      document.getElementById("role-memo").textContent = "Ты Ведущий в команде Мирных. Нажми на одно из 4 слов — оно станет секретным для всех Мирных.";
    } else if (isLarper) {
      document.getElementById("secret-word-box").textContent = "Ведущий выбирает слово...";
      document.getElementById("role-memo").textContent = "Ждём выбор Ведущего. Если ты 1-й в очереди, после выбора получишь подсказку.";
    } else if (isJoker) {
      document.getElementById("secret-word-box").textContent = "Твоё слово: " + (roomData.jokerWord || "...");
      document.getElementById("role-memo").textContent = "Ты Джокер! Твоё слово из другой темы. Сделай так, чтобы тебя выгнали на голосовании — тогда ты мгновенно победишь (+2 очка, +20 XP)!";
    } else {
      document.getElementById("secret-word-box").textContent = "Ведущий выбирает слово...";
      document.getElementById("role-memo").textContent = isAnalyst
        ? "Ждём выбор Ведущего. На 1-м голосовании ты сможешь взять досье на любого игрока вместо голоса."
        : "Ждём, пока Ведущий выберет секретное слово для вашей команды.";
    }
  } else if (isLarper) {
    document.getElementById("secret-word-box").textContent = (myIdx === 0)
      ? "Подсказка: " + roomData.larperHint
      : "Подсказки нет (ты не 1-й в очереди)";

    const allies = larpers.filter(id => id !== myId).map(id => roomData.players[id] ? roomData.players[id].name : "Игрок");
    if (allies.length > 0) {
      allyBox.textContent = "🤝 Союзники-Ларперы: " + allies.join(", ");
      allyBox.classList.remove("hidden");
    }
    document.getElementById("role-memo").textContent = "Притворись своим и не спались. Пиши общие ассоциации, вычисляй слово по чужим ответам и выживи на голосовании.";
  } else if (isJoker) {
    document.getElementById("secret-word-box").textContent = "Твоё слово: " + (roomData.jokerWord || "—");
    document.getElementById("role-memo").textContent = "У тебя слово из другой темы! Вызывай подозрения аккуратно: если тебя выгонят на голосовании — ты сразу выиграешь (+2 очка, +20 XP).";
  } else {
    document.getElementById("secret-word-box").textContent = roomData.secretWord;
    if (isAnalyst) {
      const dossier = roomData.analystDossier;
      const targetAlive = dossier && dossier.targetId && roomData.players[dossier.targetId] && roomData.players[dossier.targetId].alive;
      if (dossier && dossier.targetId && stage >= 2) {
        const revealedLabel = ROLE_LABELS[dossier.targetRole] || "Мирный";
        dossierBox.textContent = "📁 Досье: " + dossier.targetName + " — " + revealedLabel;
        dossierBox.classList.remove("hidden");
      }
      document.getElementById("role-memo").textContent = stage === 1
        ? "Ты играешь за Мирных. На 1-м голосовании можешь проголосовать обычно или нажать «🎯 Взять досье» вместо голоса."
        : (targetAlive
          ? "Досье открыто выше! Но во 2-м раунде ты не можешь голосовать."
          : "Вычисли Ларпера. Пиши ассоциации так, чтобы свои поняли, а Ларпер не угадал слово.");
    } else {
      document.getElementById("role-memo").textContent = isLeader
        ? "Ты выбрал это слово и играешь за Мирных. Вычисли Ларпера и не спали слово напрямую!"
        : "Вычисли Ларпера. Пиши ассоциации к слову так, чтобы свои поняли, что ты в теме, но Ларпер не угадал слово.";
    }
  }

  ["phase-choose", "phase-intro", "phase-turns", "phase-vote", "phase-tally", "phase-lastchance", "screen-end"].forEach(i => {
    document.getElementById(i).classList.add("hidden");
  });

  const pnames = {
    choose: "Выбор слова",
    intro: "Подготовка",
    turns: "Этап " + stage + " • Круг " + (roomData.currentRound || 1),
    review: "Читаем ленту",
    vote: "Обсуждение и голосование",
    tally: "Подсчёт голосов",
    lastchance: "Последний шанс",
    end: "Финал"
  };
  document.getElementById("phase-label").textContent = pnames[ph] || "Игра";
  setupTimer(isHost);

  if (ph === "choose") {
    document.getElementById("phase-choose").classList.remove("hidden");
    const optsBox = document.getElementById("choose-options");
    optsBox.innerHTML = "";

    if (isLeader) {
      const turnKey = "choose_" + stage;
      if (lastNotifiedTurnKey !== turnKey) {
        lastNotifiedTurnKey = turnKey;
        triggerHaptic("warning");
        playSfx("turn");
      }
      document.getElementById("choose-desc").textContent = "У тебя 20 секунд, чтобы выбрать 1 из 4 слов:";
      const list = Array.isArray(roomData.wordCandidates)
        ? roomData.wordCandidates
        : Object.values(roomData.wordCandidates || {});
      list.forEach((item, idx) => {
        const b = document.createElement("div");
        b.className = "choice-btn";
        b.textContent = item.word;
        b.onclick = () => chooseWord(idx);
        optsBox.appendChild(b);
      });
    } else {
      document.getElementById("choose-desc").textContent = "⏳ Ждём, пока Ведущий выберет слово из 4 вариантов...";
    }
  } else if (ph === "intro") {
    document.getElementById("phase-intro").classList.remove("hidden");
    document.getElementById("btn-skip-intro").classList.toggle("hidden", !isHost);
  } else if (ph === "turns" || ph === "review") {
    document.getElementById("phase-turns").classList.remove("hidden");
    if (ph === "review") {
      document.getElementById("turn-who").textContent = "👀 Все ответили! Читаем ленту перед голосованием...";
      document.getElementById("my-turn-controls").classList.add("hidden");
    } else {
      const aid = order[roomData.turnIndex || 0];
      const ap = roomData.players[aid];
      const myTurn = (aid === myId && isAlive);
      if (myTurn) {
        const turnKey = "turn_" + stage + "_" + (roomData.currentRound || 1) + "_" + (roomData.turnIndex || 0);
        if (lastNotifiedTurnKey !== turnKey) {
          lastNotifiedTurnKey = turnKey;
          triggerHaptic("warning");
          playSfx("turn");
        }
      }
      document.getElementById("turn-who").textContent = myTurn
        ? "🟢 Твой ход! Введи ассоциацию:"
        : "⏳ Сейчас ходит: " + (ap ? ap.name : "...");
      document.getElementById("my-turn-controls").classList.toggle("hidden", !myTurn);
    }
    renderFeed();
  } else if (ph === "vote") {
    document.getElementById("phase-vote").classList.remove("hidden");
    const blockedAnalyst = isAnalystBlockedFromVoting(roomData, myId);
    document.getElementById("quick-chat-templates").classList.toggle("hidden", !isAlive);
    document.getElementById("chat-controls").classList.toggle("hidden", !isAlive);
    document.getElementById("btn-skip-vote").classList.toggle("hidden", !isAlive || blockedAnalyst);

    const aBanner = document.getElementById("analyst-vote-banner");
    if (isAnalyst && isAlive && stage === 1) {
      aBanner.textContent = "🕵️ Способность Аналитика: ты можешь проголосовать обычно ИЛИ нажать «🎯 Взять досье» на игрока вместо голоса, чтобы узнать его роль во 2-м этапе.";
      aBanner.classList.remove("hidden");
    } else if (blockedAnalyst && isAlive) {
      aBanner.textContent = "🕵️ В 1-м раунде ты взял досье — на этом голосовании ты не можешь голосовать.";
      aBanner.classList.remove("hidden");
    } else {
      aBanner.classList.add("hidden");
    }

    renderChat();
    renderVotes(isAlive, blockedAnalyst);
  } else if (ph === "tally") {
    document.getElementById("phase-tally").classList.remove("hidden");
    renderTallyScreen();
  } else if (ph === "lastchance") {
    document.getElementById("phase-lastchance").classList.remove("hidden");
    const targetId = roomData.targetLarperId || roomData.larperId;
    const isTarget = (targetId === myId);
    const ln = roomData.players[targetId] ? roomData.players[targetId].name : "Ларпер";
    document.getElementById("lastchance-desc").textContent = isTarget
      ? "Тебя раскрыли! У тебя 1 попытка угадать секретное слово:"
      : "Ларпер (" + ln + ") раскрыт! Ждём его попытку угадать слово...";
    document.getElementById("lastchance-controls").classList.toggle("hidden", !isTarget);
  } else if (ph === "end") {
    document.getElementById("screen-end").classList.remove("hidden");
    const w = roomData.winner;
    if (w === "civils") document.getElementById("end-title").textContent = "🛡️ Победа Мирных!";
    else if (w === "joker") document.getElementById("end-title").textContent = "🃏 Победа Джокера!";
    else document.getElementById("end-title").textContent = "🎭 Победа Ларперов!";

    document.getElementById("end-desc").textContent = roomData.winReason || "";

    const larperNames = larpers.map(id => roomData.players[id] ? roomData.players[id].name : "Игрок").join(", ");
    const leaderPl = roomData.players[roomData.leaderId];
    const jokerPl = roomData.jokerId ? roomData.players[roomData.jokerId] : null;
    const analystPl = roomData.analystId ? roomData.players[roomData.analystId] : null;
    const labelRole = larpers.length > 1 ? "Ларперами были:" : "Ларпером был:";

    const revBox = document.getElementById("end-reveal");
    revBox.innerHTML = "";
    const d1 = document.createElement("div");
    d1.style.cssText = "font-size:13px;color:var(--hint)";
    d1.textContent = "Секретное слово:";
    const d2 = document.createElement("div");
    d2.style.cssText = "font-size:20px;font-weight:800;margin:4px 0 8px";
    d2.textContent = roomData.secretWord || "—";
    const d3 = document.createElement("div");
    d3.style.cssText = "font-size:13px;color:var(--hint)";
    d3.textContent = labelRole + " ";
    const st1 = document.createElement("strong");
    st1.style.color = "#ff6b6b";
    st1.textContent = larperNames;
    d3.appendChild(st1);
    revBox.appendChild(d1);
    revBox.appendChild(d2);
    revBox.appendChild(d3);

    if (leaderPl) {
      const d4 = document.createElement("div");
      d4.style.cssText = "font-size:12px;color:var(--hint);margin-top:4px";
      d4.textContent = "Ведущий: ";
      const st2 = document.createElement("strong");
      st2.style.color = "#c792ea";
      st2.textContent = leaderPl.name;
      d4.appendChild(st2);
      revBox.appendChild(d4);
    }

    if (jokerPl) {
      const d5 = document.createElement("div");
      d5.style.cssText = "font-size:12px;color:var(--hint);margin-top:4px";
      d5.textContent = "🃏 Джокер: ";
      const st3 = document.createElement("strong");
      st3.style.color = "#ffb74d";
      st3.textContent = jokerPl.name + " (слово: " + (roomData.jokerWord || "—") + ")";
      d5.appendChild(st3);
      revBox.appendChild(d5);
    }

    if (analystPl) {
      const d6 = document.createElement("div");
      d6.style.cssText = "font-size:12px;color:var(--hint);margin-top:4px";
      d6.textContent = "🕵️ Аналитик: ";
      const st4 = document.createElement("strong");
      st4.style.color = "#48cae4";
      st4.textContent = analystPl.name;
      d6.appendChild(st4);
      revBox.appendChild(d6);
    }

    const titlesMap = computePlayerTitles(roomData);
    const xpMap = roomData.xpEarned || {};
    const sb = document.getElementById("end-scoreboard");
    sb.innerHTML = "";
    const sbTitle = document.createElement("div");
    sbTitle.style.cssText = "font-size:13px; font-weight:700; color:var(--hint); margin-bottom:2px;";
    sbTitle.textContent = "🏆 Очки, опыт (XP) и титулы матча:";
    sb.appendChild(sbTitle);

    const sortedPls = [...pls].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    sortedPls.forEach(p => {
      const row = document.createElement("div");
      row.className = "player-item " + (p.nickFrame || "");
      row.style.alignItems = "flex-start";

      const leftCol = document.createElement("div");
      const role = getPlayerRole(roomData, p.id);
      let delta = 0;
      if (roomData.winner === "joker" && role === "joker") delta = 2;
      else if (roomData.winner === "larper" && role === "larper") delta = 1;
      else if (roomData.winner === "civils" && isPlayerCivilTeam(roomData, p.id)) delta = 1;

      const xpGained = xpMap[p.id] || 0;
      const nameLine = document.createElement("div");
      nameLine.className = p.nickColor || "";
      nameLine.style.fontWeight = "600";
      nameLine.textContent = (p.nickBadge ? p.nickBadge + " " : "") + p.name + (delta > 0 ? " (+" + delta + ")" : "") + (xpGained > 0 ? " • +" + xpGained + " XP" : "");
      leftCol.appendChild(nameLine);

      const pTitles = titlesMap[p.id] || [];
      if (pTitles.length > 0) {
        const titlesWrap = document.createElement("div");
        pTitles.forEach(t => {
          const tp = document.createElement("span");
          tp.className = "title-pill";
          tp.textContent = t;
          titlesWrap.appendChild(tp);
        });
        leftCol.appendChild(titlesWrap);
      }

      const right = document.createElement("span");
      right.className = "badge badge-score";
      right.textContent = "🏆 " + (scores[p.id] || 0);

      row.appendChild(leftCol);
      row.appendChild(right);
      sb.appendChild(row);
    });

    document.getElementById("btn-restart").classList.toggle("hidden", !isHost);
  }
}

function renderTallyScreen() {
  const td = roomData.tallyData;
  if (!td) return;

  const stepVotes = document.getElementById("tally-step-votes");
  const stepVerdict = document.getElementById("tally-step-verdict");
  const listEl = document.getElementById("tally-votes-list");
  const verdictBox = document.getElementById("tally-verdict-box");

  listEl.innerHTML = "";
  const entries = Array.isArray(td.entries) ? td.entries : Object.values(td.entries || {});
  if (!entries.length) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Никто не успел проголосовать";
    listEl.appendChild(empty);
  } else {
    entries.forEach(item => {
      const row = document.createElement("div");
      row.className = "player-item";
      const s1 = document.createElement("span");
      s1.style.fontWeight = "700";
      s1.textContent = item.voterName;
      const s2 = document.createElement("span");
      s2.style.color = "var(--hint)";
      s2.textContent = "→ " + item.targetLabel;
      row.appendChild(s1);
      row.appendChild(s2);
      listEl.appendChild(row);
    });
  }

  verdictBox.innerHTML = "";
  const vTitle = document.createElement("div");
  vTitle.style.cssText = "font-size:17px; font-weight:800; margin-bottom:6px;";
  vTitle.textContent = td.verdictTitle || "Итог";
  const vDesc = document.createElement("div");
  vDesc.style.cssText = "font-size:13px; color:var(--hint); line-height:1.4;";
  vDesc.textContent = td.verdictDesc || "";
  verdictBox.appendChild(vTitle);
  verdictBox.appendChild(vDesc);

  const totalMs = td.totalDurationMs || 7200;
  const remainingMs = Math.max(0, (roomData.phaseEnd || 0) - Date.now());
  const elapsedMs = totalMs - remainingMs;

  stepVotes.className = "tally-step-box tally-step-visible";
  if (elapsedMs >= 3500) {
    stepVerdict.className = "tally-step-box tally-step-visible";
  } else {
    stepVerdict.className = "tally-step-box tally-step-hidden";
  }
}

function renderFeed() {
  const fe = document.getElementById("assoc-feed");
  const arr = Object.values(roomData.associations || {});
  if (!arr.length) {
    fe.innerHTML = "";
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Пока пусто...";
    fe.appendChild(empty);
    return;
  }
  const myReacts = getMyAvailableReactions();
  fe.innerHTML = "";
  arr.forEach(it => {
    const d = document.createElement("div");
    d.className = "feed-msg";

    const head = document.createElement("div");
    head.className = "feed-head";
    const s1 = document.createElement("span");
    if (it.playerColor) s1.className = it.playerColor;
    s1.textContent = (it.playerBadge ? it.playerBadge + " " : "") + it.playerName;
    const s2 = document.createElement("span");
    s2.textContent = "Этап " + (it.stage || 1) + " • Круг " + it.round;
    head.appendChild(s1);
    head.appendChild(s2);

    const body = document.createElement("div");
    body.className = "feed-text" + (it.skipped ? " feed-skipped" : "");
    body.textContent = it.text;

    const reacts = document.createElement("div");
    reacts.className = "reactions";

    // Собираем базовые + VIP-реакции, которые уже поставлены на сообщение
    const allEmojis = [...myReacts];
    if (it.reactions) {
      Object.keys(it.reactions).forEach(k => {
        if (!allEmojis.includes(k) && Object.keys(it.reactions[k] || {}).length > 0) {
          allEmojis.push(k);
        }
      });
    }

    allEmojis.forEach(e => {
      const u = (it.reactions && it.reactions[e]) ? Object.keys(it.reactions[e]) : [];
      const btn = document.createElement("button");
      const isVipEm = !BASE_REACTIONS.includes(e);
      btn.className = "react-btn" + (u.includes(myId) ? " active" : "") + (isVipEm ? " vip-react" : "");
      btn.textContent = e + (u.length ? " " + u.length : "");
      btn.onclick = () => toggleReaction(it.id, e);
      reacts.appendChild(btn);
    });

    d.appendChild(head);
    d.appendChild(body);
    d.appendChild(reacts);
    fe.appendChild(d);
  });
}

function renderChat() {
  const b = document.getElementById("chat-feed");
  const ms = Object.values(roomData.chat || {});
  b.innerHTML = "";
  if (!ms.length) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Обсудите, кто пишет странные ассоциации...";
    b.appendChild(empty);
    return;
  }
  ms.forEach(m => {
    const d = document.createElement("div");
    d.className = "chat-line" + (m.vip ? " vip-msg" : "");
    const st = document.createElement("strong");
    if (m.color) st.className = m.color;
    st.textContent = (m.vip ? "👑 " : "") + m.name + ": ";
    d.appendChild(st);
    d.appendChild(document.createTextNode(m.text));
    b.appendChild(d);
  });
  b.scrollTop = b.scrollHeight;
}

function renderGhostChat() {
  const b = document.getElementById("ghost-chat-feed");
  if (!b) return;
  const ms = Object.values(roomData.ghostChat || {});
  b.innerHTML = "";
  if (!ms.length) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Здесь общаются выбывшие игроки...";
    b.appendChild(empty);
    return;
  }
  ms.forEach(m => {
    const d = document.createElement("div");
    d.className = "ghost-line";
    const st = document.createElement("strong");
    st.style.color = "#c084fc";
    st.textContent = "👻 " + m.name + ": ";
    d.appendChild(st);
    d.appendChild(document.createTextNode(m.text));
    b.appendChild(d);
  });
  b.scrollTop = b.scrollHeight;
}

function renderVotes(isAlive, blockedAnalyst) {
  const vl = document.getElementById("vote-list");
  const pls = Object.values(roomData.players || {});
  const votes = roomData.votes || {};
  const mv = votes[myId];
  const isAnalystStage1 = (getPlayerRole(roomData, myId) === "analyst") && ((roomData.stage || 1) === 1) && isAlive;
  const dossierTargetId = (roomData.analystDossier && roomData.analystDossier.targetId) || null;

  vl.innerHTML = "";
  pls.forEach(p => {
    const wrap = document.createElement("div");
    wrap.style.marginBottom = "7px";

    const b = document.createElement("button");
    b.className = "btn-sec vote-btn";
    const left = document.createElement("span");
    const right = document.createElement("span");
    const hasVoted = Boolean(votes[p.id]);

    if (!p.alive) {
      b.disabled = true;
      left.className = "player-dead";
      left.textContent = p.name;
      right.textContent = "💀 Выбыл";
    } else if (p.id === myId || !isAlive || blockedAnalyst) {
      b.disabled = true;
      left.textContent = (hasVoted ? "✅ " : "⏳ ") + p.name;
      right.textContent = (p.id === myId ? "Это ты" : (isAnalystBlockedFromVoting(roomData, p.id) ? "🕵️ Досье" : ""));
    } else {
      if (mv === p.id) b.style.borderColor = "var(--btn)";
      left.textContent = (hasVoted ? "✅ " : "⏳ ") + p.name;
      right.textContent = (mv === p.id ? "🎯 Твой голос" : "Выбрать");
      b.onclick = () => castVote(p.id);
    }
    b.appendChild(left);
    b.appendChild(right);
    wrap.appendChild(b);

    if (isAnalystStage1 && p.alive && p.id !== myId) {
      const dBtn = document.createElement("button");
      const isPickedDossier = (mv === "DOSSIER" && dossierTargetId === p.id);
      dBtn.className = "btn-dossier" + (isPickedDossier ? " active" : "");
      dBtn.textContent = isPickedDossier ? "✅ Досье взято на " + p.name : "🎯 Взять досье на " + p.name;
      dBtn.onclick = () => takeAnalystDossier(p.id);
      wrap.appendChild(dBtn);
    }

    vl.appendChild(wrap);
  });

  document.getElementById("btn-skip-vote").style.borderColor = (mv === "SKIP") ? "var(--btn)" : "var(--border)";
  const eligibleCnt = pls.filter(p => p.alive && !isAnalystBlockedFromVoting(roomData, p.id)).length;
  const votedCnt = pls.filter(p => p.alive && !isAnalystBlockedFromVoting(roomData, p.id) && Boolean(votes[p.id])).length;
  document.getElementById("vote-status").textContent = "Проголосовало: " + votedCnt + " из " + eligibleCnt;
}

function setupTimer(isHost) {
  if (timerInterval) clearInterval(timerInterval);
  const dp = document.getElementById("timer-display");
  if (!roomData || roomData.phase === "end" || !roomData.phaseEnd) {
    dp.textContent = "—";
    return;
  }

  const tick = () => {
    if (!roomData) return;
    const left = Math.max(0, Math.ceil((roomData.phaseEnd - Date.now()) / 1000));
    dp.textContent = left + "с";

    if (left <= 5 && left > 0 && roomData.phase === "turns") {
      playSfx("tick");
    }

    if (roomData.phase === "tally") {
      renderTallyScreen();
    }

    if (left <= 0 && isHost) {
      clearInterval(timerInterval);
      if (roomData.phase === "choose") {
        chooseWord(0);
      } else if (roomData.phase === "intro") {
        forceNextPhase();
      } else if (roomData.phase === "turns") {
        handleTurnTimeout((roomData.order || [])[roomData.turnIndex || 0]);
      } else if (roomData.phase === "review") {
        startVotePhase();
      } else if (roomData.phase === "vote") {
        startTallyPhase(roomData.votes || {});
      } else if (roomData.phase === "tally") {
        finalizeTallyOutcome();
      } else if (roomData.phase === "lastchance") {
        const targetId = roomData.targetLarperId || roomData.larperId;
        const caughtName = roomData.players[targetId] ? roomData.players[targetId].name : "Ларпер";
        eliminateCaughtLarper(targetId, "⏰ Время вышло — Ларпер (" + caughtName + ") не успел угадать слово!");
      }
    }
  };

  tick();
  timerInterval = setInterval(tick, 500);
}


