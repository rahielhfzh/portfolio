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
