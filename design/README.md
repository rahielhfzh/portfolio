# Sumber ikon

`icon.html` adalah sumber `public/images/apple-touch-icon.png` (180×180) dan `public/images/favicon.png` (32×32). `public/images/favicon.svg` dipakai langsung oleh browser dan memakai desain monogram yang sama.

Gambar pratinjau tautan (og-image) **tidak** ada di sini: gambar itu dibuat otomatis saat build oleh `src/pages/og-image.png.ts` dari `name`, `headline`, dan `tagline` di `content/profile.yaml`.

## Render ulang ikon (Windows, Git Bash, Chrome terpasang)

Jalankan dari root project:

```bash
CH="/c/Program Files/Google/Chrome/Application/chrome.exe"; M=$(cygpath -m "$PWD")
r() { MSYS_NO_PATHCONV=1 "$CH" --headless=new --disable-gpu --hide-scrollbars --virtual-time-budget=5000 \
  --force-device-scale-factor=1 --default-background-color=00000000 --window-size=$1 --screenshot="$M/public/images/$2" "file:///$M/design/$3"; }
r 180,180 apple-touch-icon.png "icon.html?size=180"
r 32,32 favicon.png "icon.html?size=32"
```
