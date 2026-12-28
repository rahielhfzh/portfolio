# Portfolio Website — Rahiel Hafizh

Website portfolio pribadi bergaya *split layout* (sidebar kiri yang menempel, konten kanan yang di-scroll) dengan tema gelap dan terang (mengikuti sistem). Seluruh tampilan mengikuti spesifikasi desain di [docs/GSM — Portfolio Rahiel Hafizh.md](docs/GSM%20—%20Portfolio%20Rahiel%20Hafizh.md).

- **Alamat:** https://rahielhfzh.github.io/portfolio/ (repository `rahielhfzh/portfolio`)
- **Teknologi:** [Astro](https://astro.build) untuk membangun halaman statis dari file konten YAML. Hasil akhirnya HTML, CSS, dan sedikit JavaScript, tanpa server atau database.
- **Hosting:** GitHub Pages, deploy otomatis lewat GitHub Actions setiap push ke `main`.

Dokumen evaluasi dan roadmap ada di [docs/](docs/README.md).

---

## Prinsip utama: semua teks ada di folder `content/`

Untuk mengubah isi situs, **Anda hanya perlu membuka folder `content/`**. Folder lain berisi tampilan dan kode, dan tidak perlu disentuh untuk memperbarui resume.

```
content/
├── profile.yaml      ← nama, headline, tagline, About, kontak, tautan sosial
├── experience.yaml   ← riwayat kerja
├── projects.yaml     ← semua project (kartu di section Projects)
├── skills.yaml       ← kelompok skill
└── education.yaml    ← gelar, program pelatihan, sertifikasi, kepemimpinan
```

Setiap file diawali komentar (baris berawalan `#`) yang menjelaskan semua field di file itu.

### Bagian situs → file yang diubah

| Yang ingin diubah | File | Field |
|---|---|---|
| Nama | `profile.yaml` | `name` |
| Jabatan di bawah nama (mis. "Fullstack Developer") | `profile.yaml` | `headline` |
| Kalimat di bawah jabatan | `profile.yaml` | `tagline` |
| Judul tab browser dan judul di Google/LinkedIn | *otomatis* | dari `name` + `headline` |
| Deskripsi di Google dan pratinjau tautan LinkedIn/WhatsApp | *otomatis* | dari `tagline` |
| Gambar pratinjau tautan (og-image) | *otomatis* | dibuat saat build dari `name`, `headline`, `tagline` |
| Paragraf About | `profile.yaml` | `about` (satu item = satu paragraf) |
| Paragraf Contact | `profile.yaml` | `contact` |
| Email, GitHub, LinkedIn | `profile.yaml` | `email`, `links` |
| Riwayat kerja | `experience.yaml` | satu blok per pekerjaan |
| Pekerjaan saat ini untuk mesin pencari | *otomatis* | entri `experience.yaml` yang `period`-nya berisi "Present" |
| Kartu project | `projects.yaml` | `featured: true` = tampil di situs |
| Tautan repository / demo / Play Store | `projects.yaml` | `links` → `repo`, `live`, `store` |
| Skills | `skills.yaml` | `group`, `items` |
| Skill pada Experience, Projects, Education | `experience.yaml`, `projects.yaml`, `education.yaml` | `tags`; namanya harus sama persis dengan `skills.yaml`, urutannya otomatis mengikuti `skills.yaml` |
| Gelar | `education.yaml` | `degrees` |
| MSIB dan program pelatihan | `education.yaml` | `training` |
| **URL sertifikat** | `education.yaml` | `certificate` pada item yang bersangkutan |
| Sertifikasi lain | `education.yaml` | `certifications` |
| Halaman Certificates | `certificates.yaml` | `title`, `year` (tahun terbit), `image`, `url` atau `issuer` |
| Organisasi / karate | `education.yaml` | `leadership` |

Tidak ada teks resume di dalam `src/`, dan **setiap informasi hanya ditulis di satu tempat**. Metadata SEO, Open Graph, og-image, dan data terstruktur (JSON-LD) dibuat otomatis dari `profile.yaml` dan `experience.yaml`, jadi tidak ada salinan yang perlu disamakan secara manual.

### Format penulisan

```yaml
# Teks pendek: langsung setelah titik dua
headline: Fullstack Developer

# Teks panjang: ">-" lalu teks di baris berikutnya, menjorok 2 spasi.
# Cukup tulis dalam SATU baris sepanjang apa pun; situs merapikannya (rata kanan-kiri di tablet/desktop, rata kiri di ponsel, tanpa pemenggalan kata).
tagline: >-
  I build websites, mobile apps, and business systems.

# Daftar pendek: kurung siku, dipisah koma
tags: [PHP, Flutter, SQL Server]

# Penekanan di dalam teks
about:
  - >-
    I'm a **developer** (tebal) at *Benemica* (miring).
```

Aturan penting YAML:

- **Indentasi memakai spasi, bukan Tab**, dan harus konsisten (2 spasi per tingkat).
- Teks yang mengandung `: ` (titik dua + spasi) atau diawali `*`, `[`, `{`, `#` harus diberi tanda kutip, misalnya `description: "Role: Developer"`.
- Baris berawalan `#` adalah komentar dan tidak tampil di situs. Hapus `#` untuk mengaktifkan contoh yang disediakan.

### Standar panjang teks

Agar setiap entri tampak seimbang, setiap jenis teks punya rentang panjang (dihitung tanpa tanda `*`). Rentang ini diukur pada kolom konten desktop (±584px). Pada tablet dan mobile, jumlah barisnya ikut seragam.

| Jenis teks | File / field | Panjang | Hasil di desktop |
|---|---|---|---|
| Poin (bullet) | `highlights` di experience & education | 120–138 karakter | tepat 2 baris |
| Deskripsi proyek | `description` di projects | 245–290 karakter | tepat 4 baris |
| Tagline | `tagline` di profile | 110–130 karakter | 3 baris di kolom kiri |
| Paragraf pembuka About | `about` butir pertama | 200–260 karakter | 4 baris |
| Paragraf About lainnya | `about` butir berikutnya | 300–390 karakter | 5–6 baris |
| Contact | `contact` di profile | 140–180 karakter | 3 baris |

Gaya penulisan poin: diawali kata kerja lampau (Built, Architected, Automated), menyebut teknologi dan hasilnya, tanpa kata pengisi. Satu pengecualian yang disengaja: poin daftar turnamen karate, karena semua nama kejuaraan dipertahankan.

### Contoh: menambah URL sertifikat

Di `content/education.yaml`, pada program yang sesuai, hapus `#` di depan `certificate` dan isi URL-nya:

```yaml
training:
  - title: Fullstack Developer
    organization: Dicoding Indonesia (MSIB)
    period: Aug 2023 — Jan 2024
    certificate: https://www.dicoding.com/certificates/XXXXXXX
```

Situs otomatis menampilkan tautan **"View certificate ↗"** di kartu tersebut. Untuk sertifikasi di luar program pelatihan, tambahkan item di `certifications`; sub-bagian "Certifications" otomatis muncul begitu ada isinya.

### Jika ada isian yang salah

Saat `npm run dev` atau `npm run build`, semua file `content/` diperiksa. Jika ada yang salah, misalnya URL tanpa `https://`, field wajib kosong, atau nama field salah ketik, prosesnya berhenti dengan pesan seperti:

```
Isian tidak valid di content/projects.yaml (project ke-9):
  - links → repo: harus berupa URL lengkap, diawali https://
```

Dengan begitu kesalahan ketahuan sebelum situs dipublikasikan. Push yang build-nya gagal tidak akan mengubah situs yang sedang tayang.

---

## Menjalankan di komputer sendiri

Butuh [Node.js](https://nodejs.org) versi 22.23 atau lebih baru (cek dengan `node --version`).

```bash
npm install      # sekali saja, setelah clone atau jika package.json berubah
npm run dev      # buka http://localhost:4321/portfolio/
```

Selama `npm run dev` berjalan, setiap perubahan di `content/` langsung terlihat di browser tanpa refresh manual.

Perintah lain:

```bash
npm run build    # membangun situs final ke folder dist/
npm run preview  # menjalankan hasil build untuk dicek
```

## Mempublikasikan perubahan

1. Ubah file di `content/` (bisa langsung di GitHub lewat ikon pensil, atau di komputer).
2. Commit dan push ke branch `main`.
3. GitHub Actions membangun dan men-deploy situs dalam 1–3 menit. Progres terlihat di tab **Actions** repository.

Pengaturan awal (sekali): **Settings → Pages → Build and deployment → Source: GitHub Actions**. Rincian ada di [DEPLOYMENT-GUIDE.md](DEPLOYMENT-GUIDE.md).

---

## Struktur project

```
portfolio-website/
├── content/                ← ISI SITUS — satu-satunya folder untuk memperbarui resume
├── public/                 ← file yang disalin apa adanya ke situs
│   ├── images/             ← favicon, (nanti) foto profil & gambar project
│   ├── robots.txt
│   └── .nojekyll
├── src/                    ← tampilan dan kode (tidak berisi teks resume)
│   ├── pages/              ← index.astro (urutan section), 404.astro, og-image.png.ts
│   ├── components/         ← potongan tampilan: Sidebar, entri, ikon, metadata SEO
│   ├── layouts/            ← kerangka halaman (<head>, font, script)
│   ├── lib/content.ts      ← membaca & memeriksa file di content/
│   ├── lib/format.ts       ← format **tebal** / *miring*, path situs
│   ├── styles/global.css   ← token GSM: warna, font, spacing, layout (blok :root)
│   └── scripts/main.js     ← penanda section aktif (nav samping & bar section)
├── design/                 ← sumber HTML untuk ikon (favicon)
├── docs/                   ← evaluasi, roadmap, kebutuhan konten
├── .github/workflows/      ← deploy otomatis ke GitHub Pages
├── astro.config.mjs        ← alamat situs (site + base)
└── package.json
```

### Kapan perlu menyentuh folder selain `content/`

| Kebutuhan | File |
|---|---|
| Mengubah warna atau font | `src/styles/global.css`, blok `:root` di bagian atas |
| Mengubah urutan atau nama section, atau menu navigasi | `src/pages/index.astro`, daftar `sections` |
| Mengganti alamat situs (nama repository atau domain) | `astro.config.mjs` (`site`, `base`) |
| Mengubah tampilan og-image | `src/pages/og-image.png.ts` (teksnya tetap dari `profile.yaml`) |
| Mengganti favicon | `design/icon.html` lalu render ke `public/images/` |

## Gambar

**Foto profil** ada di `src/assets/img/profile.jpeg` dan dipasang lewat `src/components/Portrait.astro`:

- Desktop (≥ 1024px): potret 160px di kanan judul About.
- Tablet & ponsel: potret 120px / 104px di atas nama.
- Bingkai 4:5 dengan hairline dan sudut 8px; area wajah–bahu dipilih lewat CSS (`.portrait img` di `global.css`), file aslinya tidak diubah. Saat build, Astro membuat versi WebP 480/720/1080px.

Untuk mengganti foto, timpa `profile.jpeg` dengan nama yang sama. Jika komposisi fotonya berbeda, sesuaikan angka `left`, `top`, dan `width` pada `.portrait img`.

Gambar project belum dipasang sampai versi asli tersedia (pedoman ukuran dan format ada di `docs/03-kebutuhan-konten.md`).

## Kredit

Desain mengikuti GSM di folder docs/. Huruf: Instrument Serif dan Inter (Google Fonts).
