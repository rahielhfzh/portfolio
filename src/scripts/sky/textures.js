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

// A planet surface as an equirectangular map: x is longitude, y is latitude.
function sphere(surface, w = 384) {
  const h = w / 2;
  return image(w, h, 3, (i, j) => {
    const lat = (j / (h - 1) - 0.5) * Math.PI;
    const lon = (i / w) * TAU;
    const cy = Math.cos(lat);
    return surface(cy * Math.cos(lon), Math.sin(lat), cy * Math.sin(lon));
  });
}

const giant = () =>
  sphere((x, y, z) => {
    const wob = fbm(x * 2.4, y * 5, z * 2.4, 3) - 0.5;
    const band = 0.5 + 0.5 * Math.sin((y + wob * 0.16) * 19);
    const fine = fbm(x * 3, y * 22, z * 3, 3);
    return ramp(
      [
        [0, [84, 98, 128]],
        [0.4, [140, 150, 160]],
        [0.7, [206, 190, 164]],
        [1, [232, 216, 188]],
      ],
      band * 0.65 + fine * 0.4,
    );
  });

const world = () =>
  sphere((x, y, z) => {
    const h = fbm(x * 1.9 + 4, y * 1.9, z * 1.9, 5);
    const cloud = smooth(0.52, 0.7, fbm(x * 2.6, y * 4.2 + 9, z * 2.6, 4));
    const ice = smooth(0.8, 0.92, Math.abs(y) + (h - 0.5) * 0.3);
    const land = ramp(
      [
        [0, [20, 58, 92]],
        [0.49, [32, 96, 124]],
        [0.52, [74, 112, 92]],
        [0.6, [104, 112, 88]],
        [0.75, [150, 140, 122]],
      ],
      h,
    );
    const white = Math.max(cloud * 0.85, ice);
    return land.map((c) => mix(c, 236, white));
  });

const ice = () =>
  sphere((x, y, z) => {
    const n = fbm(x * 2, y * 2, z * 2, 5);
    const crack = 1 - smooth(0, 0.05, Math.abs(fbm(x * 3 + 7, y * 3, z * 3, 3) - 0.5));
    return ramp(
      [
        [0.2, [84, 80, 132]],
        [0.5, [138, 140, 186]],
        [0.8, [206, 210, 232]],
      ],
      n + crack * 0.18,
    );
  });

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

// Black hole disk brightness: 256 angles by 24 radii, as grey levels.
const disk = () =>
  image(256, 24, 3, (a, r) => {
    const t = (a / 256) * TAU;
    const v = 255 * smooth(0.25, 0.8, fbm(Math.cos(t) * 2.2 + 9, Math.sin(t) * 2.2 + 9, r * 0.75, 4));
    return [v, v, v];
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
  giant,
  world,
  ice,
  nebula,
  disk,
  "cloud-0": cloud(11),
  "cloud-1": cloud(27),
  "cloud-2": cloud(43),
};
