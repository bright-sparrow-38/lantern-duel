// The 24-card Lantern Duel set: lantern sprites that fight on the table, and
// the festival tricks (oil, wind, matches, scissors) that bend a duel.
// Every card carries a cost in lamp oil, and sprites carry flame (attack)
// and glow (health). Keywords: ignite, shield, chain, guard, swift.

export const KEYWORD_TEXT = {
  ignite: 'Ignite: deal 1 to a random enemy sprite',
  shield: 'Shield: ignores the first damage',
  chain: 'Chain: draw a card',
  guard: 'Guard: enemies must attack this first',
  swift: 'Swift: can attack the turn it is lit',
};

export const CARDS = [
  // ---- Lantern sprites (minions) ----
  { id: 'paper-pup', name: 'Paper Pup', kind: 'sprite', cost: 1, atk: 2, hp: 1, kw: [], art: 'pup', hue: 42,
    text: 'A brave scrap of festival paper.' },
  { id: 'glow-moth', name: 'Glow Moth', kind: 'sprite', cost: 1, atk: 1, hp: 2, kw: ['chain'], art: 'moth', hue: 55,
    text: 'Chain: draw a card.' },
  { id: 'ember-imp', name: 'Ember Imp', kind: 'sprite', cost: 2, atk: 3, hp: 2, kw: ['ignite'], art: 'imp', hue: 18,
    text: 'Ignite: deal 1 to a random enemy sprite.' },
  { id: 'bamboo-warden', name: 'Bamboo Warden', kind: 'sprite', cost: 2, atk: 1, hp: 4, kw: ['guard'], art: 'warden', hue: 95,
    text: 'Guard: enemies must attack this first.' },
  { id: 'kite-runner', name: 'Kite Runner', kind: 'sprite', cost: 2, atk: 2, hp: 2, kw: ['swift'], art: 'kite', hue: 200,
    text: 'Swift: can attack the turn it is lit.' },
  { id: 'wax-turtle', name: 'Wax Turtle', kind: 'sprite', cost: 3, atk: 2, hp: 5, kw: ['shield'], art: 'turtle', hue: 160,
    text: 'Shield: ignores the first damage.' },
  { id: 'firefly-duo', name: 'Firefly Duo', kind: 'sprite', cost: 3, atk: 3, hp: 3, kw: ['chain'], art: 'duo', hue: 70,
    text: 'Chain: draw a card.' },
  { id: 'lantern-knight', name: 'Lantern Knight', kind: 'sprite', cost: 4, atk: 4, hp: 4, kw: ['shield'], art: 'knight', hue: 210,
    text: 'Shield: ignores the first damage.' },
  { id: 'storm-lamp', name: 'Storm Lamp', kind: 'sprite', cost: 4, atk: 5, hp: 3, kw: ['ignite'], art: 'storm', hue: 265,
    text: 'Ignite: deal 1 to a random enemy sprite.' },
  { id: 'tower-keeper', name: 'Tower Keeper', kind: 'sprite', cost: 5, atk: 3, hp: 7, kw: ['guard', 'shield'], art: 'keeper', hue: 35,
    text: 'Guard. Shield.' },
  { id: 'phoenix-lamp', name: 'Phoenix Lamp', kind: 'sprite', cost: 6, atk: 6, hp: 5, kw: ['swift', 'ignite'], art: 'phoenix', hue: 8,
    text: 'Swift. Ignite: deal 1 to a random enemy sprite.' },
  { id: 'moon-dragon', name: 'Moon Dragon', kind: 'sprite', cost: 6, atk: 5, hp: 6, kw: ['chain', 'shield'], art: 'dragon', hue: 280,
    text: 'Chain: draw a card. Shield.' },

  // ---- Festival tricks (spells) ----
  { id: 'lamp-oil', name: 'Lamp Oil', kind: 'trick', cost: 0, target: 'none', art: 'oil', hue: 48,
    text: 'Gain 2 oil this turn.' },
  { id: 'matchstick', name: 'Matchstick', kind: 'trick', cost: 1, target: 'any', art: 'match', hue: 14,
    text: 'Deal 2 damage to a sprite or a tower.' },
  { id: 'gust-of-wind', name: 'Gust of Wind', kind: 'trick', cost: 1, target: 'enemySprite', art: 'wind', hue: 190,
    text: 'Blow an enemy sprite back to its hand.' },
  { id: 'snuff', name: 'Snuff', kind: 'trick', cost: 1, target: 'enemySprite', art: 'snuff', hue: 230,
    text: 'An enemy sprite loses 2 flame (min 0).' },
  { id: 'paper-shield', name: 'Paper Shield', kind: 'trick', cost: 1, target: 'ownSprite', art: 'shield', hue: 120,
    text: 'Give a friendly sprite Shield.' },
  { id: 'festival-feast', name: 'Festival Feast', kind: 'trick', cost: 2, target: 'none', art: 'feast', hue: 330,
    text: 'Draw 2 cards.' },
  { id: 'brighten', name: 'Brighten', kind: 'trick', cost: 2, target: 'ownSprite', art: 'bright', hue: 52,
    text: 'A friendly sprite gains +2 flame and +2 glow.' },
  { id: 'scissors', name: 'Scissors', kind: 'trick', cost: 2, target: 'enemySprite', art: 'scissors', hue: 350,
    text: 'Cut an enemy sprite: destroy it if its glow is 3 or less.' },
  { id: 'firework', name: 'Firework', kind: 'trick', cost: 3, target: 'none', art: 'firework', hue: 300,
    text: 'Deal 1 damage to every enemy sprite.' },
  { id: 'relight', name: 'Relight', kind: 'trick', cost: 3, target: 'none', art: 'relight', hue: 40,
    text: 'Restore 4 to your tower and draw a card.' },
  { id: 'grand-illumination', name: 'Grand Illumination', kind: 'trick', cost: 4, target: 'none', art: 'grand', hue: 46,
    text: 'Your sprites gain +1 flame. Draw a card.' },
  { id: 'sky-lantern', name: 'Sky Lantern', kind: 'trick', cost: 5, target: 'any', art: 'sky', hue: 25,
    text: 'Deal 5 damage to a sprite or a tower.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// A duelist's deck: every one of the 24 cards once, so a duel shows the
// whole set. Arena rivals trim the weakest cards as their skill rises.
export function buildDeck(rivalTier = 0) {
  const ids = CARDS.map((c) => c.id);
  if (rivalTier >= 2) return ids.filter((id) => id !== 'paper-pup' && id !== 'snuff');
  if (rivalTier === 1) return ids.filter((id) => id !== 'paper-pup');
  return ids;
}

export const RIVALS = [
  { id: 'mimi', name: 'Mimi the Stallkeeper', title: 'Rival 1 · Gentle flame', tower: 18, tier: 0, skill: 0.55, hue: 330 },
  { id: 'bo', name: 'Old Bo the Lamplighter', title: 'Rival 2 · Steady hand', tower: 22, tier: 1, skill: 0.8, hue: 200 },
  { id: 'vesper', name: 'Vesper, Night Parade Queen', title: 'Rival 3 · Full blaze', tower: 26, tier: 2, skill: 1.0, hue: 275 },
];
