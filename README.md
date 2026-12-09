# Penjelajah Dunia Mini

Game 2D pixel-art: jelajahi peta kecil (96x64 tile) dengan **mobil, kapal, pesawat, dan jet**, lalu temukan **8 landmark**.
Dibuat dengan HTML + JavaScript. Gambar pixel dirender ke kanvas 256x144 lalu ditampilkan lewat **Three.js**
(OrthographicCamera + tekstur Nearest agar piksel tajam). Tanpa aset gambar, jadi ringan.

## Cara main
| Kontrol | Fungsi |
|---|---|
| W / Panah atas | Gas |
| S / Panah bawah | Rem / mundur |
| A D / Panah kiri-kanan | Belok |
| 1 2 3 4 atau Q / E | Ganti mobil, kapal, pesawat, jet |
| M | Suara on/off |
| Enter / Spasi / sentuh layar | Mulai / main lagi |

- Mobil hanya di darat (hutan lambat, gunung menghalangi), kapal hanya di air, pesawat dan jet bisa di mana saja.
- Ganti ke mobil/kapal hanya bisa bila ada darat/air dalam jarak sekitar 3 tile.
- BBM menipis: isi di **pos BBM** (ikon pompa di pantai). Jet paling boros.
- Dekati landmark untuk menemukannya. Area yang dijelajahi muncul di minimap. Semua ketemu = menang; rekor waktu tersimpan di browser.
- Layar sentuh: tombol kontrol muncul otomatis.

## Menjalankan lokal
ES modules butuh server lokal (jangan buka file langsung):

    python -m http.server 8000

Buka http://localhost:8000

## Three.js
Taruh `vendor/three.module.js` (lihat `vendor/README.md`, jalankan `bash vendor/ambil-three.sh`).
Tanpa file itu, game memuat Three.js r160 dari CDN jsDelivr; bila gagal, memakai kanvas 2D cadangan.

## Upload ke GitHub Pages
1. Buat repository baru di GitHub.
2. Upload **isi** folder ini (index.html, styles.css, src/, vendor/, .nojekyll) ke root repository.
3. Settings > Pages > Source: *Deploy from a branch* > branch `main`, folder `/ (root)` > Save.
4. Buka `https://USERNAME.github.io/NAMA-REPO/`.

## Struktur
    index.html  styles.css  .nojekyll
    src/world.js   peta prosedural, landmark, pos BBM
    src/game.js    aturan: gerak, BBM, menang/kalah
    src/render.js  pixel-art, font, HUD, minimap
    src/present.js Three.js (+ cadangan kanvas 2D)
    src/input.js   keyboard + sentuh     src/audio.js  efek suara     src/main.js  loop
    vendor/        Three.js lokal (opsional, lihat README di dalamnya)
