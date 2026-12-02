// Screenshot scenes behind ?shot=start|play|wave|end. Each scene runs the real
// simulation forward from a fresh world with an autopilot at the controls, so the
// frame is a moment a real run passes through, and a fixed seed makes it repeatable.

import { FIELD, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 30;
const WAVE_LIMIT_SECONDS = 110;
const END_LIMIT_SECONDS = 400;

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

/** Stage the named scene in `world` and return the screen to draw plus the best score. */
export function stageShot(name, world) {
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
