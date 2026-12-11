// input.js - keyboard + sentuh (tombol layar) dalam satu objek sederhana.
export function toggleFullscreen() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  } catch (_) { /* tidak semua browser mendukung */ }
}
export class Input {
  constructor() {
    this.keys = new Set();
    this.hold = { left: false, right: false, gas: false, brake: false, hand: false };
    this._enter = false; this._start = false; this._mute = false; this._menu = false;
    const block = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];
    addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (block.includes(k)) e.preventDefault();
      this.keys.add(k);
      if (e.repeat) return;
      if (k === 'enter') { this._enter = true; this._start = true; }
      else if (k === ' ' || k === 'r') this._start = true;
      else if (k === 'm') this._mute = true;
      else if (k === 'f') toggleFullscreen();
      else if (k === 'escape' || k === 'tab') { this._menu = true; if (k === 'tab') e.preventDefault(); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => { this.keys.clear(); for (const k in this.hold) this.hold[k] = false; });
  }
  get turn() {
    const l = this.keys.has('arrowleft') || this.keys.has('a') || this.hold.left;
    const r = this.keys.has('arrowright') || this.keys.has('d') || this.hold.right;
    return (r ? 1 : 0) - (l ? 1 : 0);
  }
  get throttle() {
    const g = this.keys.has('arrowup') || this.keys.has('w') || this.hold.gas;
    const b = this.keys.has('arrowdown') || this.keys.has('s') || this.hold.brake;
    return (g ? 1 : 0) - (b ? 1 : 0);
  }
  get handbrake() { return this.keys.has(' ') || this.hold.hand; }
  takeEnter() { const v = this._enter; this._enter = false; return v; }
  takeStart() { const v = this._start; this._start = false; return v; }
  takeMenu() { const v = this._menu; this._menu = false; return v; }
  clear() { this.keys.clear(); for (const k in this.hold) this.hold[k] = false; this._enter = false; }
  takeMute() { const v = this._mute; this._mute = false; return v; }

  bindTouch(panel, stage) {
    stage.addEventListener('pointerdown', () => { this._start = true; });
    for (const el of panel.querySelectorAll('[data-hold]')) {
      const name = el.dataset.hold;
      const on = (e) => { e.preventDefault(); this.hold[name] = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} };
      const off = () => { this.hold[name] = false; };
      el.addEventListener('pointerdown', on);
      el.addEventListener('pointerup', off);
      el.addEventListener('pointercancel', off);
      el.addEventListener('lostpointercapture', off);
    }
    for (const el of panel.querySelectorAll('[data-act]')) {
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        if (el.dataset.act === 'enter') { this._enter = true; this._start = true; } // Enter juga memulai game
        else if (el.dataset.act === 'fullscreen') toggleFullscreen();
      });
    }
  }
}
