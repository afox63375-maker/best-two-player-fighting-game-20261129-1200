// Ember Clash — the game itself.
// One file, one job: own the loop, the match flow (menu → rounds → winner)
// and the glue between input, fighters, combat, rendering, sound and the CPU.
// Deterministic screenshot poses live here too: ?shot=cover|special|ko|menu
// freezes the game in a posed frame so a screenshot is reproducible.

import { FIGHTER_DEFS, GROUND_Y, ROUND_TIME, ROUNDS_TO_WIN, VIEW_H, VIEW_W } from './config.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { Fighter, STATES } from './fighters.js';
import { Combat } from './combat.js';
import { CPU } from './ai.js';
import { SoundBank } from './audio.js';
import { drawBanner, drawFighter, drawHUD, drawMenu, drawProjectiles, drawSparks, drawStage } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const input = new Input();
const sounds = new SoundBank();
const cpu = new CPU();

const p1 = new Fighter(FIGHTER_DEFS.sable, 320, 1);
const p2 = new Fighter(FIGHTER_DEFS.ember, 640, -1);
p1._foe = p2;
p2._foe = p1;

const combat = new Combat(onHit, onCast);

function onCast(caster) {
  sounds.special();
  const hx = caster.x + caster.facing * (caster.halfWidth + 30);
  burst(hx, caster.y - caster.def.height * 0.55, '#ff7b2f', 8, 7);
}

let screen = 'menu';        // menu | intro | fight | roundEnd | matchEnd
let mode = 'cpu';           // cpu | human
let selectedMode = 0;       // menu highlight: 0 = VS CPU, 1 = 2 PLAYERS
let round = 1;
let timeLeft = ROUND_TIME;
let frame = 0;
let hitstop = 0;            // frozen frames after a hit lands
let shake = 0;              // pixels of screen shake, decays each frame
let sparks = [];
let banner = null;          // {lines, until} drawn over the fight
let phaseTimer = 0;         // frames left in intro / roundEnd / matchEnd
let roundWinner = null;
let matchWinner = null;
let frozenShot = null;      // ?shot= pose: the simulation never advances

function announce(text) {
  statusEl.textContent = text;
}

function burst(x, y, color, count, size) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1 + Math.random() * 4;
    sparks.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
      life: 14 + Math.random() * 10, max: 24, color, size: size * (0.6 + Math.random() * 0.8),
    });
  }
}

function onHit({ attacker, defender, move, kind, blocked, x, y }) {
  hitstop = move.hitstop;
  shake = blocked ? 3 : 6 + move.damage * 0.4;
  const color = blocked ? '#9db4ff' : (kind === 'special' ? '#ffe66d' : '#ffffff');
  burst(x, y, color, blocked ? 8 : 10 + move.damage, blocked ? 5 : 6 + move.damage * 0.5);
  if (blocked) sounds.block();
  else if (kind === 'jab') sounds.jab();
  else if (kind === 'heavy') sounds.heavy();
  else sounds.special();
  if (defender.health <= 0) endRound(attacker);
}

function startMatch() {
  p1.roundsWon = 0;
  p2.roundsWon = 0;
  round = 1;
  cpu.reset();
  combat.reset();
  startRound();
}

function startRound() {
  p1.reset(320, 1);
  p2.reset(640, -1);
  sparks = [];
  combat.reset();
  timeLeft = ROUND_TIME;
  roundWinner = null;
  screen = 'intro';
  phaseTimer = 90;
  banner = { lines: [{ text: `ROUND ${round}`, size: 56, color: '#ffe66d', y: 240 }], until: 90 };
  sounds.bell();
  announce(`Round ${round}. ${p1.def.name} versus ${p2.def.name}. Fight!`);
}

function endRound(winner) {
  roundWinner = winner;
  winner.roundsWon++;
  winner.state = STATES.WIN;
  winner.stateFrame = 0;
  const loser = winner === p1 ? p2 : p1;
  if (loser.state !== STATES.KO) { loser.state = STATES.KO; loser.stateFrame = 0; }
  sounds.ko();
  screen = 'roundEnd';
  phaseTimer = 150;
  const label = winner.roundsWon >= ROUNDS_TO_WIN ? 'MATCH' : `ROUND ${round}`;
  banner = {
    lines: [
      { text: 'K.O.!', size: 72, color: '#ff5a3c', y: 220 },
      { text: `${winner.def.name} TAKES ${label}`, size: 30, color: '#ffffff', y: 272 },
    ],
    until: 150,
  };
  announce(`${winner.def.name} wins round ${round} by knockout.`);
}

function endRoundOnTime() {
  const winner = p1.health === p2.health ? null : (p1.health > p2.health ? p1 : p2);
  if (!winner) {
    // A drawn round: replay it, nobody scores.
    banner = { lines: [{ text: 'DRAW', size: 64, color: '#ffffff', y: 240 }], until: 120 };
    screen = 'roundEnd';
    phaseTimer = 120;
    roundWinner = 'draw';
    announce('Round drawn. Replay the round.');
    return;
  }
  endRound(winner);
  banner.lines[0] = { text: 'TIME UP!', size: 72, color: '#ffe66d', y: 220 };
}

function endMatch() {
  matchWinner = roundWinner;
  screen = 'matchEnd';
  phaseTimer = 0;
  banner = {
    lines: [
      { text: `${matchWinner.def.name} WINS!`, size: 64, color: '#ffe66d', y: 220 },
      { text: matchWinner.def.title, size: 24, color: '#ffffff', y: 262 },
      { text: 'Press R for a rematch', size: 20, color: 'rgba(255,255,255,0.8)', y: 300 },
    ],
    until: Infinity,
  };
  announce(`${matchWinner.def.name} wins the match.`);
}

function humanIntent(map) {
  return {
    move: (input.isHeld(map, 'right') ? 1 : 0) - (input.isHeld(map, 'left') ? 1 : 0),
    block: input.isHeld(map, 'down'),
    jump: input.wasPressed(map, 'up'),
    dash: 0, // filled below from the double-tap tracker
    jab: input.wasPressed(map, 'jab'),
    heavy: input.wasPressed(map, 'heavy'),
    special: input.wasPressed(map, 'special'),
  };
}

function stepFight() {
  frame++;
  if (hitstop > 0) { hitstop--; return; }

  // Timer ticks once a second of fight time.
  if (frame % 60 === 0) {
    timeLeft--;
    if (timeLeft <= 0) { endRoundOnTime(); return; }
  }

  const i1 = humanIntent(P1_KEYS);
  i1.dash = input.dashDir.p1;
  const i2 = mode === 'cpu' ? cpu.intent(p2, p1, frame) : humanIntent(P2_KEYS);
  if (mode === 'human') i2.dash = input.dashDir.p2;

  p1.step(i1, p2);
  p2.step(i2, p1);
  combat.resolveAttack(p1, p2);
  combat.resolveAttack(p2, p1);
  combat.stepProjectiles(p1, p2);

  for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.15; s.life--; }
  sparks = sparks.filter((s) => s.life > 0);
  if (shake > 0) shake *= 0.85;
}

function step() {
  if (frozenShot) return; // posed screenshots never advance
  if (input.menuPressed('mute')) sounds.toggleMute();

  if (screen === 'menu') {
    if (input.menuPressed('vsCpu')) { mode = 'cpu'; sounds.ensure(); startMatch(); }
    else if (input.menuPressed('vsHuman')) { mode = 'human'; sounds.ensure(); startMatch(); }
    else if (input.menuPressed('confirm')) {
      mode = selectedMode === 0 ? 'cpu' : 'human';
      sounds.ensure();
      startMatch();
    }
    if (input.wasPressed(P1_KEYS, 'up') || input.wasPressed(P2_KEYS, 'up')) selectedMode = 0;
    if (input.wasPressed(P1_KEYS, 'down') || input.wasPressed(P2_KEYS, 'down')) selectedMode = 1;
    return;
  }
  if (screen === 'intro') {
    phaseTimer--;
    if (phaseTimer <= 0) {
      screen = 'fight';
      banner = { lines: [{ text: 'FIGHT!', size: 72, color: '#ffe66d', y: 240 }], until: 30 };
    }
    return;
  }
  if (screen === 'fight') {
    if (banner && banner.until !== Infinity) banner.until--;
    stepFight();
    return;
  }
  if (screen === 'roundEnd') {
    phaseTimer--;
    if (phaseTimer <= 0) {
      if (roundWinner === 'draw') { startRound(); return; }
      if (roundWinner && roundWinner.roundsWon >= ROUNDS_TO_WIN) { endMatch(); return; }
      round++;
      startRound();
    }
    return;
  }
  if (screen === 'matchEnd' && input.menuPressed('rematch')) startMatch();
}

function render(time) {
  ctx.save();
  if (shake > 0.5) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawStage(ctx, time);
  if (screen !== 'menu') {
    drawProjectiles(ctx, combat.projectiles);
    drawFighter(ctx, p1, time);
    drawFighter(ctx, p2, time);
    drawSparks(ctx, sparks);
    drawHUD(ctx, p1, p2, timeLeft, round);
    if (banner && banner.until > 0) drawBanner(ctx, banner.lines);
    if (screen === 'matchEnd') {
      ctx.fillStyle = 'rgba(12, 8, 28, 0.45)';
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);
      drawBanner(ctx, banner.lines);
    }
  } else {
    drawMenu(ctx, time, selectedMode);
  }
  ctx.restore();
}

function loop(time) {
  step();
  render(time);
  input.endFrame();
  requestAnimationFrame(loop);
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// ------------------------------------------------------------ shot poses
// ?shot=cover | special | ko | menu — set up a frozen, reproducible frame.
function poseShot(shot) {
  frozenShot = shot;
  screen = 'fight';
  banner = null;
  sparks = [];
  if (shot === 'menu') {
    screen = 'menu';
    return;
  }
  if (shot === 'cover') {
    p1.reset(400, 1); p2.reset(540, -1);
    p1.health = 72; p2.health = 58;
    p1.meter = 62; p2.meter = 30;
    p1.roundsWon = 1; p2.roundsWon = 0;
    timeLeft = 42; round = 2;
    p1.state = STATES.HEAVY; p1.stateFrame = 13;
    p2.state = STATES.JAB; p2.stateFrame = 5;
    burst(480, 330, '#ffe66d', 26, 13);
    burst(470, 350, '#ffffff', 14, 9);
    return;
  }
  if (shot === 'special') {
    p1.reset(300, 1); p2.reset(620, -1);
    p1.health = 64; p2.health = 81;
    p1.meter = 20; p2.meter = 96;
    timeLeft = 35; round = 2;
    p2.state = STATES.SPECIAL; p2.stateFrame = 16;
    combat.spawnFlameArc(p2);
    combat.projectiles[0].x = 520;
    p1.state = STATES.DASH; p1.stateFrame = 6;
    burst(520, 340, '#ff7b2f', 16, 8);
    return;
  }
  if (shot === 'ko') {
    p1.reset(380, 1); p2.reset(560, -1);
    p1.health = 41; p2.health = 0;
    p1.roundsWon = 2; p2.roundsWon = 1;
    p1.state = STATES.WIN; p1.stateFrame = 20;
    p2.state = STATES.KO; p2.stateFrame = 40;
    p2.y = GROUND_Y;
    timeLeft = 18; round = 3;
    banner = {
      lines: [
        { text: 'K.O.!', size: 72, color: '#ff5a3c', y: 220 },
        { text: 'SABLE TAKES THE MATCH', size: 30, color: '#ffffff', y: 272 },
      ],
      until: Infinity,
    };
    burst(560, 420, '#ffe66d', 12, 7);
  }
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) poseShot(shot);

requestAnimationFrame(loop);
