
// ============================================================================
// ЛАРПЕР 1.0 — МОДУЛЬ ПРОФИЛЯ, VIP (STARS), ADSGRAM, ЗВУКА И АДМИН-ПАНЕЛИ
// ============================================================================

const BOT_USERNAME = "Larper_play_bot";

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

let vibroEnabled = localStorage.getItem("larper_vibro") !== "0";

function toggleVibroSetting() {
  vibroEnabled = !vibroEnabled;
  localStorage.setItem("larper_vibro", vibroEnabled ? "1" : "0");
  const btn = document.getElementById("btn-toggle-vibro");
  if (btn) {
    btn.textContent = vibroEnabled ? "✅ Вкл" : "❌ Выкл";
    btn.className = vibroEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
  }
  if (vibroEnabled) triggerHaptic("medium");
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

function toggleRulesModal(show) {
  if (show) triggerHaptic("light");
  document.getElementById("modal-rules").classList.toggle("hidden", !show);
}

function toggleSettingsModal(show) {
  if (show) triggerHaptic("light");
  document.getElementById("modal-settings").classList.toggle("hidden", !show);
}

const ADMIN_TG_ID = "tg_5334002062";
const ADSGRAM_BLOCK_ID = "67146";
const STARS_WORKER_URL = "https://larper.elisejfrolin.workers.dev";

const LEVELS = [
  { lvl: 0, xp: 0, title: "Новичок", colorName: "", frameName: "", textName: "" },
  { lvl: 1, xp: 100, title: "Сыщик-стажёр", colorName: "Мята", frameName: "Мята", textName: "Мятный" },
  { lvl: 2, xp: 250, title: "Наблюдатель", colorName: "Небо", frameName: "Небо", textName: "Небесный" },
  { lvl: 3, xp: 450, title: "Следопыт", colorName: "Сирень", frameName: "Сирень", textName: "Сиреневый" },
  { lvl: 4, xp: 700, title: "Мастер блефа", colorName: "Персик", frameName: "Персик", textName: "Персиковый" },
  { lvl: 5, xp: 1000, title: "Детектив", colorName: "Лимон", frameName: "Лимон", textName: "Лимонный" },
  { lvl: 6, xp: 1400, title: "Тень", colorName: "Бирюза", frameName: "Бирюза", textName: "Бирюзовый" },
  { lvl: 7, xp: 1900, title: "Агент", colorName: "Роза", frameName: "Роза", textName: "Розовый" },
  { lvl: 8, xp: 2500, title: "Стратег", colorName: "Индиго", frameName: "Индиго", textName: "Индиго" },
  { lvl: 9, xp: 3200, title: "Магистр лжи", colorName: "Коралл", frameName: "Коралл", textName: "Коралловый" },
  { lvl: 10, xp: 4000, title: "Легенда ЛАРПЕРА", colorName: "Звезда", frameName: "Звезда", textName: "Золотистый" }
];

const VIP_NICK_STYLES = [
  { id: "nick-vip-neon", name: "👑 Неон" },
  { id: "nick-vip-gold", name: "👑 Золото" },
  { id: "nick-vip-cyber", name: "👑 Кибер" },
  { id: "nick-vip-fire", name: "👑 Огонь" },
  { id: "nick-vip-frost", name: "👑 Мороз" }
];

const VIP_FRAME_STYLES = [
  { id: "frame-vip-neon", name: "👑 Неон" },
  { id: "frame-vip-gold", name: "👑 Золото" },
  { id: "frame-vip-cyber", name: "👑 Кибер" },
  { id: "frame-vip-emerald", name: "👑 Изумруд" },
  { id: "frame-vip-newyear", name: "👑 Мороз" }
];

const VIP_TEXT_STYLES = [
  { id: "text-vip-gold", name: "👑 Золотой текст" },
  { id: "text-vip-frost", name: "👑 Морозный текст" }
];

const BADGES_CATALOG = [
  { id: "", name: "Без значка", icon: "", reqLvl: 0, vipOnly: false },
  { id: "⚡", name: "Молния (5ур)", icon: "⚡", reqLvl: 5, vipOnly: false },
  { id: "🦊", name: "Лис (5ур)", icon: "🦊", reqLvl: 5, vipOnly: false },
  { id: "🎯", name: "Снайпер (10ур)", icon: "🎯", reqLvl: 10, vipOnly: false },
  { id: "🌟", name: "Звезда (10ур)", icon: "🌟", reqLvl: 10, vipOnly: false },
  { id: "💎", name: "Алмаз", icon: "💎", reqLvl: 0, vipOnly: true },
  { id: "🔥", name: "Огонь", icon: "🔥", reqLvl: 0, vipOnly: true },
  { id: "❄️", name: "Снежинка", icon: "❄️", reqLvl: 0, vipOnly: true },
  { id: "🏆", name: "Кубок", icon: "🏆", reqLvl: 0, vipOnly: true }
];

const VIP_FIFTH_REACTIONS = ["🔥", "💎", "👑", "🫡", "🤯", "💜"];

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
  activeBadge: "",
  vipReaction: "🔥"
};

let nyThemeEnabled = localStorage.getItem("larper_ny") !== "0";
let soundEnabled = localStorage.getItem("larper_sound") === "1";
let musicEnabled = localStorage.getItem("larper_music") === "1";
let feedbackType = "idea";
let currentAdminTab = "radar";
let audioCtx = null;
let musicInterval = null;
let bonusTimerInterval = null;

// ============================================================================
// ИНИЦИАЛИЗАЦИЯ ПОЛЬЗОВАТЕЛЯ И ОНЛАЙНА
// ============================================================================

function initProfileSystem() {
  applyNewYearTheme();
  updateSoundButton();
  updateMusicButton();

  const idLabel = document.getElementById("settings-my-id");
  if (idLabel) {
    idLabel.textContent = myId;
    idLabel.style.cursor = "pointer";
    idLabel.onclick = () => {
      fallbackCopy(myId);
      idLabel.textContent = "✅ Скопировано!";
      setTimeout(() => { idLabel.textContent = myId; }, 1500);
    };
  }

  if (myId === ADMIN_TG_ID) {
    const adminBtn = document.getElementById("btn-admin-open");
    if (adminBtn) adminBtn.classList.remove("hidden");
  }

  db.ref("users/" + myId).on("value", snap => {
    const val = snap.val() || {};
    userProfile = Object.assign({
      xp: 0,
      vipUntil: 0,
      banned: false,
      lastBonusAt: 0,
      tempFrameUntil: 0,
      levelChoices: {},
      activeColor: "",
      activeFrame: "",
      activeText: "",
      activeBadge: "",
      vipReaction: "🔥"
    }, val);

    if (userProfile.banned && myId !== ADMIN_TG_ID) {
      document.body.innerHTML = "<div style='padding:30px;text-align:center;color:#ef4444;font-weight:800;font-size:18px;'>⛔ Ваш аккаунт заблокирован администратором.</div>";
      return;
    }

    // Если VIP истёк — очищаем VIP-оформление
    if (!isUserVip()) {
      const cleanup = {};
      if (String(userProfile.activeColor).startsWith("nick-vip-")) cleanup.activeColor = "";
      if (String(userProfile.activeText).startsWith("text-vip-")) cleanup.activeText = "";
      if (String(userProfile.activeFrame).startsWith("frame-vip-") && Date.now() > (Number(userProfile.tempFrameUntil) || 0)) {
        cleanup.activeFrame = "";
      }
      const badgeObj = BADGES_CATALOG.find(b => b.id === userProfile.activeBadge);
      if (badgeObj && badgeObj.vipOnly) cleanup.activeBadge = "";
      if (Object.keys(cleanup).length > 0) {
        db.ref("users/" + myId).update(cleanup);
      }
    }

    applyActiveTextTheme();
    renderProfileModal();
  });

  // Регистрация присутствия онлайн
  const presRef = db.ref("presence/" + myId);
  db.ref(".info/connected").on("value", snap => {
    if (snap.val() === true) {
      presRef.onDisconnect().remove();
      presRef.set({ name: getNick(), at: Date.now() });
    }
  });

  // Глобальное объявление
  db.ref("config/announcement").on("value", snap => {
    const txt = snap.val();
    const box = document.getElementById("global-announcement");
    if (!box) return;
    if (txt && String(txt).trim()) {
      box.textContent = "📢 " + String(txt).trim();
      box.classList.remove("hidden");
    } else {
      box.classList.add("hidden");
    }
  });

  loadPublicRooms();
  startBonusCountdownLoop();
}

function isUserVip() {
  return (Number(userProfile.vipUntil) || 0) > Date.now();
}

function getLevelInfo(xp) {
  const safeXp = Math.max(0, Number(xp) || 0);
  let cur = LEVELS[0];
  let next = LEVELS[1] || null;
  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].xp) {
      cur = LEVELS[i];
      next = LEVELS[i + 1] || null;
    }
  }
  return { cur, next, xp: safeXp };
}

function applyActiveTextTheme() {
  const classesToRemove = [];
  document.body.classList.forEach(cls => {
    if (cls.startsWith("text-lvl-") || cls.startsWith("text-vip-")) classesToRemove.push(cls);
  });
  classesToRemove.forEach(c => document.body.classList.remove(c));
  if (userProfile.activeText) {
    document.body.classList.add(userProfile.activeText);
  }
}

function formatPlayerNameHtml(name, meta) {
  const safeName = escapeHtmlText(name || "Игрок");
  if (!meta) return safeName;
  const isVip = (Number(meta.vipUntil) || 0) > Date.now();
  const colorCls = meta.activeColor || "";
  const badge = meta.activeBadge || "";
  const crown = isVip ? "👑" : "";
  return crown + "<span class='" + escapeHtmlText(colorCls) + "'>" + safeName + "</span>" + (badge ? " " + escapeHtmlText(badge) : "");
}

function escapeHtmlText(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getMyPublicMeta() {
  return {
    vipUntil: isUserVip() ? Number(userProfile.vipUntil) : 0,
    activeColor: userProfile.activeColor || "",
    activeFrame: getEffectiveFrame(),
    activeBadge: userProfile.activeBadge || "",
    vipReaction: isUserVip() ? (userProfile.vipReaction || "🔥") : ""
  };
}

function getEffectiveFrame() {
  const f = userProfile.activeFrame || "";
  if (f === "frame-vip-neon" && !isUserVip() && Date.now() > (Number(userProfile.tempFrameUntil) || 0)) {
    return "";
  }
  return f;
}

// ============================================================================
// КОМПАКТНЫЙ ПРОФИЛЬ, ВЫБОР НАГРАД ЗА УРОВЕНЬ И ЭКСКЛЮЗИВЫ VIP
// ============================================================================

function toggleProfileModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    renderProfileModal();
  }
  document.getElementById("modal-profile").classList.toggle("hidden", !show);
}

function renderProfileModal() {
  const modal = document.getElementById("modal-profile");
  if (!modal) return;

  const { cur, next, xp } = getLevelInfo(userProfile.xp);
  const vip = isUserVip();
  const choices = userProfile.levelChoices || {};

  // Бейдж статуса VIP
  const vipBadge = document.getElementById("profile-vip-badge");
  if (vipBadge) {
    if (vip) {
      const daysLeft = Math.max(1, Math.ceil((Number(userProfile.vipUntil) - Date.now()) / (24 * 60 * 60 * 1000)));
      vipBadge.textContent = "👑 VIP (" + daysLeft + " дн.)";
      vipBadge.className = "badge badge-score";
    } else {
      vipBadge.textContent = "Обычный";
      vipBadge.className = "badge";
    }
  }

  // Превью карточки игрока
  const previewCard = document.getElementById("profile-preview-card");
  if (previewCard) {
    previewCard.className = "role-box profile-preview " + getEffectiveFrame();
  }
  const previewName = document.getElementById("profile-preview-name");
  if (previewName) {
    previewName.innerHTML = formatPlayerNameHtml(getNick(), getMyPublicMeta());
  }

  const lvlLabel = document.getElementById("profile-level-label");
  const xpFill = document.getElementById("profile-xp-fill");
  if (lvlLabel && xpFill) {
    if (next) {
      const prevXp = cur.xp;
      const pct = Math.min(100, Math.max(0, Math.round(((xp - prevXp) / (next.xp - prevXp)) * 100)));
      lvlLabel.textContent = "Ур. " + cur.lvl + " (" + cur.title + ") • " + xp + " / " + next.xp + " XP";
      xpFill.style.width = pct + "%";
    } else {
      lvlLabel.textContent = "Ур. 10 (" + cur.title + ") • " + xp + " XP (МАКС)";
      xpFill.style.width = "100%";
    }
  }

  // Блок VIP-эксклюзивов (показывается только обладателям VIP)
  const vipArea = document.getElementById("vip-exclusives-area");
  if (vipArea) {
    vipArea.classList.toggle("hidden", !vip);
    if (vip) {
      renderVipExclusives();
    }
  }

  // Собираем ТОЛЬКО уже открытые награды игрока
  const unlockedColors = [{ id: "", label: "Стандарт" }];
  const unlockedFrames = [{ id: "", label: "Без рамки" }];
  const unlockedTexts = [{ id: "", label: "Стандартный" }];

  if (!vip && Date.now() < (Number(userProfile.tempFrameUntil) || 0)) {
    unlockedFrames.push({ id: "frame-vip-neon", label: "⚡ Неон (24ч)" });
  }

  for (let l = 1; l <= cur.lvl; l++) {
    const info = LEVELS[l];
    const picked = choices["lvl_" + l];
    if (picked === "color") unlockedColors.push({ id: "nick-lvl-" + l, label: info.colorName + " (Ур." + l + ")" });
    if (picked === "frame") unlockedFrames.push({ id: "frame-lvl-" + l, label: info.frameName + " (Ур." + l + ")" });
    if (picked === "text") unlockedTexts.push({ id: "text-lvl-" + l, label: info.textName + " (Ур." + l + ")" });
  }

  renderStylePills("profile-active-colors", unlockedColors, userProfile.activeColor || "", "activeColor");
  renderStylePills("profile-active-frames", unlockedFrames, getEffectiveFrame(), "activeFrame");
  renderStylePills("profile-active-texts", unlockedTexts, userProfile.activeText || "", "activeText");

  // Значки возле ника
  const badgesGrid = document.getElementById("profile-badges-grid");
  if (badgesGrid) {
    badgesGrid.innerHTML = "";
    BADGES_CATALOG.forEach(b => {
      const unlocked = b.vipOnly ? vip : (cur.lvl >= b.reqLvl);
      const pill = document.createElement("div");
      const isSelected = (userProfile.activeBadge || "") === b.id;
      pill.className = "pill" + (isSelected ? " selected" : "") + (!unlocked ? " locked" : "");
      pill.textContent = (b.icon ? b.icon + " " : "") + b.name + (!unlocked && b.vipOnly ? " (VIP)" : "");
      pill.onclick = () => {
        if (!unlocked) {
          if (b.vipOnly) openVipShop();
          else alert("Откроется на Ур. " + b.reqLvl + "!");
          return;
        }
        triggerHaptic("light");
        playSfx("click");
        db.ref("users/" + myId + "/activeBadge").set(b.id);
      };
      badgesGrid.appendChild(pill);
    });
  }

  // Прогресс уровней 1–10 с выбором 1 из 3 наград при достижении уровня
  const lvlsList = document.getElementById("profile-levels-list");
  if (lvlsList) {
    lvlsList.innerHTML = "";
    for (let i = 1; i <= 10; i++) {
      const info = LEVELS[i];
      const reached = cur.lvl >= i;
      const picked = choices["lvl_" + i];

      const item = document.createElement("div");
      item.className = "player-item";
      item.style.flexDirection = "column";
      item.style.alignItems = "stretch";
      item.style.gap = "6px";

      const topRow = document.createElement("div");
      topRow.style.cssText = "display:flex; justify-content:space-between; align-items:center;";
      const leftTxt = document.createElement("span");
      leftTxt.style.fontWeight = "700";
      leftTxt.textContent = (reached ? "✅ " : "🔒 ") + "Ур. " + i + " — " + info.title;
      const rightXp = document.createElement("span");
      rightXp.className = "badge";
      rightXp.textContent = info.xp + " XP";
      topRow.appendChild(leftTxt);
      topRow.appendChild(rightXp);
      item.appendChild(topRow);

      if (reached && !picked) {
        const subHint = document.createElement("div");
        subHint.style.cssText = "font-size:12px; color:#fde047; font-weight:600;";
        subHint.textContent = "🎁 Выбери 1 награду за уровень:";
        item.appendChild(subHint);

        const btnRow = document.createElement("div");
        btnRow.className = "pill-group-3";
        [
          { key: "color", label: "🎨 Ник: " + info.colorName },
          { key: "frame", label: "🖼️ Рамка: " + info.frameName },
          { key: "text", label: "✍️ Текст: " + info.textName }
        ].forEach(opt => {
          const cBtn = document.createElement("div");
          cBtn.className = "pill";
          cBtn.textContent = opt.label;
          cBtn.onclick = () => chooseLevelReward(i, opt.key);
          btnRow.appendChild(cBtn);
        });
        item.appendChild(btnRow);
      } else if (reached && picked) {
        const chosenTxt = document.createElement("div");
        chosenTxt.style.cssText = "font-size:12px; color:var(--hint);";
        const mapLabel = {
          color: "🎨 Открыт цвет ника «" + info.colorName + "»",
          frame: "🖼️ Открыта рамка «" + info.frameName + "»",
          text: "✍️ Открыт цвет текста «" + info.textName + "»"
        };
        chosenTxt.textContent = mapLabel[picked] || "Награда получена";
        item.appendChild(chosenTxt);
      }

      lvlsList.appendChild(item);
    }
  }

  updateBonusButtonState();
}

function renderVipExclusives() {
  // 5 VIP-градиентов ника
  const nGrid = document.getElementById("vip-nicks-grid");
  if (nGrid) {
    nGrid.innerHTML = "";
    VIP_NICK_STYLES.forEach(s => {
      const p = document.createElement("div");
      p.className = "pill" + ((userProfile.activeColor || "") === s.id ? " selected" : "");
      p.innerHTML = "<span class='" + s.id + "'>" + s.name + "</span>";
      p.onclick = () => {
        triggerHaptic("light");
        playSfx("click");
        db.ref("users/" + myId + "/activeColor").set(s.id);
      };
      nGrid.appendChild(p);
    });
  }

  // 5 VIP-рамок
  const fGrid = document.getElementById("vip-frames-grid");
  if (fGrid) {
    fGrid.innerHTML = "";
    VIP_FRAME_STYLES.forEach(s => {
      const p = document.createElement("div");
      p.className = "pill" + (getEffectiveFrame() === s.id ? " selected" : "");
      p.textContent = s.name;
      p.onclick = () => {
        triggerHaptic("light");
        playSfx("click");
        db.ref("users/" + myId + "/activeFrame").set(s.id);
      };
      fGrid.appendChild(p);
    });
  }

  // 2 VIP-цвета текста
  const tGrid = document.getElementById("vip-texts-grid");
  if (tGrid) {
    tGrid.innerHTML = "";
    VIP_TEXT_STYLES.forEach(s => {
      const p = document.createElement("div");
      p.className = "pill" + ((userProfile.activeText || "") === s.id ? " selected" : "");
      p.textContent = s.name;
      p.onclick = () => {
        triggerHaptic("light");
        playSfx("click");
        db.ref("users/" + myId + "/activeText").set(s.id);
      };
      tGrid.appendChild(p);
    });
  }

  // 5-я VIP-реакция
  const rGrid = document.getElementById("vip-reactions-grid");
  if (rGrid) {
    rGrid.innerHTML = "";
    const curReact = userProfile.vipReaction || "🔥";
    VIP_FIFTH_REACTIONS.forEach(em => {
      const p = document.createElement("div");
      p.className = "pill" + (curReact === em ? " selected" : "");
      p.textContent = "Реакция: " + em;
      p.onclick = () => {
        triggerHaptic("light");
        playSfx("click");
        db.ref("users/" + myId + "/vipReaction").set(em);
      };
      rGrid.appendChild(p);
    });
  }
}

function renderStylePills(containerId, items, currentVal, dbField) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = "";
  items.forEach(item => {
    const pill = document.createElement("div");
    pill.className = "pill" + (currentVal === item.id ? " selected" : "");
    pill.textContent = item.label;
    pill.onclick = () => {
      triggerHaptic("light");
      playSfx("click");
      db.ref("users/" + myId + "/" + dbField).set(item.id);
    };
    el.appendChild(pill);
  });
}

function chooseLevelReward(lvlNum, type) {
  triggerHaptic("success");
  playSfx("win");
  const upd = {};
  upd["levelChoices/lvl_" + lvlNum] = type;
  if (type === "color") upd.activeColor = "nick-lvl-" + lvlNum;
  if (type === "frame") upd.activeFrame = "frame-lvl-" + lvlNum;
  if (type === "text") upd.activeText = "text-lvl-" + lvlNum;
  db.ref("users/" + myId).update(upd);
}

// ============================================================================
// ЕЖЕДНЕВНЫЙ БОНУС + РЕКЛАМА ADSGRAM (BLOCK ID: 67146)
// ============================================================================

function startBonusCountdownLoop() {
  if (bonusTimerInterval) clearInterval(bonusTimerInterval);
  bonusTimerInterval = setInterval(updateBonusButtonState, 15000);
}

function updateBonusButtonState() {
  const btn = document.getElementById("btn-claim-bonus");
  if (!btn) return;
  const lastB = Number(userProfile.lastBonusAt) || 0;
  const cooldownMs = 24 * 60 * 60 * 1000;
  const diff = Date.now() - lastB;
  const vip = isUserVip();

  if (diff >= cooldownMs) {
    btn.disabled = false;
    btn.textContent = vip
      ? "👑 Ежедневный VIP-бонус: +100 XP (без рекламы)"
      : "🎬 Бонус: +50 XP + Неон-рамка на 24ч";
  } else {
    btn.disabled = true;
    const remMs = cooldownMs - diff;
    const hrs = Math.floor(remMs / (60 * 60 * 1000));
    const mins = Math.floor((remMs % (60 * 60 * 1000)) / (60 * 1000));
    btn.textContent = "⏳ Бонус через " + hrs + " ч. " + mins + " мин.";
  }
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

function addPlayerXp(amount) {
  if (!amount || amount <= 0) return;
  const mult = isUserVip() ? 1.5 : 1;
  const gained = Math.round(amount * mult);
  const newXp = (Number(userProfile.xp) || 0) + gained;
  db.ref("users/" + myId + "/xp").set(newXp);
}

// ============================================================================
// ПОКУПКА VIP ЗА TELEGRAM STARS (ЧЕРЕЗ CLOUDFLARE WORKER)
// ============================================================================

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

  if (!tg || !tg.openInvoice) {
    alert("Оплата Telegram Stars работает только внутри приложения Telegram!");
    return;
  }

  fetch(STARS_WORKER_URL + "/create-invoice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ userId: myId, planId: planId })
  })
    .then(res => res.json())
    .then(data => {
      if (!data || !data.invoiceLink) {
        alert("Не удалось создать счёт. Проверь настройки воркера.");
        return;
      }
      tg.openInvoice(data.invoiceLink, status => {
        if (status === "paid") {
          triggerHaptic("success");
          playSfx("win");
          toggleVipShopModal(false);
          alert("🎉 Оплата прошла успешно! VIP-статус активирован.");
        }
      });
    })
    .catch(() => {
      alert("Ошибка соединения с сервером оплаты. Попробуй позже.");
    });
}

// ============================================================================
// ОТКРЫТЫЕ КОМНАТЫ НА ГЛАВНОМ ЭКРАНЕ
// ============================================================================

function manualRefreshPublicRooms() {
  triggerHaptic("light");
  playSfx("click");
  loadPublicRooms();
}

function loadPublicRooms() {
  db.ref("rooms").orderByChild("isPublic").equalTo(true).limitToLast(15).on("value", snap => {
    const listEl = document.getElementById("public-rooms-list");
    const countEl = document.getElementById("public-rooms-count");
    if (!listEl || !countEl) return;

    const now = Date.now();
    const rooms = [];
    snap.forEach(child => {
      const r = child.val();
      if (!r || r.status !== "lobby") return;
      const pls = Object.values(r.players || {});
      if (pls.length === 0) return;
      const lastAct = Number(r.lastActivity) || 0;
      if (lastAct > 0 && now - lastAct > 15 * 60 * 1000) return;
      const maxP = (r.settings && r.settings.vipRoom) ? 12 : 10;
      if (pls.length >= maxP) return;
      rooms.push(r);
    });

    countEl.textContent = rooms.length;
    listEl.innerHTML = "";

    if (!rooms.length) {
      const empty = document.createElement("div");
      empty.className = "sub";
      empty.textContent = "Пока нет открытых комнат — создай свою первым!";
      listEl.appendChild(empty);
      return;
    }

    rooms.forEach(r => {
      const pls = Object.values(r.players || {});
      const maxP = (r.settings && r.settings.vipRoom) ? 12 : 10;
      const hostPl = r.players && r.players[r.host];
      const hostName = hostPl ? hostPl.name : "Хост";

      const row = document.createElement("div");
      row.className = "player-item";

      const left = document.createElement("div");
      const title = document.createElement("div");
      title.style.fontWeight = "700";
      title.textContent = ((r.settings && r.settings.vipRoom) ? "👑 " : "") + "Комната #" + r.code + " • " + pls.length + "/" + maxP + " чел.";
      const sub = document.createElement("div");
      sub.style.cssText = "font-size:12px; color:var(--hint);";
      sub.textContent = "Хост: " + hostName;
      left.appendChild(title);
      left.appendChild(sub);

      const joinBtn = document.createElement("button");
      joinBtn.className = "btn-sm";
      joinBtn.textContent = "Войти";
      joinBtn.onclick = () => {
        document.getElementById("input-code").value = r.code;
        joinRoom(false);
      };

      row.appendChild(left);
      row.appendChild(joinBtn);
      listEl.appendChild(row);
    });
  });
}

// ============================================================================
// НОВОГОДНЯЯ ТЕМА, ЗВУКИ И ФОНОВАЯ МУЗЫКА (WEB AUDIO API)
// ============================================================================

function toggleNewYearTheme() {
  nyThemeEnabled = !nyThemeEnabled;
  localStorage.setItem("larper_ny", nyThemeEnabled ? "1" : "0");
  applyNewYearTheme();
  triggerHaptic("light");
}

function applyNewYearTheme() {
  document.body.classList.toggle("theme-newyear", nyThemeEnabled);
  const snow = document.getElementById("snow-layer");
  if (snow) snow.classList.toggle("hidden", !nyThemeEnabled);
  const btn = document.getElementById("btn-toggle-ny");
  if (btn) {
    btn.textContent = nyThemeEnabled ? "✅ Вкл" : "❌ Выкл";
    btn.className = nyThemeEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
  }
}

function ensureAudioContext() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume();
  }
}

function toggleSoundSetting() {
  soundEnabled = !soundEnabled;
  localStorage.setItem("larper_sound", soundEnabled ? "1" : "0");
  updateSoundButton();
  if (soundEnabled) {
    ensureAudioContext();
    playSfx("click");
  }
}

function updateSoundButton() {
  const btn = document.getElementById("btn-toggle-sound");
  if (!btn) return;
  btn.textContent = soundEnabled ? "✅ Вкл" : "❌ Выкл";
  btn.className = soundEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
}

function toggleMusicSetting() {
  musicEnabled = !musicEnabled;
  localStorage.setItem("larper_music", musicEnabled ? "1" : "0");
  updateMusicButton();
  if (musicEnabled) {
    startAmbientMusic();
  } else {
    stopAmbientMusic();
  }
}

function updateMusicButton() {
  const btn = document.getElementById("btn-toggle-music");
  if (!btn) return;
  btn.textContent = musicEnabled ? "✅ Вкл" : "❌ Выкл";
  btn.className = musicEnabled ? "btn-sm btn-success" : "btn-sm btn-sec";
}

function startAmbientMusic() {
  stopAmbientMusic();
  ensureAudioContext();
  if (!audioCtx) return;
  const notes = [261.63, 329.63, 392.0, 493.88, 392.0, 329.63];
  let idx = 0;
  musicInterval = setInterval(() => {
    if (!musicEnabled || !audioCtx) return;
    try {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = notes[idx % notes.length];
      gain.gain.setValueAtTime(0.015, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0005, audioCtx.currentTime + 1.1);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 1.15);
      idx++;
    } catch (e) {}
  }, 1300);
}

function stopAmbientMusic() {
  if (musicInterval) {
    clearInterval(musicInterval);
    musicInterval = null;
  }
}

function playSfx(type) {
  if (!soundEnabled) return;
  try {
    ensureAudioContext();
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === "click") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(520, now);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "turn") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now);
      osc.frequency.setValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === "win") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.42);
    }
  } catch (e) {}
}

// ============================================================================
// ОБРАТНАЯ СВЯЗЬ (ИДЕИ / БАГИ) И АДМИН-ПАНЕЛЬ
// ============================================================================

function toggleFeedbackModal(show) {
  if (show) {
    triggerHaptic("light");
    document.getElementById("fb-status").classList.add("hidden");
  }
  document.getElementById("modal-feedback").classList.toggle("hidden", !show);
}

function selectFeedbackType(type) {
  feedbackType = type;
  document.getElementById("fb-type-idea").classList.toggle("selected", type === "idea");
  document.getElementById("fb-type-bug").classList.toggle("selected", type === "bug");
}

function submitFeedback() {
  const inp = document.getElementById("input-feedback");
  const st = document.getElementById("fb-status");
  const text = inp.value.trim();
  if (text.length < 4) {
    st.textContent = "Напиши хотя бы пару слов!";
    st.classList.remove("hidden");
    return;
  }

  db.ref("feedback").push({
    userId: myId,
    nick: getNick(),
    type: feedbackType,
    text: text,
    at: Date.now()
  }).then(() => {
    inp.value = "";
    st.textContent = "✅ Спасибо! Сообщение отправлено разработчику.";
    st.classList.remove("hidden");
    triggerHaptic("success");
    setTimeout(() => toggleFeedbackModal(false), 1200);
  });
}

function toggleAdminModal(show) {
  if (myId !== ADMIN_TG_ID) return;
  if (show) {
    triggerHaptic("medium");
    loadAdminData();
  }
  document.getElementById("modal-admin").classList.toggle("hidden", !show);
}

function switchAdminTab(tab) {
  currentAdminTab = tab;
  ["radar", "fb", "tools"].forEach(t => {
    document.getElementById("admin-tab-" + t).classList.toggle("selected", t === tab);
    document.getElementById("admin-pane-" + t).classList.toggle("hidden", t !== tab);
  });
}

function loadAdminData() {
  if (myId !== ADMIN_TG_ID) return;

  db.ref("presence").once("value").then(snap => {
    const badge = document.getElementById("admin-online-badge");
    if (badge) badge.textContent = "Онлайн: " + snap.numChildren();
  });

  db.ref("rooms").once("value").then(snap => {
    const list = document.getElementById("admin-rooms-list");
    if (!list) return;
    list.innerHTML = "";
    if (!snap.exists()) {
      list.innerHTML = "<div class='sub'>Активных комнат нет</div>";
      return;
    }
    snap.forEach(ch => {
      const r = ch.val();
      const pls = Object.values(r.players || {});
      const row = document.createElement("div");
      row.className = "player-item";
      const info = document.createElement("span");
      info.textContent = "#" + r.code + " (" + r.status + ") • " + pls.length + " чел.";
      const delBtn = document.createElement("button");
      delBtn.className = "btn-kick";
      delBtn.textContent = "Закрыть";
      delBtn.onclick = () => {
        db.ref("rooms/" + r.code).remove().then(() => loadAdminData());
      };
      row.appendChild(info);
      row.appendChild(delBtn);
      list.appendChild(row);
    });
  });

  db.ref("feedback").limitToLast(20).once("value").then(snap => {
    const list = document.getElementById("admin-fb-list");
    if (!list) return;
    list.innerHTML = "";
    if (!snap.exists()) {
      list.innerHTML = "<div class='sub'>Отзывов пока нет</div>";
      return;
    }
    const items = [];
    snap.forEach(ch => { items.push({ key: ch.key, val: ch.val() }); });
    items.reverse().forEach(({ key, val }) => {
      const box = document.createElement("div");
      box.className = "feed-msg";
      const head = document.createElement("div");
      head.className = "feed-head";
      head.textContent = (val.type === "bug" ? "🐞 Баг" : "💡 Идея") + " от " + (val.nick || "Игрок") + " (" + val.userId + ")";
      const body = document.createElement("div");
      body.style.cssText = "font-size:13px; margin:4px 0 8px;";
      body.textContent = val.text;

      const actions = document.createElement("div");
      actions.className = "row";
      const giftBtn = document.createElement("button");
      giftBtn.className = "btn-sm btn-success";
      giftBtn.textContent = "🎁 VIP 7д";
      giftBtn.onclick = () => {
        const until = Date.now() + 7 * 24 * 60 * 60 * 1000;
        db.ref("users/" + val.userId + "/vipUntil").set(until).then(() => alert("VIP на 7 дней выдан игроку " + val.userId));
      };
      const delBtn = document.createElement("button");
      delBtn.className = "btn-sm btn-sec";
      delBtn.textContent = "Удалить";
      delBtn.onclick = () => {
        db.ref("feedback/" + key).remove().then(() => loadAdminData());
      };
      actions.appendChild(giftBtn);
      actions.appendChild(delBtn);

      box.appendChild(head);
      box.appendChild(body);
      box.appendChild(actions);
      list.appendChild(box);
    });
  });
}

function adminCleanDeadRooms() {
  if (myId !== ADMIN_TG_ID) return;
  const now = Date.now();
  db.ref("rooms").once("value").then(snap => {
    const updates = {};
    snap.forEach(ch => {
      const r = ch.val();
      const pls = Object.values(r.players || {});
      const lastAct = Number(r.lastActivity) || 0;
      if (pls.length === 0 || (lastAct > 0 && now - lastAct > 30 * 60 * 1000)) {
        updates[ch.key] = null;
      }
    });
    db.ref("rooms").update(updates).then(() => {
      alert("Очищено комнат: " + Object.keys(updates).length);
      loadAdminData();
    });
  });
}

function adminSetAnnouncement() {
  if (myId !== ADMIN_TG_ID) return;
  const txt = document.getElementById("admin-announce-input").value.trim();
  db.ref("config/announcement").set(txt || null).then(() => alert("Объявление обновлено!"));
}

function adminGrantVip(days) {
  if (myId !== ADMIN_TG_ID) return;
  const tid = document.getElementById("admin-vip-id").value.trim();
  if (!tid) return;
  const until = days > 0 ? (Date.now() + days * 24 * 60 * 60 * 1000) : 0;
  db.ref("users/" + tid + "/vipUntil").set(until).then(() => {
    alert(days > 0 ? "VIP на " + days + " дн. выдан игроку " + tid : "VIP снят с " + tid);
  });
}

function adminResetXp() {
  if (myId !== ADMIN_TG_ID) return;
  const tid = document.getElementById("admin-reset-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid).update({
    xp: 0,
    lastBonusAt: 0,
    tempFrameUntil: 0,
    levelChoices: null,
    activeColor: "",
    activeFrame: "",
    activeText: "",
    activeBadge: ""
  }).then(() => alert("Опыт, награды и таймер бонуса игрока " + tid + " обнулены!"));
}

function adminToggleBan(banned) {
  if (myId !== ADMIN_TG_ID) return;
  const tid = document.getElementById("admin-ban-id").value.trim();
  if (!tid) return;
  db.ref("users/" + tid + "/banned").set(banned).then(() => {
    alert(banned ? "Игрок " + tid + " заблокирован!" : "Игрок " + tid + " разблокирован!");
  });
}

