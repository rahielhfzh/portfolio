# Panduan Deployment ke GitHub Pages

Situs dibangun oleh GitHub Actions dari folder `content/` dan `src/`, lalu dipublikasikan ke GitHub Pages. Tidak ada file yang perlu diunggah manual.

- Repository: `rahielhfzh/portfolio`
- Alamat: `https://rahielhfzh.github.io/portfolio/`
- Workflow: `.github/workflows/deploy.yml`

---

## Pengaturan awal (sekali saja)

1. Push branch `main` ke repository (`git push -u origin main`).
2. Di GitHub, buka **Settings → Pages**.
3. Pada **Build and deployment → Source**, pilih **GitHub Actions** (bukan "Deploy from a branch").
4. Buka tab **Actions**. Jika workflow _Deploy to GitHub Pages_ belum berjalan, pilih workflow itu lalu klik **Run workflow**.
5. Setelah selesai (1–3 menit), alamat situs tampil di **Settings → Pages** dan di ringkasan workflow.

## Memperbarui situs

Push ke `main` dan workflow akan berjalan otomatis. Jika build gagal (misalnya ada isian salah di `content/`), situs yang sedang tayang tidak berubah; buka log workflow di tab **Actions** untuk melihat pesan kesalahannya.

## Verifikasi setelah deploy

- [ ] Halaman tampil dengan tema gelap dan teks sesuai isi `content/`.
- [ ] Di desktop, sidebar tetap diam saat konten di-scroll dan menu menandai section aktif.
- [ ] Di HP, bar navigasi menempel di atas dan bisa digeser.
- [ ] Kartu project bertautan bisa diklik dan membuka tab baru.
- [ ] `https://rahielhfzh.github.io/portfolio/halaman-tidak-ada` menampilkan halaman 404 yang ber-styling, dan tombol **Back** kembali ke beranda.
- [ ] Pratinjau tautan di [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) menampilkan og-image.

Jika perubahan belum terlihat, lakukan _hard refresh_ (Ctrl+Shift+R).

---

## Mengganti alamat situs

Alamat diatur di `astro.config.mjs`:

| Alamat yang diinginkan                               | `site`                         | `base`       | Langkah tambahan                                            |
| ---------------------------------------------------- | ------------------------------ | ------------ | ----------------------------------------------------------- |
| `https://rahielhfzh.github.io/portfolio/` (saat ini) | `https://rahielhfzh.github.io` | `/portfolio` | Repository `rahielhfzh/portfolio`                           |
| `https://rahielhfzh.github.io/`                      | `https://rahielhfzh.github.io` | `/`          | Ganti nama repository menjadi persis `rahielhfzh.github.io` |
| Domain sendiri, mis. `https://rahielhfz.is-a.dev/`   | `https://rahielhfz.is-a.dev`   | `/`          | Lihat bagian di bawah                                       |

og-image dan semua metadata otomatis mengikuti alamat baru.

## Opsional: subdomain gratis `namaanda.is-a.dev`

[is-a.dev](https://docs.is-a.dev) memberikan subdomain gratis untuk developer, dengan pendaftaran lewat _pull request_ di GitHub. Baca dokumentasi resminya sebelum mendaftar karena aturannya bisa berubah. Lakukan **setelah** situs aktif, karena pengelolanya hanya menyetujui subdomain untuk situs yang sudah berisi konten.

1. Pastikan `domains/namaanda.json` belum ada di [is-a-dev/register](https://github.com/is-a-dev/register/tree/main/domains).
2. Fork repository tersebut, lalu buat `domains/namaanda.json`:
   ```json
   {
     "owner": { "username": "rahielhfzh" },
     "records": { "CNAME": "rahielhfzh.github.io" }
   }
   ```
3. Buka pull request dan isi templatenya, termasuk screenshot situs.
4. Setelah di-merge: **Settings → Pages → Custom domain**, isi `namaanda.is-a.dev`, simpan, lalu centang **Enforce HTTPS** setelah pemeriksaan DNS selesai.
5. Ubah `site` dan `base` di `astro.config.mjs` sesuai tabel di atas, lalu push.

---

## Pemecahan masalah

| Gejala                           | Penyebab & solusi                                                                                          |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Workflow gagal di langkah build  | Buka log di tab **Actions**. Pesan "Isian tidak valid di content/…" menunjukkan file dan field yang salah. |
| Workflow gagal di langkah deploy | Source di **Settings → Pages** belum diubah ke **GitHub Actions**.                                         |
| Situs tampil tanpa styling       | `base` di `astro.config.mjs` tidak sesuai nama repository.                                                 |
| Pratinjau link tanpa gambar      | Cache pratinjau lama; muat ulang lewat LinkedIn Post Inspector.                                            |
| Font berbeda                     | Google Fonts diblokir jaringan; situs otomatis memakai font sistem.                                        |
