// Lantern Duel battle engine: turns, oil, combat, keywords and the rival AI.
// Pure state machine — the renderer reads it, the input layer drives it,
// and the screenshot staging reaches its poses by calling these same moves.

import { CARD_BY_ID, buildDeck } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function seedFromString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffled(ids, rng) {
  const deck = [...ids];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

let spriteSeq = 0;

function makeSide(name, tower, deckIds, rng) {
  const side = {
    name,
    tower,
    towerMax: tower,
    deck: shuffled(deckIds, rng),
    hand: [],
    board: [],
    oil: 0,
    oilMax: 0,
    cardsPlayed: 0,
  };
  for (let i = 0; i < 4; i++) drawCard(side);
  return side;
}

export function drawCard(side) {
  if (side.deck.length === 0) return null;
  const id = side.deck.pop();
  if (side.hand.length < 7) side.hand.push(id);
  return id;
}

export function startBattle({ rival, seed, mode }) {
  const rng = makeRng(seed);
  const player = makeSide('You', 20, buildDeck(0), rng);
  const foe = makeSide(rival.name, rival.tower, buildDeck(rival.tier), rng);
  const battle = {
    mode,
    rival,
    seed,
    rng,
    player,
    foe,
    turn: 1,
    active: 'player',
    over: false,
    winner: null,
    intent: null,
    log: [`The duel with ${rival.name} begins — light their tower out!`],
    events: [],
  };
  beginTurn(battle, 'player');
  refreshIntent(battle);
  return battle;
}

export function sideOf(battle, who) {
  return who === 'player' ? battle.player : battle.foe;
}

export function other(who) {
  return who === 'player' ? 'foe' : 'player';
}

function beginTurn(battle, who) {
  const side = sideOf(battle, who);
  side.oilMax = Math.min(6, side.oilMax + 1);
  side.oil = side.oilMax;
  for (const sprite of side.board) sprite.ready = true;
  if (battle.turn > 1 || who === 'foe') drawCard(side);
  refreshIntent(battle);
}

export function endTurn(battle) {
  if (battle.over) return;
  battle.active = other(battle.active);
  if (battle.active === 'player') battle.turn += 1;
  beginTurn(battle, battle.active);
  pushEvent(battle, { type: 'turn', who: battle.active });
}

function pushEvent(battle, event) {
  battle.events.push(event);
  if (event.text) battle.log.push(event.text);
  if (battle.log.length > 40) battle.log.shift();
}

export function canAfford(side, card) {
  return side.oil >= card.cost;
}

export function needsTarget(card) {
  return card.kind === 'trick' && card.target !== 'none';
}

export function legalTargets(battle, who, card) {
  const mine = sideOf(battle, who);
  const theirs = sideOf(battle, other(who));
  const targets = [];
  if (card.target === 'ownSprite') {
    mine.board.forEach((s, i) => targets.push({ who, index: i, sprite: s }));
  } else if (card.target === 'enemySprite') {
    theirs.board.forEach((s, i) => targets.push({ who: other(who), index: i, sprite: s }));
  } else if (card.target === 'any') {
    mine.board.forEach((s, i) => targets.push({ who, index: i, sprite: s }));
    theirs.board.forEach((s, i) => targets.push({ who: other(who), index: i, sprite: s }));
    targets.push({ who, tower: true });
    targets.push({ who: other(who), tower: true });
  }
  return targets;
}

export function playCard(battle, who, handIndex, target = null) {
  const side = sideOf(battle, who);
  const foeSide = sideOf(battle, other(who));
  const cardId = side.hand[handIndex];
  if (!cardId) return { ok: false, why: 'no card' };
  const card = CARD_BY_ID[cardId];
  if (!canAfford(side, card)) return { ok: false, why: 'not enough oil' };
  if (card.kind === 'sprite' && side.board.length >= 3) return { ok: false, why: 'board full' };
  if (needsTarget(card) && !target) return { ok: false, why: 'needs target' };

  side.hand.splice(handIndex, 1);
  side.oil -= card.cost;
  side.cardsPlayed += 1;

  if (card.kind === 'sprite') {
    const sprite = {
      uid: ++spriteSeq,
      cardId: card.id,
      name: card.name,
      atk: card.atk,
      hp: card.hp,
      hpMax: card.hp,
      kw: [...card.kw],
      shield: card.kw.includes('shield'),
      ready: card.kw.includes('swift'),
      justLit: true,
    };
    side.board.push(sprite);
    pushEvent(battle, { type: 'play', who, cardId: card.id, text: `${side.name} lit ${card.name}!` });
    if (card.kw.includes('chain')) {
      drawCard(side);
      pushEvent(battle, { type: 'chain', who, text: `${card.name} chained a new card into hand.` });
    }
    if (card.kw.includes('ignite') && foeSide.board.length > 0) {
      const victim = foeSide.board[Math.floor(battle.rng() * foeSide.board.length)];
      damageSprite(battle, other(who), victim, 1, card.name);
    }
  } else {
    applyTrick(battle, who, card, target);
  }
  sweepDead(battle);
  checkWin(battle);
  refreshIntent(battle);
  return { ok: true };
}

function applyTrick(battle, who, card, target) {
  const side = sideOf(battle, who);
  const foeSide = sideOf(battle, other(who));
  const say = (text) => pushEvent(battle, { type: 'trick', who, cardId: card.id, text });
  switch (card.id) {
    case 'lamp-oil':
      side.oil += 2;
      say(`${side.name} poured Lamp Oil — +2 oil!`);
      break;
    case 'matchstick':
      say(`${side.name} struck a Matchstick!`);
      damageTarget(battle, who, target, 2, 'Matchstick');
      break;
    case 'sky-lantern':
      say(`${side.name} released a Sky Lantern!`);
      damageTarget(battle, who, target, 5, 'Sky Lantern');
      break;
    case 'gust-of-wind': {
      const sprite = foeSide.board[target.index];
      foeSide.board.splice(target.index, 1);
      if (foeSide.hand.length < 7) foeSide.hand.push(sprite.cardId);
      say(`A Gust of Wind blew ${sprite.name} back to hand!`);
      break;
    }
    case 'snuff': {
      const sprite = foeSide.board[target.index];
      sprite.atk = Math.max(0, sprite.atk - 2);
      say(`Snuff dimmed ${sprite.name} to ${sprite.atk} flame.`);
      break;
    }
    case 'paper-shield': {
      const sprite = side.board[target.index];
      sprite.shield = true;
      if (!sprite.kw.includes('shield')) sprite.kw.push('shield');
      say(`Paper Shield wrapped ${sprite.name}.`);
      break;
    }
    case 'brighten': {
      const sprite = side.board[target.index];
      sprite.atk += 2;
      sprite.hp += 2;
      sprite.hpMax += 2;
      say(`Brighten made ${sprite.name} blaze ${sprite.atk}/${sprite.hp}!`);
      break;
    }
    case 'scissors': {
      const sprite = foeSide.board[target.index];
      if (sprite.hp <= 3) {
        damageSprite(battle, other(who), sprite, 99, 'Scissors');
        say(`Scissors cut ${sprite.name} clean away!`);
      } else {
        damageSprite(battle, other(who), sprite, 1, 'Scissors');
        say(`Scissors nicked ${sprite.name} for 1.`);
      }
      break;
    }
    case 'festival-feast':
      drawCard(side);
      drawCard(side);
      say(`${side.name} shared a Festival Feast — drew 2 cards.`);
      break;
    case 'firework':
      say(`${side.name} set off a Firework over the enemy row!`);
      for (const sprite of [...foeSide.board]) damageSprite(battle, other(who), sprite, 1, 'Firework');
      break;
    case 'relight':
      side.tower = Math.min(side.towerMax, side.tower + 4);
      drawCard(side);
      say(`${side.name} relit their tower (+4) and drew a card.`);
      break;
    case 'grand-illumination':
      for (const sprite of side.board) sprite.atk += 1;
      drawCard(side);
      say(`Grand Illumination — every friendly flame rose!`);
      break;
    default:
      say(`${side.name} played ${card.name}.`);
  }
}

function damageTarget(battle, who, target, amount, sourceName) {
  if (!target) return;
  const targetSide = sideOf(battle, target.who);
  if (target.tower) {
    targetSide.tower -= amount;
    pushEvent(battle, { type: 'towerDamage', who: target.who, amount, text: `${sourceName} scorched the tower for ${amount}!` });
  } else {
    const sprite = targetSide.board[target.index];
    if (sprite) damageSprite(battle, target.who, sprite, amount, sourceName);
  }
}

export function damageSprite(battle, ownerWho, sprite, amount, sourceName) {
  if (sprite.shield && amount > 0) {
    sprite.shield = false;
    pushEvent(battle, { type: 'shieldPop', who: ownerWho, uid: sprite.uid, text: `${sprite.name}'s shield soaked the hit!` });
    return;
  }
  sprite.hp -= amount;
  pushEvent(battle, { type: 'damage', who: ownerWho, uid: sprite.uid, amount, text: `${sourceName} hit ${sprite.name} for ${amount}.` });
}

function sweepDead(battle) {
  for (const who of ['player', 'foe']) {
    const side = sideOf(battle, who);
    const dead = side.board.filter((s) => s.hp <= 0);
    for (const sprite of dead) {
      pushEvent(battle, { type: 'death', who, uid: sprite.uid, text: `${sprite.name} went dark.` });
    }
    side.board = side.board.filter((s) => s.hp > 0);
  }
}

function checkWin(battle) {
  if (battle.foe.tower <= 0) {
    battle.over = true;
    battle.winner = 'player';
    pushEvent(battle, { type: 'win', who: 'player', text: 'The rival tower went dark — you win the duel!' });
  } else if (battle.player.tower <= 0) {
    battle.over = true;
    battle.winner = 'foe';
    pushEvent(battle, { type: 'win', who: 'foe', text: 'Your tower went dark — the rival wins.' });
  }
}

export function attackTargets(battle, who) {
  const theirs = sideOf(battle, other(who));
  const guards = theirs.board.filter((s) => s.kw.includes('guard'));
  const targets = [];
  const pool = guards.length > 0 ? guards : theirs.board;
  for (const sprite of pool) targets.push({ who: other(who), index: theirs.board.indexOf(sprite), sprite });
  if (guards.length === 0) targets.push({ who: other(who), tower: true });
  return targets;
}

export function attack(battle, who, attackerIndex, target) {
  const side = sideOf(battle, who);
  const foeSide = sideOf(battle, other(who));
  const attacker = side.board[attackerIndex];
  if (!attacker || !attacker.ready || battle.over) return { ok: false };
  if (!target.tower && !foeSide.board[target.index]) return { ok: false };
  attacker.ready = false;
  if (target.tower) {
    foeSide.tower -= attacker.atk;
    pushEvent(battle, {
      type: 'attack', who, uid: attacker.uid, tower: true, amount: attacker.atk,
      text: `${attacker.name} flared at the tower for ${attacker.atk}!`,
    });
  } else {
    const defender = foeSide.board[target.index];
    if (!defender) return { ok: false };
    pushEvent(battle, {
      type: 'attack', who, uid: attacker.uid, targetUid: defender.uid, amount: attacker.atk,
      text: `${attacker.name} clashed with ${defender.name}!`,
    });
    damageSprite(battle, other(who), defender, attacker.atk, attacker.name);
    // The defender strikes back with its flame even as it falls.
    damageSprite(battle, who, attacker, defender.atk, defender.name);
  }
  sweepDead(battle);
  checkWin(battle);
  refreshIntent(battle);
  return { ok: true };
}

export function gradeResult(battle) {
  const won = battle.winner === 'player';
  const hpLeft = Math.max(0, battle.player.tower);
  let grade = 'C';
  if (won && hpLeft >= 14 && battle.turn <= 9) grade = 'S';
  else if (won && hpLeft >= 8) grade = 'A';
  else if (won) grade = 'B';
  return {
    won,
    grade,
    turns: battle.turn,
    cardsPlayed: battle.player.cardsPlayed,
    towerLeft: hpLeft,
    rivalTowerLeft: Math.max(0, battle.foe.tower),
  };
}

// ---- Rival intent: the foe's planned first attack, telegraphed to the
// player. Computed with the same heuristic core the AI attacks with
// (lethal check, then favourable trades, then the tower), so the banner
// names a real plan: on its turn the rival carries the telegraphed attack
// out first while it is still legal, and the plan is recomputed whenever
// the board changes under it. During the player's turn the projection
// counts every foe sprite as a candidate, because they all refresh at
// the start of the rival's turn; during the rival's turn only sprites
// that have not attacked yet count.
export function computeFoeIntent(battle) {
  const foe = battle.foe;
  const player = battle.player;
  if (battle.over || foe.board.length === 0) return null;
  const candidates = foe.board
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => battle.active !== 'foe' || s.ready);
  if (candidates.length === 0) return null;
  const targets = attackTargets(battle, 'foe');
  const towerTarget = targets.find((t) => t.tower);
  const totalFlame = candidates.reduce((sum, { s }) => sum + s.atk, 0);
  const plan = (cand, target) => ({
    attackerUid: cand.s.uid,
    attackerName: cand.s.name,
    targetTower: Boolean(target.tower),
    targetUid: target.tower ? null : target.sprite.uid,
    targetName: target.tower ? 'YOUR TOWER' : target.sprite.name,
    damage: cand.s.atk,
  });
  // Lethal: everything goes at the tower, starting with the first sprite.
  if (towerTarget && totalFlame >= player.tower) return plan(candidates[0], towerTarget);
  // Favourable trade: kill a sprite and live, or remove a bigger threat.
  for (const cand of candidates) {
    for (const t of targets) {
      if (t.tower) continue;
      const def = t.sprite;
      const kills = cand.s.atk >= def.hp && !def.shield;
      const lives = def.atk < cand.s.hp || cand.s.shield;
      if (kills && (lives || def.atk >= cand.s.atk + 2 || battle.rival.skill >= 1)) return plan(cand, t);
    }
  }
  if (towerTarget) return plan(candidates[0], towerTarget);
  const t = targets[0];
  return t ? plan(candidates[0], t) : null;
}

export function refreshIntent(battle) {
  battle.intent = computeFoeIntent(battle);
  return battle.intent;
}

// Turn the telegraphed plan back into a concrete attack, or null when the
// board has moved on (attacker gone or spent, target gone, a Guard now
// stands in the way) — then the AI falls back to picking afresh.
function intentAttack(battle) {
  const intent = battle.intent;
  if (!intent) return null;
  const attackerIndex = battle.foe.board.findIndex((s) => s.uid === intent.attackerUid);
  if (attackerIndex < 0 || !battle.foe.board[attackerIndex].ready) return null;
  const targets = attackTargets(battle, 'foe');
  const target = intent.targetTower
    ? targets.find((t) => t.tower)
    : targets.find((t) => !t.tower && t.sprite.uid === intent.targetUid);
  return target ? { attackerIndex, target } : null;
}

// ---- Rival AI: play the best affordable cards, trade well, take lethal ----
export function aiTakeTurn(battle) {
  const foe = battle.foe;
  const skill = battle.rival.skill;
  const rng = battle.rng;
  let guard = 0;
  while (!battle.over && guard++ < 12) {
    const move = aiPickPlay(battle, skill, rng);
    if (!move) break;
    playCard(battle, 'foe', move.handIndex, move.target);
  }
  // Honour the telegraphed intent: the planned attack goes first while it
  // is still legal; playCard has already recomputed the plan if the play
  // phase changed the board under it.
  if (!battle.over) {
    const planned = intentAttack(battle);
    if (planned) attack(battle, 'foe', planned.attackerIndex, planned.target);
  }
  guard = 0;
  while (!battle.over && guard++ < 6) {
    const atk = aiPickAttack(battle, skill, rng);
    if (!atk) break;
    attack(battle, 'foe', atk.attackerIndex, atk.target);
  }
}

function aiPickPlay(battle, skill, rng) {
  const foe = battle.foe;
  const player = battle.player;
  const playable = foe.hand
    .map((id, i) => ({ card: CARD_BY_ID[id], i }))
    .filter(({ card }) => canAfford(foe, card));
  if (playable.length === 0) return null;
  // Lethal burn first.
  for (const { card, i } of playable) {
    if ((card.id === 'matchstick' && player.tower <= 2) || (card.id === 'sky-lantern' && player.tower <= 5)) {
      return { handIndex: i, target: { who: 'player', tower: true } };
    }
  }
  // Sprites before tricks; biggest first when skilled.
  const sprites = playable.filter(({ card }) => card.kind === 'sprite' && foe.board.length < 3);
  if (sprites.length > 0) {
    sprites.sort((a, b) => b.card.cost - a.card.cost);
    const pick = skill < 1 && rng() > skill ? sprites[Math.floor(rng() * sprites.length)] : sprites[0];
    return { handIndex: pick.i, target: null };
  }
  for (const { card, i } of playable) {
    if (card.kind !== 'trick') continue;
    const target = aiTrickTarget(battle, card);
    if (target !== undefined) return { handIndex: i, target };
  }
  return null;
}

function aiTrickTarget(battle, card) {
  const foe = battle.foe;
  const player = battle.player;
  const strongest = (board) => board.reduce((best, s, idx) => (best === null || s.atk > board[best].atk ? idx : best), null);
  switch (card.id) {
    case 'lamp-oil':
      return foe.hand.some((id) => CARD_BY_ID[id].cost > foe.oil && CARD_BY_ID[id].cost <= foe.oil + 2) ? null : undefined;
    case 'festival-feast':
    case 'relight':
      return card.id === 'relight' && foe.tower > foe.towerMax - 2 ? undefined : null;
    case 'firework':
      return player.board.length >= 2 ? null : undefined;
    case 'grand-illumination':
      return foe.board.length >= 1 ? null : undefined;
    case 'matchstick':
    case 'sky-lantern': {
      const dmg = card.id === 'matchstick' ? 2 : 5;
      const killable = player.board.findIndex((s) => s.hp <= dmg && !s.shield);
      if (killable >= 0) return { who: 'player', index: killable };
      return player.board.length === 0 ? { who: 'player', tower: true } : undefined;
    }
    case 'gust-of-wind':
    case 'snuff': {
      const idx = strongest(player.board);
      return idx === null ? undefined : { who: 'player', index: idx };
    }
    case 'scissors': {
      const idx = player.board.findIndex((s) => s.hp <= 3);
      return idx >= 0 ? { who: 'player', index: idx } : undefined;
    }
    case 'paper-shield':
    case 'brighten': {
      const idx = strongest(foe.board);
      return idx === null ? undefined : { who: 'foe', index: idx };
    }
    default:
      return undefined;
  }
}

function aiPickAttack(battle, skill, rng) {
  const foe = battle.foe;
  const player = battle.player;
  const ready = foe.board.map((s, i) => ({ s, i })).filter(({ s }) => s.ready);
  if (ready.length === 0) return null;
  const targets = attackTargets(battle, 'foe');
  // Lethal: send everything at the tower when it ends the duel.
  const totalFlame = ready.reduce((sum, { s }) => sum + s.atk, 0);
  const towerTarget = targets.find((t) => t.tower);
  if (towerTarget && totalFlame >= player.tower) {
    return { attackerIndex: ready[0].i, target: towerTarget };
  }
  for (const { s, i } of ready) {
    // Favorable trade: kill a sprite and live, or remove a bigger threat.
    for (const t of targets) {
      if (t.tower) continue;
      const def = t.sprite;
      const kills = s.atk >= def.hp && !def.shield;
      const lives = def.atk < s.hp || s.shield;
      if (kills && (lives || def.atk >= s.atk + 2 || skill >= 1)) return { attackerIndex: i, target: t };
    }
  }
  if (towerTarget) {
    const pick = skill < 1 && rng() > skill ? ready[Math.floor(rng() * ready.length)] : ready[0];
    return { attackerIndex: pick.i, target: towerTarget };
  }
  const t = targets[0];
  return t ? { attackerIndex: ready[0].i, target: t } : null;
}
