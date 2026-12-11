// present.js - menampilkan kanvas pixel-art ke layar tanpa library tambahan.
// Piksel tetap tajam: tiap piksel game = S piksel layar (bilangan bulat) + CSS image-rendering: pixelated.
function fit() {
  const iw = Math.max(1, innerWidth), ih = Math.max(1, innerHeight);
  const S = Math.max(2, Math.ceil(iw / 700), Math.ceil(ih / 460), Math.round(Math.min(iw / 300, ih / 190)));
  return { s: S, w: Math.ceil(iw / S), h: Math.ceil(ih / S) };
}

export async function createPresenter(source, host, onResize) {
  let last = { s: 0, w: 0, h: 0 };
  host.appendChild(source);
  const resize = () => {
    const f = fit();
    if (f.s === last.s && f.w === last.w && f.h === last.h) return;
    last = f;
    onResize(f.w, f.h, f.s); // ubah ukuran kanvas sumber dulu
    source.style.width = f.w * f.s + 'px';
    source.style.height = f.h * f.s + 'px';
  };
  resize();
  return { kind: '2d', resize, present() {}, dispose() { source.remove(); } };
}
