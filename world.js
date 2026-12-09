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

export const isWater = (t) => t <= T.SEA;
export function passable(medium, t) {
  if (medium === 'air') return true;
  if (medium === 'water') return t <= T.SEA;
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
  const world = { w: MW, h: MH, tiles, seed, landmarks: [], stations: [], start: { x: 0, y: 0 } };
  const at = (x, y) => (x < 0 || y < 0 || x >= MW || y >= MH ? T.DEEP : tiles[y * MW + x]);
  const coastal = (x, y) => isWater(at(x + 1, y)) || isWater(at(x - 1, y)) || isWater(at(x, y + 1)) || isWater(at(x, y - 1));

  // Stasiun BBM / pelabuhan: pasir di tepi laut. Stasiun pertama = titik awal (terdekat ke tengah peta).
  const coasts = [];
  for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) if (at(x, y) === T.SAND && coastal(x, y)) coasts.push([x, y]);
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
      if (!def.types.includes(at(x, y))) continue;
      if (def.coastal && !coastal(x, y)) continue;
      cands.push([x, y]);
    }
    if (!cands.length) for (let y = 3; y < MH - 3; y++) for (let x = 3; x < MW - 3; x++) if (at(x, y) >= T.SAND) cands.push([x, y]);
    const c = far(cands, placed);
    if (!c) continue;
    placed.push(c);
    world.landmarks.push({ id: def.id, nama: def.nama, tx: c[0], ty: c[1], x: (c[0] + 0.5) * TILE, y: (c[1] + 0.5) * TILE });
  }
  return world;
}

export function tileAt(world, px, py) {
  const x = Math.floor(px / TILE), y = Math.floor(py / TILE);
  if (x < 0 || y < 0 || x >= MW || y >= MH) return T.DEEP;
  return world.tiles[y * MW + x];
}
