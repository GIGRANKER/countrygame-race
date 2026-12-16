// COUNTRY RACE LIVE — Fast, Snappy, Non-Blocking 60 FPS 1080x1920 Portrait Racing Engine
(function () {
  const W = 1080;
  const H = 1920;

  // Clean non-overlapping layout zones for 10 countries
  const HEADER_H = 242;
  const RULER_TOP = 244;
  const TRACK_TOP = 278;
  const TRACK_BOTTOM = 1618; // 1340px / 10 lanes = 134px per lane!

  const PILL_X = 14;
  const PILL_W = 224;
  const GATE_X = 248;
  const START_X = 314; // Generous buffer so tails & mini-flags never touch start gate
  const FINISH_X = 990;

  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  canvas.width = W;
  canvas.height = H;

  const sound = new window.SoundFX();
  const avatarCache = new Map();

  let ws = null;
  let config = null;
  let serverStatus = { connected: false, demoActive: false, username: '', viewerCount: 0 };
  let paused = false;

  // Live Race State
  let racers = [];
  let particles = [];
  let floatingPoints = [];
  let viewerCallouts = [];
  let banner = null;
  let roundResetTimer = 0;

  // Calm Global State
  let overdriveTimer = 0;
  let freezeGlobalFlash = 0;
  let trackScroll = 0;
  let nameScroll = 0; // Scrolls country names continuously toward the left!
  let clock = 0;

  const THEMES = {
    emerald_stadium: {
      bgTop: '#061913',
      bgMid: '#0b2b20',
      bgBot: '#05140f',
      laneA: 'rgba(16, 118, 72, 0.28)',
      laneB: 'rgba(8, 72, 46, 0.37)',
      stripe: 'rgba(255, 255, 255, 0.028)',
      rail: 'rgba(110, 231, 183, 0.17)',
      watermark: 'rgba(255, 255, 255, 0.10)',
      accent: '#10b981'
    },
    cyber_night: {
      bgTop: '#070917',
      bgMid: '#101530',
      bgBot: '#060713',
      laneA: 'rgba(30, 41, 102, 0.32)',
      laneB: 'rgba(18, 24, 66, 0.40)',
      stripe: 'rgba(56, 189, 248, 0.03)',
      rail: 'rgba(56, 189, 248, 0.20)',
      watermark: 'rgba(125, 211, 252, 0.11)',
      accent: '#38bdf8'
    },
    sunset_arena: {
      bgTop: '#1a0b13',
      bgMid: '#2a131a',
      bgBot: '#11070c',
      laneA: 'rgba(136, 42, 42, 0.26)',
      laneB: 'rgba(89, 25, 36, 0.36)',
      stripe: 'rgba(251, 191, 36, 0.03)',
      rail: 'rgba(251, 191, 36, 0.18)',
      watermark: 'rgba(253, 224, 71, 0.10)',
      accent: '#f59e0b'
    }
  };

  function getTargetPoints() {
    return Math.max(10, Number(config?.settings?.targetPoints) || 100);
  }

  function getAvatarImage(url) {
    if (!url) return null;
    if (avatarCache.has(url)) {
      const entry = avatarCache.get(url);
      return entry.loaded ? entry.img : null;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const entry = { img, loaded: false };
    avatarCache.set(url, entry);
    img.onload = () => { entry.loaded = true; };
    img.onerror = () => { entry.loaded = false; };
    img.src = url;
    return null;
  }

  const AR_FONT = '"Cairo", "Outfit", sans-serif';

  function fitText(text, maxWidth, fontWeight, startSize, minSize, family = AR_FONT) {
    let size = startSize;
    while (size > minSize) {
      ctx.font = `${fontWeight} ${size}px ${family}`;
      if (ctx.measureText(text).width <= maxWidth) return { text, size };
      size -= 1;
    }
    ctx.font = `${fontWeight} ${minSize}px ${family}`;
    let clipped = text;
    while (clipped.length > 2 && ctx.measureText(clipped + '…').width > maxWidth) {
      clipped = clipped.slice(0, -1);
    }
    return { text: clipped === text ? text : clipped + '…', size: minSize };
  }

  function syncRacersFromConfig(cfg) {
    const enabled = (cfg.racers || []).filter((r) => r.enabled !== false);
    const prevMap = new Map(racers.map((r) => [r.id, r]));

    racers = enabled.map((item, idx) => {
      const prev = prevMap.get(item.id);
      return {
        ...item,
        points: prev ? prev.points : 0,
        displayPoints: prev ? prev.displayPoints : 0,
        velocity: prev ? prev.velocity : 0,
        wins: prev ? prev.wins : 0,
        phase: prev ? prev.phase : Math.random() * Math.PI * 2,
        boostIntensity: prev ? prev.boostIntensity : 0,
        boostFlash: prev ? prev.boostFlash : 0,
        frozenTimer: prev ? prev.frozenTimer : 0,
        displaySlot: prev ? prev.displaySlot : idx,
        targetSlot: idx,
        lastSupporter: prev ? prev.lastSupporter : ''
      };
    });
  }

  function getLaneMetrics() {
    const count = Math.max(1, racers.length);
    const totalH = TRACK_BOTTOM - TRACK_TOP;
    const laneH = totalH / count;
    return { count, laneH };
  }

  function getRacerScreenPos(r) {
    const { laneH } = getLaneMetrics();
    const target = getTargetPoints();
    const pct = Math.max(0, Math.min(1, r.displayPoints / target));
    const x = START_X + pct * (FINISH_X - START_X);
    const y = TRACK_TOP + (r.displaySlot + 0.5) * laneH;
    return { x, y, laneH };
  }

  function spawnPointPopup(racerId, x, y, pts, color, glow) {
    const existing = floatingPoints.find((fp) => fp.racerId === racerId && fp.life > 0.15);
    if (existing) {
      existing.pts += pts;
      existing.text = `+${existing.pts}`;
      existing.x = x;
      existing.y = y - 28;
      existing.life = 0.75;
      existing.maxLife = 0.75;
      return;
    }
    floatingPoints.push({
      racerId,
      pts,
      x,
      y: y - 28,
      vy: -48,
      text: `+${pts}`,
      color: pts >= 10 ? '#FFD60A' : glow || color,
      life: 0.75,
      maxLife: 0.75
    });
  }

  function spawnBurstParticles(x, y, color, glow, count = 6) {
    if (particles.length > 140) return; // Cap particles for locked 60 FPS
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 55 + Math.random() * 125;
      particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd - 40,
        vy: Math.sin(ang) * spd * 0.55,
        size: 2.2 + Math.random() * 2.8,
        color: Math.random() < 0.5 ? glow : color,
        alpha: 0.85,
        life: 0.28 + Math.random() * 0.22,
        maxLife: 0.5,
        kind: 'spark'
      });
    }
  }

  function spawnConfetti(x, y, color, glow) {
    const palette = [color, glow, '#FFD60A', '#ffffff', '#38bdf8'];
    for (let i = 0; i < 36; i++) {
      const ang = -Math.PI * 0.85 + Math.random() * Math.PI * 0.7;
      const spd = 150 + Math.random() * 340;
      particles.push({
        x: x + (Math.random() - 0.5) * 35,
        y: y + (Math.random() - 0.5) * 50,
        vx: Math.cos(ang) * spd - 90,
        vy: Math.sin(ang) * spd - 90,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        size: 5 + Math.random() * 5,
        color: palette[Math.floor(Math.random() * palette.length)],
        alpha: 0.95,
        life: 0.95 + Math.random() * 0.55,
        maxLife: 1.5,
        kind: 'confetti'
      });
    }
  }

  function showBanner(text, subtext, color, glow, duration = 2.0) {
    banner = { text, subtext, color, glow, timer: duration, maxTimer: duration };
  }

  function pushViewerCallout(ev, racer, ptsAdded) {
    if (config && config.settings && config.settings.showViewerFeed === false) return;
    const key = `${ev.nickname}:${ev.giftName}`;
    const existing = viewerCallouts.find((c) => c.key === key && c.timer > 0.2);
    if (existing) {
      existing.repeatCount = Math.max(existing.repeatCount + (ev.delta || 1), ev.repeatCount || 1);
      existing.ptsTotal += ptsAdded;
      existing.timer = 4.0;
      existing.popScale = 1.25;
      return;
    }
    viewerCallouts.unshift({
      key,
      nickname: ev.nickname || 'TikTok Fan',
      avatarUrl: ev.avatarUrl || '',
      giftName: ev.giftName || 'Gift',
      giftEmoji: ev.giftEmoji || (racer ? racer.giftEmoji : '🎁'),
      repeatCount: ev.repeatCount || 1,
      ptsTotal: ptsAdded,
      countryCode: racer ? racer.countryCode : '',
      racerName: racer ? racer.name : 'ARENA',
      color: racer ? racer.color : '#FFD60A',
      glow: racer ? racer.glow : '#FFF3B0',
      timer: 4.0,
      maxTimer: 4.0,
      popScale: 1.2
    });
    if (viewerCallouts.length > 2) viewerCallouts.pop();
  }

  // Instant, Non-Blocking Event Handlers
  function handleGiftEvent(ev) {
    const racer = racers.find((r) => r.id === ev.racerId) || racers[0];
    if (!racer) return;

    // Never block gifts even during round reset — cancel reset immediately if live gift arrives!
    if (roundResetTimer > 0) {
      roundResetTimer = 0;
      racers.forEach((r) => { r.points = 0; r.displayPoints = 0; r.frozenTimer = 0; });
    }

    const overdriveMult = overdriveTimer > 0 ? 2 : 1;
    const rawPts = Math.max(1, Number(ev.pointsAdded || ev.boostAmount) || 1);
    const ptsToAdd = Math.round(rawPts * overdriveMult);

    racer.frozenTimer = 0;
    racer.points += ptsToAdd;
    // Instant snappy kick forward so viewer sees movement IMMEDIATELY on frame 1!
    racer.displayPoints = Math.min(racer.points, racer.displayPoints + Math.max(0.8, ptsToAdd * 0.45));
    racer.boostIntensity = Math.min(1.0, racer.boostIntensity + 0.5 + Math.min(0.45, ptsToAdd * 0.04));
    racer.boostFlash = 0.85;
    racer.lastSupporter = ev.nickname || '';

    const pos = getRacerScreenPos(racer);
    spawnPointPopup(racer.id, pos.x, pos.y, ptsToAdd, racer.color, racer.glow);
    spawnBurstParticles(pos.x, pos.y, racer.color, racer.glow, Math.min(10, 5 + Math.floor(ptsToAdd / 4)));
    pushViewerCallout(ev, racer, ptsToAdd);
    sound.playBoost(ev.repeatCount || 1, Math.min(2, ptsToAdd / 6));

    if (ev.special) {
      const fx = ev.special.effect;
      sound.playSpecial(fx);
      showBanner(
        `${ev.special.emoji || '⚡'} ${ev.special.label || 'قوة خاصة'}`,
        `${ev.nickname} أهدى +${ptsToAdd} نقطة لصالح ${racer.name}`,
        racer.color,
        racer.glow,
        2.4
      );
      if (fx === 'overdrive' || fx === 'super_nova') {
        overdriveTimer = 7.0;
      } else if (fx === 'freeze_rivals') {
        freezeGlobalFlash = 0.45;
        racers.forEach((other) => {
          if (other.id !== racer.id) other.frozenTimer = 3.0;
        });
      }
    }
  }

  function handleChatEvent(ev) {
    const racer = racers.find((r) => r.id === ev.racerId);
    if (!racer || racer.frozenTimer > 0) return;
    const pts = Math.max(1, Number(ev.pointsAdded) || 1);
    racer.points += pts;
    racer.displayPoints = Math.min(racer.points, racer.displayPoints + pts * 0.5);
    racer.boostIntensity = Math.min(0.7, racer.boostIntensity + 0.25);
    racer.boostFlash = Math.max(racer.boostFlash, 0.4);
    const pos = getRacerScreenPos(racer);
    spawnPointPopup(racer.id, pos.x, pos.y, pts, racer.color, racer.glow);
    sound.playChatNudge();
  }

  function handleLikeEvent(ev) {
    const racer = racers.find((r) => r.id === ev.racerId);
    if (!racer || racer.frozenTimer > 0) return;
    const pts = Math.max(1, Number(ev.pointsAdded) || 1);
    racer.points += pts;
    racer.boostIntensity = Math.min(0.6, racer.boostIntensity + 0.15);
  }

  function triggerWin(racer) {
    const target = getTargetPoints();
    const winsEarned = Math.max(1, Math.floor(racer.points / target));
    const overflow = racer.points - winsEarned * target;

    racer.wins += winsEarned;
    const pos = getRacerScreenPos(racer);
    spawnConfetti(FINISH_X - 18, pos.y, racer.color, racer.glow);
    sound.playWin();

    showBanner(
      `🏆 فوز ${racer.name}! (+${winsEarned})`,
      `وصلت إلى ${target}/${target} نقطة  •  إجمالي الفوز: ${racer.wins}`,
      racer.color,
      racer.glow,
      2.6
    );

    const winMode = config?.settings?.winMode || 'continuous';
    if (winMode === 'round_reset') {
      roundResetTimer = 2.0;
    } else {
      // Instant nonstop reset — never blocks the race!
      racer.points = Math.max(0, overflow);
      racer.displayPoints = Math.max(0, overflow);
      racer.boostIntensity = 0.4;
    }
  }

  function handleCommand(cmd) {
    if (cmd === 'reset_race') {
      racers.forEach((r, idx) => {
        r.points = 0;
        r.displayPoints = 0;
        r.velocity = 0;
        r.boostIntensity = 0;
        r.frozenTimer = 0;
        r.displaySlot = idx;
      });
      overdriveTimer = 0;
      roundResetTimer = 0;
      showBanner('إعادة السباق', `أول دولة تصل إلى ${getTargetPoints()} نقطة تفوز!`, '#38bdf8', '#bae6fd', 1.8);
    } else if (cmd === 'reset_scores') {
      racers.forEach((r) => { r.wins = 0; });
      showBanner('تصفير النقاط', 'بداية بطولة جديدة!', '#FFD60A', '#FFF3B0', 1.8);
    } else if (cmd === 'reset_all') {
      racers.forEach((r, idx) => {
        r.wins = 0;
        r.points = 0;
        r.displayPoints = 0;
        r.velocity = 0;
        r.boostIntensity = 0;
        r.frozenTimer = 0;
        r.displaySlot = idx;
      });
      overdriveTimer = 0;
      roundResetTimer = 0;
    } else if (cmd === 'toggle_pause') {
      paused = !paused;
    }
  }

  // Fast, Ultra-Responsive 60 FPS Update
  function update(dt) {
    if (paused) return;
    clock += dt;

    if (overdriveTimer > 0) overdriveTimer = Math.max(0, overdriveTimer - dt);
    if (freezeGlobalFlash > 0) freezeGlobalFlash = Math.max(0, freezeGlobalFlash - dt * 1.6);

    // Smooth leftward track + country name scroll!
    const scrollMult = overdriveTimer > 0 ? 1.85 : 1.0;
    trackScroll = (trackScroll + dt * 65 * scrollMult) % 160;
    nameScroll = (nameScroll + dt * 78 * scrollMult) % 520;

    if (roundResetTimer > 0) {
      roundResetTimer -= dt;
      if (roundResetTimer <= 0) {
        racers.forEach((r) => {
          r.points = 0;
          r.displayPoints = 0;
          r.velocity = 0;
          r.frozenTimer = 0;
        });
      }
    }

    const target = getTargetPoints();
    const idleDrift = config?.settings?.enableIdleDrift === true;
    const autoSort = config?.settings?.autoSortLanes !== false;

    for (let i = 0; i < racers.length; i++) {
      const r = racers[i];
      if (r.frozenTimer > 0) r.frozenTimer = Math.max(0, r.frozenTimer - dt);

      if (roundResetTimer <= 0) {
        const freezeFactor = r.frozenTimer > 0 ? 0.18 : 1.0;

        if (idleDrift && r.frozenTimer <= 0) {
          r.points += 0.7 * dt;
        }

        // Ultra-snappy interpolation (reaches target point fast with zero lag!)
        const diff = r.points - r.displayPoints;
        if (diff > 0.02) {
          const step = Math.min(diff, Math.max(55, diff * 18) * dt);
          r.displayPoints += step;
          r.velocity = step / Math.max(0.001, dt);
        } else {
          r.displayPoints = r.points;
          r.velocity *= Math.pow(0.04, dt);
        }

        // Energetic stride animation
        const strideRate = (5.4 + Math.min(22, r.velocity) * 0.42) * freezeFactor;
        r.phase += strideRate * dt;

        // Instant win check as soon as display hits 100 PTS
        if (r.points >= target && r.displayPoints >= target - 0.5) {
          triggerWin(r);
        }
      }

      r.boostIntensity = Math.max(0, r.boostIntensity - dt * 1.4);
      r.boostFlash = Math.max(0, r.boostFlash - dt * 2.8);
    }

    // Fast, crisp lane sorting
    if (autoSort) {
      const ranked = [...racers].sort((a, b) => {
        const diff = b.points - a.points;
        if (Math.abs(diff) > 0.05) return diff;
        return b.wins - a.wins;
      });
      ranked.forEach((r, idx) => { r.targetSlot = idx; });
    } else {
      racers.forEach((r, idx) => { r.targetSlot = idx; });
    }

    const slotLerp = 1 - Math.exp(-12.5 * dt);
    for (let i = 0; i < racers.length; i++) {
      const r = racers[i];
      r.displaySlot += (r.targetSlot - r.displaySlot) * slotLerp;
    }

    for (let i = floatingPoints.length - 1; i >= 0; i--) {
      const fp = floatingPoints[i];
      fp.life -= dt;
      if (fp.life <= 0) {
        floatingPoints.splice(i, 1);
        continue;
      }
      fp.y += fp.vy * dt;
      fp.vy *= 0.92;
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'confetti') {
        p.vy += 380 * dt;
        p.vx *= 0.985;
        p.rot += p.vrot * dt;
      }
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = viewerCallouts.length - 1; i >= 0; i--) {
      const c = viewerCallouts[i];
      c.timer -= dt;
      c.popScale += (1 - c.popScale) * Math.min(1, dt * 14);
      if (c.timer <= 0) viewerCallouts.splice(i, 1);
    }

    if (banner) {
      banner.timer -= dt;
      if (banner.timer <= 0) banner = null;
    }
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawBackground(theme) {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, theme.bgTop);
    grad.addColorStop(0.5, theme.bgMid);
    grad.addColorStop(1, theme.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }

  function drawHeader(theme) {
    const hdrGrad = ctx.createLinearGradient(0, 0, 0, HEADER_H);
    hdrGrad.addColorStop(0, 'rgba(5, 10, 18, 0.96)');
    hdrGrad.addColorStop(1, 'rgba(6, 14, 22, 0.80)');
    ctx.fillStyle = hdrGrad;
    ctx.fillRect(0, 0, W, HEADER_H);

    ctx.fillStyle = overdriveTimer > 0 ? 'rgba(255, 214, 10, 0.7)' : theme.accent + '55';
    ctx.fillRect(0, HEADER_H - 2, W, 2);

    // Title (Arabic)
    const title = config?.settings?.arenaTitle || 'سباق الدول لايف';
    ctx.save();
    const fittedTitle = fitText(title, 360, '900', 34, 22, AR_FONT);
    ctx.font = `900 ${fittedTitle.size}px ${AR_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(fittedTitle.text, 30, 50);
    ctx.restore();

    // Goal Pill (Arabic: 100 نقطة للفوز)
    const target = getTargetPoints();
    ctx.save();
    const goalText = `🏁 ${target} نقطة للفوز`;
    ctx.font = `800 21px ${AR_FONT}`;
    const gtw = ctx.measureText(goalText).width + 34;
    const gx = W / 2 - gtw / 2 + 8;
    roundRect(gx, 29, gtw, 42, 21);
    ctx.fillStyle = 'rgba(255, 214, 10, 0.14)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 214, 10, 0.78)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#FFD60A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(goalText, gx + gtw / 2, 51);
    ctx.restore();

    // Status Pill (Arabic)
    let pillText = 'جاهز';
    let pillColor = '#64748b';
    if (serverStatus.connected) {
      pillText = 'مباشر';
      pillColor = '#ef4444';
    } else if (serverStatus.demoActive) {
      pillText = 'تجريبي';
      pillColor = '#f59e0b';
    }
    ctx.save();
    ctx.font = `800 19px ${AR_FONT}`;
    const pw = ctx.measureText(pillText).width + 44;
    const px = W - 30 - pw;
    roundRect(px, 29, pw, 42, 21);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.fill();
    ctx.strokeStyle = pillColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = pillColor;
    ctx.beginPath();
    ctx.arc(px + 18, 50, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, px + 32, 51);
    ctx.restore();

    // Top 3 Country Podium Cards (with real full-color flags!)
    const top3 = [...racers].sort((a, b) => b.wins - a.wins || b.points - a.points).slice(0, 3);
    const medals = [
      { icon: '🥇', border: '#FFD60A', bg: 'rgba(255, 214, 10, 0.12)', text: '#FFF3B0' },
      { icon: '🥈', border: '#CBD5E1', bg: 'rgba(203, 213, 225, 0.09)', text: '#E2E8F0' },
      { icon: '🥉', border: '#FB923C', bg: 'rgba(251, 146, 60, 0.09)', text: '#FED7AA' }
    ];

    const cardW = 322;
    const gap = 22;
    const startX = (W - (cardW * 3 + gap * 2)) / 2;
    const cardY = 96;
    const cardH = 124;

    top3.forEach((r, idx) => {
      const m = medals[idx];
      const cx = startX + idx * (cardW + gap);
      ctx.save();
      roundRect(cx, cardY, cardW, cardH, 16);
      ctx.fillStyle = m.bg;
      ctx.fill();
      ctx.strokeStyle = m.border;
      ctx.lineWidth = idx === 0 ? 2.5 : 1.8;
      ctx.stroke();

      // Medal + Vector Country Flag (100% opaque!)
      ctx.fillStyle = '#ffffff';
      ctx.font = '30px sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.icon, cx + 16, cardY + 38);
      window.drawCountryFlag(ctx, r.countryCode, cx + 54, cardY + 24, 38, 26, 4);

      // Country Name (Arabic)
      const fitted = fitText(r.name, 148, '800', 22, 15, AR_FONT);
      ctx.font = `800 ${fitted.size}px ${AR_FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(fitted.text, cx + 100, cardY + 38);

      // Arabic Gift + Live Points
      const giftDisp = r.giftLabelAr || r.giftName;
      ctx.font = `700 17px ${AR_FONT}`;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.9)';
      ctx.fillText(`${r.giftEmoji} ${giftDisp} • ${Math.min(target, Math.floor(r.points))}/${target}`, cx + 20, cardY + 76);

      // Wins Counter + Arabic "فوز" label
      ctx.font = '900 36px "Chakra Petch", sans-serif';
      ctx.fillStyle = m.text;
      ctx.textAlign = 'right';
      ctx.fillText(String(r.wins), cx + cardW - 18, cardY + 42);
      ctx.font = `800 14px ${AR_FONT}`;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.fillText('فوز', cx + cardW - 18, cardY + 72);

      // Mini progress bar
      const barX = cx + 18;
      const barY = cardY + cardH - 16;
      const barW = cardW - 36;
      roundRect(barX, barY, barW, 5, 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
      ctx.fill();
      const fillW = Math.min(1, r.points / target) * barW;
      if (fillW > 2) {
        roundRect(barX, barY, fillW, 5, 3);
        ctx.fillStyle = r.color;
        ctx.fill();
      }
      ctx.restore();
    });
  }

  function drawRuler(theme) {
    const target = getTargetPoints();
    ctx.save();
    ctx.fillStyle = 'rgba(5, 11, 20, 0.78)';
    ctx.fillRect(0, RULER_TOP, W, TRACK_TOP - RULER_TOP);

    ctx.font = `800 16px ${AR_FONT}`;
    ctx.textBaseline = 'middle';
    const midY = (RULER_TOP + TRACK_TOP) / 2;

    ctx.fillStyle = 'rgba(226, 232, 240, 0.78)';
    ctx.textAlign = 'center';
    ctx.fillText('العلم • هدية 1🪙', PILL_X + PILL_W / 2, midY);

    [0, 0.25, 0.5, 0.75, 1].forEach((pct) => {
      if (pct === 0.5 && overdriveTimer > 0) return;
      const lx = START_X + pct * (FINISH_X - START_X);
      ctx.fillStyle = pct === 1 ? '#FFD60A' : 'rgba(255, 255, 255, 0.52)';
      const lbl = pct === 0 ? '0' : pct === 1 ? `${target} 🏆` : `${Math.round(pct * target)} نقطة`;
      ctx.fillText(lbl, lx, midY);
    });

    if (overdriveTimer > 0) {
      ctx.fillStyle = '#FFD60A';
      ctx.font = `800 16px ${AR_FONT}`;
      ctx.fillText(`⚡ مضاعفة ×2 (${overdriveTimer.toFixed(1)} ث)`, (START_X + FINISH_X) / 2, midY);
    }

    ctx.fillStyle = theme.rail;
    ctx.fillRect(0, TRACK_TOP - 1, W, 1);
    ctx.restore();
  }

  function drawTrackAndLanes(theme) {
    const { count, laneH } = getLaneMetrics();
    const target = getTargetPoints();

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, TRACK_TOP, W, TRACK_BOTTOM - TRACK_TOP);
    ctx.clip();

    // Subtle leftward scrolling turf stripes
    for (let sx = -160; sx < W + 160; sx += 160) {
      ctx.fillStyle = theme.stripe;
      ctx.fillRect(sx - trackScroll, TRACK_TOP, 80, TRACK_BOTTOM - TRACK_TOP);
    }

    // Vertical distance lines
    [0.25, 0.5, 0.75].forEach((pct) => {
      const lx = START_X + pct * (FINISH_X - START_X);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.moveTo(lx, TRACK_TOP);
      ctx.lineTo(lx, TRACK_BOTTOM);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Alternating lanes
    for (let i = 0; i < count; i++) {
      const ly = TRACK_TOP + i * laneH;
      ctx.fillStyle = i % 2 === 0 ? theme.laneA : theme.laneB;
      ctx.fillRect(0, ly, W, laneH);
      ctx.fillStyle = theme.rail;
      ctx.fillRect(0, ly + laneH - 1, W, 1);
    }

    // Gate divider line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(GATE_X, TRACK_TOP);
    ctx.lineTo(GATE_X, TRACK_BOTTOM);
    ctx.stroke();

    // Checkered Finish Line
    const sq = 22;
    const rows = Math.ceil((TRACK_BOTTOM - TRACK_TOP) / sq);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < 2; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#f8fafc' : '#0f172a';
        ctx.fillRect(FINISH_X + c * sq, TRACK_TOP + r * sq, sq, sq);
      }
    }
    ctx.strokeStyle = '#FFD60A';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(FINISH_X, TRACK_TOP);
    ctx.lineTo(FINISH_X, TRACK_BOTTOM);
    ctx.stroke();

    const sortedByDisplay = [...racers].sort((a, b) => a.displaySlot - b.displaySlot);
    const leaderId = [...racers].sort((a, b) => b.points - a.points || b.wins - a.wins)[0]?.id;

    sortedByDisplay.forEach((r, orderIdx) => {
      const { x, y } = getRacerScreenPos(r);
      const laneTop = y - laneH / 2;
      const ptsNum = Math.min(target, Math.floor(r.points));

      // Gentle boost glow across lane
      if (r.boostFlash > 0.02) {
        const flashGrad = ctx.createLinearGradient(GATE_X, 0, FINISH_X, 0);
        flashGrad.addColorStop(0, r.color + '30');
        flashGrad.addColorStop(1, r.color + '00');
        ctx.save();
        ctx.globalAlpha = r.boostFlash * 0.7;
        ctx.fillStyle = flashGrad;
        ctx.fillRect(GATE_X, laneTop + 2, FINISH_X - GATE_X, laneH - 4);
        ctx.restore();
      }

      // Country name scrolling smoothly TO THE LEFT across the track!
      ctx.save();
      ctx.beginPath();
      ctx.rect(GATE_X + 6, laneTop, FINISH_X - GATE_X - 12, laneH);
      ctx.clip();

      const wmSize = Math.max(26, Math.min(42, laneH * 0.32));
      ctx.font = `900 ${wmSize}px ${AR_FONT}`;
      ctx.fillStyle = theme.watermark;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const label = r.name;
      const repeatSpan = 520;
      // Stagger each lane slightly so it looks organic and dynamic
      const laneOffset = (orderIdx * 135) % repeatSpan;
      const startScrollX = GATE_X + ((repeatSpan - ((nameScroll + laneOffset) % repeatSpan)) % repeatSpan) - repeatSpan;
      for (let tx = startScrollX; tx < FINISH_X + 100; tx += repeatSpan) {
        ctx.fillText(label, tx, y + 2);
      }
      ctx.restore();

      // Smooth progress beam
      const trailLen = Math.max(0, x - GATE_X - 28);
      if (trailLen > 8) {
        const beamGrad = ctx.createLinearGradient(GATE_X, 0, x, 0);
        beamGrad.addColorStop(0, r.color + '0a');
        beamGrad.addColorStop(0.75, r.color + '38');
        beamGrad.addColorStop(1, r.glow + '77');
        ctx.fillStyle = beamGrad;
        roundRect(GATE_X + 6, y + 4, trailLen, 7, 4);
        ctx.fill();
      }

      // LEFT COUNTRY + 1-COIN GIFT CARD (Full-Color Flag + Country Name + Specific 1-Coin Gift + Points)
      ctx.save();
      const pillH = Math.min(98, laneH - 16);
      const pillY = y - pillH / 2;

      roundRect(PILL_X, pillY, PILL_W, pillH, 14);
      ctx.fillStyle = 'rgba(7, 13, 24, 0.90)';
      ctx.fill();
      ctx.strokeStyle = r.boostFlash > 0.15 ? r.glow : r.color + 'aa';
      ctx.lineWidth = r.boostFlash > 0.15 ? 2.6 : 1.7;
      ctx.stroke();

      // Top row inside pill: Real Vector Flag + Country Name
      const topRowY = pillY + pillH * 0.30;
      window.drawCountryFlag(ctx, r.countryCode, PILL_X + 10, topRowY - 13, 38, 26, 4);

      const fittedCountry = fitText(r.name, PILL_W - 64, '900', 20, 14, AR_FONT);
      ctx.font = `900 ${fittedCountry.size}px ${AR_FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(fittedCountry.text, PILL_X + 56, topRowY + 1);

      // Subtle inner separator
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(PILL_X + 10, pillY + pillH * 0.54, PILL_W - 20, 1);

      // Bottom row inside pill: Gift Emoji (100% opaque!) + Arabic 1-Coin Gift Name + live "XX/100"
      const botRowY = pillY + pillH * 0.77;
      ctx.fillStyle = '#ffffff';
      ctx.font = '22px sans-serif';
      ctx.fillText(r.giftEmoji || '🎁', PILL_X + 10, botRowY);

      const giftText = r.giftLabelAr || r.giftName || 'هدية';
      const fittedGift = fitText(giftText, 92, '800', 16, 12, AR_FONT);
      ctx.font = `800 ${fittedGift.size}px ${AR_FONT}`;
      ctx.fillStyle = '#fde68a';
      ctx.fillText(fittedGift.text, PILL_X + 38, botRowY + 1);

      // Right-aligned live points + 1-coin pill
      ctx.textAlign = 'right';
      ctx.font = '800 14px "Chakra Petch", sans-serif';
      ctx.fillStyle = r.glow;
      ctx.fillText(`${ptsNum}/${target}`, PILL_X + PILL_W - 10, botRowY + 1);
      ctx.restore();

      // Mini Full-Color Flag trailing right beside the running animal (like the video!)
      const beastScale = Math.max(0.78, Math.min(1.06, laneH / 128));
      window.drawCountryFlag(ctx, r.countryCode, x - 56 * beastScale, y - 10, 28, 19, 3);

      // Articulated Animated Beast
      window.drawBeast(ctx, {
        x,
        y,
        species: r.species,
        phase: r.phase,
        scale: beastScale,
        color: r.color,
        glow: r.glow,
        boostIntensity: r.boostIntensity * 0.75,
        frozen: r.frozenTimer > 0,
        isLeader: r.id === leaderId && r.points > 0
      });

      // Always-visible crisp points pill directly under EVERY racing character
      ctx.save();
      const ptLabel = `${ptsNum}/${target}`;
      ctx.font = '900 17px "Chakra Petch", sans-serif';
      const labelW = ctx.measureText(ptLabel).width + 16;
      const labelH = 24;
      const labelY = y + 36 * beastScale;

      roundRect(x - labelW / 2, labelY - labelH / 2, labelW, labelH, 8);
      ctx.fillStyle = 'rgba(5, 11, 22, 0.84)';
      ctx.fill();
      ctx.strokeStyle = r.points > 0 ? r.color : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = r.points > 0 ? '#ffffff' : 'rgba(226, 232, 240, 0.78)';
      ctx.fillText(ptLabel, x, labelY + 1);
      ctx.restore();
    });

    ctx.restore();
  }

  function drawEffects() {
    particles.forEach((p) => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    floatingPoints.forEach((fp) => {
      const alpha = Math.min(1, (fp.life / fp.maxLife) * 1.4);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.font = '900 22px "Chakra Petch", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 4;
      ctx.strokeText(fp.text, fp.x, fp.y);
      ctx.fillStyle = fp.color;
      ctx.fillText(fp.text, fp.x, fp.y);
      ctx.restore();
    });

    if (freezeGlobalFlash > 0) {
      ctx.save();
      const fg = ctx.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 940);
      fg.addColorStop(0, 'rgba(56, 189, 248, 0)');
      fg.addColorStop(1, `rgba(56, 189, 248, ${freezeGlobalFlash * 0.25})`);
      ctx.fillStyle = fg;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  function drawFooterAndSupporters(theme) {
    const stripY = 1630;
    const stripH = 78;

    if (config?.settings?.showViewerFeed !== false) {
      if (viewerCallouts.length > 0) {
        const count = viewerCallouts.length;
        const gap = 16;
        const cardW = count === 1 ? 560 : 500;
        const totalW = count * cardW + (count - 1) * gap;
        const startX = (W - totalW) / 2;

        viewerCallouts.forEach((c, idx) => {
          const x = startX + idx * (cardW + gap);
          const fade = Math.min(1, c.timer * 1.5);
          ctx.save();
          ctx.globalAlpha = fade;

          roundRect(x, stripY, cardW, stripH, 18);
          ctx.fillStyle = 'rgba(10, 16, 28, 0.92)';
          ctx.fill();
          ctx.strokeStyle = c.color + 'cc';
          ctx.lineWidth = 2;
          ctx.stroke();

          const avX = x + 34;
          const avY = stripY + stripH / 2;
          const avImg = getAvatarImage(c.avatarUrl);
          ctx.save();
          ctx.beginPath();
          ctx.arc(avX, avY, 22, 0, Math.PI * 2);
          ctx.closePath();
          ctx.clip();
          if (avImg) {
            ctx.drawImage(avImg, avX - 22, avY - 22, 44, 44);
          } else {
            ctx.fillStyle = c.color;
            ctx.fillRect(avX - 22, avY - 22, 44, 44);
            ctx.font = '800 21px "Outfit", sans-serif';
            ctx.fillStyle = '#0f172a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText((c.nickname || 'T').charAt(0).toUpperCase(), avX, avY + 1);
          }
          ctx.restore();

          ctx.textAlign = 'left';
          ctx.textBaseline = 'middle';
          const fittedName = fitText(c.nickname, cardW - 210, '800', 20, 15);
          ctx.font = `800 ${fittedName.size}px "Outfit", sans-serif`;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(fittedName.text, x + 66, stripY + 26);

          if (c.countryCode) {
            window.drawCountryFlag(ctx, c.countryCode, x + 66, stripY + 44, 24, 16, 3);
          }
          ctx.font = `700 17px ${AR_FONT}`;
          ctx.fillStyle = c.glow;
          ctx.fillText(`${c.giftEmoji} +${c.ptsTotal} نقطة ← ${c.racerName}`, x + (c.countryCode ? 96 : 66), stripY + 53);

          ctx.save();
          ctx.translate(x + cardW - 22, stripY + stripH / 2);
          ctx.scale(c.popScale, c.popScale);
          ctx.font = 'italic 900 30px "Chakra Petch", sans-serif';
          ctx.fillStyle = '#FFD60A';
          ctx.textAlign = 'right';
          ctx.fillText(`×${c.repeatCount}`, 0, 2);
          ctx.restore();

          ctx.restore();
        });
      } else {
        ctx.save();
        roundRect(120, stripY + 10, W - 240, 56, 28);
        ctx.fillStyle = 'rgba(10, 16, 28, 0.65)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.font = `700 20px ${AR_FONT}`;
        ctx.fillStyle = 'rgba(226, 232, 240, 0.84)';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`🎁 أرسل هدية بلدك (عملة واحدة) لتصل إلى ${getTargetPoints()} نقطة وتفوز!`, W / 2, stripY + 39);
        ctx.restore();
      }
    }

    if (config?.settings?.showGiftLegend !== false) {
      const y = 1720;
      const h = 62;
      const target = getTargetPoints();
      ctx.save();
      roundRect(30, y, W - 60, h, 18);
      ctx.fillStyle = 'rgba(6, 13, 24, 0.86)';
      ctx.fill();
      ctx.strokeStyle = theme.accent + '55';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const cta = `🪙 كل هدية دولة = عملة واحدة (+1 نقطة)  •  أول دولة تصل إلى ${target} نقطة تفوز!`;
      const fittedCta = fitText(cta, W - 100, '800', 22, 16, AR_FONT);
      ctx.font = `800 ${fittedCta.size}px ${AR_FONT}`;
      ctx.fillStyle = '#FFD60A';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(fittedCta.text, W / 2, y + h / 2 + 1);
      ctx.restore();
    }
  }

  function drawBanner() {
    if (!banner) return;
    const progressIn = Math.min(1, (banner.maxTimer - banner.timer) * 8);
    const fadeOut = Math.min(1, banner.timer * 3.5);
    const scale = 0.88 + 0.12 * Math.min(1, progressIn);

    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.translate(W / 2, 160);
    ctx.scale(scale, scale);

    const bw = 760;
    const bh = 96;
    roundRect(-bw / 2, -bh / 2, bw, bh, 22);
    ctx.fillStyle = 'rgba(8, 14, 26, 0.96)';
    ctx.fill();
    ctx.strokeStyle = banner.glow || '#FFD60A';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const fTitle = fitText(banner.text, bw - 48, '900', 36, 24, AR_FONT);
    ctx.font = `900 ${fTitle.size}px ${AR_FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(fTitle.text, 0, -13);

    const fSub = fitText(banner.subtext || '', bw - 48, '700', 21, 15, AR_FONT);
    ctx.font = `700 ${fSub.size}px ${AR_FONT}`;
    ctx.fillStyle = banner.glow || '#FFD60A';
    ctx.fillText(fSub.text, 0, 22);
    ctx.restore();
  }

  function render() {
    const themeKey = config?.settings?.trackTheme || 'emerald_stadium';
    const theme = THEMES[themeKey] || THEMES.emerald_stadium;

    drawBackground(theme);
    drawTrackAndLanes(theme);
    drawEffects();
    drawHeader(theme);
    drawRuler(theme);
    drawFooterAndSupporters(theme);
    drawBanner();

    if (paused) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, W, H);
      ctx.font = `900 68px ${AR_FONT}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('متوقف مؤقتاً', W / 2, H / 2);
    }
  }

  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // Resilient auto-reconnecting WebSocket
  function connectWS() {
    const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
    ws = new WebSocket(`${proto}//${location.host}`);

    ws.onmessage = (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch (_) { return; }

      if (msg.type === 'init' || msg.type === 'config') {
        config = msg.config;
        sound.setConfig(config.settings.soundEnabled, config.settings.masterVolume);
        syncRacersFromConfig(config);
      }
      if (msg.type === 'init' || msg.type === 'status') {
        serverStatus = msg.status || serverStatus;
        updateQuickBar();
      }
      if (msg.type === 'gift') handleGiftEvent(msg);
      else if (msg.type === 'chat') handleChatEvent(msg);
      else if (msg.type === 'like') handleLikeEvent(msg);
      else if (msg.type === 'command') handleCommand(msg.command);
    };

    ws.onclose = () => setTimeout(connectWS, 1000);
  }
  connectWS();

  const demoBtn = document.getElementById('btnQuickDemo');
  const soundBtn = document.getElementById('btnQuickSound');
  const fsBtn = document.getElementById('btnFullscreen');
  const dashBtn = document.getElementById('btnOpenDash');

  // Keep phone screen awake during TikTok Mobile Gaming LIVE
  let wakeLock = null;
  async function requestWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      }
    } catch (_) {}
  }

  if (fsBtn) {
    fsBtn.addEventListener('click', () => {
      sound.unlock();
      requestWakeLock();
      if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {});
      } else {
        document.exitFullscreen?.().catch(() => {});
      }
    });
  }

  function updateQuickBar() {
    if (demoBtn) {
      demoBtn.textContent = serverStatus.demoActive ? '⏹ إيقاف التجربة' : '▶ تشغيل التجربة';
      demoBtn.classList.toggle('active', Boolean(serverStatus.demoActive));
    }
    if (soundBtn) {
      soundBtn.textContent = sound.enabled ? '🔊 الصوت يعمل' : '🔇 صامت';
    }
  }

  if (demoBtn) {
    demoBtn.addEventListener('click', () => {
      sound.unlock();
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ action: 'toggle_demo' }));
    });
  }
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      sound.unlock();
      sound.enabled = !sound.enabled;
      updateQuickBar();
    });
  }
  if (dashBtn) {
    dashBtn.addEventListener('click', () => window.open('/dashboard', '_blank'));
  }

  window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
  window.addEventListener('keydown', (e) => {
    sound.unlock();
    const num = parseInt(e.key, 10);
    const keyIdx = e.key === '0' ? 9 : num - 1;
    if (keyIdx >= 0 && keyIdx < racers.length && ws && ws.readyState === WebSocket.OPEN) {
      const r = racers[keyIdx];
      ws.send(JSON.stringify({
        action: 'simulate_gift',
        giftName: r.giftName,
        nickname: `Fan_${r.countryCode || keyIdx + 1}`,
        repeatCount: e.shiftKey ? 15 : 1,
        diamondCount: 1
      }));
    } else if (e.key.toLowerCase() === 'd' && ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ action: 'toggle_demo' }));
    } else if (e.key === ' ' && ws && ws.readyState === WebSocket.OPEN) {
      e.preventDefault();
      const specials = config?.specialGifts || [];
      if (specials.length) {
        const sp = specials[Math.floor(Math.random() * specials.length)];
        ws.send(JSON.stringify({
          action: 'simulate_gift',
          giftName: sp.giftName,
          nickname: 'VIP_Boss',
          diamondCount: 25,
          repeatCount: 1
        }));
      }
    } else if (e.key.toLowerCase() === 'r') {
      handleCommand('reset_race');
    }
  });
})();
