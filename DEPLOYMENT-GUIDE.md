# Panduan Deployment ke GitHub Pages

Panduan ini membawa website dari file ZIP hingga dapat diakses publik di `https://username.github.io`, gratis, tanpa instalasi atau proses build.

> Di seluruh panduan ini, ganti `username` dengan username GitHub Anda yang sebenarnya.

> **Konfigurasi situs ini saat ini:** repository `rahielhfzh/rahielhfz`, sehingga GitHub Pages menayangkannya sebagai *project site* di `https://rahielhfzh.github.io/rahielhfz/`. Metadata di `index.html` dan `<base href="/rahielhfz/">` di `404.html` sudah disesuaikan, jadi Langkah 1 tidak perlu dilakukan lagi. Panduan di bawah ditulis untuk situs root (`username.github.io`); untuk project site, cukup ikuti Langkah 4 dan 5 di repository `rahielhfz`. Lihat bagian *Alamat situs* di README untuk mengubah alamat.

---

## Prasyarat

- Akun GitHub (gratis), daftar di https://github.com/signup
- File `portfolio-website.zip` sudah diekstrak

---

## Langkah 1: Siapkan file

1. Ekstrak `portfolio-website.zip`.
2. Pastikan alamat situs di `index.html` dan `404.html` sesuai alamat GitHub Pages Anda (lihat bagian *Alamat situs* di README).
3. Simpan file.

## Langkah 2: Buat repository `username.github.io`

1. Login ke GitHub, klik tombol **+** di kanan atas, lalu pilih **New repository**.
2. Di kolom **Repository name**, isi persis **`username.github.io`**. Contoh: jika username Anda `rahielhfz`, nama repository-nya `rahielhfz.github.io`.
   - Nama harus sama persis dengan username dan memakai huruf kecil. Nama inilah yang membuat situs tersedia di root `https://username.github.io`.
3. Pilih **Public**. GitHub Pages gratis memerlukan repository publik.
4. Jangan centang *Add a README file*, karena README sudah tersedia di ZIP.
5. Klik **Create repository**.

## Langkah 3: Unggah file ke root repository

### Opsi A: lewat browser (paling mudah)

1. Di halaman repository yang baru dibuat, klik link **uploading an existing file**.
2. Buka folder hasil ekstrak, **pilih semua isinya** (bukan folder `portfolio-website`-nya), lalu seret ke halaman GitHub. Isi yang dimaksud:
   - `index.html`, `404.html`, `robots.txt`, `README.md`, `DEPLOYMENT-GUIDE.md`
   - folder `assets/`
3. Pastikan `index.html` berada **langsung di root** repository, bukan di dalam subfolder.
4. File `.nojekyll` tersembunyi di sebagian besar sistem operasi dan bisa tertinggal saat drag-and-drop. File ini **opsional**, karena situs tetap berjalan tanpanya. Jika ingin menambahkannya, klik **Add file → Create new file**, beri nama `.nojekyll`, biarkan isinya kosong, lalu commit.
5. Tulis pesan commit, misalnya `Initial portfolio`, lalu klik **Commit changes**.

### Opsi B: lewat Git (command line)

```bash
cd portfolio-website
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/username/username.github.io.git
git push -u origin main
```

Struktur repository yang benar terlihat seperti ini:

```
username.github.io/
├── index.html      ← harus di root
├── 404.html
├── robots.txt
├── .nojekyll
├── README.md
├── DEPLOYMENT-GUIDE.md
└── assets/
```

## Langkah 4: Aktifkan GitHub Pages (Settings → Pages)

1. Di repository, buka tab **Settings**.
2. Di menu kiri, klik **Pages**.
3. Pada **Build and deployment → Source**, pilih **Deploy from a branch**.
4. Pada **Branch**, pilih **`main`** dan folder **`/ (root)`**, lalu klik **Save**.
5. Tunggu 1–5 menit. Progres deployment bisa dipantau di tab **Actions** (workflow *pages build and deployment*).
6. Setelah selesai, halaman **Settings → Pages** menampilkan pesan *"Your site is live at https://username.github.io/"*.

> Untuk repository bernama `username.github.io`, GitHub sering mengaktifkan Pages secara otomatis. Tetap periksa pengaturan di atas.

## Langkah 5: Verifikasi

Buka `https://username.github.io`, lalu periksa:

- [ ] Halaman tampil dengan tema gelap, dan foto profil serta thumbnail proyek muncul.
- [ ] Di desktop, sidebar kiri tetap diam saat konten kanan di-scroll.
- [ ] Klik menu navigasi: halaman scroll halus ke section terkait dan garis indikator memanjang.
- [ ] Gerakkan mouse: muncul efek cahaya (spotlight) mengikuti kursor.
- [ ] Hover pada card: card menyala dan card lain meredup.
- [ ] Buka `https://username.github.io/halaman-tidak-ada`: halaman 404 tampil dengan styling, dan tombol **Back to home** kembali ke beranda.
- [ ] Buka di HP: tampilan bertumpuk, dan judul section menempel di atas saat di-scroll.

Jika perubahan belum terlihat, lakukan *hard refresh* (Ctrl+Shift+R atau Cmd+Shift+R), karena GitHub Pages memakai cache beberapa menit.

## Memperbarui website

Edit file di repository, baik langsung di GitHub (ikon pensil) maupun melalui `git push`. GitHub Pages otomatis men-deploy ulang dalam 1–5 menit.

---

## Opsional: subdomain gratis `namaanda.is-a.dev`

[is-a.dev](https://docs.is-a.dev) adalah layanan open source yang memberikan subdomain gratis untuk developer, dengan pendaftaran melalui *pull request* di GitHub. Per pengecekan November 2026, layanan ini masih aktif dan mendukung GitHub Pages. Aturan mereka bisa berubah, jadi baca dokumentasi resminya sebelum mendaftar.

> Lakukan bagian ini **setelah** situs Anda aktif di `https://username.github.io`. Pengelola is-a.dev hanya menyetujui subdomain yang mengarah ke website yang benar-benar berisi konten, dan template PR mereka meminta screenshot situs Anda.

### 1. Cek ketersediaan nama
Pastikan file `domains/namaanda.json` belum ada di repository [is-a-dev/register](https://github.com/is-a-dev/register/tree/main/domains), dan belum ada PR terbuka untuk nama yang sama. Nama harus terdiri dari huruf kecil, angka, dan tanda hubung.

### 2. Fork dan buat file domain
1. Buka https://github.com/is-a-dev/register, lalu klik **Fork**.
2. Di hasil fork, buat file baru **`domains/namaanda.json`** dengan isi:

```json
{
  "owner": {
    "username": "username-github-anda"
  },
  "records": {
    "CNAME": "username.github.io"
  }
}
```

3. Commit, lalu buka **Pull Request** ke repository `is-a-dev/register`. Isi template PR dengan lengkap, termasuk screenshot situs Anda.
4. Tunggu review dan merge. Lama prosesnya bervariasi; pantau notifikasi di PR Anda. Jika DNS belum aktif 48 jam setelah merge, buka issue di repository mereka.

### 3. Sambungkan ke GitHub Pages (setelah PR di-merge)
1. Di repository `username.github.io`, buka **Settings → Pages → Custom domain**.
2. Isi `namaanda.is-a.dev`, lalu klik **Save**. GitHub otomatis membuat file `CNAME` di repository.
3. Tunggu pemeriksaan DNS selesai, lalu centang **Enforce HTTPS**. Opsi ini bisa baru tersedia setelah beberapa menit hingga beberapa jam.
4. *(Opsional, disarankan)* Verifikasi domain di **Settings akun GitHub → Pages → Add a domain** untuk mencegah pengambilalihan domain. GitHub akan meminta sebuah TXT record; tambahkan record tersebut melalui PR baru ke is-a.dev sesuai [panduan GitHub Pages mereka](https://docs.is-a.dev/guides/github-pages/).

### 4. Perbarui metadata
Di `index.html`, ganti semua `https://username.github.io/` menjadi `https://namaanda.is-a.dev/` (pada `canonical`, `og:url`, `og:image`, dan `twitter:image`), lalu commit.

---

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| Halaman 404 di `https://username.github.io` | Nama repository tidak persis `username.github.io`, `index.html` tidak di root, atau Pages belum diaktifkan (Langkah 4). |
| Situs tampil tanpa styling atau gambar | Folder `assets/` tidak ikut terunggah atau struktur foldernya berubah. Bandingkan dengan struktur di Langkah 3. Perhatikan juga huruf besar/kecil nama file, karena GitHub Pages *case-sensitive*. |
| Halaman 404 tampil tanpa styling | Situs di-deploy sebagai *project site* (`username.github.io/nama-repo/`). Ubah `<base href="/">` di `404.html` menjadi `<base href="/nama-repo/">`. |
| Perubahan tidak muncul | Tunggu deployment di tab **Actions** selesai, lalu lakukan *hard refresh*. |
| Font berbeda | Google Fonts diblokir jaringan. Situs otomatis memakai font sistem, dan ini tidak memengaruhi fungsi. |
| Pratinjau link di LinkedIn/WhatsApp tanpa gambar | URL `og:image` tidak sesuai alamat situs, atau cache pratinjau lama. Gunakan [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/) untuk memuat ulang. |
