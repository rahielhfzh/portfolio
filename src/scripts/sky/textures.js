// Noise textures for both skies. They are computed once at build time and
// shipped as small WebP files (see src/pages/sky/[name].webp.ts), so the
// browser never spends time on noise maths.
import { TAU, fbm, mix, ramp, rng, smooth } from "./math.js";

function image(w, h, channels, pixel) {
  const data = new Uint8Array(w * h * channels);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) data.set(pixel(x, y), (y * w + x) * channels);
  return { w, h, channels, data };
}

const nebula = () =>
  image(300, 300, 4, (px, py) => {
    const x = px / 70;
    const y = py / 70;
    const wx = fbm(x + 3, y + 8, 0.5, 3);
    const wy = fbm(x + 11, y + 2, 0.5, 3);
    const d = fbm(x + wx * 2.6, y + wy * 2.6, 0.5, 5);
    const tone = fbm(x * 0.6 + 20, y * 0.6 + 5, 0.5, 2);
    const edge =
      smooth(0, 0.16, px / 300) *
      smooth(0, 0.16, 1 - px / 300) *
      smooth(0, 0.12, py / 300) *
      smooth(0, 0.12, 1 - py / 300);
    const c = ramp(
      [
        [0.3, [64, 150, 142]],
        [0.48, [72, 92, 178]],
        [0.62, [142, 92, 164]],
        [0.75, [206, 130, 120]],
      ],
      tone + (d - 0.5) * 0.5,
    );
    const a = Math.pow(smooth(0.44, 0.82, d), 1.3) * 0.36 * edge;
    return [c[0], c[1], c[2], a * 255];
  });

// White crowns, peach undersides lit by the low sun.
const cloud = (seed) => () => {
  const w = 320;
  const h = 148;
  const r = rng(seed);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9;
    const size = (0.16 + 0.2 * Math.sin(t * Math.PI)) * (0.75 + r() * 0.5);
    return [0.14 + t * 0.72, 0.68 - size * 0.85, size];
  });
  return image(w, h, 4, (px, py) => {
    const x = px / w;
    const y = py / h;
    let d = 0;
    puffs.forEach(([cx, cy, s]) => {
      const q = Math.hypot((x - cx) * 2.16, y - cy) / (s * 1.35);
      d = Math.max(d, 1 - q);
    });
    const n = fbm(px / 34 + seed, py / 26, 0.5, 5);
    const body = d * 1.5 + (n - 0.5) * 1.15;
    const a =
      smooth(0.08, 0.6, body) *
      (1 - smooth(0.62, 0.86, y + (n - 0.5) * 0.2)) *
      smooth(0, 0.08, x) *
      smooth(0, 0.08, 1 - x) *
      smooth(0, 0.08, y);
    const shade = smooth(0.3, 0.8, y + (0.5 - n) * 0.45);
    return [mix(255, 250, shade), mix(255, 222, shade), mix(255, 204, shade), a * 245];
  });
};

export const TEXTURES = {
  nebula,
  "cloud-0": cloud(11),
  "cloud-1": cloud(27),
  "cloud-2": cloud(43),
};
