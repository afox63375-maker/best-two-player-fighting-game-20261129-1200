// Ember Clash — the fighters themselves.
// One file, one job: a fighter's body, state machine and move timing.
// Combat resolution (who gets hit) lives in combat.js; drawing lives in render.js.

import {
  ARENA_LEFT, ARENA_RIGHT, GRAVITY, GROUND_Y, MOVES, WALK_SPEED,
} from './config.js';

export const STATES = {
  IDLE: 'idle', WALK: 'walk', JUMP: 'jump', DASH: 'dash', BLOCK: 'block',
  JAB: 'jab', HEAVY: 'heavy', SPECIAL: 'special',
  HIT: 'hit', KO: 'ko', WIN: 'win',
};

const ATTACK_STATE = { jab: STATES.JAB, heavy: STATES.HEAVY, special: STATES.SPECIAL };

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 faces right, -1 faces left
    this.health = 100;
    this.meter = 0;
    this.roundsWon = 0;
    this.state = STATES.IDLE;
    this.stateFrame = 0; // frames spent in the current state
    this.stunFrames = 0;
    this.attackHasHit = false;
    this.arcFired = false;
    this.attackId = 0;
    this.airborne = false;
    this.blocking = false;
    this.walkCycle = 0;
    this.idleSeed = Math.random() * Math.PI * 2;
  }

  get move() { return MOVES[this.state] ?? null; }
  get busy() { return this.state === STATES.JAB || this.state === STATES.HEAVY || this.state === STATES.SPECIAL; }
  get hurt() { return this.state === STATES.HIT || this.state === STATES.KO; }
  get halfWidth() { return 26 * this.def.bulk; }
  get height() { return this.def.height; }

  reset(x, facing) {
    this.x = x; this.y = GROUND_Y; this.vx = 0; this.vy = 0;
    this.facing = facing; this.health = 100; this.meter = 0;
    this.state = STATES.IDLE; this.stateFrame = 0;
    this.attackHasHit = false; this.airborne = false; this.blocking = false;
  }

  startAttack(kind) {
    if (this.busy || this.hurt || this.state === STATES.DASH) return false;
    if (kind === 'special' && this.meter < 50) return false;
    if (kind === 'special') this.meter -= 50;
    this.state = ATTACK_STATE[kind];
    this.stateFrame = 0;
    this.attackHasHit = false;
    this.arcFired = false;
    this.attackId++;
    this.vx = 0;
    return true;
  }

  startDash(dir) {
    if (this.busy || this.hurt || this.airborne) return false;
    this.state = STATES.DASH;
    this.stateFrame = 0;
    this.vx = dir * 9.5;
    return true;
  }

  startJump() {
    if (this.busy || this.hurt || this.airborne) return false;
    this.vy = this.def.jump;
    this.airborne = true;
    this.state = STATES.JUMP;
    this.stateFrame = 0;
    return true;
  }

  takeHit(damage, knock, stunFrames, blocked) {
    if (this.state === STATES.KO) return;
    this.health = Math.max(0, this.health - damage);
    this.vx = knock * (this.facing === 1 ? -1 : 1);
    if (this.health <= 0) {
      this.state = STATES.KO;
      this.stateFrame = 0;
      this.vy = -6;
      this.airborne = true;
      return;
    }
    if (!blocked) {
      this.state = STATES.HIT;
      this.stateFrame = 0;
      this.stunFrames = stunFrames;
      this.meter = Math.min(100, this.meter + damage * 0.6);
    }
  }

  // Advance one frame from a control intent: {move:-1|0|1, block, jump, dash:-1|0|1,
  // jab, heavy, special} — intent comes from a human (input.js) or the CPU (ai.js).
  step(intent, foe) {
    this.stateFrame++;
    this.facing = foe.x >= this.x ? 1 : -1;

    if (this.state === STATES.KO) {
      this.applyPhysics();
      return;
    }
    if (this.state === STATES.HIT) {
      if (this.stateFrame >= this.stunFrames) { this.state = STATES.IDLE; this.stateFrame = 0; }
      this.applyPhysics();
      return;
    }
    if (this.busy) {
      const m = this.move;
      const total = m.startup + m.active + m.recovery;
      if (this.stateFrame >= total) { this.state = STATES.IDLE; this.stateFrame = 0; }
      // A special lunge carries its fighter forward during the active window.
      if (this.state === STATES.SPECIAL && this.def.specialKind === 'lunge'
        && this.stateFrame >= m.startup && this.stateFrame < m.startup + m.active) {
        this.vx = this.facing * 8;
      } else if (this.state !== STATES.SPECIAL) {
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }
    if (this.state === STATES.DASH) {
      if (this.stateFrame >= 12) { this.state = STATES.IDLE; this.stateFrame = 0; this.vx = 0; }
      this.applyPhysics();
      return;
    }

    // Free to act.
    if (intent.jab) { this.startAttack('jab'); return; }
    if (intent.heavy) { this.startAttack('heavy'); return; }
    if (intent.special) { this.startAttack('special'); return; }
    if (intent.dash) { this.startDash(intent.dash); return; }
    if (intent.jump && !this.airborne) { this.startJump(); return; }

    this.blocking = Boolean(intent.block) && !this.airborne;
    this.state = this.blocking ? STATES.BLOCK : (intent.move !== 0 ? STATES.WALK : STATES.IDLE);
    if (this.state === STATES.WALK) this.walkCycle += 0.22;
    this.vx = this.blocking ? 0 : intent.move * this.def.walk * (WALK_SPEED / 3.4);
    this.applyPhysics();
  }

  applyPhysics() {
    if (this.airborne) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y; this.vy = 0; this.airborne = false;
        if (this.state === STATES.JUMP) { this.state = STATES.IDLE; this.stateFrame = 0; }
      }
    }
    this.x += this.vx;
    this.x = Math.max(ARENA_LEFT + this.halfWidth, Math.min(ARENA_RIGHT - this.halfWidth, this.x));
    // Fighters never pass through each other: keep a body-width gap.
    if (this._foe) {
      const gap = (this.halfWidth + this._foe.halfWidth) * 0.8;
      const dx = this._foe.x - this.x;
      if (Math.abs(dx) < gap) {
        const push = (gap - Math.abs(dx)) / 2;
        this.x -= Math.sign(dx || 1) * push;
        this._foe.x += Math.sign(dx || 1) * push;
      }
    }
  }
}
