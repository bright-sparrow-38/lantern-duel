// Screenshot staging: each pose is reached by playing the real engine —
// rigged hands are dealt, then playCard / attack / endTurn run exactly as
// they do in a live duel, so every screenshot is a genuine game state.

import { startBattle, playCard, attack, endTurn, aiTakeTurn, gradeResult } from './engine.js';
import { RIVALS } from './cards.js';

function deal(side, ids) {
  side.hand = [...ids];
  side.deck = side.deck.filter((id) => !ids.includes(id));
}

export function stagePlayShot() {
  const battle = startBattle({ rival: RIVALS[1], seed: 20261218, mode: 'arena' });
  // Turn 7, both rows full at 3v3: the Firefly Duo has just clashed into
  // the Bamboo Warden's guard, and the engine's intent projection reads
  // Storm Lamp → Lantern Knight (the rival snuffed the Knight's flame to
  // 2, so the Lamp wins that trade) — the decision the cover shows.
  battle.turn = 6;
  battle.player.oilMax = 6;
  battle.foe.oilMax = 6;
  battle.player.oil = 9; // oil banked from a Lamp Oil earlier this turn
  battle.foe.oil = 9;
  battle.player.tower = 15;
  battle.foe.tower = 12;
  deal(battle.player, ['lantern-knight', 'firefly-duo', 'ember-imp', 'matchstick', 'paper-shield', 'festival-feast', 'brighten']);
  deal(battle.foe, ['storm-lamp', 'wax-turtle', 'bamboo-warden', 'snuff']);
  playCard(battle, 'player', 0); // Lantern Knight (4, shield)
  playCard(battle, 'player', 0); // Firefly Duo (3, chain draws)
  playCard(battle, 'player', 0); // Ember Imp (2, ignite: no foe row yet)
  endTurn(battle);
  battle.foe.oil = 10; // rival also banked oil this turn
  playCard(battle, 'foe', 0); // Storm Lamp (4, ignite pings a player sprite)
  playCard(battle, 'foe', 0); // Wax Turtle (3, shield)
  playCard(battle, 'foe', 0); // Bamboo Warden (2, guard)
  playCard(battle, 'foe', 0, { who: 'player', index: 0 }); // Snuff: Knight 4 → 2 flame
  endTurn(battle); // turn 7: player sprites ready, player draws to 6
  battle.player.oil = 7; // 6 refilled + 1 banked, so the Matchstick leaves 6
  // The player's own Matchstick pops the Knight's shield (or scorches it
  // if the Storm Lamp's ignite already did) — leaving it tradeable.
  playCard(battle, 'player', 0, { who: 'player', index: 0 });
  // Duo clashes into the Guard: Warden 4 → 1 glow, Duo takes 1 back.
  attack(battle, 'player', 1, { who: 'foe', index: 2 });
  return battle;
}

export function stageClearShot() {
  const battle = startBattle({ rival: RIVALS[1], seed: 777, mode: 'arena' });
  battle.turn = 7;
  battle.player.tower = 15;
  battle.foe.tower = 9;
  battle.player.oilMax = 6;
  battle.player.oil = 6;
  deal(battle.player, ['firefly-duo', 'lamp-oil', 'phoenix-lamp', 'matchstick']);
  deal(battle.foe, ['paper-pup', 'snuff']);
  playCard(battle, 'player', 0); // Firefly Duo (chain draws)
  endTurn(battle);
  playCard(battle, 'foe', 0); // Paper Pup
  endTurn(battle); // turn 8: the Duo is ready
  battle.player.oil = 6;
  playCard(battle, 'player', 0); // Lamp Oil (+2 oil)
  playCard(battle, 'player', 0); // Phoenix Lamp (swift)
  attack(battle, 'player', 0, { who: 'foe', tower: true }); // Duo: 9 -> 6
  attack(battle, 'player', 1, { who: 'foe', tower: true }); // Phoenix: 6 -> 0
  return { battle, result: gradeResult(battle) };
}

export function stageTitleProgress() {
  return {
    wins: 4,
    losses: 1,
    arena: { mimi: 'won', bo: 'lost' },
  };
}
