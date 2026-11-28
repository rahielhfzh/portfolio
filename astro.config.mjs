// Konfigurasi build. Isi konten situs TIDAK diatur di sini, tetapi di folder content/.
import { defineConfig } from 'astro/config';
import yaml from '@rollup/plugin-yaml';

export default defineConfig({
  // Alamat situs: https://rahielhfzh.github.io/portfolio/ (repository "rahielhfzh/portfolio").
  // base harus sama dengan nama repository. Untuk alamat root https://rahielhfzh.github.io/,
  // repository harus bernama "rahielhfzh.github.io" dan base diubah menjadi '/'.
  site: 'https://rahielhfzh.github.io',
  base: '/portfolio',

  trailingSlash: 'ignore',
  build: { format: 'directory' },
  vite: {
    // Memungkinkan file .yaml di folder content/ di-import sebagai data
    plugins: [yaml()],
    // Modul native untuk membuat og-image; dijalankan langsung oleh Node saat build
    ssr: { external: ['@resvg/resvg-js'] },
  },
});
