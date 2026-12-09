// game.js - state & aturan main (tanpa DOM): gerak kendaraan, BBM, landmark, menang/kalah.
import { TILE, WORLD_W, WORLD_H, tileAt, passable, T } from './world.js';

export const VW = 256; // resolusi logis (piksel) -> diperbesar oleh Three.js
export const VH = 144;
export const VEHICLES = [
  { id: 'car', nama: 'MOBIL', medium: 'land', max: 42, acc: 70, drag: 60, turn: 3.0, fuel: 0.9 },
  { id: 'ship', nama: 'KAPAL', medium: 'water', max: 34, acc: 40, drag: 18, turn: 1.8, fuel: 0.6 },
  { id: 'plane', nama: 'PESAWAT', medium: 'air', max: 72, acc: 50, drag: 24, turn: 2.2, fuel: 1.1 },
  { id: 'jet', nama: 'JET', medium: 'air', max: 120, acc: 90, drag: 30, turn: 2.6, fuel: 2.4 },
];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(world, bestTime = 0) {
    this.world = world;
    this.best = bestTime;
    this.state = 'title'; // title | play | over | win
    this.t = 0;
    this.epoch = 0;
    this.cam = { x: 0, y: 0 };
    this.reset();
  }

  reset() {
    const w = this.world;
    this.epoch++;
    this.p = { x: w.start.x, y: w.start.y, ang: 0, spd: 0, veh: 0 };
    this.fuel = 100;
    this.time = 0;
    this.score = 0;
    this.found = new Set();
    this.explored = new Uint8Array(w.w * w.h);
    this.newExplored = [];
    this.particles = [];
    this.events = [];
    this.msg = { text: '', t: 0 };
    this.banner = { text: '', sub: '', t: 0 };
    this.stalled = 0;
    this.lowWarned = false;
    this.bumpCd = 0;
    this.puff = 0;
    this.newBest = false;
    this.snapCamera();
    this.reveal();
  }

  start() { this.reset(); this.state = 'play'; this.say('SELAMAT DATANG! CARI 8 LANDMARK', 3); }
  say(text, secs = 2) { this.msg.text = text; this.msg.t = secs; }

  snapCamera() {
    this.cam.x = clamp(this.p.x - VW / 2, 0, WORLD_W - VW);
    this.cam.y = clamp(this.p.y - VH / 2, 0, WORLD_H - VH);
  }

  canBe(v, x, y) {
    if (x < 3 || y < 3 || x > WORLD_W - 3 || y > WORLD_H - 3) return false;
    if (v.medium === 'air') return true;
    const w = this.world, m = v.medium, r = 3;
    return passable(m, tileAt(w, x, y)) && passable(m, tileAt(w, x - r, y - r)) && passable(m, tileAt(w, x + r, y - r)) &&
      passable(m, tileAt(w, x - r, y + r)) && passable(m, tileAt(w, x + r, y + r));
  }

  switchTo(i) {
    const p = this.p;
    if (i < 0 || i >= VEHICLES.length || i === p.veh) return;
    const v = VEHICLES[i];
    if (v.medium !== 'air') {
      let best = null, bd = 1e9;
      for (let dy = -28; dy <= 28; dy += 4) for (let dx = -28; dx <= 28; dx += 4) {
        const d = dx * dx + dy * dy;
        if (d <= 784 && d < bd && this.canBe(v, p.x + dx, p.y + dy)) { bd = d; best = [p.x + dx, p.y + dy]; }
      }
      if (!best) {
        this.say(v.medium === 'water' ? 'TIDAK ADA AIR DI DEKAT SINI' : 'TIDAK ADA DARAT DI DEKAT SINI', 2);
        this.events.push('bump');
        return;
      }
      p.x = best[0]; p.y = best[1];
    }
    p.veh = i;
    p.spd = Math.min(p.spd, v.max * 0.4);
    this.say('PAKAI ' + v.nama, 1.5);
    this.events.push('switch');
  }

  reveal() {
    const p = this.p, w = this.world;
    const R = VEHICLES[p.veh].medium === 'air' ? 8 : 5;
    const cx = Math.floor(p.x / TILE), cy = Math.floor(p.y / TILE);
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
      if (x < 0 || y < 0 || x >= w.w || y >= w.h) continue;
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) > R * R) continue;
      const i = y * w.w + x;
      if (!this.explored[i]) { this.explored[i] = 1; this.newExplored.push(i); }
    }
  }

  update(dt, input) {
    this.t += dt;
    if (this.msg.t > 0) this.msg.t -= dt;
    if (this.banner.t > 0) this.banner.t -= dt;
    if (this.state === 'play') this.updatePlay(dt, input);
    this.updateParticles(dt);
    if (this.state === 'title') {
      this.cam.x = (WORLD_W - VW) / 2 + Math.sin(this.t * 0.12) * (WORLD_W - VW) * 0.45;
      this.cam.y = (WORLD_H - VH) / 2 + Math.cos(this.t * 0.09) * (WORLD_H - VH) * 0.45;
    } else {
      const tx = clamp(this.p.x - VW / 2, 0, WORLD_W - VW), ty = clamp(this.p.y - VH / 2, 0, WORLD_H - VH);
      const k = Math.min(1, 6 * dt);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
  }

  updatePlay(dt, input) {
    const p = this.p, w = this.world;
    this.time += dt;
    const sw = input.takeSwitch();
    if (sw >= 0) this.switchTo(sw);
    const cyc = input.takeCycle();
    if (cyc) this.switchTo((p.veh + cyc + VEHICLES.length) % VEHICLES.length);
    const v = VEHICLES[p.veh];

    // kecepatan maksimum bergantung medan
    const ground = tileAt(w, p.x, p.y);
    let factor = 1;
    if (v.medium === 'land') factor = ground === T.FOREST ? 0.6 : ground === T.SAND ? 0.85 : 1;
    else if (v.medium === 'water') factor = ground === T.DEEP ? 1 : 0.85;
    const maxS = v.max * factor;

    const throttle = this.fuel > 0 ? input.throttle : 0;
    if (throttle > 0) p.spd += v.acc * dt * throttle;
    else if (throttle < 0) p.spd -= v.acc * 1.4 * dt;
    else p.spd -= Math.sign(p.spd) * Math.min(Math.abs(p.spd), v.drag * dt);
    if (p.spd > maxS) p.spd = Math.max(maxS, p.spd - v.drag * 2 * dt);
    p.spd = Math.max(p.spd, -maxS * 0.35);

    const steer = clamp(Math.abs(p.spd) / 18, 0, 1) * (p.spd < 0 ? -1 : 1);
    p.ang += input.turn * v.turn * dt * steer;

    const nx = p.x + Math.cos(p.ang) * p.spd * dt, ny = p.y + Math.sin(p.ang) * p.spd * dt;
    if (this.canBe(v, nx, ny)) { p.x = nx; p.y = ny; }
    else if (this.canBe(v, nx, p.y)) { p.x = nx; p.spd *= 0.92; }
    else if (this.canBe(v, p.x, ny)) { p.y = ny; p.spd *= 0.92; }
    else {
      if (Math.abs(p.spd) > 12 && this.bumpCd <= 0) { this.events.push('bump'); this.bumpCd = 0.4; }
      p.spd *= -0.2;
    }
    if (this.bumpCd > 0) this.bumpCd -= dt;

    // bahan bakar
    const moving = Math.abs(p.spd) / v.max;
    this.fuel = Math.max(0, this.fuel - v.fuel * (0.12 + 0.88 * moving) * dt);
    let nearStation = false;
    for (const s of w.stations) if (Math.hypot(s.x - p.x, s.y - p.y) < 14) nearStation = true;
    if (nearStation && this.fuel < 100) {
      if (!this.refueling) this.events.push('refuel');
      this.fuel = Math.min(100, this.fuel + 35 * dt);
      this.say('ISI BBM...', 0.5);
    }
    this.refueling = nearStation && this.fuel < 100;
    if (this.fuel > 30) this.lowWarned = false;
    else if (!this.lowWarned && this.fuel > 0) { this.lowWarned = true; this.say('BBM TIPIS! CARI POS BBM', 3); }
    if (this.fuel <= 0 && Math.abs(p.spd) < 2 && !nearStation) {
      this.stalled += dt;
      if (this.stalled > 1.2) { this.state = 'over'; this.events.push('over'); }
    } else this.stalled = 0;

    this.reveal();

    // landmark
    for (const lm of w.landmarks) {
      if (this.found.has(lm.id) || Math.hypot(lm.x - p.x, lm.y - p.y) > 13) continue;
      this.found.add(lm.id);
      this.score += 100;
      this.banner = { text: lm.nama, sub: 'DITEMUKAN +100', t: 2.6 };
      this.events.push('found');
    }
    if (this.found.size >= w.landmarks.length && w.landmarks.length > 0) {
      this.score += Math.max(0, Math.round(600 - this.time));
      this.newBest = this.best <= 0 || this.time < this.best;
      if (this.newBest) this.best = this.time;
      this.state = 'win';
      this.events.push('win');
    }

    // partikel jejak
    this.puff -= dt;
    if (this.puff <= 0 && Math.abs(p.spd) > 8) {
      this.puff = v.id === 'jet' ? 0.04 : 0.07;
      const bx = p.x - Math.cos(p.ang) * 5, by = p.y - Math.sin(p.ang) * 5;
      if (v.id === 'car') this.addParticle(bx, by, '#d9b068', 0.5, 1);
      else if (v.id === 'ship') this.addParticle(bx, by, '#e8f6ff', 0.9, 1);
      else if (v.id === 'jet') this.addParticle(bx, by + 4, '#dfe6f5', 0.8, 2);
      else this.addParticle(bx, by + 3, '#c4d0e8', 0.5, 1);
    }
  }

  addParticle(x, y, col, life, s) {
    if (this.particles.length > 70) this.particles.shift();
    this.particles.push({ x, y, col, life, max: life, s, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6 });
  }
  updateParticles(dt) {
    const a = this.particles;
    for (let i = a.length - 1; i >= 0; i--) {
      const q = a[i];
      q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.life <= 0) a.splice(i, 1);
    }
  }
}
