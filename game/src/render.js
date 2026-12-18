// Canvas rendering for Lantern Duel: the night-market table, big readable
// cards, tower life totals, state badges and floating damage numbers.
// Layout constants live here so input hit-testing matches what is drawn.

import { CARDS, CARD_BY_ID, RIVALS, KEYWORD_TEXT } from './cards.js';
import { paintNightMarket } from './scene.js';

export const W = 1280;
export const H = 800;

export const LAYOUT = {
  foeHandY: 106,
  foeBoardY: 158,
  narrativeY: 336,
  playerBoardY: 368,
  playerHandY: 578,
  cardW: 168,
  cardH: 196,
  spriteW: 150,
  spriteH: 150,
  endTurn: { x: 1072, y: 366, w: 178, h: 64 },
  foeTower: { x: 34, y: 158, w: 150, h: 150 },
  playerTower: { x: 34, y: 368, w: 150, h: 150 },
  titleButtons: [
    { id: 'quick', label: 'QUICK DUEL', x: 440, y: 392, w: 400, h: 56 },
    { id: 'arena', label: 'ARENA · BEST OF 3', x: 440, y: 460, w: 400, h: 56 },
    { id: 'daily', label: 'DAILY SEED DUEL', x: 440, y: 528, w: 400, h: 56 },
    { id: 'gallery', label: 'CARD GALLERY · 24', x: 440, y: 596, w: 400, h: 56 },
  ],
};

export function handCardRect(index, count) {
  const total = count * LAYOUT.cardW + (count - 1) * 12;
  const x = (W - total) / 2 + index * (LAYOUT.cardW + 12);
  return { x, y: LAYOUT.playerHandY, w: LAYOUT.cardW, h: LAYOUT.cardH };
}

export function foeHandRect(index, count) {
  const w = 54;
  const total = count * w + (count - 1) * 8;
  const x = (W - total) / 2 + index * (w + 8);
  return { x, y: LAYOUT.foeHandY, w, h: 40 };
}

export function boardSpriteRect(who, index, count) {
  const total = count * LAYOUT.spriteW + (count - 1) * 18;
  const x = (W - total) / 2 + index * (LAYOUT.spriteW + 18);
  const y = who === 'foe' ? LAYOUT.foeBoardY : LAYOUT.playerBoardY;
  return { x, y, w: LAYOUT.spriteW, h: LAYOUT.spriteH };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(22,12,34,${alpha})`;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

function bigText(ctx, text, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillStyle = 'rgba(10,4,18,0.85)';
  ctx.fillText(text, x + 2, y + 2);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function drawContentBand(ctx, rightText) {
  ctx.fillStyle = 'rgba(16,8,28,0.88)';
  ctx.fillRect(0, 0, W, 58);
  ctx.fillStyle = '#ffd76e';
  ctx.fillRect(0, 58, W, 3);
  bigText(ctx, 'LANTERN DUEL', 22, 40, 30, '#ffd76e', 'left');
  bigText(ctx, '24 CARDS · 3 RIVALS · ARENA + DAILY', 300, 40, 27, '#fff3d6', 'left');
  if (rightText) bigText(ctx, rightText, W - 22, 40, 24, '#9fe8c9', 'right');
}

// The rival's telegraphed next attack, computed by the engine from the
// same heuristic the AI attacks with. Sits directly under the content
// band, clear of both board rows, so the player can plan around it.
function drawIntentBanner(ctx, battle, t) {
  const x = 260;
  const y = 66;
  const w = 760;
  const h = 36;
  const pulse = 0.65 + 0.35 * Math.sin(t * 0.005);
  ctx.fillStyle = 'rgba(62,10,32,0.92)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = `rgba(255,110,138,${pulse})`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  const intent = battle.intent;
  const text = intent
    ? `⚔ RIVAL INTENT: ${intent.attackerName} → ${intent.targetName}`
    : battle.foe.board.length === 0
      ? 'RIVAL INTENT: LIGHTING NEW SPRITES'
      : 'RIVAL INTENT: —';
  let size = 23;
  ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
  while (ctx.measureText(text).width > w - 36 && size > 14) {
    size -= 1;
    ctx.font = `bold ${size}px Georgia, 'Times New Roman', serif`;
  }
  bigText(ctx, text, W / 2, y + 25, size, '#ffe3ec');
}

// ---- Card art: each sprite is a little lantern creature drawn from shapes ----
function drawLanternCreature(ctx, cx, cy, size, card, t) {
  const hue = card.hue;
  const bob = Math.sin(t * 0.003 + cx * 0.01) * 2;
  cy += bob;
  const glow = ctx.createRadialGradient(cx, cy, size * 0.1, cx, cy, size * 1.5);
  glow.addColorStop(0, `hsla(${hue} 95% 70% / 0.75)`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - size * 1.5, cy - size * 1.5, size * 3, size * 3);
  // paper body
  ctx.fillStyle = `hsl(${hue} 82% 58%)`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, size * 0.52, size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `hsl(${hue} 70% 34%)`;
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.abs(size * 0.52 * (i / 2.6)) + 3, size * 0.62, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // caps
  ctx.fillStyle = '#5a2d16';
  ctx.fillRect(cx - size * 0.3, cy - size * 0.72, size * 0.6, size * 0.14);
  ctx.fillRect(cx - size * 0.3, cy + size * 0.58, size * 0.6, size * 0.14);
  // flame heart
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.05, size * 0.17, size * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9d3c';
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.1, size * 0.09, size * 0.16, 0, 0, Math.PI * 2);
  ctx.fill();
  // face
  ctx.fillStyle = '#2a1408';
  const eyeY = cy - size * 0.22;
  ctx.beginPath();
  ctx.arc(cx - size * 0.2, eyeY, size * 0.055, 0, Math.PI * 2);
  ctx.arc(cx + size * 0.2, eyeY, size * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2a1408';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy - size * 0.1, size * 0.13, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // creature extras by art kind
  ctx.strokeStyle = `hsl(${hue} 75% 40%)`;
  ctx.fillStyle = `hsl(${hue} 80% 50%)`;
  ctx.lineWidth = 3;
  if (card.art === 'pup' || card.art === 'turtle') {
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.5, cy - size * 0.4, size * 0.16, size * 0.26, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + size * 0.5, cy - size * 0.4, size * 0.16, size * 0.26, 0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (card.art === 'moth' || card.art === 'duo' || card.art === 'phoenix' || card.art === 'dragon') {
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.72, cy - size * 0.1, size * 0.34, size * 0.16, -0.6, 0, Math.PI * 2);
    ctx.ellipse(cx + size * 0.72, cy - size * 0.1, size * 0.34, size * 0.16, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (card.art === 'knight' || card.art === 'keeper' || card.art === 'warden') {
    ctx.fillRect(cx - size * 0.62, cy - size * 0.05, size * 0.14, size * 0.5);
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.55, cy - size * 0.62);
    ctx.lineTo(cx - size * 0.55, cy - size * 0.95);
    ctx.lineTo(cx - size * 0.28, cy - size * 0.78);
    ctx.lineTo(cx - size * 0.55, cy - size * 0.6);
    ctx.fill();
  } else if (card.art === 'imp' || card.art === 'storm') {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.3, cy - size * 0.62);
    ctx.lineTo(cx - size * 0.42, cy - size * 0.92);
    ctx.lineTo(cx - size * 0.14, cy - size * 0.68);
    ctx.moveTo(cx + size * 0.3, cy - size * 0.62);
    ctx.lineTo(cx + size * 0.42, cy - size * 0.92);
    ctx.lineTo(cx + size * 0.14, cy - size * 0.68);
    ctx.fill();
  } else if (card.art === 'kite') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.95);
    ctx.lineTo(cx + size * 0.3, cy - size * 0.62);
    ctx.lineTo(cx, cy - size * 0.35);
    ctx.lineTo(cx - size * 0.3, cy - size * 0.62);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTrickArt(ctx, cx, cy, size, card) {
  const hue = card.hue;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 1.4);
  glow.addColorStop(0, `hsla(${hue} 95% 70% / 0.7)`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - size * 1.4, cy - size * 1.4, size * 2.8, size * 2.8);
  ctx.strokeStyle = `hsl(${hue} 85% 60%)`;
  ctx.fillStyle = `hsl(${hue} 85% 60%)`;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (card.art === 'match') {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.4, cy + size * 0.5);
    ctx.lineTo(cx + size * 0.25, cy - size * 0.2);
    ctx.stroke();
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.ellipse(cx + size * 0.35, cy - size * 0.32, size * 0.16, size * 0.26, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (card.art === 'wind') {
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx - size * 0.1 + i * 4, cy - size * 0.25 + i * size * 0.25, size * 0.34, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
  } else if (card.art === 'scissors') {
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.45, cy - size * 0.5);
    ctx.lineTo(cx + size * 0.3, cy + size * 0.35);
    ctx.moveTo(cx + size * 0.45, cy - size * 0.5);
    ctx.lineTo(cx - size * 0.3, cy + size * 0.35);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - size * 0.38, cy + size * 0.45, size * 0.14, 0, Math.PI * 2);
    ctx.arc(cx + size * 0.38, cy + size * 0.45, size * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (card.art === 'firework' || card.art === 'grand') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * size * 0.12, cy + Math.sin(a) * size * 0.12);
      ctx.lineTo(cx + Math.cos(a) * size * 0.55, cy + Math.sin(a) * size * 0.55);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * size * 0.62, cy + Math.sin(a) * size * 0.62, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (card.art === 'oil' || card.art === 'relight' || card.art === 'sky') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, size * 0.34, size * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(cx, cy + size * 0.06, size * 0.12, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (card.art === 'shield') {
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.55);
    ctx.quadraticCurveTo(cx + size * 0.45, cy - size * 0.35, cx + size * 0.4, cy + size * 0.05);
    ctx.quadraticCurveTo(cx + size * 0.35, cy + size * 0.4, cx, cy + size * 0.55);
    ctx.quadraticCurveTo(cx - size * 0.35, cy + size * 0.4, cx - size * 0.4, cy + size * 0.05);
    ctx.quadraticCurveTo(cx - size * 0.45, cy - size * 0.35, cx, cy - size * 0.55);
    ctx.fill();
  } else {
    ctx.font = `bold ${Math.round(size * 0.9)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText('✦', cx, cy + size * 0.32);
  }
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
      if (lines >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineHeight);
}

export function drawCard(ctx, card, rect, opts = {}) {
  const { x, y, w, h } = rect;
  const hue = card.hue;
  ctx.save();
  if (opts.dim) ctx.globalAlpha = 0.55;
  const frame = ctx.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, `hsl(${hue} 65% 30%)`);
  frame.addColorStop(1, `hsl(${hue} 70% 18%)`);
  ctx.fillStyle = frame;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = opts.selected ? '#ffe66e' : `hsl(${hue} 85% 62%)`;
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.stroke();
  // art window
  ctx.fillStyle = 'rgba(20,10,32,0.85)';
  roundRect(ctx, x + 9, y + 30, w - 18, h * 0.42, 9);
  ctx.fill();
  ctx.save();
  roundRect(ctx, x + 9, y + 30, w - 18, h * 0.42, 9);
  ctx.clip();
  if (card.kind === 'sprite') drawLanternCreature(ctx, x + w / 2, y + 30 + h * 0.21, h * 0.19, card, opts.t || 0);
  else drawTrickArt(ctx, x + w / 2, y + 30 + h * 0.21, h * 0.19, card);
  ctx.restore();
  // name, shrunk to fit long titles inside the frame
  let nameSize = w > 140 ? 17 : 14;
  ctx.font = `bold ${nameSize}px Georgia, serif`;
  while (ctx.measureText(card.name).width > w - 46 && nameSize > 10) {
    nameSize -= 1;
    ctx.font = `bold ${nameSize}px Georgia, serif`;
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff6dd';
  ctx.fillText(card.name, x + 34, y + 21);
  // cost badge
  ctx.fillStyle = '#ffb52e';
  ctx.beginPath();
  ctx.arc(x + 17, y + 17, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#3a2200';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(card.cost), x + 17, y + 24);
  // stats
  if (card.kind === 'sprite') {
    const atk = opts.atk ?? card.atk;
    const hp = opts.hp ?? card.hp;
    ctx.fillStyle = '#ff7847';
    ctx.beginPath();
    ctx.arc(x + 22, y + h - 20, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(String(atk), x + 22, y + h - 14);
    ctx.fillStyle = hp < card.hp ? '#ff5470' : '#ffd76e';
    ctx.beginPath();
    ctx.arc(x + w - 22, y + h - 20, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3a2200';
    ctx.fillText(String(hp), x + w - 22, y + h - 14);
    if (h >= 185) {
      ctx.font = '11px Georgia, serif';
      ctx.fillStyle = '#ffd9a0';
      ctx.fillText('FLAME', x + 22, y + h - 40);
      ctx.fillText('GLOW', x + w - 22, y + h - 40);
    }
  } else {
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillStyle = '#9fe8c9';
    ctx.textAlign = 'center';
    ctx.fillText('TRICK', x + w / 2, y + h - 12);
  }
  // rules text, sized so it never collides with the stat badges
  const small = h < 185;
  ctx.font = `${small ? 11 : 12.5}px Georgia, serif`;
  ctx.fillStyle = '#ffeecf';
  ctx.textAlign = 'center';
  const maxLines = card.kind === 'sprite' && small ? 2 : 3;
  wrapText(ctx, card.text, x + w / 2, y + 36 + h * 0.42 + 6, w - 22, small ? 13 : 15, maxLines);
  ctx.restore();
}

function drawCardBack(ctx, rect, hue) {
  const { x, y, w, h } = rect;
  ctx.fillStyle = `hsl(${hue} 60% 26%)`;
  roundRect(ctx, x, y, w, h, 9);
  ctx.fill();
  ctx.strokeStyle = `hsl(${hue} 85% 60%)`;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = `hsl(${hue} 85% 62%)`;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w * 0.2, h * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + h / 2, w * 0.08, h * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTower(ctx, rect, side, label, isTarget, t) {
  const { x, y, w, h } = rect;
  panel(ctx, x, y, w, h, 0.85);
  if (isTarget) {
    ctx.strokeStyle = '#ffe66e';
    ctx.lineWidth = 4;
    roundRect(ctx, x - 3, y - 3, w + 6, h + 6, 16);
    ctx.stroke();
  }
  // tower silhouette
  const cx = x + w / 2;
  ctx.fillStyle = '#ffd76e';
  ctx.beginPath();
  ctx.moveTo(cx - 24, y + 74);
  ctx.lineTo(cx - 15, y + 34);
  ctx.lineTo(cx + 15, y + 34);
  ctx.lineTo(cx + 24, y + 74);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9d3c';
  ctx.beginPath();
  ctx.moveTo(cx - 28, y + 34);
  ctx.lineTo(cx, y + 12 + Math.sin(t * 0.004) * 2);
  ctx.lineTo(cx + 28, y + 34);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(cx, y + 54, 8, 0, Math.PI * 2);
  ctx.fill();
  bigText(ctx, label, cx, y + 96, 15, '#ffe9c9');
  bigText(ctx, String(Math.max(0, side.tower)), cx, y + 138, 42, side.tower <= 6 ? '#ff5470' : '#ffd76e');
}

function drawSpriteOnBoard(ctx, sprite, rect, opts) {
  const card = CARD_BY_ID[sprite.cardId];
  const { x, y, w, h } = rect;
  ctx.save();
  if (opts.attacking) {
    ctx.translate(opts.attacking.dx || 0, opts.attacking.dy || 0);
  }
  ctx.fillStyle = 'rgba(20,10,32,0.82)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = opts.targetable ? '#ffe66e' : opts.selected ? '#7ee8c7' : `hsl(${card.hue} 80% 58%)`;
  ctx.lineWidth = opts.targetable || opts.selected ? 5 : 3;
  ctx.stroke();
  drawLanternCreature(ctx, x + w / 2, y + 54, 40, card, opts.t || 0);
  bigText(ctx, sprite.name, x + w / 2, y + 106, 16, '#fff6dd');
  // flame / glow badges
  ctx.fillStyle = '#ff7847';
  ctx.beginPath();
  ctx.arc(x + 24, y + h - 22, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 18px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(sprite.atk), x + 24, y + h - 16);
  ctx.fillStyle = sprite.hp < sprite.hpMax ? '#ff5470' : '#ffd76e';
  ctx.beginPath();
  ctx.arc(x + w - 24, y + h - 22, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3a2200';
  ctx.fillText(String(sprite.hp), x + w - 24, y + h - 16);
  // state badges
  let bx = x + 8;
  const badge = (text, color) => {
    ctx.font = 'bold 11px Georgia, serif';
    const bw = ctx.measureText(text).width + 12;
    ctx.fillStyle = color;
    roundRect(ctx, bx, y + 6, bw, 19, 9);
    ctx.fill();
    ctx.fillStyle = '#1d1026';
    ctx.textAlign = 'center';
    ctx.fillText(text, bx + bw / 2, y + 20);
    bx += bw + 5;
  };
  if (sprite.shield) badge('SHIELD', '#9fe8c9');
  if (sprite.kw.includes('guard')) badge('GUARD', '#ffd76e');
  if (sprite.kw.includes('ignite')) badge('IGNITE', '#ffb52e');
  if (sprite.ready && opts.mine) badge('READY', '#7ee8c7');
  if (!sprite.ready && opts.mine) badge('RESTING', '#b8a6d9');
  // intent markers: the telegraphed attacker carries a sword disc, its
  // planned target gets a dashed red outline
  if (opts.intentRole === 'attacker') {
    ctx.fillStyle = '#ff5470';
    ctx.beginPath();
    ctx.arc(x + w - 15, y + 15, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffe3ec';
    ctx.lineWidth = 2;
    ctx.stroke();
    bigText(ctx, '⚔', x + w - 15, y + 21, 14, '#ffffff');
  } else if (opts.intentRole === 'target') {
    ctx.strokeStyle = '#ff5470';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 5]);
    roundRect(ctx, x - 5, y - 5, w + 10, h + 10, 14);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawOilPips(ctx, side, x, y) {
  bigText(ctx, 'OIL', x, y, 17, '#ffd76e', 'left');
  for (let i = 0; i < 6; i++) {
    const px = x + 52 + i * 26;
    ctx.fillStyle = i < side.oil ? '#ffb52e' : i < side.oilMax ? 'rgba(255,181,46,0.3)' : 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.ellipse(px, y - 6, 9, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    if (i < side.oil) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(px, y - 8, 3.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  bigText(ctx, `${side.oil}/${side.oilMax}`, x + 52 + 6 * 26 + 8, y, 20, '#fff3d6', 'left');
}

export function drawBattle(ctx, battle, ui, t) {
  paintNightMarket(ctx, W, H, t);
  // table felt
  ctx.fillStyle = 'rgba(24,10,36,0.55)';
  roundRect(ctx, 210, 66, 860, 512, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  drawContentBand(ctx, `TURN ${battle.turn} · ${battle.mode === 'daily' ? 'DAILY SEED' : battle.mode === 'arena' ? 'ARENA' : 'QUICK DUEL'}`);
  drawIntentBanner(ctx, battle, t);

  // foe hand (backs) + rival name and deck count, clear of the board row
  battle.foe.hand.forEach((_, i) => drawCardBack(ctx, foeHandRect(i, battle.foe.hand.length), battle.rival.hue));
  bigText(ctx, battle.rival.name, W - 24, 88, 19, '#ffd9ec', 'right');
  bigText(ctx, `rival hand ${battle.foe.hand.length} · deck ${battle.foe.deck.length}`, W - 24, 114, 16, '#ffd9a0', 'right');

  drawTower(ctx, LAYOUT.foeTower, battle.foe, 'RIVAL TOWER', ui.targets.some((tg) => tg.tower && tg.who === 'foe'), t);
  drawTower(ctx, LAYOUT.playerTower, battle.player, 'YOUR TOWER', ui.targets.some((tg) => tg.tower && tg.who === 'player'), t);
  if (battle.intent && battle.intent.targetTower) {
    const r = LAYOUT.playerTower;
    ctx.strokeStyle = '#ff5470';
    ctx.lineWidth = 3.5;
    ctx.setLineDash([8, 5]);
    roundRect(ctx, r.x - 5, r.y - 5, r.w + 10, r.h + 10, 16);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // boards
  const intent = battle.intent;
  battle.foe.board.forEach((sprite, i) => {
    const rect = boardSpriteRect('foe', i, battle.foe.board.length);
    const targetable = ui.targets.some((tg) => tg.who === 'foe' && tg.index === i);
    const attacking = ui.attackAnim && ui.attackAnim.uid === sprite.uid ? ui.attackAnim : null;
    const intentRole = intent && intent.attackerUid === sprite.uid ? 'attacker' : null;
    drawSpriteOnBoard(ctx, sprite, rect, { t, targetable, attacking, mine: false, intentRole });
  });
  battle.player.board.forEach((sprite, i) => {
    const rect = boardSpriteRect('player', i, battle.player.board.length);
    const targetable = ui.targets.some((tg) => tg.who === 'player' && tg.index === i);
    const attacking = ui.attackAnim && ui.attackAnim.uid === sprite.uid ? ui.attackAnim : null;
    const intentRole = intent && intent.targetUid === sprite.uid ? 'target' : null;
    drawSpriteOnBoard(ctx, sprite, rect, { t, targetable, attacking, selected: ui.selectedAttacker === i, mine: true, intentRole });
  });
  if (battle.foe.board.length === 0) bigText(ctx, '— rival row empty —', W / 2, LAYOUT.foeBoardY + 90, 20, 'rgba(255,233,201,0.6)');
  if (battle.player.board.length === 0) bigText(ctx, '— light a sprite from your hand —', W / 2, LAYOUT.playerBoardY + 90, 20, 'rgba(255,233,201,0.6)');

  // attack arrow
  if (ui.arrow) {
    ctx.strokeStyle = '#ffe66e';
    ctx.lineWidth = 5;
    ctx.setLineDash([10, 7]);
    ctx.beginPath();
    ctx.moveTo(ui.arrow.x0, ui.arrow.y0);
    ctx.quadraticCurveTo((ui.arrow.x0 + ui.arrow.x1) / 2, Math.min(ui.arrow.y0, ui.arrow.y1) - 60, ui.arrow.x1, ui.arrow.y1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffe66e';
    ctx.beginPath();
    ctx.arc(ui.arrow.x1, ui.arrow.y1, 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // narrative + prompt panel: names the event that just happened and
  // what the player can do next. It sits in the gap between the two
  // board rows (foe row ends at 308, player row starts at 368) and
  // never covers a sprite.
  panel(ctx, 300, LAYOUT.narrativeY - 28, 680, 48, 0.85);
  const last = ui.narrative || battle.log[battle.log.length - 1] || '';
  if (ui.prompt) {
    bigText(ctx, last, W / 2, LAYOUT.narrativeY - 6, 19, '#fff3d6');
    bigText(ctx, ui.prompt, W / 2, LAYOUT.narrativeY + 14, 16, '#9fe8c9');
  } else {
    bigText(ctx, last, W / 2, LAYOUT.narrativeY + 2, 20, '#fff3d6');
  }

  // oil + deck + end turn
  drawOilPips(ctx, battle.player, 216, 540);
  bigText(ctx, `deck ${battle.player.deck.length}`, 500, 540, 17, '#ffd9a0', 'left');
  const et = LAYOUT.endTurn;
  const myTurn = battle.active === 'player' && !battle.over;
  ctx.fillStyle = myTurn ? '#ffb52e' : 'rgba(120,100,140,0.7)';
  roundRect(ctx, et.x, et.y, et.w, et.h, 14);
  ctx.fill();
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 3;
  ctx.stroke();
  bigText(ctx, myTurn ? 'END TURN ▸' : 'RIVAL…', et.x + et.w / 2, et.y + 41, 24, myTurn ? '#3a2200' : '#e8ddff');
  bigText(ctx, 'Space', et.x + et.w / 2, et.y + 82, 14, 'rgba(255,243,214,0.75)');

  // player hand
  battle.player.hand.forEach((cardId, i) => {
    const card = CARD_BY_ID[cardId];
    const rect = handCardRect(i, battle.player.hand.length);
    const lift = ui.selectedCard === i ? -18 : ui.hoverCard === i ? -8 : 0;
    drawCard(ctx, card, { ...rect, y: rect.y + lift }, {
      t,
      selected: ui.selectedCard === i,
      dim: !myTurn || card.cost > battle.player.oil,
    });
    // keyboard hint badge inside the card's top-right corner
    ctx.fillStyle = 'rgba(16,8,28,0.85)';
    ctx.beginPath();
    ctx.arc(rect.x + rect.w - 14, rect.y + lift + 14, 10, 0, Math.PI * 2);
    ctx.fill();
    bigText(ctx, String(i + 1), rect.x + rect.w - 14, rect.y + lift + 19, 13, '#ffe9c9');
  });

  // floaters
  for (const f of ui.floaters) {
    const age = (t - f.born) / 1100;
    if (age < 0 || age > 1) continue;
    ctx.globalAlpha = 1 - age * age;
    bigText(ctx, f.text, f.x, f.y - age * 56, f.size || 34, f.color || '#ffe66e');
    ctx.globalAlpha = 1;
  }
}

// Simple canvas portraits for the three rivals: Mimi the stallkeeper in
// her pink headscarf, Old Bo with his white beard and cap, Vesper with
// her parade tiara and long violet hair.
function drawRivalPortrait(ctx, rival, i, cx, cy, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const bg = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.2, cx, cy, r * 1.3);
  bg.addColorStop(0, `hsl(${rival.hue} 70% 42%)`);
  bg.addColorStop(1, `hsl(${rival.hue} 65% 20%)`);
  ctx.fillStyle = bg;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const skin = ['#ffd9b8', '#f2c79b', '#ffe3cf'][i];
  // shoulders / outfit
  ctx.fillStyle = ['#e85d8a', '#4a6b8a', '#6d3bbf'][i];
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 1.05, r * 0.72, r * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  // face
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.08, r * 0.44, r * 0.52, 0, 0, Math.PI * 2);
  ctx.fill();
  if (i === 0) {
    // Mimi: headscarf, bun, rosy cheeks, gold earrings
    ctx.fillStyle = '#ff8fab';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.52, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.3, r * 0.5, r * 0.3, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,120,140,0.55)';
    ctx.beginPath();
    ctx.arc(cx - r * 0.3, cy + r * 0.22, r * 0.1, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.3, cy + r * 0.22, r * 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76e';
    ctx.beginPath();
    ctx.arc(cx - r * 0.47, cy + r * 0.28, r * 0.06, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.47, cy + r * 0.28, r * 0.06, 0, Math.PI * 2);
    ctx.fill();
  } else if (i === 1) {
    // Old Bo: flat cap, white side hair and a long white beard
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.46, cy - r * 0.05, r * 0.12, r * 0.3, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + r * 0.46, cy - r * 0.05, r * 0.12, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.4, cy + r * 0.28);
    ctx.quadraticCurveTo(cx, cy + r * 1.0, cx + r * 0.4, cy + r * 0.28);
    ctx.quadraticCurveTo(cx, cy + r * 0.55, cx - r * 0.4, cy + r * 0.28);
    ctx.fill();
    ctx.fillStyle = '#37506b';
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.42, r * 0.5, r * 0.2, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(cx - r * 0.58, cy - r * 0.44, r * 1.16, r * 0.09);
  } else {
    // Vesper: long violet hair, gold tiara with a gem, beauty mark
    ctx.fillStyle = '#4b2a85';
    ctx.beginPath();
    ctx.ellipse(cx - r * 0.5, cy + r * 0.15, r * 0.16, r * 0.62, 0.12, 0, Math.PI * 2);
    ctx.ellipse(cx + r * 0.5, cy + r * 0.15, r * 0.16, r * 0.62, -0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, cy - r * 0.32, r * 0.5, r * 0.26, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd76e';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.3, cy - r * 0.52);
    ctx.lineTo(cx - r * 0.18, cy - r * 0.74);
    ctx.lineTo(cx - r * 0.06, cy - r * 0.55);
    ctx.lineTo(cx, cy - r * 0.8);
    ctx.lineTo(cx + r * 0.06, cy - r * 0.55);
    ctx.lineTo(cx + r * 0.18, cy - r * 0.74);
    ctx.lineTo(cx + r * 0.3, cy - r * 0.52);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff5470';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.58, r * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a1408';
    ctx.beginPath();
    ctx.arc(cx + r * 0.3, cy + r * 0.3, r * 0.045, 0, Math.PI * 2);
    ctx.fill();
  }
  // eyes and mouth
  ctx.fillStyle = '#2a1408';
  const eyeY = cy + r * 0.02;
  ctx.beginPath();
  ctx.arc(cx - r * 0.18, eyeY, r * 0.055, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.18, eyeY, r * 0.055, 0, Math.PI * 2);
  ctx.fill();
  if (i === 2) {
    ctx.strokeStyle = '#2a1408';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.26, eyeY - r * 0.06);
    ctx.lineTo(cx - r * 0.3, eyeY - r * 0.13);
    ctx.moveTo(cx + r * 0.26, eyeY - r * 0.06);
    ctx.lineTo(cx + r * 0.3, eyeY - r * 0.13);
    ctx.stroke();
  }
  if (i === 1) {
    ctx.strokeStyle = '#f4f1e8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.28, eyeY - r * 0.14);
    ctx.lineTo(cx - r * 0.08, eyeY - r * 0.12);
    ctx.moveTo(cx + r * 0.08, eyeY - r * 0.12);
    ctx.lineTo(cx + r * 0.28, eyeY - r * 0.14);
    ctx.stroke();
  }
  ctx.strokeStyle = i === 2 ? '#c22e52' : '#8a4a2b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (i === 1) ctx.arc(cx, cy + r * 0.3, r * 0.13, 0.2 * Math.PI, 0.8 * Math.PI);
  else ctx.arc(cx, cy + r * 0.2, r * 0.14, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = `hsl(${rival.hue} 85% 68%)`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

const RIVAL_QUOTES = [
  ['“Fresh oil, fair prices —', 'now duel me, friend!”'],
  ['“Forty years I’ve lit', 'this whole street.”'],
  ['“The night parade bows', 'to my flame.”'],
];

export function drawTitle(ctx, progress, t) {
  paintNightMarket(ctx, W, H, t);
  drawContentBand(ctx, `WINS ${progress.wins} · LOSSES ${progress.losses}`);
  bigText(ctx, 'LANTERN DUEL', W / 2, 168, 92, '#ffd76e');
  bigText(ctx, 'Light your sprites. Snuff the rival tower.', W / 2, 212, 27, '#fff3d6');
  bigText(ctx, '24 CARDS · 3 RIVALS · ARENA + DAILY SEED', W / 2, 258, 30, '#9fe8c9');
  // rivals row: portrait, a line of theirs, tower and arena status
  RIVALS.forEach((rival, i) => {
    const x = 250 + i * 270;
    const y = 276;
    panel(ctx, x, y, 240, 104, 0.85);
    const beaten = progress.arena[rival.id] === 'won';
    const lost = progress.arena[rival.id] === 'lost';
    drawRivalPortrait(ctx, rival, i, x + 46, y + 52, 34);
    bigText(ctx, ['MIMI', 'OLD BO', 'VESPER'][i], x + 152, y + 30, 20, '#fff6dd');
    ctx.font = 'italic 12.5px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd9ec';
    ctx.fillText(RIVAL_QUOTES[i][0], x + 152, y + 52);
    ctx.fillText(RIVAL_QUOTES[i][1], x + 152, y + 68);
    bigText(ctx, `Tower ${rival.tower} · ${beaten ? '★ BEATEN' : lost ? '✕ REMATCH' : 'NOT FACED'}`, x + 152, y + 92, 15, beaten ? '#9fe8c9' : lost ? '#ff9db0' : '#b8a6d9');
  });
  for (const btn of LAYOUT.titleButtons) {
    ctx.fillStyle = 'rgba(255,181,46,0.92)';
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#7a4a00';
    ctx.lineWidth = 3;
    ctx.stroke();
    bigText(ctx, btn.label, btn.x + btn.w / 2, btn.y + 38, 24, '#3a2200');
  }
  bigText(ctx, 'Click a mode · Enter = Quick Duel · G = Gallery · M = Mute', W / 2, 700, 18, '#ffe9c9');
  bigText(ctx, 'Best-of-3 arena: beat all three rivals to light the whole street.', W / 2, 730, 17, 'rgba(255,233,201,0.8)');
}

export function drawGallery(ctx, t) {
  paintNightMarket(ctx, W, H, t);
  ctx.fillStyle = 'rgba(18,8,30,0.82)';
  ctx.fillRect(0, 58, W, H - 58);
  drawContentBand(ctx, 'CARD GALLERY');
  bigText(ctx, 'ALL 24 CARDS OF THE FESTIVAL SET', W / 2, 104, 34, '#ffd76e');
  const cols = 8;
  const cw = 146;
  const ch = 168;
  CARDS.forEach((card, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const x = 44 + col * (cw + 8);
    const y = 122 + row * (ch + 14);
    drawCard(ctx, card, { x, y, w: cw, h: ch }, { t });
  });
  bigText(ctx, 'Keywords: IGNITE · SHIELD · CHAIN · GUARD · SWIFT — Esc or click to return', W / 2, 772, 18, '#9fe8c9');
}

export function drawResult(ctx, battle, result, progress, t) {
  paintNightMarket(ctx, W, H, t);
  drawContentBand(ctx, result.won ? 'VICTORY' : 'DEFEAT');
  panel(ctx, 290, 120, 700, 480, 0.9);
  if (result.won) {
    bigText(ctx, '★ VICTORY ★', W / 2, 210, 64, '#ffd76e');
    bigText(ctx, `You snuffed ${battle.rival.name}'s tower!`, W / 2, 252, 24, '#fff3d6');
  } else {
    bigText(ctx, 'YOUR TOWER WENT DARK', W / 2, 210, 52, '#ff9db0');
    bigText(ctx, `${battle.rival.name} keeps the street tonight.`, W / 2, 252, 24, '#fff3d6');
  }
  // grade medallion
  ctx.fillStyle = result.grade === 'S' ? '#ffd76e' : result.grade === 'A' ? '#9fe8c9' : '#e8ddff';
  ctx.beginPath();
  ctx.arc(W / 2, 340, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 4;
  ctx.stroke();
  bigText(ctx, result.grade, W / 2, 360, 56, '#3a2200');
  bigText(ctx, 'GRADE', W / 2, 412, 16, '#ffd9a0');
  const lines = [
    `Turns played: ${result.turns}`,
    `Cards you played: ${result.cardsPlayed}`,
    `Your tower left: ${result.towerLeft} · Rival tower left: ${result.rivalTowerLeft}`,
    `Arena record: ${progress.wins} wins · ${progress.losses} losses`,
  ];
  lines.forEach((line, i) => bigText(ctx, line, W / 2, 452 + i * 32, 21, '#fff6dd'));
  ctx.fillStyle = '#ffb52e';
  roundRect(ctx, 440, 620, 400, 56, 14);
  ctx.fill();
  ctx.strokeStyle = '#7a4a00';
  ctx.lineWidth = 3;
  ctx.stroke();
  bigText(ctx, 'BACK TO THE STREET (Enter)', W / 2, 657, 22, '#3a2200');
}

export { KEYWORD_TEXT };
