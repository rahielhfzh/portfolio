// Shared drawing tools for the two skies: seeded noise, sprites and planets.
// Everything heavy is painted once into a small canvas and reused every frame.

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
  const at = (i, j, k) => VAL[PERM[PERM[PERM[(X + i) & 255] + ((Y + j) & 255)] + ((Z + k) & 255)]];
  const a = mix(mix(at(0, 0, 0), at(1, 0, 0), u), mix(at(0, 1, 0), at(1, 1, 0), u), v);
  if (w === 0) return a;
  const b = mix(mix(at(0, 0, 1), at(1, 0, 1), u), mix(at(0, 1, 1), at(1, 1, 1), u), v);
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

export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

// Paints at 2x so sprites stay crisp on dense screens.
export function sprite(w, h, paint) {
  const c = makeCanvas(w * 2, h * 2);
  const g = c.getContext("2d");
  g.scale(2, 2);
  paint(g);
  return c;
}

export function glow(rgb, stops) {
  return sprite(128, 128, (g) => {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(([at, a]) => grad.addColorStop(at, `rgba(${rgb},${a})`));
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
  });
}

export function drawAt(g, img, x, y, w, h = w, angle = 0) {
  if (!angle) {
    g.drawImage(img, x - w / 2, y - h / 2, w, h);
    return;
  }
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.drawImage(img, -w / 2, -h / 2, w, h);
  g.restore();
}

// Runs a row-by-row job in short slices so it never becomes a long task.
// Jobs are queued: only one is painting at any time.
let queue = Promise.resolve();

export function rows(count, paintRow) {
  const job = () =>
    new Promise((done) => {
      let y = 0;
      const step = () => {
        const end = performance.now() + 6;
        while (y < count && performance.now() < end) paintRow(y++);
        if (y < count) setTimeout(step, 0);
        else done();
      };
      setTimeout(step, 0);
    });
  queue = queue.then(job);
  return queue;
}

// pixel(x, y) returns [r, g, b, a] (0-255).
export async function paintPixels(w, h, pixel) {
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  const img = g.createImageData(w, h);
  await rows(h, (y) => {
    for (let x = 0; x < w; x++) img.data.set(pixel(x, y), (y * w + x) * 4);
  });
  g.putImageData(img, 0, 0);
  return c;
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

// A lit sphere whose surface really turns: each pixel keeps its latitude,
// longitude and light, and only the longitude offset changes per repaint.
export async function makePlanet({
  size,
  tw = 384,
  tilt,
  surface,
  rim,
  light = [-0.62, -0.48, 0.62],
}) {
  const TW = Math.round(tw / 2) * 2;
  const TH = TW / 2;
  const tex = new Uint8ClampedArray(TW * TH * 3);
  await rows(TH, (j) => {
    const lat = (j / (TH - 1) - 0.5) * Math.PI;
    const cy = Math.cos(lat);
    for (let i = 0; i < TW; i++) {
      const lon = (i / TW) * TAU;
      const c = surface(cy * Math.cos(lon), Math.sin(lat), cy * Math.sin(lon));
      tex.set(c, (j * TW + i) * 3);
    }
  });

  const canvas = makeCanvas(size, size);
  const g = canvas.getContext("2d");
  const img = g.createImageData(size, size);
  const n = size * size;
  const U = new Float32Array(n);
  const V = new Float32Array(n);
  const S = new Float32Array(n);
  const R = new Float32Array(n);
  const A = new Uint8Array(n);
  const ct = Math.cos(-tilt);
  const st = Math.sin(-tilt);
  const half = size / 2;
  const L = Math.hypot(...light);

  await rows(size, (y) => {
    for (let x = 0; x < size; x++) {
      const k = y * size + x;
      const nx = (x + 0.5 - half) / (half - 1);
      const ny = (y + 0.5 - half) / (half - 1);
      const r = Math.hypot(nx, ny);
      A[k] = 255 * clamp((1 - r) * half * 0.8 + 0.5);
      if (!A[k]) continue;
      const nz = Math.sqrt(Math.max(0, 1 - r * r));
      const a = nx * ct - ny * st;
      const b = nx * st + ny * ct;
      U[k] = ((Math.atan2(a, nz) / TAU) * TW + TW) % TW;
      V[k] = (Math.asin(clamp(b, -1, 1)) / Math.PI + 0.5) * (TH - 1.01);
      const d = (nx * light[0] + ny * light[1] + nz * light[2]) / L;
      S[k] = 0.035 + 1.05 * smooth(-0.12, 0.95, d);
      R[k] = Math.pow(1 - nz, 3) * smooth(-0.25, 0.6, d) * 0.75;
    }
  });

  const render = (turn) => {
    const off = (((turn % 1) + 1) % 1) * TW;
    const px = img.data;
    for (let k = 0, p = 0; k < n; k++, p += 4) {
      if (!A[k]) continue;
      let u = U[k] + off;
      if (u >= TW) u -= TW;
      const i = u | 0;
      const fu = u - i;
      const j = V[k] | 0;
      const fv = V[k] - j;
      const a = (j * TW + i) * 3;
      const b = (j * TW + (i + 1 === TW ? 0 : i + 1)) * 3;
      const c = a + TW * 3;
      const d = b + TW * 3;
      const w0 = (1 - fu) * (1 - fv);
      const w1 = fu * (1 - fv);
      const w2 = (1 - fu) * fv;
      const w3 = fu * fv;
      for (let q = 0; q < 3; q++)
        px[p + q] =
          (tex[a + q] * w0 + tex[b + q] * w1 + tex[c + q] * w2 + tex[d + q] * w3) *
            S[k] +
          rim[q] * R[k];
      px[p + 3] = A[k];
    }
    g.putImageData(img, 0, 0);
  };
  render(0);

  // Repaints about 7 times a second, only while the planet is on screen.
  let last = -1;
  return {
    canvas,
    turn(t, period) {
      if (Math.abs(t - last) < 0.14) return;
      last = t;
      render(t / period);
    },
  };
}
