// render.js - semua gambar pixel-art digambar ke kanvas kecil 256x144 (tanpa aset gambar).
// Kanvas ini ditampilkan apa adanya dengan skala bilangan bulat (lihat present.js).
import { TILE, MW, MH, WORLD_W, WORLD_H, T, hash2, isWater, C, CITY, inCity } from './world.js';
import { view, VEHICLES } from './game.js';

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
const COL = { k: '#1a1c2c', r: '#b13e53', R: '#ef7d57', w: '#f4f4f4', b: '#73eff7', y: '#ffcd75', Y: '#c99a3e', g: '#94b0c2', G: '#566c86', n: '#38b764', t: '#8a5a2b', s: '#ffcd9a', h: '#4a2c17', u: '#e04a4a', p: '#3a4a8c' };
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
  man0: ['..hhh..', '.hhhhh.', '.hsssh.', '.sksks.', '..sss..', '.uuuuu.', 'suuuuus', 's.uuu.s', '..ppp..', '..p.p..', '..k.k..'],
  man1: ['..hhh..', '.hhhhh.', '.hsssh.', '.sksks.', '..sss..', '.uuuuu.', 'suuuuus', 's.uuu.s', '..ppp..', '.p...p.', '.k...k.'],
  bike: ['..kkk....', '.kbbbbkk.', 'kkbwwbbky', '.kbbbbkk.', '..kkk....'],
  stasiun: ['...rrr...', '..rrrrr..', '.rrrrrrr.', '.wwwwwww.', '.wbwkwbw.', '.wbwkwbw.', '.wwwwwww.', 'ggggggggg'],
  church: ['....w....', '...www...', '....w....', '...rrr...', '..rrrrr..', '.wwwwwww.', '.wbwwwbw.', '.wbwkwbw.', '.wwwkwww.', '.ggggggg.'],
  hall: ['..ggggg..', '.ggggggg.', 'wwwwwwwww', 'wbwbwbwbw', 'wwwwkwwww', 'wwwwkwwww', 'ggggggggg'],
  moai: ['..ggggg..', '.ggggggg.', '.gkgggkg.', '.ggggggg.', '.gggkggg.', '.ggggggg.', '..ggggg..', '..GGGGG..', '.GGGGGGG.'],
};
const SPR = {};
for (const k in ART) SPR[k] = sprite(ART[k]);
(function unitedSprite() { // tiang + bendera Tuvalu (biru muda, Union Jack, bintang kuning) di atas alas
  const c = mk(13, 15), g = c.getContext('2d');
  g.fillStyle = '#1a1c2c'; g.fillRect(1, 0, 1, 12);
  g.fillStyle = '#6fa8dc'; g.fillRect(2, 0, 11, 7);
  g.fillStyle = '#1d3a8a'; g.fillRect(2, 0, 5, 3);
  g.fillStyle = '#ffffff'; g.fillRect(4, 0, 1, 3); g.fillRect(2, 1, 5, 1);
  g.fillStyle = '#b13e53'; g.fillRect(4, 1, 1, 1);
  g.fillStyle = '#ffcd75'; for (const [x, y] of [[8, 1], [11, 1], [9, 3], [12, 4], [8, 5], [10, 6], [7, 3], [11, 5], [12, 2]]) g.fillRect(x, y, 1, 1);
  g.fillStyle = '#94b0c2'; g.fillRect(0, 12, 13, 3);
  g.fillStyle = '#566c86'; g.fillRect(0, 14, 13, 1);
  g.fillStyle = '#ffffff'; g.fillRect(3, 13, 7, 1);
  SPR.united = c;
})();
(function trainSprite() { // kereta 24x7 menghadap timur: 2 gerbong + lokomotif
  const c = mk(24, 7), g = c.getContext('2d');
  g.fillStyle = '#1a1c2c'; g.fillRect(0, 0, 24, 7);
  g.fillStyle = '#94b0c2'; g.fillRect(1, 1, 9, 5); g.fillRect(11, 1, 6, 5);
  g.fillStyle = '#73eff7'; for (const x of [2, 5, 8, 12, 15]) g.fillRect(x, 2, 1, 2);
  g.fillStyle = '#566c86'; g.fillRect(1, 5, 9, 1); g.fillRect(11, 5, 6, 1);
  g.fillStyle = '#b13e53'; g.fillRect(18, 1, 5, 5);
  g.fillStyle = '#ef7d57'; g.fillRect(18, 1, 5, 1);
  g.fillStyle = '#73eff7'; g.fillRect(20, 2, 2, 2);
  g.fillStyle = '#ffcd75'; g.fillRect(23, 3, 1, 1);
  SPR.train = c;
})();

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
  drawRails(g, world);
  drawCity(g, world);
  return c;
}

function drawCity(g, world) { // United Valu: laguna, jalan, landasan, rumah seng, gereja, balai, dermaga, kelapa
  const K = world.city, at = (x, y) => (x >= 0 && y >= 0 && x < MW && y < MH ? K[y * MW + x] : 0);
  const ter = (x, y) => (x >= 0 && y >= 0 && x < MW && y < MH ? world.tiles[y * MW + x] : T.DEEP);
  const WALL = ['#e6e2d3', '#ffcd75', '#9fd8e8', '#f2a7a0'], ROOF = ['#b13e53', '#566c86', '#3b5dc9', '#2e7d4f'];
  const road = (x, y) => at(x, y) === C.ROAD || at(x, y) === C.PLAZA;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) { // laguna turkuis + buih
    if (at(tx, ty) !== C.LAGOON) continue;
    const x0 = tx * TILE, y0 = ty * TILE;
    g.fillStyle = '#4fd0d6'; g.fillRect(x0, y0, TILE, TILE);
    g.fillStyle = '#7ae7e9';
    if (hash2(tx, ty, 61) < 0.5) g.fillRect(x0 + Math.floor(hash2(tx, ty, 62) * 5), y0 + Math.floor(hash2(tx, ty, 63) * 7), 2, 1);
    g.fillStyle = '#b8efff';
    if (ter(tx, ty - 1) >= T.SAND) g.fillRect(x0, y0, TILE, 1);
    if (ter(tx, ty + 1) >= T.SAND) g.fillRect(x0, y0 + 7, TILE, 1);
    if (ter(tx - 1, ty) >= T.SAND) g.fillRect(x0, y0, 1, TILE);
    if (ter(tx + 1, ty) >= T.SAND) g.fillRect(x0 + 7, y0, 1, TILE);
  }
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    const k = at(tx, ty);
    if (!k || k === C.LAGOON) continue;
    const x0 = tx * TILE, y0 = ty * TILE, r = hash2(tx, ty, 77);
    if (k === C.ROAD) {
      g.fillStyle = '#5c6073'; g.fillRect(x0, y0, TILE, TILE);
      g.fillStyle = '#4a4e60'; g.fillRect(x0, y0, TILE, 1); g.fillRect(x0, y0 + 7, TILE, 1);
      g.fillStyle = '#e8d27a';
      const horiz = road(tx - 1, ty) || road(tx + 1, ty), vert = road(tx, ty - 1) || road(tx, ty + 1);
      if (horiz && !vert) { if (tx % 2 === 0) g.fillRect(x0 + 1, y0 + 3, 5, 1); }
      else if (vert && !horiz) { if (ty % 2 === 0) g.fillRect(x0 + 3, y0 + 1, 1, 5); }
    } else if (k === C.RUNWAY) {
      g.fillStyle = '#3d4156'; g.fillRect(x0, y0, TILE, TILE);
      g.fillStyle = '#ffffff';
      if (at(tx - 1, ty) !== C.RUNWAY) { for (let i = 1; i < 7; i += 2) g.fillRect(x0 + 1, y0 + i, 3, 1); }
      else if (at(tx + 1, ty) !== C.RUNWAY) { for (let i = 1; i < 7; i += 2) g.fillRect(x0 + 4, y0 + i, 3, 1); }
      else if (tx % 2 === 0) g.fillRect(x0 + 1, y0 + 3, 5, 2);
    } else if (k === C.PLAZA) {
      g.fillStyle = '#d6cfba'; g.fillRect(x0, y0, TILE, TILE);
      g.fillStyle = '#bdb59d'; g.fillRect(x0 + 3, y0, 1, TILE); g.fillRect(x0, y0 + 3, TILE, 1);
    } else if (k === C.PIER) {
      g.fillStyle = '#8a5a2b'; g.fillRect(x0 + 1, y0, 6, TILE);
      g.fillStyle = '#6a4a2b'; g.fillRect(x0 + 1, y0 + 2, 6, 1); g.fillRect(x0 + 1, y0 + 5, 6, 1);
      g.fillStyle = '#4a2c17'; g.fillRect(x0, y0 + 1, 1, 2); g.fillRect(x0 + 7, y0 + 1, 1, 2); g.fillRect(x0, y0 + 5, 1, 2); g.fillRect(x0 + 7, y0 + 5, 1, 2);
    } else if (k === C.HOUSE) {
      const wi = Math.floor(r * 4), ri = Math.floor(hash2(tx, ty, 78) * 4);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x0 + 1, y0 + 7, 7, 1);
      g.fillStyle = ROOF[ri]; g.fillRect(x0 + 1, y0 + 1, 6, 3);
      g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x0 + 1, y0 + 1, 6, 1);
      g.fillStyle = WALL[wi]; g.fillRect(x0 + 1, y0 + 4, 6, 3);
      g.fillStyle = '#4a2c17'; g.fillRect(x0 + 3, y0 + 5, 2, 2);
    } else if (k === C.KIOSK) {
      g.fillStyle = '#3b5dc9'; g.fillRect(x0 + 1, y0 + 2, 6, 2);
      g.fillStyle = '#ffffff'; g.fillRect(x0 + 2, y0 + 2, 1, 2); g.fillRect(x0 + 4, y0 + 2, 1, 2); g.fillRect(x0 + 6, y0 + 2, 1, 2);
      g.fillStyle = '#e6e2d3'; g.fillRect(x0 + 1, y0 + 4, 6, 3);
      g.fillStyle = '#8a5a2b'; g.fillRect(x0 + 2, y0 + 5, 4, 1);
    } else if (k === C.PALM) {
      const lean = r < 0.5 ? 0 : 1;
      g.fillStyle = '#8a5a2b'; g.fillRect(x0 + 3 + lean, y0 + 3, 1, 5); g.fillRect(x0 + 3, y0 + 5, 1, 3);
      g.fillStyle = '#2b8a54'; g.fillRect(x0 + 1, y0 + 1, 6, 1); g.fillRect(x0, y0 + 2, 3, 1); g.fillRect(x0 + 5, y0 + 2, 3, 1); g.fillRect(x0 + 3, y0, 2, 1);
      g.fillStyle = '#38b764'; g.fillRect(x0 + 2, y0 + 1, 3, 1);
      g.fillStyle = '#6a4a2b'; g.fillRect(x0 + 3 + lean, y0 + 2, 1, 1);
    }
  }
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) { // bangunan tinggi digambar paling akhir
    const k = at(tx, ty);
    if (k !== C.CHURCH && k !== C.HALL) continue;
    const sp = k === C.CHURCH ? SPR.church : SPR.hall;
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(tx * TILE, ty * TILE + 7, 9, 1);
    g.drawImage(sp, tx * TILE + 4 - (sp.width >> 1), ty * TILE + 8 - sp.height);
  }
  text(g, 'UNITED VALU', (CITY.cx - 9) * TILE + 1, (CITY.cy + 6) * TILE + 1, '#ffffff'); // tulisan di pantai, terlihat dari udara
}

function drawRails(g, world) { // rel: dasar kerikil, bantalan kayu, dua batang rel
  const R = world.rail;
  const at = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && R[y * MW + x] === 1;
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) {
    if (!at(tx, ty)) continue;
    const x0 = tx * TILE, y0 = ty * TILE;
    const n = at(tx, ty - 1), e = at(tx + 1, ty), s = at(tx, ty + 1), w = at(tx - 1, ty);
    g.fillStyle = '#8d8576'; g.fillRect(x0 + 1, y0 + 1, 6, 6);
    if (e) g.fillRect(x0 + 4, y0 + 1, 4, 6);
    if (w) g.fillRect(x0, y0 + 1, 4, 6);
    if (n) g.fillRect(x0 + 1, y0, 6, 4);
    if (s) g.fillRect(x0 + 1, y0 + 4, 6, 4);
    g.fillStyle = '#6a4a2b';
    if (e || w) { g.fillRect(x0 + 1, y0 + 1, 1, 6); g.fillRect(x0 + 5, y0 + 1, 1, 6); }
    if (n || s) { g.fillRect(x0 + 1, y0 + 1, 6, 1); g.fillRect(x0 + 1, y0 + 5, 6, 1); }
    g.fillStyle = '#d5d9e6';
    if (e || w) { g.fillRect(x0 + (w ? 0 : 2), y0 + 2, (w ? 0 : 0) + (e ? 8 : 6) - (w ? 0 : 2) , 1); g.fillRect(x0 + (w ? 0 : 2), y0 + 5, (e ? 8 : 6) - (w ? 0 : 2), 1); }
    if (n || s) { g.fillRect(x0 + 2, y0 + (n ? 0 : 2), 1, (s ? 8 : 6) - (n ? 0 : 2)); g.fillRect(x0 + 5, y0 + (n ? 0 : 2), 1, (s ? 8 : 6) - (n ? 0 : 2)); }
  }
}

const slotKeys = ['car', 'bike', 'ship', 'train', 'plane', 'jet'];

export class Renderer {
  constructor(world) {
    this.world = world;
    this.canvas = mk(view.w, view.h);
    this.g = this.canvas.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.map = buildMap(world);
    this.mini = mk(MW, MH);
    this.miniG = this.mini.getContext('2d');
    this.epoch = -1;
  }

  resize(w, h) { // dipanggil saat ukuran layar berubah (layar penuh)
    this.canvas.width = w; this.canvas.height = h;
    this.g.imageSmoothingEnabled = false;
  }

  drawObjects(game, cx, cy) {
    const g = this.g, w = this.world, t = game.t, p = game.p;
    for (const s of w.stations) {
      const sx = Math.round(s.x - cx), sy = Math.round(s.y - cy);
      if (sx < -12 || sx > view.w + 12 || sy < -12 || sy > view.h + 12) continue;
      g.drawImage(SPR.station, sx - 4, sy - 6);
    }
    for (const lm of w.landmarks) {
      const sx = Math.round(lm.x - cx), sy = Math.round(lm.y - cy);
      if (sx < -14 || sx > view.w + 14 || sy < -14 || sy > view.h + 14) continue;
      const spr = SPR[lm.id], top = sy + 4 - spr.height;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(sx - 4, sy + 4, 9, 1);
      g.drawImage(spr, sx - (spr.width >> 1), top);
      if (game.found.has(lm.id)) { g.fillStyle = '#ffcd75'; g.fillRect(sx - 1, top - 3, 3, 1); g.fillRect(sx, top - 4, 1, 3); }
      else if (Math.hypot(lm.x - p.x, lm.y - p.y) < 70 && Math.floor(t * 2) % 2 === 0) text(g, '?', sx - 1, top - 8, '#ffcd75');
    }
  }

  drawVehicles(game, cx, cy) {
    const g = this.g, step = Math.PI / 8;
    const order = game.vehicles.map((e, i) => i).sort((a, b) => (a === game.drive) - (b === game.drive));
    for (const i of order) {
      const e = game.vehicles[i], def = VEHICLES[e.t], driven = i === game.drive;
      const x = Math.round(e.x - cx), y = Math.round(e.y - cy);
      if (x < -16 || x > view.w + 16 || y < -16 || y > view.h + 16) continue;
      const spr = SPR[def.id];
      const air = def.medium === 'air' && driven;
      const lift = air ? (def.id === 'jet' ? 7 : 5) + Math.round(Math.sin(game.t * 3)) : 0;
      g.fillStyle = 'rgba(0,0,0,0.3)';
      if (air) g.fillRect(x - 4, y + 3, 8, 3); else if (def.medium !== 'water') g.fillRect(x - 4, y + 1, 9, 3);
      const a = Math.round(e.ang / step) * step;
      g.save();
      g.translate(x, y - lift);
      g.rotate(a);
      g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
      g.restore();
    }
  }

  drawPerson(game, cx, cy) {
    if (game.drive >= 0) return;
    const g = this.g, P = game.person;
    const x = Math.round(P.x - cx), y = Math.round(P.y - cy);
    const frame = P.moving && Math.floor(P.anim) % 2 ? SPR.man1 : SPR.man0;
    const bob = P.moving && Math.floor(P.anim) % 2 ? -1 : 0;
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 3, y + 1, 7, 2);
    g.save();
    g.translate(x, y);
    if (P.face < 0) g.scale(-1, 1);
    g.drawImage(frame, -3, -9 + bob);
    g.restore();
  }

  draw(game) {
    const g = this.g, t = game.t, w = this.world;
    const cx = Math.round(game.cam.x), cy = Math.round(game.cam.y);
    if (game.epoch !== this.epoch) { this.epoch = game.epoch; this.miniG.clearRect(0, 0, MW, MH); }
    for (const i of game.newExplored.splice(0)) {
      this.miniG.fillStyle = BASE[w.tiles[i]];
      this.miniG.fillRect(i % MW, (i / MW) | 0, 1, 1);
    }
    g.fillStyle = '#243a8c'; g.fillRect(0, 0, view.w, view.h);
    const sw = Math.min(view.w, WORLD_W), sh = Math.min(view.h, WORLD_H);
    g.drawImage(this.map, cx, cy, sw, sh, 0, 0, sw, sh);

    // kilau air
    const tx0 = Math.floor(cx / TILE), ty0 = Math.floor(cy / TILE), fr = Math.floor(t * 1.5);
    for (let ty = ty0; ty <= ty0 + view.h / TILE + 1; ty++) for (let tx = tx0; tx <= tx0 + view.w / TILE + 1; tx++) {
      if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) continue;
      const tt = w.tiles[ty * MW + tx];
      if (tt > T.SEA) continue;
      const h = hash2(tx, ty, fr + 77);
      if (h > 0.93) { g.fillStyle = tt === T.DEEP ? '#5a7be0' : '#cfeeff'; g.fillRect(tx * TILE - cx + Math.floor(h * 1000) % 6, ty * TILE - cy + Math.floor(h * 7000) % 8, 2, 1); }
    }

    this.drawObjects(game, cx, cy);
    this.drawVehicles(game, cx, cy);
    if (game.state !== 'title') this.drawPerson(game, cx, cy);
    for (const q of game.particles) {
      g.globalAlpha = Math.max(0, q.life / q.max) * 0.8;
      g.fillStyle = q.col;
      g.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), q.s, q.s);
    }
    g.globalAlpha = 1;

    if (game.state === 'title') this.drawTitle(game);
    else this.drawHud(game);
    if (game.state === 'win') this.drawEnd(game, 'SELAMAT!', '#ffcd75', 'KAMU SUDAH MENJELAJAHI DUNIA');
  }

  drawTitle(game) {
    const g = this.g, cxm = view.w / 2;
    g.fillStyle = 'rgba(10,12,30,0.62)'; g.fillRect(0, 0, view.w, view.h);
    g.save(); g.translate(0, Math.round((view.h - 144) / 2));
    text(g, 'PENJELAJAH', cxm, 12, '#ffcd75', { scale: 3, align: 'center' });
    text(g, 'DUNIA MINI', cxm, 31, '#f4f4f4', { scale: 3, align: 'center' });
    const icons = ['man0', ...slotKeys].map((k) => SPR[k]);
    const gap = 6, tw = icons.reduce((a, i) => a + i.width, 0) + gap * (icons.length - 1);
    let ix = Math.round(cxm - tw / 2);
    for (const sp of icons) { g.drawImage(sp, ix, 62 - (sp.height >> 1)); ix += sp.width + gap; }
    const L = ['WASD / PANAH : GERAK, GAS, BELOK', 'ENTER : NAIK / TURUN KENDARAAN', 'S : REM   SPASI : REM TANGAN / LARI', 'MENU : MUNCULKAN KENDARAAN', 'KERETA ADA DI PULAU REL (NAIK KAPAL)', 'TEMUKAN ' + game.world.landmarks.length + ' LANDMARK - ISI BBM DI POS', 'F : LAYAR PENUH   M : SUARA'];
    L.forEach((t2, i) => text(g, t2, cxm, 76 + i * 7, '#dfe6f5', { align: 'center' }));
    if (Math.floor(game.t * 2) % 2 === 0) text(g, 'TEKAN ENTER ATAU SENTUH LAYAR', cxm, 130, '#73eff7', { align: 'center' });
    if (game.best > 0) text(g, 'REKOR ' + fmt(game.best), cxm, 5, '#94b0c2', { align: 'center' });
    g.restore();
  }

  drawEnd(game, title, col, sub) {
    const g = this.g, cxm = view.w / 2;
    g.fillStyle = 'rgba(10,12,30,0.7)'; g.fillRect(0, 0, view.w, view.h);
    g.save(); g.translate(0, Math.round((view.h - 144) / 2));
    text(g, title, cxm, 34, col, { scale: 3, align: 'center' });
    text(g, sub, cxm, 58, '#dfe6f5', { align: 'center' });
    text(g, 'LANDMARK ' + game.found.size + '/' + game.world.landmarks.length + '   SKOR ' + game.score, cxm, 74, '#f4f4f4', { align: 'center' });
    text(g, 'WAKTU ' + fmt(game.time), cxm, 84, '#f4f4f4', { align: 'center' });
    if (game.state === 'win') text(g, game.newBest ? 'REKOR BARU!' : 'REKOR ' + fmt(game.best), cxm, 94, '#38b764', { align: 'center' });
    if (Math.floor(game.t * 2) % 2 === 0) text(g, 'ENTER / SENTUH UNTUK MAIN LAGI', cxm, 120, '#73eff7', { align: 'center' });
    g.restore();
  }

  drawHud(game) {
    const g = this.g, p = game.p, w = this.world, def = game.def, driving = game.drive >= 0;
    // panel kiri atas
    panel(g, 3, 3, 76, 38);
    text(g, def.nama, 7, 7, '#ffcd75');
    if (driving) {
      text(g, 'BBM', 7, 16, '#dfe6f5');
      g.fillStyle = '#1a1c2c'; g.fillRect(25, 15, 51, 7);
      const fu = p.fuel;
      const fc = fu > 50 ? '#38b764' : fu > 25 ? '#ffcd75' : (Math.floor(game.t * 4) % 2 ? '#b13e53' : '#ef7d57');
      g.fillStyle = fc; g.fillRect(26, 16, Math.round(49 * fu / 100), 5);
    } else text(g, 'SPASI: LARI', 7, 16, '#94b0c2');
    text(g, 'JEJAK ' + game.found.size + '/' + w.landmarks.length, 7, 25, '#f4f4f4');
    text(g, fmt(game.time) + '  SKOR ' + game.score, 7, 33, '#94b0c2');
    if (game.hb && driving) text(g, 'REM TANGAN!', 7, 45, '#ef7d57');
    else if (game.braking && driving) text(g, 'REM', 7, 45, '#ffcd75');

    if (inCity(p.x, p.y)) text(g, 'UNITED VALU', view.w - 4, 40, '#6fa8dc', { align: 'right' });

    // minimap
    const mx = view.w - 52, my = 3;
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

    // petunjuk Enter, pesan, bantuan (di layar sentuh pendek: pindah ke atas agar tidak menutupi pemain)
    const up = view.touch && view.h < 260, hintY = up ? 36 : view.h - view.bottom - 22, msgY = up ? 22 : view.h - view.bottom - 38;
    if (game.hint) {
      const wd = textWidth(game.hint, 1) + 10;
      panel(g, Math.round((view.w - wd) / 2), hintY, wd, 12);
      text(g, game.hint, view.w / 2, hintY + 3, '#ffcd75', { align: 'center', shadow: false });
    }
    if (game.msg.t > 0 && game.state === 'play') {
      const wd = Math.min(view.w - 4, textWidth(game.msg.text, 1) + 8);
      panel(g, Math.round((view.w - wd) / 2), msgY, wd, 11);
      text(g, game.msg.text, view.w / 2, msgY + 3, '#f4f4f4', { align: 'center', shadow: false });
    }
    if (game.time < 20 && !view.touch) text(g, 'ENTER NAIK/TURUN  S REM  SPASI REM TANGAN', 4, view.h - 8, '#94b0c2');
    if (game.banner.t > 0) {
      g.globalAlpha = Math.min(1, game.banner.t * 3);
      const bw = Math.min(160, view.w - 8);
      panel(g, Math.round((view.w - bw) / 2), 48, bw, 28);
      text(g, game.banner.text, view.w / 2, 53, '#ffcd75', { scale: bw >= 150 ? 2 : 1, align: 'center' });
      text(g, game.banner.sub, view.w / 2, 67, '#73eff7', { align: 'center' });
      g.globalAlpha = 1;
    }
  }
}

function fmt(s) {
  s = Math.floor(s);
  return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
