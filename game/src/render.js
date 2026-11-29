// Ember Clash — everything the eye sees.
// One file, one job: draw the dusk rooftop stage, the two fighters (each a
// distinct procedural silhouette), hit sparks, projectiles and all of the UI:
// health bars, timer, round pips, meters, banners and the title screen.

import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';
import { STATES } from './fighters.js';

const TAU = Math.PI * 2;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

// ---------------------------------------------------------------- stage
export function drawStage(ctx, time) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#1b1440');
  sky.addColorStop(0.45, '#5b2a6e');
  sky.addColorStop(0.72, '#c65a3c');
  sky.addColorStop(1, '#2a1a33');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Low sun and drifting clouds.
  ctx.fillStyle = '#ffb36b';
  ellipse(ctx, 700, 210, 46, 46);
  ctx.fillStyle = 'rgba(255, 179, 107, 0.25)';
  ellipse(ctx, 700, 210, 70, 70);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  for (let i = 0; i < 3; i++) {
    const cx = ((time * 0.06 + i * 340) % 1100) - 70;
    ellipse(ctx, cx, 70 + i * 34, 64, 12);
    ellipse(ctx, cx + 30, 76 + i * 34, 44, 10);
  }

  // Skyline silhouettes, two depths so the stage never fights the sprites.
  ctx.fillStyle = '#241a3d';
  skyline(ctx, 0, 300, 0.55, 7);
  ctx.fillStyle = '#17102c';
  skyline(ctx, 0, 330, 0.8, 11);

  // Rooftop floor.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  floor.addColorStop(0, '#4a3b52');
  floor.addColorStop(0.12, '#3a2f42');
  floor.addColorStop(1, '#241d2b');
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = '#5d4a68';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 5);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  for (let x = 40; x < VIEW_W; x += 90) ctx.fillRect(x, GROUND_Y + 26, 46, 3);
  // Roof edge and antenna on the left, a water tower on the right.
  ctx.fillStyle = '#17102c';
  ctx.fillRect(28, GROUND_Y - 96, 10, 96);
  ctx.fillRect(20, GROUND_Y - 104, 26, 8);
  ctx.fillRect(880, GROUND_Y - 78, 52, 78);
  ctx.beginPath();
  ctx.moveTo(872, GROUND_Y - 78);
  ctx.lineTo(906, GROUND_Y - 104);
  ctx.lineTo(940, GROUND_Y - 78);
  ctx.closePath();
  ctx.fill();
}

function skyline(ctx, x0, base, seed, count) {
  let x = x0;
  let s = seed;
  for (let i = 0; i < count; i++) {
    s = (s * 16807) % 2147483647;
    const w = 60 + (s % 70);
    const h = 60 + (s % 150);
    ctx.fillRect(x, base - h, w, h);
    if (s % 3 === 0) ctx.fillRect(x + w * 0.3, base - h - 18, w * 0.25, 18);
    x += w + 8;
  }
}

// ---------------------------------------------------------------- fighters
function poseOf(f, time) {
  // Returns lean / crouch / arm pose numbers for the fighter's current state.
  const bob = Math.sin(time * 0.09 + f.idleSeed) * 2;
  const p = { lean: 0, crouch: 0, bob, armFront: 0, armBack: 0, legSwing: 0, airborne: f.airborne };
  switch (f.state) {
    case STATES.WALK: p.legSwing = Math.sin(f.walkCycle * 2.4) * 0.5; p.lean = 0.08; break;
    case STATES.JUMP: p.lean = -0.12; p.crouch = -0.1; break;
    case STATES.DASH: p.lean = 0.35; p.crouch = 0.12; break;
    case STATES.BLOCK: p.crouch = 0.22; p.lean = -0.1; p.armFront = 0.9; p.armBack = 0.9; break;
    case STATES.JAB: p.armFront = f.stateFrame < 4 ? 1 : 0.4; p.lean = 0.18; break;
    case STATES.HEAVY: p.armFront = f.stateFrame < 11 ? -0.9 : 1.2; p.lean = f.stateFrame < 11 ? -0.25 : 0.3; break;
    case STATES.SPECIAL: p.armFront = 1; p.lean = 0.3; p.crouch = 0.1; break;
    case STATES.HIT: p.lean = -0.3; p.crouch = 0.08; break;
    case STATES.WIN: p.armFront = -1.4; p.lean = -0.08; break;
    default: break;
  }
  return p;
}

export function drawFighter(ctx, f, time) {
  const d = f.def;
  const p = poseOf(f, time);
  ctx.save();
  ctx.translate(f.x, f.y);
  if (f.state === STATES.KO) {
    // Fallen flat on the rooftop.
    ctx.scale(f.facing, 1);
    ctx.globalAlpha = 0.95;
    ctx.fillStyle = d.dark;
    rr(ctx, -58, -16, 116, 26, 12);
    ctx.fill();
    ctx.fillStyle = d.body;
    ellipse(ctx, -52, -14, 18, 13); // head
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.moveTo(-64, -26); ctx.lineTo(-56, -40); ctx.lineTo(-48, -26); ctx.closePath(); ctx.fill();
    ctx.restore();
    return;
  }
  ctx.scale(f.facing, 1);
  const h = d.height * (1 - p.crouch * 0.25);
  const hipY = -h * 0.48;
  const shoulderY = -h * 0.82;
  const headY = -h * 0.94;
  const bulk = d.bulk;

  // Tail: Sable's long thin whip, Ember's big bushy brush.
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = d.id === 'sable' ? 7 : 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-12 * bulk, hipY + 6);
  const wag = Math.sin(time * 0.12 + f.idleSeed) * 8;
  ctx.quadraticCurveTo(-42 * bulk, hipY - 6 + wag, -58 * bulk, hipY - 26 + wag);
  ctx.stroke();
  if (d.id === 'ember') {
    ctx.strokeStyle = d.trim;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-52 * bulk, hipY - 22 + wag);
    ctx.quadraticCurveTo(-58 * bulk, hipY - 26 + wag, -62 * bulk, hipY - 30 + wag);
    ctx.stroke();
  }

  // Legs.
  ctx.fillStyle = d.dark;
  const swing = p.legSwing * 14;
  const crouchDrop = p.crouch * 10;
  rr(ctx, -10 * bulk - swing * 0.4, hipY + crouchDrop, 12 * bulk, -hipY + 4 - crouchDrop, 5); ctx.fill();
  rr(ctx, -2 * bulk + swing * 0.4, hipY + crouchDrop, 12 * bulk, -hipY + 4 - crouchDrop, 5); ctx.fill();
  // Feet.
  ctx.fillStyle = d.trim;
  rr(ctx, -14 * bulk - swing * 0.4, -8, 18 * bulk, 8, 3); ctx.fill();
  rr(ctx, -2 * bulk + swing * 0.4, -8, 18 * bulk, 8, 3); ctx.fill();

  // Torso, leaning with the pose.
  ctx.save();
  ctx.translate(0, hipY);
  ctx.rotate(p.lean);
  ctx.fillStyle = d.body;
  rr(ctx, -15 * bulk, shoulderY - hipY - 6, 30 * bulk, hipY - shoulderY + 16, 12);
  ctx.fill();
  // Chest trim stripe.
  ctx.fillStyle = d.trim;
  ctx.fillRect(-15 * bulk, shoulderY - hipY + 8, 30 * bulk, 4);
  // Back arm.
  ctx.strokeStyle = d.dark;
  ctx.lineWidth = 9 * bulk;
  ctx.beginPath();
  ctx.moveTo(-4, shoulderY - hipY + 8);
  ctx.lineTo(-16 - p.armBack * 8, shoulderY - hipY + 26 + p.armBack * 6);
  ctx.stroke();
  // Front arm: reaches forward when striking.
  const reach = 14 + p.armFront * 34;
  ctx.strokeStyle = d.body;
  ctx.lineWidth = 10 * bulk;
  ctx.beginPath();
  ctx.moveTo(6, shoulderY - hipY + 8);
  ctx.lineTo(reach, shoulderY - hipY + 14 - p.armFront * 12);
  ctx.stroke();
  // Fist / paw.
  ctx.fillStyle = d.accent;
  ellipse(ctx, reach + 4, shoulderY - hipY + 14 - p.armFront * 12, 8 * bulk, 8 * bulk);
  ctx.restore();

  // Head with ears — Sable's tall pointed ears, Ember's wide fox ears.
  ctx.fillStyle = d.body;
  ellipse(ctx, 4, headY + p.bob * 0.4, 15 * bulk, 14);
  ctx.fillStyle = d.dark;
  if (d.id === 'sable') {
    ctx.beginPath(); ctx.moveTo(-6, headY - 10); ctx.lineTo(-2, headY - 30); ctx.lineTo(4, headY - 11); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, headY - 11); ctx.lineTo(14, headY - 30); ctx.lineTo(18, headY - 10); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath(); ctx.moveTo(-8, headY - 8); ctx.lineTo(-4, headY - 28); ctx.lineTo(8, headY - 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, headY - 12); ctx.lineTo(18, headY - 28); ctx.lineTo(20, headY - 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = d.trim;
    ctx.beginPath(); ctx.moveTo(-4, headY - 20); ctx.lineTo(-1, headY - 26); ctx.lineTo(4, headY - 13); ctx.closePath(); ctx.fill();
  }
  // Eye: a bright slit that reads at a glance.
  ctx.fillStyle = d.accent;
  ellipse(ctx, 10, headY - 2 + p.bob * 0.4, 4, 2.6);
  // Snout.
  ctx.fillStyle = d.dark;
  ellipse(ctx, 16, headY + 5 + p.bob * 0.4, 6, 4);
  ctx.restore();
}

// ---------------------------------------------------------------- effects
export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.max);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y - s.size);
    ctx.lineTo(s.x + s.size * 0.4, s.y);
    ctx.lineTo(s.x, s.y + s.size);
    ctx.lineTo(s.x - s.size * 0.4, s.y);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size * 0.35, 0, TAU);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 2);
    g.addColorStop(0, '#fff3b0');
    g.addColorStop(0.5, '#ff7b2f');
    g.addColorStop(1, 'rgba(255, 60, 20, 0)');
    ctx.fillStyle = g;
    ellipse(ctx, p.x, p.y, p.radius * 2, p.radius * 2);
    ctx.fillStyle = '#ffe66d';
    ellipse(ctx, p.x, p.y, p.radius * 0.6, p.radius * 0.6);
  }
}

// ---------------------------------------------------------------- UI
function healthBar(ctx, x, y, w, health, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x - 3, y - 3, w + 6, 26, 6); ctx.fill();
  ctx.fillStyle = '#2a1020';
  rr(ctx, x, y, w, 20, 4); ctx.fill();
  const hw = (w * Math.max(0, health)) / 100;
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  if (flip) { rr(ctx, x + w - hw, y, hw, 20, 4); } else { rr(ctx, x, y, hw, 20, 4); }
  ctx.fill();
}

function meterBar(ctx, x, y, w, meter, color, flip) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, x - 2, y - 2, w + 4, 10, 4); ctx.fill();
  ctx.fillStyle = '#1c1430';
  rr(ctx, x, y, w, 6, 3); ctx.fill();
  const mw = (w * meter) / 100;
  ctx.fillStyle = color;
  if (flip) rr(ctx, x + w - mw, y, mw, 6, 3); else rr(ctx, x, y, mw, 6, 3);
  ctx.fill();
  if (meter >= 50) {
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = flip ? 'right' : 'left';
    ctx.fillText('SPECIAL READY', flip ? x + w : x, y + 20);
  }
}

function roundPip(ctx, x, y, won, color) {
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, TAU);
  ctx.fillStyle = won ? color : 'rgba(255,255,255,0.18)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

export function drawHUD(ctx, p1, p2, timeLeft, round) {
  ctx.textBaseline = 'alphabetic';
  // Names.
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(p1.def.name, 40, 44);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, VIEW_W - 40, 44);
  // Health bars.
  healthBar(ctx, 40, 52, 360, p1.health, p1.def.accent, false);
  healthBar(ctx, VIEW_W - 400, 52, 360, p2.health, p2.def.accent, true);
  // Timer.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  rr(ctx, VIEW_W / 2 - 34, 48, 68, 44, 8); ctx.fill();
  ctx.fillStyle = '#ffe66d';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(timeLeft))), VIEW_W / 2, 80);
  // Round pips.
  roundPip(ctx, 40, 96, p1.roundsWon >= 1, p1.def.accent);
  roundPip(ctx, 60, 96, p1.roundsWon >= 2, p1.def.accent);
  roundPip(ctx, VIEW_W - 40, 96, p2.roundsWon >= 1, p2.def.accent);
  roundPip(ctx, VIEW_W - 60, 96, p2.roundsWon >= 2, p2.def.accent);
  // Meters.
  meterBar(ctx, 40, 104, 180, p1.meter, p1.def.accent, false);
  meterBar(ctx, VIEW_W - 220, 104, 180, p2.meter, p2.def.accent, true);
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText(`ROUND ${round}`, 40, 140);
}

export function drawBanner(ctx, lines) {
  // lines: [{text, size, color, y}] — big centered announcements.
  ctx.textAlign = 'center';
  for (const line of lines) {
    ctx.font = `bold ${line.size}px system-ui, sans-serif`;
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.strokeText(line.text, VIEW_W / 2, line.y);
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, VIEW_W / 2, line.y);
  }
}

// ---------------------------------------------------------------- menu
export function drawMenu(ctx, time, selected) {
  ctx.fillStyle = 'rgba(12, 8, 28, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 84px system-ui, sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.6)';
  ctx.strokeText('EMBER CLASH', VIEW_W / 2, 150);
  const title = ctx.createLinearGradient(VIEW_W / 2 - 260, 0, VIEW_W / 2 + 260, 0);
  title.addColorStop(0, '#b7a8ff');
  title.addColorStop(0.5, '#ffe66d');
  title.addColorStop(1, '#ff7b2f');
  ctx.fillStyle = title;
  ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player arena duel on the rooftops at dusk', VIEW_W / 2, 192);

  // Mode cards.
  const cards = [
    { key: '1', title: 'VS CPU', sub: 'Sable vs Ember, computer plays P2', y: 250 },
    { key: '2', title: '2 PLAYERS', sub: 'Same keyboard — P1 left, P2 right', y: 330 },
  ];
  for (const [i, c] of cards.entries()) {
    const active = selected === i;
    ctx.fillStyle = active ? 'rgba(255, 230, 109, 0.92)' : 'rgba(255,255,255,0.12)';
    rr(ctx, VIEW_W / 2 - 220, c.y, 440, 56, 10); ctx.fill();
    ctx.fillStyle = active ? '#1c1430' : '#ffffff';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${c.key}  ${c.title}`, VIEW_W / 2 - 200, c.y + 25);
    ctx.font = '15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(c.sub, VIEW_W / 2 + 200, c.y + 25);
  }
  ctx.textAlign = 'center';
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Press 1 or 2 to fight — Enter starts the highlighted mode', VIEW_W / 2, 420);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('P1: A/D move · W jump · S block · F jab · G heavy · H special · double-tap A/D dash', VIEW_W / 2, 452);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · J jab · K heavy · L special · double-tap ←/→ dash', VIEW_W / 2, 474);
  ctx.fillText('First to 2 rounds wins · 60 second rounds · M mutes sound', VIEW_W / 2, 496);
}
