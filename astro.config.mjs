// Konfigurasi build. Isi konten situs TIDAK diatur di sini, tetapi di folder content/.
import { defineConfig } from 'astro/config';
import yaml from '@rollup/plugin-yaml';

export default defineConfig({
  // Alamat situs: https://rahielhfzh.github.io/
  // Syarat: repository GitHub bernama persis "rahielhfzh.github.io".
  // Jika repository bernama lain (mis. "portfolio"), situs tayang di
  // https://rahielhfzh.github.io/portfolio/ dan base harus diubah menjadi '/portfolio'.
  site: 'https://rahielhfzh.github.io',
  base: '/',

  trailingSlash: 'ignore',
  build: { format: 'directory' },
  vite: {
    // Memungkinkan file .yaml di folder content/ di-import sebagai data
    plugins: [yaml()],
    // Modul native untuk membuat og-image; dijalankan langsung oleh Node saat build
    ssr: { external: ['@resvg/resvg-js'] },
  },
});
