// input.js - keyboard + sentuh (tombol layar) dalam satu objek sederhana.
export class Input {
  constructor() {
    this.keys = new Set();
    this.hold = { left: false, right: false, gas: false, brake: false };
    this._sw = -1; this._cyc = 0; this._start = false; this._mute = false;
    const block = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];
    addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (block.includes(k)) e.preventDefault();
      this.keys.add(k);
      if (e.repeat) return;
      if (k >= '1' && k <= '4') this._sw = Number(k) - 1;
      else if (k === 'q') this._cyc = -1;
      else if (k === 'e') this._cyc = 1;
      else if (k === 'enter' || k === ' ' || k === 'r') this._start = true;
      else if (k === 'm') this._mute = true;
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
  takeSwitch() { const v = this._sw; this._sw = -1; return v; }
  takeCycle() { const v = this._cyc; this._cyc = 0; return v; }
  takeStart() { const v = this._start; this._start = false; return v; }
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
    for (const el of panel.querySelectorAll('[data-veh]')) {
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); this._sw = Number(el.dataset.veh); });
    }
  }
}
