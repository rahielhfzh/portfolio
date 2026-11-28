// Konfigurasi build. Isi konten situs TIDAK diatur di sini, tetapi di folder content/.
import { defineConfig } from 'astro/config';
import yaml from '@rollup/plugin-yaml';

export default defineConfig({
  // Alamat situs di GitHub Pages: https://rahielhfzh.github.io/rahielhfz/
  // Jika repository diganti nama menjadi "rahielhfzh.github.io", ubah base menjadi '/'.
  // Jika memakai domain sendiri, ubah site ke domain itu dan base menjadi '/'.
  site: 'https://rahielhfzh.github.io',
  base: '/rahielhfz',

  trailingSlash: 'ignore',
  build: { format: 'directory' },
  vite: {
    // Memungkinkan file .yaml di folder content/ di-import sebagai data
    plugins: [yaml()],
  },
});
