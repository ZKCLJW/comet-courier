// Comet Courier's renderer: every sprite is drawn in code on the canvas — the dart-like
// courier ship, three rogue-drone silhouettes, glowing cargo cores, a parallax starfield
// over two nebula washes. Screens: title, play (with the arcade HUD) and game over.

import { COMBO, FIELD, FONT, PALETTE, SHIP, WAVE } from './config.js';
import { KIND_DRIFTER, KIND_HAULER, KIND_WEAVER } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackdrop(ctx, world, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, PALETTE.spaceFar);
  grad.addColorStop(1, PALETTE.space);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Nebula washes drift very slowly behind the starfield.
  ctx.save();
  ctx.globalAlpha = 0.5;
  const nx = ((t * 6) % (FIELD.width + 500)) - 250;
  let neb = ctx.createRadialGradient(nx, 210, 30, nx, 210, 330);
  neb.addColorStop(0, PALETTE.nebulaA);
  neb.addColorStop(1, 'rgba(29,42,94,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const mx = FIELD.width - (((t * 4) % (FIELD.width + 500)) - 250);
  neb = ctx.createRadialGradient(mx, 520, 30, mx, 520, 300);
  neb.addColorStop(0, PALETTE.nebulaB);
  neb.addColorStop(1, 'rgba(58,22,80,0)');
  ctx.fillStyle = neb;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.restore();
  for (const star of world.stars) {
    ctx.globalAlpha = 0.35 + star.depth * 0.6;
    ctx.fillStyle = '#dfe8ff';
    const s = star.depth > 0.8 ? 3 : 2;
    ctx.fillRect(star.x, star.y, s, s);
  }
  ctx.globalAlpha = 1;
  // Lane guides: the drift lanes the drones fly down.
  ctx.strokeStyle = 'rgba(120,150,255,0.07)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 90 + i * 118);
    ctx.lineTo(FIELD.width, 90 + i * 118);
    ctx.stroke();
  }
}

function drawShip(ctx, ship, t) {
  const blink = ship.invuln > 0 && Math.floor(t * 14) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Engine flame, length follows thrust.
  const flame = 16 + ship.thrust * 22 + Math.sin(t * 31) * 4;
  ctx.fillStyle = PALETTE.flame;
  ctx.beginPath();
  ctx.moveTo(-20, -6);
  ctx.lineTo(-20 - flame, 0);
  ctx.lineTo(-20, 6);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = blink ? 0.35 : 1;
  // Dart hull.
  ctx.fillStyle = PALETTE.ship;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(-6, -8);
  ctx.lineTo(-20, -20);
  ctx.lineTo(-16, -4);
  ctx.lineTo(-16, 4);
  ctx.lineTo(-20, 20);
  ctx.lineTo(-6, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.shipFin;
  ctx.beginPath();
  ctx.moveTo(6, -3);
  ctx.lineTo(-14, -17);
  ctx.lineTo(-12, -3);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(6, 3);
  ctx.lineTo(-14, 17);
  ctx.lineTo(-12, 3);
  ctx.closePath();
  ctx.fill();
  // Cockpit bead.
  ctx.fillStyle = '#eafffb';
  ctx.beginPath();
  ctx.arc(10, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (ship.invuln > 0) {
    ctx.save();
    ctx.strokeStyle = 'rgba(107,216,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, SHIP.radius + 10 + Math.sin(t * 9) * 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFoe(ctx, foe, t) {
  ctx.save();
  ctx.translate(foe.x, foe.y);
  if (foe.kind === KIND_DRIFTER) {
    // Jagged shard-drone.
    ctx.rotate(Math.sin(foe.phase) * 0.25);
    ctx.fillStyle = PALETTE.drifter;
    ctx.beginPath();
    ctx.moveTo(-22, 0);
    ctx.lineTo(-4, -16);
    ctx.lineTo(16, -10);
    ctx.lineTo(22, 4);
    ctx.lineTo(6, 15);
    ctx.lineTo(-12, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd7de';
    ctx.beginPath();
    ctx.arc(-2, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (foe.kind === KIND_WEAVER) {
    // Twin-rotor weaver.
    const spin = t * 18 + foe.phase;
    ctx.strokeStyle = PALETTE.weaver;
    ctx.lineWidth = 4;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 16 * Math.cos(spin), -14 + side * 0);
      ctx.lineTo(-side * 16 * Math.cos(spin), -14);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(side * 16 * Math.cos(spin + 1.2), 14);
      ctx.lineTo(-side * 16 * Math.cos(spin + 1.2), 14);
      ctx.stroke();
    }
    ctx.fillStyle = PALETTE.weaver;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(2, -11);
    ctx.lineTo(16, 0);
    ctx.lineTo(2, 11);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffe9ff';
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Hauler: a slab freighter drone with a health arc.
    ctx.fillStyle = PALETTE.hauler;
    roundRect(ctx, -34, -24, 68, 48, 9);
    ctx.fill();
    ctx.fillStyle = '#c25e1d';
    roundRect(ctx, -34, -24, 20, 48, 9);
    ctx.fill();
    ctx.fillStyle = '#fff1de';
    ctx.beginPath();
    ctx.arc(12, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,60,60,0.9)';
    for (let i = 0; i < foe.hp; i += 1) ctx.fillRect(-26 + i * 13, 30, 9, 5);
  }
  ctx.restore();
}

function drawCore(ctx, core, t) {
  ctx.save();
  ctx.translate(core.x, core.y);
  ctx.rotate(core.spin);
  const pulse = 1 + Math.sin(t * 6 + core.spin) * 0.12;
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.core;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 12);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#eaffef';
  ctx.beginPath();
  ctx.arc(0, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHud(ctx, world, best) {
  const s = world.state;
  ctx.save();
  ctx.fillStyle = 'rgba(7,10,28,0.72)';
  ctx.fillRect(0, 0, FIELD.width, 74);
  ctx.strokeStyle = 'rgba(120,150,255,0.25)';
  ctx.beginPath();
  ctx.moveTo(0, 74);
  ctx.lineTo(FIELD.width, 74);
  ctx.stroke();
  ctx.font = '700 30px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.textAlign = 'center';
  ctx.fillText('SCORE ' + s.score, FIELD.width / 2, 47);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 24px ' + FONT;
  ctx.fillText('WAVE ' + s.wave, 24, 46);
  ctx.font = '600 16px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  const remain = Math.max(0, WAVE.seconds - s.waveTime);
  ctx.fillText('NEXT ' + Math.ceil(remain) + 's', 24, 66);
  // Lives as ship pips in the top-right corner.
  ctx.textAlign = 'right';
  ctx.font = '700 20px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('LIVES', FIELD.width - 132, 46);
  for (let i = 0; i < s.lives; i += 1) {
    const x = FIELD.width - 104 + i * 38;
    ctx.fillStyle = PALETTE.ship;
    ctx.beginPath();
    ctx.moveTo(x + 14, 38);
    ctx.lineTo(x, 30);
    ctx.lineTo(x + 4, 38);
    ctx.lineTo(x, 46);
    ctx.closePath();
    ctx.fill();
  }
  ctx.font = '600 16px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('BEST ' + Math.max(best, s.score), FIELD.width - 24, 66);
  // Combo meter under the score when a chain is live.
  if (s.combo > 1) {
    const w = 190;
    const frac = Math.max(0, s.comboTime / COMBO.window);
    ctx.fillStyle = 'rgba(255,224,102,0.25)';
    roundRect(ctx, FIELD.width / 2 - w / 2, 56, w, 7, 3);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    roundRect(ctx, FIELD.width / 2 - w / 2, 56, w * frac, 7, 3);
    ctx.fill();
    ctx.font = '800 20px ' + FONT;
    ctx.fillStyle = '#ffe066';
    ctx.textAlign = 'left';
    ctx.fillText('x' + Math.floor(s.combo) + ' COMBO', FIELD.width / 2 + w / 2 + 12, 66);
  }
  ctx.restore();
}

function drawBanner(ctx, world) {
  const s = world.state;
  if (s.banner <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, s.banner);
  ctx.font = '900 64px ' + FONT;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.text;
  ctx.shadowColor = PALETTE.ship;
  ctx.shadowBlur = 26;
  ctx.fillText(s.bannerText, FIELD.width / 2, 300);
  ctx.shadowBlur = 0;
  ctx.font = '600 22px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('The lanes get busier. Hold your line.', FIELD.width / 2, 340);
  ctx.restore();
}

function drawPlay(ctx, world, best, t) {
  drawBackdrop(ctx, world, t);
  const s = world.state;
  for (const core of world.cores) if (core.active) drawCore(ctx, core, t);
  for (const bolt of world.bullets) {
    if (!bolt.active) continue;
    ctx.fillStyle = PALETTE.bullet;
    roundRect(ctx, bolt.x - 10, bolt.y - 3, 20, 6, 3);
    ctx.fill();
  }
  for (const foe of world.foes) if (foe.active) drawFoe(ctx, foe, t);
  if (!s.over) drawShip(ctx, s.ship, t);
  for (const spark of world.sparks) {
    if (!spark.active) continue;
    ctx.globalAlpha = Math.max(0, spark.life / spark.maxLife);
    ctx.fillStyle = spark.colour;
    ctx.fillRect(spark.x - spark.size / 2, spark.y - spark.size / 2, spark.size, spark.size);
  }
  ctx.globalAlpha = 1;
  if (s.flash > 0) {
    ctx.fillStyle = 'rgba(255,77,94,' + (s.flash * 0.5).toFixed(3) + ')';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  drawHud(ctx, world, best);
  drawBanner(ctx, world);
}

function panel(ctx, w, h) {
  const x = (FIELD.width - w) / 2;
  const y = (FIELD.height - h) / 2;
  ctx.fillStyle = 'rgba(10,14,36,0.88)';
  roundRect(ctx, x, y, w, h, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(87,247,214,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, world, best, t) {
  drawBackdrop(ctx, world, t);
  for (const foe of world.foes) if (foe.active) drawFoe(ctx, foe, t);
  drawShip(ctx, { ...world.state.ship, x: 300, y: 400 + Math.sin(t * 1.6) * 14, invuln: 0, thrust: 0.7 }, t);
  const { x, y } = panel(ctx, 700, 430);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 74px ' + FONT;
  ctx.fillStyle = PALETTE.ship;
  ctx.fillText('COMET', FIELD.width / 2, y + 105);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('COURIER', FIELD.width / 2, y + 182);
  ctx.font = '600 22px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('Blast the rogue drones. Bank their cargo cores.', FIELD.width / 2, y + 232);
  ctx.fillText('Chain kills to raise your combo — cores pay it out.', FIELD.width / 2, y + 264);
  ctx.font = '700 21px ' + FONT;
  ctx.fillStyle = PALETTE.bullet;
  ctx.fillText('ARROWS / WASD or MOUSE to fly · SPACE or CLICK to fire', FIELD.width / 2, y + 318);
  ctx.font = '800 26px ' + FONT;
  ctx.fillStyle = PALETTE.core;
  const pulse = 0.7 + Math.sin(t * 4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', FIELD.width / 2, y + 368);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = '700 20px ' + FONT;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('BEST SCORE ' + best, FIELD.width / 2, y + 402);
  }
  ctx.restore();
  void x;
}

function drawOver(ctx, world, best, t) {
  drawPlay(ctx, world, best, t);
  ctx.fillStyle = 'rgba(4,6,18,0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const { y } = panel(ctx, 620, 420);
  const s = world.state;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 62px ' + FONT;
  ctx.fillStyle = PALETTE.danger;
  ctx.fillText('GAME OVER', FIELD.width / 2, y + 92);
  ctx.font = '600 21px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(s.overReason || 'The run ended in the drift lanes.', FIELD.width / 2, y + 132);
  ctx.font = '800 44px ' + FONT;
  ctx.fillStyle = PALETTE.text;
  ctx.fillText('FINAL SCORE ' + s.score, FIELD.width / 2, y + 198);
  ctx.font = '700 23px ' + FONT;
  ctx.fillStyle = PALETTE.bullet;
  ctx.fillText('WAVES SURVIVED ' + s.wave + '   ·   DRONES DOWN ' + s.kills, FIELD.width / 2, y + 248);
  ctx.fillText('CORES BANKED ' + s.coresGot + '   ·   BEST COMBO x' + s.bestCombo, FIELD.width / 2, y + 286);
  ctx.font = '700 22px ' + FONT;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('BEST ' + Math.max(best, s.score), FIELD.width / 2, y + 330);
  ctx.font = '800 24px ' + FONT;
  ctx.fillStyle = PALETTE.core;
  const pulse = 0.7 + Math.sin(t * 4) * 0.3;
  ctx.globalAlpha = pulse;
  ctx.fillText('PRESS SPACE OR CLICK TO FLY AGAIN', FIELD.width / 2, y + 378);
  ctx.globalAlpha = 1;
  ctx.restore();
}

/** Draw one frame of the named screen over the world's current state. */
export function drawScreen(ctx, world, screen, best, t) {
  ctx.save();
  if (world.state.shake > 0 && screen === SCREEN_PLAY) {
    const m = world.state.shake;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  if (screen === SCREEN_TITLE) drawTitle(ctx, world, best, t);
  else if (screen === SCREEN_OVER) drawOver(ctx, world, best, t);
  else drawPlay(ctx, world, best, t);
  ctx.restore();
}
