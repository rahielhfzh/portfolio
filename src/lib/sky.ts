/**
 * Langit statis untuk Atmosphere (GSM v1.2, Immersive).
 * Semua posisi dihitung saat build dengan seed tetap, jadi sama di setiap kunjungan.
 */

export interface Star {
  x: number;
  y: number;
  r: number;
  o: number;
}

/** Generator acak deterministik (mulberry32). */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round = (n: number, d = 1) => +n.toFixed(d);

interface LayerSpec {
  count: number;
  r: [number, number];
  o: [number, number];
  /** Porsi bintang yang terkumpul di pita galaksi (0–1). */
  band?: number;
}

/**
 * Kanvas langit (viewBox) berbentuk persegi agar bisa diputar perlahan tanpa tepi terlihat.
 * Pusat kanvas = pusat layar; pusat galaksi berada di sini (kolom kosong antara dua kolom).
 */
export const SKY = { w: 1600, h: 1600 };

// Pita galaksi: diagonal dari kiri bawah ke kanan atas, melewati pusat kanvas (800, 800)
export const BAND = { x0: 0, y0: 1180, x1: 1600, y1: 420, spread: 100 };

export function gaussian(rand: () => number) {
  // Box–Muller
  const u = Math.max(rand(), 1e-9);
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function makeLayer(seed: number, spec: LayerSpec, w = SKY.w, h = SKY.h): Star[] {
  const rand = rng(seed);
  const dx = BAND.x1 - BAND.x0;
  const dy = BAND.y1 - BAND.y0;
  const len = Math.hypot(dx, dy);
  return Array.from({ length: spec.count }, () => {
    let x: number;
    let y: number;
    if (spec.band && rand() < spec.band) {
      const t = rand();
      const off = gaussian(rand) * BAND.spread;
      x = BAND.x0 + dx * t + (-dy / len) * off;
      y = BAND.y0 + dy * t + (dx / len) * off;
    } else {
      x = rand() * w;
      y = rand() * h;
    }
    return {
      x: round(Math.min(Math.max(x, 0), w)),
      y: round(Math.min(Math.max(y, 0), h)),
      r: round(spec.r[0] + rand() * (spec.r[1] - spec.r[0]), 2),
      o: round(spec.o[0] + rand() * (spec.o[1] - spec.o[0]), 2),
    };
  });
}

/** Sudut pita galaksi (derajat) untuk kabut pita. */
export const BAND_ANGLE = round((Math.atan2(BAND.y1 - BAND.y0, BAND.x1 - BAND.x0) * 180) / Math.PI, 2);
export const BAND_CENTER = { x: (BAND.x0 + BAND.x1) / 2, y: (BAND.y0 + BAND.y1) / 2, len: Math.hypot(BAND.x1 - BAND.x0, BAND.y1 - BAND.y0) };
