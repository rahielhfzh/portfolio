// Pure maths shared by the browser scenes and the build-time textures.

export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
export const mix = (a, b, t) => a + (b - a) * t;

export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);

export function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PERM = new Uint8Array(512);
const VAL = new Float32Array(256);

{
  const r = rng(7);
  const p = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = (r() * (i + 1)) | 0;
    [p[i], p[j]] = [p[j], p[i]];
  }

  for (let i = 0; i < 512; i++) PERM[i] = p[i & 255];
  for (let i = 0; i < 256; i++) VAL[i] = r();
}

export function noise(x, y, z = 0) {
  const xf = Math.floor(x);
  const yf = Math.floor(y);
  const zf = Math.floor(z);
  let u = x - xf;
  let v = y - yf;
  let w = z - zf;

  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  w = w * w * (3 - 2 * w);

  const X = xf & 255;
  const Y = yf & 255;
  const Z = zf & 255;
  const at = (i, j, k) =>
    VAL[PERM[PERM[PERM[(X + i) & 255] + ((Y + j) & 255)] + ((Z + k) & 255)]];

  const a = mix(
    mix(at(0, 0, 0), at(1, 0, 0), u),
    mix(at(0, 1, 0), at(1, 1, 0), u),
    v,
  );
  if (w === 0) return a;

  const b = mix(
    mix(at(0, 0, 1), at(1, 0, 1), u),
    mix(at(0, 1, 1), at(1, 1, 1), u),
    v,
  );
  return mix(a, b, w);
}

export function fbm(x, y, z = 0, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x, y, z);
    total += amp;
    amp *= 0.5;
    x = x * 2.03 + 17.1;
    y = y * 2.03 + 9.7;
    z = z * 2.03 + 3.3;
  }

  return sum / total;
}

export function ramp(stops, v) {
  for (let i = 1; i < stops.length; i++) {
    if (v <= stops[i][0] || i === stops.length - 1) {
      const [a, ca] = stops[i - 1];
      const [b, cb] = stops[i];
      const t = clamp((v - a) / (b - a));
      return [mix(ca[0], cb[0], t), mix(ca[1], cb[1], t), mix(ca[2], cb[2], t)];
    }
  }
  return stops[0][1];
}

// Motion helpers. Every loop below is a pure function of the scene clock, so
// the end of one cycle is exactly the start of the next: nothing resets.
// 0 → 1 → 0 over `period` seconds, easing in and out at both ends.
export const breathe = (t, period, phase = 0) =>
  0.5 - 0.5 * Math.cos(((t + phase) / period) * TAU);

// A soft bell 0 → 1 → 0 while 0 ≤ k ≤ 1, zero elsewhere.
export const bell = (k) =>
  k <= 0 || k >= 1 ? 0 : Math.pow(Math.sin(Math.PI * k), 2);

// Repeating timetable: in every `period` the object is out for `len` seconds
// starting at `start`. Returns progress k (0..1) and the cycle number, or null
// while it waits off screen. Objects that share a period never overlap.
export function cycle(t, period, start, len) {
  const u = t - start;
  const n = Math.floor(u / period);
  const k = (u - n * period) / len;
  return k < 1 ? { k, n } : null;
}

// Stable pseudo-random 0..1 per cycle, for small per-pass variations.
export const hash = (n) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// Edge fade: in over the first `a`, out over the last `b` of a pass.
export const edges = (k, a, b = a) =>
  smooth(0, a, k) * (1 - smooth(1 - b, 1, k));

// General 16, periodic breeze shared by both skies: every GUST seconds the
// wind rises in 0.4 s and settles over 2.5 s. Pure functions of the clock.
export const GUST = 8;

export const gust = (t) => {
  const k = ((t % GUST) + GUST) % GUST;
  return smooth(0, 0.4, k) * (1 - smooth(0.4, 2.9, k));
};

// Integral of gust(t): extra distance travelled by anything the wind pushes,
// so pushed objects stay a pure function of the clock (no stored velocity).
const GUST_N = 320;

const GUST_SUM = (() => {
  const a = new Float32Array(GUST_N + 1);
  const step = GUST / GUST_N;
  for (let i = 1; i <= GUST_N; i++)
    a[i] = a[i - 1] + ((gust((i - 1) * step) + gust(i * step)) / 2) * step;
  return a;
})();

export const gustTravel = (t) => {
  const n = Math.floor(t / GUST);
  const k = ((t - n * GUST) / GUST) * GUST_N;
  const i = Math.min(GUST_N - 1, k | 0);
  return (
    n * GUST_SUM[GUST_N] +
    GUST_SUM[i] +
    (GUST_SUM[i + 1] - GUST_SUM[i]) * (k - i)
  );
};

// Damped spring kicked at each gust onset: dips, overshoots and settles.
export const gustKick = (t) => {
  const k = ((t % GUST) + GUST) % GUST;
  return Math.exp(-k * 2.2) * Math.sin(k * TAU * 0.9) * smooth(0, 0.15, k);
};

// The breeze travels across the screen from left to right: a point at x
// feels each gust GUST_LAG seconds after the left edge does. Pass the result
// to gust(), gustTravel() or gustKick() in place of the scene clock.
export const GUST_LAG = 1.4;
export const gustLag = (t, x, W) => t - clamp(x / W, -0.3, 1.3) * GUST_LAG;
