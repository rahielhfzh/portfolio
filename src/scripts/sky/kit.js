// Shared drawing tools for the two skies: loaders, sprites and planets.
// Noise textures are prebuilt WebP files and objects are SVG files; both are
// rasterised once into a small canvas and reused every frame.
import { TAU, clamp, smooth } from "./math.js";

export * from "./math.js";

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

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

export function loadImage(src) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  return img.decode().then(() => img);
}

// A prebuilt noise texture (src/scripts/sky/textures.js), as an image.
export const texture = (name) => loadImage(`${BASE}sky/${name}.webp`);

// The same texture as RGBA pixels, for effects that sample it directly.
export async function texturePixels(name) {
  const img = await texture(name);
  const c = makeCanvas(img.naturalWidth, img.naturalHeight);
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0);
  return { w: c.width, h: c.height, data: g.getImageData(0, 0, c.width, c.height).data };
}

// An SVG object from src/assets/sky, rasterised once at twice its drawn size.
export async function svgSprite(src, w, h) {
  const img = await loadImage(src);
  return sprite(w, h, (g) => g.drawImage(img, 0, 0, w, h));
}

// Assets arrive at different times; each one fades in once it is ready.
export function store(onAsset) {
  const items = {};
  return {
    load(name, make) {
      if (name in items) return;
      items[name] = null;
      make().then(
        (a) => {
          items[name] = { a, born: null };
          onAsset();
        },
        () => {
          // Offline or blocked: allow another try a little later.
          setTimeout(() => delete items[name], 10000);
        },
      );
    },
    use(name, f, fade = 1.2) {
      const it = items[name];
      if (!it) return null;
      if (it.born === null) it.born = f.real;
      return { a: it.a, k: clamp((f.real - it.born) / fade) };
    },
  };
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

// A lit sphere whose surface really turns: each pixel keeps its latitude,
// longitude and light, and only the longitude offset changes per repaint.
// `tex` is an equirectangular map from texturePixels().
export async function makePlanet({
  size,
  tex,
  tilt,
  rim,
  light = [-0.62, -0.48, 0.62],
}) {
  const TW = tex.w;
  const TH = tex.h;
  const px0 = tex.data;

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
      const a = (j * TW + i) * 4;
      const b = (j * TW + (i + 1 === TW ? 0 : i + 1)) * 4;
      const c = a + TW * 4;
      const d = b + TW * 4;
      const w0 = (1 - fu) * (1 - fv);
      const w1 = fu * (1 - fv);
      const w2 = (1 - fu) * fv;
      const w3 = fu * fv;
      for (let q = 0; q < 3; q++)
        px[p + q] =
          (px0[a + q] * w0 + px0[b + q] * w1 + px0[c + q] * w2 + px0[d + q] * w3) *
            S[k] +
          rim[q] * R[k];
      px[p + 3] = A[k];
    }
    g.putImageData(img, 0, 0);
  };
  render(0);

  // Repaints about 16 times a second, only while the planet is on screen
  // (turns are at most 10 s, so slower repaints would stutter).
  let last = -1;
  return {
    canvas,
    turn(t, period) {
      if (Math.abs(t - last) < 0.06) return;
      last = t;
      render(t / period);
    },
  };
}
