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

// A cloud's rim on one side, tinted: the cloud minus a copy of itself shifted
// away from the light, so only the lit edge is left. `side` is 1 for a rim on
// the right, -1 for the left; the rim also leans a little to the top.
export function paintRim(img, rgb, side) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const c = makeCanvas(w, h);
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "destination-out";
  g.drawImage(img, -side * w * 0.07, h * 0.06);
  g.globalCompositeOperation = "source-atop";
  g.fillStyle = `rgb(${rgb})`;
  g.fillRect(0, 0, w, h);
  // Softened, so the thin rim never shows the texture's pixels when it is
  // drawn larger than it was painted (browsers without filter skip this).
  const soft = makeCanvas(w, h);
  const sg = soft.getContext("2d");
  sg.filter = "blur(2px)";
  sg.drawImage(c, 0, 0);
  return soft;
}

// A tapered streak of light from (x, y) along (dx, dy), fading to its tail.
export function streak(g, x, y, dx, dy, len, width, rgb, alpha) {
  if (len < 1) return;
  const grad = g.createLinearGradient(x, y, x + dx * len, y + dy * len);
  grad.addColorStop(0, `rgba(${rgb},${alpha.toFixed(3)})`);
  grad.addColorStop(0.35, `rgba(${rgb},${(alpha * 0.35).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - dy * width * 0.3, y + dx * width * 0.3);
  g.lineTo(x + dy * width * 0.3, y - dx * width * 0.3);
  g.lineTo(x + dx * len + dy * width, y + dy * len - dx * width);
  g.lineTo(x + dx * len - dy * width, y + dy * len + dx * width);
  g.fill();
}

// A whale's silhouette for the two skies' P2: a blunt head, a body that
// tapers to the tail stock, a long pectoral fin and two flukes, bending in a
// travelling wave. Returns one Path2D (filled once, so the parts never
// double up under alpha) plus the landmarks each sky dresses differently.
export function whaleShape(hx, y0, len, zk, t) {
  const N = 28;
  const spine = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    spine.push({
      s,
      x: hx - s * len,
      y: y0 + Math.sin(TAU * (t / 4) - s * 5.5) * (1.5 + s * 12) * zk,
    });
  }
  const at = (i) => spine[Math.max(0, Math.min(N, i))];
  const top = [];
  const bot = [];
  spine.forEach((p, i) => {
    const a = at(i - 1);
    const b = at(i + 1);
    const tx = a.x - b.x;
    const ty = a.y - b.y;
    const l = Math.hypot(tx, ty) || 1;
    p.tx = tx / l;
    p.ty = ty / l;
    p.ux = p.ty; // "up": the normal on the back's side
    p.uy = -p.tx;
    // Rounded nose, deepest just behind the head, slim tail stock.
    const w = Math.max(5 * zk, 40 * zk * Math.sqrt(smooth(0, 0.2, p.s)) * (1 - 0.88 * smooth(0.3, 1, p.s)));
    p.w = w;
    top.push([p.x + p.ux * w * 0.82, p.y + p.uy * w * 0.82]);
    bot.push([p.x - p.ux * w * 1.05, p.y - p.uy * w * 1.05]);
  });
  const path = new Path2D();
  const curve = (pts, first) => {
    if (first) path.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      path.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
    }
    const e = pts[pts.length - 1];
    path.lineTo(e[0], e[1]);
  };
  curve(top, true);
  curve([...bot].reverse(), false);
  path.closePath();
  // Flukes: two swept crescents, flexing with the stroke.
  const tl = spine[N];
  const flex = Math.sin(TAU * (t / 4) - 5.9) * 0.25;
  const pt = (along, side) => [
    tl.x - tl.tx * along * zk + tl.ux * side * zk,
    tl.y - tl.ty * along * zk + tl.uy * side * zk,
  ];
  const flukeTips = [];
  [1, -1].forEach((sd) => {
    const tip = pt(30 + sd * flex * 12, sd * 44);
    flukeTips.push(tip);
    const c1 = pt(2, sd * 30);
    const notch = pt(16, 0);
    const c2 = pt(15, sd * 16);
    path.moveTo(...pt(-4, 0));
    path.quadraticCurveTo(c1[0], c1[1], tip[0], tip[1]);
    path.quadraticCurveTo(c2[0], c2[1], notch[0], notch[1]);
    path.closePath();
  });
  // The long pectoral fin, sweeping back from the throat.
  const fa = spine[Math.round(N * 0.24)];
  const fb = spine[Math.round(N * 0.34)];
  const sw = Math.sin(TAU * (t / 4)) * 0.3;
  const base1 = [fa.x - fa.ux * fa.w * 0.8, fa.y - fa.uy * fa.w * 0.8];
  const base2 = [fb.x - fb.ux * fb.w * 0.8, fb.y - fb.uy * fb.w * 0.8];
  const finTip = [
    fa.x - fa.tx * 60 * zk - fa.ux * (fa.w * 1.05 + (26 + sw * 12) * zk),
    fa.y - fa.ty * 60 * zk - fa.uy * (fa.w * 1.05 + (26 + sw * 12) * zk),
  ];
  path.moveTo(base1[0], base1[1]);
  path.quadraticCurveTo(
    (base1[0] + finTip[0]) / 2 + fa.tx * 8 * zk,
    (base1[1] + finTip[1]) / 2 + fa.ty * 8 * zk,
    finTip[0], finTip[1],
  );
  path.quadraticCurveTo((base2[0] + finTip[0]) / 2, (base2[1] + finTip[1]) / 2, base2[0], base2[1]);
  path.closePath();
  const sp = (s) => spine[Math.round(N * s)];
  const off = (p, k) => [p.x + p.ux * p.w * k, p.y + p.uy * p.w * k];
  const he = sp(0.13);
  return {
    path,
    spine,
    top,
    bot,
    flukeTips,
    finTip,
    eye: off(he, -0.12),
    mouth: [off(sp(0.02), -0.35), off(sp(0.1), -0.5), off(sp(0.2), -0.45)],
    blow: off(sp(0.2), 0.85),
    grooves: [0.45, 0.65, 0.85].map((k) => [off(sp(0.05), -k * 0.9), off(sp(0.2), -k), off(sp(0.34), -k * 0.85)]),
  };
}
