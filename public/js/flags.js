// Crisp Full-Color Vector Country Flags for HTML5 Canvas (renders perfectly on Windows & OBS)
(function () {
  function drawStar(ctx, cx, cy, outerR, innerR, points, color, strokeOnly) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i * Math.PI) / points - Math.PI / 2;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    if (strokeOnly) {
      ctx.strokeStyle = color;
      ctx.lineWidth = Math.max(1.4, outerR * 0.24);
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCrescent(ctx, cx, cy, r, color, bgColor) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    ctx.arc(cx + r * 0.28, cy, r * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  window.drawCountryFlag = function drawCountryFlag(ctx, code, x, y, w, h, radius = 4) {
    const c = String(code || '').toUpperCase();
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.clip();

    if (c === 'MA') {
      // Morocco: Red with green pentagram star
      ctx.fillStyle = '#C1272D';
      ctx.fillRect(x, y, w, h);
      drawStar(ctx, x + w * 0.5, y + h * 0.52, h * 0.3, h * 0.12, 5, '#006233', true);
    } else if (c === 'DZ') {
      // Algeria: Green & white halves with red crescent & star
      ctx.fillStyle = '#006233';
      ctx.fillRect(x, y, w / 2, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x + w / 2, y, w / 2, h);
      ctx.save();
      ctx.fillStyle = '#D21034';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, h * 0.28, 0.55, Math.PI * 2 - 0.55);
      ctx.arc(x + w * 0.56, y + h * 0.5, h * 0.22, Math.PI * 2 - 0.72, 0.72, true);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      drawStar(ctx, x + w * 0.57, y + h * 0.5, h * 0.11, h * 0.045, 5, '#D21034', false);
    } else if (c === 'SA') {
      // Saudi Arabia: Rich green with stylized white script bar & sword
      ctx.fillStyle = '#006C35';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x + w * 0.18, y + h * 0.28, w * 0.64, h * 0.12);
      ctx.fillRect(x + w * 0.26, y + h * 0.45, w * 0.48, h * 0.08);
      // Sword
      ctx.fillRect(x + w * 0.22, y + h * 0.67, w * 0.56, h * 0.07);
      ctx.fillRect(x + w * 0.68, y + h * 0.61, w * 0.05, h * 0.18);
    } else if (c === 'EG') {
      // Egypt: Red, White, Black + gold eagle emblem
      ctx.fillStyle = '#CE1126';
      ctx.fillRect(x, y, w, h / 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y + h / 3, w, h / 3);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, y + (2 * h) / 3, w, h / 3);
      ctx.fillStyle = '#C09300';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, h * 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else if (c === 'AE') {
      // UAE: Red hoist, green/white/black horizontal bands
      ctx.fillStyle = '#00732F';
      ctx.fillRect(x, y, w, h / 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y + h / 3, w, h / 3);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, y + (2 * h) / 3, w, h / 3);
      ctx.fillStyle = '#FF0000';
      ctx.fillRect(x, y, w * 0.26, h);
    } else if (c === 'IQ') {
      // Iraq: Red, White, Black + green Takbir accent
      ctx.fillStyle = '#CE1126';
      ctx.fillRect(x, y, w, h / 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y + h / 3, w, h / 3);
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, y + (2 * h) / 3, w, h / 3);
      ctx.fillStyle = '#007A3D';
      ctx.fillRect(x + w * 0.26, y + h * 0.44, w * 0.48, h * 0.12);
    } else if (c === 'PS') {
      // Palestine: Black, White, Green + Red triangle
      ctx.fillStyle = '#000000';
      ctx.fillRect(x, y, w, h / 3);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y + h / 3, w, h / 3);
      ctx.fillStyle = '#007A3D';
      ctx.fillRect(x, y + (2 * h) / 3, w, h / 3);
      ctx.fillStyle = '#CE1126';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w * 0.4, y + h * 0.5);
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();
    } else if (c === 'TN') {
      // Tunisia: Red with white circle, red crescent & star
      ctx.fillStyle = '#E70013';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(x + w * 0.5, y + h * 0.5, h * 0.29, 0, Math.PI * 2);
      ctx.fill();
      drawCrescent(ctx, x + w * 0.48, y + h * 0.5, h * 0.19, '#E70013', '#FFFFFF');
      drawStar(ctx, x + w * 0.54, y + h * 0.5, h * 0.09, h * 0.04, 5, '#E70013', false);
    } else if (c === 'TR') {
      // Turkey: Red with white crescent & star
      ctx.fillStyle = '#E30A17';
      ctx.fillRect(x, y, w, h);
      drawCrescent(ctx, x + w * 0.42, y + h * 0.5, h * 0.27, '#FFFFFF', '#E30A17');
      drawStar(ctx, x + w * 0.62, y + h * 0.5, h * 0.12, h * 0.05, 5, '#FFFFFF', false);
    } else if (c === 'US') {
      // USA: Red/white stripes + blue canton
      const stripes = 7;
      for (let i = 0; i < stripes; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#B22234' : '#FFFFFF';
        ctx.fillRect(x, y + (i * h) / stripes, w, h / stripes + 0.5);
      }
      ctx.fillStyle = '#3C3B6E';
      ctx.fillRect(x, y, w * 0.44, h * 0.55);
      ctx.fillStyle = '#FFFFFF';
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 4; col++) {
          ctx.beginPath();
          ctx.arc(x + w * (0.07 + col * 0.1), y + h * (0.11 + r * 0.16), Math.max(1, h * 0.04), 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      // Fallback stylish emblem for any custom country
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = '#f8fafc';
      ctx.font = `800 ${Math.round(h * 0.52)}px "Chakra Petch", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(c.slice(0, 3) || '🌍', x + w / 2, y + h / 2 + 1);
    }

    // Crisp glass border around flag
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x, y, w, h);
    ctx.restore();
  };
})();
