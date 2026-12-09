// present.js - menampilkan kanvas pixel-art lewat Three.js (OrthographicCamera + CanvasTexture, filter Nearest
// agar piksel tetap tajam). Urutan pemuatan Three.js: vendor/three.module.js (lokal) -> CDN jsDelivr -> kanvas biasa.
const THREE_URLS = ['../vendor/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js'];

export async function createPresenter(source, host) {
  const W = source.width, H = source.height;
  const fit = () => {
    const s = Math.min(innerWidth / W, innerHeight / H);
    const k = s >= 1 ? Math.floor(s) : s; // skala bulat = piksel tajam
    return { w: Math.max(1, Math.round(W * k)), h: Math.max(1, Math.round(H * k)) };
  };

  let THREE = null, from = '';
  for (const url of THREE_URLS) {
    try { THREE = await import(url); from = url; break; } catch (e) { console.warn('[game] Three.js tidak termuat dari', url); }
  }
  if (THREE) {
    try {
      const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'low-power' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setClearColor(0x0b0d1a, 1);
      const scene = new THREE.Scene();
      const cam = new THREE.OrthographicCamera(-W / 2, W / 2, H / 2, -H / 2, 0.1, 10);
      cam.position.z = 1;
      const tex = new THREE.CanvasTexture(source);
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      const geo = new THREE.PlaneGeometry(W, H);
      scene.add(new THREE.Mesh(geo, mat));
      host.appendChild(renderer.domElement);
      const resize = () => { const f = fit(); renderer.setSize(f.w, f.h, true); };
      resize();
      console.info('[game] Render: Three.js (' + from + ') r' + (THREE.REVISION || '?'));
      return {
        kind: 'three',
        resize,
        present() { tex.needsUpdate = true; renderer.render(scene, cam); },
        dispose() { tex.dispose(); mat.dispose(); geo.dispose(); renderer.dispose(); renderer.domElement.remove(); },
      };
    } catch (e) { console.warn('[game] WebGL gagal, pakai kanvas 2D biasa:', e); }
  }
  console.info('[game] Render: kanvas 2D (cadangan)');
  host.appendChild(source);
  const resize = () => { const f = fit(); source.style.width = f.w + 'px'; source.style.height = f.h + 'px'; };
  resize();
  return { kind: '2d', resize, present() {}, dispose() { source.remove(); } };
}
