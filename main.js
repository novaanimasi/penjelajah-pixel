// main.js - titik masuk: gabungkan dunia, game, input, dan render.
import { buildWorld } from './world.js';
import { Game, view, VEHICLES, MENU_ORDER } from './game.js';
import { Input, toggleFullscreen } from './input.js';
import { Sfx } from './audio.js';
import { Renderer } from './render.js';
import { createPresenter } from './present.js';

const KEY = 'penjelajah-dunia-mini:rekor';
const loadBest = () => { try { return Number(localStorage.getItem(KEY)) || 0; } catch (_) { return 0; } };
const saveBest = (v) => { try { localStorage.setItem(KEY, String(v)); } catch (_) {} };

async function main() {
  const world = buildWorld();
  const game = new Game(world, loadBest());
  const input = new Input();
  const sfx = new Sfx();
  const gfx = new Renderer(world);
  if (location.search.includes('debug')) window.__game = game; // untuk pengujian: buka index.html?debug
  const stage = document.getElementById('stage');
  view.touch = 'ontouchstart' in window || matchMedia('(pointer: coarse)').matches;
  const presenter = await createPresenter(gfx.canvas, stage, (w, h, sc) => {
    view.w = w; view.h = h; view.s = sc; view.bottom = view.touch ? Math.ceil(136 / sc) : 0;
    gfx.resize(w, h);
    if (game.state !== 'title') game.snapCamera();
  });

  if (view.touch) document.body.classList.add('touch');
  input.bindTouch(document.getElementById('touch'), stage);
  addEventListener('resize', () => presenter.resize());
  addEventListener('orientationchange', () => presenter.resize());
  document.addEventListener('fullscreenchange', () => presenter.resize());
  document.getElementById('fs').addEventListener('click', () => toggleFullscreen());
  const unlock = () => sfx.unlock();
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', unlock);

  // ---------- menu ----------
  const menu = document.getElementById('menu'), msgEl = document.getElementById('menu-msg');
  const btnSound = document.getElementById('opt-sound'), btnTouch = document.getElementById('opt-touch');
  const refreshMenu = () => {
    btnSound.textContent = 'SUARA: ' + (sfx.muted ? 'OFF' : 'ON');
    btnTouch.textContent = 'TOMBOL LAYAR: ' + (view.touch ? 'ON' : 'OFF');
  };
  const setMenu = (open) => {
    menu.hidden = !open;
    if (open) { input.clear(); msgEl.textContent = ''; refreshMenu(); }
  };
  const bottomFor = () => (view.touch ? Math.ceil(136 / view.s) : 0);
  document.getElementById('menu-btn').addEventListener('click', () => setMenu(menu.hidden));
  document.getElementById('menu-x').addEventListener('click', () => setMenu(false));
  const grid = document.getElementById('menu-grid');
  for (const t of MENU_ORDER) {
    const b = document.createElement('button');
    b.textContent = VEHICLES[t].nama;
    b.addEventListener('click', () => {
      sfx.unlock();
      const r = game.spawnVehicle(t);
      if (r.ok) setMenu(false); else msgEl.textContent = r.msg;
    });
    grid.appendChild(b);
  }
  btnSound.addEventListener('click', () => { sfx.muted = !sfx.muted; refreshMenu(); });
  btnTouch.addEventListener('click', () => {
    view.touch = !view.touch;
    document.body.classList.toggle('touch', view.touch);
    view.bottom = bottomFor();
    refreshMenu();
  });
  document.getElementById('opt-full').addEventListener('click', () => toggleFullscreen());

  let last = performance.now();
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.takeMute()) sfx.muted = !sfx.muted;
    if (input.takeMenu()) setMenu(menu.hidden);
    if (!menu.hidden) { // menu terbuka = game berhenti sementara
      input.takeEnter(); input.takeStart(); input.takeMute();
      gfx.draw(game); presenter.present();
      requestAnimationFrame(frame);
      return;
    }
    const wantStart = input.takeStart();
    if (game.state !== 'play') {
      input.takeEnter(); // Enter di layar judul hanya untuk mulai, bukan naik kendaraan
      if (wantStart) { sfx.unlock(); game.start(); }
    }
    game.update(dt, input);
    for (const ev of game.events.splice(0)) {
      sfx.play(ev);
      if (ev === 'win' && game.newBest) saveBest(game.best);
    }
    gfx.draw(game);
    presenter.present();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
main().catch((e) => {
  console.error(e);
  const s = document.getElementById('stage');
  if (s) s.textContent = 'Gagal memulai game: ' + e.message;
});
