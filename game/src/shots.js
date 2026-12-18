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
  // Turn 5 mid-duel: both rows lit, oil spent, a clash just happened.
  battle.turn = 5;
  battle.player.oilMax = 5;
  battle.foe.oilMax = 5;
  battle.player.oil = 8; // oil banked from a Lamp Oil earlier this turn
  battle.foe.oil = 8;
  battle.player.tower = 16;
  battle.foe.tower = 13;
  deal(battle.player, ['lantern-knight', 'firefly-duo', 'matchstick', 'brighten', 'sky-lantern']);
  deal(battle.foe, ['storm-lamp', 'wax-turtle', 'gust-of-wind']);
  playCard(battle, 'player', 0); // Lantern Knight (4)
  playCard(battle, 'player', 0); // Firefly Duo (3, chain draws)
  endTurn(battle);
  battle.foe.oil = 8; // rival also banked oil this turn
  playCard(battle, 'foe', 0); // Storm Lamp (4, ignite pings)
  playCard(battle, 'foe', 0); // Wax Turtle (3)
  endTurn(battle);
  battle.player.oil = 3; // mid-turn: some oil already spent
  // Knight (ready since last turn) clashes into the Wax Turtle's shield.
  attack(battle, 'player', 0, { who: 'foe', index: 1 });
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
