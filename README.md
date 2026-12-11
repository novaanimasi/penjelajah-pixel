# Penjelajah Dunia Mini

Game 2D pixel-art: jelajahi peta kecil (96x64 tile) dengan **mobil, motor, kapal, kereta, pesawat, dan jet**, lalu temukan **10 landmark**.
Dibuat dengan HTML + JavaScript murni (tanpa library, tanpa aset gambar, jadi ringan). Gambar pixel digambar ke kanvas kecil
lalu diperbesar dengan skala bilangan bulat dan `image-rendering: pixelated`, sehingga piksel tetap tajam di layar penuh.

## Cara main
Kamu mulai sebagai **orang** di dekat sebuah pos BBM, dengan mobil, kapal, pesawat, dan jet diparkir di sekitar.

| Kontrol | Fungsi |
|---|---|
| W A S D / Panah | Jalan kaki (8 arah). Di kendaraan: gas, **rem biasa** (S / panah bawah), belok |
| **Enter** | Naik kendaraan terdekat / turun dari kendaraan |
| **Spasi** | Di kendaraan: **rem tangan** (drift). Jalan kaki: lari |
| Tombol **MENU** (atau Esc) | Buka menu: munculkan kendaraan, suara, tombol layar, layar penuh. Tutup dengan **X** di pojok menu |
| ▲ ▼ ◀ ▶ (tombol layar) | Atas/maju, bawah/rem, kiri, kanan (muncul otomatis di HP; bisa dinyalakan dari menu) |
| F atau tombol di layar | Layar penuh |
| M | Suara on/off |
| Enter (juga tombol ENTER di layar) / Spasi / sentuh layar | Mulai / main lagi |

- Layar otomatis memenuhi jendela (ukuran piksel game menyesuaikan, tetap tajam).
- Mobil hanya di darat (hutan lambat, gunung menghalangi), kapal hanya di air, pesawat dan jet bisa di mana saja tetapi hanya bisa turun di darat.
- Kendaraan yang kamu tinggalkan tetap terparkir di tempatnya. Turun hanya bisa saat pelan dan ada darat di dekatnya.
- Rem biasa (S) memperlambat dan berhenti lurus tanpa slide; mundur baru setelah tombol dilepas dan ditekan lagi. Rem tangan (Spasi) berbeda: ban terkunci sehingga mobil/kapal melintir (drift) dan membelok lebih tajam.
- Tiap kendaraan punya BBM sendiri. Isi di **pos BBM** (ikon pompa di pantai); kendaraan parkir di dekat pos juga terisi. BBM habis = jalan sangat pelan.
- Dekati landmark untuk menemukannya. Area yang dijelajahi muncul di minimap. Semua ketemu = menang; rekor waktu tersimpan di browser.
- Layar sentuh: tombol kontrol (termasuk ENTER dan REM TANGAN) muncul otomatis.

## Pulau Kereta
- Di tenggara peta ada **Pulau Kereta**, pulau terpisah yang penuh rel. Ke sana **naik kapal** (atau terbang). Ada pos BBM, landmark Stasiun, dan kereta parkir di sana.
- Kereta hanya berjalan di atas rel: W/gas, S rem biasa (tekan lagi saat berhenti = balik arah), Spasi rem darurat, **A/D memilih belokan** di percabangan.
- Menu bisa memunculkan mobil, motor, kapal, pesawat, dan jet di dekatmu. **Kereta hanya bisa dimunculkan di Pulau Kereta**; di pulau utama (tempat mulai) tidak ada rel, jadi ditolak.

## United Valu (kota atol)
Di timur peta ada **United Valu**, kota atol terinspirasi **Tuvalu** (Funafuti): cincin karang sempit dengan **laguna** turkuis di tengah,
**landasan pacu** memanjang di jalur selatan, jalan raya sejajar landasan, **rumah beratap seng** warna-warni, **gereja**, **balai (Fale Fono)** dengan
**bendera Tuvalu**, kios, **dermaga** ke laguna, dan banyak **pohon kelapa**. Kota ini terpisah dari daratan utama: **naik kapal** (masuk lewat celah laut
di utara atau timur atol) atau terbang. Ada pos BBM di alun-alun, dan pesawat parkir di landasan. Temukan landmark **UNITED VALU** di alun-alun.
Rumah dan bangunan menghalangi kendaraan darat dan pejalan kaki; jalan, landasan, alun-alun, dan dermaga bisa dilewati.

## Menjalankan lokal
ES modules butuh server lokal (jangan buka file langsung):

    python -m http.server 8000

Buka http://localhost:8000

## Hosting (situs statis, tanpa build, tanpa library)
Semua alamat berkas bersifat relatif, jadi jalan di domain utama maupun subfolder.

| Layanan | Cara |
|---|---|
| **GitHub Pages** | Upload **isi** folder ini ke root repository (sudah ada `.nojekyll`, cukup itu saja). Settings > Pages > *Deploy from a branch* > `main` / `(root)` > Save. Buka `https://USERNAME.github.io/NAMA-REPO/` |
| **Netlify** | Drag-and-drop folder ke Netlify Drop, atau hubungkan repo (tanpa build, publish folder = root) |
| **Vercel** | Import repo, pilih *Other* sebagai framework, tanpa build command, output directory `.` |
| **Lovable** (proyek Vite) | Salin seluruh isi folder ini ke `public/game/` pada proyek Lovable, lalu buka `/game/` |

## Struktur
    index.html  styles.css  .nojekyll
    src/world.js   peta prosedural, landmark, pos BBM
    src/game.js    aturan: gerak, BBM, menang/kalah
    src/render.js  pixel-art, font, HUD, minimap
    src/present.js skala layar penuh (piksel tajam)
    src/input.js   keyboard + sentuh     src/audio.js  efek suara     src/main.js  loop
