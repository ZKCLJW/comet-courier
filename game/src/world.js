// Comet Courier's simulation: the ship, its bolts, three kinds of rogue drone, the
// cargo cores they drop, and the sparks they burst into. Pure state and rules — no
// drawing, no DOM — so the screenshot stager can run it headless for fixed scenes.

import { BULLET, COMBO, CORE, FIELD, FOE, LIVES, POOL, SHIP, WAVE } from './config.js';
import { makeRandom, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_KILL = 1;
export const EVENT_HURT = 2;
export const EVENT_CORE = 4;
export const EVENT_WAVE = 8;
export const EVENT_OVER = 16;
export const EVENT_SHOOT = 32;

export const KIND_DRIFTER = 'drifter';
export const KIND_WEAVER = 'weaver';
export const KIND_HAULER = 'hauler';

function makePool(size, build) {
  const items = [];
  for (let i = 0; i < size; i += 1) items.push(build());
  return items;
}

function freeSlot(items) {
  for (let i = 0; i < items.length; i += 1) if (!items[i].active) return items[i];
  return null;
}

export function createWorld(seed) {
  const rand = makeRandom(seed === undefined ? (Date.now() % 2147483647) + 1 : seed);
  const state = {
    time: 0,
    score: 0,
    lives: LIVES,
    wave: 1,
    waveTime: 0,
    kills: 0,
    coresGot: 0,
    combo: 1,
    comboTime: 0,
    bestCombo: 1,
    over: false,
    overReason: '',
    shake: 0,
    flash: 0,
    banner: 0, // seconds of "WAVE N" banner left to show
    bannerText: '',
    ship: { x: SHIP.startX, y: FIELD.height / 2, vx: 0, vy: 0, fireCd: 0, invuln: 0, thrust: 0 },
    spawnCd: 0.8,
    events: EVENT_NONE,
  };
  const foes = makePool(POOL.foes, () => ({ active: false, kind: KIND_DRIFTER, x: 0, y: 0, hp: 1, r: 20, speed: 0, phase: 0, wobble: 0, baseY: 0, grazed: false }));
  const bullets = makePool(POOL.bullets, () => ({ active: false, x: 0, y: 0, life: 0 }));
  const cores = makePool(POOL.cores, () => ({ active: false, x: 0, y: 0, vx: 0, life: 0, spin: 0 }));
  const sparks = makePool(POOL.sparks, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 3, colour: '#fff' }));
  const stars = makePool(POOL.stars, () => ({ active: true, x: 0, y: 0, depth: 0.3 }));
  for (const star of stars) {
    star.x = rand() * FIELD.width;
    star.y = rand() * FIELD.height;
    star.depth = 0.25 + rand() * 0.75;
  }

  function burst(x, y, colour, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const s = freeSlot(sparks);
      if (!s) return;
      const angle = rand() * Math.PI * 2;
      const v = speed * (0.3 + rand() * 0.9);
      s.active = true;
      s.x = x;
      s.y = y;
      s.vx = Math.cos(angle) * v;
      s.vy = Math.sin(angle) * v;
      s.maxLife = 0.35 + rand() * 0.5;
      s.life = s.maxLife;
      s.size = 2 + rand() * 4;
      s.colour = colour;
    }
  }

  function spawnFoe() {
    const foe = freeSlot(foes);
    if (!foe) return;
    const w = state.wave;
    const haulerOdds = w >= 2 ? 0.1 + w * 0.012 : 0;
    const weaverOdds = 0.24 + w * 0.03;
    const roll = rand();
    const kind = roll < haulerOdds ? KIND_HAULER : roll < haulerOdds + weaverOdds ? KIND_WEAVER : KIND_DRIFTER;
    const spec = FOE[kind];
    foe.active = true;
    foe.kind = kind;
    foe.hp = spec.hp + (kind === KIND_HAULER && w >= 6 ? 1 : 0);
    foe.r = spec.radius;
    foe.speed = spec.speed * (1 + (w - 1) * 0.055) * range(rand, 0.9, 1.12);
    foe.wobble = spec.wobble;
    foe.x = FIELD.width + spec.radius + 10;
    foe.baseY = range(rand, 70, FIELD.height - 70);
    foe.y = foe.baseY;
    foe.phase = rand() * Math.PI * 2;
    foe.grazed = false;
  }

  function dropCore(x, y, guaranteed) {
    if (!guaranteed && rand() > CORE.dropChance) return;
    const core = freeSlot(cores);
    if (!core) return;
    core.active = true;
    core.x = x;
    core.y = y;
    core.vx = -CORE.drift;
    core.life = CORE.life;
    core.spin = rand() * Math.PI * 2;
  }

  function killFoe(foe) {
    foe.active = false;
    state.kills += 1;
    state.combo = Math.min(COMBO.max, state.combo + 0.5);
    state.comboTime = COMBO.window;
    state.bestCombo = Math.max(state.bestCombo, Math.floor(state.combo));
    const gained = Math.round(FOE[foe.kind].points * Math.floor(state.combo));
    state.score += gained;
    burst(foe.x, foe.y, foe.kind === KIND_HAULER ? '#ff8a3c' : foe.kind === KIND_WEAVER ? '#c86bff' : '#ff5d7a', foe.kind === KIND_HAULER ? 30 : 16, foe.kind === KIND_HAULER ? 320 : 240);
    state.shake = Math.min(10, state.shake + (foe.kind === KIND_HAULER ? 6 : 2.5));
    dropCore(foe.x, foe.y, foe.kind === KIND_HAULER);
    state.events |= EVENT_KILL;
  }

  function hurtShip() {
    const ship = state.ship;
    state.lives -= 1;
    state.combo = 1;
    state.comboTime = 0;
    state.shake = 12;
    state.flash = 0.35;
    burst(ship.x, ship.y, '#57f7d6', 26, 300);
    state.events |= EVENT_HURT;
    if (state.lives <= 0) {
      state.over = true;
      state.overReason = 'The courier went down in the drift lanes.';
      state.events |= EVENT_OVER;
      burst(ship.x, ship.y, '#ffb347', 46, 380);
    } else {
      ship.invuln = SHIP.invulnerable;
    }
  }

  function step(dt, intent) {
    state.events = EVENT_NONE;
    if (state.over) {
      updateSparks(dt);
      return state.events;
    }
    state.time += dt;
    const ship = state.ship;

    // Ship movement: pointer steering wins when the pointer has moved; keys add on top.
    let ax = intent.x * SHIP.accel;
    let ay = intent.y * SHIP.accel;
    if (intent.pointerActive && (intent.x === 0 && intent.y === 0)) {
      const dx = intent.pointerX - ship.x;
      const dy = intent.pointerY - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const want = Math.min(SHIP.speed, dist * 7);
        ship.vx = (dx / dist) * want;
        ship.vy = (dy / dist) * want;
      } else {
        ship.vx *= 0.8;
        ship.vy *= 0.8;
      }
    } else {
      ship.vx += ax * dt;
      ship.vy += ay * dt;
      const damp = Math.pow(0.0015, dt);
      if (intent.x === 0) ship.vx *= damp;
      if (intent.y === 0) ship.vy *= damp;
      const v = Math.hypot(ship.vx, ship.vy);
      if (v > SHIP.speed) {
        ship.vx = (ship.vx / v) * SHIP.speed;
        ship.vy = (ship.vy / v) * SHIP.speed;
      }
    }
    ship.x = Math.min(FIELD.width - 60, Math.max(44, ship.x + ship.vx * dt));
    ship.y = Math.min(FIELD.height - 44, Math.max(96, ship.y + ship.vy * dt));
    ship.thrust = Math.min(1, Math.hypot(ship.vx, ship.vy) / SHIP.speed);
    if (ship.invuln > 0) ship.invuln -= dt;

    // Firing.
    ship.fireCd -= dt;
    const interval = state.wave >= 4 ? SHIP.fireIntervalFast : SHIP.fireInterval;
    if (intent.firing && ship.fireCd <= 0) {
      ship.fireCd = interval;
      const bolt = freeSlot(bullets);
      if (bolt) {
        bolt.active = true;
        bolt.x = ship.x + 24;
        bolt.y = ship.y;
        bolt.life = BULLET.life;
        state.events |= EVENT_SHOOT;
      }
    }

    // Wave clock.
    state.waveTime += dt;
    if (state.banner > 0) state.banner -= dt;
    if (state.waveTime >= WAVE.seconds) {
      state.waveTime = 0;
      state.score += WAVE.clearBonus;
      if (state.wave < WAVE.max) state.wave += 1;
      state.banner = 2;
      state.bannerText = 'WAVE ' + state.wave;
      state.events |= EVENT_WAVE;
    }

    // Combo decay.
    if (state.comboTime > 0) {
      state.comboTime -= dt;
      if (state.comboTime <= 0) state.combo = 1;
    }

    // Spawning.
    state.spawnCd -= dt;
    if (state.spawnCd <= 0) {
      spawnFoe();
      const gap = Math.max(FOE.gapMin, FOE.gapStart - (state.wave - 1) * FOE.gapPerWave);
      state.spawnCd = gap * range(rand, 0.7, 1.3);
    }

    // Bullets.
    for (const bolt of bullets) {
      if (!bolt.active) continue;
      bolt.x += BULLET.speed * dt;
      bolt.life -= dt;
      if (bolt.life <= 0 || bolt.x > FIELD.width + 20) bolt.active = false;
    }

    // Foes: drift left, wobble on their own sine, collide with bolts and the ship.
    for (const foe of foes) {
      if (!foe.active) continue;
      foe.phase += dt * foe.wobble;
      foe.x -= foe.speed * dt;
      foe.y = foe.baseY + Math.sin(foe.phase) * (foe.kind === KIND_WEAVER ? 74 : 30);
      if (foe.x < -foe.r - 16) {
        foe.active = false;
        continue;
      }
      for (const bolt of bullets) {
        if (!bolt.active) continue;
        const d = Math.hypot(bolt.x - foe.x, bolt.y - foe.y);
        if (d < foe.r + BULLET.radius) {
          bolt.active = false;
          foe.hp -= 1;
          burst(bolt.x, bolt.y, '#ffe066', 4, 160);
          if (foe.hp <= 0) killFoe(foe);
          break;
        }
      }
      if (!foe.active) continue;
      const dShip = Math.hypot(ship.x - foe.x, ship.y - foe.y);
      if (dShip < foe.r + SHIP.radius - 4) {
        killFoeSilent(foe);
        if (ship.invuln <= 0) hurtShip();
        if (state.over) return state.events;
      } else if (!foe.grazed && dShip < foe.r + SHIP.radius + COMBO.nearMissDist && foe.x < ship.x) {
        foe.grazed = true;
        state.score += COMBO.nearMiss;
      }
    }

    // Cores drift toward the left edge; flying through one banks it.
    for (const core of cores) {
      if (!core.active) continue;
      core.x += core.vx * dt;
      core.spin += dt * 3;
      core.life -= dt;
      if (core.life <= 0 || core.x < -20) {
        core.active = false;
        continue;
      }
      const dx = ship.x - core.x;
      const dy = ship.y - core.y;
      const d = Math.hypot(dx, dy);
      if (d < 120) {
        // Magnet pull: cores reward a small detour, not a lucky pass.
        core.x += (dx / (d + 1)) * 260 * dt;
        core.y += (dy / (d + 1)) * 260 * dt;
      }
      if (d < SHIP.radius + CORE.radius + 6) {
        core.active = false;
        state.coresGot += 1;
        state.score += CORE.points * Math.floor(state.combo);
        burst(core.x, core.y, '#6bff8f', 10, 170);
        state.events |= EVENT_CORE;
      }
    }

    updateSparks(dt);
    // Starfield scroll, faster layers nearer.
    for (const star of stars) {
      star.x -= (30 + star.depth * 130) * dt;
      if (star.x < -2) {
        star.x = FIELD.width + 2;
        star.y = rand() * FIELD.height;
      }
    }
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 26);
    if (state.flash > 0) state.flash -= dt;
    return state.events;
  }

  function killFoeSilent(foe) {
    foe.active = false;
    burst(foe.x, foe.y, '#ff5d7a', 18, 260);
  }

  function updateSparks(dt) {
    for (const s of sparks) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.92;
      s.vy *= 0.92;
    }
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.waveTime = 0;
    state.kills = 0;
    state.coresGot = 0;
    state.combo = 1;
    state.comboTime = 0;
    state.bestCombo = 1;
    state.over = false;
    state.overReason = '';
    state.shake = 0;
    state.flash = 0;
    state.banner = 2;
    state.bannerText = 'WAVE 1';
    state.ship.x = SHIP.startX;
    state.ship.y = FIELD.height / 2;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.fireCd = 0;
    state.ship.invuln = 0;
    state.spawnCd = 0.8;
    for (const f of foes) f.active = false;
    for (const b of bullets) b.active = false;
    for (const c of cores) c.active = false;
    for (const s of sparks) s.active = false;
  }

  return { state, foes, bullets, cores, sparks, stars, step, reset, burst };
}
