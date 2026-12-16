const express = require('express');
const http = require('http');
const path = require('path');
const fs = require('fs');
const WebSocket = require('ws');
const { WebcastPushConnection } = require('tiktok-live-connector');

const PORT = process.env.PORT || 3000;
const CONFIG_PATH = path.join(__dirname, 'config.json');

const DEFAULT_CONFIG = {
  configVersion: 3,
  tiktokUsername: '',
  connectionMode: 'direct', // 'direct' | 'tikfinity'
  tikfinityUrl: 'ws://localhost:21213',
  settings: {
    arenaTitle: 'سباق الدول لايف',
    targetPoints: 100,
    pointsPerCoin: 1,
    winMode: 'continuous', // 'continuous' | 'round_reset'
    autoSortLanes: true,
    enableChatNudge: true,
    enableLikeNudge: false,
    enableIdleDrift: false,
    soundEnabled: true,
    masterVolume: 0.72,
    showGiftLegend: true,
    showFlags: true,
    showViewerFeed: true,
    trackTheme: 'emerald_stadium' // 'emerald_stadium' | 'cyber_night' | 'sunset_arena'
  },
  racers: [
    {
      id: 'morocco',
      name: 'المغرب',
      countryCode: 'MA',
      species: 'horse',
      color: '#EF4444',
      glow: '#FCA5A5',
      flag: '🇲🇦',
      giftName: 'Rose',
      giftLabelAr: 'وردة',
      giftCoins: 1,
      giftEmoji: '🌹',
      keywords: ['morocco', 'maroc', 'المغرب', 'مغرب', 'rose', 'وردة'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'algeria',
      name: 'الجزائر',
      countryCode: 'DZ',
      species: 'wolf',
      color: '#10B981',
      glow: '#6EE7B7',
      flag: '🇩🇿',
      giftName: 'TikTok',
      giftLabelAr: 'تيك توك',
      giftCoins: 1,
      giftEmoji: '🎵',
      keywords: ['algeria', 'algerie', 'dz', 'الجزائر', 'جزائر', 'tiktok'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'saudi',
      name: 'السعودية',
      countryCode: 'SA',
      species: 'horse',
      color: '#22C55E',
      glow: '#86EFAC',
      flag: '🇸🇦',
      giftName: 'GG',
      giftLabelAr: 'جي جي',
      giftCoins: 1,
      giftEmoji: '🎮',
      keywords: ['saudi', 'ksa', 'السعودية', 'سعودية', 'gg'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'egypt',
      name: 'مصر',
      countryCode: 'EG',
      species: 'lion',
      color: '#F59E0B',
      glow: '#FDE68A',
      flag: '🇪🇬',
      giftName: 'Heart Me',
      giftLabelAr: 'أحبني',
      giftCoins: 1,
      giftEmoji: '💓',
      keywords: ['egypt', 'egypte', 'مصر', 'heart me'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'uae',
      name: 'الإمارات',
      countryCode: 'AE',
      species: 'phoenix',
      color: '#38BDF8',
      glow: '#BAE6FD',
      flag: '🇦🇪',
      giftName: 'Ice Cream Cone',
      giftLabelAr: 'آيس كريم',
      giftCoins: 1,
      giftEmoji: '🍦',
      keywords: ['uae', 'dubai', 'الامارات', 'الإمارات', 'ice cream'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'iraq',
      name: 'العراق',
      countryCode: 'IQ',
      species: 'tiger',
      color: '#FB923C',
      glow: '#FED7AA',
      flag: '🇮🇶',
      giftName: 'Football',
      giftLabelAr: 'كرة قدم',
      giftCoins: 1,
      giftEmoji: '⚽',
      keywords: ['iraq', 'irak', 'العراق', 'عراق', 'football'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'palestine',
      name: 'فلسطين',
      countryCode: 'PS',
      species: 'horse',
      color: '#34D399',
      glow: '#A7F3D0',
      flag: '🇵🇸',
      giftName: 'Weights',
      giftLabelAr: 'أوزان',
      giftCoins: 1,
      giftEmoji: '🏋️',
      keywords: ['palestine', 'فلسطين', 'weights'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'tunisia',
      name: 'تونس',
      countryCode: 'TN',
      species: 'panther',
      color: '#F43F5E',
      glow: '#FDA4AF',
      flag: '🇹🇳',
      giftName: 'Tennis',
      giftLabelAr: 'تنس',
      giftCoins: 1,
      giftEmoji: '🎾',
      keywords: ['tunisia', 'tunisie', 'تونس', 'tennis'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'turkey',
      name: 'تركيا',
      countryCode: 'TR',
      species: 'bull',
      color: '#E879F9',
      glow: '#F5D0FE',
      flag: '🇹🇷',
      giftName: 'Thumbs Up',
      giftLabelAr: 'إعجاب',
      giftCoins: 1,
      giftEmoji: '👍',
      keywords: ['turkey', 'turkiye', 'تركيا', 'thumbs'],
      boostPower: 1.0,
      enabled: true
    },
    {
      id: 'usa',
      name: 'أمريكا',
      countryCode: 'US',
      species: 'dragon',
      color: '#60A5FA',
      glow: '#BFDBFE',
      flag: '🇺🇸',
      giftName: 'Cake Slice',
      giftLabelAr: 'قطعة كيك',
      giftCoins: 1,
      giftEmoji: '🍰',
      keywords: ['usa', 'us', 'america', 'أمريكا', 'امريكا', 'cake'],
      boostPower: 1.0,
      enabled: true
    }
  ],
  specialGifts: [
    { giftName: 'Galaxy', emoji: '🌌', effect: 'overdrive', label: 'مضاعفة الجالاكسي ×2' },
    { giftName: 'Rosa Nebula', emoji: '🌠', effect: 'overdrive', label: 'مضاعفة النيبولا ×2' },
    { giftName: 'Corgi', emoji: '🐶', effect: 'freeze_rivals', label: 'تجميد المنافسين' },
    { giftName: 'Money Gun', emoji: '🔫', effect: 'overdrive', label: 'تيربو مضاعف ×2' },
    { giftName: 'Lion', emoji: '🦁', effect: 'super_nova', label: 'قوة الأسد الخارقة' }
  ]
};

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
      if (parsed.configVersion === DEFAULT_CONFIG.configVersion) {
        return {
          ...DEFAULT_CONFIG,
          ...parsed,
          settings: { ...DEFAULT_CONFIG.settings, ...(parsed.settings || {}) },
          racers: Array.isArray(parsed.racers) && parsed.racers.length ? parsed.racers : DEFAULT_CONFIG.racers,
          specialGifts: Array.isArray(parsed.specialGifts) ? parsed.specialGifts : DEFAULT_CONFIG.specialGifts
        };
      }
    }
  } catch (err) {
    console.error('[Config] Failed to load config.json, using defaults:', err.message);
  }
  saveConfig(DEFAULT_CONFIG);
  return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
}

function saveConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), 'utf8');
  } catch (err) {
    console.error('[Config] Failed to save config.json:', err.message);
  }
}

let config = loadConfig();

// Runtime state
let tiktokConnection = null;
let tikfinitySocket = null;
let demoInterval = null;
let demoComboTimers = [];

const connectionState = {
  connected: false,
  connecting: false,
  mode: config.connectionMode,
  username: config.tiktokUsername,
  roomId: null,
  viewerCount: 0,
  demoActive: false,
  lastError: null
};

// Track viewer preferences (which beast they last supported) & streak deduplication
const viewerFavoriteRacer = new Map();
const activeStreaks = new Map();
const recentEventLog = [];

function pushLog(entry) {
  const item = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 7),
    time: new Date().toLocaleTimeString(),
    ...entry
  };
  recentEventLog.unshift(item);
  if (recentEventLog.length > 60) recentEventLog.pop();
  return item;
}

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/dashboard', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'dashboard.html'));
});

app.get('/api/state', (_req, res) => {
  res.json({ config, status: connectionState, logs: recentEventLog });
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

function broadcast(payload) {
  const data = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

function broadcastStatus() {
  broadcast({ type: 'status', status: connectionState });
}

function normalizeStr(s) {
  return String(s || '').trim().toLowerCase();
}

function getEnabledRacers() {
  const active = config.racers.filter((r) => r.enabled !== false);
  return active.length > 0 ? active : config.racers;
}

function findRacerForGift(giftName, userId) {
  const norm = normalizeStr(giftName);
  const racers = getEnabledRacers();

  // 1. Exact giftName or Arabic gift label match
  let found = racers.find((r) => normalizeStr(r.giftName) === norm || (r.giftLabelAr && normalizeStr(r.giftLabelAr) === norm));
  if (found) return found;

  // 2. Partial giftName match
  found = racers.find(
    (r) => norm && normalizeStr(r.giftName) && (norm.includes(normalizeStr(r.giftName)) || normalizeStr(r.giftName).includes(norm))
  );
  if (found) return found;

  // 3. Keyword match inside giftName (e.g. "I Love Egypt" -> Egypt racer)
  found = racers.find((r) =>
    Array.isArray(r.keywords) && r.keywords.some((kw) => kw && norm.includes(normalizeStr(kw)))
  );
  if (found) return found;

  // 4. Viewer's previously chosen racer
  if (userId && viewerFavoriteRacer.has(userId)) {
    const favId = viewerFavoriteRacer.get(userId);
    const fav = racers.find((r) => r.id === favId);
    if (fav) return fav;
  }

  // 5. Deterministic hash fallback so no gift is wasted
  let hash = 0;
  for (let i = 0; i < norm.length; i++) {
    hash = (hash * 31 + norm.charCodeAt(i)) >>> 0;
  }
  return racers[hash % racers.length];
}

function findSpecialGift(giftName) {
  const norm = normalizeStr(giftName);
  return (config.specialGifts || []).find((sg) => {
    const target = normalizeStr(sg.giftName);
    return target && (norm === target || norm.includes(target));
  });
}

function processIncomingGift({
  userId,
  nickname,
  avatarUrl,
  giftId,
  giftName,
  giftPictureUrl,
  diamondCount = 1,
  repeatCount = 1,
  explicitDelta = null,
  repeatEnd = true,
  giftType = 0,
  isSimulated = false
}) {
  const streakKey = `${userId || nickname}:${giftId || giftName}`;
  const now = Date.now();
  let delta = explicitDelta !== null ? Math.max(1, Number(explicitDelta) || 1) : Math.max(1, Number(repeatCount) || 1);

  if (giftType === 1 && !isSimulated) {
    const prev = activeStreaks.get(streakKey);
    if (prev && now - prev.ts < 8000) {
      if (repeatCount < prev.count || (repeatCount === 1 && now - prev.ts > 1100)) {
        // Brand-new gift tap / combo started by same user — never drop it!
        delta = Math.max(1, Number(repeatCount) || 1);
        activeStreaks.set(streakKey, { count: repeatCount, ts: now });
        if (repeatEnd) activeStreaks.delete(streakKey);
      } else if (repeatEnd && repeatCount <= prev.count) {
        activeStreaks.delete(streakKey);
        return; // Final end-of-streak duplicate already counted
      } else {
        delta = Math.max(0, repeatCount - prev.count);
        prev.count = repeatCount;
        prev.ts = now;
        if (repeatEnd) activeStreaks.delete(streakKey);
        if (delta === 0) return;
      }
    } else {
      activeStreaks.set(streakKey, { count: repeatCount, ts: now });
      if (repeatEnd) activeStreaks.delete(streakKey);
    }
  }

  const special = findSpecialGift(giftName);
  const racer = findRacerForGift(giftName, userId || nickname);
  if (racer && (userId || nickname)) {
    viewerFavoriteRacer.set(userId || nickname, racer.id);
  }

  const totalDiamonds = Math.max(1, Number(diamondCount) || 1) * delta;
  const pointsPerCoin = Number(config.settings.pointsPerCoin) || 1;
  const powerMult = racer ? Number(racer.boostPower || 1) : 1;
  const pointsAdded = Math.max(1, Math.round(totalDiamonds * pointsPerCoin * powerMult));

  const eventPayload = {
    type: 'gift',
    racerId: racer ? racer.id : null,
    racerName: racer ? racer.name : 'ARENA',
    userId: userId || nickname,
    nickname: nickname || 'TikTok Fan',
    avatarUrl: avatarUrl || '',
    giftName: giftName || 'Gift',
    giftEmoji: (special && special.emoji) || (racer && racer.giftEmoji) || '🎁',
    giftPictureUrl: giftPictureUrl || '',
    diamondCount: Number(diamondCount) || 1,
    repeatCount: Number(repeatCount) || 1,
    delta,
    pointsAdded,
    boostAmount: pointsAdded,
    special: special || (totalDiamonds >= 100 ? { effect: 'meteor_rain', label: `${giftName.toUpperCase()} STORM!`, emoji: '⚡' } : null),
    isSimulated
  };

  broadcast(eventPayload);

  const logEntry = pushLog({
    kind: special ? 'special' : 'gift',
    user: eventPayload.nickname,
    text: `${eventPayload.giftEmoji} ${eventPayload.giftName} ×${eventPayload.repeatCount} (+${pointsAdded} pts) → ${eventPayload.racerName}${special ? ' [' + special.label + ']' : ''}`
  });
  broadcast({ type: 'log', entry: logEntry });
}

function processIncomingChat({ userId, nickname, avatarUrl, comment }) {
  if (!config.settings.enableChatNudge) return;
  const norm = normalizeStr(comment);
  if (!norm) return;

  const racers = getEnabledRacers();
  const matched = racers.find((r) => {
    const nameMatch = norm.includes(normalizeStr(r.name)) || norm.includes(normalizeStr(r.species));
    const kwMatch = Array.isArray(r.keywords) && r.keywords.some((kw) => kw && norm.includes(normalizeStr(kw)));
    return nameMatch || kwMatch;
  });

  if (matched) {
    viewerFavoriteRacer.set(userId || nickname, matched.id);
    broadcast({
      type: 'chat',
      racerId: matched.id,
      racerName: matched.name,
      nickname: nickname || 'Viewer',
      avatarUrl: avatarUrl || '',
      comment,
      pointsAdded: 1,
      boostAmount: 1
    });
    const logEntry = pushLog({
      kind: 'chat',
      user: nickname || 'Viewer',
      text: `💬 "${comment.slice(0, 32)}" (+1 pt) → ${matched.name}`
    });
    broadcast({ type: 'log', entry: logEntry });
  }
}

function processIncomingLike({ userId, nickname, avatarUrl, likeCount = 1 }) {
  if (!config.settings.enableLikeNudge) return;
  const racers = getEnabledRacers();
  let target = null;
  if (viewerFavoriteRacer.has(userId || nickname)) {
    target = racers.find((r) => r.id === viewerFavoriteRacer.get(userId || nickname));
  }
  if (!target) {
    target = racers[Math.floor(Math.random() * racers.length)];
  }
  if (!target) return;

  const count = Math.min(30, Math.max(1, Number(likeCount) || 1));
  const pts = Math.max(1, Math.round(count / 10));
  broadcast({
    type: 'like',
    racerId: target.id,
    nickname: nickname || 'Viewer',
    avatarUrl: avatarUrl || '',
    likeCount: count,
    pointsAdded: pts,
    boostAmount: pts
  });
}

// Disconnect all live bridges
async function disconnectLive() {
  if (tiktokConnection) {
    try {
      tiktokConnection.disconnect();
    } catch (_) {}
    tiktokConnection = null;
  }
  if (tikfinitySocket) {
    try {
      tikfinitySocket.close();
    } catch (_) {}
    tikfinitySocket = null;
  }
  connectionState.connected = false;
  connectionState.connecting = false;
  connectionState.roomId = null;
  connectionState.viewerCount = 0;
  broadcastStatus();
}

async function connectDirectTikTok(username) {
  await disconnectLive();
  const cleanUser = String(username || '').replace(/^@+/, '').trim();
  if (!cleanUser) {
    connectionState.lastError = 'Please enter a valid TikTok @username.';
    broadcastStatus();
    return;
  }

  config.tiktokUsername = cleanUser;
  config.connectionMode = 'direct';
  saveConfig(config);

  connectionState.connecting = true;
  connectionState.mode = 'direct';
  connectionState.username = cleanUser;
  connectionState.lastError = null;
  broadcastStatus();

  const logStart = pushLog({ kind: 'system', user: 'SYSTEM', text: `Connecting to TikTok Live @${cleanUser}...` });
  broadcast({ type: 'log', entry: logStart });

  const conn = new WebcastPushConnection(cleanUser, {
    processInitialData: false,
    enableExtendedGiftInfo: false,
    enableWebsocketUpgrade: true,
    requestPollingIntervalMs: 1000
  });
  tiktokConnection = conn;

  conn.on('gift', (data) => {
    processIncomingGift({
      userId: data.userId || data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      avatarUrl: data.profilePictureUrl,
      giftId: data.giftId,
      giftName: data.giftName || `Gift #${data.giftId}`,
      giftPictureUrl: data.giftPictureUrl,
      diamondCount: data.diamondCount || 1,
      repeatCount: data.repeatCount || 1,
      repeatEnd: Boolean(data.repeatEnd),
      giftType: data.giftType || 0
    });
  });

  conn.on('chat', (data) => {
    processIncomingChat({
      userId: data.userId || data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      avatarUrl: data.profilePictureUrl,
      comment: data.comment
    });
  });

  conn.on('like', (data) => {
    processIncomingLike({
      userId: data.userId || data.uniqueId,
      nickname: data.nickname || data.uniqueId,
      avatarUrl: data.profilePictureUrl,
      likeCount: data.likeCount || 1
    });
  });

  conn.on('roomUser', (data) => {
    if (typeof data.viewerCount === 'number') {
      connectionState.viewerCount = data.viewerCount;
      broadcastStatus();
    }
  });

  conn.on('streamEnd', () => {
    connectionState.connected = false;
    connectionState.connecting = false;
    connectionState.lastError = 'TikTok stream ended.';
    broadcastStatus();
    broadcast({ type: 'log', entry: pushLog({ kind: 'system', user: 'SYSTEM', text: 'TikTok LIVE stream ended.' }) });
  });

  conn.on('disconnected', () => {
    if (tiktokConnection === conn) {
      connectionState.connected = false;
      connectionState.connecting = false;
      broadcastStatus();
    }
  });

  conn.on('error', (err) => {
    console.error('[TikTok Direct Error]', err?.message || err);
  });

  try {
    const state = await conn.connect();
    if (tiktokConnection !== conn) return;
    connectionState.connected = true;
    connectionState.connecting = false;
    connectionState.roomId = state.roomId || null;
    connectionState.lastError = null;
    broadcastStatus();
    broadcast({
      type: 'log',
      entry: pushLog({ kind: 'system', user: 'SYSTEM', text: `Connected LIVE to @${cleanUser} (Room ${state.roomId || 'active'})!` })
    });
  } catch (err) {
    if (tiktokConnection !== conn) return;
    connectionState.connected = false;
    connectionState.connecting = false;
    connectionState.lastError = err?.message || 'Failed to connect. Make sure the user is currently LIVE on TikTok (or switch to TikFinity Bridge).';
    broadcastStatus();
    broadcast({
      type: 'log',
      entry: pushLog({ kind: 'error', user: 'ERROR', text: connectionState.lastError })
    });
  }
}

async function connectTikFinity(url) {
  await disconnectLive();
  const wsUrl = (url || config.tikfinityUrl || 'ws://localhost:21213').trim();
  config.connectionMode = 'tikfinity';
  config.tikfinityUrl = wsUrl;
  saveConfig(config);

  connectionState.connecting = true;
  connectionState.mode = 'tikfinity';
  connectionState.username = 'TikFinity Bridge';
  connectionState.lastError = null;
  broadcastStatus();

  try {
    const ws = new WebSocket(wsUrl);
    tikfinitySocket = ws;

    ws.on('open', () => {
      if (tikfinitySocket !== ws) return;
      connectionState.connected = true;
      connectionState.connecting = false;
      connectionState.lastError = null;
      broadcastStatus();
      broadcast({ type: 'log', entry: pushLog({ kind: 'system', user: 'SYSTEM', text: `Connected to TikFinity at ${wsUrl}` }) });
    });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString());
        const ev = msg.event || msg.type;
        const data = msg.data || msg;
        if (ev === 'gift') {
          processIncomingGift({
            userId: data.userId || data.uniqueId,
            nickname: data.nickname || data.uniqueId,
            avatarUrl: data.profilePictureUrl,
            giftId: data.giftId,
            giftName: data.giftName || `Gift #${data.giftId}`,
            giftPictureUrl: data.giftPictureUrl,
            diamondCount: data.diamondCount || 1,
            repeatCount: data.repeatCount || 1,
            repeatEnd: Boolean(data.repeatEnd),
            giftType: data.giftType || 0
          });
        } else if (ev === 'chat') {
          processIncomingChat({
            userId: data.userId || data.uniqueId,
            nickname: data.nickname || data.uniqueId,
            avatarUrl: data.profilePictureUrl,
            comment: data.comment
          });
        } else if (ev === 'like') {
          processIncomingLike({
            userId: data.userId || data.uniqueId,
            nickname: data.nickname || data.uniqueId,
            avatarUrl: data.profilePictureUrl,
            likeCount: data.likeCount || 1
          });
        } else if (ev === 'roomUser' && typeof data.viewerCount === 'number') {
          connectionState.viewerCount = data.viewerCount;
          broadcastStatus();
        }
      } catch (_) {}
    });

    ws.on('error', (err) => {
      if (tikfinitySocket !== ws) return;
      connectionState.connected = false;
      connectionState.connecting = false;
      connectionState.lastError = `TikFinity error: ${err.message}. Is TikFinity desktop running with WebSocket enabled?`;
      broadcastStatus();
    });

    ws.on('close', () => {
      if (tikfinitySocket !== ws) return;
      connectionState.connected = false;
      connectionState.connecting = false;
      broadcastStatus();
    });
  } catch (err) {
    connectionState.connected = false;
    connectionState.connecting = false;
    connectionState.lastError = err.message;
    broadcastStatus();
  }
}

// Realistic Demo / Chaos Mode for testing without going live
const DEMO_USERS = [
  'Saif_King', 'Noura.live', 'Aya_Star', 'ZiadPro', 'Luna🌙', 'Karim_99',
  'Mina✨', 'Faisal_VIP', 'Hassan77', 'Sami_X', 'OmarLive', 'Rana_Queen'
];

function stopDemoMode() {
  if (demoInterval) {
    clearInterval(demoInterval);
    demoInterval = null;
  }
  demoComboTimers.forEach((t) => clearTimeout(t));
  demoComboTimers = [];
  connectionState.demoActive = false;
  broadcastStatus();
}

function startDemoMode() {
  stopDemoMode();
  connectionState.demoActive = true;
  connectionState.viewerCount = 842 + Math.floor(Math.random() * 450);
  broadcastStatus();
  broadcast({ type: 'log', entry: pushLog({ kind: 'system', user: 'DEMO', text: 'Auto-Demo Stream Simulator started!' }) });

  const fireRandomEvent = () => {
    const racers = getEnabledRacers();
    if (!racers.length) return;
    const user = DEMO_USERS[Math.floor(Math.random() * DEMO_USERS.length)];
    const roll = Math.random();

    if (roll < 0.08 && config.specialGifts.length) {
      // Special arena gift (+25 to +40 pts)
      const sp = config.specialGifts[Math.floor(Math.random() * config.specialGifts.length)];
      const targetRacer = racers[Math.floor(Math.random() * racers.length)];
      viewerFavoriteRacer.set(user, targetRacer.id);
      processIncomingGift({
        userId: user,
        nickname: user,
        giftName: sp.giftName,
        diamondCount: sp.effect === 'super_nova' ? 40 : 25,
        repeatCount: 1,
        isSimulated: true
      });
    } else if (roll < 0.28) {
      // Gift combo burst (+3 pts per tick)
      const racer = racers[Math.floor(Math.random() * racers.length)];
      const steps = 3 + Math.floor(Math.random() * 5);
      for (let i = 1; i <= steps; i++) {
        const timer = setTimeout(() => {
          if (!connectionState.demoActive) return;
          processIncomingGift({
            userId: user,
            nickname: user,
            giftName: racer.giftName,
            diamondCount: 1,
            repeatCount: i * 3,
            explicitDelta: 3,
            isSimulated: true
          });
        }, i * 190);
        demoComboTimers.push(timer);
      }
    } else if (roll < 0.85) {
      // Normal gift (+1 to +10 pts)
      const racer = racers[Math.floor(Math.random() * racers.length)];
      const pts = Math.random() < 0.25 ? 10 : Math.random() < 0.5 ? 5 : 1;
      processIncomingGift({
        userId: user,
        nickname: user,
        giftName: racer.giftName,
        diamondCount: 1,
        repeatCount: pts,
        explicitDelta: pts,
        isSimulated: true
      });
    } else {
      // Chat nudge (+1 pt)
      const racer = racers[Math.floor(Math.random() * racers.length)];
      processIncomingChat({
        userId: user,
        nickname: user,
        comment: `Go ${racer.name.split(' ')[1] || racer.species}!! 🔥`
      });
    }
  };

  fireRandomEvent();
  demoInterval = setInterval(fireRandomEvent, 520);
}

// WebSocket handler for Game Canvas & Dashboard
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({
    type: 'init',
    config,
    status: connectionState,
    logs: recentEventLog
  }));

  ws.on('message', async (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch (_) {
      return;
    }

    switch (msg.action) {
      case 'connect_direct':
        await connectDirectTikTok(msg.username);
        break;
      case 'connect_tikfinity':
        await connectTikFinity(msg.url);
        break;
      case 'disconnect':
        await disconnectLive();
        broadcast({ type: 'log', entry: pushLog({ kind: 'system', user: 'SYSTEM', text: 'Disconnected from live stream.' }) });
        break;
      case 'update_config':
        if (msg.config) {
          config = {
            ...config,
            ...msg.config,
            settings: { ...config.settings, ...(msg.config.settings || {}) },
            racers: Array.isArray(msg.config.racers) ? msg.config.racers : config.racers,
            specialGifts: Array.isArray(msg.config.specialGifts) ? msg.config.specialGifts : config.specialGifts
          };
          saveConfig(config);
          broadcast({ type: 'config', config });
        }
        break;
      case 'reset_defaults':
        config = JSON.parse(JSON.stringify(DEFAULT_CONFIG));
        saveConfig(config);
        broadcast({ type: 'config', config });
        broadcast({ type: 'command', command: 'reset_all' });
        break;
      case 'simulate_gift':
        processIncomingGift({
          userId: msg.nickname || 'TestViewer',
          nickname: msg.nickname || 'VIP_Viewer',
          giftName: msg.giftName || 'Rose',
          diamondCount: Number(msg.diamondCount) || 1,
          repeatCount: Number(msg.repeatCount) || 1,
          isSimulated: true
        });
        break;
      case 'simulate_combo': {
        const totalSteps = Math.min(20, Math.max(2, Number(msg.steps) || 10));
        const perStep = Math.max(1, Number(msg.perStep) || 5);
        const user = msg.nickname || 'MegaFan_VIP';
        for (let i = 1; i <= totalSteps; i++) {
          setTimeout(() => {
            processIncomingGift({
              userId: user,
              nickname: user,
              giftName: msg.giftName || 'Rose',
              diamondCount: Number(msg.diamondCount) || 1,
              repeatCount: i * perStep,
              explicitDelta: perStep,
              isSimulated: true
            });
          }, i * 140);
        }
        break;
      }
      case 'simulate_chat':
        processIncomingChat({
          userId: msg.nickname || 'ChatFan',
          nickname: msg.nickname || 'ChatFan',
          comment: msg.comment || 'horse'
        });
        break;
      case 'toggle_demo':
        if (connectionState.demoActive) {
          stopDemoMode();
          broadcast({ type: 'log', entry: pushLog({ kind: 'system', user: 'DEMO', text: 'Demo Simulator stopped.' }) });
        } else {
          startDemoMode();
        }
        break;
      case 'game_command':
        broadcast({ type: 'command', command: msg.command, payload: msg.payload });
        break;
      default:
        break;
    }
  });
});

// Keep WebSockets alive through cloud proxies (Render / Cloudflare)
const wsHeartbeat = setInterval(() => {
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      try { client.ping(); } catch (_) {}
    }
  });
}, 25000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n=======================================================`);
  console.log(`  BEAST DASH LIVE — TikTok Interactive Racing Server`);
  console.log(`  Game View (9:16 OBS):  http://localhost:${PORT}`);
  console.log(`  Streamer Dashboard:    http://localhost:${PORT}/dashboard`);
  console.log(`=======================================================\n`);
});
