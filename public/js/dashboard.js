// Streamer Control Dashboard Client
(function () {
  const SPECIES_OPTIONS = [
    { value: 'horse', label: '🐎 Horse' },
    { value: 'wolf', label: '🐺 Wolf' },
    { value: 'lion', label: '🦁 Lion' },
    { value: 'panther', label: '🐆 Panther' },
    { value: 'tiger', label: '🐅 Tiger' },
    { value: 'bull', label: '🐂 Bull' },
    { value: 'phoenix', label: '🦅 Phoenix' },
    { value: 'dragon', label: '🐉 Dragon' }
  ];

  let ws = null;
  let config = null;
  let status = {};
  let logs = [];

  const $ = (id) => document.getElementById(id);

  function showToast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2000);
  }

  function sendWS(payload) {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }

  function renderStatus() {
    const pill = $('statusPill');
    const txt = $('statusText');
    const demoBtn = $('btnDemo');
    const errBox = $('errorAlert');

    pill.className = 'status-pill';
    if (status.connected) {
      pill.classList.add('live');
      txt.textContent = `LIVE • @${status.username || 'TikTok'}`;
    } else if (status.connecting) {
      pill.classList.add('demo');
      txt.textContent = 'CONNECTING...';
    } else if (status.demoActive) {
      pill.classList.add('demo');
      txt.textContent = 'DEMO STREAM ACTIVE';
    } else {
      txt.textContent = 'OFFLINE';
    }

    $('viewerBadge').textContent = `Viewers: ${status.viewerCount || 0}`;
    demoBtn.textContent = status.demoActive ? '⏹ Stop Auto-Demo Stream' : '🎬 Start Auto-Demo Stream';

    if (status.lastError) {
      errBox.textContent = status.lastError;
      errBox.classList.add('show');
    } else {
      errBox.classList.remove('show');
    }
  }

  function renderConnectionFields() {
    if (!config) return;
    $('connMode').value = config.connectionMode || 'direct';
    $('tiktokUsername').value = config.tiktokUsername || '';
    $('tikfinityUrl').value = config.tikfinityUrl || 'ws://localhost:21213';
    toggleConnInputs();
    $('obsUrl').textContent = `${location.protocol}//${location.host}`;
  }

  function toggleConnInputs() {
    const mode = $('connMode').value;
    $('directGroup').style.display = mode === 'direct' ? 'flex' : 'none';
    $('tikfinityGroup').style.display = mode === 'tikfinity' ? 'flex' : 'none';
  }

  function renderSettings() {
    if (!config) return;
    const s = config.settings || {};
    $('setTitle').value = s.arenaTitle || 'BEAST DASH LIVE';
    $('setTheme').value = s.trackTheme || 'emerald_stadium';
    $('setWinMode').value = s.winMode || 'continuous';
    $('setTargetPoints').value = s.targetPoints || 100;
    $('setPointsPerCoin').value = s.pointsPerCoin || 1;
    const volPct = Math.round((typeof s.masterVolume === 'number' ? s.masterVolume : 0.72) * 100);
    $('setVolume').value = volPct;
    $('volVal').textContent = String(volPct);

    $('chkAutoSort').checked = s.autoSortLanes !== false;
    $('chkFlags').checked = Boolean(s.showFlags);
    $('chkChat').checked = s.enableChatNudge !== false;
    $('chkLikes').checked = s.enableLikeNudge === true;
    $('chkIdle').checked = s.enableIdleDrift === true;
    $('chkFeed').checked = s.showViewerFeed !== false;
    $('chkLegend').checked = s.showGiftLegend !== false;
    $('chkSound').checked = s.soundEnabled !== false;
  }

  function renderSimulators() {
    if (!config) return;
    const grid = $('simRacerGrid');
    grid.innerHTML = '';

    (config.racers || []).filter((r) => r.enabled !== false).forEach((r) => {
      const card = document.createElement('div');
      card.className = 'sim-item';
      card.style.borderLeft = `4px solid ${r.color}`;
      card.innerHTML = `
        <div class="sim-label">
          <strong>${r.giftEmoji || '🎁'} ${r.giftName}</strong>
          <span class="muted">${r.name}</span>
        </div>
        <div class="sim-btns">
          <button class="btn sm" data-act="one">+1</button>
          <button class="btn sm" data-act="ten">+10</button>
          <button class="btn sm warn" data-act="combo">+50</button>
        </div>
      `;
      card.querySelector('[data-act="one"]').addEventListener('click', () => {
        sendWS({ action: 'simulate_gift', giftName: r.giftName, nickname: 'LiveTester', repeatCount: 1, diamondCount: 1 });
      });
      card.querySelector('[data-act="ten"]').addEventListener('click', () => {
        sendWS({ action: 'simulate_gift', giftName: r.giftName, nickname: 'ProViewer', repeatCount: 10, diamondCount: 1 });
      });
      card.querySelector('[data-act="combo"]').addEventListener('click', () => {
        sendWS({ action: 'simulate_combo', giftName: r.giftName, nickname: 'SuperFan_VIP', steps: 10, perStep: 5, diamondCount: 1 });
      });
      grid.appendChild(card);
    });

    const spRow = $('simSpecialRow');
    spRow.innerHTML = '';
    (config.specialGifts || []).forEach((sp) => {
      const btn = document.createElement('button');
      btn.className = 'btn sm sky';
      btn.textContent = `${sp.emoji} ${sp.giftName}`;
      btn.title = sp.label;
      btn.addEventListener('click', () => {
        sendWS({ action: 'simulate_gift', giftName: sp.giftName, nickname: 'Whale_VIP', diamondCount: 250, repeatCount: 1 });
      });
      spRow.appendChild(btn);
    });
  }

  function renderRacerTable() {
    if (!config) return;
    const tbody = $('racerTableBody');
    tbody.innerHTML = '';

    (config.racers || []).forEach((r, idx) => {
      const tr = document.createElement('tr');
      const speciesOpts = SPECIES_OPTIONS.map(
        (o) => `<option value="${o.value}" ${r.species === o.value ? 'selected' : ''}>${o.label}</option>`
      ).join('');

      tr.innerHTML = `
        <td><input type="checkbox" class="f-enabled" ${r.enabled !== false ? 'checked' : ''} style="width:18px;height:18px;accent-color:#10b981;" /></td>
        <td><input type="text" class="f-name" value="${escapeAttr(r.name)}" /></td>
        <td><select class="f-species">${speciesOpts}</select></td>
        <td><input type="color" class="f-color" value="${r.color || '#FF9F1C'}" /></td>
        <td><input type="text" class="f-flag" value="${escapeAttr(r.countryCode || r.flag || '')}" placeholder="MA" style="text-align:center;text-transform:uppercase;" /></td>
        <td><input type="text" class="f-gift" value="${escapeAttr(r.giftName || '')}" /></td>
        <td><input type="text" class="f-emoji" value="${escapeAttr(r.giftEmoji || '🎁')}" style="text-align:center;" /></td>
        <td><input type="text" class="f-keywords" value="${escapeAttr((r.keywords || []).join(', '))}" /></td>
        <td><input type="number" class="f-power" value="${r.boostPower || 1}" min="0.3" max="3" step="0.1" /></td>
        <td><button class="btn danger sm f-del" title="Remove">✕</button></td>
      `;

      tr.querySelector('.f-del').addEventListener('click', () => {
        if (config.racers.length <= 2) {
          showToast('Keep at least 2 beasts in the race!');
          return;
        }
        config.racers.splice(idx, 1);
        renderRacerTable();
        renderSimulators();
      });

      tbody.appendChild(tr);
    });
  }

  function escapeAttr(str) {
    return String(str || '').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function lightenHex(hex) {
    // Generate bright glow tint from base color
    const clean = (hex || '#FF9F1C').replace('#', '');
    if (clean.length !== 6) return '#FFF3B0';
    const r = Math.min(255, parseInt(clean.slice(0, 2), 16) + 75);
    const g = Math.min(255, parseInt(clean.slice(2, 4), 16) + 75);
    const b = Math.min(255, parseInt(clean.slice(4, 6), 16) + 75);
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function collectAndSaveConfig() {
    if (!config) return;

    // Collect racers from table
    const rows = Array.from($('racerTableBody').querySelectorAll('tr'));
    const updatedRacers = rows.map((tr, idx) => {
      const prev = config.racers[idx] || {};
      const color = tr.querySelector('.f-color').value || '#FF9F1C';
      const name = tr.querySelector('.f-name').value.trim() || `BEAST ${idx + 1}`;
      const kwRaw = tr.querySelector('.f-keywords').value || '';
      const flagCode = tr.querySelector('.f-flag').value.trim().toUpperCase();
      return {
        id: prev.id || `country-${Date.now()}-${idx}`,
        enabled: tr.querySelector('.f-enabled').checked,
        name,
        countryCode: flagCode || prev.countryCode || '',
        species: tr.querySelector('.f-species').value,
        color,
        glow: lightenHex(color),
        flag: prev.flag || flagCode,
        giftName: tr.querySelector('.f-gift').value.trim() || 'Rose',
        giftLabelAr: prev.giftLabelAr || tr.querySelector('.f-gift').value.trim() || 'هدية',
        giftCoins: prev.giftCoins || 1,
        giftEmoji: tr.querySelector('.f-emoji').value.trim() || '🎁',
        keywords: kwRaw.split(',').map((s) => s.trim()).filter(Boolean),
        boostPower: Math.max(0.3, Math.min(3, parseFloat(tr.querySelector('.f-power').value) || 1))
      };
    });

    const updatedSettings = {
      ...config.settings,
      arenaTitle: $('setTitle').value.trim() || 'BEAST DASH LIVE',
      trackTheme: $('setTheme').value,
      winMode: $('setWinMode').value,
      targetPoints: Math.max(10, parseInt($('setTargetPoints').value, 10) || 100),
      pointsPerCoin: Math.max(0.1, parseFloat($('setPointsPerCoin').value) || 1),
      masterVolume: (parseInt($('setVolume').value, 10) || 0) / 100,
      autoSortLanes: $('chkAutoSort').checked,
      showFlags: $('chkFlags').checked,
      enableChatNudge: $('chkChat').checked,
      enableLikeNudge: $('chkLikes').checked,
      enableIdleDrift: $('chkIdle').checked,
      showViewerFeed: $('chkFeed').checked,
      showGiftLegend: $('chkLegend').checked,
      soundEnabled: $('chkSound').checked
    };

    const nextConfig = {
      ...config,
      connectionMode: $('connMode').value,
      tiktokUsername: $('tiktokUsername').value.trim().replace(/^@+/, ''),
      tikfinityUrl: $('tikfinityUrl').value.trim(),
      settings: updatedSettings,
      racers: updatedRacers
    };

    sendWS({ action: 'update_config', config: nextConfig });
    showToast('Saved & synced live!');
  }

  function renderLogs() {
    const list = $('logList');
    if (!logs.length) {
      list.innerHTML = '<div class="muted">Waiting for live TikTok or Demo events...</div>';
      return;
    }
    list.innerHTML = logs.slice(0, 40).map((entry) => `
      <div class="log-row ${entry.kind || ''}">
        <span class="log-time">${entry.time || ''}</span>
        <span class="log-user">${escapeAttr(entry.user || '')}</span>
        <span>${escapeAttr(entry.text || '')}</span>
      </div>
    `).join('');
  }

  // Event Listeners
  $('connMode').addEventListener('change', toggleConnInputs);
  $('setVolume').addEventListener('input', (e) => { $('volVal').textContent = e.target.value; });

  $('btnConnect').addEventListener('click', () => {
    const mode = $('connMode').value;
    if (mode === 'direct') {
      sendWS({ action: 'connect_direct', username: $('tiktokUsername').value });
    } else {
      sendWS({ action: 'connect_tikfinity', url: $('tikfinityUrl').value });
    }
  });

  $('btnDisconnect').addEventListener('click', () => sendWS({ action: 'disconnect' }));
  $('btnDemo').addEventListener('click', () => sendWS({ action: 'toggle_demo' }));
  $('btnResetRace').addEventListener('click', () => sendWS({ action: 'game_command', command: 'reset_race' }));
  $('btnResetScores').addEventListener('click', () => sendWS({ action: 'game_command', command: 'reset_scores' }));
  $('btnPause').addEventListener('click', () => sendWS({ action: 'game_command', command: 'toggle_pause' }));

  $('btnSaveConfig').addEventListener('click', collectAndSaveConfig);
  $('btnSaveSettings').addEventListener('click', collectAndSaveConfig);

  $('btnAddRacer').addEventListener('click', () => {
    if (!config) return;
    config.racers.push({
      id: `country-${Date.now()}`,
      name: 'NEW COUNTRY',
      countryCode: 'FR',
      species: 'horse',
      color: '#38bdf8',
      glow: '#bae6fd',
      flag: '🇫🇷',
      giftName: 'Heart',
      giftCoins: 1,
      giftEmoji: '❤️',
      keywords: ['france'],
      boostPower: 1.0,
      enabled: true
    });
    renderRacerTable();
    renderSimulators();
  });

  $('btnResetDefaults').addEventListener('click', () => {
    if (confirm('Reset all beasts, gift mappings, and settings back to defaults?')) {
      sendWS({ action: 'reset_defaults' });
      showToast('Reset to defaults!');
    }
  });

  $('btnCopyObs').addEventListener('click', () => {
    navigator.clipboard.writeText($('obsUrl').textContent).then(() => {
      showToast('OBS Browser Source URL copied!');
    });
  });

  // WebSocket Connection
  function connectWS() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}`);

    ws.onmessage = (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch (_) { return; }

      if (msg.type === 'init') {
        config = msg.config;
        status = msg.status || {};
        logs = msg.logs || [];
        renderConnectionFields();
        renderSettings();
        renderRacerTable();
        renderSimulators();
        renderStatus();
        renderLogs();
      } else if (msg.type === 'config') {
        config = msg.config;
        renderSettings();
        renderRacerTable();
        renderSimulators();
      } else if (msg.type === 'status') {
        status = msg.status || {};
        renderStatus();
      } else if (msg.type === 'log' && msg.entry) {
        logs.unshift(msg.entry);
        if (logs.length > 60) logs.pop();
        renderLogs();
      }
    };

    ws.onclose = () => setTimeout(connectWS, 1500);
  }
  connectWS();
})();
