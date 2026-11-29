// Ember Clash — keyboard input for both players.
// One file, one job: turn raw key events into per-player held / pressed sets,
// including the double-tap that triggers a dash. No game logic lives here.

export const P1_KEYS = {
  left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
  jab: 'KeyF', heavy: 'KeyG', special: 'KeyH',
};
export const P2_KEYS = {
  left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
  jab: 'KeyJ', heavy: 'KeyK', special: 'KeyL',
};
export const MENU_KEYS = {
  vsCpu: 'Digit1', vsHuman: 'Digit2', confirm: 'Enter', rematch: 'KeyR', mute: 'KeyM',
};

const DOUBLE_TAP_MS = 260;

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set(); // edge-triggered: cleared once per frame by endFrame()
    this.dashDir = { p1: 0, p2: 0 }; // -1 / 0 / +1 set on a double-tap this frame
    this.lastTap = new Map(); // code -> timestamp of previous press
    this.anyKey = false;
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
    window.addEventListener('blur', () => this.held.clear());
  }

  onKey(e, down) {
    const gameCodes = [...Object.values(P1_KEYS), ...Object.values(P2_KEYS), ...Object.values(MENU_KEYS)];
    if (gameCodes.includes(e.code)) e.preventDefault();
    this.anyKey = true;
    if (down) {
      if (!this.held.has(e.code)) {
        this.pressed.add(e.code);
        const now = performance.now();
        const prev = this.lastTap.get(e.code);
        if (prev !== undefined && now - prev < DOUBLE_TAP_MS) {
          if (e.code === P1_KEYS.left) this.dashDir.p1 = -1;
          if (e.code === P1_KEYS.right) this.dashDir.p1 = 1;
          if (e.code === P2_KEYS.left) this.dashDir.p2 = -1;
          if (e.code === P2_KEYS.right) this.dashDir.p2 = 1;
        }
        this.lastTap.set(e.code, now);
      }
      this.held.add(e.code);
    } else {
      this.held.delete(e.code);
    }
  }

  // Per-player helpers: map is one of P1_KEYS / P2_KEYS.
  isHeld(map, action) { return this.held.has(map[action]); }
  wasPressed(map, action) { return this.pressed.has(map[action]); }
  menuPressed(action) { return this.pressed.has(MENU_KEYS[action]); }

  endFrame() {
    this.pressed.clear();
    this.dashDir.p1 = 0;
    this.dashDir.p2 = 0;
  }
}
