
// ============================================================================
// ЛАРПЕР 1.0 — ИГРОВОЙ МОДУЛЬ (ЧАСТЬ 1: ЛОББИ, ЧАТ ЛОББИ, КОРОНА ХОСТА И НАСТРОЙКИ)
// Файл 3 из 3 (подключается после words.js и profile.js)
// ============================================================================

const TOPIC_NAMES = {
  games: "🎮 Игры",
  movies: "🎬 Фильмы",
  food: "🍕 Еда",
  jobs: "💼 Профессии",
  travel: "🌍 Путешествия",
  random: "🎲 Разное",
  newyear: "🎄 Новый год"
};

const ROLE_LABELS = {
  larper: "🎭 Ларпер",
  leader: "🎯 Ведущий (Мирный)",
  civil: "🛡️ Мирный",
  joker: "🃏 Джокер",
  analyst: "🕵️ Аналитик (Мирный)"
};

const BASE_REACTIONS = ["🤔", "👍", "😂", "👎"];

let currentRoom = null;
let roomRef = null;
let roomData = null;
let timerInterval = null;
let lastNotifiedTurnKey = "";
let lastAnimatedRoleKey = "";
let turnHandledKey = "";

const nickInputEl = document.getElementById("input-nick");
if (nickInputEl) {
  const savedNick = localStorage.getItem("larper_nick")
    || (tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user.first_name : "")
    || "";
  nickInputEl.value = savedNick;
}

(function checkStartParam() {
  let startCode = "";
  if (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) {
    startCode = String(tg.initDataUnsafe.start_param).trim();
  } else {
    const urlParams = new URLSearchParams(window.location.search);
    startCode = (urlParams.get("tgWebAppStartParam") || urlParams.get("room") || "").trim();
  }
  if (/^\d{4}$/.test(startCode)) {
    const codeInp = document.getElementById("input-code");
    if (codeInp) codeInp.value = startCode;
    setTimeout(() => joinRoom(true), 300);
  }
})();

function getNick() {
  const inp = document.getElementById("input-nick");
  const nick = (inp && inp.value.trim()) || "Игрок";
  localStorage.setItem("larper_nick", nick);
  return nick;
}

function normalizeWord(str) {
  return String(str || "").trim().toLowerCase().replace(/ё/g, "е");
}

function autoCorrectVipText(text, isVipPlayer) {
  const clean = String(text || "").trim();
  if (!isVipPlayer || !clean) return clean;
  let fixed = clean.charAt(0).toUpperCase() + clean.slice(1);
  if (!/[.!?…]$/.test(fixed)) {
    fixed += ".";
  }
  return fixed;
}

function getReactionsForCurrentUser() {
  const list = [...BASE_REACTIONS];
  if (typeof isUserVip === "function" && isUserVip()) {
    const extra = (typeof userProfile !== "undefined" && userProfile.vipReaction) || "🔥";
    if (!list.includes(extra)) list.push(extra);
  }
  return list;
}

function getAllVisibleReactionsForItem(item) {
  const list = [...BASE_REACTIONS];
  const reacts = (item && item.reactions) || {};
  Object.keys(reacts).forEach(em => {
    if (!list.includes(em) && Object.keys(reacts[em] || {}).length > 0) {
      list.push(em);
    }
  });
  if (typeof isUserVip === "function" && isUserVip()) {
    const myExtra = (typeof userProfile !== "undefined" && userProfile.vipReaction) || "🔥";
    if (!list.includes(myExtra)) list.push(myExtra);
  }
  return list;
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
    const el = document.getElementById(s);
    if (el) el.classList.add("hidden");
  });
  const target = document.getElementById(id);
  if (target) target.classList.remove("hidden");
}

function buildPlayerPayload(nick) {
  const vip = typeof isUserVip === "function" ? isUserVip() : false;
  return {
    id: myId,
    name: nick,
    alive: true,
    afkCount: 0,
    joinedAt: Date.now(),
    isVip: vip,
    colorClass: (typeof userProfile !== "undefined" && userProfile.activeColor) || "",
    frameClass: typeof getEffectiveFrame === "function" ? getEffectiveFrame() : "",
    badge: (typeof userProfile !== "undefined" && userProfile.activeBadge) || "",
    vipReaction: vip ? ((typeof userProfile !== "undefined" && userProfile.vipReaction) || "🔥") : ""
  };
}

// ============================================================================
// СОЗДАНИЕ КОМНАТЫ И ВХОД В КОМНАТУ
// ============================================================================
function createRoom(isPublicRoom = false) {
  triggerHaptic("light");
  playSfx("click");
  const nick = getNick();
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const vip = typeof isUserVip === "function" ? isUserVip() : false;

  db.ref("rooms/" + code).set({
    code: code,
    host: myId,
    status: "lobby",
    lastActivity: Date.now(),
    settings: {
      rounds: 1,
      topic: "games",
      turnTime: 45,
      isPublic: Boolean(isPublicRoom),
      vipRoom: vip,
      enableLeader: true,
      enableJoker: false,
      enableAnalyst: false,
      customWords: ""
    },
    scores: { [myId]: 0 },
    players: {
      [myId]: buildPlayerPayload(nick)
    }
  }).then(() => enterRoom(code));
}

function joinRoom(isAuto = false) {
  if (!isAuto) {
    triggerHaptic("light");
    playSfx("click");
  }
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
    const isAlreadyInside = Boolean(data.players && data.players[myId]);

    if (data.status !== "lobby" && !isAlreadyInside) {
      if (!isAuto) alert("Игра уже идёт!");
      return;
    }

    const maxPlayers = (data.settings && data.settings.vipRoom) ? 12 : 10;
    const curCount = data.players ? Object.keys(data.players).length : 0;
    if (!isAlreadyInside && curCount >= maxPlayers) {
      if (!isAuto) alert(`Комната заполнена (максимум ${maxPlayers} игроков)!`);
      return;
    }

    const existingScore = (data.scores && typeof data.scores[myId] === "number") ? data.scores[myId] : 0;
    const updates = {
      lastActivity: Date.now(),
      ["players/" + myId]: buildPlayerPayload(nick),
      ["scores/" + myId]: existingScore
    };

    db.ref("rooms/" + code).update(updates).then(() => enterRoom(code));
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
      alert("Тебя исключили из комнаты.");
      leaveRoom(true);
      return;
    }
    roomData = val;
    renderState();
  });
}

function leaveRoom(silent = false) {
  if (timerInterval) clearInterval(timerInterval);
  if (!silent && currentRoom && roomData) {
    const pls = Object.values(roomData.players || {}).filter(p => p.id !== myId);
    if (pls.length === 0) {
      db.ref("rooms/" + currentRoom).remove();
    } else if (roomData.host === myId) {
      pls.sort((a, b) => (a.joinedAt || 0) - (b.joinedAt || 0));
      const nextHost = pls[0];
      const nextHostIsVip = Boolean(nextHost.isVip);
      const updates = {
        host: nextHost.id,
        ["players/" + myId]: null,
        ["settings/vipRoom"]: nextHostIsVip
      };
      if (!nextHostIsVip) {
        updates["settings/customWords"] = "";
        if (roomData.settings && Number(roomData.settings.rounds) === 3) updates["settings/rounds"] = 2;
        if (roomData.settings && Number(roomData.settings.turnTime) === 60) updates["settings/turnTime"] = 45;
      }
      db.ref("rooms/" + currentRoom).update(updates);
    } else {
      db.ref("rooms/" + currentRoom + "/players/" + myId).remove();
    }
  }
  if (roomRef) roomRef.off();
  currentRoom = null;
  roomData = null;
  lastNotifiedTurnKey = "";
  lastAnimatedRoleKey = "";
  turnHandledKey = "";
  showScreen("screen-home");
}

function confirmLeaveDuringGame() {
  if (confirm("Точно выйти из текущей игры?")) {
    leaveRoom(false);
  }
}

// ============================================================================
// УПРАВЛЕНИЕ ЛОББИ: ПЕРЕДАЧА КОРОНЫ ХОСТА, КИК, ЧАТ ЛОББИ, РОЛИ И СВОИ СЛОВА
// ============================================================================
function transferHostCrown(targetId) {
  if (!roomData || roomData.host !== myId || targetId === myId) return;
  const targetPl = roomData.players && roomData.players[targetId];
  if (!targetPl) return;

  triggerHaptic("medium");
  playSfx("click");

  const nextHostIsVip = Boolean(targetPl.isVip);
  const updates = {
    host: targetId,
    ["settings/vipRoom"]: nextHostIsVip,
    lastActivity: Date.now()
  };

  if (!nextHostIsVip) {
    updates["settings/customWords"] = "";
    if (roomData.settings && Number(roomData.settings.rounds) === 3) updates["settings/rounds"] = 2;
    if (roomData.settings && Number(roomData.settings.turnTime) === 60) updates["settings/turnTime"] = 45;
  }

  db.ref("rooms/" + currentRoom).update(updates);
}

function kickFromLobby(targetId) {
  if (!roomData || roomData.host !== myId || targetId === myId) return;
  triggerHaptic("medium");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/players/" + targetId).remove();
}

function copyRoomCode() {
  if (!currentRoom) return;
  triggerHaptic("light");
  playSfx("click");
  const btn = document.getElementById("btn-copy");
  const markCopied = () => {
    if (btn) {
      btn.textContent = "✅ Скопировано";
      setTimeout(() => { btn.textContent = "📋 Код"; }, 1600);
    }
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
  playSfx("click");
  const inviteUrl = "https://t.me/" + BOT_USERNAME + "/play?startapp=" + currentRoom;
  const shareText = "Заходи в ЛАРПЕР 1.0! Код комнаты: " + currentRoom;
  const tgShareUrl = "https://t.me/share/url?url=" + encodeURIComponent(inviteUrl) + "&text=" + encodeURIComponent(shareText);

  if (tg && tg.openTelegramLink) {
    tg.openTelegramLink(tgShareUrl);
  } else {
    window.open(tgShareUrl, "_blank");
  }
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

function sendLobbyChat() {
  const inp = document.getElementById("input-lobby-chat");
  if (!inp || !currentRoom || !roomData || !roomData.players[myId]) return;
  const rawText = inp.value.trim();
  if (!rawText) return;

  const me = roomData.players[myId];
  const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
  const maxMsgs = isVipRoom ? 30 : 15;
  const finalMsg = autoCorrectVipText(rawText, Boolean(me.isVip));

  inp.value = "";
  triggerHaptic("light");
  playSfx("click");

  const existingKeys = roomData.lobbyChat ? Object.keys(roomData.lobbyChat) : [];
  const updates = { lastActivity: Date.now() };
  if (existingKeys.length >= maxMsgs) {
    const removeCount = existingKeys.length - maxMsgs + 1;
    for (let i = 0; i < removeCount; i++) {
      updates["lobbyChat/" + existingKeys[i]] = null;
    }
  }
  const newKey = db.ref("rooms/" + currentRoom + "/lobbyChat").push().key;
  updates["lobbyChat/" + newKey] = {
    uid: myId,
    name: me.name,
    colorClass: me.colorClass || "",
    badge: me.badge || "",
    isVip: Boolean(me.isVip),
    text: finalMsg,
    ts: Date.now()
  };
  db.ref("rooms/" + currentRoom).update(updates);
}

function renderLobbyChat() {
  const box = document.getElementById("lobby-chat-box");
  if (!box || !roomData) return;
  const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
  const badgeEl = document.getElementById("lobby-chat-limit-badge");
  if (badgeEl) {
    badgeEl.textContent = isVipRoom ? "👑 до 30 сообщ." : "до 15 сообщ.";
  }

  const msgs = Object.values(roomData.lobbyChat || {}).sort((a, b) => (a.ts || 0) - (b.ts || 0));
  box.innerHTML = "";
  if (msgs.length === 0) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Поздоровайся с игроками перед стартом...";
    box.appendChild(empty);
    return;
  }

  msgs.forEach(m => {
    const line = document.createElement("div");
    line.className = "chat-line";
    line.innerHTML = `${formatPlayerNameHtml(m)}: `;
    line.appendChild(document.createTextNode(m.text));
    box.appendChild(line);
  });
  box.scrollTop = box.scrollHeight;
}

function toggleAdvSettingsModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    syncAdvSettingsUI();
  }
  document.getElementById("modal-adv-settings").classList.toggle("hidden", !show);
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

function applyRolePreset(preset) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("medium");
  playSfx("click");
  const isExtended = (preset === "extended");
  db.ref("rooms/" + currentRoom + "/settings").update({
    enableLeader: true,
    enableJoker: isExtended,
    enableAnalyst: isExtended
  });
}

function toggleExtraRole(roleKey) {
  if (!roomData || roomData.host !== myId) return;
  triggerHaptic("light");
  playSfx("click");
  const settings = roomData.settings || {};
  if (roleKey === "leader") {
    const cur = settings.enableLeader !== false;
    db.ref("rooms/" + currentRoom + "/settings/enableLeader").set(!cur);
  } else if (roleKey === "joker") {
    db.ref("rooms/" + currentRoom + "/settings/enableJoker").set(!Boolean(settings.enableJoker));
  } else if (roleKey === "analyst") {
    db.ref("rooms/" + currentRoom + "/settings/enableAnalyst").set(!Boolean(settings.enableAnalyst));
  }
}

function saveCustomWords() {
  if (!roomData || roomData.host !== myId) return;
  const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
  const inp = document.getElementById("input-custom-words");
  if (!inp) return;
  if (!isVipRoom) {
    inp.value = "";
    alert("Свой список слов доступен только в VIP-комнате!");
    return;
  }
  db.ref("rooms/" + currentRoom + "/settings/customWords").set(inp.value.trim());
}

function syncAdvSettingsUI() {
  if (!roomData) return;
  const isHost = (roomData.host === myId);
  const settings = roomData.settings || {};
  const isVipRoom = Boolean(settings.vipRoom);
  const leaderOn = settings.enableLeader !== false;
  const jokerOn = Boolean(settings.enableJoker);
  const analystOn = Boolean(settings.enableAnalyst);

  const badge = document.getElementById("adv-mode-badge");
  if (badge) {
    badge.textContent = isHost ? "Редактирование" : "Только просмотр";
    badge.className = isHost ? "badge" : "badge badge-score";
  }

  const visPriv = document.getElementById("vis-private");
  const visPub = document.getElementById("vis-public");
  if (visPriv && visPub) {
    visPriv.classList.toggle("selected", !settings.isPublic);
    visPub.classList.toggle("selected", Boolean(settings.isPublic));
  }

  const pClassic = document.getElementById("preset-classic");
  const pExtended = document.getElementById("preset-extended");
  if (pClassic && pExtended) {
    pClassic.classList.toggle("selected", !jokerOn && !analystOn);
    pExtended.classList.toggle("selected", jokerOn && analystOn);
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
    cwInp.disabled = !isHost || !isVipRoom;
    if (document.activeElement !== cwInp) {
      cwInp.value = settings.customWords || "";
    }
  }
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
      if (!keep.has(key)) {
        updates["associations/" + item.id] = null;
      }
    });
    if (Object.keys(updates).length > 0) {
      db.ref("rooms/" + currentRoom).update(updates);
    }
  }
}

function pickWordPool(settings) {
  if (settings && settings.vipRoom && settings.customWords) {
    const customList = String(settings.customWords)
      .split(",")
      .map(w => w.trim())
      .filter(w => w.length > 0);
    if (customList.length >= 4) {
      return customList.map(w => ({
        word: w,
        hints: ["Свой список хоста", "Секретное слово"]
      }));
    }
  }
  const topic = (settings && settings.topic) || "games";
  if (typeof DICT !== "undefined" && Array.isArray(DICT[topic]) && DICT[topic].length > 0) {
    return DICT[topic];
  }
  return [{ word: "Космос", hints: ["Пространство", "Звёзды"] }];
}

function pickJokerWord(currentTopic) {
  if (typeof DICT === "undefined") return "Космос";
  const allTopics = Object.keys(DICT);
  const otherTopics = allTopics.filter(t => t !== currentTopic);
  const sourceTopics = otherTopics.length > 0 ? otherTopics : allTopics;
  const randomTopic = sourceTopics[Math.floor(Math.random() * sourceTopics.length)];
  const list = DICT[randomTopic] || DICT.random || [{ word: "Космос" }];
  const picked = list[Math.floor(Math.random() * list.length)];
  return picked ? picked.word : "Космос";
}
// ============================================================================
// ЛАРПЕР 1.0 — ИГРОВОЙ МОДУЛЬ (ЧАСТЬ 2: ИГРОВОЙ ПРОЦЕСС, ГОЛОСОВАНИЕ, ТИТУЛЫ И XP)
// Вставляется сразу после Части 1 в файл game.js
// ============================================================================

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
  const rawPool = pickWordPool(settings);
  const pool = [...rawPool].sort(() => Math.random() - 0.5);
  const candidates = pool.slice(0, 4).map(item => {
    const hintsArr = Array.isArray(item.hints) && item.hints.length ? item.hints : ["Секретное слово"];
    const h = hintsArr[Math.floor(Math.random() * hintsArr.length)];
    return { word: item.word, hint: h };
  });

  const order = pls.map(p => p.id).sort(() => Math.random() - 0.5);
  const larperCount = pls.length >= 9 ? 3 : (pls.length >= 6 ? 2 : 1);
  const roleDeck = [...order].sort(() => Math.random() - 0.5);

  const larperIds = roleDeck.slice(0, larperCount);
  let deckCursor = larperCount;

  let leaderId = null;
  if (settings.enableLeader !== false && deckCursor < roleDeck.length) {
    leaderId = roleDeck[deckCursor++];
  }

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
  const now = Date.now();

  if (!leaderId) {
    const firstWord = candidates[0] || { word: "Космос", hint: "Звёзды" };
    db.ref("rooms/" + currentRoom).update({
      status: "game",
      phase: "turns",
      phaseEnd: now + getTurnDurationMs(),
      turnStartedAt: now,
      lastActivity: now,
      initialRoster: initialRoster,
      wordCandidates: null,
      secretWord: firstWord.word,
      larperHint: firstWord.hint,
      jokerWord: jokerWord,
      roles: roles,
      larperIds: larperIds,
      larperId: larperIds[0],
      leaderId: null,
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
      winReason: null,
      matchAwards: null
    });
    return;
  }

  db.ref("rooms/" + currentRoom).update({
    status: "game",
    phase: "choose",
    phaseEnd: now + 20000,
    turnStartedAt: null,
    lastActivity: now,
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
    winReason: null,
    matchAwards: null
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

  const now = Date.now();
  const aliveOrder = (roomData.order || []).filter(id => roomData.players[id] && roomData.players[id].alive);
  db.ref("rooms/" + currentRoom).update({
    phase: "turns",
    phaseEnd: now + getTurnDurationMs(),
    turnStartedAt: now,
    lastActivity: now,
    order: aliveOrder,
    turnIndex: 0,
    currentRound: 1,
    secretWord: picked.word,
    larperHint: picked.hint,
    wordCandidates: null
  });
}

function submitAssoc() {
  if (!roomData || roomData.phase !== "turns") return;
  const activeId = (roomData.order || [])[roomData.turnIndex || 0];
  if (activeId !== myId) return;

  const inp = document.getElementById("input-assoc");
  const rawText = inp.value.trim();
  if (!rawText) return;

  const myRole = getPlayerRole(roomData, myId);
  const normText = normalizeWord(rawText);

  if (myRole === "joker") {
    const normJoker = normalizeWord(roomData.jokerWord);
    if (normJoker && (normText === normJoker || (normJoker.length > 3 && normText.includes(normJoker)))) {
      alert("Нельзя писать само секретное слово!");
      triggerHaptic("error");
      return;
    }
  } else if (myRole !== "larper") {
    const normSecret = normalizeWord(roomData.secretWord);
    if (normSecret && (normText === normSecret || (normSecret.length > 3 && normText.includes(normSecret)))) {
      alert("Нельзя писать само загаданное слово!");
      triggerHaptic("error");
      return;
    }
  }

  const me = roomData.players[myId];
  const finalAssoc = autoCorrectVipText(rawText, Boolean(me && me.isVip));

  triggerHaptic("success");
  playSfx("click");
  inp.value = "";
  advanceTurn(myId, finalAssoc, false);
}

function advanceTurn(pid, text, isSkipped) {
  const order = roomData.order || [];
  const maxRounds = (roomData.settings && Number(roomData.settings.rounds)) || 1;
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
    colorClass: (pl && pl.colorClass) || "",
    badge: (pl && pl.badge) || "",
    isVip: Boolean(pl && pl.isVip),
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
        phase: "vote",
        phaseEnd: now + 25000,
        turnStartedAt: null,
        votes: null,
        chat: null,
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
  if (turnHandledKey === currentTurnKey) return;
  turnHandledKey = currentTurnKey;

  const pl = roomData.players[pid];
  const name = pl ? pl.name : "Игрок";
  const prevAfk = (pl && typeof pl.afkCount === "number") ? pl.afkCount : 0;

  if (prevAfk === 0) {
    db.ref("rooms/" + currentRoom).update({
      ["players/" + pid + "/afkCount"]: 1,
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
  const maxR = (roomData.settings && Number(roomData.settings.rounds)) || 1;
  const turnMs = getTurnDurationMs();
  const now = Date.now();

  const upd = {};
  upd["players/" + pid + "/alive"] = false;
  upd.order = newOrder;
  upd.sysMsg = "⏳ " + name + " (" + roleWord + ") не успел второй раз и выбыл из игры!";

  if (idx >= newOrder.length) {
    if (rnd < maxR) {
      upd.turnIndex = 0;
      upd.currentRound = rnd + 1;
      upd.phaseEnd = now + turnMs;
      upd.turnStartedAt = now;
    } else {
      upd.phase = "vote";
      upd.phaseEnd = now + 25000;
      upd.turnStartedAt = null;
      upd.votes = null;
      upd.chat = null;
    }
  } else {
    upd.turnIndex = idx;
    upd.phaseEnd = now + turnMs;
    upd.turnStartedAt = now;
  }

  db.ref("rooms/" + currentRoom).update(upd);
}

function toggleReaction(mid, emoji) {
  if (!currentRoom || !roomData || !roomData.associations || !roomData.associations[mid]) return;
  const msg = roomData.associations[mid];
  const reacts = msg.reactions || {};
  const alreadyHasThis = Boolean(reacts[emoji] && reacts[emoji][myId]);

  if (!alreadyHasThis) {
    let myReactCount = 0;
    Object.keys(reacts).forEach(r => {
      if (reacts[r] && reacts[r][myId]) myReactCount++;
    });
    if (myReactCount >= 2) {
      triggerHaptic("error");
      return;
    }
  }

  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/associations/" + mid + "/reactions/" + emoji + "/" + myId).set(alreadyHasThis ? null : true);
}

function sendChat() {
  const inp = document.getElementById("input-chat");
  const rawText = inp.value.trim();
  if (!rawText || !currentRoom || !roomData.players[myId] || !roomData.players[myId].alive) return;
  const me = roomData.players[myId];
  const finalMsg = autoCorrectVipText(rawText, Boolean(me.isVip));

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: me.name,
    colorClass: me.colorClass || "",
    badge: me.badge || "",
    isVip: Boolean(me.isVip),
    text: finalMsg
  });
}

function sendQuickChat(templateText) {
  if (!templateText || !currentRoom || !roomData || !roomData.players[myId] || !roomData.players[myId].alive) return;
  const me = roomData.players[myId];
  triggerHaptic("light");
  playSfx("click");
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: me.name,
    colorClass: me.colorClass || "",
    badge: me.badge || "",
    isVip: Boolean(me.isVip),
    text: templateText
  });
}

function sendGhostChat() {
  const inp = document.getElementById("input-ghost-chat");
  const rawText = inp.value.trim();
  if (!rawText || !currentRoom || !roomData || !roomData.players[myId] || roomData.players[myId].alive) return;
  const me = roomData.players[myId];
  const finalMsg = autoCorrectVipText(rawText, Boolean(me.isVip));

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  db.ref("rooms/" + currentRoom + "/ghostChat").push({
    name: me.name,
    colorClass: me.colorClass || "",
    badge: me.badge || "",
    isVip: Boolean(me.isVip),
    text: finalMsg
  });
}

function checkAllVotesSubmitted(votesObj) {
  if (!roomData || roomData.host !== myId) return;
  const pls = Object.values(roomData.players || {});
  const aliveVoters = pls.filter(p => p.alive);
  const submittedCount = aliveVoters.filter(p => Boolean(votesObj[p.id])).length;
  if (submittedCount >= aliveVoters.length) {
    startTallyPhase(votesObj);
  }
}

function castVote(targetId) {
  if (!roomData || roomData.phase !== "vote" || !roomData.players[myId] || !roomData.players[myId].alive) return;

  triggerHaptic("medium");
  playSfx("vote");
  db.ref("rooms/" + currentRoom + "/votes/" + myId).set(targetId).then(() => {
    const mergedVotes = Object.assign({}, roomData.votes || {}, { [myId]: targetId });
    checkAllVotesSubmitted(mergedVotes);
  });
}

function inspectPlayerAsAnalyst(targetId) {
  if (!roomData || getPlayerRole(roomData, myId) !== "analyst") return;
  if (roomData.analystDossier && roomData.analystDossier.targetId) return;
  if (!roomData.players[myId] || !roomData.players[myId].alive) return;
  if (targetId === myId || !roomData.players[targetId] || !roomData.players[targetId].alive) return;

  triggerHaptic("success");
  playSfx("turn");
  const targetRole = getPlayerRole(roomData, targetId);
  const targetName = roomData.players[targetId].name;
  const sideText = isPlayerCivilTeam(roomData, targetId)
    ? "Команда Мирных"
    : "Не из команды Мирных";

  db.ref("rooms/" + currentRoom + "/analystDossier").set({
    analystId: myId,
    targetId: targetId,
    targetName: targetName,
    targetRole: targetRole,
    sideText: sideText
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
    .filter(e => e.targetId && e.targetId !== "SKIP")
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
      verdictTitle = "🎯 Выгнан " + kickedName + " (" + roleTitle + ")!";
      verdictDesc = "Команда Мирных вычислила Ларпера!";
    } else {
      outcome = "civil_kicked";
      verdictTitle = "❌ Выгнан " + kickedName;
      verdictDesc = "Его роль: " + roleTitle + ". Он не был Ларпером!";
    }
  }

  const totalTallyMs = 6500;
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
      sysMsg: "⚖️ Никого не выгнали — игра продолжается!"
    });
    return;
  }

  if (td.outcome === "joker_win") {
    const jokerPl = roomData.players[td.eliminatedId];
    const jokerName = jokerPl ? jokerPl.name : "Джокер";
    db.ref("rooms/" + currentRoom + "/players/" + td.eliminatedId + "/alive").set(false);
    finishGame("joker", "🃏 Джокер (" + jokerName + ") спровоцировал своё изгнание и победил один!");
    return;
  }

  if (td.outcome === "larper_caught") {
    const caughtId = td.eliminatedId;
    const caughtPl = roomData.players[caughtId];
    const caughtName = caughtPl ? caughtPl.name : "Ларпер";
    const reasonMsg = "🎯 Ларпер " + caughtName + " раскрыт на голосовании!";

    if (checkBalanceAfterElimination(caughtId, reasonMsg)) {
      db.ref("rooms/" + currentRoom + "/players/" + caughtId + "/alive").set(false);
      return;
    }

    const nextOrder = (roomData.order || []).filter(id => id !== caughtId);
    const upd = {};
    upd["players/" + caughtId + "/alive"] = false;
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
    upd.sysMsg = reasonMsg + " Но в игре ещё остались Ларперы — продолжаем!";
    db.ref("rooms/" + currentRoom).update(upd);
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

// ============================================================================
// ОРИГИНАЛЬНЫЕ 5 ТИТУЛОВ КОНЦА МАТЧА И НАЧИСЛЕНИЕ ОЧКОВ / ОПЫТА XP
// ============================================================================
function computePlayerTitles(data) {
  const titlesMap = {};
  const pls = Object.values(data.players || {});
  pls.forEach(p => { titlesMap[p.id] = []; });

  const assocs = Object.values(data.associations || {}).filter(a => !a.skipped && a.text);
  const voteHist = Array.isArray(data.voteHistory)
    ? data.voteHistory
    : Object.values(data.voteHistory || {});
  const larpers = getLarpersList(data);

  // 1. «🤡 Мастер блефа» — Джокеру при победе или выжившему Ларперу без единого голоса против него
  if (data.winner === "joker" && data.jokerId && titlesMap[data.jokerId] && titlesMap[data.jokerId].length < 2) {
    titlesMap[data.jokerId].push("🤡 Мастер блефа");
  }
  const votesAgainstCount = {};
  voteHist.forEach(v => {
    if (v.targetId) {
      votesAgainstCount[v.targetId] = (votesAgainstCount[v.targetId] || 0) + 1;
    }
  });
  larpers.forEach(lid => {
    const lPl = data.players && data.players[lid];
    if (lPl && lPl.alive && (votesAgainstCount[lid] || 0) === 0 && titlesMap[lid] && titlesMap[lid].length < 2) {
      titlesMap[lid].push("🤡 Мастер блефа");
    }
  });

  // 2. «✍️ Писатель» — больше всего символов в ассоциациях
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

  // 3. «🛡️ Герой» — чаще всех голосовал против настоящих Ларперов
  const larperHits = {};
  voteHist.forEach(v => {
    if (larpers.includes(v.targetId)) {
      larperHits[v.voterId] = (larperHits[v.voterId] || 0) + 1;
    }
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

  // 4. «⚡ Молния» — самое быстрое среднее время ответа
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

  // 5. «🎭 Мистер Загадка» — самые короткие ассоциации среди выживших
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

function finishGame(winner, winReason) {
  if (!roomData || roomData.phase === "end") return;
  const currentScores = Object.assign({}, roomData.scores || {});
  const pls = Object.values(roomData.players || {});
  const draftState = Object.assign({}, roomData, { winner: winner });
  const titlesMap = computePlayerTitles(draftState);
  const matchAwards = {};

  pls.forEach(p => {
    const role = getPlayerRole(roomData, p.id);
    let scoreDelta = 0;
    let xpDelta = 5;

    if (winner === "joker" && role === "joker") {
      scoreDelta = 2;
      xpDelta += 20;
    } else if (winner === "larper" && role === "larper") {
      scoreDelta = 1;
      xpDelta += 10;
    } else if (winner === "civils" && isPlayerCivilTeam(roomData, p.id)) {
      scoreDelta = 1;
      xpDelta += 10;
    }

    const pTitles = titlesMap[p.id] || [];
    xpDelta += pTitles.length * 5;

    const prevScore = typeof currentScores[p.id] === "number" ? currentScores[p.id] : 0;
    currentScores[p.id] = prevScore + scoreDelta;

    matchAwards[p.id] = {
      scoreDelta: scoreDelta,
      xpDelta: xpDelta,
      titles: pTitles
    };

    db.ref("users/" + p.id + "/xp").transaction(curXp => (Number(curXp) || 0) + xpDelta);
  });

  db.ref("rooms/" + currentRoom).update({
    phase: "end",
    winner: winner,
    winReason: winReason,
    scores: currentScores,
    matchAwards: matchAwards,
    tallyData: null,
    sysMsg: null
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
      jokerWord: "",
      wordCandidates: null,
      matchAwards: null
    });
  }
}

// ============================================================================
// ОТРИСОВКА ЭКРАНОВ ЛОББИ И ИГРЫ
// ============================================================================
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
    const isVipRoom = Boolean(settings.vipRoom);
    const maxP = isVipRoom ? 12 : 10;

    document.getElementById("lobby-code").textContent = roomData.code;
    document.getElementById("player-count").textContent = pls.length;
    document.getElementById("player-max").textContent = maxP;

    const rangeBadge = document.getElementById("lobby-range-badge");
    if (rangeBadge) rangeBadge.textContent = `от 3 до ${maxP} чел.`;

    const visBadge = document.getElementById("lobby-vis-badge");
    if (visBadge) {
      const prefix = isVipRoom ? "👑 VIP • " : "";
      visBadge.textContent = prefix + (settings.isPublic ? "🌐 Открытая" : "🔒 Приватная");
      visBadge.className = isVipRoom ? "badge badge-score" : "badge";
    }

    const startBtn = document.getElementById("btn-start");
    if (startBtn) {
      startBtn.classList.toggle("hidden", !isHost);
      startBtn.disabled = pls.length < 3;
      startBtn.textContent = pls.length < 3 ? `Минимум 3 игрока (${pls.length}/3)` : "🚀 Начать игру";
    }

    const rnd = Number(settings.rounds) || 1;
    const top = settings.topic || "games";
    const tTime = Number(settings.turnTime) || 45;

    // Кнопки 3 круга и 60 сек показываются ТОЛЬКО в VIP-комнате
    const vipRoundPill = document.getElementById("pill-vip-rounds");
    const vipTimePill = document.getElementById("pill-vip-turntime");
    if (vipRoundPill) vipRoundPill.classList.toggle("hidden", !isVipRoom);
    if (vipTimePill) vipTimePill.classList.toggle("hidden", !isVipRoom);

    document.querySelectorAll("#set-topic .pill").forEach(e => {
      e.classList.toggle("selected", e.dataset.val === top);
    });
    document.querySelectorAll("#set-rounds .pill").forEach(e => {
      e.classList.toggle("selected", Number(e.dataset.val) === rnd);
    });
    document.querySelectorAll("#set-turntime .pill").forEach(e => {
      e.classList.toggle("selected", Number(e.dataset.val) === tTime);
    });

    syncAdvSettingsUI();
    renderLobbyChat();

    const le = document.getElementById("lobby-players");
    le.innerHTML = "";
    pls.forEach(p => {
      const d = document.createElement("div");
      d.className = "player-item" + (p.frameClass ? " " + p.frameClass : "");

      const nameSpan = document.createElement("span");
      nameSpan.innerHTML = formatPlayerNameHtml(p) + (p.id === myId ? " <span style='color:var(--hint);font-size:12px;'>(Ты)</span>" : "");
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
        badge.textContent = "👑 Хост";
        rightWrap.appendChild(badge);
      } else if (isHost) {
        const crownBtn = document.createElement("button");
        crownBtn.className = "btn-sm btn-sec";
        crownBtn.style.padding = "4px 8px";
        crownBtn.title = "Передать корону хоста";
        crownBtn.textContent = "👑";
        crownBtn.onclick = () => transferHostCrown(p.id);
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
    return;
  }

  // ИГРОВОЙ ЭКРАН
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
  document.getElementById("roster-roles-text").textContent = "В игре: " + (roomData.initialRoster || "—");
  document.getElementById("roster-alive-text").textContent = `В строю: ${aliveCount}/${pls.length}`;

  document.getElementById("dead-banner").classList.toggle("hidden", isAlive || ph === "end");

  const ghostCard = document.getElementById("area-ghost-chat");
  if (!isAlive && ph !== "end") {
    ghostCard.classList.remove("hidden");
    renderGhostChat();
  } else {
    ghostCard.classList.add("hidden");
  }

  const roleKey = myRole + "_" + (ph === "choose" ? "choose" : "play");
  if (lastAnimatedRoleKey !== roleKey) {
    lastAnimatedRoleKey = roleKey;
    const wrap = document.getElementById("role-flip-wrap");
    if (wrap) {
      wrap.classList.remove("role-flip-anim");
      void wrap.offsetWidth;
      wrap.classList.add("role-flip-anim");
    }
  }

  const rc = document.getElementById("role-card");
  const rb = document.getElementById("role-badge");
  const allyBox = document.getElementById("larper-allies-box");
  const dossierBox = document.getElementById("analyst-dossier-box");

  allyBox.classList.add("hidden");
  dossierBox.classList.add("hidden");

  if (isLarper) {
    rc.className = "role-box role-larper";
    rb.className = "badge badge-larper";
    rb.textContent = "🎭 Ларпер";
  } else if (isLeader) {
    rc.className = "role-box role-leader";
    rb.className = "badge badge-leader";
    rb.textContent = "🎯 Ведущий (Мирный)";
  } else if (isJoker) {
    rc.className = "role-box role-joker";
    rb.className = "badge badge-joker";
    rb.textContent = "🃏 Джокер (Соло)";
  } else if (isAnalyst) {
    rc.className = "role-box role-analyst";
    rb.className = "badge badge-analyst";
    rb.textContent = "🕵️ Аналитик (Мирный)";
  } else {
    rc.className = "role-box role-civil";
    rb.className = "badge badge-civil";
    rb.textContent = "🛡️ Мирный";
  }

  if (ph === "choose") {
    document.getElementById("secret-word-box").textContent = isLeader ? "Выбери слово ниже 👇" : "Ведущий выбирает слово...";
    document.getElementById("role-memo").textContent = isLeader
      ? "Выбери 1 из 4 слов — оно станет секретным для команды Мирных."
      : "Ждём выбор Ведущего.";
  } else if (isLarper) {
    document.getElementById("secret-word-box").textContent = (myIdx === 0)
      ? "Намёк: " + roomData.larperHint
      : "Слово неизвестно";

    const allies = larpers.filter(id => id !== myId).map(id => roomData.players[id] ? roomData.players[id].name : "Игрок");
    if (allies.length > 0) {
      allyBox.textContent = "🤝 Союзники-Ларперы: " + allies.join(", ");
      allyBox.classList.remove("hidden");
    }
    document.getElementById("role-memo").textContent = "Притворись своим по чужим ассоциациям и выживи на голосовании.";
  } else if (isJoker) {
    document.getElementById("secret-word-box").textContent = roomData.jokerWord || "—";
    document.getElementById("role-memo").textContent = "У тебя поддельное слово! Спровоцируй своё изгнание на голосовании, чтобы победить в одиночку (+2 очка, +20 XP).";
  } else {
    document.getElementById("secret-word-box").textContent = roomData.secretWord;
    if (isAnalyst) {
      const dossier = roomData.analystDossier;
      if (dossier && dossier.targetId) {
        dossierBox.textContent = `📁 Проверка: ${dossier.targetName} — ${dossier.sideText}`;
        dossierBox.classList.remove("hidden");
      }
      document.getElementById("role-memo").textContent = "1 раз за матч на голосовании можешь проверить сторону любого игрока («Команда Мирных» или «Не из команды Мирных»).";
    } else {
      document.getElementById("role-memo").textContent = "Пиши ассоциации к слову так, чтобы свои поняли, а Ларпер не угадал слово.";
    }
  }

  ["area-word-choice", "area-turns", "area-vote", "area-tally", "area-end"].forEach(i => {
    document.getElementById(i).classList.add("hidden");
  });

  const pnames = {
    choose: "Выбор слова",
    turns: `Этап ${stage} • Круг ${roomData.currentRound || 1}`,
    vote: "Обсуждение и голосование",
    tally: "Подсчёт голосов",
    end: "Итоги матча"
  };
  document.getElementById("phase-title").textContent = pnames[ph] || "Раунд";
  setupTimer(isHost);

  if (ph === "choose") {
    document.getElementById("area-word-choice").classList.remove("hidden");
    const optsBox = document.getElementById("word-choice-grid");
    optsBox.innerHTML = "";
    if (isLeader) {
      const turnKey = "choose_" + stage;
      if (lastNotifiedTurnKey !== turnKey) {
        lastNotifiedTurnKey = turnKey;
        triggerHaptic("warning");
        playSfx("turn");
      }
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
      document.getElementById("word-choice-sub").textContent = "⏳ Ждём, пока Ведущий выберет слово...";
    }
  } else if (ph === "turns") {
    document.getElementById("area-turns").classList.remove("hidden");
    const aid = order[roomData.turnIndex || 0];
    const ap = roomData.players[aid];
    const myTurn = (aid === myId && isAlive);
    if (myTurn) {
      const turnKey = `turn_${stage}_${roomData.currentRound || 1}_${roomData.turnIndex || 0}`;
      if (lastNotifiedTurnKey !== turnKey) {
        lastNotifiedTurnKey = turnKey;
        triggerHaptic("warning");
        playSfx("turn");
      }
    }
    document.getElementById("turn-player-name").textContent = myTurn ? "Твой ход!" : (ap ? ap.name : "...");
    document.getElementById("my-turn-input").classList.toggle("hidden", !myTurn);
    document.getElementById("wait-turn-text").classList.toggle("hidden", myTurn);
    if (!myTurn) {
      document.getElementById("wait-turn-text").textContent = `Ждём ассоциацию от игрока ${ap ? ap.name : "..."}`;
    }
    renderFeed();
  } else if (ph === "vote") {
    document.getElementById("area-vote").classList.remove("hidden");
    document.getElementById("quick-chat-row").classList.toggle("hidden", !isAlive);
    document.getElementById("alive-chat-input-row").classList.toggle("hidden", !isAlive);
    renderFeed();
    renderChat();
    renderVotes(isAlive);
  } else if (ph === "tally") {
    document.getElementById("area-tally").classList.remove("hidden");
    renderTallyScreen();
  } else if (ph === "end") {
    document.getElementById("area-end").classList.remove("hidden");
    if (lastNotifiedTurnKey !== "end_screen") {
      lastNotifiedTurnKey = "end_screen";
      playSfx("win");
    }

    const w = roomData.winner;
    if (w === "civils") document.getElementById("end-title").textContent = "🛡️ Победа Мирных!";
    else if (w === "joker") document.getElementById("end-title").textContent = "🃏 Победа Джокера!";
    else document.getElementById("end-title").textContent = "🎭 Победа Ларперов!";

    const larperNames = larpers.map(id => roomData.players[id] ? roomData.players[id].name : "Игрок").join(", ");
    document.getElementById("end-desc").textContent = `${roomData.winReason || ""} Слово: «${roomData.secretWord}». Ларперы: ${larperNames}.`;

    const awards = roomData.matchAwards || {};
    const sb = document.getElementById("scoreboard-list");
    sb.innerHTML = "";
    const sortedPls = [...pls].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));

    sortedPls.forEach(p => {
      const aw = awards[p.id] || { scoreDelta: 0, xpDelta: 5, titles: [] };
      const roleStr = ROLE_LABELS[getPlayerRole(roomData, p.id)] || "Мирный";
      const row = document.createElement("div");
      row.className = "player-item";
      row.style.alignItems = "flex-start";

      const leftCol = document.createElement("div");
      const nameLine = document.createElement("div");
      nameLine.innerHTML = `${formatPlayerNameHtml(p)} <span style="font-size:11px;color:var(--hint);">(${roleStr})</span>`;
      leftCol.appendChild(nameLine);

      const pTitles = Array.isArray(aw.titles) ? aw.titles : Object.values(aw.titles || {});
      if (pTitles.length > 0) {
        const tWrap = document.createElement("div");
        pTitles.forEach(t => {
          const sp = document.createElement("span");
          sp.className = "title-pill";
          sp.textContent = t;
          tWrap.appendChild(sp);
        });
        leftCol.appendChild(tWrap);
      }

      const rightCol = document.createElement("div");
      rightCol.style.cssText = "display:flex; flex-direction:column; align-items:flex-end; gap:4px;";
      const scB = document.createElement("span");
      scB.className = "badge badge-score";
      scB.textContent = `🏆 ${scores[p.id] || 0}` + (aw.scoreDelta > 0 ? ` (+${aw.scoreDelta})` : "");
      const xpB = document.createElement("span");
      xpB.className = "badge badge-civil";
      xpB.textContent = `+${aw.xpDelta || 5} XP`;
      rightCol.appendChild(scB);
      rightCol.appendChild(xpB);

      row.appendChild(leftCol);
      row.appendChild(rightCol);
      sb.appendChild(row);
    });

    document.getElementById("btn-restart").classList.toggle("hidden", !isHost);
    document.getElementById("wait-host-restart").classList.toggle("hidden", isHost);
  }
}

function renderTallyScreen() {
  const td = roomData.tallyData;
  if (!td) return;

  const listEl = document.getElementById("tally-list");
  const verdictBox = document.getElementById("tally-verdict");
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

  const totalMs = td.totalDurationMs || 6500;
  const remainingMs = Math.max(0, (roomData.phaseEnd || 0) - Date.now());
  const elapsedMs = totalMs - remainingMs;

  if (elapsedMs >= 3000) {
    verdictBox.className = "verdict-card tally-step-box tally-step-visible";
  } else {
    verdictBox.className = "verdict-card tally-step-box tally-step-hidden";
  }
}

function renderFeed() {
  const fe = document.getElementById("assoc-feed");
  const arr = Object.values(roomData.associations || {});
  fe.innerHTML = "";
  if (!arr.length) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Пока пусто";
    fe.appendChild(empty);
    return;
  }
  arr.forEach(it => {
    const d = document.createElement("div");
    d.className = "feed-msg";

    const head = document.createElement("div");
    head.className = "feed-head";
    const s1 = document.createElement("span");
    s1.innerHTML = formatPlayerNameHtml({
      name: it.playerName,
      colorClass: it.colorClass,
      badge: it.badge,
      isVip: it.isVip
    });
    const s2 = document.createElement("span");
    s2.textContent = `Этап ${it.stage || 1} • Круг ${it.round}`;
    head.appendChild(s1);
    head.appendChild(s2);

    const body = document.createElement("div");
    body.className = "feed-text" + (it.skipped ? " feed-skipped" : "");
    body.textContent = it.text;

    const reacts = document.createElement("div");
    reacts.className = "reactions";
    const visibleEmojis = getAllVisibleReactionsForItem(it);
    visibleEmojis.forEach(e => {
      const u = (it.reactions && it.reactions[e]) ? Object.keys(it.reactions[e]) : [];
      const btn = document.createElement("button");
      btn.className = "react-btn" + (u.includes(myId) ? " active" : "");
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
  const b = document.getElementById("chat-box");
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
    d.className = "chat-line";
    d.innerHTML = `${formatPlayerNameHtml(m)}: `;
    d.appendChild(document.createTextNode(m.text));
    b.appendChild(d);
  });
  b.scrollTop = b.scrollHeight;
}

function renderGhostChat() {
  const b = document.getElementById("ghost-chat-box");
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
    d.innerHTML = `👻 ${formatPlayerNameHtml(m)}: `;
    d.appendChild(document.createTextNode(m.text));
    b.appendChild(d);
  });
  b.scrollTop = b.scrollHeight;
}

function renderVotes(isAlive) {
  const vl = document.getElementById("vote-list");
  const pls = Object.values(roomData.players || {});
  const votes = roomData.votes || {};
  const mv = votes[myId];
  const isAnalyst = (getPlayerRole(roomData, myId) === "analyst") && isAlive;
  const alreadyChecked = Boolean(roomData.analystDossier && roomData.analystDossier.targetId);

  vl.innerHTML = "";
  pls.forEach(p => {
    const wrap = document.createElement("div");
    wrap.style.marginBottom = "8px";

    const b = document.createElement("button");
    b.className = "btn-sec vote-btn";
    b.style.marginBottom = "0";
    const left = document.createElement("span");
    const right = document.createElement("span");
    const hasVoted = Boolean(votes[p.id]);

    if (!p.alive) {
      b.disabled = true;
      left.className = "player-dead";
      left.textContent = p.name;
      right.textContent = "💀 Выбыл";
    } else if (p.id === myId || !isAlive) {
      b.disabled = true;
      left.innerHTML = (hasVoted ? "✅ " : "⏳ ") + formatPlayerNameHtml(p);
      right.textContent = (p.id === myId ? "Это ты" : "");
    } else {
      if (mv === p.id) b.style.borderColor = "var(--btn)";
      left.innerHTML = (hasVoted ? "✅ " : "⏳ ") + formatPlayerNameHtml(p);
      right.textContent = (mv === p.id ? "🎯 Твой голос" : "Выбрать");
      b.onclick = () => castVote(p.id);
    }
    b.appendChild(left);
    b.appendChild(right);
    wrap.appendChild(b);

    if (isAnalyst && !alreadyChecked && p.alive && p.id !== myId) {
      const dBtn = document.createElement("button");
      dBtn.className = "btn-dossier";
      dBtn.textContent = `🕵️ Проверить сторону игрока ${p.name} (1 раз за матч)`;
      dBtn.onclick = () => inspectPlayerAsAnalyst(p.id);
      wrap.appendChild(dBtn);
    }

    vl.appendChild(wrap);
  });

  if (isAlive) {
    const skipBtn = document.createElement("button");
    skipBtn.className = "btn-sec";
    skipBtn.style.borderColor = (mv === "SKIP") ? "var(--btn)" : "var(--border)";
    skipBtn.textContent = "⏭️ Пропустить голосование";
    skipBtn.onclick = () => castVote("SKIP");
    vl.appendChild(skipBtn);
  }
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
    const mins = String(Math.floor(left / 60)).padStart(2, "0");
    const secs = String(left % 60).padStart(2, "0");
    dp.textContent = `${mins}:${secs}`;

    if (roomData.phase === "tally") {
      renderTallyScreen();
    }

    if (left <= 0 && isHost) {
      clearInterval(timerInterval);
      if (roomData.phase === "choose") {
        chooseWord(0);
      } else if (roomData.phase === "turns") {
        handleTurnTimeout((roomData.order || [])[roomData.turnIndex || 0]);
      } else if (roomData.phase === "vote") {
        startTallyPhase(roomData.votes || {});
      } else if (roomData.phase === "tally") {
        finalizeTallyOutcome();
      }
    }
  };

  tick();
  timerInterval = setInterval(tick, 500);
}

// ============================================================================
// ЗАПУСК СИСТЕМЫ ПРОФИЛЯ И ОТКРЫТЫХ КОМНАТ ПРИ ОТКРЫТИИ ПРИЛОЖЕНИЯ
// ============================================================================
initProfileSystem();


