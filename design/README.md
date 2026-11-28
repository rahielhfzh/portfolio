# Sumber aset visual

File HTML di folder ini adalah sumber gambar yang dirender menjadi PNG di `public/images/`. Folder ini tidak dipakai oleh situs secara langsung.

| Sumber | Hasil | Ukuran |
|---|---|---|
| `og-image.html` | `public/images/og-image.png` | 1200×630 |
| `icon.html?size=180` | `public/images/apple-touch-icon.png` | 180×180 |
| `icon.html?size=32` | `public/images/favicon.png` | 32×32 |

`public/images/favicon.svg` dipakai langsung oleh browser; desain monogramnya sama dengan `icon.html`. Jika mengubah salah satu, samakan yang lain.

## Render ulang (Windows, Git Bash, Chrome terpasang)

Jalankan dari root project:

```bash
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"; M=$(cygpath -m "$PWD")
r() { MSYS_NO_PATHCONV=1 "$CH" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=5000 \
  --force-device-scale-factor=1 --window-size=$1 --screenshot="$M/public/images/$2" "file:///$M/design/$3"; }
r 1200,630 og-image.png og-image.html
r 180,180 apple-touch-icon.png "icon.html?size=180"
r 32,32 favicon.png "icon.html?size=32"
```

Font Inter dimuat dari Google Fonts, jadi perlu koneksi internet saat merender.
