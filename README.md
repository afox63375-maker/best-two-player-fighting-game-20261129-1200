[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/afox63375-maker/best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/afox63375-maker/best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash

A complete two-player fighting game that runs from plain static files — no
build step, no network requests, no libraries. Open `game/index.html` in a
desktop browser and fight.

## The fight

**Sable, the Shadow Panther** (Player 1, violet) — fast paws, a long dash,
and a lunging special that crosses the arena.
**Ember, the Fire Fox** (Player 2, orange) — heavy paws, wide reach, and a
Flame Arc fireball that travels the stage.

Best of 3 rounds, 60 seconds a round. Jab, heavy and special each have their
own reach and recovery; blocking cuts damage to a chip; landing hits builds
meter, and a full half-meter buys a special. Hits freeze the action for a
beat (hitstop), sparks fly, and the rooftop shakes.

## Controls

| | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S | ↓ |
| Jab | F | J |
| Heavy | G | K |
| Special (50 meter) | H | L |
| Dash | double-tap A / D | double-tap ← / → |

Menu: `1` plays against the CPU, `2` is two players on one keyboard, `Enter`
starts the highlighted mode, `R` rematches after a match, `M` mutes sound.

## Play it

```sh
node serve.ts   # then open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.

## Files

- `game/index.html` — the page, canvas only
- `game/src/config.js` — tuning, moves and fighter definitions
- `game/src/input.js` — keyboard input for both players
- `game/src/fighters.js` — fighter state machine and move timing
- `game/src/combat.js` — hit resolution, blocking, meter, projectiles
- `game/src/render.js` — stage, fighters, sparks and all UI
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/ai.js` — the computer opponent
- `game/src/main.js` — loop, match flow, screenshot poses
- `screenshots/` — 1 cover + 3 fight shots, real renders of this game
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
