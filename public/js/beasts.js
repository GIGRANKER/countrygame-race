// Ultra-Fast 60 FPS Articulated Neon Beast Renderer (Zero shadowBlur for zero lag!)
(function () {
  function drawLimb(ctx, x, y, angle, upperLen, lowerLen, kneeBend, thickness, color, glowColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const ky = upperLen;
    const fx = Math.sin(kneeBend) * lowerLen;
    const fy = ky + Math.cos(kneeBend) * lowerLen;

    ctx.strokeStyle = color;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, ky);
    ctx.lineTo(fx, fy);
    ctx.stroke();

    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.arc(fx, fy, thickness * 0.52, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSlipstream(ctx, scale, boostIntensity, color, glow) {
    if (boostIntensity <= 0.1) return;
    ctx.save();
    const alpha = Math.min(0.75, boostIntensity * 0.65);
    const len = (42 + boostIntensity * 68) * scale;

    const grad = ctx.createLinearGradient(-len, 0, 22 * scale, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.6, color + '55');
    grad.addColorStop(1, glow);

    ctx.fillStyle = grad;
    ctx.globalAlpha = alpha * 0.6;
    ctx.beginPath();
    ctx.moveTo(24 * scale, 0);
    ctx.quadraticCurveTo(-8 * scale, -20 * scale, -len, -8 * scale);
    ctx.lineTo(-len * 0.85, 0);
    ctx.lineTo(-len, 8 * scale);
    ctx.quadraticCurveTo(-8 * scale, 20 * scale, 24 * scale, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawQuadruped(ctx, species, phase, scale, color, glow, boostIntensity) {
    const s = scale;
    const gallop = Math.sin(phase);
    const gallop2 = Math.cos(phase);
    const bodyBob = Math.sin(phase * 2) * 2.4 * s;
    const bodyPitch = -0.05 - Math.min(0.14, boostIntensity * 0.12) + Math.cos(phase) * 0.04;

    ctx.save();
    ctx.translate(0, bodyBob);
    ctx.rotate(bodyPitch);

    const backColor = 'rgba(15, 23, 42, 0.88)';
    const legSwing = species === 'bull' ? 0.62 : 0.85;
    const legUpper = species === 'horse' ? 13.5 * s : species === 'bull' ? 10.5 * s : 11.5 * s;
    const legLower = species === 'horse' ? 12.5 * s : species === 'bull' ? 9.5 * s : 10.5 * s;
    const thick = species === 'bull' ? 4.2 * s : species === 'horse' ? 3.1 * s : 3.4 * s;

    // Back legs
    drawLimb(ctx, -15 * s, 5 * s, -gallop * legSwing - 0.15, legUpper, legLower, 0.35 + gallop2 * 0.35, thick, backColor, color);
    drawLimb(ctx, 12 * s, 4 * s, gallop * legSwing + 0.15, legUpper, legLower, -0.4 - gallop2 * 0.35, thick, backColor, color);

    // Compact sleek tail (kept clean so it never spills across gates)
    const tailWave = Math.sin(phase * 1.5) * 5 * s;
    ctx.strokeStyle = glow;
    ctx.lineWidth = (species === 'wolf' ? 6 : species === 'horse' ? 4.8 : 3.2) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-19 * s, -2 * s);
    ctx.quadraticCurveTo(-29 * s, -7 * s + tailWave, -35 * s, 2 * s + tailWave * 0.6);
    ctx.stroke();

    // Torso
    const bodyGrad = ctx.createLinearGradient(-20 * s, -12 * s, 20 * s, 10 * s);
    bodyGrad.addColorStop(0, '#0f172a');
    bodyGrad.addColorStop(0.45, color);
    bodyGrad.addColorStop(1, glow);

    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.7 * s;

    ctx.beginPath();
    if (species === 'bull') {
      ctx.moveTo(-20 * s, 2 * s);
      ctx.quadraticCurveTo(-16 * s, -11 * s, -2 * s, -12 * s);
      ctx.quadraticCurveTo(13 * s, -15 * s, 20 * s, -4 * s);
      ctx.quadraticCurveTo(21 * s, 8 * s, 9 * s, 9 * s);
      ctx.quadraticCurveTo(-7 * s, 8 * s, -20 * s, 5 * s);
    } else {
      ctx.moveTo(-21 * s, 2 * s);
      ctx.quadraticCurveTo(-16 * s, -9 * s, 0, -8 * s);
      ctx.quadraticCurveTo(15 * s, -10 * s, 20 * s, -2 * s);
      ctx.quadraticCurveTo(17 * s, 7 * s, 7 * s, 7 * s);
      ctx.quadraticCurveTo(-7 * s, 5 * s, -19 * s, 5 * s);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (species === 'tiger') {
      ctx.strokeStyle = '#0b0f1a';
      ctx.lineWidth = 2.2 * s;
      [-11, -4, 3, 9].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx * s, -8 * s);
        ctx.lineTo((sx - 2) * s, 3 * s);
        ctx.stroke();
      });
    }

    // Head
    ctx.save();
    ctx.translate(15 * s, -5 * s);
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.5 * s;

    if (species === 'horse') {
      ctx.beginPath();
      ctx.moveTo(-4 * s, 5 * s);
      ctx.quadraticCurveTo(3 * s, -11 * s, 10 * s, -15 * s);
      ctx.lineTo(21 * s, -9 * s);
      ctx.lineTo(18 * s, -4 * s);
      ctx.quadraticCurveTo(8 * s, -5 * s, 5 * s, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(8 * s, -14 * s);
      ctx.lineTo(6 * s, -21 * s);
      ctx.lineTo(12 * s, -15 * s);
      ctx.fill();

      ctx.strokeStyle = glow;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(7 * s, -15 * s);
      ctx.quadraticCurveTo(-2 * s, -11 * s, -8 * s, -2 * s);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(13.5 * s, -10.5 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'lion') {
      ctx.fillStyle = glow;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const ang = (i * Math.PI) / 8;
        const r = i % 2 === 0 ? 13 * s : 9 * s;
        const px = 4 * s + Math.cos(ang) * r;
        const py = -5 * s + Math.sin(ang) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(9 * s, -5 * s, 8.5 * s, 6.5 * s, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(13 * s, -6.5 * s, 1.9 * s, 0, Math.PI * 2);
      ctx.fill();
    } else if (species === 'bull') {
      ctx.beginPath();
      ctx.moveTo(-2 * s, -6 * s);
      ctx.lineTo(12 * s, -8 * s);
      ctx.lineTo(16 * s, 1 * s);
      ctx.lineTo(5 * s, 6 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(7 * s, -7 * s);
      ctx.quadraticCurveTo(12 * s, -18 * s, 20 * s, -15 * s);
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(10 * s, -3.5 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(-2 * s, 3 * s);
      ctx.lineTo(4 * s, -9 * s);
      ctx.lineTo(18 * s, -6 * s);
      ctx.lineTo(16 * s, -1 * s);
      ctx.lineTo(6 * s, 4 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(4 * s, -8 * s);
      ctx.lineTo(species === 'wolf' ? 2 * s : 5 * s, species === 'wolf' ? -17 * s : -14 * s);
      ctx.lineTo(9 * s, -8 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(11 * s, -6 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Foreground legs
    drawLimb(ctx, -13 * s, 5 * s, gallop * legSwing - 0.1, legUpper, legLower, 0.4 - gallop2 * 0.35, thick, color, glow);
    drawLimb(ctx, 13 * s, 4 * s, -gallop * legSwing + 0.15, legUpper, legLower, -0.35 + gallop2 * 0.35, thick, color, glow);

    ctx.restore();
  }

  function drawWinged(ctx, species, phase, scale, color, glow, boostIntensity) {
    const s = scale;
    const flap = Math.sin(phase * 1.15);
    const bob = Math.cos(phase * 1.15) * 3.8 * s;

    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(-0.04 - Math.min(0.12, boostIntensity * 0.1));

    // Back wing
    ctx.save();
    ctx.translate(2 * s, -4 * s);
    ctx.rotate(-0.55 - flap * 0.65);
    ctx.fillStyle = color + 'aa';
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.4 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8 * s, -20 * s, -22 * s, -24 * s);
    ctx.quadraticCurveTo(-14 * s, -8 * s, -12 * s, 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Compact flowing tail
    const w1 = Math.sin(phase) * 5 * s;
    ctx.strokeStyle = glow;
    ctx.lineWidth = (species === 'dragon' ? 4 : 3) * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13 * s, 1 * s);
    ctx.quadraticCurveTo(-24 * s, -7 * s + w1, -35 * s, 1 * s - w1 * 0.5);
    ctx.stroke();

    // Body
    const grad = ctx.createLinearGradient(-18 * s, -9 * s, 22 * s, 9 * s);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(0.5, color);
    grad.addColorStop(1, glow);
    ctx.fillStyle = grad;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 1.6 * s;

    ctx.beginPath();
    ctx.moveTo(-16 * s, 2 * s);
    ctx.quadraticCurveTo(-4 * s, -9 * s, 13 * s, -6 * s);
    ctx.quadraticCurveTo(22 * s, -8 * s, 27 * s, -3 * s);
    ctx.lineTo(20 * s, 2 * s);
    ctx.quadraticCurveTo(5 * s, 8 * s, -14 * s, 5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(19.5 * s, -4.5 * s, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();

    // Front wing
    ctx.save();
    ctx.translate(4 * s, -1 * s);
    ctx.rotate(-0.2 + flap * 0.78);
    const wingGrad = ctx.createLinearGradient(0, 0, -24 * s, -22 * s);
    wingGrad.addColorStop(0, color);
    wingGrad.addColorStop(1, glow);
    ctx.fillStyle = wingGrad;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3 * s;
    ctx.beginPath();
    ctx.moveTo(2 * s, 0);
    ctx.quadraticCurveTo(-5 * s, -20 * s, -25 * s, -26 * s);
    ctx.lineTo(-18 * s, -12 * s);
    ctx.lineTo(-12 * s, 2 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  window.drawBeast = function drawBeast(ctx, opts) {
    const {
      x,
      y,
      species = 'horse',
      phase = 0,
      scale = 1,
      color = '#FF9F1C',
      glow = '#FFE066',
      boostIntensity = 0,
      frozen = false,
      isLeader = false
    } = opts;

    ctx.save();
    ctx.translate(x, y);

    // Subtle ground shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, 24 * scale, 22 * scale, 5 * scale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Fast radial glow halo (no slow shadowBlur!)
    const auraRadius = (30 + boostIntensity * 14) * scale;
    const aura = ctx.createRadialGradient(0, 0, 4 * scale, 0, 0, auraRadius);
    aura.addColorStop(0, (frozen ? '#38bdf8' : glow) + '55');
    aura.addColorStop(0.6, (frozen ? '#0284c7' : color) + '1c');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, auraRadius, 0, Math.PI * 2);
    ctx.fill();

    drawSlipstream(ctx, scale, boostIntensity, color, glow);

    if (species === 'phoenix' || species === 'dragon') {
      drawWinged(ctx, species, phase, scale, color, glow, boostIntensity);
    } else {
      drawQuadruped(ctx, species, phase, scale, color, glow, boostIntensity);
    }

    if (isLeader) {
      const crownY = -31 * scale + Math.sin(phase * 0.7) * 2 * scale;
      ctx.save();
      ctx.translate(6 * scale, crownY);
      ctx.fillStyle = '#FFD60A';
      ctx.strokeStyle = '#FFF3B0';
      ctx.lineWidth = 1.4 * scale;
      ctx.beginPath();
      ctx.moveTo(-9 * scale, 5 * scale);
      ctx.lineTo(-11 * scale, -4 * scale);
      ctx.lineTo(-4 * scale, 0);
      ctx.lineTo(0, -7 * scale);
      ctx.lineTo(4 * scale, 0);
      ctx.lineTo(11 * scale, -4 * scale);
      ctx.lineTo(9 * scale, 5 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (frozen) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.8 * scale;
      ctx.beginPath();
      ctx.moveTo(-22 * scale, 16 * scale);
      ctx.lineTo(-26 * scale, -9 * scale);
      ctx.lineTo(-3 * scale, -24 * scale);
      ctx.lineTo(24 * scale, -12 * scale);
      ctx.lineTo(22 * scale, 16 * scale);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  };
})();
