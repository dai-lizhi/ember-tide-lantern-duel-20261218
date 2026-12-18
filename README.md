# Ember & Tide — Lantern Duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/dai-lizhi/ember-tide-lantern-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/dai-lizhi/ember-tide-lantern-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original harbour card duel built for the
[make.fun bounty](https://make.fun/bounty/best-card-game-20261218-0000)
"Make the best card game".

You are the Lantern Keeper. Spend lantern-light to play **Ember ◆**,
**Tide ●**, **Grove ▲** and **Star ★** cards against three rival
captains in a row — Pippa the Harbour Novice, Captain Rook of the
Night Bazaar, and the Moon Archivist. Every card shows its light cost
in a gold coin, its suit, its power and what it does. Chain cards of
the same suit in one turn for combo damage (Star is wild), raise Tide
shields, mend your hull with Grove, draw and surge with Star charts —
then end your turn and watch the rival captain play their hand back
at you. Both hulls, shields, light, deck counts and the running score
stay on the table at all times, and the duel log narrates every play.

## How to play

- **Mouse:** click a glowing card to play it; click **End turn** when
  your light is spent.
- **Keyboard:** ← → (or A/D) choose a card, **Enter** plays it,
  **1–8** quick-plays, **E** ends the turn, **M** mutes.
- Lantern-light refills each turn and grows by 1 (max 8); shields fade
  by half between turns.
- Win a duel by reducing the rival to 0 hull, then face the next,
  stronger captain. Score carries across the ladder; if your hull
  hits 0 the lanterns go dark and you can retry the duel.
- Three rival strengths on the title screen, from gentle to ruthless.

## Run it

Plain static files, no build step, no network requests — the harbour
backdrop is painted on canvas and every sound is synthesised with
WebAudio.

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser. `?shot=1` … `?shot=4`
stage the battle, title, victory and defeat screens used for the
screenshots.

## Layout

- `game/index.html` + `game/style.css` — page, table and card faces
- `game/src/cards.js` — the four suits, 16-card catalogue, rival ladder
- `game/src/game.js` — duel rules: light, combos, shield, rival AI
- `game/src/main.js` — rendering, mouse/keyboard input, screens
- `game/src/audio.js` — WebAudio synth (no audio files)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.
