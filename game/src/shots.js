// Screenshot scenes behind ?shot=start|play|wave|end|deep|deep2. Each scene runs
// the real simulation forward from a fresh world with an autopilot at the
// controls, so the frame is a moment a real run passes through, and a fixed seed
// makes it repeatable. The deep scenes fly the dodging pilot into the late waves
// and keep the richest frame they pass (densest mixed field, cores down, combo
// high) instead of the last one, so the play shots show the game's deep end.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 30;
const WAVE_LIMIT_SECONDS = 110;
const END_LIMIT_SECONDS = 400;
const DEEP_LIMIT_SECONDS = 400;

function makeIntent() {
  return { x: 0, y: 0, firing: false, pointerActive: true, pointerX: 0, pointerY: 0, pressed: false };
}

/**
 * The scene pilot: it lines the ship up with the nearest drone ahead so its bolts
 * land, and breaks away when a drone gets close on its own line. The end scene's
 * pilot never breaks away, so the lanes eventually take it, as they take a player
 * who only chases kills.
 */
function pilotIntent(world, intent, dodge) {
  const ship = world.state.ship;
  let target = null;
  let threat = null;
  for (const foe of world.foes) {
    if (!foe.active) continue;
    if (foe.x > ship.x - 10 && (target === null || foe.x < target.x)) target = foe;
    const dx = foe.x - ship.x;
    if (dx > 0 && dx < 190 && Math.abs(foe.y - ship.y) < 52) {
      if (threat === null || dx < threat.x - ship.x) threat = foe;
    }
  }
  let wantY = target ? target.y : FIELD.height / 2;
  if (dodge && threat) wantY = threat.y > FIELD.height / 2 ? threat.y - 190 : threat.y + 190;
  // Hold a fixed anchor column: the pilot fights from the left third of the field.
  intent.pointerX = 240;
  intent.pointerY = Math.max(100, Math.min(FIELD.height - 40, wantY));
  intent.firing = true;
  return intent;
}

/**
 * How strong a frame is as a deep-wave showcase: a dense field with all three
 * drone kinds in it, cargo cores waiting on the lanes, the combo meter high and
 * the action spread across the field. Frames right after a hit (red flash) or
 * with the screen still shaking hard are never chosen. `gated` marks the frames
 * that clear the minimum bar (combo x3+, a core down, two kinds present); the
 * stager prefers those and only falls back to the best ungated frame.
 */
function frameRichness(world) {
  const s = world.state;
  if (s.over || s.flash > 0) return null;
  let foes = 0;
  let cores = 0;
  let bullets = 0;
  let sparks = 0;
  let minX = Infinity;
  let maxX = -Infinity;
  const kinds = new Set();
  for (const f of world.foes) {
    if (!f.active) continue;
    foes += 1;
    kinds.add(f.kind);
    if (f.x < minX) minX = f.x;
    if (f.x > maxX) maxX = f.x;
  }
  if (foes === 0) return null;
  for (const c of world.cores) if (c.active) cores += 1;
  for (const b of world.bullets) if (b.active) bullets += 1;
  for (const x of world.sparks) if (x.active) sparks += 1;
  const spread = foes > 1 ? maxX - minX : 0;
  const score = foes * 3 + cores * 5 + Math.floor(s.combo) * 4
    + (kinds.size === 3 ? 25 : kinds.size === 2 ? 8 : 0)
    + spread / 50 + bullets * 0.25 + Math.min(sparks, 24) * 0.3
    - (s.shake > 7 ? 20 : 0);
  const gated = Math.floor(s.combo) >= 3 && cores >= 1 && kinds.size >= 2;
  return { score, gated };
}

/** A restorable copy of everything the renderer reads from the world. */
function snapshotWorld(world) {
  return {
    state: { ...world.state, ship: { ...world.state.ship } },
    foes: world.foes.map((f) => ({ ...f })),
    bullets: world.bullets.map((b) => ({ ...b })),
    cores: world.cores.map((c) => ({ ...c })),
    sparks: world.sparks.map((s) => ({ ...s })),
    stars: world.stars.map((s) => ({ ...s })),
  };
}

function restoreWorld(world, snap) {
  Object.assign(world.state, snap.state);
  for (const key of ['foes', 'bullets', 'cores', 'sparks', 'stars']) {
    world[key].forEach((item, i) => Object.assign(item, snap[key][i]));
  }
}

/**
 * Fly the dodging pilot through waves [minWave, maxWave] and keep the richest
 * frame passed on the way, so the shot lands mid-battle at the deep end of a
 * run instead of wherever the clock happened to stop.
 */
function stageDeep(world, minWave, maxWave) {
  world.reset();
  const intent = makeIntent();
  let best = null;
  let bestScore = -Infinity;
  let fallback = null;
  let fallbackScore = -Infinity;
  for (let i = 0; i < DEEP_LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, pilotIntent(world, intent, true)) & EVENT_OVER) break;
    const s = world.state;
    if (s.over) break;
    if (s.wave < minWave || s.wave > maxWave) continue;
    const r = frameRichness(world);
    if (r === null) continue;
    if (r.score > fallbackScore) {
      fallbackScore = r.score;
      fallback = snapshotWorld(world);
    }
    if (r.gated && r.score > bestScore) {
      bestScore = r.score;
      best = snapshotWorld(world);
    }
  }
  const snap = best || fallback;
  if (snap) restoreWorld(world, snap);
  return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}

/** Stage the named scene in `world` and return the screen to draw plus the best score. */
export function stageShot(name, world) {
  if (name === 'deep') return stageDeep(world, 6, 7);
  if (name === 'deep2') return stageDeep(world, 7, 8);
  world.reset();
  const intent = makeIntent();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    intent.pointerActive = false;
    intent.firing = false;
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, intent);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    for (let i = 0; i < PLAY_SECONDS / STEP; i += 1) {
      if (world.step(STEP, pilotIntent(world, intent, true)) & EVENT_OVER) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'wave') {
    for (let i = 0; i < WAVE_LIMIT_SECONDS / STEP; i += 1) {
      world.step(STEP, pilotIntent(world, intent, true));
      if (world.state.over) break;
      if (world.state.wave >= 3 && world.state.waveTime > 13) break;
    }
    return { screen: world.state.over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
  }
  // end: the reckless pilot flies until the lanes take the ship.
  for (let i = 0; i < END_LIMIT_SECONDS / STEP; i += 1) {
    if (world.step(STEP, pilotIntent(world, intent, false)) & EVENT_OVER) break;
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}
