# Comet Courier

An original arcade game for make.fun's "Make the best arcade game" bounty.

You fly a comet courier through the drift lanes. Rogue drones — shard Drifters,
twin-rotor Weavers and slab Haulers — are tearing up the route. Blast them, bank
the glowing cargo cores they drop, and chain kills to raise your combo multiplier:
cores pay out at the combo you hold when you grab them, so the greedy line through
a swarm is worth more than the safe one. Near misses pay a small bonus. Waves last
26 seconds; every wave the lanes get busier, the drones faster, and from wave 4
your cannon fires quicker. Three lives; the game-over screen shows the final
score, waves survived, drones down, cores banked and your best combo.

Controls: Arrow keys / WASD or the mouse to fly, Space / J or mouse click to fire.
Press Space or click to launch and to fly again. All art is drawn in code on a
canvas and all sound is synthesised with WebAudio — no external assets, no network.

## Layout

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/config.js` — every tuning number and colour.
- `game/src/world.js` — the simulation (ship, bolts, drones, cores, sparks).
- `game/src/render.js` — canvas drawing: backdrop, sprites, HUD, screens.
- `game/src/input.js` — keyboard and mouse intent.
- `game/src/audio.js` — WebAudio synth effects and the music sequencer.
- `game/src/random.js` — seeded random for repeatable staged scenes.
- `game/src/shots.js` — the `?shot=start|play|wave|end` screenshot scenes.
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with `vendor/makefun-game.ts`.
- `serve.ts` — local static server for `game/` on http://localhost:8080.

## Run it

```
node serve.ts          # play at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the hand-in
```

Screenshots in `screenshots/` are fixed scenes of the real game staged by
`game/src/shots.js` through an autopilot (`?shot=` URLs listed in `shots.json`).
