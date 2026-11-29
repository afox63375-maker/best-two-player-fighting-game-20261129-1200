// Ember Clash — combat resolution.
// One file, one job: when an attack is in its active window, decide whether it
// lands, apply damage / block chip / meter / knockback, and report the hit so
// the game can freeze the action (hitstop), spark and sound it.

import { BLOCK_CHIP, BLOCK_METER, HITSTUN_PER_DAMAGE, MOVES } from './config.js';
import { STATES } from './fighters.js';

export class Combat {
  constructor(onHit, onCast) {
    this.onHit = onHit; // ({attacker, defender, move, kind, blocked, x, y}) => void
    this.onCast = onCast; // (caster) => void — a special that fires a projectile
    this.projectiles = []; // Ember's Flame Arc fireballs
  }

  reset() { this.projectiles.length = 0; }

  // Attack reach is measured from the attacker's chest toward the foe.
  attackInRange(attacker, defender) {
    const m = MOVES[attacker.state];
    const reach = m.range + attacker.halfWidth + defender.halfWidth * 0.4;
    const gap = Math.abs(defender.x - attacker.x);
    const verticalOk = Math.abs(defender.y - attacker.y) < 70;
    return gap <= reach && verticalOk;
  }

  resolveAttack(attacker, defender) {
    if (!attacker.busy || attacker.attackHasHit) return;
    const m = MOVES[attacker.state];
    const inWindow = attacker.stateFrame >= m.startup
      && attacker.stateFrame < m.startup + m.active;
    if (!inWindow) return;
    // Ember's Flame Arc is a projectile, not a melee swing: it leaves the
    // caster's paw the moment the special becomes active, at any range, and
    // never also lands a melee hit.
    if (attacker.state === 'special' && attacker.def.specialKind === 'arc') {
      attacker.attackHasHit = true;
      if (!attacker.arcFired) {
        attacker.arcFired = true;
        this.spawnFlameArc(attacker);
        if (this.onCast) this.onCast(attacker);
      }
      return;
    }
    if (!this.attackInRange(attacker, defender)) return;
    attacker.attackHasHit = true;
    this.applyHit(attacker, defender, m, attacker.state);
  }

  applyHit(attacker, defender, move, kind) {
    const blocked = defender.blocking && defender.state === STATES.BLOCK
      && Math.sign(attacker.x - defender.x) === defender.facing;
    const damage = blocked ? BLOCK_CHIP : move.damage;
    const stun = Math.round(move.damage * HITSTUN_PER_DAMAGE);
    defender.takeHit(damage, blocked ? move.knock * 0.4 : move.knock, stun, blocked);
    attacker.meter = Math.min(100, attacker.meter + move.meter);
    if (blocked) defender.meter = Math.min(100, defender.meter + BLOCK_METER);
    const hx = attacker.x + attacker.facing * (attacker.halfWidth + 26);
    const hy = attacker.y - attacker.def.height * 0.55;
    this.onHit({ attacker, defender, move, kind, blocked, x: hx, y: hy });
  }

  spawnFlameArc(caster) {
    this.projectiles.push({
      x: caster.x + caster.facing * 40,
      y: caster.y - caster.def.height * 0.55,
      vx: caster.facing * 7,
      life: 90,
      radius: 14,
      owner: caster,
    });
  }

  stepProjectiles(p1, p2) {
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.life--;
      const foe = p.owner === p1 ? p2 : p1;
      const hit = Math.abs(foe.x - p.x) < foe.halfWidth + p.radius
        && Math.abs((foe.y - foe.def.height * 0.5) - p.y) < 60;
      if (hit && foe.state !== STATES.KO) {
        p.life = 0;
        this.applyHit(p.owner, foe, MOVES.special, 'special');
      }
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < 940);
  }
}
