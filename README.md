# Neon Fists — two-player fighting game

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hulai88488/makefun-fight-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/hulai88488/makefun-fight-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

**Neon Fists** is a two-player fighting game on one screen, set on a neon rooftop at night.
Two fighters, one keyboard, best of 3 rounds. All art is drawn in code — no external assets,
no network requests. Open `game/index.html` in a desktop browser and play.

## Fighters

| Fighter | Style | Trait |
| --- | --- | --- |
| **Ash** | Street boxer | Balanced — fast hands, honest damage |
| **Kiko** | Kickboxer | Longest reach, quick on her feet |
| **Bolo** | Heavyweight | Slow, huge, hits like a truck (120 HP) |
| **Nyx** | Shadow ninja | Fastest on the roof, lowest HP |

Each fighter has a unique special move that needs a full super meter: Rising Dragon,
Cyclone Kick, Quake Slam, Shadow Slash. The meter builds as you deal and take damage.

## Controls

- **P1** — A/D move, W jump, S block, F punch, G kick, H special
- **P2** — ←/→ move, ↑ jump, ↓ block, , punch, . kick, / special
- Enter start/confirm, R rematch, Esc pause. Mouse clicks work on the menus too.

No second player? Press any P2 key to join — if nobody does within 5 seconds of the
fight starting, the CPU takes over P2.

## Rules

- Punch is fast and close; kick is slower with longer reach; jumping kick hits from the air.
- Blocking cuts damage to 1 chip, but you can't move while blocking.
- Hitstop, screen shake, hit sparks and floating damage numbers on every clean hit.
- Counter hits deal bonus damage and flash **COUNTER!**; the first hit of a round shows **FIRST HIT**.
- Timer counts down from 99 — at zero, the fighter with more HP takes the round; equal HP
  or a double KO is a draw and the round is replayed. First to 2 round wins takes the match.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/` — the game: `index.html` + `src/{config,random,world,render,input,shots,main}.js`
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — three real renders: character select, mid-fight, K.O. winner screen
- `shots.json` — the three screenshot presets (`?shot=start|play|end`)
