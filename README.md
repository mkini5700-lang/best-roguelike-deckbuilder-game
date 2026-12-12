# Inkbound Atlas

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mkini5700-lang/best-roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/mkini5700-lang/best-roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A roguelike deckbuilder in a living book. Wren, the ink-cartographer, must cross
three floors of the Shifting Atlas and unbind the Atlas Eater — one hand of cards
at a time. Every run is a new map, a new deck, and a new story.

- **A deck that grows** — 26 original cards: attacks, skills and powers that combine
  into plans (Vulnerable into Gilded Edge, Poison Ink into a slow grind, Inkwell
  into a big-spending turn). Win fights to draft new cards; rest sites upgrade them.
- **Enemies with readable intents** — every creature shows what it will do next:
  attacks, blocks, buffs and debuffs, so each turn is a decision, not a guess.
  Elites and a boss close each floor; the Atlas Eater ends the run.
- **A map that branches** — combat, elite, rest, shop, treasure and event rooms
  across three floors, with relics, gold, and choices that change the run.
- **Feel and polish** — floating damage numbers, card snap and hover, procedural
  WebAudio effects (no audio files), keyboard (1–9, E, D, M, Esc) and mouse play.
- **A run that ends** — win the final boss for the victory screen, or fall and see
  exactly how far the atlas let you get.

Pure static files — no library, no network request — so it runs offline in a desktop
browser. Run it with `node serve.ts` and open http://localhost:8080, or hand it in with:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `main.ts` — the entry program (copies `game/` and `screenshots/` to `/output`, writes `/output/dossier.json`)
- `game/index.html` — the playable page
- `game/styles.css` — parchment-and-ink styling
- `game/src/config.js` — every tuning number, colour and label in one place
- `game/src/random.js` — the seeded random generator
- `game/src/cards.js` — the 26-card library
- `game/src/enemies.js` — the eight creatures, their intents and encounters
- `game/src/relics.js` — the six relics
- `game/src/map.js` — the branching floor maps
- `game/src/world.js` — the rules: run, combat engine, rewards, shop, rest, events, autopilot
- `game/src/render.js` — drawing: title, map, combat, hand, rewards, overlays
- `game/src/input.js` — keyboard controls
- `game/src/audio.js` — procedural WebAudio sound effects
- `game/src/shots.js` — the staged screenshot scenes (a real autopilot plays the rules)
- `game/src/main.js` — boot and the action wiring
- `serve.ts` — a tiny local server for playing `game/` while developing
- `vendor/makefun-game.ts` — the make.fun dossier library, unchanged from the kit
- `screenshots/` — real browser renders of the game itself
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?ref=yjkvqd23&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
