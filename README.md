# Orbital Duel — Cards of the Star Cartographer

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/bounty-fox-88/orbital-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/bounty-fox-88/orbital-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original, complete card game for the make.fun bounty
[Make the best card game](https://make.fun/bounty/best-card-game-20261218-0000).
It plays offline in a desktop browser from static files: no network
requests, no build step, no external assets. All art is CSS, all sound is
synthesized with WebAudio.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # then open http://localhost:8080
```

## Rules

You duel Vesper, the Eclipse Cartographer, across **three orbit lanes**
for **6 rounds**. Both duelists start at **20 life** and draw up to a
5-card hand each round. Energy grows from 3 to 6 as rounds pass.

- Play cards from your hand into lanes, paying their energy cost
  (◆ pips on the card). One card per lane.
- Vesper's hand is face-up: read it and counter it. After you end your
  turn she answers, stealing contested lanes when she can.
- Each lane compares power (the card's big value). The higher power wins
  the lane: the loser takes the difference as damage and the winner
  claims a star ★.
- Suits beat each other in a cycle for **+2 power**:
  ★ Star beats ☾ Moon beats ☄ Comet beats ◉ Void beats ★ Star.
- Suit traits: Star +1 when played into an empty lane, Moon heals 1 on a
  lane win, Comet draws a card when played, Void drains 1 on a lane win.
- Win by emptying Vesper's life, or by holding more stars after round 6
  (life breaks a star tie).

Controls: click a card, then a lane — or keys `1`–`5` to pick a card,
`Q`/`W`/`E` to choose a lane, `Space` to end the turn, `R` to restart,
`M` to mute.

## Layout

- `game/` — the playable static game (`index.html`, `css/`, `src/`)
  - `src/cards.js` — suits, deck, power rules
  - `src/state.js` — match state and lane resolution (pure logic)
  - `src/ai.js` — Vesper's counter-playing brain
  - `src/render.js` — DOM rendering of cards, lanes, HUD, overlays
  - `src/audio.js` — synthesized sound effects
  - `src/main.js` — input, turn flow, screenshot states
- `screenshots/` — four real renders of the game (table, title, win, loss)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `vendor/makefun-game.ts` — the make.fun kit library, copied unchanged

## Build / hand in

Requires Node.js 22.18 or later.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

## Depth systems

- **Constellation combo** — fill all three lanes with one suit and each of those cards gains +2 power.
- **Difficulty** — Story (Vesper 16 life, looser play), Duel (20 life, sharp counters), Eclipse (24 life, perfect counters, +1 energy from round 4).
- **Coach line** — the side panel teaches counters, saving big cards, and reading Vesper's habits as you play.
- Damage floaters, lane flashes and synthesized WebAudio feedback mark every resolution; `M` mutes.
