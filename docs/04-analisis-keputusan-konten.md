# 04 — Analisis Keputusan Konten

Analisis atas jawaban pemilik di [03-kebutuhan-konten.md](03-kebutuhan-konten.md) (diisi 28 November 2026). Isinya: apa arti tiap keputusan bagi situs, konflik atau celah yang ditemukan, dan dampaknya ke [roadmap](02-roadmap-pengembangan.md).

Status yang dipakai:

- **Jelas**: bisa langsung dipakai di Fase 1.
- **Perlu klarifikasi**: jawaban ada tetapi ambigu atau belum lengkap.
- **Kosong**: belum dijawab; bagian terkait tidak bisa ditulis.

---

## 0. Pembaruan jawaban (28 November 2026)

| # | Jawaban pemilik | Diterapkan di Fase 1 |
|---|---|---|
| C1 | Jabatan di Benemica: **Developer** | Entri Experience teratas "Developer · Benemica, Oct 2026 — Present"; JSON-LD `jobTitle` dan `worksFor`. Tanggung jawab belum diisi, jadi entri tanpa bullet. |
| C2 | Resurvey ALDA dan Simulasi Angsuran dibangun dengan **PHP**; Flutter hanya pembungkus | Ditulis apa adanya: "PHP web app delivered as a cross-platform mobile app through a Flutter wrapper". Bukti Flutter native tetap MViCall dan MILOV. |
| C3 | **Tidak dirahasiakan** | Nama sistem, Rapindo, dan angka 1,300+ / 200+ dipertahankan. Repository publik keduanya ditautkan. |
| C4 | Peralihan freelance → kontrak | Belum ada bulan peralihan; ditulis "Freelance, then contract". |
| C7 | Bahasa default **Inggris** (pemilik menulisnya sebagai "C4") | Fase 1 berbahasa Inggris; Indonesia di Fase 2. |
| C9 | Repository baru `rahielhfzh/rahielhfz` | Alamat situs `https://rahielhfzh.github.io/rahielhfz/` (project site); `404.html` memakai `<base href="/rahielhfz/">`. |
| Klaim 1–8 | "Sudah sesuai" | Dicentang di dokumen 03. |
| Email | `rahielhfz@gmail.com` | Diganti di sidebar, Contact, dan JSON-LD. |

Masih terbuka: C5 (jenis kerja di Indonesia Satu Tujuh, tautan store), C6 (URL BantuLokal dan Pak Adin's Grocery Store; keduanya tidak ditemukan di akun GitHub `rahielhafizh`), C8 (tautan sertifikat dan cakupan capstone), tanggung jawab di Benemica, foto, dan skills (Fase 1 memakai usulan 2.10).

Temuan dari akun GitHub `rahielhafizh`: repository `productivitypilot-letsgo` (fork capstone Bangkit) ada, tetapi tidak ditautkan karena jawaban 3 menyebut "tidak tersedia link". Repository `resurvey-alda-app` dan `Simulasi-Angsuran-Mokas` belum punya README; disarankan menambahkannya karena kini ditautkan dari situs. Pemindaian cepat tidak menemukan kredensial atau alamat server internal di kedua repository tersebut.

---

## 1. Ringkasan

| Area | Status | Inti |
|---|---|---|
| Status karier | Perlu klarifikasi | Bekerja di Benemica sejak Oktober 2026; **jabatan belum disebut**. |
| Target peran | Jelas | Mobile Developer / Flutter Developer: pada dasarnya **satu arah** yang fokus. |
| Industri | Jelas | Luas; pengetahuan leasing/multifinance dipakai sebagai nilai tambah. |
| Preferensi kerja | Jelas | Onsite di Indonesia atau remote. |
| Badge "Open to work" | Jelas | Tidak ditampilkan. |
| Audiens dan bahasa | Jelas | Perekrut lokal sekarang, internasional nanti; **dwibahasa**. |
| Suzuki Finance | Perlu klarifikasi | Jabatan, tanggal, dan klaim terkonfirmasi; jenis kerja ambigu; teknologi dan batasan kerahasiaan belum dijawab. |
| Indonesia Satu Tujuh | Kosong | Padahal ini bukti Flutter terkuat. |
| Benemica | Kosong | Pekerjaan saat ini, paling relevan untuk positioning. |
| Project | Sebagian | 3 project web punya bukti; detail dan URL belum ada. |
| Pendidikan dan pelatihan | Perlu klarifikasi | Semua "Ya" ditampilkan, tetapi data (tautan sertifikat, cakupan capstone) belum ada. |
| Skills | Kosong | — |
| Profil dan tautan | Sebagian | Email berubah; tanpa CV; GitHub dan URL situs belum diisi. |
| Foto dan visual | Ditunda | "Nanti". |

**Temuan paling penting:** target peran adalah **Flutter/mobile**, tetapi semua bukti publik yang tersedia (BantuLokal, SimpleBiz, Pak Adin's Grocery Store) adalah **website**, sedangkan semua pekerjaan Flutter bersifat internal dan tanpa tautan. Situs bisa menyatakan fokus mobile, tetapi belum bisa *menunjukkannya*. Lihat bagian 4.

---

## 2. Analisis per keputusan

### 2.1 Status saat ini dan pekerjaan di Benemica (1.1, 1.2)

**Keputusan:** bekerja di Benemica (aplikasi HR, payroll, absensi, pajak berbasis cloud) sejak Oktober 2026.

**Analisis:**

- Ini menjawab pertanyaan pertama perekrut ("sekarang di mana?") dan menutup celah setelah Suzuki Finance berakhir September 2026. Tidak ada jeda kerja.
- Jawaban 1.1 adalah teks pemasaran perusahaan, termasuk klaim "100+ perusahaan" yang merupakan klaim Benemica, bukan pencapaian pribadi. Teks ini **tidak dipakai** di situs. Di situs cukup satu frasa konteks, misalnya "HR & payroll SaaS".
- **Belum ada:** jabatan resmi, jenis kerja, apa yang dikerjakan (mobile? web? backend?), dan izin mencantumkan nama perusahaan. Tanpa ini, entri Benemica hanya bisa berisi nama perusahaan dan tanggal mulai.
- Pindah dari multifinance ke HR/payroll SaaS memperkuat narasi "aplikasi bisnis untuk operasional perusahaan", yang konsisten dengan jawaban 1.4.

**Catatan teknis:** jawaban 1.1 memuat baris baru di dalam sel tabel, sehingga tabel Markdown di `03-kebutuhan-konten.md:15-17` terpotong saat dirender.

### 2.2 Target peran: Mobile Developer / Flutter Developer (1.3)

**Keputusan:** fokus ke mobile dengan Flutter.

**Analisis:** keputusan yang baik karena spesifik, dan riwayat yang ada mendukungnya (MViCall, MILOV; kemungkinan juga Resurvey ALDA dan Simulasi Angsuran, yang disebut "cross-platform mobile"). Konsekuensinya bagi situs:

| Elemen | Saat ini | Arah baru |
|---|---|---|
| Headline (`index.html:64`) | IT Specialist & Software Engineer | Berbasis Mobile/Flutter. Kata persisnya bergantung pada jabatan di Benemica (2.1). |
| Urutan bukti | Automasi dan SQL Server menonjol | Aplikasi mobile didahulukan; automasi, web, dan SQL Server jadi pendukung ("mampu end-to-end"). |
| Skills | ±75 tag, termasuk Haskell, VB.NET, Kubernetes | Flutter/Dart dan ekosistemnya di depan; tag yang tidak mendukung arah mobile dipangkas. |
| Project unggulan | 5 dari Suzuki (campuran) | Aplikasi mobile di posisi teratas. |

**Perlu dikonfirmasi:** apakah Resurvey ALDA dan Simulasi Angsuran Mobil Bekas dibangun dengan Flutter. Jika ya, keduanya bukti Flutter terbaru (2026) dan paling kuat. Saat ini situs hanya menulis "cross-platform", sehingga Flutter tidak boleh diasumsikan.

### 2.3 Industri: luas, memanfaatkan pengetahuan leasing/multifinance (1.4)

**Keputusan:** tidak membatasi industri; pengalaman domain dari semua periode dipakai sebagai kekuatan.

**Analisis:** ini memperjelas maksud "tidak lagi di leasing". Leasing **tidak dihapus**, tetapi berubah dari *identitas* menjadi *bukti pengalaman domain*. Rumusan positioning yang sesuai: developer mobile yang terbiasa membangun aplikasi untuk proses bisnis nyata (lapangan, keuangan, HR). Grup skill "Finance & Business Domain" (`index.html:261-262`) diganti menjadi satu kalimat di Summary, bukan tag.

### 2.4 Preferensi kerja dan badge "Open to work" (1.5, 1.6)

**Keputusan:** onsite di Indonesia atau remote; tanpa badge.

**Analisis:** konsisten. Karena sedang bekerja di Benemica, badge "Open to work" di situs publik bisa terlihat oleh perusahaan saat ini, jadi tidak memasangnya adalah pilihan yang aman. Konsekuensi:

- Sidebar cukup menampilkan lokasi ("Jakarta, Indonesia"). Preferensi remote tidak perlu ditulis eksplisit; jika ingin, sampaikan halus di Contact ("open to collaborating remotely").
- CTA utama tetap kontak (email dan LinkedIn), bukan "Hire me".

### 2.5 Audiens dan bahasa: lokal sekarang, campuran nanti; dwibahasa (1.7, 1.8)

**Keputusan:** dua bahasa.

**Analisis:** ini mengubah roadmap paling besar.

- Di roadmap, dwibahasa awalnya ada di **Fase 5 (Opsional)**. Sekarang ia menjadi **kebutuhan**, sehingga naik ke kelas Direkomendasikan dan dikerjakan bersama Fase 2.
- Dwibahasa di stack vanilla berarti dua salinan `index.html` yang harus disinkronkan manual. Dengan temuan duplikasi yang sudah ada (**M3**), risikonya berlipat. Ini **memperkuat ADR-001** (migrasi ke static site generator dengan i18n routing).
- **Usulan urutan:** Fase 1 ditulis dalam **satu bahasa dulu**, lalu bahasa kedua ditambahkan di Fase 2 setelah konten menjadi data terstruktur. Pilihan bahasa pertama:
  - **Inggris (disarankan sebagai default):** konten sekarang sudah berbahasa Inggris, LinkedIn umumnya berbahasa Inggris, perekrut teknologi lokal terbiasa membacanya, dan sejalan dengan target internasional. Bahasa Indonesia ditambahkan di `/id/`.
  - **Indonesia sebagai default:** lebih dekat dengan audiens lokal saat ini, tetapi seluruh konten harus diterjemahkan dulu sebelum Fase 1 selesai.
- Dampak SEO: `hreflang` dan `lang` per halaman, metadata dan og-image per bahasa.

### 2.6 PT Suzuki Finance Indonesia (bagian 2)

| Field | Jawaban | Analisis |
|---|---|---|
| Jabatan resmi | IT Asset Management | **Jelas.** Situs memakai jabatan ini apa adanya. Karena nama jabatan tidak menggambarkan pekerjaan pengembangan aplikasi, bullet pencapaian yang menunjukkan isi pekerjaan. Jabatan tidak boleh diubah atau "dipercantik". |
| Jenis | "Freelance 3 bulan lalu - Contract" | **Perlu klarifikasi.** Tafsiran yang paling mungkin: 3 bulan pertama freelance (sekitar Des 2024 – Feb 2025), lalu kontrak sampai September 2026. Konfirmasi bulan peralihannya. Tampilan yang disarankan: satu entri dengan label "Freelance → Contract", bukan dua entri. |
| Tanggal | Des 2024 – September 2026 | **Jelas.** Mengganti "Present" (`index.html:113`). |
| Lokasi | Pulogadung, Jakarta Timur | **Jelas**, tetapi di situs cukup "Jakarta, Indonesia". Detail kecamatan tidak menambah nilai bagi perekrut. |
| Tanggung jawab dan pencapaian | "Sesuai deskripsi" | Ditafsirkan sebagai: deskripsi di situs dan delapan klaim di daftar periksa **akurat**. Namun kotak centang masih kosong. Mohon centang klaim yang benar agar ada konfirmasi eksplisit. |
| Teknologi | Baris dihapus dari tabel | **Kosong.** Untuk target Flutter, ini informasi penting (lihat 2.2). |
| Batasan kerahasiaan | Baris dihapus dari tabel | **Kosong.** Lihat di bawah. |

**Kerahasiaan (temuan K1 di audit) belum terjawab.** Situs saat ini menyebut nama sistem internal, integrasi Rapindo, "1,300+ field agents", dan "200+ partners". Karena sekarang sudah tidak bekerja di sana, risikonya justru perlu dipastikan: kontrak kerja biasanya tetap berlaku setelah keluar. Jika tidak ada jawaban, **default yang disarankan untuk Fase 1**: pertahankan nama aplikasi dan deskripsi fungsional, tetapi ubah angka pasti menjadi skala ("more than a thousand field agents") hanya jika Anda tidak yakin angkanya boleh dibuka. Keputusan akhir tetap pada Anda.

### 2.7 PT Indonesia Satu Tujuh — belum dijawab

MViCall dan MILOV (Flutter, BLoC, Clean Architecture, Firebase) adalah bukti paling langsung untuk target Flutter. Yang dibutuhkan: jabatan resmi, jenis kerja (durasi Jan–Mar 2024 kemungkinan magang atau kontrak singkat), dan apakah aplikasinya pernah rilis di Play Store/App Store. Tautan store, jika ada, akan sangat memperkuat portofolio.

### 2.8 Project (bagian 3)

| Project | Jawaban | Analisis |
|---|---|---|
| BantuLokal (skripsi, 2024) | Tersedia | Bukti publik. URL dan jenis tautan (live atau repo) belum ditulis. |
| SimpleBiz (Dicoding, 2023) | Tersedia | Sama. |
| Pak Adin's Grocery Store (penelitian, 2023) | Tersedia | Sama. |
| ProductivityPilot (Bangkit, 2023) | Tidak ada tautan | Tampilkan di arsip saja, tanpa tautan. |
| Project lain | Tidak ada | — |

Tabel detail project (peran, masalah, hasil, stack, status) belum diisi untuk project mana pun.

**Usulan kurasi berdasarkan jawaban ini** (urutan bisa diubah):

1. Resurvey ALDA — mobile, 2026 *(internal, tanpa tautan)*
2. Simulasi Angsuran Mobil Bekas — mobile, 2026 *(internal, tanpa tautan)*
3. MILOV — Flutter, 2024 *(tautan store jika ada)*
4. MViCall — Flutter, 2024 *(tautan store jika ada)*
5. BantuLokal — web, skripsi *(tautan tersedia)*
6. Satu dari: Automated WhatsApp Reporting atau Mobile Collection Web Platform, untuk menunjukkan kemampuan end-to-end

Sisanya (Outlook Reporting, SimpleBiz, Pak Adin's Grocery Store, ProductivityPilot) masuk tabel arsip. SimpleBiz dan Pak Adin's tetap diberi tautan di arsip.

### 2.9 Pendidikan, pelatihan, dan aktivitas (bagian 4)

Semua dijawab "Ya", yang berarti ingin **ditampilkan**: IPK 3,57, MSIB Dicoding, MSIB Bangkit, sertifikasi lain, dan karate. Namun datanya belum diberikan:

- Tautan sertifikat Dicoding dan Bangkit.
- Cakupan capstone (agar bullet MSIB ditulis akurat; lihat temuan 2.5 di audit).
- **Sertifikasi lain (4.4):** jawabannya "Ya", tetapi tidak ada sertifikasi yang disebut. Section ini tidak bisa diisi tanpa nama dan tautannya.
- Karate: prestasi yang dipilih untuk ditampilkan.

Ada kontradiksi kecil dengan 6.5 ("tautan lain tidak perlu"). Tafsiran: tautan verifikasi sertifikat tetap dipasang di section Training & Certifications, tetapi tidak ditambahkan sebagai ikon sosial di sidebar.

### 2.10 Skills (bagian 5) — kosong

Tanpa jawaban, Fase 1 hanya bisa memangkas daftar ke skill yang **sudah disebut di pengalaman atau project yang terkonfirmasi**. Usulan awal (perlu dicoret atau ditambah oleh Anda, bukan konten final):

| Kelompok | Kandidat (sumber bukti di situs saat ini) |
|---|---|
| Mobile | Flutter, Dart, BLoC, Clean Architecture, Dio, REST API, Firebase (MViCall, MILOV) |
| Backend & Data | SQL Server: stored procedure, view, job, query tuning (Suzuki Finance) |
| Web | React, Node.js, Express (MSIB Dicoding; perlu konfirmasi kedalaman) |
| Automation | Outlook & WhatsApp reporting automation (Suzuki Finance; tool yang dipakai belum diketahui) |
| Cloud & Tooling | Git/GitHub, Google Cloud (Bangkit), Docker (Dicoding; perlu konfirmasi) |

### 2.11 Profil dan tautan (bagian 6)

| Item | Jawaban | Analisis |
|---|---|---|
| GitHub dan URL situs | Kosong | Akun GitHub sudah diketahui dari repository (`rahielhafizh`). URL situs bergantung pada keputusan nama repository yang masih terbuka (lihat roadmap, *Catatan URL situs*). |
| LinkedIn | Masih benar | Tidak perlu diubah. |
| Email publik | Alamat baru | **Berbeda** dengan email yang sekarang tertulis di `index.html:86` dan `:357`. Keduanya harus diganti di Fase 1. |
| CV | Tidak perlu | Diterima. Tombol CV dihapus dari rencana (roadmap 1E); LinkedIn berperan sebagai CV. Catatan: sebagian perekrut lokal meminta CV, tetapi itu bisa dikirim lewat email. |
| Tautan lain | Tidak perlu | Diterima; lihat catatan sertifikat di 2.9. |

### 2.12 Foto dan visual (bagian 7) — ditunda

Karena foto belum tersedia, Fase 1 **tidak boleh** mempertahankan foto stok sebagai pengganti sementara. Usulan:

- Avatar di sidebar **dihapus sementara**; layout sidebar tetap rapi tanpa avatar.
- Thumbnail project **dihapus**; kartu project tetap berfungsi tanpa gambar.
- og-image dan favicon dibuat **berbasis teks/monogram**, jadi tidak perlu foto.
- Saat foto dan visual tersedia, ditambahkan kembali mengikuti pedoman aset di dokumen 03.

---

## 3. Konflik dan celah yang perlu diselesaikan

| # | Isu | Kenapa penting | Yang dibutuhkan |
|---|---|---|---|
| C1 | Jabatan dan pekerjaan di Benemica | Menentukan headline dan entri pengalaman teratas | Jabatan resmi, jenis kerja, 2–3 tanggung jawab, izin menyebut nama perusahaan |
| C2 | Teknologi aplikasi mobile di Suzuki Finance | Menentukan apakah ada bukti Flutter tahun 2026 | Stack Resurvey ALDA dan Simulasi Angsuran |
| C3 | Batasan kerahasiaan Suzuki Finance | Risiko hukum dan etika | Ya/tidak untuk nama sistem, Rapindo, dan angka |
| C4 | Periode freelance → kontrak | Akurasi riwayat | Bulan peralihan |
| C5 | Data Indonesia Satu Tujuh | Bukti Flutter utama | Jabatan, jenis kerja, tautan store bila ada |
| C6 | URL tiga project web | Bukti publik satu-satunya saat ini | URL live dan/atau repository |
| C7 | Bahasa default | Menentukan bahasa Fase 1 | Inggris (disarankan) atau Indonesia |
| C8 | Data sertifikat dan capstone | Section Training tidak bisa ditulis | Nama, tautan, cakupan |
| C9 | Nama repository / URL situs | Canonical, OG, `404.html` | Ganti nama ke `rahielhafizh.github.io` atau tetap |

Fase 1 bisa dimulai tanpa semua jawaban: bagian yang belum terjawab cukup tidak ditampilkan. Namun **C1, C2, C3, dan C7** sebaiknya dijawab dulu karena menentukan headline, Summary, dan bahasa seluruh halaman.

---

## 4. Rekomendasi tambahan (di luar situs)

**Siapkan minimal satu project Flutter publik.** Ini rekomendasi dengan dampak terbesar untuk target peran, dan tidak bisa diselesaikan dengan perbaikan situs saja. Bentuknya bisa:

- Repository open source aplikasi Flutter kecil tetapi rapi (arsitektur jelas, test, README dengan screenshot dan GIF), dengan build web (Flutter Web di GitHub Pages) atau APK di GitHub Releases agar bisa dicoba.
- Idealnya mencerminkan domain yang Anda kuasai, misalnya simulasi cicilan atau absensi, **tanpa** memakai kode, data, atau desain milik perusahaan mana pun.

Situs disiapkan agar project seperti ini bisa ditambahkan dengan mudah (model data di roadmap Fase 2).

---

## 5. Dampak ke roadmap

| Item roadmap | Sebelum | Sesudah |
|---|---|---|
| 1A Positioning | Bergantung pada target peran | Arah ditetapkan: Mobile/Flutter, domain bisnis sebagai nilai tambah. Teks final menunggu C1–C2. |
| 1B Experience | Perbaiki "Present" | Tanggal selesai Sep 2026; tambah entri Benemica (menunggu C1); label Freelance → Contract (C4). |
| 1C Kurasi project | 3–6 project unggulan | Usulan di 2.8; aplikasi mobile di urutan teratas. |
| 1D Foto | Ganti dengan foto asli | **Hapus sementara** avatar dan thumbnail; og-image dan favicon berbasis teks. |
| 1E Profil | GitHub + CV | GitHub `rahielhafizh` + email baru; **tanpa CV**. |
| 1G Skills | Kurasi 15–25 | Berpusat pada Flutter/Dart (usulan di 2.10). |
| Badge "Open to work" (3B) | Jika relevan | **Tidak dipakai.** |
| Dwibahasa | Fase 5, Opsional | **Direkomendasikan**, bersama Fase 2; Fase 1 dalam satu bahasa (C7). |
| ADR-001 (SSG) | Direkomendasikan | **Lebih kuat**: dwibahasa membuat versi vanilla sulit dipelihara. |

## 6. Catatan privasi

Jawaban di `03-kebutuhan-konten.md` dan dokumen ini memuat nama perusahaan saat ini, tanggal mulai, dan lokasi kantor sebelumnya. Jika repository `rahielhafizh/rahielhfz` publik, commit file ini akan membuat informasi tersebut terbaca sebelum Anda memutuskan apa yang tampil di situs. Pilihan:

1. Commit apa adanya, jika semua informasi ini memang akan tampil di situs.
2. Pindahkan jawaban ke file lokal yang diabaikan Git (misalnya `docs/private/`), dan simpan hanya keputusan ringkas di repository.
