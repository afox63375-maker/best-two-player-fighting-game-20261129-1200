// Ember Clash — shared tuning and fighter definitions.
// One file, one job: every number the rest of the game agrees on lives here.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const ARENA_LEFT = 60;
export const ARENA_RIGHT = VIEW_W - 60;
export const GRAVITY = 0.9;
export const WALK_SPEED = 3.4;
export const DASH_SPEED = 9.5;
export const JUMP_VELOCITY = -14.5;
export const MAX_METER = 100;
export const SPECIAL_COST = 50;

// Moves: startup / active / recovery are frames at 60fps, range is pixels
// from the fighter's chest, damage is health points out of 100.
export const MOVES = {
  jab:    { startup: 4,  active: 3,  recovery: 8,  range: 62,  damage: 4,  hitstop: 5,  knock: 2.2, meter: 8 },
  heavy:  { startup: 11, active: 4,  recovery: 18, range: 84,  damage: 9,  hitstop: 8,  knock: 5.0, meter: 14 },
  special:{ startup: 14, active: 6,  recovery: 24, range: 96,  damage: 14, hitstop: 11, knock: 7.5, meter: 0 },
};

export const BLOCK_CHIP = 1;        // damage that leaks through a block
export const BLOCK_METER = 4;       // meter gained by the blocker
export const HITSTUN_PER_DAMAGE = 1.6; // frames of stun per point of damage

// Two original fighters. Sable is a lean shadow-panther duelist who wins on
// speed and a lunging strike; Ember is a broad fire-fox brawler whose heavy
// paw and flame arc hit harder and reach further.
export const FIGHTER_DEFS = {
  sable: {
    id: 'sable',
    name: 'SABLE',
    title: 'the Shadow Panther',
    body: '#5b4bd6',
    dark: '#3a2f8f',
    trim: '#b7a8ff',
    accent: '#7ef0d4',
    height: 132,
    bulk: 0.82,
    walk: 3.8,
    jump: -15.2,
    specialKind: 'lunge',
    specialName: 'SHADOW LUNGE',
    blurb: 'Fast paws, long dash, a lunge that crosses the arena.',
  },
  ember: {
    id: 'ember',
    name: 'EMBER',
    title: 'the Fire Fox',
    body: '#e4572e',
    dark: '#8f2f14',
    trim: '#ffc46b',
    accent: '#ffe66d',
    height: 126,
    bulk: 1.12,
    walk: 3.1,
    jump: -14.0,
    specialKind: 'arc',
    specialName: 'FLAME ARC',
    blurb: 'Heavy paws, wide reach, a fireball that travels the stage.',
  },
};
