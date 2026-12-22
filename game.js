
const firebaseConfig = {
  databaseURL: "https://larper-3c5e1-default-rtdb.firebaseio.com/"
};
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
if (tg) {
  tg.ready();
  tg.expand();
}

const ADMIN_ID = "tg_5334002062";
const BOT_USERNAME = "Larper_play_bot";
const ADSGRAM_BLOCK_ID = "67146";
const STARS_WORKER_URL = "https://larper.elisejfrolin.workers.dev";

let myId = "";
if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
  myId = "tg_" + tg.initDataUnsafe.user.id;
} else {
  myId = localStorage.getItem("larper_uid");
  if (!myId) {
    myId = "guest_" + Math.random().toString(36).substring(2, 9);
    localStorage.setItem("larper_uid", myId);
  }
}

const isAdmin = myId === ADMIN_ID;

const LEVEL_THRESHOLDS = [0, 100, 250, 500, 750, 1000, 1300, 1500, 2000, 2500, 3000];
const LEVEL_NAMES = [
  "Новичок",
  "Наблюдатель",
  "Интуиция",
  "Мастер блефа",
  "Детектив",
  "Гроссмейстер",
  "Стратег",
  "Теневой агент",
  "Оракул",
  "Властелин масок",
  "Легенда Ларпера"
];

let userProfile = {
  xp: 0,
  vipUntil: 0,
  banned: false,
  lastBonusAt: 0,
  tempFrameUntil: 0,
  levelChoices: {},
  activeColor: "",
  activeFrame: "",
  activeText: "",
  activeBadge: ""
};

let currentRoom = null;
let roomRef = null;
let roomData = null;
let timerInterval = null;
let openRoomsInterval = null;
let lastPhaseKey = "";
let lastTurnKey = "";
let lastRoleRevealKey = "";
let lastTallyRevealKey = "";
let tallyRevealTimer = null;

let soundEnabled = localStorage.getItem("larper_sound") !== "0";
let hapticEnabled = localStorage.getItem("larper_haptic") !== "0";
let nyThemeEnabled = localStorage.getItem("larper_ny") !== "0";
let audioCtx = null;

function applyNewYearTheme() {
  document.body.classList.toggle("theme-newyear", nyThemeEnabled);
  const snowLayer = document.getElementById("snow-layer");
  if (snowLayer) snowLayer.classList.toggle("hidden", !nyThemeEnabled);
}

function getLevelFromXp(xp) {
  const val = Number(xp) || 0;
  let lvl = 0;
  for (let i = 1; i < LEVEL_THRESHOLDS.length; i++) {
    if (val >= LEVEL_THRESHOLDS[i]) lvl = i;
  }
  return lvl;
}

function isUserVip() {
  if (isAdmin) return true;
  return (Number(userProfile.vipUntil) || 0) > Date.now();
}

function hasTempFrame() {
  return (Number(userProfile.tempFrameUntil) || 0) > Date.now();
}

function applyUserTextTheme() {
  const classesToRemove = [];
  document.body.classList.forEach(cls => {
    if (cls.startsWith("text-lvl-") || cls.startsWith("text-vip-")) {
      classesToRemove.push(cls);
    }
  });
  classesToRemove.forEach(cls => document.body.classList.remove(cls));
  if (userProfile.activeText) {
    document.body.classList.add(userProfile.activeText);
  }
}

function triggerHaptic(type) {
  if (!hapticEnabled || !tg || !tg.HapticFeedback) return;
  try {
    if (type === "light") tg.HapticFeedback.impactOccurred("light");
    else if (type === "medium") tg.HapticFeedback.impactOccurred("medium");
    else if (type === "success") tg.HapticFeedback.notificationOccurred("success");
    else if (type === "warning") tg.HapticFeedback.notificationOccurred("warning");
    else if (type === "error") tg.HapticFeedback.notificationOccurred("error");
  } catch (e) {}
}

function playSfx(kind) {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") audioCtx.resume();

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (kind === "click") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.06);
    } else if (kind === "turn") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.11);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (kind === "vote") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(349.23, now + 0.14);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (kind === "win") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.12);
      osc.frequency.setValueAtTime(783.99, now + 0.24);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    }
  } catch (e) {}
}

function initSettingsUI() {
  const chkNy = document.getElementById("chk-newyear");
  const chkS = document.getElementById("chk-sound");
  const chkH = document.getElementById("chk-haptic");
  if (chkNy) chkNy.checked = nyThemeEnabled;
  if (chkS) chkS.checked = soundEnabled;
  if (chkH) chkH.checked = hapticEnabled;
  applyNewYearTheme();
}

function toggleNewYear(val) {
  nyThemeEnabled = val;
  localStorage.setItem("larper_ny", val ? "1" : "0");
  applyNewYearTheme();
  triggerHaptic("light");
}

function toggleSound(val) {
  soundEnabled = val;
  localStorage.setItem("larper_sound", val ? "1" : "0");
  if (val) playSfx("click");
}

function toggleHaptic(val) {
  hapticEnabled = val;
  localStorage.setItem("larper_haptic", val ? "1" : "0");
  if (val) triggerHaptic("medium");
}

function openModal(id) {
  triggerHaptic("light");
  playSfx("click");
  document.getElementById(id).classList.remove("hidden");
}

function closeModal(id) {
  triggerHaptic("light");
  document.getElementById(id).classList.add("hidden");
}

function closeModalOnBg(e, id) {
  if (e.target.id === id) closeModal(id);
}

function openRules() { openModal("modal-rules"); }
function openSettings() { openModal("modal-settings"); }
function openProfile() { renderProfileModal(); openModal("modal-profile"); }

function openVipShop() {
  openModal("modal-vip-shop");
}

async function buyVipStars(plan) {
  triggerHaptic("medium");
  playSfx("click");
  if (!tg || !tg.openInvoice) {
    alert("Оплата Telegram Stars доступна только при запуске игры внутри Telegram!");
    return;
  }
  try {
    const resp = await fetch(STARS_WORKER_URL + "/create-invoice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: myId, plan: plan })
    });
    const data = await resp.json();
    if (!data.ok || !data.invoiceLink) {
      alert("Не удалось создать счёт. Проверь подключение воркера и токена бота!");
      return;
    }
    tg.openInvoice(data.invoiceLink, (status) => {
      if (status === "paid") {
        triggerHaptic("success");
        playSfx("win");
        closeModal("modal-vip-shop");
        alert("🎉 Оплата прошла! Статус VIP активирован!");
      }
    });
  } catch (e) {
    alert("Ошибка соединения с сервером оплаты. Попробуй через пару секунд.");
  }
}

function initUser() {
  initSettingsUI();
  const savedNick = localStorage.getItem("larper_nick");
  if (savedNick) {
    document.getElementById("nickname").value = savedNick;
  } else if (tg && tg.initDataUnsafe && tg.initDataUnsafe.user) {
    document.getElementById("nickname").value = tg.initDataUnsafe.user.first_name.slice(0, 16);
  }

  if (isAdmin) {
    document.getElementById("btn-admin-open").classList.remove("hidden");
  }

  db.ref("global/announce").on("value", snap => {
    const msg = snap.val();
    const box = document.getElementById("global-announce");
    if (msg && String(msg).trim()) {
      box.textContent = "📢 " + msg;
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
    }
  });

  db.ref("users/" + myId).on("value", snap => {
    const val = snap.val() || {};
    userProfile = {
      xp: Number(val.xp) || 0,
      vipUntil: Number(val.vipUntil) || 0,
      banned: Boolean(val.banned),
      lastBonusAt: Number(val.lastBonusAt) || 0,
      tempFrameUntil: Number(val.tempFrameUntil) || 0,
      levelChoices: val.levelChoices || {},
      activeColor: val.activeColor || "",
      activeFrame: val.activeFrame || "",
      activeText: val.activeText || "",
      activeBadge: val.activeBadge || ""
    };

    const vipActive = isUserVip();
    const tempFrameOk = hasTempFrame();

    if (!vipActive) {
      const updates = {};
      if (userProfile.activeColor.startsWith("nick-vip-")) updates.activeColor = "";
      if (userProfile.activeFrame.startsWith("frame-vip-") && !(tempFrameOk && userProfile.activeFrame === "frame-vip-neon")) {
        updates.activeFrame = "";
      }
      if (userProfile.activeText.startsWith("text-vip-")) updates.activeText = "";
      if (Object.keys(updates).length > 0) {
        db.ref("users/" + myId).update(updates);
      }
    }

    if (getLevelFromXp(userProfile.xp) < 10 && userProfile.activeBadge) {
      db.ref("users/" + myId).update({ activeBadge: "" });
    }

    applyUserTextTheme();

    const vipCreateBtn = document.getElementById("btn-create-vip");
    if (vipCreateBtn) {
      vipCreateBtn.classList.toggle("hidden", !vipActive);
    }

    if (userProfile.banned && !isAdmin) {
      document.body.innerHTML = "<div style='padding:40px 20px; text-align:center; color:#ff6b6b; font-family:sans-serif;'><h2>🚫 Доступ ограничен</h2><p style='margin-top:10px; color:#aaa;'>Ваш аккаунт заблокирован администратором игры.</p></div>";
      return;
    }

    if (!document.getElementById("modal-profile").classList.contains("hidden")) {
      renderProfileModal();
    }
  });

  const nickNow = getNick();
  db.ref("users/" + myId).update({
    nick: nickNow,
    lastSeen: Date.now()
  });

  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) {
    const startCode = String(tg.initDataUnsafe.start_param).trim();
    if (/^\d{4}$/.test(startCode)) {
      document.getElementById("room-code-input").value = startCode;
      setTimeout(() => joinRoom(startCode), 350);
    }
  }

  refreshOpenRooms();
  openRoomsInterval = setInterval(() => {
    if (!currentRoom) refreshOpenRooms();
  }, 15000);
}

function saveNickname() {
  const val = document.getElementById("nickname").value.trim();
  localStorage.setItem("larper_nick", val);
  if (val) {
    db.ref("users/" + myId).update({ nick: val, lastSeen: Date.now() });
  }
}

function getNick() {
  const raw = document.getElementById("nickname").value.trim();
  return raw || "Игрок_" + myId.slice(-3);
}

function getPlayerCosmetics() {
  const lvl = getLevelFromXp(userProfile.xp);
  const vip = isUserVip();
  return {
    nickColor: userProfile.activeColor || "",
    frameClass: userProfile.activeFrame || "",
    badge: lvl >= 10 ? (userProfile.activeBadge || "🏆") : "",
    isVip: vip,
    isDev: isAdmin,
    level: lvl
  };
}

function formatPlayerNameHtml(p) {
  const name = escapeHtml(p.nick || "Игрок");
  const cls = p.nickColor ? ` class="${escapeHtml(p.nickColor)}"` : "";
  const badgeStr = p.badge ? ` ${escapeHtml(p.badge)}` : "";
  const vipCrown = p.isVip ? ` <span title="VIP">👑</span>` : "";
  const devTag = p.isDev ? ` <span class="badge badge-dev">🛠️ Разработчик</span>` : "";
  return `<span${cls}>${name}</span>${badgeStr}${vipCrown}${devTag}`;
}

function renderProfileModal() {
  const xp = Number(userProfile.xp) || 0;
  const lvl = getLevelFromXp(xp);
  const vip = isUserVip();
  const nick = getNick();

  const previewCard = document.getElementById("profile-preview-card");
  previewCard.className = "card " + (userProfile.activeFrame || "");
  previewCard.style.background = "var(--bg)";
  previewCard.style.marginBottom = "10px";

  const previewEl = document.getElementById("prof-nick-preview");
  previewEl.innerHTML = formatPlayerNameHtml({
    nick: nick,
    nickColor: userProfile.activeColor,
    badge: lvl >= 10 ? (userProfile.activeBadge || "🏆") : "",
    isVip: vip,
    isDev: isAdmin
  });

  const badgesRow = document.getElementById("prof-badges-row");
  let pills = `<span class="title-pill">🏅 Ур. ${lvl}: ${LEVEL_NAMES[lvl]}</span>`;
  if (vip) pills += `<span class="title-pill" style="background:rgba(245,166,35,0.22); color:#ffd166;">👑 VIP-статус</span>`;
  if (hasTempFrame() && !vip) pills += `<span class="title-pill">⚡ Неон-рамка 24ч</span>`;
  badgesRow.innerHTML = pills;

  document.getElementById("prof-level-badge").textContent = `Ур. ${lvl}`;

  const curMin = LEVEL_THRESHOLDS[lvl];
  const nextMin = lvl < 10 ? LEVEL_THRESHOLDS[lvl + 1] : LEVEL_THRESHOLDS[10];
  const pct = lvl >= 10 ? 100 : Math.min(100, Math.round(((xp - curMin) / (nextMin - curMin)) * 100));
  document.getElementById("prof-xp-fill").style.width = pct + "%";
  document.getElementById("prof-xp-text").textContent = lvl >= 10 ? `${xp} XP (Макс. уровень!)` : `${xp} / ${nextMin} XP`;

  if (isAdmin) {
    document.getElementById("prof-vip-status").textContent = "🛠️ Разработчик (Бессрочный VIP)";
  } else if (vip) {
    const daysLeft = Math.max(1, Math.ceil((userProfile.vipUntil - Date.now()) / (24 * 60 * 60 * 1000)));
    document.getElementById("prof-vip-status").textContent = `👑 VIP активен (~${daysLeft} дн.)`;
  } else {
    document.getElementById("prof-vip-status").textContent = "Обычный аккаунт";
  }

  const bonusBtn = document.getElementById("btn-daily-bonus");
  const lastB = Number(userProfile.lastBonusAt) || 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  if (Date.now() - lastB < cooldownMs) {
    const hrsLeft = Math.max(1, Math.ceil((cooldownMs - (Date.now() - lastB)) / (60 * 60 * 1000)));
    bonusBtn.disabled = true;
    bonusBtn.textContent = `⏳ Бонус получен (следующий через ~${hrsLeft} ч.)`;
  } else {
    bonusBtn.disabled = false;
    bonusBtn.textContent = vip
      ? "👑 Ежедневный VIP-бонус: +100 XP"
      : "🎬 Бонус за просмотр: +50 XP + Неон-рамка на 24ч";
  }

  document.getElementById("vip-customizer").classList.toggle("hidden", !vip);

  const unlockedBox = document.getElementById("unlocked-rewards-pills");
  let unlockedHtml = "";
  const choices = userProfile.levelChoices || {};
  for (let i = 1; i <= lvl; i++) {
    const ch = choices["lvl" + i];
    if (ch === "color") {
      unlockedHtml += `<div class="pill" onclick="equipStyle('activeColor', 'nick-lvl-${i}')">🎨 Цвет ур.${i}</div>`;
    } else if (ch === "frame") {
      unlockedHtml += `<div class="pill" onclick="equipStyle('activeFrame', 'frame-lvl-${i}')">🖼️ Рамка ур.${i}</div>`;
    } else if (ch === "text") {
      unlockedHtml += `<div class="pill" onclick="equipStyle('activeText', 'text-lvl-${i}')">✍️ Текст ур.${i}</div>`;
    }
  }
  if (lvl >= 10) {
    ["🏆", "⚡", "🦊", "💀", "🎯", "❄️"].forEach(em => {
      unlockedHtml += `<div class="pill" onclick="equipStyle('activeBadge', '${em}')">${em} Значок</div>`;
    });
  }
  unlockedBox.innerHTML = unlockedHtml || `<p class="memo" style="grid-column:1/-1;">Награды появятся после достижения 1-го уровня (100 XP).</p>`;

  const levelsList = document.getElementById("levels-list");
  let lvlHtml = "";
  const levelsToShow = [];
  if (lvl > 0) levelsToShow.push(lvl);
  if (lvl < 10) levelsToShow.push(lvl + 1);

  levelsToShow.forEach(i => {
    const req = LEVEL_THRESHOLDS[i];
    const unlocked = lvl >= i;
    const picked = choices["lvl" + i];
    let actionHtml = "";
    if (!unlocked) {
      actionHtml = `<span style="color:var(--hint);">🔒 ${req} XP</span>`;
    } else if (!picked) {
      actionHtml = `<div class="row" style="gap:4px;">
        <button class="btn-sm" style="padding:4px 7px;" onclick="chooseLevelReward(${i}, 'color')">🎨 Ник</button>
        <button class="btn-sm btn-sec" style="padding:4px 7px;" onclick="chooseLevelReward(${i}, 'frame')">🖼️ Рамка</button>
        <button class="btn-sm btn-sec" style="padding:4px 7px;" onclick="chooseLevelReward(${i}, 'text')">✍️ Текст</button>
      </div>`;
    } else {
      const label = picked === "color" ? "🎨 Цвет ника" : (picked === "frame" ? "🖼️ Рамка" : "✍️ Цвет текста");
      actionHtml = `<span style="color:#69db7c; font-weight:700;">✅ ${label}</span>`;
    }
    const tag = i === lvl ? "Текущий" : "Следующий";
    lvlHtml += `<div class="level-reward-row">
      <div><strong>Ур. ${i} (${tag})</strong> — ${LEVEL_NAMES[i]} <span style="color:var(--hint);">(${req} XP)</span></div>
      <div>${actionHtml}</div>
    </div>`;
  });
  levelsList.innerHTML = lvlHtml;
}

function chooseLevelReward(lvlNum, type) {
  if (getLevelFromXp(userProfile.xp) < lvlNum) return;
  if (userProfile.levelChoices && userProfile.levelChoices["lvl" + lvlNum]) return;
  triggerHaptic("success");
  playSfx("win");
  const updates = { ["levelChoices/lvl" + lvlNum]: type };
  if (type === "color") updates.activeColor = "nick-lvl-" + lvlNum;
  else if (type === "frame") updates.activeFrame = "frame-lvl-" + lvlNum;
  else if (type === "text") updates.activeText = "text-lvl-" + lvlNum;
  if (lvlNum >= 10 && !userProfile.activeBadge) updates.activeBadge = "🏆";
  db.ref("users/" + myId).update(updates);
}

function giveBonusReward() {
  const vip = isUserVip();
  const rewardXp = vip ? 100 : 50;
  const newXp = (Number(userProfile.xp) || 0) + rewardXp;
  const upd = { xp: newXp, lastBonusAt: Date.now() };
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
    const AdController = window.Adsgram.init({ blockId: ADSGRAM_BLOCK_ID });
    AdController.show().then(() => {
      giveBonusReward();
    }).catch(() => {
      alert("Реклама не досмотрена до конца или пока нет доступных роликов. Попробуй через минуту!");
    });
  } else {
    giveBonusReward();
  }
}

function equipStyle(field, val) {
  triggerHaptic("light");
  playSfx("click");
  db.ref("users/" + myId).update({ [field]: val });
}

function sendFeedback() {
  const inp = document.getElementById("feedback-input");
  const text = inp.value.trim();
  if (!text) return;
  triggerHaptic("success");
  playSfx("click");
  db.ref("feedbacks").push({
    userId: myId,
    nick: getNick(),
    text: text,
    createdAt: Date.now()
  }).then(() => {
    inp.value = "";
    alert("Спасибо! Сообщение отправлено разработчику.");
    closeModal("modal-settings");
  });
}

function openAdmin() {
  if (!isAdmin) return;
  openModal("modal-admin");
  switchAdminTab("radar");
}

function switchAdminTab(tab) {
  ["radar", "tools", "reviews"].forEach(t => {
    document.getElementById("adm-tab-" + t).classList.toggle("selected", t === tab);
    document.getElementById("adm-panel-" + t).classList.toggle("hidden", t !== tab);
  });
  if (tab === "radar") loadAdminRadar();
  if (tab === "reviews") loadAdminReviews();
}

function loadAdminRadar() {
  if (!isAdmin) return;
  const listEl = document.getElementById("adm-rooms-list");
  const statsEl = document.getElementById("adm-stats-line");
  listEl.innerHTML = `<p class="sub">Сканирование комнат...</p>`;

  db.ref("rooms").once("value").then(snap => {
    const all = snap.val() || {};
    const now = Date.now();
    let activeRooms = 0;
    let totalPlayers = 0;
    let html = "";

    Object.keys(all).forEach(code => {
      const r = all[code];
      if (!r || !r.players) return;
      if (now - (r.lastActivity || 0) > 6 * 3600 * 1000) return;

      const pList = Object.values(r.players);
      activeRooms++;
      totalPlayers += pList.length;
      const stLabel = r.status === "lobby" ? "В лобби" : (r.status === "game" ? "Идёт игра" : "Финал");
      const vipBadge = (r.settings && r.settings.vipRoom) ? " 👑VIP" : "";
      const names = pList.map(p => `${escapeHtml(p.nick)} (${escapeHtml(p.id || "")})`).join(", ");

      html += `<div class="room-row" style="flex-direction:column; align-items:flex-start; gap:6px;">
        <div class="flex-between" style="width:100%;">
          <strong>Комната #${code}${vipBadge} (${stLabel})</strong>
          <button class="btn-danger btn-sm" style="padding:4px 8px;" onclick="adminCloseRoom('${code}')">Закрыть</button>
        </div>
        <span style="font-size:11px; color:var(--hint);">Игроки (${pList.length}): ${names}</span>
      </div>`;
    });

    statsEl.textContent = `Активных комнат: ${activeRooms} • Игроков онлайн: ${totalPlayers}`;
    listEl.innerHTML = html || `<p class="sub">Сейчас нет активных комнат.</p>`;
  });
}

function adminCloseRoom(code) {
  if (!isAdmin) return;
  db.ref("rooms/" + code).remove().then(() => loadAdminRadar());
}

function adminSetAnnounce() {
  if (!isAdmin) return;
  const val = document.getElementById("admin-announce-input").value.trim();
  db.ref("global/announce").set(val || null).then(() => {
    alert(val ? "Объявление опубликовано для всех игроков!" : "Объявление убрано.");
  });
}

function adminGiveVip(days) {
  if (!isAdmin) return;
  const tid = document.getElementById("admin-vip-id").value.trim();
  if (!tid) return;
  const until = days > 0 ? Date.now() + days * 24 * 60 * 60 * 1000 : 0;
  db.ref("users/" + tid).update({ vipUntil: until }).then(() => {
    alert(days > 0 ? `VIP на ${days} дн. выдан игроку ${tid}!` : `VIP снят с игрока ${tid}.`);
  });
}

function adminResetXp() {
  if (!isAdmin) return;
  const tid = document.getElementById("admin-reset-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid).update({
    xp: 0,
    lastBonusAt: 0,
    levelChoices: null,
    activeColor: "",
    activeFrame: "",
    activeText: "",
    activeBadge: ""
  }).then(() => {
    alert(`Опыт, награды и таймер бонуса игрока ${tid} обнулены!`);
  });
}

function adminBanUser(state) {
  if (!isAdmin) return;
  const tid = document.getElementById("admin-ban-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid).update({ banned: state }).then(() => {
    alert(state ? `Игрок ${tid} заблокирован!` : `Игрок ${tid} разблокирован.`);
  });
}

function loadAdminReviews() {
  if (!isAdmin) return;
  const listEl = document.getElementById("adm-reviews-list");
  listEl.innerHTML = `<p class="sub">Загрузка отзывов...</p>`;
  db.ref("feedbacks").limitToLast(25).once("value").then(snap => {
    const val = snap.val() || {};
    const keys = Object.keys(val).reverse();
    if (keys.length === 0) {
      listEl.innerHTML = `<p class="sub">Отзывов и баг-репортов пока нет.</p>`;
      return;
    }
    let html = "";
    keys.forEach(k => {
      const item = val[k];
      const dt = new Date(item.createdAt || Date.now()).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      html += `<div class="room-row" style="flex-direction:column; align-items:flex-start; gap:5px;">
        <div class="flex-between" style="width:100%;">
          <strong style="font-size:12px;">${escapeHtml(item.nick)} <span style="color:var(--hint);">(${escapeHtml(item.userId)})</span></strong>
          <span style="font-size:11px; color:var(--hint);">${dt}</span>
        </div>
        <p style="font-size:13px; line-height:1.35;">${escapeHtml(item.text)}</p>
        <div class="row" style="width:100%; justify-content:flex-end;">
          <button class="btn-crown" onclick="adminGiftVipFromReview('${escapeHtml(item.userId)}')">👑 Подарить VIP (7 дн.)</button>
          <button class="btn-kick" onclick="adminDeleteReview('${k}')">Удалить</button>
        </div>
      </div>`;
    });
    listEl.innerHTML = html;
  });
}

function adminGiftVipFromReview(uid) {
  if (!isAdmin || !uid) return;
  const until = Date.now() + 7 * 24 * 60 * 60 * 1000;
  db.ref("users/" + uid).update({ vipUntil: until }).then(() => alert("VIP на 7 дней подарен игроку " + uid));
}

function adminDeleteReview(key) {
  if (!isAdmin) return;
  db.ref("feedbacks/" + key).remove().then(() => loadAdminReviews());
}

function showScreen(name) {
  ["home", "lobby", "game", "end"].forEach(s => {
    const el = document.getElementById("screen-" + s);
    if (s === name) {
      el.classList.remove("hidden");
      el.classList.remove("anim-fade-up");
      void el.offsetWidth;
      el.classList.add("anim-fade-up");
    } else {
      el.classList.add("hidden");
    }
  });
}

function generateCode() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

function refreshOpenRooms() {
  const listEl = document.getElementById("open-rooms-list");
  if (!listEl) return;

  db.ref("rooms").orderByChild("status").equalTo("lobby").limitToLast(20).once("value").then(snap => {
    const val = snap.val();
    if (!val) {
      listEl.innerHTML = `<p class="sub">Сейчас нет открытых комнат — создай первую!</p>`;
      return;
    }

    const now = Date.now();
    const rooms = [];
    Object.keys(val).forEach(code => {
      const r = val[code];
      if (!r || !r.players) return;
      if (!r.settings || r.settings.isOpen === false) return;
      if (now - (r.lastActivity || 0) > 2 * 3600 * 1000) return;

      const pCount = Object.keys(r.players).length;
      const maxP = r.settings.vipRoom ? 12 : 10;
      if (pCount >= maxP) return;

      const hostObj = r.players[r.host];
      rooms.push({
        code,
        hostName: hostObj ? hostObj.nick : "Игрок",
        count: pCount,
        maxP: maxP,
        vipRoom: Boolean(r.settings.vipRoom),
        cat: r.settings.category || "mix"
      });
    });

    if (rooms.length === 0) {
      listEl.innerHTML = `<p class="sub">Сейчас нет открытых комнат — создай первую!</p>`;
      return;
    }

    let html = "";
    rooms.reverse().forEach(rm => {
      const catLabel = CATEGORY_NAMES[rm.cat] || "🎲 Микс";
      const vipMark = rm.vipRoom ? `<span class="badge badge-score" style="margin-right:4px;">👑 VIP</span>` : "";
      html += `<div class="room-row">
        <div>
          <div style="font-size:14px; font-weight:700;">${vipMark}Комната #${rm.code} • ${escapeHtml(rm.hostName)}</div>
          <div style="font-size:12px; color:var(--hint);">${catLabel} • Игроков: ${rm.count}/${rm.maxP}</div>
        </div>
        <button class="btn-sm" onclick="joinRoom('${rm.code}')">Войти</button>
      </div>`;
    });
    listEl.innerHTML = html;
  }).catch(() => {
    listEl.innerHTML = `<p class="sub">Не удалось загрузить список комнат.</p>`;
  });
}

function createRoom(asVip) {
  if (asVip && !isUserVip()) {
    openVipShop();
    return;
  }
  triggerHaptic("medium");
  playSfx("click");
  const code = generateCode();
  const nick = getNick();
  const cos = getPlayerCosmetics();

  const initialData = {
    code: code,
    host: myId,
    status: "lobby",
    lastActivity: Date.now(),
    settings: {
      mode: "classic",
      isOpen: true,
      vipRoom: Boolean(asVip),
      customWords: "",
      category: "mix",
      rounds: 2,
      turnTime: 40,
      voteTime: 30,
      roleLeader: false,
      roleJoker: false,
      roleAnalyst: false
    },
    players: {
      [myId]: {
        id: myId,
        nick: nick,
        score: 0,
        alive: true,
        joinedAt: Date.now(),
        nickColor: cos.nickColor,
        frameClass: cos.frameClass,
        badge: cos.badge,
        isVip: cos.isVip,
        isDev: cos.isDev
      }
    }
  };

  db.ref("rooms/" + code).set(initialData).then(() => {
    connectToRoom(code);
  });
}

function joinRoom(forcedCode) {
  const code = (forcedCode || document.getElementById("room-code-input").value).trim();
  if (code.length !== 4) {
    triggerHaptic("error");
    alert("Введи 4-значный код комнаты!");
    return;
  }

  db.ref("rooms/" + code).once("value").then(snap => {
    if (!snap.exists()) {
      triggerHaptic("error");
      alert("Комната с таким кодом не найдена!");
      return;
    }
    const data = snap.val();
    const maxP = (data.settings && data.settings.vipRoom) ? 12 : 10;
    if (data.status !== "lobby" && (!data.players || !data.players[myId])) {
      triggerHaptic("error");
      alert("Игра уже идёт!");
      return;
    }
    const pCount = data.players ? Object.keys(data.players).length : 0;
    if (pCount >= maxP && (!data.players || !data.players[myId])) {
      triggerHaptic("error");
      alert(`В комнате максимум ${maxP} игроков!`);
      return;
    }

    const existingScore = (data.players && data.players[myId] && data.players[myId].score) || 0;
    const existingJoinedAt = (data.players && data.players[myId] && data.players[myId].joinedAt) || Date.now();
    const cos = getPlayerCosmetics();

    db.ref("rooms/" + code + "/players/" + myId).set({
      id: myId,
      nick: getNick(),
      score: existingScore,
      alive: true,
      joinedAt: existingJoinedAt,
      nickColor: cos.nickColor,
      frameClass: cos.frameClass,
      badge: cos.badge,
      isVip: cos.isVip,
      isDev: cos.isDev
    }).then(() => {
      triggerHaptic("success");
      playSfx("click");
      connectToRoom(code);
    });
  });
}

function connectToRoom(code) {
  currentRoom = code;
  lastPhaseKey = "";
  lastTurnKey = "";
  lastRoleRevealKey = "";
  lastTallyRevealKey = "";
  if (roomRef) roomRef.off();
  roomRef = db.ref("rooms/" + code);
  roomRef.on("value", snap => {
    if (!snap.exists()) {
      alert("Комната была закрыта.");
      leaveRoom(true);
      return;
    }
    roomData = snap.val();
    if (!roomData.players || !roomData.players[myId]) {
      alert("Вы были исключены из комнаты.");
      leaveRoom(true);
      return;
    }
    renderState();
  });
}

function leaveRoom(silent) {
  if (timerInterval) clearInterval(timerInterval);
  if (tallyRevealTimer) clearTimeout(tallyRevealTimer);
  if (roomRef) roomRef.off();

  if (!silent && currentRoom && roomData && roomData.players) {
    const pIds = Object.keys(roomData.players);
    if (pIds.length <= 1) {
      db.ref("rooms/" + currentRoom).remove();
    } else {
      db.ref("rooms/" + currentRoom + "/players/" + myId).remove();
      if (roomData.host === myId) {
        const nextHost = pIds.find(id => id !== myId);
        if (nextHost) db.ref("rooms/" + currentRoom + "/host").set(nextHost);
      }
    }
  }

  currentRoom = null;
  roomRef = null;
  roomData = null;
  showScreen("home");
  refreshOpenRooms();
}

function kickPlayer(targetId) {
  if (!roomData || roomData.host !== myId || targetId === myId) return;
  triggerHaptic("medium");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/players/" + targetId).remove();
}

function copyCode() {
  if (!currentRoom) return;
  triggerHaptic("light");
  playSfx("click");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(currentRoom);
  }
  alert("Код комнаты скопирован: " + currentRoom);
}

function inviteTelegram() {
  if (!currentRoom) return;
  triggerHaptic("light");
  playSfx("click");
  const appLink = `https://t.me/${BOT_USERNAME}?startapp=${currentRoom}`;
  const shareText = `🎭 Го в «ЛАРПЕР»! Заходи в мою комнату по коду ${currentRoom}:`;
  const shareUrl = `https://t.me/share/url?url=${encodeURIComponent(appLink)}&text=${encodeURIComponent(shareText)}`;
  if (tg && tg.openTelegramLink) {
    tg.openTelegramLink(shareUrl);
  } else {
    window.open(shareUrl, "_blank");
  }
}

function selectPreset(preset) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  playSfx("click");
  const isExt = preset === "extended";
  db.ref("rooms/" + currentRoom + "/settings").update({
    mode: preset,
    roleLeader: isExt,
    roleJoker: isExt,
    roleAnalyst: isExt
  });
  db.ref("rooms/" + currentRoom + "/lastActivity").set(Date.now());
}

function toggleAdvRoles() {
  triggerHaptic("light");
  playSfx("click");
  document.getElementById("adv-roles-box").classList.toggle("hidden");
}

function toggleCustomRole(roleKey, checked) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  playSfx("click");
  const s = roomData.settings || {};
  const next = {
    roleLeader: roleKey === "roleLeader" ? checked : Boolean(s.roleLeader),
    roleJoker: roleKey === "roleJoker" ? checked : Boolean(s.roleJoker),
    roleAnalyst: roleKey === "roleAnalyst" ? checked : Boolean(s.roleAnalyst)
  };
  next.mode = (next.roleLeader || next.roleJoker || next.roleAnalyst) ? "extended" : "classic";
  db.ref("rooms/" + currentRoom + "/settings").update(next);
  db.ref("rooms/" + currentRoom + "/lastActivity").set(Date.now());
}

function selectSetting(key, val) {
  if (!roomData || roomData.host !== myId) return;
  const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
  if (!isVipRoom && ((key === "rounds" && Number(val) === 3) || (key === "turnTime" && Number(val) === 60))) {
    return;
  }
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom).update({
    ["settings/" + key]: val,
    lastActivity: Date.now()
  });
}

function saveCustomWords() {
  if (!roomData || roomData.host !== myId) return;
  const raw = document.getElementById("custom-words-input").value.trim();
  db.ref("rooms/" + currentRoom + "/settings/customWords").set(raw);
}
const CATEGORY_NAMES = {
  mix: "🎲 Микс (все темы)",
  newyear: "🎄 Новый год",
  everyday: "🏠 Быт и вещи",
  food: "🍕 Еда и напитки",
  places: "🌍 Места и страны",
  cinema: "🎬 Кино и герои",
  professions: "💼 Профессии"
};

const CATEGORY_MAP = {
  newyear: ["newyear"],
  everyday: ["random"],
  food: ["food"],
  places: ["travel"],
  cinema: ["movies", "games"],
  professions: ["jobs"],
  mix: ["games", "movies", "food", "jobs", "travel", "random", "newyear"]
};

const ROLE_META = {
  civil: { label: "🛡️ Мирный", badgeCls: "badge-civil", boxCls: "role-civil", team: "civil" },
  larper: { label: "🎭 Ларпер", badgeCls: "badge-larper", boxCls: "role-larper", team: "larper" },
  leader: { label: "🎯 Ведущий", badgeCls: "badge-leader", boxCls: "role-leader", team: "civil" },
  joker: { label: "🃏 Джокер", badgeCls: "badge-joker", boxCls: "role-joker", team: "neutral" },
  analyst: { label: "🕵️ Аналитик", badgeCls: "badge-analyst", boxCls: "role-analyst", team: "civil" }
};

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getPoolByCategory(catKey) {
  const keys = CATEGORY_MAP[catKey] || CATEGORY_MAP.mix;
  let pool = [];
  keys.forEach(k => {
    if (typeof DICT !== "undefined" && Array.isArray(DICT[k])) {
      pool = pool.concat(DICT[k]);
    }
  });
  return pool.length > 0 ? pool : [{ word: "Космос", hints: ["Вселенная", "Звёзды", "Орбита"] }];
}

function pickWordEntry(settings) {
  if (settings && settings.vipRoom && settings.customWords) {
    const customArr = String(settings.customWords)
      .split(",")
      .map(w => w.trim())
      .filter(w => w.length > 0);
    if (customArr.length >= 4) {
      const w = customArr[Math.floor(Math.random() * customArr.length)];
      return { word: w, hints: ["Свой список хоста", "Секретное слово", "Угадай по смыслу"] };
    }
  }
  const pool = getPoolByCategory(settings ? settings.category : "mix");
  return pool[Math.floor(Math.random() * pool.length)];
}

function pickFourWordOptions(settings) {
  if (settings && settings.vipRoom && settings.customWords) {
    const customArr = String(settings.customWords)
      .split(",")
      .map(w => w.trim())
      .filter(w => w.length > 0);
    if (customArr.length >= 4) {
      const shuffled = [...customArr].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, 4).map(w => ({
        word: w,
        hints: ["Свой список хоста", "Секретное слово", "Угадай по смыслу"]
      }));
    }
  }
  const pool = [...getPoolByCategory(settings ? settings.category : "mix")].sort(() => Math.random() - 0.5);
  return pool.slice(0, 4);
}

function pickJokerWord(excludeWord) {
  const pool = getPoolByCategory("mix").filter(item => item.word !== excludeWord);
  if (pool.length === 0) return "Космос";
  return pool[Math.floor(Math.random() * pool.length)].word;
}

function startGame() {
  if (!roomData || roomData.host !== myId) return;
  const players = Object.values(roomData.players || {});
  if (players.length < 3) return;

  triggerHaptic("success");
  playSfx("turn");

  const s = roomData.settings || {};
  const shuffledIds = players.map(p => p.id).sort(() => Math.random() - 0.5);
  const count = shuffledIds.length;
  const larperCount = count >= 9 ? 3 : (count >= 6 ? 2 : 1);

  const roles = {};
  const larpers = shuffledIds.slice(0, larperCount);
  larpers.forEach(id => { roles[id] = "larper"; });

  const rest = shuffledIds.slice(larperCount);
  let idx = 0;

  let leaderId = "";
  if (s.roleLeader && idx < rest.length) {
    leaderId = rest[idx++];
    roles[leaderId] = "leader";
  }
  if (s.roleJoker && count >= 4 && idx < rest.length) {
    roles[rest[idx++]] = "joker";
  }
  if (s.roleAnalyst && count >= 4 && idx < rest.length) {
    roles[rest[idx++]] = "analyst";
  }
  while (idx < rest.length) {
    roles[rest[idx++]] = "civil";
  }

  const turnOrder = [...shuffledIds].sort(() => Math.random() - 0.5);
  const updatedPlayers = {};
  players.forEach(p => {
    updatedPlayers[p.id] = { ...p, alive: true };
  });

  const roundNum = (Number(roomData.roundNum) || 0) + 1;

  if (leaderId) {
    const options = pickFourWordOptions(s);
    db.ref("rooms/" + currentRoom).update({
      status: "game",
      phase: "leader_pick",
      roundNum: roundNum,
      leaderId: leaderId,
      wordOptions: options,
      word: "",
      larperHint: "",
      jokerWord: "",
      roles: roles,
      turnOrder: turnOrder,
      turnIndex: 0,
      currentRound: 1,
      stage: 1,
      phaseEnd: Date.now() + 25000,
      players: updatedPlayers,
      associations: null,
      votes: null,
      chat: null,
      ghostChat: null,
      analystUsed: false,
      analystResult: null,
      tallyData: null,
      lastTallySummary: null,
      winner: null,
      winReason: null,
      lastActivity: Date.now()
    });
  } else {
    const picked = pickWordEntry(s);
    const hint = (picked.hints && picked.hints[0]) || "Общая тема";
    const jWord = pickJokerWord(picked.word);
    const turnSec = Number(s.turnTime) || 40;

    db.ref("rooms/" + currentRoom).update({
      status: "game",
      phase: "turns",
      roundNum: roundNum,
      leaderId: "",
      wordOptions: null,
      word: picked.word,
      larperHint: hint,
      jokerWord: jWord,
      roles: roles,
      turnOrder: turnOrder,
      turnIndex: 0,
      currentRound: 1,
      stage: 1,
      phaseEnd: Date.now() + turnSec * 1000,
      players: updatedPlayers,
      associations: null,
      votes: null,
      chat: null,
      ghostChat: null,
      analystUsed: false,
      analystResult: null,
      tallyData: null,
      lastTallySummary: null,
      winner: null,
      winReason: null,
      lastActivity: Date.now()
    });
  }
}

function leaderChooseWord(optIndex) {
  if (!roomData || roomData.phase !== "leader_pick" || roomData.leaderId !== myId) return;
  const opts = roomData.wordOptions || [];
  const chosen = opts[optIndex];
  if (!chosen) return;

  triggerHaptic("success");
  playSfx("click");

  const s = roomData.settings || {};
  const hint = (chosen.hints && chosen.hints[0]) || "Общая тема";
  const jWord = pickJokerWord(chosen.word);
  const turnSec = Number(s.turnTime) || 40;

  db.ref("rooms/" + currentRoom).update({
    phase: "turns",
    word: chosen.word,
    larperHint: hint,
    jokerWord: jWord,
    wordOptions: null,
    phaseEnd: Date.now() + turnSec * 1000,
    lastActivity: Date.now()
  });
}

function renderState() {
  if (!roomData) return;

  if (roomData.status === "lobby") {
    if (timerInterval) clearInterval(timerInterval);
    showScreen("lobby");
    renderLobby();
    return;
  }

  if (roomData.status === "end") {
    if (timerInterval) clearInterval(timerInterval);
    showScreen("end");
    renderEndScreen();
    return;
  }

  showScreen("game");
  renderGameScreen();
  startTimerLoop();
}

function renderLobby() {
  const s = roomData.settings || {};
  const isHost = roomData.host === myId;
  const isVipRoom = Boolean(s.vipRoom);
  const maxP = isVipRoom ? 12 : 10;

  document.getElementById("display-room-code").textContent = roomData.code;
  document.getElementById("lobby-access-badge").textContent =
    (isVipRoom ? "👑 VIP • " : "") + (s.isOpen === false ? "🔒 Приватная" : "🌐 Открытая");

  const players = Object.values(roomData.players || {}).sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
  document.getElementById("player-count").textContent = players.length;
  document.getElementById("player-max").textContent = maxP;
  document.getElementById("lobby-range-badge").textContent = `от 3 до ${maxP} чел.`;

  const listEl = document.getElementById("lobby-players");
  let pHtml = "";
  players.forEach(p => {
    const isMe = p.id === myId;
    const isRoomHost = p.id === roomData.host;
    const frameCls = p.frameClass ? ` ${escapeHtml(p.frameClass)}` : "";
    const idTag = isAdmin ? `<span style="font-size:10px; color:var(--hint); font-family:monospace; margin-left:4px;">[${escapeHtml(p.id)}]</span>` : "";
    const hostTag = isRoomHost ? `<span class="badge">👑 Хост</span>` : "";
    const meTag = isMe ? `<span style="font-size:11px; color:var(--hint);"> (ты)</span>` : "";
    const kickBtn = (isHost && !isMe) ? `<button class="btn-kick" onclick="kickPlayer('${escapeHtml(p.id)}')">✕</button>` : "";

    pHtml += `<div class="player-item${frameCls}">
      <div>${formatPlayerNameHtml(p)}${meTag}${idTag}</div>
      <div class="row" style="gap:5px;">
        <span class="badge badge-score">⭐ ${p.score || 0}</span>
        ${hostTag}
        ${kickBtn}
      </div>
    </div>`;
  });
  listEl.innerHTML = pHtml;

  document.getElementById("host-settings").classList.toggle("hidden", !isHost);
  document.getElementById("guest-settings-info").classList.toggle("hidden", isHost);

  if (isHost) {
    document.getElementById("vip-custom-words-box").classList.toggle("hidden", !isVipRoom);
    document.getElementById("pill-vip-rounds").classList.toggle("hidden", !isVipRoom);
    document.getElementById("pill-vip-turntime").classList.toggle("hidden", !isVipRoom);

    const cwInp = document.getElementById("custom-words-input");
    if (document.activeElement !== cwInp) {
      cwInp.value = s.customWords || "";
    }

    document.querySelectorAll("#host-settings .pill[data-key]").forEach(el => {
      const k = el.dataset.key;
      const v = el.dataset.val;
      const cur = s[k];
      el.classList.toggle("selected", String(cur) === String(v));
    });

    document.getElementById("chk-role-leader").checked = Boolean(s.roleLeader);
    document.getElementById("chk-role-joker").checked = Boolean(s.roleJoker);
    document.getElementById("chk-role-analyst").checked = Boolean(s.roleAnalyst);

    const startBtn = document.getElementById("btn-start");
    if (players.length < 3) {
      startBtn.disabled = true;
      startBtn.textContent = `Минимум 3 игрока (сейчас ${players.length})`;
    } else {
      startBtn.disabled = false;
      startBtn.textContent = `🚀 Начать игру (${players.length} чел.)`;
    }
  } else {
    const modeName = s.mode === "extended" ? "🔥 Расширенная" : "🎯 Классика";
    const catName = CATEGORY_NAMES[s.category] || "🎲 Микс";
    document.getElementById("guest-settings-text").textContent =
      `Режим: ${modeName} • Тема: ${catName} • Кругов: ${s.rounds || 2} • Ход: ${s.turnTime || 40}с. Ждём старт от хоста...`;
  }
}

function renderGameScreen() {
  const s = roomData.settings || {};
  const players = roomData.players || {};
  const me = players[myId] || { alive: false };
  const roles = roomData.roles || {};
  const myRole = roles[myId] || "civil";
  const meta = ROLE_META[myRole] || ROLE_META.civil;

  const phaseKey = `${roomData.roundNum}_${roomData.stage}_${roomData.phase}`;
  if (phaseKey !== lastPhaseKey) {
    lastPhaseKey = phaseKey;
    if (roomData.phase === "vote") {
      triggerHaptic("warning");
      playSfx("vote");
    }
  }

  const labelEl = document.getElementById("phase-label");
  if (roomData.phase === "leader_pick") labelEl.textContent = "🎯 Выбор слова ведущим";
  else if (roomData.phase === "turns") labelEl.textContent = `Этап ${roomData.stage || 1} • Круг ${roomData.currentRound || 1} из ${s.rounds || 2}`;
  else if (roomData.phase === "vote") labelEl.textContent = `🗳️ Голосование (Этап ${roomData.stage || 1})`;
  else if (roomData.phase === "tally") labelEl.textContent = "📊 Подсчёт голосов";

  const aliveList = Object.values(players).filter(p => p.alive);
  const aliveLarpers = aliveList.filter(p => roles[p.id] === "larper");
  document.getElementById("roster-alive").textContent = `В игре: ${aliveList.length} из ${Object.keys(players).length}`;
  document.getElementById("roster-larpers").textContent = `🎭 Ларперов в игре: ${aliveLarpers.length}`;

  const alertBox = document.getElementById("game-alert");
  if (!me.alive) {
    alertBox.textContent = "👻 Ты выбыл из этого раунда! Наблюдай или пиши в чат призраков.";
    alertBox.classList.remove("hidden");
  } else if (roomData.lastTallySummary && roomData.phase === "turns" && (roomData.currentRound || 1) === 1) {
    alertBox.textContent = roomData.lastTallySummary;
    alertBox.classList.remove("hidden");
  } else {
    alertBox.classList.add("hidden");
  }

  const roleCard = document.getElementById("role-card");
  const revealKey = `${roomData.roundNum}_${myRole}`;
  if (revealKey !== lastRoleRevealKey) {
    lastRoleRevealKey = revealKey;
    roleCard.classList.remove("role-flip-anim");
    void roleCard.offsetWidth;
    roleCard.classList.add("role-flip-anim");
  }
  roleCard.className = "card role-box " + meta.boxCls;

  const rBadge = document.getElementById("role-badge");
  rBadge.className = "badge " + meta.badgeCls;
  rBadge.textContent = meta.label;
  document.getElementById("word-category-badge").textContent = CATEGORY_NAMES[s.category] || "🎲 Микс";

  const wordEl = document.getElementById("secret-word");
  const allyEl = document.getElementById("ally-box");
  const dossierEl = document.getElementById("dossier-result-box");
  const memoEl = document.getElementById("role-memo");

  allyEl.classList.add("hidden");
  dossierEl.classList.add("hidden");

  const allLarperIds = Object.keys(roles).filter(id => roles[id] === "larper");

  if (myRole === "larper") {
    if (allLarperIds.length === 1) {
      wordEl.textContent = `❓ Слово скрыто (Подсказка: ${roomData.larperHint || "Общая тема"})`;
      memoEl.textContent = "Ты единственный Ларпер! Подстройся под ассоциации игроков и доживи до финала.";
    } else {
      wordEl.textContent = "❓ Слово скрыто";
      const mates = allLarperIds
        .filter(id => id !== myId)
        .map(id => (players[id] ? players[id].nick : "Игрок"));
      allyEl.textContent = `🤝 Напарник(и)-Ларперы: ${mates.join(", ")}`;
      allyEl.classList.remove("hidden");
      memoEl.textContent = "Действуйте сообща с напарниками, не голосуйте друг против друга и запутайте мирных!";
    }
  } else if (myRole === "joker") {
    wordEl.textContent = `🃏 Твоё слово: ${roomData.jokerWord || "..."}`;
    memoEl.textContent = "Ты Джокер (3-я сторона)! У тебя другое слово. Твоя цель — чтобы выгнали именно тебя на голосовании!";
  } else if (myRole === "leader") {
    wordEl.textContent = roomData.phase === "leader_pick"
      ? "🎯 Выбери слово ниже..."
      : `🔑 Слово: ${roomData.word || "..."}`;
    memoEl.textContent = "Ты Ведущий (Команда Мирных). Называй точные ассоциации и помоги вычислить Ларперов.";
  } else if (myRole === "analyst") {
    wordEl.textContent = roomData.phase === "leader_pick"
      ? "⏳ Ведущий выбирает слово..."
      : `🔑 Слово: ${roomData.word || "..."}`;
    memoEl.textContent = "Ты Аналитик (Команда Мирных). Во время голосования можешь 1 раз проверить сторону любого игрока.";
    if (roomData.analystResult) {
      dossierEl.textContent = `🕵️ Досье (${roomData.analystResult.targetNick}): ${roomData.analystResult.verdict}`;
      dossierEl.classList.remove("hidden");
    }
  } else {
    wordEl.textContent = roomData.phase === "leader_pick"
      ? "⏳ Ведущий выбирает слово..."
      : `🔑 Слово: ${roomData.word || "..."}`;
    memoEl.textContent = "Ты в Команде Мирных! Пиши ассоциации так, чтобы свои поняли, а Ларпер не догадался.";
  }

  document.getElementById("leader-pick-box").classList.toggle("hidden", roomData.phase !== "leader_pick" || roomData.leaderId !== myId);
  if (roomData.phase === "leader_pick" && roomData.leaderId === myId) {
    const opts = roomData.wordOptions || [];
    document.getElementById("leader-choices").innerHTML = opts
      .map((o, i) => `<div class="choice-btn" onclick="leaderChooseWord(${i})">${escapeHtml(o.word)}</div>`)
      .join("");
  }

  const turnOrder = roomData.turnOrder || [];
  const activeTurnId = turnOrder[roomData.turnIndex || 0];
  const isMyTurn = roomData.phase === "turns" && activeTurnId === myId && me.alive;

  document.getElementById("turn-input-box").classList.toggle("hidden", !isMyTurn);
  document.getElementById("turn-wait-box").classList.toggle("hidden", roomData.phase !== "turns" || isMyTurn);

  if (isMyTurn) {
    const tKey = `${roomData.roundNum}_${roomData.stage}_${roomData.currentRound}_${roomData.turnIndex}`;
    if (tKey !== lastTurnKey) {
      lastTurnKey = tKey;
      triggerHaptic("success");
      playSfx("turn");
      const inp = document.getElementById("assoc-input");
      if (inp) inp.focus();
    }
  } else if (roomData.phase === "turns") {
    const activeP = players[activeTurnId];
    document.getElementById("current-turn-name").textContent = activeP ? activeP.nick : "...";
  }

  document.getElementById("voting-box").classList.toggle("hidden", roomData.phase !== "vote" || !me.alive);
  if (roomData.phase === "vote" && me.alive) {
    renderVotingOptions(aliveList, myRole);
  }

  document.getElementById("tally-box").classList.toggle("hidden", roomData.phase !== "tally");
  if (roomData.phase === "tally") {
    renderTallyBox();
  }

  renderAssociationsFeed();
  renderChats(me.alive);
}

function renderVotingOptions(aliveList, myRole) {
  const votes = roomData.votes || {};
  const myVote = votes[myId] || "";
  const canAnalystCheck = myRole === "analyst" && !roomData.analystUsed;

  let html = "";
  aliveList.forEach(p => {
    if (p.id === myId) return;
    const count = Object.values(votes).filter(v => v === p.id).length;
    const isSelected = myVote === p.id;
    const btnCls = isSelected ? "vote-btn btn-danger" : "vote-btn btn-sec";

    html += `<button class="${btnCls}" onclick="castVote('${escapeHtml(p.id)}')">
      <span>${isSelected ? "🎯 " : ""}${formatPlayerNameHtml(p)}</span>
      <span class="badge">${count} гол.</span>
    </button>`;

    if (canAnalystCheck) {
      html += `<button class="btn-dossier" onclick="useAnalystCheck('${escapeHtml(p.id)}')">🕵️ Проверить сторону: ${escapeHtml(p.nick)}</button>`;
    }
  });

  const skipCount = Object.values(votes).filter(v => v === "skip").length;
  const skipSel = myVote === "skip";
  html += `<button class="${skipSel ? "vote-btn" : "vote-btn btn-sec"}" onclick="castVote('skip')">
    <span>${skipSel ? "✅ " : "⏭ "}Пропустить голосование (никого не выгонять)</span>
    <span class="badge">${skipCount} гол.</span>
  </button>`;

  document.getElementById("vote-options").innerHTML = html;
}

function useAnalystCheck(targetId) {
  if (!roomData || roomData.phase !== "vote" || roomData.analystUsed) return;
  const roles = roomData.roles || {};
  if (roles[myId] !== "analyst") return;
  const targetPlayer = (roomData.players || {})[targetId];
  if (!targetPlayer) return;

  triggerHaptic("medium");
  playSfx("turn");

  const tRole = roles[targetId] || "civil";
  const tTeam = (ROLE_META[tRole] && ROLE_META[tRole].team) || "civil";
  const verdict = tTeam === "civil"
    ? "🛡️ Команда Мирных"
    : "⚠️ Чужой (Не из команды Мирных)";

  db.ref("rooms/" + currentRoom).update({
    analystUsed: true,
    analystResult: {
      targetId: targetId,
      targetNick: targetPlayer.nick,
      verdict: verdict
    }
  });
}

function renderTallyBox() {
  const td = roomData.tallyData || {};
  const listEl = document.getElementById("tally-votes-list");
  const lines = td.lines || [];
  listEl.innerHTML = lines.map(l => `<div class="player-item"><span>${escapeHtml(l.label)}</span><span class="badge">${l.count} гол.</span></div>`).join("");

  const vBox = document.getElementById("tally-verdict-box");
  document.getElementById("tally-verdict-title").textContent = td.title || "Итог голосования";
  document.getElementById("tally-verdict-sub").textContent = td.sub || "";

  const tKey = `${roomData.roundNum}_${roomData.stage}`;
  if (tKey !== lastTallyRevealKey) {
    lastTallyRevealKey = tKey;
    vBox.classList.remove("tally-step-visible");
    vBox.classList.add("tally-step-hidden");
    if (tallyRevealTimer) clearTimeout(tallyRevealTimer);
    tallyRevealTimer = setTimeout(() => {
      vBox.classList.remove("tally-step-hidden");
      vBox.classList.add("tally-step-visible");
    }, 1800);
  }
}

function renderAssociationsFeed() {
  const feedEl = document.getElementById("feed-list");
  const raw = roomData.associations || {};
  const entries = Object.keys(raw).map(k => ({ key: k, ...raw[k] }));
  entries.sort((a, b) => (b.ts || 0) - (a.ts || 0));

  if (entries.length === 0) {
    feedEl.innerHTML = `<p class="sub">Ассоциаций пока нет — ждём первый ход!</p>`;
    return;
  }

  let html = "";
  entries.forEach(item => {
    const reactions = item.reactions || {};
    const emojis = ["👍", "🤔", "😂", "🔥"];
    let reactHtml = "";
    emojis.forEach(em => {
      const usersMap = reactions[em] || {};
      const cnt = Object.keys(usersMap).length;
      const activeCls = usersMap[myId] ? " active" : "";
      reactHtml += `<button class="react-btn${activeCls}" onclick="toggleReaction('${item.key}', '${em}')">${em}${cnt > 0 ? " " + cnt : ""}</button>`;
    });

    const textCls = item.skipped ? "feed-text feed-skipped" : "feed-text";
    html += `<div class="feed-msg">
      <div class="feed-head">
        <strong>${escapeHtml(item.nick)}</strong>
        <span>Круг ${item.round || 1}</span>
      </div>
      <div class="${textCls}">${escapeHtml(item.text)}</div>
      <div class="reactions">${reactHtml}</div>
    </div>`;
  });
  feedEl.innerHTML = html;
}

function toggleReaction(assocKey, emoji) {
  if (!currentRoom || !assocKey) return;
  triggerHaptic("light");
  playSfx("click");
  const ref = db.ref(`rooms/${currentRoom}/associations/${assocKey}/reactions/${emoji}/${myId}`);
  ref.once("value").then(snap => {
    if (snap.exists()) ref.remove();
    else ref.set(true);
  });
}

function renderChats(amAlive) {
  const chatBox = document.getElementById("chat-box");
  const chatRaw = roomData.chat || {};
  const chatList = Object.values(chatRaw).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  chatBox.innerHTML = chatList.map(m => {
    const vipCls = m.isVip ? " vip-msg" : "";
    return `<div class="chat-line${vipCls}"><strong>${escapeHtml(m.nick)}:</strong> ${escapeHtml(m.text)}</div>`;
  }).join("");
  chatBox.scrollTop = chatBox.scrollHeight;

  const ghostCard = document.getElementById("ghost-chat-card");
  ghostCard.classList.toggle("hidden", amAlive);
  if (!amAlive) {
    const gBox = document.getElementById("ghost-chat-box");
    const gRaw = roomData.ghostChat || {};
    const gList = Object.values(gRaw).sort((a, b) => (a.ts || 0) - (b.ts || 0));
    gBox.innerHTML = gList.map(m => `<div class="ghost-line"><strong>👻 ${escapeHtml(m.nick)}:</strong> ${escapeHtml(m.text)}</div>`).join("");
    gBox.scrollTop = gBox.scrollHeight;
  }
}

function submitAssociation() {
  if (!roomData || roomData.phase !== "turns") return;
  const turnOrder = roomData.turnOrder || [];
  if (turnOrder[roomData.turnIndex || 0] !== myId) return;

  const inp = document.getElementById("assoc-input");
  const text = inp.value.trim();
  if (!text) return;

  const secret = (roomData.word || "").trim().toLowerCase();
  const roles = roomData.roles || {};
  if (roles[myId] !== "larper" && secret && text.toLowerCase().includes(secret)) {
    triggerHaptic("error");
    alert("Нельзя писать само загаданное слово!");
    return;
  }

  inp.value = "";
  triggerHaptic("medium");
  playSfx("click");
  advanceTurn(myId, text, false);
}

function skipMyTurn() {
  if (!roomData || roomData.phase !== "turns") return;
  const turnOrder = roomData.turnOrder || [];
  if (turnOrder[roomData.turnIndex || 0] !== myId) return;
  triggerHaptic("light");
  advanceTurn(myId, "⏭ Пропустил ход", true);
}

function advanceTurn(playerId, text, skipped) {
  const players = roomData.players || {};
  const pObj = players[playerId] || { nick: "Игрок" };
  const s = roomData.settings || {};
  const maxRounds = Number(s.rounds) || 2;
  const turnSec = Number(s.turnTime) || 40;
  const curRound = Number(roomData.currentRound) || 1;
  const curStage = Number(roomData.stage) || 1;

  const newKey = db.ref("rooms/" + currentRoom + "/associations").push().key;
  const updates = {
    ["associations/" + newKey]: {
      uid: playerId,
      nick: pObj.nick,
      text: text,
      skipped: Boolean(skipped),
      round: curRound,
      stage: curStage,
      ts: Date.now()
    },
    lastActivity: Date.now()
  };

  const existing = roomData.associations ? Object.keys(roomData.associations).map(k => ({ key: k, ...roomData.associations[k] })) : [];
  existing.push({ key: newKey, round: curRound, stage: curStage, ts: Date.now() });
  const roundTags = [];
  existing.forEach(item => {
    const tag = `${item.stage || 1}_${item.round || 1}`;
    if (!roundTags.includes(tag)) roundTags.push(tag);
  });
  if (roundTags.length > 2) {
    const keepTags = new Set(roundTags.slice(-2));
    existing.forEach(item => {
      const tag = `${item.stage || 1}_${item.round || 1}`;
      if (!keepTags.has(tag) && item.key !== newKey) {
        updates["associations/" + item.key] = null;
      }
    });
  }

  const order = roomData.turnOrder || [];
  let nextIdx = (Number(roomData.turnIndex) || 0) + 1;
  while (nextIdx < order.length && !(players[order[nextIdx]] && players[order[nextIdx]].alive)) {
    nextIdx++;
  }

  if (nextIdx < order.length) {
    updates.turnIndex = nextIdx;
    updates.phaseEnd = Date.now() + turnSec * 1000;
  } else if (curRound < maxRounds) {
    let firstAlive = 0;
    while (firstAlive < order.length && !(players[order[firstAlive]] && players[order[firstAlive]].alive)) {
      firstAlive++;
    }
    updates.currentRound = curRound + 1;
    updates.turnIndex = firstAlive;
    updates.phaseEnd = Date.now() + turnSec * 1000;
  } else {
    const voteSec = Number(s.voteTime) || 30;
    updates.phase = "vote";
    updates.votes = null;
    updates.phaseEnd = Date.now() + voteSec * 1000;
  }

  db.ref("rooms/" + currentRoom).update(updates);
}

function sendChat() {
  const inp = document.getElementById("chat-input");
  const text = inp.value.trim();
  if (!text || !currentRoom || !roomData) return;
  const me = (roomData.players || {})[myId];
  if (!me || !me.alive) return;

  inp.value = "";
  triggerHaptic("light");
  playSfx("click");

  const msgs = roomData.chat ? Object.keys(roomData.chat) : [];
  const updates = {};
  if (msgs.length >= 25) {
    updates["chat/" + msgs[0]] = null;
  }
  const key = db.ref("rooms/" + currentRoom + "/chat").push().key;
  updates["chat/" + key] = {
    uid: myId,
    nick: me.nick,
    text: text,
    isVip: Boolean(me.isVip),
    ts: Date.now()
  };
  db.ref("rooms/" + currentRoom).update(updates);
}

function sendQuickChat(phrase) {
  if (!currentRoom || !roomData) return;
  const me = (roomData.players || {})[myId];
  if (!me || !me.alive) return;
  triggerHaptic("light");
  playSfx("click");
  const key = db.ref("rooms/" + currentRoom + "/chat").push().key;
  db.ref("rooms/" + currentRoom + "/chat/" + key).set({
    uid: myId,
    nick: me.nick,
    text: phrase,
    isVip: Boolean(me.isVip),
    ts: Date.now()
  });
}

function sendGhostChat() {
  const inp = document.getElementById("ghost-chat-input");
  const text = inp.value.trim();
  if (!text || !currentRoom || !roomData) return;
  const me = (roomData.players || {})[myId];
  if (!me || me.alive) return;

  inp.value = "";
  triggerHaptic("light");
  const key = db.ref("rooms/" + currentRoom + "/ghostChat").push().key;
  db.ref("rooms/" + currentRoom + "/ghostChat/" + key).set({
    uid: myId,
    nick: me.nick,
    text: text,
    ts: Date.now()
  });
}

function castVote(targetId) {
  if (!roomData || roomData.phase !== "vote") return;
  const me = (roomData.players || {})[myId];
  if (!me || !me.alive) return;

  triggerHaptic("medium");
  playSfx("click");

  db.ref(`rooms/${currentRoom}/votes/${myId}`).set(targetId).then(() => {
    if (roomData.host === myId) {
      checkAllVoted();
    }
  });
}

function checkAllVoted() {
  if (!roomData || roomData.phase !== "vote") return;
  const aliveIds = Object.values(roomData.players || {}).filter(p => p.alive).map(p => p.id);
  const votes = roomData.votes || {};
  const allDone = aliveIds.every(id => Boolean(votes[id]));
  if (allDone) {
    processVoteTally();
  }
}

function processVoteTally() {
  if (!roomData || roomData.phase !== "vote") return;
  const players = roomData.players || {};
  const roles = roomData.roles || {};
  const votes = roomData.votes || {};
  const tally = {};

  Object.values(votes).forEach(target => {
    tally[target] = (tally[target] || 0) + 1;
  });

  const lines = [];
  let maxVotes = 0;
  let leaders = [];

  Object.keys(tally).forEach(t => {
    const cnt = tally[t];
    const label = t === "skip" ? "⏭ Пропуск голосования" : (players[t] ? players[t].nick : "Игрок");
    lines.push({ label, count: cnt });
    if (cnt > maxVotes) {
      maxVotes = cnt;
      leaders = [t];
    } else if (cnt === maxVotes) {
      leaders.push(t);
    }
  });

  lines.sort((a, b) => b.count - a.count);

  let title = "";
  let sub = "";
  let eliminatedId = "";

  if (leaders.length !== 1 || leaders[0] === "skip" || maxVotes === 0) {
    title = "🤝 Никто не выбыл!";
    sub = "Голоса разделились или большинство выбрало пропуск.";
  } else {
    eliminatedId = leaders[0];
    const victim = players[eliminatedId];
    const vRole = roles[eliminatedId] || "civil";
    const vMeta = ROLE_META[vRole] || ROLE_META.civil;
    title = `🚪 Выбывает: ${victim ? victim.nick : "Игрок"}`;
    sub = `Его роль: ${vMeta.label}`;
  }

  db.ref("rooms/" + currentRoom).update({
    phase: "tally",
    phaseEnd: Date.now() + 6000,
    tallyData: {
      lines: lines,
      title: title,
      sub: sub,
      eliminatedId: eliminatedId
    }
  });
}

function finishTallyStep() {
  if (!roomData || roomData.phase !== "tally" || roomData.host !== myId) return;
  const td = roomData.tallyData || {};
  const eliminatedId = td.eliminatedId || "";
  const players = { ...(roomData.players || {}) };
  const roles = roomData.roles || {};
  const s = roomData.settings || {};

  if (eliminatedId && players[eliminatedId]) {
    players[eliminatedId] = { ...players[eliminatedId], alive: false };
    const vRole = roles[eliminatedId] || "civil";

    if (vRole === "joker") {
      endMatch("joker", `🃏 Джокер (${players[eliminatedId].nick}) добился своего изгнания и победил в одиночку!`, players, eliminatedId);
      return;
    }
  }

  const aliveNow = Object.values(players).filter(p => p.alive);
  const aliveLarpers = aliveNow.filter(p => roles[p.id] === "larper");
  const aliveCivils = aliveNow.filter(p => (ROLE_META[roles[p.id]] || ROLE_META.civil).team === "civil");

  if (aliveLarpers.length === 0) {
    endMatch("civil", "🛡️ Все Ларперы разоблачены и изгнаны!", players);
    return;
  }

  if (aliveLarpers.length >= aliveCivils.length) {
    endMatch("larper", "🎭 Ларперы сравнялись по числу с мирными и захватили стол!", players);
    return;
  }

  const order = roomData.turnOrder || [];
  let firstAlive = 0;
  while (firstAlive < order.length && !(players[order[firstAlive]] && players[order[firstAlive]].alive)) {
    firstAlive++;
  }
  const turnSec = Number(s.turnTime) || 40;

  db.ref("rooms/" + currentRoom).update({
    phase: "turns",
    stage: (Number(roomData.stage) || 1) + 1,
    currentRound: 1,
    turnIndex: firstAlive,
    players: players,
    votes: null,
    tallyData: null,
    lastTallySummary: td.title ? `${td.title} (${td.sub})` : null,
    phaseEnd: Date.now() + turnSec * 1000
  });
}

function endMatch(winnerTeam, reason, updatedPlayers, jokerWinnerId) {
  const roles = roomData.roles || {};
  const finalPlayers = { ...updatedPlayers };

  Object.keys(finalPlayers).forEach(uid => {
    const r = roles[uid] || "civil";
    const t = (ROLE_META[r] && ROLE_META[r].team) || "civil";
    let addPts = 0;
    if (winnerTeam === "joker" && uid === jokerWinnerId) addPts = 3;
    else if (winnerTeam === "civil" && t === "civil") addPts = 1;
    else if (winnerTeam === "larper" && r === "larper") addPts = 2;

    finalPlayers[uid] = {
      ...finalPlayers[uid],
      score: (Number(finalPlayers[uid].score) || 0) + addPts
    };
  });

  db.ref("rooms/" + currentRoom).update({
    status: "end",
    phase: "end",
    winner: winnerTeam,
    winReason: reason,
    players: finalPlayers,
    lastActivity: Date.now()
  });
}

let lastAwardedRoundKey = "";
function renderEndScreen() {
  const w = roomData.winner || "civil";
  const roles = roomData.roles || {};
  const myRole = roles[myId] || "civil";
  const myTeam = (ROLE_META[myRole] && ROLE_META[myRole].team) || "civil";

  const titleEl = document.getElementById("end-title");
  if (w === "joker") titleEl.textContent = "🃏 Соло-победа Джокера!";
  else if (w === "civil") titleEl.textContent = "🛡️ Победа Команды Мирных!";
  else titleEl.textContent = "🎭 Победа Ларперов!";

  document.getElementById("end-reason").textContent = roomData.winReason || "";
  document.getElementById("end-word").textContent = roomData.word || "—";

  const awardKey = `${roomData.code}_${roomData.roundNum || 1}`;
  if (lastAwardedRoundKey !== awardKey) {
    lastAwardedRoundKey = awardKey;
    let xpGain = 5;
    if (w === "joker" && myRole === "joker") xpGain += 20;
    else if (w === "civil" && myTeam === "civil") xpGain += 10;
    else if (w === "larper" && myRole === "larper") xpGain += 10;

    playSfx("win");
    triggerHaptic("success");
    db.ref("users/" + myId + "/xp").set((Number(userProfile.xp) || 0) + xpGain);
  }

  const players = Object.values(roomData.players || {}).sort((a, b) => (b.score || 0) - (a.score || 0));
  let html = "";
  players.forEach(p => {
    const r = roles[p.id] || "civil";
    const meta = ROLE_META[r] || ROLE_META.civil;
    const frameCls = p.frameClass ? ` ${escapeHtml(p.frameClass)}` : "";
    html += `<div class="player-item${frameCls}">
      <div>
        ${formatPlayerNameHtml(p)}
        <div style="margin-top:3px;"><span class="badge ${meta.badgeCls}">${meta.label}</span></div>
      </div>
      <span class="badge badge-score">⭐ ${p.score || 0}</span>
    </div>`;
  });
  document.getElementById("end-roles").innerHTML = html;

  const isHost = roomData.host === myId;
  document.getElementById("btn-play-again").classList.toggle("hidden", !isHost);
}

function resetToLobby() {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("medium");
  playSfx("click");

  const players = { ...(roomData.players || {}) };
  Object.keys(players).forEach(uid => {
    players[uid] = { ...players[uid], alive: true };
  });

  db.ref("rooms/" + currentRoom).update({
    status: "lobby",
    phase: "lobby",
    players: players,
    associations: null,
    votes: null,
    chat: null,
    ghostChat: null,
    tallyData: null,
    lastTallySummary: null,
    winner: null,
    winReason: null,
    lastActivity: Date.now()
  });
}

function startTimerLoop() {
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    if (!roomData || roomData.status !== "game") return;
    const leftMs = (Number(roomData.phaseEnd) || 0) - Date.now();
    const leftSec = Math.max(0, Math.ceil(leftMs / 1000));
    document.getElementById("timer-display").textContent = leftSec + "с";

    if (leftSec <= 0 && roomData.host === myId) {
      if (roomData.phase === "leader_pick") {
        leaderChooseWord(0);
      } else if (roomData.phase === "turns") {
        const order = roomData.turnOrder || [];
        const activeId = order[roomData.turnIndex || 0];
        if (activeId) advanceTurn(activeId, "⏰ Время вышло", true);
      } else if (roomData.phase === "vote") {
        processVoteTally();
      } else if (roomData.phase === "tally") {
        finishTallyStep();
      }
    }
  }, 500);
}

initUser();

