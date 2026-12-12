# Tideworn Tarot 🌊🔮

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akuraposo/bot-roguelike-v1c/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akuraposo/bot-roguelike-v1c/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A fortune-teller sails an **inverted sea** — the ocean hangs in the sky, and
the tide itself is a weapon. A complete roguelike deckbuilder in one static
canvas game: no build step, no network, no image files (every monster, card
and wave is drawn procedurally).

## The signature mechanic: the TIDE

A tide gauge (0–10) rises and falls every turn, bouncing off its ends.

- **🌊 FLOOD cards** surge at high tide (≥ 7): *The Ninth Wave* hits for +7,
  *Floodgate* gains +8 Block, *TSUNAMI* drowns the whole deck.
- **☾ EBB cards** surge at low tide (≤ 3): *Ebb Lantern* draws 2,
  *Ebbtide Hex* applies Vulnerable.
- Cards like *Undertow* and *Low Water* push the tide around, so **timing a
  card to the water is the core strategy** — hold the wave, or force the flood.
- **⇋ Flip** tarot cards to their reversed face mid-battle: *The Drowned Bell*
  (attack) becomes *Bell, Reversed* (block); *The Salt Widow* wounds or heals.

## The run

Chart a branching course across 8 rows — battles, ☠ elites, ♨ rest sandbars,
◎ the Driftwood Exchange, ? mystery events — to the boss at the top:
**THE SUNKEN ORACLE**, a colossal eye that telegraphs a 30-damage exhale.

- 32 original tarot cards (Attack / Skill / Power, three rarities, upgrades)
- 11 sea-monsters with readable **intents** (⚔ attack, 🛡 block, ↑ buff, ↓ curse, ☠ poison, ⚠ charging)
- 10 relics, gold, shops with card removal, rest-site upgrades, story events
- Deterministic runs via `?seed=`; score screen on victory or sinking

## Controls

| Input | Action |
|---|---|
| Click card | Play it (click an enemy to target) |
| Click ⇋ corner / hover + `F` | Flip a tarot card |
| `1`–`9` | Play that card in hand |
| `Space` / `E` | End turn |
| `D` | View deck · `Esc` cancel |

## Run it

```sh
bun serve.ts        # or: node serve.ts
# open http://localhost:8080  (add ?seed=42 for a fixed run)
```

Or serve `game/` with any static file server. `main.ts` is the make.fun
entry point: it copies `game/` + `screenshots/` to the output directory and
writes `dossier.json` via `vendor/makefun-game.ts`.

## Source map

`game/src/` is numbered in reading order: seeded RNG → card library →
bestiary → run map → combat engine → relics/rewards → battle renderer →
map/card renderer → main loop & input.

MIT licensed. Built for the make.fun
[best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
bounty.
