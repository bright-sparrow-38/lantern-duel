// The festival night-market backdrop, painted procedurally on canvas:
// a dusk sky with a moon, strings of bulbs, striped stalls with signs,
// floating paper lanterns and a crowd in silhouette. Bright and deep,
// so the duel table reads as part of a living festival street.

function skyGradient(ctx, w, h) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a1a5e');
  g.addColorStop(0.35, '#6d2a7a');
  g.addColorStop(0.62, '#c94f6d');
  g.addColorStop(0.82, '#f08a4b');
  g.addColorStop(1, '#3a1f3f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawMoon(ctx, x, y, r) {
  const glow = ctx.createRadialGradient(x, y, r * 0.4, x, y, r * 3.2);
  glow.addColorStop(0, 'rgba(255,240,190,0.55)');
  glow.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 3.2, y - r * 3.2, r * 6.4, r * 6.4);
  ctx.fillStyle = '#ffefc2';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(230,205,150,0.6)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y + r * 0.15, r * 0.16, 0, Math.PI * 2);
  ctx.arc(x + r * 0.35, y - r * 0.3, r * 0.11, 0, Math.PI * 2);
  ctx.fill();
}

function drawStars(ctx, w, h, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 70; i++) {
    const x = (i * 173.3) % w;
    const y = ((i * 97.7) % (h * 0.4)) + 6;
    const tw = 0.5 + 0.5 * Math.sin(t * 0.002 + i * 1.7);
    ctx.globalAlpha = 0.35 + tw * 0.6;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawBulbString(ctx, x0, y0, x1, y1, sag, bulbs, t) {
  ctx.strokeStyle = 'rgba(20,10,30,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
  ctx.stroke();
  const colors = ['#ffd76e', '#ff9d5c', '#ff6e8a', '#7ee8c7', '#8ec9ff'];
  for (let i = 0; i < bulbs; i++) {
    const u = (i + 0.5) / bulbs;
    const mx = (x0 + x1) / 2;
    const my = Math.max(y0, y1) + sag;
    const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1;
    const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
    const c = colors[i % colors.length];
    const flicker = 0.85 + 0.15 * Math.sin(t * 0.004 + i * 2.3);
    const glow = ctx.createRadialGradient(x, y + 5, 1, x, y + 5, 16 * flicker);
    glow.addColorStop(0, c);
    glow.addColorStop(1, 'rgba(255,200,100,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.fillRect(x - 16, y - 11, 32, 32);
    ctx.globalAlpha = 1;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y + 5, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStall(ctx, x, y, w, h, hue, signText, flip) {
  ctx.fillStyle = '#2c1836';
  ctx.fillRect(x, y, w, h);
  // striped awning
  const awnH = 26;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? `hsl(${hue} 75% 55%)` : '#ffe9c9';
    ctx.beginPath();
    const sx = x - 6 + (i * (w + 12)) / 6;
    ctx.moveTo(sx, y - awnH);
    ctx.lineTo(sx + (w + 12) / 6, y - awnH);
    ctx.lineTo(sx + (w + 12) / 6 - 4, y);
    ctx.lineTo(sx + 4, y);
    ctx.closePath();
    ctx.fill();
  }
  // hanging sign
  ctx.fillStyle = '#1d1026';
  const signX = flip ? x + w - 52 : x + 8;
  ctx.fillRect(signX, y + 8, 44, 62);
  ctx.strokeStyle = `hsl(${hue} 80% 65%)`;
  ctx.lineWidth = 2;
  ctx.strokeRect(signX, y + 8, 44, 62);
  ctx.fillStyle = '#ffe9c9';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  signText.split('').forEach((ch, i) => ctx.fillText(ch, signX + 22, y + 30 + i * 19));
  // counter goods: little lanterns and jars
  for (let i = 0; i < 4; i++) {
    const gx = x + 14 + i * ((w - 28) / 3);
    ctx.fillStyle = `hsl(${(hue + i * 40) % 360} 85% 62%)`;
    ctx.beginPath();
    ctx.ellipse(gx, y + h - 16, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.85)';
    ctx.beginPath();
    ctx.ellipse(gx, y + h - 18, 3.4, 4.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // warm window light
  const win = ctx.createLinearGradient(x, y, x, y + h);
  win.addColorStop(0, 'rgba(255,190,90,0.20)');
  win.addColorStop(1, 'rgba(255,140,60,0.05)');
  ctx.fillStyle = win;
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
}

function drawCrowd(ctx, w, groundY) {
  ctx.fillStyle = 'rgba(16,8,24,0.92)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 53.7 + 18) % w;
    const tall = 26 + ((i * 29) % 14);
    ctx.beginPath();
    ctx.arc(x, groundY - tall, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 6, groundY - tall + 5, 12, tall);
  }
}

function drawFloatingLanterns(ctx, w, h, t) {
  for (let i = 0; i < 9; i++) {
    const speed = 0.008 + (i % 3) * 0.003;
    const x = ((i * 149.3 + t * speed) % (w + 80)) - 40;
    const y = 70 + ((i * 61.7) % 180) + Math.sin(t * 0.001 + i) * 8;
    const hue = [18, 42, 330, 200, 95][i % 5];
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 30);
    glow.addColorStop(0, `hsla(${hue} 90% 65% / 0.8)`);
    glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 30, y - 30, 60, 60);
    ctx.fillStyle = `hsl(${hue} 85% 60%)`;
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,244,205,0.95)';
    ctx.beginPath();
    ctx.ellipse(x, y, 4.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,10,0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y - 14);
    ctx.lineTo(x, y - 20);
    ctx.stroke();
  }
}

export function paintNightMarket(ctx, w, h, t) {
  skyGradient(ctx, w, h);
  drawStars(ctx, w, h, t);
  drawMoon(ctx, w - 150, 92, 34);
  // distant rooftops
  ctx.fillStyle = 'rgba(38,18,54,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  for (let x = 0; x <= w; x += 90) {
    ctx.lineTo(x + 45, 262 + ((x * 7) % 26));
    ctx.lineTo(x + 90, 300);
  }
  ctx.lineTo(w, 340);
  ctx.lineTo(0, 340);
  ctx.closePath();
  ctx.fill();
  drawStall(ctx, 26, 300, 210, 150, 350, '油灯', false);
  drawStall(ctx, w - 236, 300, 210, 150, 200, '夜市', true);
  drawStall(ctx, 90, 452, 170, 120, 45, '灯谜', false);
  drawStall(ctx, w - 260, 452, 170, 120, 280, '糖画', true);
  drawBulbString(ctx, 0, 120, w * 0.42, 96, 46, 12, t);
  drawBulbString(ctx, w * 0.4, 92, w, 126, 52, 14, t + 400);
  drawBulbString(ctx, 30, 250, w - 30, 238, 40, 18, t + 900);
  drawFloatingLanterns(ctx, w, h, t);
  // street
  const street = ctx.createLinearGradient(0, h - 120, 0, h);
  street.addColorStop(0, 'rgba(30,14,40,0)');
  street.addColorStop(1, 'rgba(14,6,20,0.95)');
  ctx.fillStyle = street;
  ctx.fillRect(0, h - 120, w, 120);
  drawCrowd(ctx, w, h - 26);
}
