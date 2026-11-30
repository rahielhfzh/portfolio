/**
 * Gambar galaksi (GSM v1.6, Observatory+) dibuat saat build: pita Bima Sakti dengan kabut
 * bercahaya, jalur debu gelap, inti terang, semburat verdigris, dan ribuan bintang mikro.
 * Latar transparan; kecerahan akhirnya diatur CSS (--atmos-galaxy) agar kontras teks terjaga.
 * Tidak perlu diedit: ubah konstanta di bawah lalu build ulang.
 */
import { Resvg } from '@resvg/resvg-js';
import sharp from 'sharp';
import type { APIRoute } from 'astro';
import { rng, gaussian, SKY, BAND } from '../lib/sky';

const S = SKY.w; // kanvas persegi 1600
const C = S / 2; // pusat kanvas = pusat layar
const ANGLE = (Math.atan2(BAND.y1 - BAND.y0, BAND.x1 - BAND.x0) * 180) / Math.PI;
const OUT = 1600; // resolusi gambar (px)

function microStars(): string {
  // Bintang mikro terkumpul di pita (bingkai horizontal, sebelum diputar ke sudut pita)
  const rand = rng(1600);
  let out = '';
  for (let i = 0; i < 3400; i++) {
    const x = -300 + rand() * (S + 600);
    const y = C + gaussian(rand) * (rand() < 0.7 ? 60 : 140);
    const r = 0.45 + rand() * 0.75;
    const o = 0.35 + rand() * 0.6;
    out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" opacity="${o.toFixed(2)}"/>`;
  }
  return out;
}

function galaxySvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <defs>
    <linearGradient id="bandAlpha" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#fff" stop-opacity="1"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <filter id="nebula" filterUnits="userSpaceOnUse" x="-400" y="0" width="${S + 800}" height="${S}">
      <feTurbulence type="fractalNoise" baseFrequency="0.0034 0.014" numOctaves="5" seed="11" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.93  0 0 0 0 0.92  0 0 0 0 0.89  0 0 0 2.8 -1.15" result="cloud"/>
      <feComposite in="cloud" in2="SourceGraphic" operator="in"/>
      <feGaussianBlur stdDeviation="2"/>
    </filter>
    <filter id="dust" filterUnits="userSpaceOnUse" x="-400" y="0" width="${S + 800}" height="${S}">
      <feTurbulence type="fractalNoise" baseFrequency="0.006 0.03" numOctaves="3" seed="23" result="noise"/>
      <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0.06  0 0 0 0 0.075  0 0 0 0 0.08  0 0 0 3.4 -1.2" result="lane"/>
      <feComposite in="lane" in2="SourceGraphic" operator="in"/>
      <feGaussianBlur stdDeviation="3"/>
    </filter>
    <filter id="soft60"><feGaussianBlur stdDeviation="60"/></filter>
    <filter id="soft30"><feGaussianBlur stdDeviation="30"/></filter>
    <filter id="soft12"><feGaussianBlur stdDeviation="12"/></filter>
  </defs>
  <g transform="rotate(${ANGLE.toFixed(2)} ${C} ${C})">
    <!-- Cahaya pita yang lebar -->
    <ellipse cx="${C}" cy="${C}" rx="1150" ry="170" fill="#ece9e2" opacity="0.28" filter="url(#soft60)"/>
    <!-- Kabut bertekstur -->
    <rect x="-400" y="${C - 220}" width="${S + 800}" height="440" fill="url(#bandAlpha)" filter="url(#nebula)" opacity="0.85"/>
    <!-- Semburat verdigris di sekitar inti -->
    <ellipse cx="${C - 30}" cy="${C}" rx="420" ry="120" fill="#8ec3b5" opacity="0.35" filter="url(#soft60)"/>
    <!-- Inti galaksi (berada di pusat layar) -->
    <ellipse cx="${C - 30}" cy="${C}" rx="150" ry="70" fill="#f4f1ea" opacity="0.8" filter="url(#soft30)"/>
    <ellipse cx="${C - 30}" cy="${C}" rx="55" ry="26" fill="#ffffff" opacity="0.9" filter="url(#soft12)"/>
    <!-- Bintang mikro -->
    <g fill="#ffffff">${microStars()}</g>
    <!-- Jalur debu gelap sedikit di atas garis tengah pita -->
    <rect x="-400" y="${C - 80}" width="${S + 800}" height="120" fill="url(#bandAlpha)" filter="url(#dust)"/>
    <rect x="-400" y="${C - 80}" width="${S + 800}" height="120" fill="url(#bandAlpha)" filter="url(#dust)" opacity="0.7"/>
  </g>
</svg>`;
}

export const GET: APIRoute = async () => {
  const png = new Resvg(galaxySvg(), { fitTo: { mode: 'width', value: OUT } }).render().asPng();
  const webp = await sharp(png).webp({ quality: 72, alphaQuality: 80, effort: 6 }).toBuffer();
  return new Response(new Uint8Array(webp), { headers: { 'Content-Type': 'image/webp' } });
};
