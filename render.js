// render.js - semua gambar pixel-art digambar ke kanvas kecil 256x144 (tanpa aset gambar).
// Kanvas ini kemudian ditampilkan langsung ke layar lewat Canvas2D (lihat present.js).
import { TILE, MW, MH, WORLD_W, WORLD_H, T, hash2, isWater } from './world.js';
import { VW, VH, VEHICLES } from './game.js';

const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// ---------- font piksel 3x5 ----------
const FONT = {
  A: '010101111101101', B: '110101110101110', C: '011100100100011', D: '110101101101110', E: '111100110100111',
  F: '111100110100100', G: '011100101101011', H: '101101111101101', I: '111010010010111', J: '001001001101010',
  K: '101101110101101', L: '100100100100111', M: '101111111101101', N: '110101101101101', O: '010101101101010',
  P: '110101110100100', Q: '010101101111011', R: '110101110101101', S: '011100010001110', T: '111010010010010',
  U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101', Y: '101101010010010',
  Z: '111001010100111',
  '0': '111101101101111', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110', '4': '101101111001001',
  '5': '111100110001110', '6': '011100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001110',
  '.': '000000000000010', ',': '000000000010100', ':': '000010000010000', '!': '010010010000010', '?': '110001010000010',
  '-': '000000111000000', '/': '001001010100100', '%': '101001010100101', '+': '000010111010000',
  '<': '001010100010001', '>': '100010001010100',
};
export const FONT_GLYPHS = FONT;
const textWidth = (s, sc) => (s.length ? s.length * 4 * sc - sc : 0);
function text(g, s, x, y, col = '#fff', o = {}) {
  const sc = o.scale || 1;
  s = String(s).toUpperCase();
  let px = x;
  const w = textWidth(s, sc);
  if (o.align === 'center') px = Math.round(x - w / 2);
  else if (o.align === 'right') px = x - w;
  const pass = (ox, oy, c) => {
    g.fillStyle = c;
    let cx = px + ox;
    for (const ch of s) {
      const gl = FONT[ch];
      if (gl) for (let i = 0; i < 15; i++) if (gl[i] === '1') g.fillRect(cx + (i % 3) * sc, y + oy + ((i / 3) | 0) * sc, sc, sc);
      cx += 4 * sc;
    }
  };
  if (o.shadow !== false) pass(sc, sc, '#1a1c2c');
  pass(0, 0, col);
}
function panel(g, x, y, w, h) {
  g.fillStyle = 'rgba(20,22,44,0.8)'; g.fillRect(x, y, w, h);
  g.fillStyle = '#5c6a99';
  g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
}

// ---------- sprite pixel-art (menghadap ke kanan/timur) ----------
const COL = { k: '#1a1c2c', r: '#b13e53', R: '#ef7d57', w: '#f4f4f4', b: '#73eff7', y: '#ffcd75', Y: '#c99a3e', g: '#94b0c2', G: '#566c86', n: '#38b764', t: '#8a5a2b' };
function sprite(rows) {
  const c = mk(rows[0].length, rows.length), x = c.getContext('2d');
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (COL[ch]) { x.fillStyle = COL[ch]; x.fillRect(i, j, 1, 1); } }));
  return c;
}
const ART = {
  car: ['..kkkkkk..', '.krrrrrrky', 'krrbbbrrrk', 'krrbbbrrrk', '.krrrrrrky', '..kkkkkk..'],
  ship: ['..kkkkkkk...', '.kwwwwwwwkk.', 'kwwwbbwwwwwk', 'kwwwbbwwwwwk', '.kwwwwwwwkk.', '..kkkkkkk...'],
  plane: ['.....gw.....', '.....gw.....', '.....gww....', '..g..gwwww..', '.gwwwwwwwwwy', '.gwwwwwwwbby', '.gwwwwwwwwwy', '..g..gwwww..', '.....gww....', '.....gw.....', '.....gw.....'],
  jet: ['..G.........', '..GG........', '...GGG......', '.G.gGGGGG...', '.GGGGGGGGbby', '.G.gGGGGG...', '...GGG......', '..GG........', '..G.........'],
  station: ['..kkkkk..', '..kbbbk..', '..krrrk.y', '..krwrk.y', '..krrrk.y', '..krrrk..', '.kkkkkkk.', '.kGGGGGk.'],
  menara: ['....r....', '...rrr...', '...www...', '..wwwww..', '...www...', '...wbw...', '...www...', '...wbw...', '..wwwww..', '.wwwwwww.'],
  piramida: ['....y....', '...yyy...', '..yyyyy..', '..yyYyy..', '.yyyyyyy.', '.yyYyyyy.', 'yyyyyyyyy', 'YYYYYYYYY'],
  mercusuar: ['...yyy...', '..kkkkk..', '...www...', '...rrr...', '...www...', '...rrr...', '..wwwww..', '..wwwww..'],
  kuil: ['....R....', '..RRRRR..', '...www...', '.RRRRRRR.', '..wwwww..', 'RRRRRRRRR', '..wkwkw..', '..wwwww..'],
  kastil: ['g.g.g.g.g', 'ggggggggg', 'ggggggggg', 'gggGGGggg', 'gggGGGggg', 'gggGGGggg'],
  puncak: ['.krrrr...', '.krrrrr..', '.krrrr...', '.k.......', '.k.......', '..wwwww..', '.wwwwwww.', 'wwwwwwwww'],
  oasis: ['..nnnnn..', '.nnnnnnn.', 'nn..t..nn', '....t....', '....t....', '....t....', '...ttt...'],
  moai: ['..ggggg..', '.ggggggg.', '.gkgggkg.', '.ggggggg.', '.gggkggg.', '.ggggggg.', '..ggggg..', '..GGGGG..', '.GGGGGGG.'],
};
const SPR = {};
for (const k in ART) SPR[k] = sprite(ART[k]);

// ---------- warna & peta statis ----------
const BASE = ['#243a8c', '#3a6fd8', '#f0cf8a', '#4fb35a', '#4fb35a', '#7b8196', '#f3f7fb'];

function buildMap(world) {
  const c = mk(WORLD_W, WORLD_H), g = c.getContext('2d');
  const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? T.DEEP : world.tiles[y * MW + x]);
  const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const t = at(tx, ty), x0 = tx * TILE, y0 = ty * TILE;
    g.fillStyle = BASE[t]; g.fillRect(x0, y0, TILE, TILE);
    const h = (k) => hash2(tx, ty, 100 + k);
    const o = (k, m) => Math.floor(h(k) * m);
    if (t === T.DEEP) { if (h(1) < 0.4) { px(x0 + o(2, 6), y0 + o(3, 8), '#1b2a6b'); px(x0 + o(4, 6) + 1, y0 + o(5, 8), '#1b2a6b'); } }
    else if (t === T.SEA) { if (h(1) < 0.5) { const wx = x0 + o(2, 5), wy = y0 + o(3, 7); px(wx, wy, '#5a8ff0'); px(wx + 1, wy, '#5a8ff0'); } }
    else if (t === T.SAND) { for (let i = 0; i < 3; i++) if (h(i) < 0.7) px(x0 + o(10 + i, 8), y0 + o(20 + i, 8), '#d9b068'); }
    else if (t === T.GRASS || t === T.FOREST) {
      for (let i = 0; i < 3; i++) { const gx = x0 + o(10 + i, 7), gy = y0 + o(20 + i, 7); px(gx, gy, '#3a9249'); px(gx + 1, gy + 1, '#7ad46e'); }
      if (t === T.GRASS && h(7) < 0.08) px(x0 + o(8, 8), y0 + o(9, 8), h(6) < 0.5 ? '#ffcd75' : '#ffffff');
      if (t === T.FOREST) { // pohon cemara kecil
        const tx0 = x0 + 1 + o(30, 2), ty0 = y0 + o(31, 2);
        g.fillStyle = '#1f6b45'; g.fillRect(tx0 + 2, ty0, 2, 1); g.fillRect(tx0 + 1, ty0 + 1, 4, 1); g.fillRect(tx0, ty0 + 2, 6, 1); g.fillRect(tx0 + 1, ty0 + 3, 4, 1); g.fillRect(tx0, ty0 + 4, 6, 1);
        g.fillStyle = '#2b8a54'; g.fillRect(tx0 + 2, ty0 + 1, 1, 1); g.fillRect(tx0 + 1, ty0 + 3, 1, 1);
        g.fillStyle = '#6a4a2b'; g.fillRect(tx0 + 2, ty0 + 5, 2, 2);
      }
    } else if (t === T.ROCK) {
      for (let i = 0; i < 4; i++) { const rx = x0 + o(10 + i, 7), ry = y0 + o(20 + i, 7); px(rx, ry, '#a1a8bd'); px(rx + 1, ry + 1, '#585d73'); }
      g.fillStyle = '#585d73'; g.fillRect(x0, y0 + 7, TILE, 1);
    } else if (t === T.SNOW) {
      for (let i = 0; i < 3; i++) px(x0 + o(10 + i, 8), y0 + o(20 + i, 8), '#cfdcec');
      g.fillStyle = '#cfdcec'; g.fillRect(x0, y0 + 7, TILE, 1);
    }
    if (t <= T.SEA) { // buih di pantai
      g.fillStyle = '#b8efff';
      if (at(tx, ty - 1) >= T.SAND) g.fillRect(x0, y0, TILE, 1);
      if (at(tx, ty + 1) >= T.SAND) g.fillRect(x0, y0 + 7, TILE, 1);
      if (at(tx - 1, ty) >= T.SAND) g.fillRect(x0, y0, 1, TILE);
      if (at(tx + 1, ty) >= T.SAND) g.fillRect(x0 + 7, y0, 1, TILE);
    }
  }
  return c;
}

const slotKeys = ['car', 'ship', 'plane', 'jet'];

export class Renderer {
  constructor(world) {
    this.world = world;
    this.canvas = mk(VW, VH);
    this.g = this.canvas.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.map = buildMap(world);
    this.mini = mk(MW, MH);
    this.miniG = this.mini.getContext('2d');
    this.epoch = -1;
  }

  drawObjects(game, cx, cy) {
    const g = this.g, w = this.world, t = game.t, p = game.p;
    for (const s of w.stations) {
      const sx = Math.round(s.x - cx), sy = Math.round(s.y - cy);
      if (sx < -12 || sx > VW + 12 || sy < -12 || sy > VH + 12) continue;
      g.drawImage(SPR.station, sx - 4, sy - 6);
    }
    for (const lm of w.landmarks) {
      const sx = Math.round(lm.x - cx), sy = Math.round(lm.y - cy);
      if (sx < -14 || sx > VW + 14 || sy < -14 || sy > VH + 14) continue;
      const spr = SPR[lm.id], top = sy + 4 - spr.height;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(sx - 4, sy + 4, 9, 1);
      g.drawImage(spr, sx - 4, top);
      if (game.found.has(lm.id)) { g.fillStyle = '#ffcd75'; g.fillRect(sx - 1, top - 3, 3, 1); g.fillRect(sx, top - 4, 1, 3); }
      else if (Math.hypot(lm.x - p.x, lm.y - p.y) < 70 && Math.floor(t * 2) % 2 === 0) text(g, '?', sx - 1, top - 8, '#ffcd75');
    }
  }

  drawVehicle(game, cx, cy) {
    const g = this.g, p = game.p, v = VEHICLES[p.veh];
    const x = Math.round(p.x - cx), y = Math.round(p.y - cy);
    const spr = SPR[v.id];
    const air = v.medium === 'air';
    const lift = air ? (v.id === 'jet' ? 7 : 5) + Math.round(Math.sin(game.t * 3)) : 0;
    if (air) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 4, y + 3, 8, 3); }
    const step = Math.PI / 8, a = Math.round(p.ang / step) * step;
    g.save();
    g.translate(x, y - lift);
    g.rotate(a);
    g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
    g.restore();
  }

  draw(game, muted) {
    const g = this.g, p = game.p, t = game.t, w = this.world;
    const cx = Math.round(game.cam.x), cy = Math.round(game.cam.y);
    if (game.epoch !== this.epoch) { this.epoch = game.epoch; this.miniG.clearRect(0, 0, MW, MH); }
    for (const i of game.newExplored.splice(0)) {
      this.miniG.fillStyle = BASE[w.tiles[i]];
      this.miniG.fillRect(i % MW, (i / MW) | 0, 1, 1);
    }
    g.fillStyle = '#243a8c'; g.fillRect(0, 0, VW, VH);
    g.drawImage(this.map, cx, cy, VW, VH, 0, 0, VW, VH);

    // kilau air
    const tx0 = Math.floor(cx / TILE), ty0 = Math.floor(cy / TILE), fr = Math.floor(t * 1.5);
    for (let ty = ty0; ty <= ty0 + VH / TILE + 1; ty++) for (let tx = tx0; tx <= tx0 + VW / TILE + 1; tx++) {
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
      const tt = w.tiles[ty * MW + tx];
      if (tt > T.SEA) continue;
      const h = hash2(tx, ty, fr + 77);
      if (h > 0.93) { g.fillStyle = tt === T.DEEP ? '#5a7be0' : '#cfeeff'; g.fillRect(tx * TILE - cx + Math.floor(h * 1000) % 6, ty * TILE - cy + Math.floor(h * 7000) % 8, 2, 1); }
    }

    this.drawObjects(game, cx, cy);
    for (const q of game.particles) {
      g.globalAlpha = Math.max(0, q.life / q.max) * 0.8;
      g.fillStyle = q.col;
      g.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), q.s, q.s);
    }
    g.globalAlpha = 1;
    if (game.state !== 'title') this.drawVehicle(game, cx, cy);

    if (game.state === 'title') this.drawTitle(game);
    else this.drawHud(game, muted);
    if (game.state === 'over') this.drawEnd(game, 'BBM HABIS!', '#ef7d57', 'MESIN MATI DI TENGAH JALAN');
    if (game.state === 'win') this.drawEnd(game, 'SELAMAT!', '#ffcd75', 'KAMU SUDAH MENJELAJAHI DUNIA');
  }

  drawTitle(game) {
    const g = this.g;
    g.fillStyle = 'rgba(10,12,30,0.62)'; g.fillRect(0, 0, VW, VH);
    text(g, 'PENJELAJAH', VW / 2, 12, '#ffcd75', { scale: 3, align: 'center' });
    text(g, 'DUNIA MINI', VW / 2, 31, '#f4f4f4', { scale: 3, align: 'center' });
    const xs = [86, 108, 134, 160];
    slotKeys.forEach((k, i) => { const s = SPR[k]; g.drawImage(s, xs[i] - (s.width >> 1), 62 - (s.height >> 1)); });
    const L = ['PANAH / WASD : GAS, REM, BELOK', '1 2 3 4 / Q E : GANTI KENDARAAN', 'TEMUKAN 8 LANDMARK DI PETA', 'ISI BBM DI POS BBM DI PANTAI', 'M : SUARA ON/OFF'];
    L.forEach((s, i) => text(g, s, VW / 2, 80 + i * 8, '#dfe6f5', { align: 'center' }));
    if (Math.floor(game.t * 2) % 2 === 0) text(g, 'TEKAN ENTER ATAU SENTUH LAYAR', VW / 2, 128, '#73eff7', { align: 'center' });
    if (game.best > 0) text(g, 'REKOR ' + fmt(game.best), VW / 2, 5, '#94b0c2', { align: 'center' });
  }

  drawEnd(game, title, col, sub) {
    const g = this.g;
    g.fillStyle = 'rgba(10,12,30,0.7)'; g.fillRect(0, 0, VW, VH);
    text(g, title, VW / 2, 34, col, { scale: 3, align: 'center' });
    text(g, sub, VW / 2, 58, '#dfe6f5', { align: 'center' });
    text(g, 'LANDMARK ' + game.found.size + '/' + game.world.landmarks.length + '   SKOR ' + game.score, VW / 2, 74, '#f4f4f4', { align: 'center' });
    text(g, 'WAKTU ' + fmt(game.time), VW / 2, 84, '#f4f4f4', { align: 'center' });
    if (game.state === 'win') text(g, game.newBest ? 'REKOR BARU!' : 'REKOR ' + fmt(game.best), VW / 2, 94, '#38b764', { align: 'center' });
    if (Math.floor(game.t * 2) % 2 === 0) text(g, 'ENTER / SENTUH UNTUK MAIN LAGI', VW / 2, 120, '#73eff7', { align: 'center' });
  }

  drawHud(game, muted) {
    const g = this.g, p = game.p, w = this.world, v = VEHICLES[p.veh];
    // panel kiri atas
    panel(g, 3, 3, 76, 38);
    text(g, v.nama, 7, 7, '#ffcd75');
    text(g, 'BBM', 7, 16, '#dfe6f5');
    g.fillStyle = '#1a1c2c'; g.fillRect(25, 15, 51, 7);
    const fc = game.fuel > 50 ? '#38b764' : game.fuel > 25 ? '#ffcd75' : (Math.floor(game.t * 4) % 2 ? '#b13e53' : '#ef7d57');
    g.fillStyle = fc; g.fillRect(26, 16, Math.round(49 * game.fuel / 100), 5);
    text(g, 'JEJAK ' + game.found.size + '/' + w.landmarks.length, 7, 25, '#f4f4f4');
    text(g, fmt(game.time) + '  SKOR ' + game.score, 7, 33, '#94b0c2');

    // minimap
    const mx = VW - 52, my = 3;
    panel(g, mx - 1, my, 50, 34);
    g.fillStyle = '#0b0d1a'; g.fillRect(mx, my + 1, 48, 32);
    g.drawImage(this.mini, 0, 0, MW, MH, mx, my + 1, 48, 32);
    const blink = Math.floor(game.t * 3) % 2 === 0;
    const bx = (x) => mx + Math.round(x / WORLD_W * 48), by = (y) => my + 1 + Math.round(y / WORLD_H * 32);
    for (const s of w.stations) if (game.explored[s.ty * MW + s.tx]) { g.fillStyle = '#38b764'; g.fillRect(bx(s.x), by(s.y), 2, 2); }
    for (const lm of w.landmarks) {
      const found = game.found.has(lm.id);
      if (found || game.explored[lm.ty * MW + lm.tx]) { g.fillStyle = found ? '#ffcd75' : (blink ? '#ffffff' : '#73eff7'); g.fillRect(bx(lm.x) - 1, by(lm.y) - 1, 2, 2); }
    }
    if (blink) { g.fillStyle = '#ef2a4a'; g.fillRect(bx(p.x) - 1, by(p.y) - 1, 3, 3); }

    // slot kendaraan
    const sx0 = Math.round((VW - 94) / 2), sy0 = VH - 21;
    slotKeys.forEach((k, i) => {
      const x = sx0 + i * 24;
      g.fillStyle = 'rgba(20,22,44,0.8)'; g.fillRect(x, sy0, 22, 18);
      g.fillStyle = i === p.veh ? '#ffcd75' : '#5c6a99';
      g.fillRect(x, sy0, 22, 1); g.fillRect(x, sy0 + 17, 22, 1); g.fillRect(x, sy0, 1, 18); g.fillRect(x + 21, sy0, 1, 18);
      const s = SPR[k];
      g.drawImage(s, x + 11 - (s.width >> 1), sy0 + 9 - (s.height >> 1));
      text(g, String(i + 1), x + 3, sy0 + 3, i === p.veh ? '#ffcd75' : '#94b0c2', { shadow: false });
    });
    text(g, 'M:SUARA ' + (muted ? 'OFF' : 'ON'), 4, VH - 8, '#94b0c2');

    // pesan & banner
    if (game.msg.t > 0 && game.state === 'play') {
      const wd = textWidth(game.msg.text, 1) + 8;
      panel(g, Math.round((VW - wd) / 2), 106, wd, 11);
      text(g, game.msg.text, VW / 2, 109, '#f4f4f4', { align: 'center', shadow: false });
    }
    if (game.banner.t > 0) {
      const a = Math.min(1, game.banner.t * 3);
      g.globalAlpha = a;
      panel(g, 48, 44, 160, 28);
      text(g, game.banner.text, VW / 2, 49, '#ffcd75', { scale: 2, align: 'center' });
      text(g, game.banner.sub, VW / 2, 63, '#73eff7', { align: 'center' });
      g.globalAlpha = 1;
    }
  }
}

function fmt(s) {
  s = Math.floor(s);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
