# Dokumentasi Pengembangan

Folder ini mencatat hasil evaluasi website portofolio dan rencana pengembangannya.

**Status (28 November 2026):** Fase 0, 1, dan 2 selesai; belum di-deploy. Konten situs sekarang ada di folder `content/` (lihat README utama). Rinciannya ada di bagian *Status Fase 2* dan *Status Fase 1* di [02-roadmap-pengembangan.md](02-roadmap-pengembangan.md). Temuan di dokumen 01 menggambarkan kondisi **sebelum** Fase 1, termasuk rujukan baris `index.html` yang kini sudah tidak ada.

| Dokumen | Isi |
|---|---|
| [01-evaluasi-project.md](01-evaluasi-project.md) | Audit kondisi saat ini: struktur, konten, UI/UX, navigasi, responsivitas, aksesibilitas, performa, SEO, keamanan, deployment. Setiap temuan merujuk ke file dan baris terkait. |
| [02-roadmap-pengembangan.md](02-roadmap-pengembangan.md) | Roadmap bertahap (Fase 0–5) dengan tujuan, ruang lingkup, kebutuhan, hasil yang diharapkan, serta klasifikasi **Wajib / Direkomendasikan / Opsional**. Termasuk keputusan arsitektur dan model data konten. |
| [03-kebutuhan-konten.md](03-kebutuhan-konten.md) | Daftar data yang harus dikonfirmasi pemilik portofolio sebelum konten ditulis ulang, plus pedoman foto, visual, dan tautan. Tidak ada informasi yang dikarang. |
| [04-analisis-keputusan-konten.md](04-analisis-keputusan-konten.md) | Analisis jawaban kuesioner: arti tiap keputusan, konflik dan celah yang tersisa (C1–C9), usulan kurasi project dan skills, serta dampaknya ke roadmap. |

## Ringkasan singkat

- **Masalah terbesar ada di konten, bukan di kode.** Positioning situs (judul, tagline, About, meta SEO, JSON-LD) masih berpusat pada industri leasing/multifinance, pengalaman di PT Suzuki Finance Indonesia masih tertulis *Present*, semua gambar memakai satu foto stok yang tidak relevan, dan tidak ada satu pun tautan aplikasi atau repository.
- **Fondasi teknis cukup sehat** untuk situs satu halaman: HTML semantik, CSS ringan dengan design tokens, JS tanpa dependency, dukungan *reduced motion*. Kekurangannya: placeholder `USERNAME` di metadata, kontras teks sekunder di bawah standar WCAG AA, tidak ada navigasi di layar < 1024px, dan konten yang sama ditulis di tiga tempat.
- **Urutan yang disarankan:** rapikan fondasi dan kumpulkan data (Fase 0) → perbaiki konten dan masalah kritis di stack saat ini lalu deploy (Fase 1) → pindahkan konten ke data terstruktur dengan static site generator (Fase 2) → bangun identitas visual dan halaman studi kasus (Fase 3) → otomatisasi kualitas (Fase 4) → fitur opsional (Fase 5).

## Batasan analisis

- Analisis didasarkan pada pembacaan seluruh kode sumber (`index.html`, `404.html`, `assets/css/style.css`, `assets/js/main.js`, aset gambar, README, panduan deployment). Pengujian visual di browser dan audit Lighthouse belum dijalankan; keduanya dijadwalkan sebagai bagian dari Fase 1.
- Seluruh konten saat ini diperlakukan sebagai **belum terverifikasi**, karena sebagian besar masih berupa data dummy.
