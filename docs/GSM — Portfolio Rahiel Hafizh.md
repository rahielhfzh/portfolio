# GSM — Portfolio Rahiel Hafizh

Nov 30, 2026 · @Rahiel Hafizh · v1.6 (Observatory+)

## Ringkasan

GSM ini adalah spesifikasi desain tunggal untuk website portfolio Rahiel Hafizh versi redesign. Setiap nilai di dokumen ini (warna, ukuran, jarak, state) bersifat mengikat: implementasi di teknologi apa pun harus menghasilkan tampilan yang sama tanpa interpretasi tambahan.

Arah visual baru: **editorial, tenang, dan presisi**. Latar flat tanpa gradien, satu warna aksen verdigris yang dipakai hemat, tipografi serif untuk judul dan sans-serif untuk teks, serta garis tipis (hairline) sebagai satu-satunya pemisah. Dua tema (gelap dan terang) dari satu set token.

Cara pakai:

1. Ambil nilai dari tabel token (bagian Warna, Tipografi, Spacing), jangan dari screenshot.
2. Komponen baru wajib dibangun dari token yang sudah ada. Token baru hanya ditambah lewat revisi GSM.
3. Sebelum rilis, jalankan checklist QA di bagian akhir.

Istilah: **token** = nama nilai desain (mis. `space-6`); **hairline** = garis 1px; **measure** = lebar baris teks dalam karakter.

## Evaluasi website existing

Konten portfolio sudah kuat dan lengkap; masalah utamanya ada di presentasi. Desain saat ini hampir identik dengan brittanychiang.com (navy, aksen cyan, nav bergaris), sehingga tidak punya karakter sendiri, dan kepadatan aksen membuat halaman terasa ramai.

| Aspek | Temuan | Dampak | Keputusan redesign |
| --- | --- | --- | --- |
| Identitas visual | Palet navy + cyan dan pola nav bergaris meniru template populer; footer bahkan menyebut sumbernya | Kesan generik, tidak eksklusif | Palet graphite + ivory + verdigris; nav dengan penanda titik; serif untuk judul |
| Warna | Cyan terang dipakai di lebih dari 100 tag, bullet, dan tombol | Aksen kehilangan fungsi sebagai penanda; mata lelah | Aksen hanya untuk link aktif, hover, focus, dan penanda posisi; tag memakai warna netral |
| Background | Radial spotlight dan gradien di seluruh halaman | Dekoratif, menurunkan kesan tenang | Latar flat satu warna |
| Tipografi | Paragraf rata kanan-kiri (justify) dengan hyphenation, menghasilkan celah lebar ("SQL   Server   backends") | Keterbacaan turun, tampak tidak rapi | Rata kiri, measure maksimum 64 karakter |
| Hierarki | Judul section tidak tampil di desktop untuk About, Experience, Projects, Skills; Education punya subjudul sendiri | Struktur tidak konsisten antar section | Setiap section punya judul serif dengan gaya yang sama |
| Alignment | Di Education, tanggal berada \~25px di atas judul; subjudul "Led by…" berjarak terlalu jauh | Baris terasa tidak terhubung | Tanggal dan judul satu baseline; jarak judul ke meta tetap 4px |
| Whitespace | Jarak antar blok tidak beraturan (celah kosong besar sebelum All Projects dan Skills, tapi rapat di dalam item) | Ritme vertikal patah | Skala spacing 4px dengan jarak section dan item yang tetap |
| Kepadatan komponen | Skills berisi \~90 pill berwarna dalam 8 grup | Dinding tag, sulit dipindai | Skills sebagai daftar teks per kategori dalam grid dua kolom |
| Redundansi | Proyek unggulan diulang di tabel All Projects; tabel selalu terbuka | Halaman panjang (8.000px) | Arsip dalam disclosure yang bisa dibuka |
| Navigasi | Label huruf kapital dengan letter-spacing; tidak ada nav di tablet/mobile | Kurang nyaman di layar kecil | Label sentence case; bar section yang menempel di atas pada layar < 1024px |
| Interaksi | Hover belum terdefinisi konsisten; focus state tidak terlihat | Aksesibilitas keyboard lemah | Spesifikasi state hover, active, focus-visible untuk setiap komponen |
| Konten | Entri Benemica hanya satu baris tanpa detail | Tampak kosong dibanding entri lain | Diberi label "Sekarang" sebagai penanda posisi; detail menunggu input pemilik (tidak dikarang) |

Yang dipertahankan: struktur dua kolom dengan kolom kiri yang menempel (sticky), urutan section, seluruh teks konten, font Inter sebagai identitas teks, dan keluarga warna teal yang diturunkan saturasinya menjadi verdigris.

## Design philosophy & visual identity

Konsep: **monograf yang dijilid**. Kolom kiri berperan sebagai halaman judul yang diam di tempat; kolom kanan adalah bab-bab yang dibaca berurutan. Kemewahan datang dari ketepatan dan ruang kosong, bukan dari ornamen.

Empat prinsip, berurutan menurut prioritas:

1. **Konten adalah elemen visual utama.** Tidak ada ilustrasi, gradien, atau bayangan dekoratif. Nama, judul section, dan teks yang tertata rapi sudah cukup menjadi komposisi.
2. **Satu aksen, dipakai hemat.** Verdigris hanya menandai posisi (nav aktif, badge "Current"), interaksi (hover, focus), dan seleksi teks. Jika lebih dari \~3 titik aksen terlihat dalam satu layar, ada pelanggaran.
3. **Hairline sebagai struktur.** Pemisah antar entri, tabel, dan grup hanya garis 1px. Tidak ada kartu berlatar, tidak ada border tebal.
4. **Ritme yang terukur.** Semua jarak berasal dari skala 4px. Jarak yang sama untuk hubungan yang sama, di setiap section.

Karakter identitas:

| Elemen | Ketentuan |
| --- | --- |
| Wordmark | Nama "Rahiel Hafizh" dalam Instrument Serif 400, satu baris, warna `ink`. Tidak boleh tebal, miring, atau berwarna aksen. |
| Suara visual | Tenang, presisi, editorial. Setara laporan tahunan yang ditata baik. |
| Mood | Gelap: graphite malam. Terang: kertas putih dingin. Keduanya ide yang sama. |
| Bahasa konten | Bahasa Inggris, sentence case untuk semua label dan judul. |
| Penanda khas | Titik verdigris 6–7px (status "Currently" dan nav aktif). |

Tidak dipakai: gradien dan glow di luar lapisan Atmosphere (lihat bagian Atmosphere), glassmorphism selain blur pada bar section, huruf kapital dengan letter-spacing, penomoran section (01/02), emoji, ikon dekoratif.

## Color palette

Palet terdiri dari 9 token semantik dengan nilai untuk tema gelap dan terang. Semua teks memenuhi WCAG 2.2 AA (≥ 4.5:1) terhadap `bg` maupun `surface`; rasio di tabel dihitung terhadap `bg`.

| Token | Gelap | Terang | Kontras gelap / terang | Fungsi |
| --- | --- | --- | --- | --- |
| `bg` | #0F1314 | #F7F7F4 | — | Latar seluruh halaman, flat |
| `surface` | #151A1B | #FFFFFF | — | Cadangan untuk panel/elemen terangkat (saat ini tidak dipakai) |
| `ink` | #ECE9E2 | #121718 | 15.42 / 16.85 | Nama, judul, judul entri, teks tebal, tombol utama |
| `ink-2` | #B4BAB7 | #3B4443 | 9.48 / 9.34 | Teks body, deskripsi, bullet, isi tag |
| `muted` | #949D9A | #5C6664 | 6.72 / 5.53 | Tanggal, meta, label grup, nav tidak aktif, footer. Gelap dicerahkan dari #8A9390 di v1.6 agar galaksi punya ruang kontras |
| `accent` | #8EC3B5 | #2B6A5B | 9.46 / 5.90 | Nav aktif, badge, hover, focus ring, seleksi |
| `line` | #252C2D | #E1E3DE | 1.31 / 1.20 (dekoratif) | Hairline antar entri, border tag |
| `line-strong` | #353D3E | #C9CDC7 | 1.68 / 1.50 (dekoratif) | Header tabel, marker bullet, border titik nav |
| `accent-wash` | rgba(142,195,181,.10) | rgba(43,106,91,.08) | — | Cadangan untuk latar hover halus (tidak wajib) |

Aturan penggunaan:

- Teks hanya boleh memakai `ink`, `ink-2`, `muted`, atau `accent`. Tidak ada warna teks lain.
- Proporsi per layar: ± 90% `bg`, ± 9% teks, ≤ 1% `accent`.
- `accent` tidak dipakai untuk teks paragraf, judul, atau latar blok besar. Pengecualian satu-satunya: latar tombol utama saat hover.
- `line` dan `line-strong` tidak dipakai untuk teks atau ikon yang bermakna.
- Tidak ada warna status (merah/kuning/hijau). Jika kelak dibutuhkan, tambahkan lewat revisi GSM dengan kontras ≥ 4.5:1 di kedua tema.
- Seleksi teks: latar `accent`, teks `bg`.

Tema: secara bawaan halaman mengikuti preferensi sistem (`prefers-color-scheme`). Atribut `data-theme="light"` atau `"dark"` pada elemen root memaksa satu tema.

Toggle tema (v1.6, menggantikan aturan "tidak ada tombol tema"):

| Properti | Nilai |
| --- | --- |
| Lokasi | Baris tautan kolom identitas (setelah Email) dan footer (setelah "Jump to a section") |
| Bentuk | Tombol teks seperti text link: ikon 14px (12px di footer) + label tema tujuan, gap 6px, Inter 500 14px (13px di footer) `ink`, tinggi area klik min 44px (32px di footer) |
| Label | Tema gelap aktif: ikon matahari + "Light mode". Tema terang aktif: ikon bulan + "Dark mode". Ditentukan CSS, benar sejak frame pertama |
| Hover / focus | Teks `accent`, ikon berputar −20°; focus standar |
| Perilaku | Pilihan disimpan di `localStorage` dan diterapkan skrip di `<head>` sebelum render (tanpa kedipan). Memilih tema yang sama dengan tema sistem menghapus simpanan, sehingga situs kembali mengikuti sistem. Warna berpindah lembut 300ms (tidak saat `prefers-reduced-motion`). `meta theme-color` ikut diperbarui |
| Efek | Tema terang: galaksi, lapisan bintang, spiral, bintang jatuh, dan intro tidak tampil atau tidak berjalan (spiral berhenti menggambar, bukan hanya disembunyikan) |

## Typography

Dua keluarga huruf: **Instrument Serif** untuk wordmark dan judul section, **Inter** untuk semua teks yang dibaca. Tidak ada keluarga ketiga, termasuk monospace.

| Keluarga | Weight dipakai | Fallback |
| --- | --- | --- |
| Instrument Serif | 400 | "Iowan Old Style", "Times New Roman", serif |
| Inter | 400, 500, 600 (600 dicadangkan) | ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif |

Fitur OpenType Inter: `cv11` (a satu-tingkat) dan `ss01` (angka terbuka) aktif global. Tanggal dan tahun memakai `tabular-nums`.

### Type scale

| Token | Keluarga / weight | Desktop | Tablet | Mobile | Line-height | Tracking | Warna | Dipakai untuk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `display` | Serif 400 | clamp(48px, 5.2vw, 72px) | clamp(44px, 8vw, 60px) | 44px | 1.0 | −0.01em | ink | Nama (H1), satu kali per halaman |
| `title` | Serif 400 | 36px | 36px | 30px | 1.1 | −0.005em | ink | Judul section (H2) |
| `lead` | Inter 400 | 18px | 18px | 17px | 1.6 | 0 | ink-2 | Paragraf pembuka About dan Contact |
| `role` | Inter 500 | 18px | 18px | 18px | 1.4 | 0 | ink | Jabatan di bawah nama |
| `heading` | Inter 500 | 17px | 17px | 17px | 24px | 0 | ink | Judul entri (H3) |
| `body` | Inter 400 | 16px | 16px | 16px | 1.65 | 0 | ink-2 | Paragraf, bullet |
| `body-sm` | Inter 400 | 15px | 15px | 15px | 24px | 0 | ink-2 | Isi daftar skills, summary arsip |
| `label` | Inter 500 | 14px | 14px | 14px | 1.4 | 0 | muted / ink | Label grup, nav, link teks, kategori skill |
| `meta` | Inter 400 | 14px | 14px | 14px | 1.5 | 0 | muted | Perusahaan · lokasi · platform |
| `caption` | Inter 500 | 13px | 13px | 13px | 24px | 0 | muted | Tanggal, tag, header tabel, footer |
| `micro` | Inter 500 | 12px | 12px | 12px | 1 | 0 | accent | Badge "Current" saja |

Aturan:

- Semua teks rata kiri. Justify dan hyphenation dilarang.
- Measure maksimum 38rem (± 608px, ± 64 karakter pada 16px) untuk paragraf dan bullet.
- Sentence case untuk semua judul, label, dan tombol. Tidak ada huruf kapital penuh, tidak ada letter-spacing positif.
- Penekanan dalam paragraf memakai Inter 500 berwarna `ink`, bukan italic atau warna aksen.
- Judul display dan title memakai `text-wrap: balance`.
- Ukuran minimum 12px dan hanya untuk badge; teks informatif minimum 13px.
- Hierarki heading: H1 = nama, H2 = judul section, H3 = judul entri dan label grup. Tidak ada level yang dilompati.

## Spacing, grid & layout

Semua jarak adalah kelipatan 4px dan diambil dari skala berikut. Nilai di luar skala (mis. 10px, 14px) hanya diizinkan di dalam komponen yang disebut eksplisit di bagian Komponen.

| Token | Nilai | Pemakaian utama |
| --- | --- | --- |
| `space-1` | 4px | Judul entri → meta |
| `space-2` | 8px | Jarak antar tag, antar tombol (vertikal) |
| `space-3` | 12px | Padding sel tabel (vertikal) |
| `space-4` | 16px | Nama → jabatan, jabatan → intro, antar paragraf, meta → deskripsi |
| `space-5` | 20px | Deskripsi/bullet → tag, padding baris skill |
| `space-6` | 24px | Kolom tanggal → konten, gap mobile, intro → status |
| `space-8` | 32px | Gutter grid desktop, padding vertikal entri, judul contact → tombol |
| `space-10` | 40px | Judul section → konten (desktop/tablet) |
| `space-12` | 48px | Jarak antar grup dalam section (Education) |
| `space-16` | 64px | Status → nav |
| `space-18` | 72px | Jarak antar section (mobile) |
| `space-24` | 96px | Jarak antar section (tablet); padding atas/bawah kolom desktop |
| `space-32` | 128px | Jarak antar section (desktop) |

### Breakpoints

| Nama | Rentang lebar | Perilaku layout |
| --- | --- | --- |
| Mobile | 0–639px | Satu kolom; entri tanggal di atas judul; skill bertumpuk; tabel arsip berubah jadi baris berlabel |
| Tablet | 640–1023px | Satu kolom, konten maks 720px; kolom identitas tidak sticky; bar section menempel di atas |
| Desktop | 1024–1279px | Dua kolom, kolom identitas sticky setinggi viewport |
| Wide | ≥ 1280px | Sama dengan desktop; kontainer berhenti di 1200px dan berada di tengah |

### Grid & container

| Properti | Desktop | Tablet | Mobile |
| --- | --- | --- | --- |
| Kolom | 12 | 1 | 1 |
| Gutter | 32px | — | — |
| Lebar konten maks | 1200px | 720px | 100% |
| Padding sisi | clamp(20px, 5vw, 64px) | sama | sama (min 20px) |
| Kolom identitas | kolom 1–5, sticky, tinggi 100dvh | penuh, statis | penuh, statis |
| Kolom konten | kolom 7–12 (kolom 6 kosong sebagai napas) | penuh | penuh |

### Layout entri

Setiap entri (pengalaman, proyek, pendidikan) memakai grid dua kolom: kolom tanggal 132px tetap dan kolom konten fleksibel, dengan jarak 24px. Baris pertama tanggal dan judul berbagi line-height 24px sehingga baseline-nya sejajar. Di mobile, tanggal pindah ke atas judul dengan jarak 4px.

Aturan alignment: semua elemen di kolom konten rata kiri pada satu garis vertikal; tidak ada elemen yang menjorok selain bullet (indent 22px). Kolom-kolom berakhir di tepi kanan yang sama.

## Border, radius, elevation & motion

Halaman ini rata (flat): kedalaman ditunjukkan dengan garis dan kontras, bukan bayangan.

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `border-hairline` | 1px solid `line` | Pemisah antar entri, baris skill, baris tabel, border tag, bar section bawah |
| `border-strong` | 1px solid `line-strong` | Header tabel, titik nav tidak aktif |
| `border-accent` | 1px solid `accent` | Badge "Current", garis bawah item bar aktif |
| `radius-0` | 0 | Section, entri, tabel (tidak ada kartu) |
| `radius-sm` | 4px | Tag |
| `radius-md` | 8px | Tombol, skip link |
| `radius-full` | 999px / 50% | Badge, titik nav, titik status |
| `shadow` | none | Tidak ada bayangan di seluruh sistem |

### Elevation

| Level | Elemen | Perlakuan |
| --- | --- | --- |
| −1 | Lapisan Atmosphere | `position: fixed`, di belakang seluruh konten, tidak menerima klik, `aria-hidden` |
| 0 | Semua konten | Langsung di atas `bg` |
| 1 | Bar section (tablet/mobile) | `bg` 92% opasitas + blur 12px + hairline bawah; z-index 10 |
| 2 | Skip link saat fokus | Latar `ink`, teks `bg`; z-index 20 |

### Motion

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| `ease` | cubic-bezier(.2, .7, .2, 1) | Semua transisi dan animasi |
| `duration-fast` | 160ms | Perubahan warna hover/active, geser ikon panah |
| `duration-base` | 200ms | Rotasi ikon plus pada disclosure arsip |
| `duration-reveal` | 600ms | Entri muncul saat di-scroll, garis tergambar |
| `duration-entrance` | 700ms | Animasi masuk kolom identitas |
| `duration-draw` | 1600ms | Konstelasi karier tergambar |
| `duration-drift` | 1800ms | Cahaya verdigris berpindah mengikuti section |
| `duration-pulse` | 4s | Denyut titik status |
| `duration-twinkle` | 9s / 11s / 13s | Kelip bintang (tiga kelompok) |

Gerak yang diizinkan (v1.3), semuanya hanya `opacity`, `transform`, atau `clip-path`:

| Gerak | Elemen | Perilaku |
| --- | --- | --- |
| Entrance | Nama | Terbuka dari bawah lewat mask (`clip-path`) sambil naik 8px, 700ms |
| Entrance | Foto, jabatan, intro, status | Opacity 0 → 1 dan translateY 8px → 0, berurutan dengan jeda 60ms |
| Denyut | Titik status | Cincin verdigris mengembang (skala 1 → 2.8) dan memudar, sekali setiap 4 detik |
| Kelip | Bintang | Tiga kelompok kecil bintang meredup ke 35% lalu kembali, dengan durasi berbeda, sehingga tidak serempak. Lapisan bintang lain diam. |
| Gambar | Konstelasi karier | Garis tergambar dari atas ke bawah (1600ms), lalu bintang muncul satu per satu, sekali saat halaman dibuka |
| Drift | Cahaya verdigris | Berpindah perlahan ke posisi yang ditetapkan per section aktif; selalu di separuh atas layar sehingga tidak bertumpuk dengan cahaya kedatangan |
| Reveal | Entri, baris skill, arsip | Muncul (opacity 0 → 1, naik 8px) saat pertama kali masuk layar, jeda 40ms antar item, hanya sekali |
| Gambar | Garis antar-entri | Tergambar dari kiri (scaleX 0 → 1) bersamaan dengan reveal entrinya |

Panah eksternal bergeser 2px ke kanan-atas saat hover. Scroll ke anchor memakai smooth scroll.

Tetap tidak diizinkan: parallax berbasis scroll, scroll-jacking, dan gerak yang mengikuti posisi scroll secara kontinu. Efek kursor di luar entri hanya senter dan kedalaman langit (v1.7). Animasi berulang hanya denyut status, kelip bintang, rotasi langit, hujan meteor, galaksi spiral, dan formasi zodiak per section (v1.7).

Aturan teknis:

- Konten tidak pernah disembunyikan tanpa JavaScript: keadaan awal reveal hanya berlaku jika script sudah aktif (`html.js`).
- Animasi berulang berhenti saat tab tidak terlihat.
- Jika `prefers-reduced-motion: reduce` aktif: semua animasi dan transisi dimatikan, semua konten langsung tampil, konstelasi tampil utuh, cahaya diam di posisi awal, dan scroll ke anchor langsung (tanpa smooth).

## Atmosphere (v1.2, Immersive)

Arah **Immersive**: halaman dibaca seperti langit malam di atas observatorium. Ada kedalaman (tiga lapis bintang dan pita galaksi), cahaya, dan satu konstelasi yang memetakan perjalanan karier. Prinsip "konten adalah elemen visual utama" tetap berlaku: semua lapisan berada di belakang konten dan tidak pernah bersaing dengan teks.

### Token

| Token | Gelap | Terang | Fungsi |
| --- | --- | --- | --- |
| `atmos-light` | rgba(142,195,181,.07) | transparan | Satu sumber cahaya verdigris di kanan atas |
| `atmos-horizon` | rgba(236,233,226,.025) | transparan | Cahaya netral rendah di kiri bawah (bukan aksen) |
| `atmos-star` | #ECE9E2 | transparan | Warna bintang; opasitas per lapis di tabel berikut |
| `atmos-galaxy` | opasitas .076, seragam di seluruh layar dan semua ukuran | tidak tampil | Gambar galaksi (lihat "Galaksi") |
| `atmos-arrival` | rgba(142,195,181,.045) | transparan | Cahaya cakrawala di langit kedatangan |
| `atmos-grain` | opasitas .03 | opasitas .03 | Butiran halus seperti kertas cetak |

### Lapisan langit

| Lapis | Jumlah | Radius | Opasitas | Catatan |
| --- | --- | --- | --- | --- |
| Jauh | 220 | 0.4–0.6 | .12–.25 | 45% terkumpul di pita galaksi diagonal |
| Tengah | 80 | 0.6–0.9 | .20–.35 | Sebaran merata |
| Dekat | 14 | 1.1–1.5 | .45–.60 | Masing-masing dengan halo r×3 opasitas .06 |

Semua posisi deterministik (seed tetap, dihitung saat build). Di desktop, langit diredam hingga 35% di belakang kolom konten. Di bawah 1024px seluruh langit diredam 60%.

### Galaksi (v1.6)

- Gambar 1600 × 1600 px (WebP, ±230 KB) dibuat saat build oleh `src/pages/galaxy.webp.ts`: cahaya pita, kabut bertekstur (`feTurbulence`), jalur debu gelap, semburat verdigris, inti terang, ±3.400 bintang mikro.
- Pusat galaksi tepat di pusat layar.
- Rotasi: galaksi dan semua lapis bintang berada di satu rotor persegi (120vmax; 160vmax di < 1024px) yang berputar 360° dalam 3 jam (≈ 1° per 30 detik) mengelilingi pusat layar.
- Satu opasitas seragam di seluruh layar. Tidak ada peredam per kolom: peredam yang mengikuti grid membuat galaksi tampak sebagai pilar vertikal di kolom kosong dan di tepi layar (dicabut di v1.6).
- Tone-mapping saat build: alpha dipadatkan dengan kurva gamma .5 (dengan "toe" halus di bawah .06 agar tidak ada garis di tepi area transparan) dan dipotong di .85; inti diredupkan. Hasilnya pita terbaca merata, bukan inti terang dengan sisa yang nyaris tak terlihat.
- Bintang juga seragam: opasitas .75 di desktop, .40 di < 1024px.
- Batas kontras: piksel paling terang di seluruh gambar, ditumpuk cahaya verdigris penuh (.07) atau cahaya kedatangan, cakrawala, dan butiran, menghasilkan `muted` (#949D9A) 4.5:1 pada opasitas .0786. Nilai yang dipakai .076 (`muted` 4.53:1; `ink-2` 6.39:1; `accent` 6.38:1). Diukur ulang setiap kali generator galaksi berubah.

### Senter, bintang jatuh, intro, spiral (v1.6)

| Elemen | Perilaku |
| --- | --- |
| Senter | Desktop dengan pointer presisi. Lingkaran 440px mengikuti kursor dan memperlihatkan 520 bintang redup yang tidak tampak di tempat lain. Tepi lembut (mask radial). Hilang saat kursor keluar jendela. |
| Hujan meteor (v1.7) | Garis warna `atmos-star` dengan kepala bercahaya 3px. Semua meteor memancar dari satu titik radian di luar kanan atas layar, sehingga terbaca sebagai satu hujan meteor. Panjang 90–190px, jarak 280–480px, 650–1050ms; meteor dekat radian lebih pendek (tampak dari depan). 12% meteor terang: 220–300px, tebal 1.5px, 1.1–1.4 detik. Muncul setiap 4.5–11 detik (7–16 detik di < 1024px, ukuran 70%); 22% berupa semburan 2–3 meteor berjarak 0.2–1.3 detik. Maksimal 3 sekaligus, di separuh atas layar. |
| Intro konstelasi nama | Sekali per sesi browser, tema gelap. 15 bintang dari posisi acak berkumpul membentuk monogram "RH" (lebar 300px desktop, ≤ 240px ponsel) di kolom kosong tengah, garis tergambar, lalu bintang menyebar dan memudar. Total 3.6 detik. |
| Galaksi spiral | Berpusat di tengah section Contact (desktop: di kolom kosong tengah). 1.300 partikel (560 di ponsel) pada dua lengan spiral logaritmik, miring 20°, rotasi diferensial (bagian dalam lebih cepat), ±30 fps. Wadahnya dimulai ±700px di atas Contact dan memudar landai (transparan → penuh pada 45% tinggi), sehingga spiral boleh meluas ke section di atasnya tanpa garis potong; radius hanya dibatasi dasar halaman. Inti bercahaya `ink` .035 hanya di desktop. Diukur ulang saat tinggi halaman atau lebar layar berubah. Hanya digambar saat terlihat. |
| Peta keahlian | Saat sorotan teknologi aktif: garis vertikal `accent` (opasitas .55) di kiri kolom konten (desktop) atau 8px dari tepi layar (ponsel), dengan titik dan tanda di setiap entri dan baris skill yang cocok. Garis tergambar 900ms, titik muncul berurutan. Hilang saat sorotan dibatalkan. |

| Formasi zodiak per section (v1.7) | Rasi zodiak yang tersusun dari partikel, dengan bahasa visual galaksi spiral Contact (dua warna dalam 8 tingkat alpha maks .54, partikel persegi 0.5–2.4px, ±30 fps). Setiap bintang adalah gumpalan partikel yang berputar mengelilingi inti terang (inti 1–2 partikel besar; bintang paling terang diberi cahaya `ink` .05 di desktop). Setiap garis rasi adalah aliran partikel yang mengalir dari satu bintang ke bintang berikutnya. Di belakangnya ada piringan debu dua lengan yang redup (miring 0.42, rotasi −20°, berputar diferensial). Seluruh rasi berayun ±3° dalam 70 detik. Pembagian anggaran partikel: gumpalan 36% (sesuai kecerahan), aliran 34% (sesuai panjang garis), debu 30%. Pemetaan: About = Leo, Experience = Taurus (dengan Pleiades), Projects = Sagittarius, Skills = Gemini, Education = Virgo. Pemetaan bersifat tematik, bukan zodiak pemilik. Certificate tidak punya formasi karena sudah berada di wilayah spiral Contact. Posisi: kolom kosong tengah (desktop) atau tengah layar (ponsel), dekat awal section (pusat = atas section + min(½ tinggi, radius + 240px)); radius maks 300px desktop, 46% lebar layar di ponsel. Hanya formasi section aktif yang tampil, muncul dan memudar ±1 detik saat section berganti. |
| Efisiensi formasi (v1.7) | Satu kanvas fixed setinggi viewport, dibersihkan hanya di area yang digambar. Tidak ada trigonometri per partikel: rotasi dihitung sekali per bintang, per garis, dan per pita debu, lalu dipakai bersama. Data partikel disimpan di typed array dan baru dibangun saat formasi pertama kali dibutuhkan. Modul dimuat di waktu idle setelah halaman selesai dimuat. Anggaran 1.300 partikel (560 di ponsel), dikurangi 30% di perangkat ≤ 4 inti atau ≤ 4 GB memori dan 40% lagi saat mode hemat data. Kualitas adaptif: jika menggambar rata-rata > 6 ms per frame, jumlah partikel diturunkan bertahap hingga 40% (urutan acak, sehingga semua bintang dan garis tetap tergambar), dan naik lagi saat < 3 ms. Berhenti total saat tidak ada formasi yang terlihat, tab tersembunyi, tema terang, atau `prefers-reduced-motion`. |
| Kedalaman langit (v1.7) | Desktop dengan pointer presisi. Lapisan bergeser berlawanan arah kursor dengan besar berbeda: galaksi 3px, bintang 6px, bintang kelip 11px, spiral dan formasi 8px. Gerak dihaluskan dan berhenti saat diam. Tidak mengikuti scroll. |

Semua elemen ini tidak tampil di tema terang dan dengan `prefers-reduced-motion` (galaksi tetap tampil sebagai gambar diam).

### Kesinambungan antarsection (v1.6)

- Tidak ada lapisan latar yang berakhir dengan tepi tegas di tengah halaman. Setiap lapisan yang ikut bergulir (langit kedatangan, wadah spiral) memudar landai di tepi atasnya.
- Sebaran cahaya: cahaya verdigris memakai elips 95vw × 90vh dengan peluruhan bertahap (100% → 55% → 20% → 0), sehingga tidak membentuk lingkaran terang yang tegas. Puncaknya tetap `atmos-light`.

### Konstelasi karier

- Lokasi: kolom 6 (kolom napas) di desktop ≥ 1024px, menempel setinggi viewport. Tidak tampil di tablet dan ponsel.
- Isi: satu bintang per tonggak karier, diurutkan dari terbaru (atas) ke terlama (bawah), diturunkan otomatis dari `experience.yaml` dan `education.yaml`.
- Garis penghubung: hairline `line-strong`. Bintang: `ink-2` opasitas .7 dengan halo. Posisi saat ini (periode "Present"): `accent`.
- Dekoratif (`aria-hidden`); informasinya sudah ada di section Experience dan Education.

### Langit kedatangan (Contact)

- Di dasar halaman, setinggi ±1.100px, memudar landai dari atas (transparan → penuh pada 60% tinggi) sehingga tidak membentuk batas horizontal: ±50 bintang tambahan (lebih rapat ke bawah) dan cahaya cakrawala verdigris (`atmos-arrival`) yang naik dari tepi bawah.
- Ikut bergulir bersama halaman (bukan menempel di viewport), sehingga langit terasa memadat ketika pembaca tiba di akhir.

### Aturan

- Semua lapisan di elevasi −1: di belakang konten, tidak menerima klik, `aria-hidden`.
- Gerak lapisan Atmosphere mengikuti tabel di bagian Motion (kelip, gambar konstelasi, drift cahaya).
- Hanya satu warna aksen (verdigris). Cahaya kedua dan pita galaksi memakai warna `ink`, bukan warna baru.
- Titik aksen per layar tetap maksimal 3 (titik status, nav aktif, bintang posisi saat ini).
- Tema terang: cahaya, pita, dan bintang transparan. Yang tersisa hanya butiran dan konstelasi karier, yang tampil dengan token terang seperti peta bintang tercetak.
- Kontras: semua teks tetap ≥ 4.5:1 terhadap titik latar paling terang yang dapat terjadi. Nilai v1.6 (titik terburuk = piksel galaksi paling terang + cahaya verdigris penuh + cakrawala + butiran): `muted` 4.53:1, `ink-2` 6.39:1, `accent` 6.38:1. Cahaya atas dan cahaya kedatangan tidak pernah bertumpuk di puncaknya. Diukur ulang setiap kali nilai Atmosphere berubah.
- Tanpa JavaScript dan tanpa file gambar eksternal.

## Ikonografi

Sistem hanya memakai tiga ikon garis, semuanya digambar pada kanvas 16×16, stroke 1.5px, tanpa isi (fill: none), ujung default, warna `currentColor` sehingga mengikuti warna teks induknya. Logo merek (GitHub, LinkedIn) tidak dipakai; tautan ditulis sebagai teks.

| Ikon | Bentuk (path pada kanvas 16) | Ukuran tampil | Dipakai di |
| --- | --- | --- | --- |
| Arrow up-right | Garis dari (5,11) ke (11,5) + siku (6,5)→(11,5)→(11,10) | 14px (link, judul), 12px (tabel) | Semua tautan eksternal |
| Plus | Garis vertikal (8,3)→(8,13) + horizontal (3,8)→(13,8) | 16px | Disclosure arsip; berputar 45° menjadi × saat terbuka |
| Mail | Persegi 12×9 radius 1.5 di (2,3.5) + amplop (2.5,4.5)→(8,8.5)→(13.5,4.5) | 16px | Tombol "Send an email" |
| Sun | Lingkaran r 2.75 di (8,8) + 8 sinar pendek (1.5px dari tepi kanvas) | 14px / 12px | Toggle tema saat tema gelap aktif ("Light mode") |
| Moon | Bulan sabit: busur r 5.5 berpusat di (8,8) dipotong busur r 5.5 dari (13.2,9.6) ke (6.4,2.8) | 14px / 12px | Toggle tema saat tema terang aktif ("Dark mode") |

Aturan:

- Ikon selalu berdampingan dengan teks; tidak ada tombol ikon tanpa label.
- Jarak ikon ke teks: 6px untuk tautan, 10px untuk tombol, 4px di tabel.
- Ikon bersifat dekoratif (`aria-hidden`); makna dibawa oleh teks.
- Ikon baru wajib memakai kanvas, stroke, dan gaya yang sama.

## Komponen

Setiap komponen didefinisikan oleh ukuran, token, dan state. Focus untuk semua elemen interaktif sama: **outline 2px `accent`, offset 3px, radius 2px, hanya pada `:focus-visible`**. Target sentuh minimum 44×44px kecuali nav samping desktop (40px, karena hanya untuk pointer presisi).

### Button (primary)

| Properti | Nilai |
| --- | --- |
| Tinggi / padding | 48px / 0 24px |
| Radius / border | 8px / 1px solid `ink` |
| Isi | Ikon 16px + label, gap 10px; Inter 500 15px |
| Lebar | Mengikuti isi; mobile 100% |
| Default | Latar `ink`, teks `bg` |
| Hover | Latar dan border `accent`, teks `bg` (160ms) |
| Active | Seperti hover + translateY(1px) |
| Focus | Focus standar |
| Disabled | Latar transparan, border `line-strong`, teks `muted`, cursor not-allowed (cadangan; saat ini tidak ada tombol nonaktif) |

Hanya satu primary button per halaman (Contact). Varian secondary tidak ada; aksi sekunder memakai Text link.

### Text link (eksternal)

| Properti | Nilai |
| --- | --- |
| Tipografi | Inter 500 14px, `ink` |
| Tinggi area klik | min 44px |
| Isi | Label + arrow up-right 14px, gap 6px |
| Hover | Teks `accent`, panah geser 2px kanan-atas |
| Active | Sama dengan hover |
| Focus | Focus standar |
| Aturan | Selalu membuka tab baru dengan `rel="noopener"`; tanpa garis bawah |

Judul entri yang bertaut memakai perilaku yang sama pada ukuran `heading` 17px.

### Navigasi samping (desktop)

| Properti | Nilai |
| --- | --- |
| Item | Tinggi 40px; titik 7px + label Inter 500 14px; gap 14px |
| Default | Label `muted`, titik border 1px `line-strong` tanpa isi |
| Hover | Label `ink`, border titik `ink` |
| Aktif (section terlihat) | Label `ink`, titik terisi `accent` |
| Focus | Focus standar |
| Logika aktif | Section yang memotong pita 40–45% dari atas viewport |

### Bar section (tablet & mobile)

| Properti | Nilai |
| --- | --- |
| Posisi | Sticky di atas viewport, elevasi 1 |
| Item | Tinggi 52px, gap 24px, Inter 500 14px; baris dapat digeser horizontal tanpa scrollbar |
| Default / Hover | `muted` / `ink` |
| Aktif | Label `ink` + garis bawah 1px `accent`; item aktif digeser otomatis agar terlihat |

### Status indicator

Titik 6px `accent` + teks Inter 400 14px `muted` dengan bagian penting Inter 500 `ink-2`; gap 10px. Hanya satu di halaman, di bawah intro.

### Badge

Inter 500 12px, warna `accent`, border 1px `accent`, radius penuh, padding 5px 10px. Tidak interaktif. Satu-satunya pemakaian: "Current" pada posisi yang sedang berjalan.

### Tag

| Properti | Nilai |
| --- | --- |
| Ukuran | Tinggi 26px, padding 0 10px, radius 4px |
| Gaya | Latar transparan, border 1px `line`, Inter 500 13px `ink-2`, tidak memecah baris |
| Grup | Flex wrap, gap 8px, jarak 20px dari teks di atasnya |
| State | Tombol (v1.4). Hover: teks `ink`, border `line-strong`. Ditekan (`aria-pressed="true"`) atau cocok dengan sorotan: teks `ink`, border `accent` |
| Batas | Maks 9 tag per entri; tag hanya untuk teknologi, bukan soft skill |

### Entry (pengganti card)

Card berlatar tidak dipakai. Entri adalah blok tanpa latar: grid tanggal 132px + konten, padding vertikal 32px, dipisahkan hairline atas (entri pertama tanpa garis). Isi berurutan: judul (`heading`) → 4px → meta → 16px → deskripsi atau bullet → 20px → tag. Judul berformat "Jabatan · Organisasi" dengan organisasi berwarna `ink-2` weight 400. Entri tidak memiliki state hover; hanya judul bertautan yang interaktif.

### Bullet list

Indent 22px, marker garis 10×1px `line-strong` sejajar x-height baris pertama, jarak antar butir 10px, measure maks 38rem. Nama produk di dalam bullet ditebalkan (Inter 500 `ink`).

### Skill row

Grid kategori 180px + daftar; gap 24px; padding vertikal 20px; hairline bawah tiap baris dan hairline atas grup. Kategori Inter 500 14px `ink`; item Inter 400 15px `ink-2` dipisah titik tengah `muted` dengan jarak 0.5em. Mobile: bertumpuk, gap 4px.

### Disclosure (arsip proyek)

Baris ringkasan tinggi min 56px, hairline atas; label Inter 500 15px `ink` + jumlah Inter 400 13px `muted` + ikon plus 16px di kanan. Hover: label `accent`. Terbuka: ikon berputar 45°. Konten: tabel.

### Table

Header Inter 500 13px `muted`, padding 12px 16px 12px 0, garis bawah `border-strong`. Sel 14px, padding 14px 16px 14px 0, garis bawah `border-hairline`, rata atas. Kolom Tahun 64px tabular; kolom Proyek `ink` 500; kolom lain `muted`. Sel kosong berisi "—". Mobile: setiap baris menjadi blok berlabel (label 6.5em `muted` di kiri, nilai di kanan), header disembunyikan.

### Input (cadangan)

Belum ada formulir di halaman. Jika ditambahkan: tinggi 48px, padding 0 16px, radius 8px, latar transparan, border 1px `line-strong`, teks Inter 400 16px `ink`, placeholder `muted`, label Inter 500 14px `ink` 8px di atas field. Hover: border `muted`. Focus: border `accent` + focus standar. Error: tidak didefinisikan sampai warna status ditambahkan ke GSM. Disabled: teks dan border `muted`, opasitas penuh.

### Skip link

Tersembunyi di luar layar; saat fokus muncul di kiri atas (16px, 16px), latar `ink`, teks `bg`, padding 10px 16px, radius 8px, elevasi 2.

### Footer

Hairline atas, padding atas 24px, Inter 400 13px `muted`, dua baris: kredit teknis dan hak cipta.

### Geometri panel sorotan (v1.6)

Panel sorotan entri (hover desktop dan sorotan baca di layar sentuh) dihitung dari padding entri itu sendiri (`--pt` / `--pb`): tepi atas = padding atas − 16px (desktop) atau − 12px (layar sentuh), tepi bawah sama, sisi kiri-kanan melebar 24px / 12px. Jarak panel ke konten selalu 16px / 12px di setiap posisi entri, termasuk entri pertama sesudah label grup (padding atas 24px) dan entri pertama section (padding atas 0); panel tidak pernah menutupi label grup di atasnya. Baris skill memakai padding 20px dengan aturan yang sama.

### Interaksi Immersive (v1.4)

| Komponen | Lokasi | Perilaku |
| --- | --- | --- |
| Sorotan kursor | Entri dan baris skill, desktop dengan pointer presisi | Cahaya `accent-wash` berdiameter 640px mengikuti kursor di dalam panel hover (radius 8px); item lain meredup ke 50%. Tidak aktif saat `prefers-reduced-motion`. |
| Sorotan teknologi | Semua tag | Menekan tag menyorot setiap entri dan baris skill yang memakai teknologi yang sama (dicocokkan tanpa membedakan huruf besar, tanda baca, dan akhiran jamak). Yang lain meredup ke 30%. Item skill yang cocok berwarna `accent`. Bilah status di tengah bawah menyebut jumlah entri dan tombol Clear. Batal dengan menekan tag yang sama, Clear, atau Escape. |
| Bilah status / notifikasi | Tengah bawah, elevasi 2 | Latar `surface`, border `line-strong`, radius penuh, Inter 13px. Notifikasi hilang setelah 2.2 detik. Keduanya `role="status"`. |
| Progres membaca | Navigasi samping (desktop) | Garis 1px `line-strong` di bawah setiap titik, terisi dari atas sesuai posisi baca di section tersebut |
| Progres halaman | Bar section (tablet & ponsel) | Garis 1px `ink-2` opasitas 50% di tepi bawah bar, terisi dari kiri sesuai posisi di halaman |
| Konstelasi interaktif | Kolom 6 desktop | Bintang tonggak yang entrinya sedang dibaca menyala (halo membesar) dan memancarkan satu cincin yang mengembang lalu memudar (1600ms, `accent` untuk posisi saat ini); klik bintang untuk lompat ke entri. Tetap `aria-hidden`: entri yang sama terjangkau lewat navigasi biasa. |
| Palet perintah | Seluruh halaman | `/` atau Ctrl/⌘+K, atau tombol "Jump to a section" di footer. Dialog 560px, latar `surface`, border `line-strong`, radius 8px; backdrop `bg` 72% + blur 6px. Isi: section dan tautan (GitHub, LinkedIn, email, salin email). Panah atas/bawah, Enter, Escape. |
| Salin email | Contact | Tombol teks "Copy" di samping alamat email; notifikasi "Email address copied" |
| Angka dampak | Akhir section About | Grid 3 kolom; angka Instrument Serif 36px (ponsel 30px) `ink`; label 13px `muted`; hairline atas. Diambil dari `figures` di `profile.yaml`, hanya angka yang sudah tercatat di Experience. |
| Sorotan baca (padanan hover) | Entri dan baris skill, semua kondisi selain desktop ≥ 1024px dengan hover | Item yang memotong garis baca (45–50% tinggi layar) diberi latar `accent-wash` opasitas 60%, radius 8px, melebar 12px ke kiri-kanan |
| Umpan balik tekan | Entri, skill, tag, tombol, tautan; hanya sentuhan/pena (bukan mouse) | Selama ditekan: entri/skill latar `accent-wash` penuh; tag border `line-strong` + skala .96; tautan `accent`; tombol utama latar `accent` + turun 1px. Lepas 120ms setelah jari diangkat atau saat scroll dimulai |
| Konstelasi ponsel | Garis bawah bar section (< 1024px) | Satu titik 5px per tonggak karier di sepanjang garis progres halaman, diletakkan pada posisi progres saat entrinya mencapai garis baca. Posisi saat ini `accent`; titik entri yang sedang dibaca membesar 1.6×. Dekoratif |
| Show more | Entri dengan lebih dari 5 poin | 4 poin pertama tampil; sisanya tersembunyi dan tombol "Show N more" ada di bawahnya. Saat terbuka, tombol "Show less" (ikon plus berputar 45°) berada setelah poin terakhir. Tanpa JavaScript semua poin tampil. |



Halaman tunggal dengan urutan tetap: Identitas → About → Experience → Projects → Skills → Education → Contact → Footer. Setiap section dibuka judul `title` dengan jarak ke konten 40px (desktop/tablet) atau 32px (mobile), dan dipisahkan 128 / 96 / 72px.

| Section | Isi & komponen | Desktop | Tablet | Mobile |
| --- | --- | --- | --- | --- |
| Identitas | Nama (`display`), jabatan, intro (maks 36ch), status, nav samping, tautan GitHub/LinkedIn/Email | Kolom kiri sticky; tautan menempel di dasar kolom | Blok pembuka statis, nav samping disembunyikan, tautan 24px di bawah status; bar section muncul | Sama dengan tablet, padding atas 56px |
| About | 1 paragraf `lead` + 2 paragraf `body`; penekanan Inter 500 `ink` | Kolom kanan | Lebar konten 720px | Penuh |
| Experience | Entry × 3, posisi berjalan diberi badge "Current" | Grid tanggal + konten | Sama | Tanggal di atas judul |
| Projects | Judul "Selected projects"; Entry × 5 (tanggal = tahun); disclosure arsip berisi tabel 11 proyek, tertutup secara default | Tabel 4 kolom | Tabel 4 kolom | Tabel menjadi blok berlabel |
| Skills | 8 skill row | Kategori 180px + daftar | Sama | Bertumpuk |
| Education | 3 grup berlabel (Degree, Training programs, Leadership & activities), masing-masing berisi Entry | Grid tanggal + konten | Sama | Tanggal di atas judul |
| Contact | Paragraf `lead`, primary button, 2 text link, alamat email sebagai teks | Tombol selebar isi | Sama | Tombol 100% lebar |
| Footer | Kredit + hak cipta | Di akhir kolom kanan | Sama | Sama |

Aturan responsive tambahan:

- Tidak boleh ada scroll horizontal pada lebar 320px ke atas. Konten yang panjang membungkus, bukan meluap.
- Gambar, tabel, dan baris tag tidak boleh melebihi lebar kolom konten.
- Anchor section memperhitungkan tinggi bar: offset scroll 76px di tablet/mobile, 24px di desktop.
- Ukuran teks body tidak turun di bawah 16px di perangkat apa pun.

Aturan konten:

- Entri diurutkan dari terbaru. Format tanggal: "Mon YYYY – Mon YYYY", "Mon YYYY – Present", atau "YYYY – YYYY"; en dash dengan spasi.
- Separator dalam satu baris memakai titik tengah dengan spasi (" · ").
- Tautan yang belum punya URL tidak boleh tampil sebagai tautan aktif di produksi; isi URL terlebih dahulu.

## Aksesibilitas, larangan & QA

Target: WCAG 2.2 level AA di kedua tema.

Aksesibilitas:

- Satu H1 (nama); H2 per section; H3 untuk judul entri dan label grup.
- Landmark: `header` (identitas), `nav` berlabel "Sections", `main`, `footer`. Setiap section memakai `aria-labelledby` ke judulnya.
- Skip link "Skip to content" adalah elemen fokus pertama.
- Nav aktif ditandai `aria-current="true"`, bukan hanya warna titik.
- Ikon `aria-hidden`; daftar tag diberi label "Technologies".
- Semua kombinasi teks/latar ≥ 4.5:1 (lihat tabel warna).

Larangan (berlaku untuk semua perubahan di masa depan):

- Gradien, glow, bayangan, latar bermotif, atau ilustrasi dekoratif, kecuali lapisan Atmosphere dengan batas nilai di bagian Atmosphere.
- Elemen Atmosphere di atas konten, di belakang teks dengan kontras < 4.5:1, atau yang mengikuti scroll.
- Warna di luar 9 token dan token Atmosphere, termasuk varian opasitas teks.
- Paragraf rata kanan-kiri, huruf kapital penuh, letter-spacing positif.
- Lebih dari satu primary button per halaman.
- Tag berwarna aksen atau tag untuk soft skill.
- Card berlatar atau border tebal.
- Parallax berbasis scroll, scroll-jacking, atau gerak selain yang ada di tabel bagian Motion dan Atmosphere.

Checklist QA sebelum rilis:

- [ ] Tidak ada scroll horizontal di 320, 390, 820, 1024, 1440px
- [ ] Kedua tema dicek; semua teks terbaca
- [ ] Tab melalui seluruh halaman: setiap elemen interaktif menampilkan focus ring
- [ ] Nav samping dan bar section menandai section yang benar saat scroll
- [ ] Tanggal dan judul entri sejajar di desktop dan tablet
- [ ] Semua jarak cocok dengan token (cek dengan inspector)
- [ ] `prefers-reduced-motion` mematikan animasi entrance dan smooth scroll
- [ ] Semua URL di konfigurasi tautan terisi (email, GitHub, LinkedIn, 3 tautan Google Play, GitHub SimpleBiz)
- [ ] Font Instrument Serif dan Inter termuat; fallback tetap rapi bila gagal
- [ ] Interaksi v1.4: semua tag, tombol Copy, Show more, dan palet bisa dioperasikan dengan keyboard; Escape menutup palet dan membatalkan sorotan teknologi
- [ ] Atmosphere: kontras teks ≥ 4.5:1 di titik latar paling terang (termasuk langit kedatangan); lapisan tidak tampil di atas konten; tema terang hanya menampilkan butiran; konstelasi tidak tampil < 1024px

Pertanyaan terbuka:

- Detail pekerjaan di Benemica (bullet dan tag) belum tersedia di konten asli; ditambahkan oleh pemilik bila ingin ditampilkan.
- Kredit footer kini menyebut GitHub Pages saja; konfirmasi apakah website tetap dibangun dengan Astro atau beralih ke HTML/CSS/JS murni.
