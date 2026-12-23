
// ============================================================================
// ЛАРПЕР 1.0 — ИГРОВОЙ МОДУЛЬ (ЧАСТЬ 1: ЛОББИ, НАСТРОЙКИ, СЛОВА, СТАРТ)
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

const savedNick = localStorage.getItem("larper_nick")
  || (tg && tg.initDataUnsafe && tg.initDataUnsafe.user ? tg.initDataUnsafe.user.first_name : "")
  || "";
const nickInputEl = document.getElementById("input-nick");
if (nickInputEl) nickInputEl.value = savedNick;

let currentRoom = null;
let roomRef = null;
let roomData = null;
let timerInterval = null;
let lastNotifiedTurnKey = "";
let lastAnimatedRoleKey = "";
let turnHandledKey = "";
let xpAwardedForMatch = false;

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
    setTimeout(() => joinRoom(true), 250);
  }
})();

function getNick() {
  const el = document.getElementById("input-nick");
  const nick = (el ? el.value.trim() : "") || "Игрок";
  localStorage.setItem("larper_nick", nick);
  return nick;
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
    const el = document.getElementById(s);
    if (el) el.classList.add("hidden");
  });
  const target = document.getElementById(id);
  if (target) target.classList.remove("hidden");
}

function toggleAdvSettingsModal(show) {
  if (show) {
    triggerHaptic("light");
    playSfx("click");
    syncAdvSettingsUI();
  }
  document.getElementById("modal-adv-settings").classList.toggle("hidden", !show);
}

function createRoom(isPublic = false) {
  triggerHaptic("light");
  playSfx("click");
  const nick = getNick();
  const code = String(Math.floor(1000 + Math.random() * 9000));
  const vip = typeof isUserVip === "function" ? isUserVip() : false;
  const meta = typeof getMyPublicMeta === "function" ? getMyPublicMeta() : {};

  db.ref("rooms/" + code).set({
    code: code,
    host: myId,
    status: "lobby",
    isPublic: Boolean(isPublic),
    lastActivity: Date.now(),
    settings: {
      rounds: 1,
      topic: "games",
      turnTime: 45,
      isPublic: Boolean(isPublic),
      vipRoom: vip,
      enableLeader: true,
      enableJoker: false,
      enableAnalyst: false,
      customWords: ""
    },
    scores: { [myId]: 0 },
    players: {
      [myId]: Object.assign({
        id: myId,
        name: nick,
        alive: true,
        afkCount: 0
      }, meta)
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
    const plsCount = Object.keys(data.players || {}).length;
    const maxP = (data.settings && data.settings.vipRoom) ? 12 : 10;

    if (data.status !== "lobby" && (!data.players || !data.players[myId])) {
      if (!isAuto) alert("Игра уже идёт!");
      return;
    }
    if (plsCount >= maxP && (!data.players || !data.players[myId])) {
      if (!isAuto) alert("Комната заполнена (максимум " + maxP + " игроков)!");
      return;
    }

    const existingScore = (data.scores && typeof data.scores[myId] === "number") ? data.scores[myId] : 0;
    const meta = typeof getMyPublicMeta === "function" ? getMyPublicMeta() : {};
    const updates = {};
    updates["players/" + myId] = Object.assign({
      id: myId,
      name: nick,
      alive: true,
      afkCount: 0
    }, meta);
    updates["scores/" + myId] = existingScore;
    updates["lastActivity"] = Date.now();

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
    const plsIds = Object.keys(roomData.players || {}).filter(id => id !== myId);
    if (roomData.host === myId) {
      if (plsIds.length > 0) {
        const nextHost = plsIds[0];
        db.ref("rooms/" + currentRoom).update({
          host: nextHost,
          ["players/" + myId]: null,
          lastActivity: Date.now()
        });
      } else {
        db.ref("rooms/" + currentRoom).remove();
      }
    } else {
      db.ref("rooms/" + currentRoom).update({
        ["players/" + myId]: null,
        lastActivity: Date.now()
      });
    }
  }
  if (roomRef) roomRef.off();
  currentRoom = null;
  roomData = null;
  lastNotifiedTurnKey = "";
  lastAnimatedRoleKey = "";
  turnHandledKey = "";
  xpAwardedForMatch = false;
  showScreen("screen-home");
}

function transferHost(targetId) {
  if (!roomData || roomData.host !== myId || targetId === myId) return;
  if (!roomData.players || !roomData.players[targetId]) return;
  triggerHaptic("medium");
  playSfx("click");
  db.ref("rooms/" + currentRoom).update({
    host: targetId,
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
  playSfx("click");
  const inviteUrl = "https://t.me/" + BOT_USERNAME + "?startapp=" + currentRoom;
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

function selectSetting(key, val) {
  if (!roomData || roomData.host !== myId) return;
  const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
  if (!isVipRoom && ((key === "rounds" && Number(val) === 3) || (key === "turnTime" && Number(val) === 60))) {
    openVipShop();
    return;
  }
  triggerHaptic("light");
  playSfx("click");
  const upd = {
    ["settings/" + key]: val,
    lastActivity: Date.now()
  };
  if (key === "isPublic") upd.isPublic = Boolean(val);
  db.ref("rooms/" + currentRoom).update(upd);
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
    const curVal = settings.enableLeader !== false;
    db.ref("rooms/" + currentRoom + "/settings/enableLeader").set(!curVal);
  } else if (roleKey === "joker") {
    db.ref("rooms/" + currentRoom + "/settings/enableJoker").set(!Boolean(settings.enableJoker));
  } else if (roleKey === "analyst") {
    db.ref("rooms/" + currentRoom + "/settings/enableAnalyst").set(!Boolean(settings.enableAnalyst));
  }
}

function saveCustomWords() {
  if (!roomData || roomData.host !== myId) return;
  const inp = document.getElementById("input-custom-words");
  if (!inp) return;
  db.ref("rooms/" + currentRoom + "/settings/customWords").set(inp.value.trim());
}

function syncAdvSettingsUI() {
  if (!roomData) return;
  const isHost = (roomData.host === myId);
  const settings = roomData.settings || {};
  const leaderOn = settings.enableLeader !== false;
  const jokerOn = Boolean(settings.enableJoker);
  const analystOn = Boolean(settings.enableAnalyst);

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
  if (cwInp && document.activeElement !== cwInp) {
    cwInp.value = settings.customWords || "";
    cwInp.disabled = !isHost;
  }
}

function autoFixVipText(text) {
  let s = String(text || "").trim();
  if (!s) return s;
  const keyboardMap = {
    "q":"й","w":"ц","e":"у","r":"к","t":"е","y":"н","u":"г","i":"ш","o":"щ","p":"з","[":"х","]":"ъ",
    "a":"ф","s":"ы","d":"в","f":"а","g":"п","h":"р","j":"о","k":"л","l":"д",";":"ж","'":"э",
    "z":"я","x":"ч","c":"с","v":"м","b":"и","n":"т","m":"ь",",":"б",".":"ю"
  };
  const latinChars = (s.match(/[a-zA-Z]/g) || []).length;
  if (latinChars >= 3 && latinChars === s.replace(/[^a-zA-Zа-яА-ЯёЁ]/g, "").length) {
    const lower = s.toLowerCase();
    if (lower !== "minecraft" && lower !== "roblox" && lower !== "valorant" && lower !== "fortnite") {
      s = s.split("").map(ch => {
        const low = ch.toLowerCase();
        const mapped = keyboardMap[low] || ch;
        return ch !== low ? mapped.toUpperCase() : mapped;
      }).join("");
    }
  }
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function sendLobbyChat() {
  const inp = document.getElementById("input-lobby-chat");
  if (!inp || !currentRoom || !roomData || !roomData.players || !roomData.players[myId]) return;
  let text = inp.value.trim();
  if (!text) return;

  const vip = typeof isUserVip === "function" ? isUserVip() : false;
  if (vip) text = autoFixVipText(text);

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";

  const maxMsgs = (roomData.settings && roomData.settings.vipRoom) ? 30 : 15;
  const chatRef = db.ref("rooms/" + currentRoom + "/lobbyChat");
  const newRef = chatRef.push();
  newRef.set({
    id: newRef.key,
    playerId: myId,
    name: roomData.players[myId].name,
    isVip: vip,
    colorClass: roomData.players[myId].colorClass || "",
    badge: roomData.players[myId].badge || "",
    text: text,
    at: Date.now()
  }).then(() => {
    chatRef.once("value").then(snap => {
      const keys = Object.keys(snap.val() || {});
      if (keys.length > maxMsgs) {
        const toDel = keys.slice(0, keys.length - maxMsgs);
        const upd = {};
        toDel.forEach(k => { upd[k] = null; });
        chatRef.update(upd);
      }
    });
  });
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

function pickJokerWord(currentTopic) {
  const dictSource = typeof DICT !== "undefined" ? DICT : {};
  const allTopics = Object.keys(dictSource);
  const otherTopics = allTopics.filter(t => t !== currentTopic);
  const sourceTopics = otherTopics.length > 0 ? otherTopics : allTopics;
  const randomTopic = sourceTopics[Math.floor(Math.random() * sourceTopics.length)];
  const list = dictSource[randomTopic] || [];
  if (!list.length) return "Космос";
  const picked = list[Math.floor(Math.random() * list.length)];
  return picked ? picked.word : "Космос";
}
// ============================================================================
// ЛАРПЕР 1.0 — ИГРОВОЙ МОДУЛЬ (ЧАСТЬ 2: ПАРТИЯ, РОЛИ, ГОЛОСОВАНИЕ, ТИТУЛЫ)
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
  const dictSource = typeof DICT !== "undefined" ? DICT : {};

  let sourceList = [];
  const rawCustom = String(settings.customWords || "").trim();
  if (rawCustom) {
    const splitWords = rawCustom.split(",").map(w => w.trim()).filter(w => w.length >= 2);
    if (splitWords.length >= 4) {
      sourceList = splitWords.map(w => ({ word: w, hints: ["Своя тема", "Загадка"] }));
    }
  }
  if (sourceList.length < 4) {
    sourceList = dictSource[topic] || dictSource.games || [{ word: "Космос", hints: ["Звёзды", "Небо"] }];
  }

  const pool = [...sourceList].sort(() => Math.random() - 0.5);
  const candidates = pool.slice(0, 4).map(item => {
    const hintsArr = Array.isArray(item.hints) && item.hints.length ? item.hints : ["Ассоциация"];
    const h = hintsArr[Math.floor(Math.random() * hintsArr.length)];
    return { word: item.word, hint: h };
  });

  const order = pls.map(p => p.id).sort(() => Math.random() - 0.5);
  const larperCount = pls.length >= 6 ? 2 : 1;
  const roleDeck = [...order].sort(() => Math.random() - 0.5);

  const larperIds = roleDeck.slice(0, larperCount);
  let deckCursor = larperCount;

  const leaderEnabled = settings.enableLeader !== false;
  const leaderId = (leaderEnabled && deckCursor < roleDeck.length) ? roleDeck[deckCursor++] : null;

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

  if (!leaderId) {
    const autoPicked = candidates[0] || { word: "Космос", hint: "Звёзды" };
    db.ref("rooms/" + currentRoom).update({
      status: "game",
      phase: "intro",
      phaseEnd: Date.now() + 7000,
      turnStartedAt: null,
      lastActivity: Date.now(),
      initialRoster: initialRoster,
      wordCandidates: null,
      secretWord: autoPicked.word,
      larperHint: autoPicked.hint,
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
      winReason: null
    });
    return;
  }

  db.ref("rooms/" + currentRoom).update({
    status: "game",
    phase: "choose",
    phaseEnd: Date.now() + 20000,
    turnStartedAt: null,
    lastActivity: Date.now(),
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
  let text = inp.value.trim();
  if (!text) return;

  const vip = typeof isUserVip === "function" ? isUserVip() : false;
  if (vip) text = autoFixVipText(text);

  const myRole = getPlayerRole(roomData, myId);
  const normText = normalizeWord(text);

  if (myRole === "joker") {
    const normJoker = normalizeWord(roomData.jokerWord);
    if (normJoker && (normText === normJoker || (normJoker.length > 3 && normText.includes(normJoker)))) {
      err.textContent = "Нельзя писать само секретное слово!";
      err.classList.remove("hidden");
      triggerHaptic("error");
      return;
    }
  } else if (myRole !== "larper") {
    const normSecret = normalizeWord(roomData.secretWord);
    if (normText === normSecret || (normSecret.length > 3 && normText.includes(normSecret))) {
      err.textContent = "Нельзя писать само загаданное слово!";
      err.classList.remove("hidden");
      triggerHaptic("error");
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
    isVip: Boolean(pl && pl.isVip),
    colorClass: (pl && pl.colorClass) || "",
    badge: (pl && pl.badge) || "",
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
        turnStartedAt: now
      });
    } else {
      db.ref("rooms/" + currentRoom).update({
        phase: "review",
        phaseEnd: now + 4000,
        turnStartedAt: null
      });
    }
  } else {
    db.ref("rooms/" + currentRoom).update({
      turnIndex: nextIdx,
      phaseEnd: now + turnMs,
      turnStartedAt: now
    });
  }
}

function startVotePhase() {
  if (!roomData || roomData.host !== myId) return;
  db.ref("rooms/" + currentRoom).update({
    phase: "vote",
    phaseEnd: Date.now() + 25000,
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
  const maxR = (roomData.settings && roomData.settings.rounds) || 1;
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

function getAvailableReactionsForMe() {
  const list = [...BASE_REACTIONS];
  const vip = typeof isUserVip === "function" ? isUserVip() : false;
  if (vip && typeof userProfile !== "undefined" && userProfile.vipReaction) {
    if (!list.includes(userProfile.vipReaction)) list.push(userProfile.vipReaction);
  }
  return list;
}

function toggleReaction(mid, emoji) {
  if (!currentRoom || !roomData || !roomData.associations || !roomData.associations[mid]) return;
  const msg = roomData.associations[mid];
  const reacts = msg.reactions || {};
  const alreadyHasThis = Boolean(reacts[emoji] && reacts[emoji][myId]);

  if (!alreadyHasThis) {
    let myReactCount = 0;
    Object.keys(reacts).forEach(rKey => {
      if (reacts[rKey] && reacts[rKey][myId]) myReactCount++;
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
  let text = inp.value.trim();
  if (!text || !currentRoom || !roomData.players[myId] || !roomData.players[myId].alive) return;

  const vip = typeof isUserVip === "function" ? isUserVip() : false;
  if (vip) text = autoFixVipText(text);

  triggerHaptic("light");
  playSfx("click");
  inp.value = "";
  const pl = roomData.players[myId];
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: pl.name,
    isVip: Boolean(pl.isVip),
    colorClass: pl.colorClass || "",
    badge: pl.badge || "",
    text: text
  });
}

function sendQuickChat(templateText) {
  if (!templateText || !currentRoom || !roomData || !roomData.players[myId] || !roomData.players[myId].alive) return;
  triggerHaptic("light");
  playSfx("click");
  const pl = roomData.players[myId];
  db.ref("rooms/" + currentRoom + "/chat").push({
    name: pl.name,
    isVip: Boolean(pl.isVip),
    colorClass: pl.colorClass || "",
    badge: pl.badge || "",
    text: templateText
  });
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
  });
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
  playSfx("click");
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
      verdictDesc = "Джокер добился своего изгнания и мгновенно побеждает (+2 очка)!";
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
  upd.sysMsg = reasonMsg + " Но в игре ещё остался второй Ларпер — продолжаем!";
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

function finishGame(winner, winReason) {
  if (!roomData || roomData.phase === "end") return;
  const currentScores = Object.assign({}, roomData.scores || {});
  const pls = Object.values(roomData.players || {});

  pls.forEach(p => {
    const role = getPlayerRole(roomData, p.id);
    let delta = 0;

    if (winner === "joker") {
      if (role === "joker") delta = 2;
    } else if (winner === "larper") {
      if (role === "larper") delta = 1;
    } else if (winner === "civils") {
      if (isPlayerCivilTeam(roomData, p.id)) delta = 1;
    }

    const prev = typeof currentScores[p.id] === "number" ? currentScores[p.id] : 0;
    currentScores[p.id] = prev + delta;
  });

  db.ref("rooms/" + currentRoom).update({
    phase: "end",
    winner: winner,
    winReason: winReason,
    scores: currentScores,
    tallyData: null,
    sysMsg: null
  });
}

function backToLobby() {
  if (roomData && roomData.host === myId) {
    triggerHaptic("light");
    playSfx("click");
    xpAwardedForMatch = false;
    turnHandledKey = "";
    db.ref("rooms/" + currentRoom).update({
      status: "lobby",
      phase: null,
      lastActivity: Date.now(),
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
      wordCandidates: null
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
    xpAwardedForMatch = false;
    showScreen("screen-lobby");

    const isVipRoom = Boolean(roomData.settings && roomData.settings.vipRoom);
    const isPub = Boolean(roomData.isPublic) || Boolean(roomData.settings && roomData.settings.isPublic);
    const maxP = isVipRoom ? 12 : 10;

    const visBadge = document.getElementById("lobby-visibility-badge");
    if (visBadge) {
      visBadge.textContent = (isVipRoom ? "👑 VIP • " : "") + (isPub ? "🌐 Открытая" : "🔒 Приватная");
      visBadge.className = isVipRoom ? "badge badge-score" : "badge";
    }

    document.getElementById("lobby-code").textContent = roomData.code;
    document.getElementById("players-count").textContent = pls.length;
    document.getElementById("player-max").textContent = maxP;

    const rangeBadge = document.getElementById("lobby-range-badge");
    if (rangeBadge) rangeBadge.textContent = "от 3 до " + maxP + " чел.";

    const chatLimitBadge = document.getElementById("lobby-chat-limit");
    if (chatLimitBadge) {
      chatLimitBadge.textContent = isVipRoom ? "👑 до 30 сообщ." : "до 15 сообщ.";
      chatLimitBadge.className = isVipRoom ? "badge badge-score" : "badge";
    }

    document.getElementById("lobby-hint-players").textContent = pls.length >= 6
      ? "🔥 В комнате 6+ игроков — в игре будет 2 Ларпера!"
      : "От 3 игроков для старта (от 6 игроков — 2 Ларпера)";

    document.getElementById("host-settings").classList.toggle("hidden", !isHost);
    document.getElementById("guest-settings").classList.toggle("hidden", isHost);
    document.getElementById("btn-start").classList.toggle("hidden", !isHost);

    const pill60 = document.getElementById("pill-vip-time60");
    if (pill60) pill60.classList.toggle("hidden", !isVipRoom);
    const pill3 = document.getElementById("pill-vip-rounds3");
    if (pill3) pill3.classList.toggle("hidden", !isVipRoom);

    const rnd = (roomData.settings && roomData.settings.rounds) || 1;
    const top = (roomData.settings && roomData.settings.topic) || "games";
    const tTime = (roomData.settings && Number(roomData.settings.turnTime)) || 45;

    document.querySelectorAll("#turntime-pills .pill").forEach(e => {
      e.classList.toggle("selected", Number(e.dataset.val) === tTime);
    });
    document.querySelectorAll("#rounds-pills .pill").forEach(e => {
      e.classList.toggle("selected", Number(e.dataset.val) === rnd);
    });
    document.querySelectorAll("#topic-pills .pill").forEach(e => {
      e.classList.toggle("selected", e.dataset.val === top);
    });
    document.getElementById("guest-settings-info").textContent = (TOPIC_NAMES[top] || top) + " • " + rnd + " круг(а) • " + tTime + "с";

    syncAdvSettingsUI();

    const le = document.getElementById("lobby-players");
    le.innerHTML = "";
    pls.forEach(p => {
      const d = document.createElement("div");
      d.className = "player-item " + (p.frameClass || "");
      const nameSpan = document.createElement("span");
      nameSpan.innerHTML = formatPlayerNameHtml(p.name, p) + (p.id === myId ? " (Ты)" : "");
      d.appendChild(nameSpan);

      const rightWrap = document.createElement("div");
      rightWrap.style.cssText = "display:flex; align-items:center; gap:6px;";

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
        crownBtn.className = "btn-icon";
        crownBtn.style.cssText = "padding:3px 7px; font-size:12px;";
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

    renderLobbyChat();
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
      document.getElementById("role-memo").textContent = "Ты Джокер! Твоё слово из другой темы. Сделай так, чтобы тебя выгнали на голосовании — тогда ты мгновенно победишь (+2 очка)!";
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
      allyBox.textContent = "🤝 Второй Ларпер: " + allies.join(", ");
      allyBox.classList.remove("hidden");
    }
    document.getElementById("role-memo").textContent = "Притворись своим и не спались. Пиши общие ассоциации, вычисляй слово по чужим ответам и выживи на голосовании.";
  } else if (isJoker) {
    document.getElementById("secret-word-box").textContent = "Твоё слово: " + (roomData.jokerWord || "—");
    document.getElementById("role-memo").textContent = "У тебя слово из другой темы! Вызывай подозрения аккуратно: если тебя выгонят на голосовании — ты сразу выиграешь (+2 очка).";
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
      document.getElementById("turn-who").innerHTML = myTurn
        ? "🟢 Твой ход! Введи ассоциацию:"
        : "⏳ Сейчас ходит: " + (ap ? formatPlayerNameHtml(ap.name, ap) : "...");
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

    let myWin = false;
    if (w === "civils" && isPlayerCivilTeam(roomData, myId)) myWin = true;
    if (w === "larper" && isLarper) myWin = true;
    if (w === "joker" && isJoker) myWin = true;

    if (!xpAwardedForMatch) {
      xpAwardedForMatch = true;
      playSfx("win");
      if (typeof addPlayerXp === "function") {
        addPlayerXp(myWin ? 60 : 25);
      }
    }

    if (w === "civils") {
      document.getElementById("end-title").textContent = "🛡️ Победа Мирных!";
    } else if (w === "joker") {
      document.getElementById("end-title").textContent = "🃏 Победа Джокера!";
    } else {
      document.getElementById("end-title").textContent = "🎭 Победа Ларперов!";
    }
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
    const sb = document.getElementById("end-scoreboard");
    sb.innerHTML = "";
    const sbTitle = document.createElement("div");
    sbTitle.style.cssText = "font-size:13px; font-weight:700; color:var(--hint); margin-bottom:2px;";
    sbTitle.textContent = "🏆 Таблица очков и титулы матча:";
    sb.appendChild(sbTitle);

    const sortedPls = [...pls].sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));
    sortedPls.forEach(p => {
      const row = document.createElement("div");
      row.className = "player-item " + (p.frameClass || "");
      row.style.alignItems = "flex-start";

      const leftCol = document.createElement("div");
      const role = getPlayerRole(roomData, p.id);
      let delta = 0;
      if (roomData.winner === "joker" && role === "joker") delta = 2;
      else if (roomData.winner === "larper" && role === "larper") delta = 1;
      else if (roomData.winner === "civils" && isPlayerCivilTeam(roomData, p.id)) delta = 1;

      const nameLine = document.createElement("div");
      nameLine.style.fontWeight = "600";
      nameLine.innerHTML = formatPlayerNameHtml(p.name, p) + (delta > 0 ? " (+" + delta + ")" : "");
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

function renderLobbyChat() {
  const box = document.getElementById("lobby-chat-feed");
  if (!box) return;
  const msgs = Object.values(roomData.lobbyChat || {});
  box.innerHTML = "";
  if (!msgs.length) {
    const empty = document.createElement("div");
    empty.className = "sub";
    empty.textContent = "Поздоровайся с игроками перед стартом...";
    box.appendChild(empty);
    return;
  }
  msgs.forEach(m => {
    const d = document.createElement("div");
    d.className = "chat-line";
    const st = document.createElement("strong");
    st.innerHTML = formatPlayerNameHtml(m.name, m) + ": ";
    d.appendChild(st);
    d.appendChild(document.createTextNode(m.text));
    box.appendChild(d);
  });
  box.scrollTop = box.scrollHeight;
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

  const myReactsList = getAvailableReactionsForMe();
  fe.innerHTML = "";
  arr.forEach(it => {
    const d = document.createElement("div");
    d.className = "feed-msg";

    const head = document.createElement("div");
    head.className = "feed-head";
    const s1 = document.createElement("span");
    s1.innerHTML = formatPlayerNameHtml(it.playerName, it);
    const s2 = document.createElement("span");
    s2.textContent = "Этап " + (it.stage || 1) + " • Круг " + it.round;
    head.appendChild(s1);
    head.appendChild(s2);

    const body = document.createElement("div");
    body.className = "feed-text" + (it.skipped ? " feed-skipped" : "");
    body.textContent = it.text;

    const reacts = document.createElement("div");
    reacts.className = "reactions";

    const allEmojisSet = new Set(myReactsList);
    if (it.reactions) {
      Object.keys(it.reactions).forEach(k => {
        if (it.reactions[k] && Object.keys(it.reactions[k]).length > 0) allEmojisSet.add(k);
      });
    }

    allEmojisSet.forEach(e => {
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
    d.className = "chat-line";
    const st = document.createElement("strong");
    st.innerHTML = formatPlayerNameHtml(m.name, m) + ": ";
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
    } else if (p.id === myId || !isAlive || blockedAnalyst) {
      b.disabled = true;
      left.innerHTML = (hasVoted ? "✅ " : "⏳ ") + formatPlayerNameHtml(p.name, p);
      right.textContent = (p.id === myId ? "Это ты" : (isAnalystBlockedFromVoting(roomData, p.id) ? "🕵️ Досье" : ""));
    } else {
      if (mv === p.id) b.style.borderColor = "var(--btn)";
      left.innerHTML = (hasVoted ? "✅ " : "⏳ ") + formatPlayerNameHtml(p.name, p);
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

initProfileSystem();




