// audio.js - efek suara kecil lewat WebAudio (tanpa file audio). Tombol M untuk bisukan.
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }
  unlock() {
    try {
      if (!this.ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) this.ctx = new AC(); }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    } catch (_) { /* audio opsional */ }
  }
  beep(freq, dur, type = 'square', vol = 0.04, delay = 0) {
    const c = this.ctx;
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  play(name) {
    if (this.muted || !this.ctx) return;
    const seq = {
      found: [[660, .09], [880, .09], [1320, .16]],
      win: [[523, .12], [659, .12], [784, .12], [1047, .3]],
      over: [[220, .2], [165, .2], [110, .4]],
      switch: [[440, .06], [660, .08]],
      bump: [[90, .1]],
      refuel: [[880, .05], [1175, .08]],
    }[name];
    if (!seq) return;
    let d = 0;
    for (const [f, l] of seq) { this.beep(f, l, name === 'over' ? 'sawtooth' : 'square', 0.04, d); d += l * 0.9; }
  }
}
