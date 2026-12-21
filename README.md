# The Ninth Lantern

[![make.fun competition](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/mamamuda-wikwik/the-ninth-lantern/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/mamamuda-wikwik/the-ninth-lantern/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600)

A one-room escape game for the make.fun bounty
[Make the best escape room game](https://make.fun/bounty/best-escape-room-game-20261221-1600)
($100, 50 paid places). Rain on the glass, a chained iron door, and a
painting of nine lanterns — eight burning, the ninth dark.

## The room

Everything happens in a single 1280×720 frame: the harbour keeper's
study on a storm night. Three locks chain into each other, and every
clue is hidden in plain sight:

1. **LOCK 1 · desk drawer** — the painting's caption points at the
   fern; the brass key buried in its soil opens the drawer, which
   holds a crank handle and the keeper's note.
2. **LOCK 2 · safe keypad** — the note says read the room, not the
   lock: first the hour the clock stopped, then the three leaning
   books, left to right. Inside: a silver key and a glass fuse.
3. **LOCK 3 · chain dial** — fuse in, silver padlock open, crank
   fitted, then set the three symbol wheels to the note's last line:
   *moon drinks, wave carries, lantern wakes*. Turn the crank, the
   chain falls, and the door opens on dawn.

An inventory tray along the bottom shows what you have found; click an
item to hold it, click a lock to use it. An objective tracker names
the next link in the chain, an examine panel answers every click, and
a hint button only speaks once the room has stalled (20-second
cooldown). Timer, move counter, and an escape rating at the end.

## Play

Static files, no build step, no network:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

Mouse and touch: click objects, inventory items, keypad keys and dial
wheels. Keyboard: `Tab` + `Enter` to inspect hotspots, `1`–`5` for
inventory, digits on the keypad, `1`–`3` to turn dial wheels, `H` for
a hint, `Esc` to close a panel. All sound is synthesised with
WebAudio — rain on glass, padlock clunks, keypad beeps, a falling
chain — and all art is canvas shapes drawn by the game's own code.

Screenshot presets render real mid-solve states of the same code:
`?scene=cover`, `?scene=keypad`, `?scene=dial`, `?scene=escaped`.

## Layout

- `game/index.html` — the page and its canvas.
- `game/src/state.js` — one escape attempt's state, objective, rating.
- `game/src/puzzles.js` — hotspots and the three-lock clue chain.
- `game/src/room-art.js` — the room, overlays and HUD, drawn in canvas.
- `game/src/inventory.js` — the found-items tray.
- `game/src/audio.js` — synthesised rain and lock sounds.
- `game/src/shots.js` — screenshot scene presets.
- `game/src/main.js` — pointer, keyboard and the render loop.
- `main.ts` — copies `game/` + `screenshots/` to the output directory
  and writes `dossier.json` via `vendor/makefun-game.ts`.
- `screenshots/` — four real renders of the game in a browser.

MIT licensed; see `LICENSE`.
