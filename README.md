# Tidepool Turbo GP

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/mietrea519-cyber/best-kart-racer-entry/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/mietrea519-cyber/best-kart-racer-entry/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

An original seaside kart racer built for the [make.fun best kart racer game bounty](https://make.fun/c/best-kart-racer-game-20261222-1600).

Eight karts, one lagoon, zero mercy. Race three laps of the Coral Cove
Circuit against seven rivals with names, colours and grudges. Grab item
boxes for a starfruit turbo, a dropped coconut, a bubble shield or a gull
that dives on the racer ahead — trailing racers draw stronger items, so
comebacks stay alive to the line. Drift the hairpins to charge a
mini-turbo, hit the orange boost pads, and gamble on the pale sandbar
shortcut: a shorter line over slower sand.

## Play

Serve the `game/` folder with any static HTTP server and open it in a
desktop browser — no build step, no network requests, all art and sound
generated in code.

- **WASD / arrow keys** — drive
- **Shift** — drift (release for a mini-turbo)
- **Space** — use item
- **Enter** — start / race again
- **P** pause, **R** restart, **M** mute
- Or hold the mouse on the track to drive toward the pointer

## Layout

- `game/` — the static game (canvas, ES modules split by job: track,
  karts, AI, items, rendering, HUD, input, synthesised audio)
- `screenshots/` — title grid, mid-race, win and loss screens
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. Every name, kart, track and sound is original to this entry.
