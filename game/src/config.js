// Comet Courier tuning: every number and colour the game runs on lives here, so the
// world, the renderer and the screenshot stager all read the same playfield. The field
// is a fixed 1280x720 logical space; the renderer letterboxes it to the window.

export const FIELD = { width: 1280, height: 720, margin: 26 };

/** Fixed simulation step in seconds: 60 updates a second at any display rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 17,
  speed: 430,
  accel: 2600,
  fireInterval: 0.16,
  fireIntervalFast: 0.105,
  invulnerable: 1.6,
  startX: 170,
};

export const BULLET = { speed: 880, radius: 5, life: 1.4 };

export const LIVES = 3;

/** Seconds a wave lasts before the wave banner and the next, harder wave. */
export const WAVE = { seconds: 26, max: 9, clearBonus: 150 };

export const FOE = {
  // Spawn pacing: the gap between spawns shrinks as waves climb.
  gapStart: 1.05,
  gapPerWave: 0.085,
  gapMin: 0.34,
  // Kind weights shift toward weavers and haulers on later waves.
  drifter: { radius: 20, hp: 1, speed: 150, points: 40, wobble: 2.4 },
  weaver: { radius: 16, hp: 1, speed: 205, points: 70, wobble: 5.2 },
  hauler: { radius: 34, hp: 4, speed: 82, points: 160, wobble: 0.7 },
};

export const CORE = {
  radius: 11,
  drift: 120,
  points: 50,
  // A core dropped by a kill fades after this long; haulers always drop one.
  life: 6,
  dropChance: 0.34,
};

export const COMBO = { window: 2.2, max: 5, nearMiss: 6, nearMissDist: 46 };

export const POOL = { foes: 48, bullets: 96, cores: 24, sparks: 260, stars: 130 };

export const PALETTE = {
  space: '#070a1c',
  spaceFar: '#0d1230',
  nebulaA: '#1d2a5e',
  nebulaB: '#3a1650',
  ship: '#57f7d6',
  shipFin: '#2bb3ff',
  flame: '#ffb347',
  bullet: '#ffe066',
  drifter: '#ff5d7a',
  weaver: '#c86bff',
  hauler: '#ff8a3c',
  core: '#6bff8f',
  shield: '#6bd8ff',
  text: '#f2f6ff',
  muted: '#93a0c4',
  danger: '#ff4d5e',
  panel: '#101736',
};

export const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';

/** localStorage key for the best score between visits (this browser only). */
export const BEST_KEY = 'comet-courier.best';
