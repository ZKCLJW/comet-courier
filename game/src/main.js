// Comet Courier entry point: wires the canvas, input, audio and world together,
// runs the fixed-step loop, and exposes the staged screenshot scenes (?shot=) plus
// a small test handle (window.__comet) the maker's smoke tests drive.

import { BEST_KEY, FIELD, STEP } from './config.js';
import { createWorld, EVENT_CORE, EVENT_HURT, EVENT_KILL, EVENT_OVER, EVENT_SHOOT, EVENT_WAVE } from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { drawScreen, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function loadBest() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private mode: the best score simply does not persist.
  }
}

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : undefined;

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let best = loadBest();
let screen = SCREEN_TITLE;
let accumulator = 0;
let lastStamp = null;
let announcedOver = false;

if (shotName) {
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = Math.max(best, staged.best);
  drawScreen(ctx, world, screen, best, 1.25);
  window.__shotReady = true;
} else {
  world.reset();
  requestAnimationFrame(loop);
}

function startRun() {
  audio.unlock();
  world.reset();
  screen = SCREEN_PLAY;
  announcedOver = false;
  if (status) status.textContent = 'Run started. Wave 1.';
}

function handleEvents(events) {
  if (events & EVENT_SHOOT) audio.shoot();
  if (events & EVENT_KILL) audio.kill(false);
  if (events & EVENT_CORE) audio.pickup();
  if (events & EVENT_HURT) audio.hurt();
  if (events & EVENT_WAVE) audio.wave();
  if (events & EVENT_OVER) {
    audio.over();
    screen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    if (status && !announcedOver) {
      status.textContent = 'Game over. Final score ' + world.state.score + '.';
      announcedOver = true;
    }
  }
}

function loop(stamp) {
  requestAnimationFrame(loop);
  if (lastStamp === null) lastStamp = stamp;
  let frame = (stamp - lastStamp) / 1000;
  lastStamp = stamp;
  if (frame > 0.25) frame = 0.25;
  const intent = input.poll();
  if (intent.pressed && screen !== SCREEN_PLAY) startRun();
  else if (intent.pressed) audio.unlock();

  if (screen === SCREEN_PLAY) {
    accumulator += frame;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      handleEvents(world.step(STEP, intent));
      if (world.state.over) break;
    }
    audio.tick(frame, true);
  } else if (screen === SCREEN_TITLE) {
    // The title idles the world with no firing so drones drift behind the panel.
    accumulator += frame;
    const idle = { x: 0, y: 0, firing: false, pointerActive: false, pointerX: 0, pointerY: 0, pressed: false };
    while (accumulator >= STEP) {
      accumulator -= STEP;
      world.step(STEP, idle);
      if (world.state.over) world.reset();
    }
  }
  drawScreen(ctx, world, screen, best, stamp / 1000);
}

// Test handle for the maker's headless checks: read state, start, steer, end a run.
window.__comet = {
  state() {
    const s = world.state;
    return {
      screen,
      score: s.score,
      lives: s.lives,
      wave: s.wave,
      kills: s.kills,
      coresGot: s.coresGot,
      over: s.over,
      shipX: Math.round(s.ship.x),
      shipY: Math.round(s.ship.y),
      foes: world.foes.filter((f) => f.active).length,
    };
  },
  start: startRun,
  setShip(x, y) {
    world.state.ship.x = x;
    world.state.ship.y = y;
  },
  forceEnd() {
    world.state.lives = 1;
    world.state.ship.invuln = 0;
    // Park a drifter on the ship so the real collision path ends the run.
    const foe = world.foes.find((f) => !f.active);
    if (foe) {
      foe.active = true;
      foe.kind = 'drifter';
      foe.x = world.state.ship.x + 4;
      foe.y = world.state.ship.y;
      foe.r = 20;
      foe.hp = 1;
      foe.speed = 0;
      foe.baseY = foe.y;
      foe.wobble = 0;
    }
    handleEvents(world.step(STEP, { x: 0, y: 0, firing: false, pointerActive: false, pointerX: 0, pointerY: 0, pressed: false }));
  },
};
