// Ember Clash — procedural sound.
// One file, one job: every sound is synthesized with WebAudio, no audio files.
// The game creates the context on the first user gesture; nothing here loads
// anything over the network.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // A short oscillator blip with a pitch slide and a volume envelope.
  blip(freqFrom, freqTo, dur, type, gain) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), t + dur);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // Filtered noise burst: the thump of a landing hit.
  thump(dur, gain) {
    if (this.muted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t);
  }

  jab() { this.blip(320, 140, 0.08, 'square', 0.12); this.thump(0.06, 0.15); }
  heavy() { this.blip(180, 60, 0.16, 'sawtooth', 0.2); this.thump(0.14, 0.3); }
  special() { this.blip(220, 880, 0.3, 'sawtooth', 0.18); this.blip(440, 1760, 0.25, 'square', 0.08); }
  block() { this.blip(500, 420, 0.06, 'triangle', 0.14); }
  whiff() { this.blip(600, 900, 0.05, 'sine', 0.05); }
  jump() { this.blip(240, 480, 0.12, 'sine', 0.08); }
  dash() { this.blip(400, 700, 0.1, 'sine', 0.07); }
  ko() {
    this.blip(160, 40, 0.7, 'sawtooth', 0.25);
    this.thump(0.5, 0.35);
    this.blip(880, 880, 0.18, 'square', 0.1);
  }
  bell() { this.blip(1320, 1320, 0.5, 'sine', 0.16); this.blip(1760, 1760, 0.4, 'sine', 0.1); }
}
