// Ember Clash — the computer opponent.
// One file, one job: read the fight and produce the same intent object a
// human player produces ({move, block, jump, dash, jab, heavy, special}).
// The CPU approaches, pokes at jab range, throws a heavy when the player
// whiffs, blocks sometimes, and spends its meter on a special when it has one.

import { MOVES } from './config.js';

export class CPU {
  constructor() {
    this.thinkAt = 0;      // frame when the current plan was chosen
    this.plan = 'approach';// approach | poke | retreat | block | jumpIn
    this.reaction = 10;    // frames between decisions
    this.aggression = 0.55;
  }

  reset() {
    this.thinkAt = 0;
    this.plan = 'approach';
  }

  // Decide a fresh plan every `reaction` frames, or right after being hit.
  decide(me, foe, frame) {
    if (frame - this.thinkAt < this.reaction && me.state !== 'hit') return;
    this.thinkAt = frame;
    const gap = Math.abs(foe.x - me.x);
    const foeAttacking = foe.state === 'jab' || foe.state === 'heavy' || foe.state === 'special';
    const foeRecovering = foe.busy && foe.stateFrame > (MOVES[foe.state]?.startup ?? 0) + (MOVES[foe.state]?.active ?? 0);
    const roll = Math.random();

    if (foeAttacking && gap < 150 && roll < 0.45) { this.plan = 'block'; return; }
    if (foeRecovering && gap < 130 && roll < 0.7) { this.plan = 'poke'; return; }
    if (me.meter >= 50 && gap > 160 && gap < 420 && roll < 0.5) { this.plan = 'special'; return; }
    if (gap > MOVES.heavy.range + 40) {
      this.plan = roll < 0.12 ? 'jumpIn' : 'approach';
      return;
    }
    if (gap < 40) { this.plan = roll < 0.3 ? 'retreat' : 'poke'; return; }
    this.plan = roll < this.aggression ? 'poke' : 'approach';
  }

  intent(me, foe, frame) {
    this.decide(me, foe, frame);
    const dir = foe.x > me.x ? 1 : -1;
    const gap = Math.abs(foe.x - me.x);
    const out = { move: 0, block: false, jump: false, dash: false, jab: false, heavy: false, special: false };

    switch (this.plan) {
      case 'approach':
        out.move = dir;
        if (gap > 220 && Math.random() < 0.02) out.dash = dir;
        break;
      case 'retreat':
        out.move = -dir;
        break;
      case 'block':
        out.block = true;
        break;
      case 'jumpIn':
        out.jump = true;
        out.move = dir;
        break;
      case 'poke': {
        if (gap <= MOVES.jab.range + 30) {
          out.jab = Math.random() < 0.75;
          if (!out.jab && gap <= MOVES.heavy.range + 10) out.heavy = Math.random() < 0.5;
        } else {
          out.move = dir;
        }
        break;
      }
      case 'special':
        out.special = true;
        break;
      default:
        break;
    }
    return out;
  }
}
