// game.js - state & aturan main (tanpa DOM): orang, kendaraan parkir, naik/turun (Enter), rem tangan, BBM, landmark.
import { TILE, WORLD_W, WORLD_H, tileAt, passable, passableAt, CITY, T, isRail, onIsland } from './world.js';

// Ukuran layar logis (piksel). Diubah otomatis mengikuti ukuran jendela oleh present.js -> layar penuh.
export const view = { w: 256, h: 144, s: 4, bottom: 0 }; // bottom = ruang bawah untuk tombol layar

export const VEHICLES = [
  { id: 'car', nama: 'MOBIL', medium: 'land', max: 42, acc: 70, drag: 60, turn: 3.0, fuel: 0.9, grip: 8 },
  { id: 'ship', nama: 'KAPAL', medium: 'water', max: 34, acc: 40, drag: 18, turn: 1.8, fuel: 0.6, grip: 2.2 },
  { id: 'plane', nama: 'PESAWAT', medium: 'air', max: 72, acc: 50, drag: 24, turn: 2.2, fuel: 1.1, grip: 4 },
  { id: 'jet', nama: 'JET', medium: 'air', max: 120, acc: 90, drag: 30, turn: 2.6, fuel: 2.4, grip: 4 },
  { id: 'bike', nama: 'MOTOR', medium: 'land', max: 58, acc: 110, drag: 70, turn: 3.8, fuel: 0.5, grip: 7 },
  { id: 'train', nama: 'KERETA', medium: 'rail', max: 64, acc: 34, drag: 14, turn: 0, fuel: 0.6, grip: 0 },
];
export const MENU_ORDER = [0, 4, 1, 5, 2, 3]; // urutan di menu: mobil, motor, kapal, kereta, pesawat, jet
export const PERSON = { id: 'man', nama: 'JALAN KAKI', medium: 'foot', max: 26, run: 44 };
const FOOT_FACTOR = { [T.SAND]: 0.9, [T.GRASS]: 1, [T.FOREST]: 0.7, [T.ROCK]: 0.5, [T.SNOW]: 0.5 };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(world, bestTime = 0) {
    this.world = world;
    this.best = bestTime;
    this.state = 'title'; // title | play | win
    this.t = 0;
    this.epoch = 0;
    this.cam = { x: 0, y: 0 };
    this.reset();
  }

  get p() { return this.drive >= 0 ? this.vehicles[this.drive] : this.person; } // yang sedang dikendalikan
  get def() { return this.drive >= 0 ? VEHICLES[this.vehicles[this.drive].t] : PERSON; }

  reset() {
    const w = this.world;
    this.epoch++;
    this.person = { x: w.start.x, y: w.start.y, vx: 0, vy: 0, ang: 0, face: 1, anim: 0, moving: false };
    this.drive = -1;
    this.vehicles = [];
    this.spawnVehicles();
    this.time = 0;
    this.score = 0;
    this.found = new Set();
    this.explored = new Uint8Array(w.w * w.h);
    this.newExplored = [];
    this.particles = [];
    this.events = [];
    this.msg = { text: '', t: 0 };
    this.banner = { text: '', sub: '', t: 0 };
    this.hint = '';
    this.hb = false;
    this.braking = false;
    this.brakeLock = false;
    this.lowWarned = false;
    this.emptyWarned = false;
    this.refueling = false;
    this.bumpCd = 0;
    this.puff = 0;
    this.newBest = false;
    this.snapCamera();
    this.reveal();
  }

  start() {
    this.reset();
    this.state = 'play';
    this.say('DEKATI KENDARAAN LALU TEKAN ENTER', 4);
  }
  say(text, secs = 2) { this.msg.text = text; this.msg.t = secs; }

  snapCamera() {
    const p = this.p;
    this.cam.x = clamp(p.x - view.w / 2, 0, Math.max(0, WORLD_W - view.w));
    this.cam.y = clamp(p.y - view.h / 2, 0, Math.max(0, WORLD_H - view.h));
  }

  // ---------- tempat / tabrakan ----------
  canBe(medium, x, y) {
    if (x < 3 || y < 3 || x > WORLD_W - 3 || y > WORLD_H - 3) return false;
    if (medium === 'air') return true;
    const w = this.world, r = medium === 'foot' ? 2 : 3;
    const ok = (px, py) => passableAt(w, medium, Math.floor(px / TILE), Math.floor(py / TILE));
    return ok(x, y) && ok(x - r, y - r) && ok(x + r, y - r) && ok(x - r, y + r) && ok(x + r, y + r);
  }

  findSpot(medium, cx, cy, taken, r0, r1, gap = 12) {
    for (let r = r0; r <= r1; r += 4) {
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (!this.canBe(medium, x, y)) continue;
        if (taken.some((q) => Math.hypot(q.x - x, q.y - y) < gap)) continue;
        return { x, y };
      }
    }
    return null;
  }

  spawnVehicles() {
    const taken = [], I = this.world.island;
    const add = (t, x, y, extra = {}) => {
      const e = { t, x, y, vx: 0, vy: 0, ang: 0, fuel: 100, ...extra };
      this.vehicles.push(e); taken.push(e); return e;
    };
    this.world.stations.forEach((s) => {
      if (s.city) { // United Valu: kapal di laguna, mobil, motor, dan pesawat di landasan pacu
        for (const t of [1, 0, 4]) {
          const medium = VEHICLES[t].medium;
          const sp = this.findSpot(medium, s.x, s.y, taken, 10, 64);
          if (sp) add(t, sp.x, sp.y, { ang: medium === 'water' ? 0 : -Math.PI / 2 });
        }
        add(2, (CITY.cx - 10 + 0.5) * TILE, (CITY.cy + 5 + 0.5) * TILE, { ang: 0 });
        return;
      }
      if (s.island) { // Pulau Kereta: kapal untuk pulang + 2 kereta di atas rel
        const sp = this.findSpot('water', s.x, s.y, taken, 10, 56);
        if (sp) add(1, sp.x, sp.y);
        for (const [rx, ry, dir] of [[3, 6, 0], [2, 9, 3]]) {
          add(5, (I.tx0 + rx + 0.5) * TILE, (I.ty0 + ry + 0.5) * TILE, { dir, spd: 0, ang: dir * Math.PI / 2 });
        }
        return;
      }
      VEHICLES.forEach((def, t) => { // pulau utama: TANPA kereta
        if (def.medium === 'rail') return;
        const medium = def.medium === 'air' ? 'land' : def.medium;
        const spot = this.findSpot(medium, s.x, s.y, taken, 10, 56);
        if (spot) add(t, spot.x, spot.y, { ang: medium === 'water' ? 0 : -Math.PI / 2 });
      });
    });
    this.spawned = [];
  }

  // ---------- menu: munculkan kendaraan di dekat pemain ----------
  findRail(cx, cy, maxR) {
    const w = this.world, tx0 = Math.floor(cx / TILE), ty0 = Math.floor(cy / TILE), R = Math.ceil(maxR / TILE);
    let best = null, bd = maxR;
    for (let ty = ty0 - R; ty <= ty0 + R; ty++) for (let tx = tx0 - R; tx <= tx0 + R; tx++) {
      if (!isRail(w, tx, ty)) continue;
      const x = (tx + 0.5) * TILE, y = (ty + 0.5) * TILE, d = Math.hypot(x - cx, y - cy);
      if (d >= bd || this.vehicles.some((q) => Math.hypot(q.x - x, q.y - y) < 14)) continue;
      const dirs = [0, 1, 2, 3].filter((k) => isRail(w, tx + [1, 0, -1, 0][k], ty + [0, 1, 0, -1][k]));
      if (!dirs.length) continue;
      bd = d; best = { x, y, tx, ty, dir: dirs[0] };
    }
    return best;
  }

  spawnVehicle(t) {
    if (this.state !== 'play') return { ok: false, msg: 'MULAI PERMAINAN DULU' };
    const def = VEHICLES[t], P = this.p;
    let e;
    if (def.medium === 'rail') {
      if (!onIsland(this.world, P.x, P.y)) return { ok: false, msg: 'KERETA HANYA BISA DIMUNCULKAN DI PULAU KERETA' };
      const r = this.findRail(P.x, P.y, 64);
      if (!r) return { ok: false, msg: 'DEKATI REL KERETA DULU' };
      e = { t, x: r.x, y: r.y, vx: 0, vy: 0, ang: r.dir * Math.PI / 2, dir: r.dir, spd: 0, fuel: 100 };
    } else {
      const medium = def.medium === 'air' ? 'land' : def.medium;
      const spot = this.findSpot(medium, P.x, P.y, this.vehicles, 14, 64, 14);
      if (!spot) return { ok: false, msg: medium === 'water' ? 'TIDAK ADA AIR DI DEKAT SINI' : 'TIDAK ADA TEMPAT DI SINI' };
      e = { t, x: spot.x, y: spot.y, vx: 0, vy: 0, ang: medium === 'water' ? 0 : -Math.PI / 2, fuel: 100 };
    }
    this.vehicles.push(e);
    this.spawned.push(e);
    if (this.spawned.length > 8) { // batasi jumlah agar ringan: hapus yang paling lama dimunculkan (bila tidak dipakai)
      const old = this.spawned.find((q) => this.vehicles.indexOf(q) !== this.drive);
      if (old) {
        const i = this.vehicles.indexOf(old);
        this.vehicles.splice(i, 1);
        if (i < this.drive) this.drive--;
        this.spawned.splice(this.spawned.indexOf(old), 1);
      }
    }
    this.say(def.nama + ' MUNCUL! DEKATI & TEKAN ENTER', 2.5);
    this.events.push('switch');
    return { ok: true, msg: '' };
  }

  // ---------- naik / turun (Enter) ----------
  toggleEnter() {
    if (this.drive >= 0) {
      const e = this.vehicles[this.drive], def = VEHICLES[e.t];
      if (Math.hypot(e.vx, e.vy) > 18) { this.say('PELANKAN DULU UNTUK TURUN', 1.5); return; }
      if (def.medium === 'air' && !passable('foot', tileAt(this.world, e.x, e.y))) { this.say('MENDARAT DI DARAT UNTUK TURUN', 2); return; }
      const spot = this.findSpot('foot', e.x, e.y, [], 6, 30, 0);
      if (!spot) { this.say('TIDAK ADA DARAT UNTUK TURUN', 2); this.events.push('bump'); return; }
      e.vx = e.vy = 0;
      Object.assign(this.person, { x: spot.x, y: spot.y, vx: 0, vy: 0 });
      this.drive = -1;
      this.say('TURUN DARI ' + def.nama, 1.5);
    } else {
      const P = this.person;
      let bi = -1, bd = 17;
      this.vehicles.forEach((e, i) => { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; bi = i; } });
      if (bi < 0) { this.say('DEKATI KENDARAAN DULU', 1.5); return; }
      this.drive = bi;
      this.say('NAIK ' + VEHICLES[this.vehicles[bi].t].nama + ' - SPASI: REM TANGAN', 2.5);
    }
    this.lowWarned = false; this.emptyWarned = false;
    this.events.push('switch');
  }

  reveal() {
    const p = this.p, w = this.world, m = this.def.medium;
    const R = m === 'air' ? 8 : m === 'foot' ? 4 : 5;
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
      const mx = Math.max(0, WORLD_W - view.w), my = Math.max(0, WORLD_H - view.h);
      this.cam.x = mx / 2 + Math.sin(this.t * 0.12) * mx * 0.45;
      this.cam.y = my / 2 + Math.cos(this.t * 0.09) * my * 0.45;
    } else {
      const p = this.p;
      const tx = clamp(p.x - view.w / 2, 0, Math.max(0, WORLD_W - view.w)), ty = clamp(p.y - view.h / 2, 0, Math.max(0, WORLD_H - view.h));
      const k = Math.min(1, 6 * dt);
      this.cam.x += (tx - this.cam.x) * k;
      this.cam.y += (ty - this.cam.y) * k;
    }
  }

  updatePlay(dt, input) {
    const w = this.world;
    this.time += dt;
    this.hb = input.handbrake;
    if (input.takeEnter()) this.toggleEnter();
    if (this.bumpCd > 0) this.bumpCd -= dt;
    if (this.drive >= 0) this.driveStep(dt, input); else this.walkStep(dt, input);
    const p = this.p;

    // pos BBM: semua kendaraan di dekat pos terisi
    let drivenNear = false;
    this.vehicles.forEach((e, i) => {
      for (const s of w.stations) {
        if (Math.hypot(s.x - e.x, s.y - e.y) < 14 && e.fuel < 100) {
          e.fuel = Math.min(100, e.fuel + 35 * dt);
          if (i === this.drive) drivenNear = true;
        }
      }
    });
    if (drivenNear) { if (!this.refueling) this.events.push('refuel'); this.say('ISI BBM...', 0.5); }
    this.refueling = drivenNear;

    this.reveal();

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

    // petunjuk Enter
    this.hint = '';
    if (this.drive < 0) {
      const P = this.person;
      let bi = -1, bd = 17;
      this.vehicles.forEach((e, i) => { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < bd) { bd = d; bi = i; } });
      if (bi >= 0) this.hint = 'ENTER: NAIK ' + VEHICLES[this.vehicles[bi].t].nama;
    } else if (Math.hypot(p.vx, p.vy) <= 18) this.hint = 'ENTER: TURUN';
  }

  // ---------- jalan kaki ----------
  walkStep(dt, input) {
    const P = this.person;
    let ax = input.turn, ay = -input.throttle;
    const run = this.hb;
    const f = FOOT_FACTOR[tileAt(this.world, P.x, P.y)] || 1;
    const sp = (run ? PERSON.run : PERSON.max) * f;
    P.moving = ax !== 0 || ay !== 0;
    if (P.moving) {
      const l = Math.hypot(ax, ay); ax /= l; ay /= l;
      const k = Math.min(1, 14 * dt);
      P.vx += (ax * sp - P.vx) * k; P.vy += (ay * sp - P.vy) * k;
      P.ang = Math.atan2(ay, ax);
      if (ax !== 0) P.face = ax > 0 ? 1 : -1;
      P.anim += dt * (run ? 14 : 9);
    } else { const k = Math.min(1, 18 * dt); P.vx -= P.vx * k; P.vy -= P.vy * k; P.anim = 0; }
    const nx = P.x + P.vx * dt, ny = P.y + P.vy * dt;
    if (this.canBe('foot', nx, ny)) { P.x = nx; P.y = ny; }
    else if (this.canBe('foot', nx, P.y)) { P.x = nx; P.vy = 0; }
    else if (this.canBe('foot', P.x, ny)) { P.y = ny; P.vx = 0; }
    else { P.vx = P.vy = 0; }
    if (P.moving && run && Math.hypot(P.vx, P.vy) > 20) this.puffAt(dt, 0.09, P.x, P.y + 2, '#d9b068', 1, 6);
  }

  // ---------- mengemudi (dengan drift saat rem tangan) ----------
  driveStep(dt, input) {
    const e = this.vehicles[this.drive], def = VEHICLES[e.t];
    if (def.medium === 'rail') { this.trainStep(dt, input, e, def); return; }
    const hb = this.hb;
    const ground = tileAt(this.world, e.x, e.y);
    let factor = 1;
    if (def.medium === 'land') factor = ground === T.FOREST ? 0.6 : ground === T.SAND ? 0.85 : 1;
    else if (def.medium === 'water') factor = ground === T.DEEP ? 1 : 0.85;
    const empty = this.fuelWarn(e);
    const maxS = def.max * factor * (empty ? 0.3 : 1);
    const thr = input.throttle * (empty ? 0.4 : 1);

    let hx = Math.cos(e.ang), hy = Math.sin(e.ang);
    let f = e.vx * hx + e.vy * hy;
    const lx = e.vx - f * hx, ly = e.vy - f * hy; // bagian samping (slide) tetap
    // rem biasa (S / panah bawah): cengkeraman tetap, berhenti lurus; mundur baru setelah tombol dilepas & ditekan lagi
    this.braking = false;
    if (thr < 0 && f > 2) { this.brakeLock = true; }
    if (thr >= 0) this.brakeLock = false;
    if (thr > 0) f += def.acc * dt * thr;
    else if (thr < 0) {
      if (this.brakeLock) { f = Math.max(0, f - def.acc * 2.2 * dt); this.braking = f > 0; }
      else f -= def.acc * 1.4 * dt;
    } else f -= Math.sign(f) * Math.min(Math.abs(f), def.drag * dt);
    if (hb) f -= Math.sign(f) * Math.min(Math.abs(f), def.acc * 1.2 * dt);
    if (f > maxS) f = Math.max(maxS, f - def.drag * 2 * dt);
    f = Math.max(f, -maxS * 0.35);
    e.vx = f * hx + lx; e.vy = f * hy + ly;

    // belok (lebih tajam saat rem tangan)
    const steer = clamp(Math.abs(f) / 18, 0, 1) * (f < 0 ? -1 : 1);
    e.ang += input.turn * def.turn * dt * steer * (hb ? 1.7 : 1);
    hx = Math.cos(e.ang); hy = Math.sin(e.ang);
    // cengkeraman: sisi samping meluruh; rem tangan = cengkeraman hilang -> drift
    const f2 = e.vx * hx + e.vy * hy;
    const sx = e.vx - f2 * hx, sy = e.vy - f2 * hy;
    const k = Math.exp(-(hb ? 0.8 : def.grip) * dt);
    e.vx = f2 * hx + sx * k; e.vy = f2 * hy + sy * k;

    const nx = e.x + e.vx * dt, ny = e.y + e.vy * dt;
    const m = def.medium;
    const spd = Math.hypot(e.vx, e.vy);
    if (this.canBe(m, nx, ny)) { e.x = nx; e.y = ny; }
    else {
      if (spd > 12 && this.bumpCd <= 0) { this.events.push('bump'); this.bumpCd = 0.4; }
      if (this.canBe(m, nx, e.y)) { e.x = nx; e.vy *= -0.2; }
      else if (this.canBe(m, e.x, ny)) { e.y = ny; e.vx *= -0.2; }
      else { e.vx *= -0.2; e.vy *= -0.2; }
    }

    const moving = Math.min(1, spd / def.max);
    e.fuel = Math.max(0, e.fuel - def.fuel * (0.12 + 0.88 * moving) * dt);

    // partikel: asap ban saat drift, debu, buih, jejak
    const bx = e.x - hx * 5, by = e.y - hy * 5;
    if (def.id === 'car' && hb && spd > 14) this.puffAt(dt, 0.03, bx, by, '#9aa3b8', 2, 8);
    else if (def.id === 'car') this.puffAt(dt, 0.07, bx, by, '#d9b068', 1, 8);
    else if (def.id === 'ship') this.puffAt(dt, 0.07, bx, by, '#e8f6ff', 1, 8);
    else if (def.id === 'jet') this.puffAt(dt, 0.04, bx, by + 4, '#dfe6f5', 2, 8);
    else this.puffAt(dt, 0.07, bx, by + 3, '#c4d0e8', 1, 8);
  }

  fuelWarn(e) {
    const empty = e.fuel <= 0;
    if (empty && !this.emptyWarned) { this.emptyWarned = true; this.say('BBM HABIS! JALAN PELAN KE POS BBM', 3); }
    else if (!empty && e.fuel < 30 && !this.lowWarned) { this.lowWarned = true; this.say('BBM TIPIS! CARI POS BBM', 3); }
    else if (e.fuel > 30) { this.lowWarned = false; this.emptyWarned = false; }
    return empty;
  }

  // ---------- kereta: hanya berjalan di atas rel ----------
  trainStep(dt, input, e, def) {
    const empty = this.fuelWarn(e);
    const maxS = def.max * (empty ? 0.3 : 1), thr = input.throttle * (empty ? 0.4 : 1);
    let s = e.spd || 0;
    this.braking = false;
    if (thr < 0 && s > 2) this.brakeLock = true;
    if (thr >= 0) this.brakeLock = false;
    if (thr > 0) s += def.acc * dt * thr;
    else if (thr < 0) {
      if (this.brakeLock || s > 0.5) { s = Math.max(0, s - def.acc * 3 * dt); this.braking = s > 0; } // rem biasa
      else { e.dir = (e.dir + 2) % 4; this.brakeLock = true; s = 0; this.say('BALIK ARAH', 1); } // berhenti + tekan lagi = balik arah
    } else s -= Math.min(s, def.drag * dt);
    if (this.hb) s = Math.max(0, s - def.acc * 5 * dt); // rem darurat
    if (s > maxS) s = Math.max(maxS, s - def.acc * 4 * dt); // batas kecepatan kereta
    if (this.moveRail(e, s * dt, input.turn) === 'end') { s = 0; this.say('UJUNG REL', 1.2); }
    e.spd = s;
    const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
    e.vx = DX[e.dir] * s; e.vy = DY[e.dir] * s;
    const target = e.dir * Math.PI / 2;
    const da = ((target - e.ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    e.ang += da * Math.min(1, 14 * dt);
    e.fuel = Math.max(0, e.fuel - def.fuel * (0.12 + 0.88 * Math.min(1, s / def.max)) * dt);
    this.puffAt(dt, 0.08, e.x, e.y - 3, '#6b7089', 2, 8);
  }

  moveRail(e, dist, steer) {
    const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], w = this.world;
    let guard = 12;
    while (dist > 1e-6 && guard-- > 0) {
      const d = e.dir, horiz = DX[d] !== 0, sg = horiz ? DX[d] : DY[d];
      const pos = horiz ? e.x : e.y;
      const nc = sg > 0 ? (Math.floor((pos - 4) / 8 + 1e-6) + 1) * 8 + 4 : (Math.ceil((pos - 4) / 8 - 1e-6) - 1) * 8 + 4;
      const gap = Math.abs(nc - pos);
      if (dist < gap - 1e-9) { if (horiz) e.x += sg * dist; else e.y += sg * dist; return 'ok'; }
      if (horiz) e.x = nc; else e.y = nc; // sampai di tengah petak rel
      dist -= gap;
      const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
      const ok = (k) => isRail(w, tx + DX[k], ty + DY[k]);
      const L = (d + 3) % 4, R = (d + 1) % 4;
      let nd = -1;
      if (steer > 0 && ok(R)) nd = R;
      else if (steer < 0 && ok(L)) nd = L;
      else if (ok(d)) nd = d;
      else if (ok(R) && !ok(L)) nd = R;
      else if (ok(L) && !ok(R)) nd = L;
      else if (ok(R) && ok(L)) nd = steer < 0 ? L : R;
      if (nd < 0) return 'end';
      e.dir = nd;
    }
    return 'ok';
  }

  puffAt(dt, every, x, y, col, s, minSpd) {
    const p = this.p;
    if (Math.hypot(p.vx, p.vy) < minSpd) return;
    this.puff -= dt;
    if (this.puff > 0) return;
    this.puff = every;
    this.addParticle(x, y, col, s > 1 ? 0.7 : 0.5, s);
  }
  addParticle(x, y, col, life, s) {
    if (this.particles.length > 80) this.particles.shift();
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
