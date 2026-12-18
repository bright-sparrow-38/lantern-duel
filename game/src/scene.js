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

function drawJar(ctx, cx, cy, s, hue) {
  ctx.fillStyle = `hsl(${hue} 80% 55%)`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, s * 0.42, s * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `hsl(${hue} 70% 34%)`;
  ctx.fillRect(cx - s * 0.28, cy - s * 0.62, s * 0.56, s * 0.16);
  ctx.fillStyle = 'rgba(255,244,205,0.85)';
  ctx.beginPath();
  ctx.ellipse(cx - s * 0.13, cy - s * 0.12, s * 0.1, s * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawSteamerStack(ctx, cx, baseY, s, t) {
  for (let i = 0; i < 3; i++) {
    const yy = baseY - i * s * 0.34;
    ctx.fillStyle = i % 2 === 0 ? '#d9a05b' : '#c98d47';
    ctx.beginPath();
    ctx.ellipse(cx, yy, s * 0.55, s * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - s * 0.55, yy - s * 0.2, s * 1.1, s * 0.2);
    ctx.fillStyle = '#a86f30';
    ctx.fillRect(cx - s * 0.55, yy - s * 0.06, s * 1.1, s * 0.05);
  }
  // steam curls
  ctx.strokeStyle = 'rgba(255,246,230,0.75)';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    const sx = cx + i * s * 0.3;
    const lift = Math.sin(t * 0.002 + i * 2) * 2;
    ctx.beginPath();
    ctx.moveTo(sx, baseY - s * 1.1);
    ctx.quadraticCurveTo(sx + 4, baseY - s * 1.35 + lift, sx, baseY - s * 1.6 + lift);
    ctx.stroke();
  }
}

function drawSkewerStand(ctx, cx, baseY, s) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(cx - s * 0.5, baseY - s * 0.12, s, s * 0.14);
  for (let i = 0; i < 4; i++) {
    const sx = cx - s * 0.36 + i * s * 0.24;
    ctx.strokeStyle = '#e8c98a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, baseY - s * 0.1);
    ctx.lineTo(sx + (i - 1.5) * 2, baseY - s * 1.15);
    ctx.stroke();
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = j % 2 === 0 ? '#e8324a' : '#ff7a59';
      ctx.beginPath();
      ctx.arc(sx + (i - 1.5) * 2, baseY - s * (0.55 + j * 0.26), s * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,210,0.8)';
      ctx.beginPath();
      ctx.arc(sx + (i - 1.5) * 2 - 2, baseY - s * (0.58 + j * 0.26), s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLanternRow(ctx, x, y, w, hue, t) {
  ctx.strokeStyle = 'rgba(30,16,20,0.85)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + w / 2, y + 10, x + w, y);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.5) / 5;
    const lx = x + u * w;
    const ly = y + Math.sin(u * Math.PI) * 7 + 8;
    const lh = (hue + i * 55) % 360;
    const flicker = 0.9 + 0.1 * Math.sin(t * 0.004 + i * 2.1);
    const glow = ctx.createRadialGradient(lx, ly, 1, lx, ly, 15 * flicker);
    glow.addColorStop(0, `hsla(${lh} 95% 68% / 0.85)`);
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 15, ly - 15, 30, 30);
    ctx.fillStyle = `hsl(${lh} 88% 60%)`;
    ctx.beginPath();
    ctx.ellipse(lx, ly, 6.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 2.6, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStall(ctx, x, y, w, h, hue, signText, flip, t) {
  // warm lit interior, never a black box
  const wall = ctx.createLinearGradient(x, y, x, y + h);
  wall.addColorStop(0, '#7a3b4a');
  wall.addColorStop(0.55, '#8a4a3a');
  wall.addColorStop(1, '#5e2f33');
  ctx.fillStyle = wall;
  ctx.fillRect(x, y, w, h);
  const glow = ctx.createRadialGradient(x + w / 2, y + h * 0.4, 8, x + w / 2, y + h * 0.4, w * 0.75);
  glow.addColorStop(0, 'rgba(255,196,96,0.5)');
  glow.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = glow;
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
  // awning scallop trim
  ctx.fillStyle = `hsl(${hue} 80% 62%)`;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(x + 8 + (i * (w - 16)) / 7, y + 1, 5, 0, Math.PI);
    ctx.fill();
  }
  // bulb string under the awning
  drawLanternRow(ctx, x + 10, y + 6, w - 20, hue, t);
  // back shelves stacked with jars and goods
  for (let shelf = 0; shelf < 2; shelf++) {
    const sy = y + 40 + shelf * 26;
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(x + 8, sy + 8, w - 16, 4);
    for (let i = 0; i < 6; i++) {
      const jx = x + 20 + i * ((w - 40) / 5);
      drawJar(ctx, jx, sy, 13, (hue + shelf * 70 + i * 45) % 360);
    }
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
  // vendor behind the counter, warmly rim-lit
  const vx = flip ? x + w * 0.34 : x + w * 0.66;
  const vy = y + h - 52;
  ctx.fillStyle = `hsl(${hue} 55% 38%)`;
  ctx.beginPath();
  ctx.ellipse(vx, vy + 22, 15, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd9b8';
  ctx.beginPath();
  ctx.arc(vx, vy, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2430';
  ctx.beginPath();
  ctx.ellipse(vx, vy - 7, 10, 5, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  // counter with festival goods
  ctx.fillStyle = '#7c4a26';
  ctx.fillRect(x + 4, y + h - 30, w - 8, 30);
  ctx.fillStyle = '#96602f';
  ctx.fillRect(x + 4, y + h - 30, w - 8, 5);
  const counterY = y + h - 30;
  drawSteamerStack(ctx, x + w * 0.2, counterY, 26, t);
  drawSkewerStand(ctx, x + w * 0.52, counterY, 26);
  // fruit pile
  for (let i = 0; i < 6; i++) {
    const fx = x + w * 0.78 + (i % 3) * 11 - 11;
    const fy = counterY - 5 - Math.floor(i / 3) * 9;
    ctx.fillStyle = i % 2 === 0 ? '#ff9d3c' : '#ff5470';
    ctx.beginPath();
    ctx.arc(fx, fy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#57b24a';
    ctx.fillRect(fx - 1, fy - 8, 2, 3);
  }
  // crates of lanterns beside the counter
  const crateX = flip ? x + 6 : x + w - 34;
  ctx.fillStyle = '#6e4525';
  ctx.fillRect(crateX, y + h - 22, 28, 22);
  ctx.strokeStyle = '#4c2f18';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(crateX, y + h - 22, 28, 22);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `hsl(${(hue + i * 60) % 360} 88% 62%)`;
    ctx.beginPath();
    ctx.ellipse(crateX + 7 + i * 8, y + h - 24, 4.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // warm window light over everything
  const win = ctx.createLinearGradient(x, y, x, y + h);
  win.addColorStop(0, 'rgba(255,200,100,0.16)');
  win.addColorStop(1, 'rgba(255,140,60,0.04)');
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
  drawStall(ctx, 26, 300, 210, 150, 350, '油灯', false, t);
  drawStall(ctx, w - 236, 300, 210, 150, 200, '夜市', true, t);
  drawStall(ctx, 90, 452, 170, 120, 45, '灯谜', false, t);
  drawStall(ctx, w - 260, 452, 170, 120, 280, '糖画', true, t);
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
