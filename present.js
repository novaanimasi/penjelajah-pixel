// present.js - menampilkan kanvas pixel-art LANGSUNG pakai Canvas2D bawaan browser.
// Tidak ada Three.js, tidak ada WebGL, tidak butuh internet / file vendor sama sekali.
// Supaya tetap kelihatan bagus: piksel discale bulat (tajam, anti-blur) + overlay
// scanline tipis & vignette halus ala layar CRT lama untuk kesan "retro" yang lebih hidup.

// Ukuran layar logis mengikuti jendela: tiap piksel game = S piksel layar (bilangan bulat -> tajam).
function fit() {
  const iw = Math.max(1, innerWidth), ih = Math.max(1, innerHeight);
  const S = Math.max(2, Math.ceil(iw / 700), Math.ceil(ih / 460), Math.round(Math.min(iw / 300, ih / 190)));
  return { s: S, w: Math.ceil(iw / S), h: Math.ceil(ih / S) };
}

// Overlay efek (scanline + vignette) digambar sekali di kanvas terpisah berukuran layar
// penuh, lalu ditumpuk di atas kanvas game lewat CSS - jadi tidak membebani loop render.
function buildOverlay(pxW, pxH) {
  const c = document.createElement('canvas');
  c.width = pxW; c.height = pxH;
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:overlay;';
  const ctx = c.getContext('2d');

  // Scanline halus tiap 2px, sangat tipis supaya tidak merusak kejelasan piksel.
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < pxH; y += 2) ctx.fillRect(0, y, pxW, 1);

  // Vignette lembut di tepi layar.
  const g = ctx.createRadialGradient(
    pxW / 2, pxH / 2, Math.min(pxW, pxH) * 0.35,
    pxW / 2, pxH / 2, Math.max(pxW, pxH) * 0.72
  );
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, pxW, pxH);

  return c;
}

export async function createPresenter(source, host, onResize) {
  console.info('[game] Render: Canvas2D (tanpa internet, tanpa Three.js)');

  // Kanvas sumber (piksel game) ditaruh di dalam pembungkus supaya overlay bisa
  // ditumpuk tepat di atasnya tanpa mengubah ukuran logis yang dipakai game.
  const wrap = document.createElement('div');
  wrap.style.cssText = 'position:relative;line-height:0;';
  source.style.cssText = 'display:block;image-rendering:pixelated;image-rendering:crisp-edges;';
  wrap.appendChild(source);
  host.appendChild(wrap);

  let overlay = null;
  let last = { s: 0, w: 0, h: 0 };
  const changed = (f) => f.s !== last.s || f.w !== last.w || f.h !== last.h;

  const resize = () => {
    const f = fit();
    if (!changed(f)) return;
    last = f;
    onResize(f.w, f.h, f.s); // ubah ukuran kanvas sumber (resolusi logis game) dulu

    const pxW = f.w * f.s, pxH = f.h * f.s;
    source.style.width = pxW + 'px';
    source.style.height = pxH + 'px';
    wrap.style.width = pxW + 'px';
    wrap.style.height = pxH + 'px';

    if (overlay) overlay.remove();
    overlay = buildOverlay(pxW, pxH);
    wrap.appendChild(overlay);
  };
  resize();

  return {
    kind: '2d',
    resize,
    present() {}, // Canvas2D biasa tidak butuh langkah "present" terpisah - sudah tergambar langsung.
    dispose() { wrap.remove(); },
  };
}
