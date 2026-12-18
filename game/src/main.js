// Lantern Duel entry point: screens, input, arena/daily flow, rival pacing
// and the ?shot= staging used for the entry's screenshots.

import {
  startBattle, playCard, attack, endTurn, aiTakeTurn, gradeResult,
  legalTargets, attackTargets, seedFromString,
} from './engine.js';
import { CARD_BY_ID, RIVALS } from './cards.js';
import {
  W, H, LAYOUT, handCardRect, boardSpriteRect,
  drawBattle, drawTitle, drawGallery, drawResult,
} from './render.js';
import { stagePlayShot, stageClearShot, stageTitleProgress } from './shots.js';
import {
  playCardSound, attackSound, igniteSound, shieldSound, turnSound,
  victorySound, defeatSound, setMuted, isMuted,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

let screen = 'title';
let battle = null;
let result = null;
let series = null; // { rival, wins, losses } during an arena best-of-3
let busy = false;

const ui = {
  selectedCard: -1,
  selectedAttacker: -1,
  hoverCard: -1,
  targets: [],
  prompt: '',
  narrative: '',
  floaters: [],
  arrow: null,
  attackAnim: null,
};

function loadProgress() {
  try {
    const raw = localStorage.getItem('lantern-duel-progress');
    if (raw) return JSON.parse(raw);
  } catch { /* storage unavailable: play without saving */ }
  return { wins: 0, losses: 0, arena: {} };
}

let progress = loadProgress();

function saveProgress() {
  try {
    localStorage.setItem('lantern-duel-progress', JSON.stringify(progress));
  } catch { /* ignore */ }
}

function resetUi() {
  ui.selectedCard = -1;
  ui.selectedAttacker = -1;
  ui.targets = [];
  ui.prompt = '';
  ui.arrow = null;
  ui.attackAnim = null;
}

function spriteCenter(who, uid) {
  const side = who === 'player' ? battle.player : battle.foe;
  const idx = side.board.findIndex((s) => s.uid === uid);
  if (idx >= 0) {
    const r = boardSpriteRect(who, idx, side.board.length);
    return { x: r.x + r.w / 2, y: r.y + 60 };
  }
  return { x: W / 2, y: who === 'player' ? LAYOUT.playerBoardY + 60 : LAYOUT.foeBoardY + 60 };
}

function towerCenter(who) {
  const r = who === 'player' ? LAYOUT.playerTower : LAYOUT.foeTower;
  return { x: r.x + r.w / 2, y: r.y + 60 };
}

function addFloater(text, pos, color, size = 34) {
  ui.floaters.push({ text, x: pos.x, y: pos.y, color, size, born: performance.now() });
  if (ui.floaters.length > 12) ui.floaters.shift();
}

function soundFor(event) {
  if (event.type === 'play') playCardSound();
  else if (event.type === 'attack') attackSound();
  else if (event.type === 'damage' || event.type === 'towerDamage') igniteSound();
  else if (event.type === 'shieldPop') shieldSound();
  else if (event.type === 'trick') playCardSound();
  else if (event.type === 'turn') turnSound();
}

function floaterFor(event) {
  if (event.type === 'damage') addFloater(`-${event.amount}`, spriteCenter(event.who, event.uid), '#ff9d5c');
  else if (event.type === 'towerDamage') addFloater(`-${event.amount}`, towerCenter(event.who), '#ff5470', 40);
  else if (event.type === 'attack' && event.tower) addFloater(`-${event.amount}`, towerCenter(event.who === 'player' ? 'foe' : 'player'), '#ff5470', 40);
  else if (event.type === 'death') addFloater('✦', spriteCenter(event.who, event.uid), '#b8a6d9', 30);
  else if (event.type === 'shieldPop') addFloater('SHIELD!', spriteCenter(event.who, event.uid), '#9fe8c9', 24);
}

// Reveal a batch of engine events one by one: narrative line, floater, sound.
function revealEvents(events, done) {
  if (events.length === 0) {
    busy = false;
    if (done) done();
    return;
  }
  busy = true;
  let i = 0;
  const step = () => {
    if (i >= events.length) {
      busy = false;
      ui.narrative = '';
      if (done) done();
      return;
    }
    const event = events[i++];
    if (event.text) ui.narrative = event.text;
    soundFor(event);
    floaterFor(event);
    setTimeout(step, event.type === 'attack' ? 420 : 300);
  };
  step();
}

function drainEvents() {
  const events = battle.events.splice(0, battle.events.length);
  return events;
}

function afterAction() {
  revealEvents(drainEvents(), () => {
    if (battle.over) finishBattle();
  });
}

function finishBattle() {
  result = gradeResult(battle);
  if (result.won) {
    progress.wins += 1;
    victorySound();
  } else {
    progress.losses += 1;
    defeatSound();
  }
  if (series) {
    if (result.won) series.wins += 1;
    else series.losses += 1;
    if (series.wins >= 2) progress.arena[series.rival.id] = 'won';
    else if (series.losses >= 2) progress.arena[series.rival.id] = 'lost';
  }
  saveProgress();
  screen = 'result';
}

function beginBattle(rival, mode, seed) {
  battle = startBattle({ rival, seed, mode });
  result = null;
  resetUi();
  ui.floaters = [];
  screen = 'battle';
  drainEvents();
  ui.prompt = 'Click a card to play it. Click a READY sprite, then a target.';
}

function startQuick() {
  series = null;
  const rival = RIVALS[Math.floor(Math.random() * RIVALS.length)];
  beginBattle(rival, 'quick', (Math.random() * 1e9) | 0);
}

function startArena() {
  const next = RIVALS.find((r) => progress.arena[r.id] !== 'won') || RIVALS[2];
  series = { rival: next, wins: 0, losses: 0 };
  beginBattle(next, 'arena', (Math.random() * 1e9) | 0);
}

function startDaily() {
  series = null;
  const today = new Date();
  const stamp = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`;
  const seed = seedFromString(`lantern-duel-${stamp}`);
  const rival = RIVALS[seed % RIVALS.length];
  beginBattle(rival, 'daily', seed);
  ui.prompt = `Daily seed ${stamp} — same deal for everyone today.`;
}

function nextInSeries() {
  if (series && series.wins < 2 && series.losses < 2) {
    beginBattle(series.rival, 'arena', (Math.random() * 1e9) | 0);
    ui.prompt = `Arena series vs ${series.rival.name}: ${series.wins}–${series.losses}. First to 2.`;
  } else {
    series = null;
    screen = 'title';
  }
}

function playerEndTurn() {
  if (busy || !battle || battle.over || battle.active !== 'player') return;
  resetUi();
  endTurn(battle);
  drainEvents();
  busy = true;
  ui.prompt = `${battle.rival.name} is thinking…`;
  setTimeout(() => {
    aiTakeTurn(battle);
    const events = drainEvents();
    revealEvents(events, () => {
      if (battle.over) {
        finishBattle();
        return;
      }
      endTurn(battle);
      drainEvents();
      turnSound();
      ui.prompt = 'Your turn — oil refilled.';
    });
  }, 500);
}

function tryPlayCard(handIndex) {
  if (busy || battle.active !== 'player' || battle.over) return;
  const card = CARD_BY_ID[battle.player.hand[handIndex]];
  if (!card) return;
  if (card.cost > battle.player.oil) {
    ui.prompt = `Not enough oil for ${card.name} (needs ${card.cost}).`;
    return;
  }
  if (card.kind === 'sprite') {
    if (battle.player.board.length >= 3) {
      ui.prompt = 'Your row is full — 3 sprites maximum.';
      return;
    }
    const res = playCard(battle, 'player', handIndex);
    if (res.ok) {
      resetUi();
      afterAction();
    }
    return;
  }
  if (card.target === 'none') {
    const res = playCard(battle, 'player', handIndex);
    if (res.ok) {
      resetUi();
      afterAction();
    }
    return;
  }
  const targets = legalTargets(battle, 'player', card);
  if (targets.length === 0) {
    ui.prompt = `${card.name} has no legal target right now.`;
    return;
  }
  ui.selectedCard = handIndex;
  ui.selectedAttacker = -1;
  ui.targets = targets;
  ui.prompt = `Choose a target for ${card.name} (Esc cancels).`;
}

function resolveTarget(target) {
  if (ui.selectedCard >= 0) {
    const res = playCard(battle, 'player', ui.selectedCard, target);
    if (res.ok) {
      resetUi();
      afterAction();
    }
    return;
  }
  if (ui.selectedAttacker >= 0) {
    const attacker = battle.player.board[ui.selectedAttacker];
    const from = boardSpriteRect('player', ui.selectedAttacker, battle.player.board.length);
    let to;
    if (target.tower) {
      const tr = LAYOUT.foeTower;
      to = { x: tr.x + tr.w / 2, y: tr.y + 60 };
    } else {
      const tr = boardSpriteRect('foe', target.index, battle.foe.board.length);
      to = { x: tr.x + tr.w / 2, y: tr.y + 60 };
    }
    ui.arrow = { x0: from.x + from.w / 2, y0: from.y + 30, x1: to.x, y1: to.y };
    ui.attackAnim = { uid: attacker.uid, dx: 0, dy: -26 };
    const idx = ui.selectedAttacker;
    resetUi();
    ui.arrow = { x0: from.x + from.w / 2, y0: from.y + 30, x1: to.x, y1: to.y };
    ui.attackAnim = { uid: attacker.uid, dx: 0, dy: -26 };
    attack(battle, 'player', idx, target);
    afterAction();
    setTimeout(() => {
      ui.arrow = null;
      ui.attackAnim = null;
    }, 650);
  }
}

function pickTargetAt(x, y) {
  for (const target of ui.targets) {
    if (target.tower) {
      const r = target.who === 'player' ? LAYOUT.playerTower : LAYOUT.foeTower;
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return target;
    } else {
      const side = target.who === 'player' ? battle.player : battle.foe;
      const r = boardSpriteRect(target.who, target.index, side.board.length);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return target;
    }
  }
  return null;
}

function inside(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function onClick(x, y) {
  if (screen === 'title') {
    for (const btn of LAYOUT.titleButtons) {
      if (!inside(x, y, btn)) continue;
      if (btn.id === 'quick') startQuick();
      else if (btn.id === 'arena') startArena();
      else if (btn.id === 'daily') startDaily();
      else if (btn.id === 'gallery') screen = 'gallery';
      return;
    }
    return;
  }
  if (screen === 'gallery') {
    screen = 'title';
    return;
  }
  if (screen === 'result') {
    if (inside(x, y, { x: 440, y: 620, w: 400, h: 56 })) nextInSeries();
    return;
  }
  if (screen !== 'battle' || busy || !battle) return;

  if (ui.targets.length > 0) {
    const target = pickTargetAt(x, y);
    if (target) {
      resolveTarget(target);
      return;
    }
    resetUi();
    ui.prompt = 'Cancelled.';
    return;
  }
  if (inside(x, y, LAYOUT.endTurn)) {
    playerEndTurn();
    return;
  }
  // hand cards
  for (let i = 0; i < battle.player.hand.length; i++) {
    if (inside(x, y, handCardRect(i, battle.player.hand.length))) {
      tryPlayCard(i);
      return;
    }
  }
  // own sprites: select attacker
  for (let i = 0; i < battle.player.board.length; i++) {
    const r = boardSpriteRect('player', i, battle.player.board.length);
    if (!inside(x, y, r)) continue;
    const sprite = battle.player.board[i];
    if (!sprite.ready) {
      ui.prompt = `${sprite.name} is resting — it can attack next turn.`;
      return;
    }
    ui.selectedAttacker = i;
    ui.selectedCard = -1;
    ui.targets = attackTargets(battle, 'player');
    ui.prompt = `${sprite.name} ready — click an enemy sprite or the rival tower.`;
    return;
  }
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  onClick(x, y);
});

canvas.addEventListener('mousemove', (e) => {
  if (screen !== 'battle' || !battle) return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  ui.hoverCard = -1;
  for (let i = 0; i < battle.player.hand.length; i++) {
    if (inside(x, y, handCardRect(i, battle.player.hand.length))) ui.hoverCard = i;
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    setMuted(!isMuted());
    return;
  }
  if (screen === 'title') {
    if (e.key === 'Enter') startQuick();
    else if (e.key === 'a' || e.key === 'A') startArena();
    else if (e.key === 'd' || e.key === 'D') startDaily();
    else if (e.key === 'g' || e.key === 'G') screen = 'gallery';
    return;
  }
  if (screen === 'gallery') {
    if (e.key === 'Escape' || e.key === 'Enter') screen = 'title';
    return;
  }
  if (screen === 'result') {
    if (e.key === 'Enter') nextInSeries();
    return;
  }
  if (screen !== 'battle' || !battle) return;
  if (e.key === 'Escape') {
    resetUi();
    ui.prompt = 'Cancelled.';
  } else if (e.key === ' ') {
    e.preventDefault();
    playerEndTurn();
  } else if (/^[1-7]$/.test(e.key)) {
    const idx = Number(e.key) - 1;
    if (idx < battle.player.hand.length) tryPlayCard(idx);
  } else if (e.key === 'Tab') {
    e.preventDefault();
    const readyIdx = battle.player.board.findIndex((s, i) => s.ready && i > ui.selectedAttacker);
    const idx = readyIdx >= 0 ? readyIdx : battle.player.board.findIndex((s) => s.ready);
    if (idx >= 0) {
      ui.selectedAttacker = idx;
      ui.targets = attackTargets(battle, 'player');
      ui.prompt = `${battle.player.board[idx].name} ready — press Enter to strike the first target.`;
    }
  } else if (e.key === 'Enter' && ui.targets.length > 0) {
    resolveTarget(ui.targets[0]);
  }
});

function frame(t) {
  if (shotMode === 'play') {
    // Hold the clash floaters mid-flight so the capture always catches
    // the damage numbers, whenever the shutter falls.
    ui.floaters.forEach((f, i) => { f.born = t - 280 - i * 160; });
  }
  if (screen === 'title') drawTitle(ctx, progress, t);
  else if (screen === 'gallery') drawGallery(ctx, t);
  else if (screen === 'result' && battle && result) drawResult(ctx, battle, result, progress, t);
  else if (battle) drawBattle(ctx, battle, ui, t);
  requestAnimationFrame(frame);
}

// ---- Screenshot staging (?shot=play|title|cards|clear) ----
if (shotMode === 'play') {
  battle = stagePlayShot();
  screen = 'battle';
  // The Duo has just clashed into the Guard; now the Lantern Knight is
  // selected to strike next, with the rival's intent banner overhead.
  const knight = battle.player.board[0];
  const duoRect = boardSpriteRect('player', 1, battle.player.board.length);
  const wardenRect = boardSpriteRect('foe', 2, battle.foe.board.length);
  const from = boardSpriteRect('player', 0, battle.player.board.length);
  ui.arrow = { x0: from.x + from.w / 2, y0: from.y + 26, x1: wardenRect.x + wardenRect.w / 2, y1: wardenRect.y + 54 };
  ui.attackAnim = { uid: knight.uid, dx: 0, dy: -8 };
  ui.targets = attackTargets(battle, 'player');
  ui.selectedAttacker = 0;
  ui.prompt = 'Lantern Knight ready — strike the Guard, or shield it from the Storm Lamp.';
  ui.floaters.push({ text: '-3', x: wardenRect.x + wardenRect.w / 2 + 40, y: wardenRect.y + 62, color: '#ff9d5c', size: 38, born: performance.now() - 250 });
  ui.floaters.push({ text: '-1', x: duoRect.x + duoRect.w / 2 + 46, y: duoRect.y + 58, color: '#ff9d5c', size: 32, born: performance.now() - 400 });
} else if (shotMode === 'title') {
  progress = stageTitleProgress();
  screen = 'title';
} else if (shotMode === 'cards') {
  screen = 'gallery';
} else if (shotMode === 'clear') {
  const staged = stageClearShot();
  battle = staged.battle;
  result = staged.result;
  progress = { wins: 5, losses: 1, arena: { mimi: 'won', bo: 'won' } };
  screen = 'result';
}

requestAnimationFrame((t) => {
  frame(t);
  if (shotMode) {
    // one more painted frame, then declare the pose ready for capture
    requestAnimationFrame(() => {
      window.__shotReady = true;
    });
  }
});

// Test surface: the smoke script drives the same state the player sees.
window.__game = {
  get screen() { return screen; },
  get battle() { return battle; },
  get busy() { return busy; },
  get ui() { return ui; },
  get progress() { return progress; },
  layout: LAYOUT,
  handCardRect,
  boardSpriteRect,
  startQuick,
  startArena,
  startDaily,
  playerEndTurn,
  tryPlayCard,
  click: onClick,
};
