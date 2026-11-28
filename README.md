# Portfolio Website — Rahiel Hafizh

Website portfolio pribadi bergaya *split layout*: sidebar kiri yang menempel (*sticky*) dan konten kanan yang dapat di-scroll, dengan tema gelap. Desainnya terinspirasi dari [brittanychiang.com](https://brittanychiang.com).

- **Teknologi:** HTML, CSS, dan JavaScript murni (*vanilla*), tanpa framework, backend, database, maupun proses build.
- **Hosting:** GitHub Pages (gratis).
- **Dependency:** tidak ada. Satu-satunya sumber eksternal adalah font Inter dari Google Fonts. Jika font gagal dimuat, browser otomatis memakai font sistem.

Panduan deployment lengkap ada di **[DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md)**.

Hasil evaluasi dan roadmap pengembangan ada di folder **[docs/](docs/README.md)**. Konten di `index.html` saat ini sebagian besar masih data dummy dan positioning lama; lihat `docs/03-kebutuhan-konten.md` sebelum mengubahnya.

---

## Struktur project

```
portfolio-website/
├── index.html                 ← Halaman utama (seluruh konten ada di sini)
├── 404.html                   ← Halaman "not found" untuk GitHub Pages
├── robots.txt                 ← Izin crawling (hanya berlaku jika situs berada di root domain)
├── .nojekyll                  ← Mematikan pemrosesan Jekyll di GitHub Pages
├── README.md
├── DEPLOYMENT-GUIDE.md
├── docs/                      ← Evaluasi, roadmap, kebutuhan konten, analisis keputusan
├── design/                    ← Sumber HTML untuk og-image dan ikon (lihat design/README.md)
└── assets/
    ├── css/style.css          ← Seluruh styling + design tokens (warna, font)
    ├── js/main.js             ← Spotlight, indikator section aktif, nav mobile, smooth scroll
    └── images/
        ├── og-image.png       ← Pratinjau tautan 1200×630
        ├── favicon.svg        ← Ikon tab browser (monogram "RH")
        ├── favicon.png        ← Fallback 32×32
        └── apple-touch-icon.png ← Ikon 180×180 untuk iOS
```

Semua aset dirujuk dengan **path relatif** (`assets/...`), sehingga situs berjalan di GitHub Pages maupun saat file `index.html` dibuka langsung dari komputer.

## Fitur

| Fitur | Lokasi |
|---|---|
| Split layout sticky (≥1024px) dan tampilan bertumpuk di mobile | `style.css` → bagian *Layout* & *Sidebar* |
| Bar navigasi mobile (< 1024px) yang menempel di atas dan bergeser mengikuti section aktif | `.nav` di `style.css`, `setActive` di `main.js` |
| Kartu bertautan (`card--link`): seluruh kartu bisa diklik, hover hanya pada kartu ini | `style.css` → *Kartu bertautan* |
| Navigasi section dengan indikator garis aktif | `main.js` → *Active section indicator* |
| Cursor spotlight (hanya perangkat dengan mouse) | `main.js` + `.spotlight` di `style.css` |
| Smooth scroll + update URL hash (menghormati *prefers-reduced-motion*) | `main.js` + `html { scroll-behavior }` |
| Hover card bertautan: latar terang, judul berwarna aksen, card lain diredupkan | `style.css` → *Hover desktop* |
| Judul section sticky dengan efek blur di mobile | `.section-heading` di `style.css` |
| SEO: title, description, canonical, Open Graph, Twitter Card, JSON-LD | `<head>` di `index.html` |
| Aksesibilitas: skip link, `aria-current`, fokus keyboard | `index.html`, `main.js` |

---

## Alamat situs

Situs dikonfigurasi untuk **`https://rahielhfzh.github.io/rahielhfz/`** (project site dari repository `rahielhfzh/rahielhfz`). Alamat ini tertulis di:

- `index.html`: `canonical`, `og:url`, `og:image`, `twitter:image`, dan `"url"` di JSON-LD
- `404.html`: `<base href="/rahielhfz/">`
- `design/og-image.html`: teks URL pada gambar pratinjau

Jika alamat berubah (misalnya repository diganti nama menjadi `rahielhfzh.github.io` atau memakai domain kustom), ubah semua tempat di atas, set `<base href="/">` untuk situs root, lalu render ulang og-image.

---

## Cara mengganti konten

Seluruh konten ada di `index.html` dan dikelompokkan per section dengan komentar penanda:

| Section | Cari komentar |
|---|---|
| Nama, jabatan, tagline, link sosial | `SIDEBAR` |
| About | `<!-- ABOUT -->` |
| Experience | `<!-- EXPERIENCE -->` |
| Projects + tabel All Projects | `<!-- PROJECTS -->` |
| Skills | `<!-- SKILLS -->` |
| Education (kuliah, MSIB, organisasi) | `<!-- EDUCATION -->` |
| Contact | `<!-- CONTACT -->` |

**Menambah pengalaman, pendidikan, atau proyek:** salin satu blok `<li class="card"> … </li>`, tempel di posisi yang diinginkan, lalu ubah isinya. Untuk proyek yang punya tautan publik, salin kartu `card card--link` agar seluruh kartu bisa diklik. Proyek tanpa tautan memakai kartu biasa dengan label "Internal, no public link". Jangan memakai `href="#"` atau tautan dummy.

**Menambah tag teknologi:** tambahkan `<li>Nama Tag</li>` di dalam `<ul class="tags">`.

**Menambah menu navigasi:** buat `<section id="nama-section" class="section">`, lalu tambahkan link di `<nav class="nav">` dengan `href="#nama-section"`. Script otomatis mendeteksi section baru.

**Mengubah warna dan font:** edit variabel di blok `:root` paling atas `assets/css/style.css`. Contohnya, `--accent` untuk warna aksen dan `--bg` untuk latar.

**Nomor telepon dan CV** sengaja tidak dipasang karena situs ini publik dan pemilik memilih tanpa CV (lihat `docs/04-analisis-keputusan-konten.md`).

---

## Gambar

Foto profil dan thumbnail proyek **sengaja belum dipasang** sampai foto dan visual asli tersedia; foto stok sementara sudah dihapus. Pedoman ukuran, format, dan penyamaran data ada di `docs/03-kebutuhan-konten.md` (*Pedoman aset*).

| Penanda di HTML | Elemen | Status |
|---|---|---|
| `IMAGE: profile` | Foto profil di sidebar (class `.avatar`, 96×96 px) | Menunggu foto asli. Tambahkan `<img class="avatar" src="assets/images/profile.webp" alt="Portrait of Rahiel Hafizh" width="96" height="96">` tepat sebelum `<h1 class="name">`. |
| `IMAGE: og-image` | Pratinjau tautan (LinkedIn, WhatsApp) | `og-image.png`, dirender dari `design/og-image.html` |
| `IMAGE: favicon` | Ikon tab (`index.html` dan `404.html`) | `favicon.svg` + `favicon.png` + `apple-touch-icon.png`, dirender dari `design/icon.html` |

Thumbnail proyek memakai class `.thumb` (rasio 16:10) yang sudah tersedia di `style.css`. Gunakan WebP terkompres, dan setiap gambar wajib punya teks alt yang menjelaskan isinya.

---

## Menjalankan di komputer sendiri

Tidak perlu instalasi apa pun. Ada dua cara:

- Klik dua kali `index.html`, maka halaman terbuka di browser.
- Atau jalankan server lokal agar perilakunya sama dengan GitHub Pages:
  ```bash
  python -m http.server 8000
  # buka http://localhost:8000
  ```

## Kredit

Pola layout dan interaksi terinspirasi dari portfolio [Brittany Chiang](https://brittanychiang.com). Kredit dicantumkan di footer website.
