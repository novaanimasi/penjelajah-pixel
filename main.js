// main.js - titik masuk: gabungkan dunia, game, input, render, dan Canvas2D.
import { buildWorld } from './world.js';
import { Game } from './game.js';
import { Input } from './input.js';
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
  const view = new Renderer(world);
  const stage = document.getElementById('stage');
  const presenter = await createPresenter(view.canvas, stage);

  if ('ontouchstart' in window || matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
  input.bindTouch(document.getElementById('touch'), stage);
  addEventListener('resize', presenter.resize);
  addEventListener('orientationchange', presenter.resize);
  const unlock = () => sfx.unlock();
  addEventListener('pointerdown', unlock);
  addEventListener('keydown', unlock);

  let last = performance.now();
  document.addEventListener('visibilitychange', () => { last = performance.now(); });
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.takeMute()) sfx.muted = !sfx.muted;
    const wantStart = input.takeStart();
    if (game.state !== 'play' && wantStart) { sfx.unlock(); game.start(); }
    game.update(dt, input);
    for (const ev of game.events.splice(0)) {
      sfx.play(ev);
      if (ev === 'win' && game.newBest) saveBest(game.best);
    }
    view.draw(game, sfx.muted);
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
