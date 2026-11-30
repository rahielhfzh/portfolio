# 02 — Roadmap Pengembangan

Roadmap ini menurunkan temuan di [01-evaluasi-project.md](01-evaluasi-project.md) (dirujuk dengan kode seperti **S1**, **U2**, **A1**) menjadi tahapan kerja. Setiap fase menjelaskan tujuan, ruang lingkup, kebutuhan, file terdampak, dan hasil yang diharapkan.

> **Pembaruan 28 November 2026:** jawaban kuesioner sudah dianalisis di [04-analisis-keputusan-konten.md](04-analisis-keputusan-konten.md). Perubahan utama terhadap rencana di bawah: target peran ditetapkan Mobile/Flutter; foto dihapus sementara di Fase 1 (belum ada foto asli); tanpa CV dan tanpa badge "Open to work"; **dwibahasa naik dari Opsional menjadi Direkomendasikan** dan dikerjakan bersama Fase 2. Rinciannya ada di bagian 5 dokumen tersebut.

## Prinsip

1. **Tidak mengarang konten.** Setiap kalimat tentang pengalaman, peran, angka, dan tautan harus berasal dari data yang dikonfirmasi pemilik (lihat [03-kebutuhan-konten.md](03-kebutuhan-konten.md)). Jika data belum ada, bagian tersebut dihilangkan, bukan diisi perkiraan.
2. **Pertahankan karakter situs:** tema gelap, split layout dengan sidebar sticky, navigasi berindikator garis, situs cepat dan ringan.
3. **Konten dulu, baru kemasan.** Desain ulang tanpa konten final berisiko dikerjakan dua kali.
4. **Satu sumber kebenaran.** Setiap fakta ditulis sekali, lalu dipakai di semua tempat yang membutuhkannya.
5. **Perubahan harus punya alasan** desain atau teknis yang bisa ditelusuri ke temuan.

## Klasifikasi

| Label                | Arti                                                                            |
| -------------------- | ------------------------------------------------------------------------------- |
| **Wajib**            | Memperbaiki hal yang salah, menyesatkan, berisiko, atau di bawah standar dasar. |
| **Direkomendasikan** | Peningkatan dengan manfaat profesional atau pemeliharaan yang jelas.            |
| **Opsional**         | Fitur tambahan; dikerjakan hanya jika ada kebutuhan nyata.                      |

Kompleksitas: **S** (beberapa jam) · **M** (1–3 hari) · **L** (lebih dari 3 hari), untuk satu orang yang mengerjakan paruh waktu.

## Peta fase

```
Fase 0  Fondasi & pengumpulan data ──┐
                                      ▼
Fase 1  Koreksi konten & isu kritis (stack saat ini) ──► DEPLOY pertama yang layak dibagikan
                                      ▼
Fase 2  Arsitektur: konten sebagai data + SSG + CI/CD  (port 1:1, tampilan tidak berubah)
                                      ▼
Fase 3  Identitas visual, UX, dan studi kasus
                                      ▼
Fase 4  Otomatisasi kualitas: performa, SEO, a11y, keamanan
                                      ▼
Fase 5  Fitur opsional (sesuai kebutuhan)
```

Alasan urutan: Fase 1 membuat situs layak dibagikan secepat mungkin tanpa menunggu migrasi. Fase 2 dikerjakan sebagai port 1:1 agar risikonya kecil dan mudah diverifikasi. Fase 3 dibangun di atas komponen Fase 2 sehingga desain baru hanya dikerjakan sekali. Sebagian otomatisasi Fase 4 (link check, build check) sebaiknya langsung ikut dipasang di Fase 2.

---

## Fase 0 — Fondasi dan pengumpulan data · Wajib · S

**Tujuan:** menyiapkan kontrol versi dan semua data faktual sebelum menulis ulang konten.

**Ruang lingkup:**

1. Inisialisasi Git, buat repository GitHub `username.github.io` (**M1**). Commit kondisi saat ini sebagai _baseline_ agar setiap perubahan dapat dibandingkan dan dibatalkan.
2. Tambahkan `.gitignore` dasar (OS files, `node_modules/` untuk persiapan Fase 2).
3. Isi daftar di [03-kebutuhan-konten.md](03-kebutuhan-konten.md): status karier, target peran, tanggal dan jabatan resmi, daftar project yang boleh dipublikasikan, tautan, foto.
4. Putuskan bahasa situs (Inggris saja, Indonesia saja, atau dwibahasa di Fase 5).
5. Jalankan audit awal sebagai pembanding: Lighthouse (mobile dan desktop) dan pengecekan visual di 375px, 768px, 1024px, 1440px. Simpan skornya di dokumen ini.

**Kebutuhan:** akun GitHub, Git terpasang, waktu pemilik untuk mengisi kuesioner.

**Hasil yang diharapkan:** repository dengan commit baseline; data konten terkonfirmasi; skor audit awal tercatat.

**Dependensi:** tidak ada. Semua fase lain bergantung pada fase ini.

---

## Fase 1 — Koreksi konten dan isu kritis · Wajib · M

**Tujuan:** situs mencerminkan kondisi karier yang sebenarnya, tidak memuat data dummy, dan memenuhi standar dasar. Dikerjakan **di stack vanilla yang sekarang** agar bisa segera di-deploy.

### 1A. Positioning dan Summary (2.1, 2.2, S2)

- Tulis ulang headline (`index.html:64`), tagline (`:65`), About (`:99-104`), `<title>` (`:9`), meta description (`:10`), OG/Twitter (`:20-27`), dan JSON-LD (`:39-49`) berdasarkan target peran dari Fase 0.
- Struktur Summary yang disarankan (3–4 kalimat):
  1. Siapa dan fokus sekarang (target peran + keahlian inti).
  2. Bukti terkuat dari pengalaman sebelumnya, dinyatakan sebagai pengalaman lampau.
  3. Apa yang sedang dicari atau dikerjakan saat ini.
  4. (Opsional) satu kalimat personal.
- Contoh kerangka (wajib diisi data terkonfirmasi; bagian dalam kurung siku **bukan** konten final):
  > Software engineer with experience in [keahlian inti terkonfirmasi, mis. cross-platform mobile apps and backend data workflows]. Previously at [perusahaan] as [jabatan resmi] ([bulan tahun]–[bulan tahun]), where I [satu pencapaian terverifikasi yang boleh dipublikasikan]. Currently [status: open to … roles / working at … / building …].
- Pengalaman di sektor pembiayaan cukup disebut sebagai konteks dari pencapaian, bukan sebagai spesialisasi.
- Hapus `meta keywords` (`:12`) agar ada satu tempat lebih sedikit yang harus dijaga (**S5**).

### 1B. Experience (2.2)

- Ganti "Present" (`:113`) dengan tanggal selesai yang benar; samakan jabatan (`:115`) dengan jabatan resmi.
- Tambahkan jenis kerja jika relevan (Full-time, Contract, Internship) untuk PT Indonesia Satu Tujuh (`:132-134`).
- Jika ada pekerjaan atau aktivitas saat ini, tambahkan sebagai entri teratas. Jika sedang mencari kerja, nyatakan di Summary dan sidebar, bukan sebagai entri pengalaman.
- Verifikasi setiap angka dan nama sistem; samarkan atau hapus yang tidak boleh dipublikasikan (**K1**).
- Tulis bullet dengan pola _aksi → konteks → hasil_, dan bedakan kontribusi pribadi dari pekerjaan tim.

### 1C. Kurasi project (2.3)

- Pilih **3–6 project unggulan** dengan kombinasi: project kerja yang boleh dipublikasikan + project pribadi/akademik yang punya bukti publik (repository, demo, store listing).
- Kandidat yang perlu dicek ketersediaan buktinya: BantuLokal, SimpleBiz, Pak Adin's Grocery Store, ProductivityPilot (`:247-250`).
- Untuk project internal tanpa tautan publik: tetap boleh ditampilkan, tetapi beri label jelas seperti _"Internal system · no public link"_, jelaskan peran dan hasil, dan gunakan visual non-rahasia (lihat 1D).
- Hentikan duplikasi: kartu project fokus pada **masalah, peran, solusi, hasil, stack, tautan**; bullet Experience fokus pada tanggung jawab dan pencapaian.
- Kartu yang punya tautan dijadikan elemen tautan utuh (pola "stretched link" pada judul) sehingga efek hover sesuai perilaku (**U1**). Kartu tanpa tautan tidak diberi efek highlight.
- Tambahkan kolom **Built with** dan **Link** pada tabel All Projects (`:235-252`); tampilkan link hanya jika valid.
- **Kebijakan tautan:** tidak ada `href="#"` atau tautan dummy. Setiap tautan diberi jenis yang jelas (Live, Repo, Play Store, App Store, Case Study), dan tautan yang mati dihapus.

### 1D. Foto dan visual (3)

- Ganti `landscape.png` dengan foto profil asli (lihat pedoman di dokumen 03). Perbaiki teks alt (**A2**).
- Untuk thumbnail: pakai screenshot asli yang datanya sudah disamarkan, mockup perangkat, atau diagram arsitektur sederhana. Jika belum ada visual yang layak, **hapus thumbnail** daripada memakai gambar tidak relevan. Layout kartu sudah bisa berjalan tanpa gambar.
- Buat `og-image` 1200×630 (nama, jabatan, URL, latar sesuai palet) dan favicon dari monogram/inisial.
- Kompres semua gambar: foto profil ≤ 60 KB (WebP, ±384×384 untuk tampilan 96px @2x–4x), thumbnail ≤ 120 KB (**P1**).
- Hapus `landscape.png` dari repository setelah tidak dipakai (**K2**).

### 1E. Profil dan tautan (2.7)

- Tambahkan GitHub ke sidebar (`:79-90`), Contact (`:356-359`), dan `sameAs` JSON-LD (`:47`).
- Tambahkan CV PDF di `assets/docs/` jika tersedia, dan tautkan di sidebar dan Contact. Pastikan PDF tidak memuat alamat rumah atau NIK.
- Perbarui paragraf Contact (`:354`) sesuai target peran.

### 1F. Perbaikan teknis kritis

| Temuan | Tindakan                                                                                                                                                                                                                                                    | File                                                    |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| **S1** | Ganti `USERNAME` dengan domain final di 4 tempat.                                                                                                                                                                                                           | `index.html:15,22,24,28`                                |
| **A1** | Naikkan `--text-muted` ke warna dengan kontras ≥ 4,5:1 terhadap `#0f172a`, misalnya mendekati slate-400 (`#94a3b8`, ±6,9:1) atau nilai tengah yang lolos uji. Bedakan hierarki dengan ukuran/bobot, bukan hanya warna.                                      | `style.css:10`                                          |
| **U2** | Tambahkan navigasi untuk < 1024px. Pilihan paling ringan dan konsisten: bar navigasi horizontal _sticky_ yang bisa di-scroll, memakai ulang `.nav-link` dan logika active state di `main.js`. Hindari menu hamburger penuh layar karena hanya ada 6 tautan. | `index.html:67-76`, `style.css:88-102`, `main.js:23-57` |
| **A3** | Ubah `<h2 class="role">` menjadi `<p class="role">`.                                                                                                                                                                                                        | `index.html:64`                                         |
| **A4** | Ganti `aria-label` section dengan `aria-labelledby` yang menunjuk ke `h2` masing-masing.                                                                                                                                                                    | `index.html:97,108,151,257,292,351`                     |
| **A6** | Tambahkan penanda "(opens in a new tab)" untuk tautan eksternal di Contact.                                                                                                                                                                                 | `index.html:358`                                        |

### 1G. Restrukturisasi section (2.4–2.6)

- **Skills:** kurangi menjadi 15–25 tag inti yang bisa dibuktikan dari pengalaman atau project; kelompokkan ulang (misalnya Languages, Mobile, Web & Backend, Data, Cloud & Tooling). Pindahkan soft skill ke Summary atau hapus; daftar soft skill panjang jarang menambah nilai.
- **Education:** pisahkan menjadi _Education_ (S1), _Training & Certifications_ (MSIB Dicoding, Bangkit, dengan tautan sertifikat), dan _Leadership & Activities_ (karate). Opsi alternatif: gabungkan dua yang terakhir sebagai satu section bila ingin nav tetap 6 item.
- Tulis bullet MSIB sesuai cakupan sebenarnya (capstone, tim, durasi).
- Sebut karate di satu tempat saja.

**Hasil yang diharapkan Fase 1:**

- Tidak ada lagi data dummy, foto stok, atau placeholder di situs yang di-deploy.
- Semua klaim terverifikasi dan aman dipublikasikan.
- Situs bisa dinavigasi di HP; kontras lolos AA; metadata menunjuk ke domain yang benar.
- Situs live di GitHub Pages dan layak dibagikan ke perekrut.

**Dependensi:** Fase 0 (data konten dan Git).

---

## Fase 2 — Arsitektur dan pengelolaan konten · Direkomendasikan · M–L

**Tujuan:** memisahkan konten dari tampilan, menghapus duplikasi, dan mengotomatisasi build serta deploy, **tanpa mengubah tampilan** (port 1:1 dari hasil Fase 1).

### Keputusan arsitektur (ADR-001)

**Konteks:** konten ditulis di tiga tempat (**M3**), metadata identitas diulang di tujuh tempat (**M4**), menambah project berarti menyalin HTML (**M2**), dan Fase 3 membutuhkan halaman studi kasus serta optimasi gambar otomatis.

| Opsi                                                    | Kelebihan                                                                                                                                                                                                  | Kekurangan                                                                                           |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| A. Tetap vanilla, konten di JSON dirender JS di browser | Tanpa build                                                                                                                                                                                                | Konten tidak ada di HTML awal (buruk untuk SEO dan pratinjau link), halaman studi kasus tetap manual |
| B. Eleventy (11ty)                                      | Paling dekat dengan HTML murni, ringan, fleksibel                                                                                                                                                          | Optimasi gambar dan sitemap butuh plugin terpisah; tipe data konten tidak tervalidasi                |
| C. **Astro**                                            | Output HTML statis tanpa JS secara default; _content collections_ dengan validasi skema; optimasi gambar bawaan; integrasi sitemap resmi; komponen untuk kartu dan layout; action resmi untuk GitHub Pages | Menambah Node.js dan dependency npm yang perlu dipelihara                                            |
| D. Headless CMS (Contentful, Sanity, dll.)              | Edit konten lewat UI                                                                                                                                                                                       | Berlebihan untuk satu pemilik konten; menambah akun, API key, dan titik kegagalan                    |

**Rekomendasi: Opsi C (Astro).** Validasi skema konten secara langsung mencegah jenis kesalahan yang ditemukan di audit ini (tanggal "Present" yang keliru, tautan kosong, gambar tanpa alt), dan optimasi gambar dibutuhkan di Fase 3. Opsi B layak dipilih jika ingin dependency sesedikit mungkin. Jika jumlah project tetap sedikit dan jarang diperbarui, tetap di vanilla juga sah; dalam hal ini lewati Fase 2 dan kerjakan Fase 3 secara manual.

### Struktur yang diusulkan

```
portfolio-website/
├── astro.config.mjs
├── package.json
├── public/                      ← favicon, robots.txt, CV PDF, og-image
├── src/
│   ├── content/
│   │   ├── config.ts            ← skema content collections
│   │   ├── experience/*.md
│   │   ├── projects/*.md        ← satu file per project (frontmatter + isi studi kasus)
│   │   └── education/*.md
│   ├── data/
│   │   ├── profile.json         ← nama, headline, summary, status, lokasi, tautan sosial
│   │   └── skills.json
│   ├── components/              ← Sidebar, Nav, Card, ProjectCard, Tag, ArchiveTable, Seo, JsonLd
│   ├── layouts/BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro
│   │   ├── projects/[slug].astro  ← dipakai di Fase 3
│   │   └── 404.astro
│   ├── scripts/main.js          ← pindahan assets/js/main.js
│   └── styles/                  ← pindahan style.css, dipecah: tokens.css, base.css, components.css
├── docs/
└── .github/workflows/deploy.yml
```

### Model data project (usulan)

```yaml
title: string
slug: string
year: number
context: work | personal | academic | training
organization: string? # kosong untuk project pribadi
role: string # peran pribadi, bukan peran tim
status: production | prototype | archived | concept
visibility: public | limited # limited = internal, tanpa tautan/visual rahasia
featured: boolean
order: number
summary: string # 1–2 kalimat untuk kartu
stack: string[]
highlights: string[] # hasil terverifikasi
links: # semua opsional; hanya diisi jika valid
  live: url?
  repo: url?
  playStore: url?
  appStore: url?
images:
  - src: image
    alt: string # wajib
    kind: screenshot | mockup | diagram
```

`profile.json` menjadi sumber tunggal untuk `<title>`, meta, OG, JSON-LD, sidebar, dan footer (**M4**). Kartu Experience, kartu Project, dan tabel arsip diambil dari koleksi yang sama (**M3**).

### Ruang lingkup

1. Inisialisasi Astro, pindahkan CSS dan JS apa adanya.
2. Pecah markup menjadi komponen; pindahkan konten ke koleksi dan `profile.json`.
3. Tambahkan integrasi sitemap dan perbarui `robots.txt` (**S3**).
4. Deploy lewat GitHub Actions (Settings → Pages → Source: GitHub Actions) menggantikan deploy dari branch (**M6**).
5. Pasang pemeriksaan dasar di CI: build harus sukses, validasi skema, pengecekan tautan rusak (mis. lychee).
6. Aktifkan Dependabot untuk npm dan GitHub Actions (**K6**).
7. Perbarui `README.md` dan `DEPLOYMENT-GUIDE.md` sesuai alur baru.

**Hasil yang diharapkan:** tampilan identik dengan Fase 1 (dibandingkan lewat screenshot); menambah project cukup membuat satu file Markdown; push ke `main` otomatis membangun, memeriksa, dan men-deploy.

**Dependensi:** Fase 1 selesai (konten final menentukan skema).

---

## Fase 3 — Identitas visual, UX, dan studi kasus · Direkomendasikan · L

**Tujuan:** situs terasa profesional, elegan, dan memiliki ciri sendiri, sambil mempertahankan struktur split layout.

### 3A. Identitas visual (U4)

- Tentukan **token desain** sendiri di `tokens.css`: satu warna aksen khas (pengganti cyan rujukan) dengan varian yang lolos kontras, skala tipografi, spasi, radius, dan bayangan.
- Pertimbangkan pasangan tipografi: Inter tetap untuk teks, ditambah satu font _display_ atau _monospace_ untuk judul/label agar punya karakter. Batasi ke dua keluarga.
- Buat monogram/logo sederhana dari inisial untuk favicon, og-image, dan header 404.
- Konsistenkan ikon (satu set, satu ketebalan garis).
- Dokumentasikan token dan aturan pemakaian di `docs/design-system.md`.

### 3B. UX dan struktur informasi

- **Sidebar (U3):** nama → headline → satu kalimat value proposition → badge status (mis. "Open to work") jika relevan → CTA utama (Resume, GitHub) → nav → sosial.
- **Urutan section yang disarankan:** About → Experience → Projects → Skills → Education & Training → Contact. Pertimbangkan Projects sebelum Experience jika project pribadi lebih kuat daripada riwayat kerja.
- **Halaman studi kasus (U5, S6)** di `/projects/<slug>/` untuk 2–3 project terkuat: konteks dan masalah → peran → pendekatan dan keputusan teknis → hasil → stack → visual → tautan. Untuk project internal, gunakan diagram dan deskripsi tanpa data rahasia.
- **Skills (U6):** tampilkan per kelompok secara ringkas; tautkan skill ke project yang membuktikannya jika memungkinkan.
- **Arsip project:** tabel dengan kolom Year, Project, Context, Built with, Link; di mobile beberapa kolom disembunyikan.
- **404:** selaraskan dengan identitas baru dan tambahkan tautan ke Projects dan Contact.

### 3C. Animasi dan interaksi yang proporsional (U8)

- Pertahankan spotlight dan hover; pastikan hover hanya pada elemen yang bisa diklik.
- Tambahkan _reveal_ halus saat konten masuk viewport (opacity + translate kecil, 150–300 ms) memakai `IntersectionObserver`, tanpa library. Nonaktif total jika `prefers-reduced-motion`.
- Transisi antarhalaman (View Transitions) hanya jika sudah ada halaman studi kasus, dan tetap menghormati _reduced motion_.
- Hindari: parallax berat, teks mengetik, animasi berulang, kursor kustom.

### 3D. Responsivitas

- Uji di 320, 375, 768, 1024, 1280, 1440 px dan orientasi landscape di HP.
- Pastikan target sentuh minimal 44×44 px untuk nav mobile dan ikon sosial (saat ini 24px, `style.css:107`).

**Hasil yang diharapkan:** identitas visual konsisten dan terdokumentasi; 2–3 studi kasus yang menjelaskan cara berpikir; interaksi yang halus dan bermakna.

**Dependensi:** Fase 2 (komponen dan routing). Bisa dikerjakan manual di vanilla jika Fase 2 dilewati.

---

## Fase 4 — Kualitas, performa, SEO, aksesibilitas, keamanan · Direkomendasikan · M

**Tujuan:** menjaga kualitas secara otomatis agar tidak menurun seiring perubahan.

| Area          | Tindakan                                                                                                                                                                                                                                                        | Temuan     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| Performa      | Gambar responsif (`srcset`, WebP/AVIF) lewat pipeline gambar; self-host Inter (subset Latin, woff2, `preload` untuk satu bobot utama). Target: LCP < 2,5 s di mobile, total halaman awal < 500 KB.                                                              | P1–P4      |
| SEO           | Lengkapi JSON-LD `Person` (url, image, sameAs GitHub/LinkedIn, knowsAbout) dan tambahkan `CreativeWork`/`SoftwareApplication` di halaman studi kasus; `og:image:alt`, `og:locale`; satu `og:image` per halaman studi kasus. Daftarkan ke Google Search Console. | S3, S4, S7 |
| Aksesibilitas | Uji otomatis (axe/pa11y) di CI; uji manual keyboard, zoom 200%, dan screen reader; cek opacity kartu yang diredupkan.                                                                                                                                           | A5, A7     |
| Keamanan      | CSP via `<meta http-equiv>` setelah tidak ada sumber pihak ketiga; `rel="noopener noreferrer"` pada semua tautan eksternal (sudah); Dependabot aktif.                                                                                                           | K4, K5, K6 |
| CI            | Lighthouse CI dengan ambang minimum (mis. Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95) pada setiap pull request.                                                                                                                                             | M5         |

**Hasil yang diharapkan:** skor Lighthouse stabil di atas ambang; regresi aksesibilitas dan tautan rusak tertangkap sebelum deploy.

**Dependensi:** Fase 2 untuk CI dan pipeline gambar. Self-host font dan JSON-LD bisa dikerjakan lebih awal.

---

## Fase 5 — Fitur opsional

Dikerjakan hanya jika ada kebutuhan nyata. Masing-masing berdiri sendiri.

| Fitur                                             | Kapan layak                                                                             | Kebutuhan                                                                   | Kompleksitas |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------ |
| Domain kustom (`*.is-a.dev` atau domain berbayar) | Saat situs sudah stabil                                                                 | Lihat `DEPLOYMENT-GUIDE.md`                                                 | S            |
| ~~Dwibahasa (EN/ID)~~                             | **Dipindahkan ke Fase 2 (Direkomendasikan)** sesuai keputusan pemilik; lihat dokumen 04 | i18n routing Astro, `hreflang`, terjemahan seluruh konten                   | M            |
| Tema terang + toggle                              | Jika ada umpan balik keterbacaan                                                        | Token warna kedua, `prefers-color-scheme`, simpan pilihan di `localStorage` | M            |
| Blog / catatan teknis                             | Jika berkomitmen menulis rutin; menambah bukti keahlian dan SEO                         | Koleksi `posts`, RSS                                                        | M            |
| Form kontak                                       | Jika spam email mengganggu                                                              | Layanan form statis (Formspree, Web3Forms) + honeypot; perbarui CSP         | S            |
| Analytics privasi-ramah                           | Jika ingin tahu dari mana pengunjung datang                                             | GoatCounter / Cloudflare Web Analytics / Umami, tanpa cookie                | S            |
| Data GitHub otomatis (repo, bintang)              | Jika repository publik aktif                                                            | GitHub API saat build (bukan di browser) agar tanpa token di klien          | M            |
| CMS berbasis Git (Decap CMS, Pages CMS)           | Jika ingin mengedit konten lewat UI                                                     | Konfigurasi koleksi, autentikasi GitHub                                     | M            |
| Filter project berdasarkan teknologi              | Jika project lebih dari ±12                                                             | Komponen filter kecil, tetap berfungsi tanpa JS                             | S            |

---

## Matriks prioritas

| Item                                     | Kelas                    | Dampak profesional                     | Kompleksitas      | Dependensi             | Fase |
| ---------------------------------------- | ------------------------ | -------------------------------------- | ----------------- | ---------------------- | ---- |
| Git + repository                         | Wajib                    | Tidak langsung, tapi prasyarat         | S                 | –                      | 0    |
| Data konten terkonfirmasi                | Wajib                    | Sangat tinggi                          | S (waktu pemilik) | –                      | 0    |
| Positioning, Summary, SEO teks           | Wajib                    | Sangat tinggi                          | S                 | Data konten            | 1A   |
| Tanggal dan jabatan Experience           | Wajib                    | Tinggi                                 | S                 | Data konten            | 1B   |
| Kurasi project + tautan valid            | Wajib                    | Sangat tinggi                          | M                 | Data konten            | 1C   |
| Foto profil asli, hapus foto stok        | Wajib                    | Tinggi                                 | S                 | Foto                   | 1D   |
| GitHub + CV                              | Wajib / Direkomendasikan | Tinggi                                 | S                 | Akun, CV               | 1E   |
| `USERNAME`, kontras, nav mobile, heading | Wajib                    | Sedang–tinggi                          | S                 | –                      | 1F   |
| Kurasi Skills dan Education              | Direkomendasikan         | Sedang                                 | S                 | Data konten            | 1G   |
| Migrasi ke SSG + CI/CD                   | Direkomendasikan         | Rendah langsung, tinggi jangka panjang | M–L               | Fase 1                 | 2    |
| Identitas visual                         | Direkomendasikan         | Tinggi                                 | M                 | Fase 2 (disarankan)    | 3A   |
| Studi kasus                              | Direkomendasikan         | Tinggi                                 | M–L               | Fase 2, materi project | 3B   |
| Animasi masuk                            | Opsional                 | Rendah                                 | S                 | Fase 3                 | 3C   |
| Lighthouse/axe/link check di CI          | Direkomendasikan         | Sedang                                 | M                 | Fase 2                 | 4    |
| Fitur Fase 5                             | Opsional                 | Bervariasi                             | S–M               | Fase 2                 | 5    |

## Definisi selesai per fase

Satu fase dianggap selesai bila:

- Semua item Wajib di fase itu selesai, dan item yang ditunda tercatat alasannya di dokumen ini.
- Pengecekan visual di 375px dan 1440px sudah dilakukan.
- Tidak ada tautan rusak dan tidak ada placeholder di halaman yang di-deploy.
- `README.md` dan dokumen di `docs/` diperbarui sesuai perubahan.

## Status Fase 2 (28 November 2026) — dikerjakan lebih awal atas permintaan pemilik

Alasan: setelah Fase 1, konten masih bercampur dengan markup dan metadata di `index.html`, sehingga mengubah deskripsi SEO tidak memengaruhi Summary yang tampil dan tidak jelas di mana bagian resume diperbarui.

| Item                         | Status  | Catatan                                                                                                                                                             |
| ---------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Konten sebagai data          | Selesai | Semua teks di `content/*.yaml` (profile, experience, projects, skills, education). Tidak ada teks resume di `src/`.                                                 |
| Sumber tunggal metadata      | Selesai | `<title>`, description, OG, Twitter, JSON-LD dibuat dari `content/profile.yaml` (`name`, `headline`, `tagline`, `currentRole`).                                     |
| Validasi konten              | Selesai | `src/lib/content.ts` (zod); build berhenti dengan pesan per file dan field.                                                                                         |
| Astro + komponen             | Selesai | Astro 7; YAML di-import lewat `@rollup/plugin-yaml` (tanpa content collections agar tidak bergantung pada API yang sering berubah). Tampilan identik dengan Fase 1. |
| Tempat sertifikat            | Selesai | Field `certificate` pada item `education.yaml` → tautan "View certificate"; kelompok `certifications` muncul otomatis jika berisi.                                  |
| Deploy via GitHub Actions    | Siap    | `.github/workflows/deploy.yml`; perlu Source = GitHub Actions di Settings → Pages.                                                                                  |
| Dependabot, link check di CI | Belum   | Dipindah ke Fase 4.                                                                                                                                                 |
| Dwibahasa (i18n)             | Belum   | Struktur `content/` siap dipecah per bahasa (mis. `content/en/`, `content/id/`).                                                                                    |

Perubahan positioning atas keputusan pemilik: headline menjadi **Fullstack Developer**; tagline dan About mencakup web, mobile, backend, otomasi, dan cloud; daftar skill teknis dan soft skill lengkap dari versi awal dikembalikan di `content/skills.yaml`. Rekomendasi kurasi skill di dokumen 01 tetap berlaku sebagai saran, tetapi isinya sepenuhnya keputusan pemilik.

## Status Fase 1 (28 November 2026)

Dikerjakan di stack vanilla, belum di-deploy.

| Item                              | Status     | Catatan                                                                                                                                                                                         |
| --------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1A Positioning, Summary, metadata | Selesai    | Headline "Mobile & Web Developer"; About 3 paragraf; title, description, OG, Twitter, JSON-LD baru; `meta keywords` dihapus.                                                                    |
| 1B Experience                     | Selesai    | Benemica (Oct 2026 — Present), Suzuki Finance (Dec 2024 — Sep 2026, Freelance → contract), bullet diringkas agar tidak menduplikasi kartu project.                                              |
| 1C Kurasi project                 | Selesai    | 5 project unggulan berurutan kronologis; 2 kartu bertautan ke repository dan bisa diklik penuh; kartu tanpa tautan diberi label "Internal" dan tanpa efek hover; tabel arsip dengan kolom Link. |
| 1D Foto dan visual                | Selesai    | `landscape.png` dihapus; avatar dan thumbnail dihapus sementara; og-image 1200×630 dan favicon monogram "RH" (SVG + PNG) dari sumber di `design/`.                                              |
| 1E Profil dan tautan              | Selesai    | GitHub (`rahielhafizh`) di sidebar, Contact, JSON-LD; email baru; tanpa CV.                                                                                                                     |
| 1F Perbaikan teknis               | Selesai    | URL final di metadata dan `404.html`; `--text-muted` #8391a7 (±5,6:1); nav bar mobile tetap di atas; `<p class="role">`; `aria-labelledby`; penanda tab baru; ikon sosial 44×44 px.             |
| 1G Skills dan Education           | Selesai    | Skills 21 tag dalam 4 grup; Education dipecah menjadi Degree, Training Programs, Leadership & Activities; karate hanya di satu tempat.                                                          |
| Lighthouse sebelum/sesudah        | Berikutnya | Lihat tabel audit di bawah.                                                                                                                                                                     |
| Deploy (GitHub Pages)             | Menunggu   | Setelah pemilik meninjau hasil Fase 1.                                                                                                                                                          |

Hasil verifikasi di browser (localhost): bar navigasi muncul di 375px dan tautan aktif ikut bergeser; section mendarat tepat di bawah bar; tidak ada overflow horizontal; tinggi halaman mobile turun dari 14,4 menjadi 10,5 layar; ukuran halaman tanpa gambar besar (HTML + CSS + JS ±45 KB, belum termasuk font); hover desktop hanya pada kartu bertautan; tidak ada error console. `404.html` tidak bisa diuji di localhost karena `<base href="/rahielhfz/">` mengikuti path GitHub Pages.

Catatan SEO untuk project site: mesin pencari hanya membaca `robots.txt` di root domain (`rahielhfzh.github.io/robots.txt`), sehingga `robots.txt` di repository ini tidak berpengaruh selama situs berada di subpath. Indeks diarahkan lewat `canonical` dan Google Search Console (Fase 4).

Skill yang dihapus dari situs dan bisa dikembalikan jika ada buktinya: Python, Java, Swift, C, Haskell, VB.NET, Visual Basic, React Native, Kubernetes, Jenkins, AWS, Grafana, Prometheus, NoSQL, Microsoft Office/Excel, Artificial Intelligence, Project Management, serta seluruh daftar soft skill.

## Status Fase 0

| Item                                                               | Status                                                                                                                                                                                                   |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inisialisasi Git (branch `main`) + `.gitignore` + `.gitattributes` | Selesai — commit baseline `8c8ea51`                                                                                                                                                                      |
| Repository GitHub + push                                           | Selesai — awalnya `rahielhafizh/rahielhfz`; pemilik membuat repository situs baru `rahielhfzh/rahielhfz`, yang dijadikan `origin`                                                                        |
| Keputusan URL situs                                                | Selesai — `https://rahielhfzh.github.io/rahielhfz/` (project site). Untuk alamat root, ganti nama repository menjadi `rahielhfzh.github.io` lalu ubah URL di `index.html` dan `404.html` (lihat README). |
| Kuesioner [03-kebutuhan-konten.md](03-kebutuhan-konten.md)         | **Menunggu pemilik**                                                                                                                                                                                     |
| Keputusan bahasa situs                                             | **Menunggu pemilik** (pertanyaan 1.8 di kuesioner)                                                                                                                                                       |
| Pengukuran baseline di browser                                     | Selesai (lihat di bawah)                                                                                                                                                                                 |
| Skor Lighthouse                                                    | **Belum** — jalankan perintah di bawah, lalu isi tabelnya                                                                                                                                                |

### Catatan URL situs

GitHub Pages menentukan alamat dari nama repository:

| Pilihan                                                                                          | Alamat situs                                | Konsekuensi                                                                                                                                                                                                  |
| ------------------------------------------------------------------------------------------------ | ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A. Ganti nama repository menjadi `rahielhafizh.github.io` (Settings → General → Repository name) | `https://rahielhafizh.github.io/`           | Alamat paling pendek dan bersih. `404.html` (`<base href="/">`) dan path relatif sudah cocok tanpa perubahan. Remote lokal perlu diperbarui (`git remote set-url`), meski GitHub juga mengalihkan nama lama. |
| B. Tetap `rahielhfz` sebagai project site                                                        | `https://rahielhafizh.github.io/rahielhfz/` | `404.html:12` wajib diubah ke `<base href="/rahielhfz/">`; canonical/OG memakai URL dengan subpath; alamat lebih panjang untuk dibagikan.                                                                    |
| C. Tetap `rahielhfz` + domain kustom (mis. `rahielhfz.is-a.dev`)                                 | domain kustom                               | Subpath hilang setelah domain aktif; butuh proses pendaftaran domain (lihat `DEPLOYMENT-GUIDE.md`).                                                                                                          |

Rekomendasi: **A** untuk sekarang. Jika nanti memakai domain kustom, domain tersebut bisa dipasang di repository yang sama.

GitHub Pages belum diaktifkan. Sebaiknya diaktifkan **setelah Fase 1**, agar versi pertama yang publik sudah bebas dari data dummy. Catatan: jika repository bersifat publik, kode dan konten dummy saat ini sudah bisa dibaca di GitHub walaupun Pages belum aktif.

## Catatan audit awal (baseline, 28 November 2026)

Diukur di server lokal (`python -m http.server`) lewat browser bawaan, sebelum perubahan apa pun. Angka waktu di localhost tidak mewakili jaringan nyata; yang relevan adalah ukuran dan struktur.

| Metrik                             | Mobile (375×812)                                         | Desktop (1440×900)   |
| ---------------------------------- | -------------------------------------------------------- | -------------------- |
| Total transfer halaman             | 1,86 MB                                                  | 1,86 MB              |
| — di antaranya `landscape.png`     | 1,82 MB (97,7%)                                          | sama                 |
| HTML / CSS / JS                    | 27,8 KB / 11,2 KB / 3,5 KB                               | sama                 |
| Navigasi section terlihat          | **Tidak** (U2 terkonfirmasi)                             | Ya                   |
| Tinggi halaman                     | 11.665 px ≈ **14,4 layar**                               | 8.022 px ≈ 8,9 layar |
| Section terpanjang                 | Projects 4.026 px, Skills 1.826 px, Education 1.756 px   | Projects 2.420 px    |
| Overflow horizontal                | Tidak ada                                                | Tidak ada            |
| Ukuran ikon sosial (target sentuh) | 24×24 px (di bawah 44 px)                                | 24×24 px             |
| Gambar tanpa alt                   | 0                                                        | 0                    |
| Struktur heading                   | h1 nama → **h2 jabatan** → h2 section (A3 terkonfirmasi) | sama                 |

Catatan visual: di desktop layout split, nav berindikator, dan spotlight tampil sesuai desain; di mobile tampilan bertumpuk rapi tetapi tanpa cara melompat antar-section. Foto profil terlihat jelas sebagai foto bangunan, bukan potret.

Skor Lighthouse (isi setelah menjalankan perintah di bawah):

| Metrik         | Mobile | Desktop |
| -------------- | ------ | ------- |
| Performance    | –      | –       |
| Accessibility  | –      | –       |
| Best Practices | –      | –       |
| SEO            | –      | –       |
| LCP            | –      | –       |

Cara mengukur (memakai Chrome yang sudah terpasang; jalankan `python -m http.server 8765` di terminal lain terlebih dahulu):

```
npx lighthouse http://localhost:8765 --form-factor=mobile --output=html --output-path=lighthouse-mobile.html
npx lighthouse http://localhost:8765 --preset=desktop --output=html --output-path=lighthouse-desktop.html
```

File laporan `lighthouse-*.html` sudah diabaikan oleh `.gitignore`. Alternatif tanpa instalasi: Chrome DevTools → tab Lighthouse.
