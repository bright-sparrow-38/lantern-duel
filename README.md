# Lantern Duel

A festival card duel for the browser: light your lantern sprites, spend lamp
oil wisely, and snuff the rival's tower before yours goes dark.

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/bright-sparrow-38/lantern-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/bright-sparrow-38/lantern-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

## How to play

- **Goal:** reduce the rival tower's life to 0 before yours falls.
- **Each turn** your oil refills and grows by 1 (up to 6). Draw a card, then
  play cards from your hand by clicking them (or pressing 1–7).
- **Sprites** (lantern creatures) go to your row — at most 3 at a time. A
  sprite has **flame** (attack, orange badge) and **glow** (health, gold
  badge). Sprites rest the turn they are lit, unless they have **Swift**.
- **Attack:** click a READY sprite, then click an enemy sprite or the rival
  tower. Both sprites deal their flame to each other. A **Guard** sprite must
  be attacked first.
- **Tricks** bend the duel: burn with a Matchstick, blow a sprite home with a
  Gust of Wind, dim it with Snuff, wrap it in a Paper Shield, and more.
- **Keywords:** Ignite (deal 1 to a random enemy sprite), Shield (ignore the
  first damage), Chain (draw a card), Guard, Swift.
- **End turn** with the button or Space. Esc cancels a selection, Tab cycles
  ready sprites, Enter confirms the first highlighted target, M mutes.

## Modes

- **Quick Duel** — one duel against a random rival.
- **Arena** — best-of-3 series against three rivals of rising strength:
  Mimi the Stallkeeper (tower 18), Old Bo the Lamplighter (22), and Vesper,
  Night Parade Queen (26). Beat a series to light their stall; progress and
  your win/loss record persist in localStorage.
- **Daily Seed Duel** — the same seeded deal for everyone each day.
- **Card Gallery** — all 24 cards of the festival set.

Every duel ends on a result screen with a grade (S/A/B/C), turns played,
cards played, and both towers' remaining life — win or lose.

## Design notes

- **The set:** 24 cards — 12 sprites and 12 tricks — costed 0–6 oil so the
  growing oil curve (1→6) paces the duel: cheap sprites trade early, the
  Phoenix Lamp and Moon Dragon close late. Each duelist's deck is the whole
  set once, so every duel shows the full design space; stronger rivals trim
  the weakest cards.
- **The rival AI** plays its best affordable cards, burns for lethal when it
  can, takes favourable trades, snuffs your biggest threat, and sends
  everything at your tower when that ends the duel. Lower rivals sometimes
  pick a random line instead, which reads as a gentler opponent.
- **The table** is a procedurally painted festival night market — stalls,
  bulb strings, floating lanterns, a crowd — with big life totals, state
  badges (Shield/Guard/Ignite/Ready), floating damage numbers, an attack
  arrow, and a narrative line naming the event that just happened.
- **Sound** is synthesized with WebAudio (card flicks, flame whooshes,
  shield chimes, victory arpeggio). No assets, no network: the game is
  plain static files and plays offline.

## Run it

```
node serve.ts        # serves game/ at http://localhost:8080
```

Then open the page in desktop Chrome. To rebuild the entry dossier:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell and canvas
- `game/src/cards.js` — the 24-card set and the three rivals
- `game/src/engine.js` — battle state, combat, keywords, rival AI
- `game/src/scene.js` — the night-market backdrop painter
- `game/src/render.js` — cards, table, HUD and screens
- `game/src/audio.js` — WebAudio sound synthesis
- `game/src/shots.js` — screenshot poses reached through real engine moves
- `game/src/main.js` — input, screens, arena/daily flow
- `main.ts` — hands in game/ + screenshots/ + dossier.json
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

MIT licensed. Original art, names and sounds throughout.
