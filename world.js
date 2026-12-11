// world.js - pembuatan peta kecil (96x64 tile) secara prosedural. Tanpa DOM, murni logika.
export const TILE = 8;
export const MW = 96;
export const MH = 64;
export const WORLD_W = MW * TILE;
export const WORLD_H = MH * TILE;
export const T = { DEEP: 0, SEA: 1, SAND: 2, GRASS: 3, FOREST: 4, ROCK: 5, SNOW: 6 };
export const SEED = 11;

export function hash2(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = (t) => t * t * (3 - 2 * t);
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  const u = smooth(xf), v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) { sum += amp * vnoise(x * f, y * f, s + i * 17); f *= 2; amp *= 0.5; }
  return sum / 0.9375;
}

// Pulau Kereta: pulau terpisah di tenggara, penuh rel. Hanya bisa dicapai lewat laut (kapal) atau udara.
export const ISLAND = { ox: 50, oy: 44, w: 22, h: 14 };
function stampIsland(tiles, rail, I) {
  for (let y = I.oy - 3; y < I.oy + I.h + 3; y++) for (let x = I.ox - 3; x < I.ox + I.w + 3; x++) {
    if (x < 0 || y < 0 || x >= MW || y >= MH) continue;
    const dx = Math.max(I.ox - x, 0, x - (I.ox + I.w - 1)), dy = Math.max(I.oy - y, 0, y - (I.oy + I.h - 1));
    const d = Math.max(dx, dy), ix = x - I.ox, iy = y - I.oy;
    let t;
    if (d > 0) t = d >= 3 ? T.DEEP : T.SEA; // parit laut agar terpisah dari pulau utama
    else {
      const edge = ix === 0 || iy === 0 || ix === I.w - 1 || iy === I.h - 1;
      const corner = (ix === 0 || ix === I.w - 1) && (iy === 0 || iy === I.h - 1);
      t = corner ? T.SEA : edge ? T.SAND : T.GRASS;
    }
    tiles[y * MW + x] = t;
  }
  const R = (x, y) => { rail[(I.oy + y) * MW + I.ox + x] = 1; };
  const x0 = 2, x1 = I.w - 3, y0 = 2, y1 = I.h - 3;
  for (let x = x0; x <= x1; x++) { R(x, y0); R(x, y1); R(x, 6); }       // lintasan luar + lintasan tengah
  for (let y = y0; y <= y1; y++) { R(x0, y); R(x1, y); R(7, y); R(14, y); } // jalur tegak
}
export const isRail = (world, tx, ty) => tx >= 0 && ty >= 0 && tx < MW && ty < MH && world.rail[ty * MW + tx] === 1;
export function onIsland(world, px, py) { // di pulau kereta (termasuk pantainya)
  const I = world.island, tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  return tx >= I.ox - 1 && tx < I.ox + I.w + 1 && ty >= I.oy - 1 && ty < I.oy + I.h + 1;
}

// ---------- United Valu: kota atol terinspirasi Tuvalu (Funafuti) ----------
// Cincin karang sempit dengan laguna di tengah, landasan pacu memanjang di jalur selatan, rumah beratap seng,
// gereja, balai (Fale Fono), dermaga di sisi laguna, dan banyak pohon kelapa. Terpisah dari daratan utama.
export const CITY = { cx: 80, cy: 33 };
export const C = { ROAD: 1, RUNWAY: 2, HOUSE: 3, CHURCH: 4, HALL: 5, PIER: 6, PALM: 7, KIOSK: 8, PLAZA: 9, LAGOON: 10 };
export const inCityZone = (tx, ty) => Math.abs(tx - CITY.cx) <= 18 && Math.abs(ty - CITY.cy) <= 11;
export const inCity = (px, py) => inCityZone(Math.floor(px / TILE), Math.floor(py / TILE));
const sq4 = (dx, dy, a, b) => Math.pow(Math.abs(dx) / a, 4) + Math.pow(Math.abs(dy) / b, 4);

function stampCity(tiles, city) {
  const { cx, cy } = CITY;
  const idx = (x, y) => y * MW + x, inb = (x, y) => x >= 1 && y >= 1 && x < MW - 1 && y < MH - 1;
  const land = new Uint8Array(MW * MH);
  for (let dy = -11; dy <= 11; dy++) for (let dx = -18; dx <= 18; dx++) {
    const x = cx + dx, y = cy + dy;
    if (!inb(x, y)) continue;
    const fo = sq4(dx, dy, 14, 7), fi = sq4(dx, dy, 10, 3), fm = sq4(dx, dy, 17, 10);
    if (fo <= 1 && fi >= 1) { tiles[idx(x, y)] = fo > 0.7 || fi < 1.5 ? T.SAND : T.GRASS; land[idx(x, y)] = 1; }
    else if (fm <= 1) { tiles[idx(x, y)] = T.SEA; if (fi < 1) city[idx(x, y)] = C.LAGOON; }
  }
  // dua celah (pass) di cincin: utara & timur, supaya kapal masuk laguna dan cincin terbagi beberapa pulau kecil
  for (let dy = -11; dy <= 11; dy++) for (let dx = -18; dx <= 18; dx++) {
    const x = cx + dx, y = cy + dy;
    if (!inb(x, y) || !land[idx(x, y)]) continue;
    if (((dx === 4 || dx === 5) && dy <= -3) || (dx >= 9 && (dy === -1 || dy === 0))) { tiles[idx(x, y)] = T.SEA; land[idx(x, y)] = 0; }
  }
  const free = (dx, dy) => { const x = cx + dx, y = cy + dy; return inb(x, y) && land[idx(x, y)] === 1 && !city[idx(x, y)]; };
  const put = (dx, dy, code) => { if (free(dx, dy)) city[idx(cx + dx, cy + dy)] = code; };
  const hh = (dx, dy, k) => hash2(cx + dx, cy + dy, 900 + k);
  const scatter = (dx, dy, pHouse, pPalm) => { const r = hh(dx, dy, 1); put(dx, dy, r < pHouse ? C.HOUSE : r < pHouse + pPalm ? C.PALM : 0); };

  for (let dx = -12; dx <= 12; dx++) put(dx, 4, C.ROAD);        // jalan raya selatan
  for (let dy = -4; dy <= 4; dy++) put(-12, dy, C.ROAD);        // jalan sisi barat
  for (let dx = -12; dx <= 3; dx++) put(dx, -4, C.ROAD);        // jalan utara
  for (let dx = -11; dx <= 9; dx++) put(dx, 5, C.RUNWAY);       // landasan pacu (bandara)
  put(-8, 3, C.HALL); put(-4, 3, C.CHURCH);                      // balai (Fale Fono) & gereja
  for (let dx = -9; dx <= 0; dx++) put(dx, 3, C.PLAZA);         // alun-alun
  put(5, 3, C.KIOSK); put(8, 3, C.KIOSK);
  for (let dx = -12; dx <= 12; dx++) if (dx < -9 || dx > 0) scatter(dx, 3, 0.62, 0.26);   // rumah sisi laguna
  for (let dx = -11; dx <= 11; dx++) if (dx < -9 || dx > -3) put(dx, 6, hh(dx, 6, 2) < 0.5 ? C.PALM : 0); // pantai: kelapa
  for (let dy = -5; dy <= 3; dy++) { scatter(-13, dy, 0.6, 0.25); scatter(-11, dy, 0.55, 0.3); }
  for (let dy = -2; dy <= 2; dy++) put(-10, dy, hh(-10, dy, 3) < 0.4 ? C.PALM : 0);
  put(-14, 0, C.PALM);
  for (let dx = -9; dx <= 3; dx++) { scatter(dx, -3, 0.55, 0.25); scatter(dx, -5, 0.5, 0.3); put(dx, -6, hh(dx, -6, 4) < 0.4 ? C.PALM : 0); }
  for (let dx = 6; dx <= 13; dx++) for (let dy = -6; dy <= -2; dy++) scatter(dx, dy, 0.2, 0.5);   // pulau kecil timur laut
  for (let dx = 10; dx <= 13; dx++) for (let dy = 1; dy <= 5; dy++) scatter(dx, dy, 0.2, 0.5);    // ujung tenggara
  for (let dy = -1; dy <= 2; dy++) { const i = idx(cx - 2, cy + dy); if (tiles[i] <= T.SEA) city[i] = C.PIER; } // dermaga ke laguna
}

export function passableAt(world, medium, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= MW || ty >= MH) return medium === 'air';
  const c = world.city[ty * MW + tx];
  if (medium !== 'air') {
    if (c === C.PIER) return medium === 'foot' || medium === 'land'; // dermaga: bisa dilewati orang/darat, menghalangi kapal
    if (c === C.HOUSE || c === C.CHURCH || c === C.HALL || c === C.KIOSK) return false; // bangunan
  }
  return passable(medium, world.tiles[ty * MW + tx]);
}

export const isWater = (t) => t <= T.SEA;
export function passable(medium, t) {
  if (medium === 'air') return true;
  if (medium === 'water') return t <= T.SEA;
  if (medium === 'foot') return t >= T.SAND; // orang bisa jalan di semua daratan
  return t >= T.SAND && t <= T.FOREST; // darat: pasir, rumput, hutan
}

export const LANDMARK_DEFS = [
  { id: 'puncak', nama: 'PUNCAK SALJU', types: [T.SNOW, T.ROCK] },
  { id: 'piramida', nama: 'PIRAMIDA', types: [T.SAND] },
  { id: 'mercusuar', nama: 'MERCUSUAR', types: [T.SAND], coastal: true },
  { id: 'menara', nama: 'MENARA', types: [T.GRASS] },
  { id: 'kuil', nama: 'KUIL', types: [T.FOREST, T.GRASS] },
  { id: 'kastil', nama: 'KASTIL', types: [T.GRASS] },
  { id: 'oasis', nama: 'OASIS', types: [T.SAND] },
  { id: 'moai', nama: 'PATUNG MOAI', types: [T.ROCK, T.GRASS, T.SAND] },
];

export function buildWorld(seed = SEED) {
  const tiles = new Uint8Array(MW * MH);
  for (let y = 0; y < MH; y++) {
    for (let x = 0; x < MW; x++) {
      const n = fbm(x / 12, y / 12, seed);
      const dx = ((x + 0.5) / MW) * 2 - 1, dy = ((y + 0.5) / MH) * 2 - 1;
      const edge = Math.max(Math.abs(dx), Math.abs(dy));
      const fall = Math.pow(Math.max(0, (edge - 0.5) / 0.5), 1.5) * 0.7;
      const e = n * 1.25 - fall - 0.08;
      let t;
      if (e < 0.30) t = T.DEEP;
      else if (e < 0.42) t = T.SEA;
      else if (e < 0.47) t = T.SAND;
      else if (e < 0.74) t = fbm(x / 6 + 40, y / 6 + 40, seed + 5) > 0.58 ? T.FOREST : T.GRASS;
      else if (e < 0.88) t = T.ROCK;
      else t = T.SNOW;
      tiles[y * MW + x] = t;
    }
  }
  const rail = new Uint8Array(MW * MH);
  const I = ISLAND;
  stampIsland(tiles, rail, I);
  const city = new Uint8Array(MW * MH);
  stampCity(tiles, city);
  const inIsl = (x, y) => (x >= I.ox - 3 && x < I.ox + I.w + 3 && y >= I.oy - 3 && y < I.oy + I.h + 3) || inCityZone(x, y);
  const world = { w: MW, h: MH, tiles, rail, city, seed, landmarks: [], stations: [], start: { x: 0, y: 0 },
    island: { ox: I.ox, oy: I.oy, w: I.w, h: I.h, tx0: I.ox, ty0: I.oy } };
  const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? T.DEEP : tiles[y * MW + x]);
  const coastal = (x, y) => isWater(at(x + 1, y)) || isWater(at(x - 1, y)) || isWater(at(x, y + 1)) || isWater(at(x, y - 1));

  // Stasiun BBM / pelabuhan: pasir di tepi laut. Stasiun pertama = titik awal (terdekat ke tengah peta).
  const coasts = [];
  for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) if (at(x, y) === T.SAND && coastal(x, y) && !inIsl(x, y)) coasts.push([x, y]);
  const far = (cands, placed) => {
    let best = null, bd = -1;
    for (const c of cands) {
      let md = 1e9;
      for (const p of placed) md = Math.min(md, Math.hypot(c[0] - p[0], c[1] - p[1]));
      if (md > bd) { bd = md; best = c; }
    }
    return best;
  };
  if (coasts.length) {
    let first = null, fd = 1e9;
    for (const c of coasts) { const d = Math.hypot(c[0] - MW / 2, c[1] - MH / 2); if (d < fd) { fd = d; first = c; } }
    const st = [first];
    for (let i = 0; i < 3; i++) { const c = far(coasts, st); if (c) st.push(c); }
    world.stations = st.map(([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE, tx: x, ty: y }));
    world.start = { x: world.stations[0].x, y: world.stations[0].y };
  }
  // Landmark: titik terjauh satu sama lain agar tersebar di seluruh peta.
  const placed = world.stations.map((s) => [s.tx, s.ty]);
  for (const def of LANDMARK_DEFS) {
    let cands = [];
    for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) {
      if (inIsl(x, y) || !def.types.includes(at(x, y))) continue;
      if (def.coastal && !coastal(x, y)) continue;
      cands.push([x, y]);
    }
    if (!cands.length) for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) if (at(x, y) >= T.SAND && !inIsl(x, y)) cands.push([x, y]);
    const c = far(cands, placed);
    if (!c) continue;
    placed.push(c);
    world.landmarks.push({ id: def.id, nama: def.nama, tx: c[0], ty: c[1], x: (c[0] + 0.5) * TILE, y: (c[1] + 0.5) * TILE });
  }
  // Landmark tambahan + pos BBM di Pulau Kereta
  const lx = I.ox + 10, ly = I.oy + 4, sx = I.ox, sy = I.oy + 6;
  world.landmarks.push({ id: 'stasiun', nama: 'STASIUN KERETA', tx: lx, ty: ly, x: (lx + 0.5) * TILE, y: (ly + 0.5) * TILE });
  world.stations.push({ x: (sx + 0.5) * TILE, y: (sy + 0.5) * TILE, tx: sx, ty: sy, island: true });
  // Landmark & pos BBM/dermaga di United Valu
  const ux = CITY.cx - 6, uy = CITY.cy + 3, bx = CITY.cx, by = CITY.cy + 3;
  world.landmarks.push({ id: 'united', nama: 'UNITED VALU', tx: ux, ty: uy, x: (ux + 0.5) * TILE, y: (uy + 0.5) * TILE });
  world.stations.push({ x: (bx + 0.5) * TILE, y: (by + 0.5) * TILE, tx: bx, ty: by, city: true });
  return world;
}

export function tileAt(world, px, py) {
  const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= MW || y >= MH) return T.DEEP;
  return world.tiles[y * MW + x];
}
