// Shared drawing tools for the two skies: loaders, sprites and planets.
// Noise textures are prebuilt WebP files and objects are SVG files; both are
// rasterised once into a small canvas and reused every frame.
import { TAU, clamp, mix, smooth } from "./math.js";

// Length of (x, y). Math.hypot allocates its argument list on each call.
export const norm = (x, y) => Math.sqrt(x * x + y * y);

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

// Soft painted light inside a shape: clip to it, then lay a glow on it.
export function clipGlow(g, path, img, x, y, w, h, rot, alpha) {
  g.save();
  g.clip(path);
  g.globalAlpha = alpha;
  drawAt(g, img, x, y, w, h, rot);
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

      // One answer object per asset, updated in place every frame.
      const out = it.out || (it.out = { a: it.a, k: 0 });
      out.k = clamp((f.real - it.born) / fade);

      return out;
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

// An orca for the two skies' P2, drawn from anatomy rather than built from
// circles. The outline is authored once in a side-view design space (snout
// at x 0, fluke notch near x 1.04, y down, one unit = body length) as smooth
// curves: the rounded melon, a deep chest, the long back tapering to a keeled
// tail stock, a bull's tall dorsal fin, paddle flippers and swept flukes.
// Each frame the design is mapped onto a spine that swims the way an orca
// does: head steady, the rear body and flukes beating up and down.
const ORCA_TOP_FRONT = [
  [0.0, 0.022],
  [0.012, -0.02],
  [0.035, -0.056],
  [0.07, -0.083],
  [0.12, -0.101],
  [0.19, -0.115],
  [0.26, -0.123],
  [0.325, -0.126],
];

const ORCA_TOP_BACK = [
  [0.47, -0.121],
  [0.54, -0.111],
  [0.62, -0.094],
  [0.7, -0.075],
  [0.77, -0.058],
  [0.84, -0.044],
  [0.9, -0.032],
  [0.935, -0.025],
];

const ORCA_BOTTOM = [
  [0.935, 0.02],
  [0.89, 0.028],
  [0.83, 0.04],
  [0.76, 0.055],
  [0.68, 0.073],
  [0.6, 0.089],
  [0.5, 0.107],
  [0.4, 0.118],
  [0.3, 0.121],
  [0.22, 0.114],
  [0.15, 0.099],
  [0.09, 0.078],
  [0.045, 0.058],
  [0.015, 0.041],
];

// White chin, throat and belly band, and the flank patch sweeping up behind
// the dorsal fin; its lower edge runs just inside the belly.
const ORCA_WHITE_EDGE = [
  [0.012, 0.036],
  [0.05, 0.036],
  [0.1, 0.042],
  [0.145, 0.052],
  [0.2, 0.068],
  [0.26, 0.088],
  [0.32, 0.1],
  [0.4, 0.102],
  [0.47, 0.092],
  [0.52, 0.064],
  [0.56, 0.018],
  [0.6, -0.018],
  [0.645, -0.03],
  [0.69, -0.014],
  [0.73, 0.018],
  [0.765, 0.05],
];

// ---- Reused memory. Shapes are rebuilt every frame, so their points live in
// arrays allocated once and overwritten in place: drawing makes no garbage
// for the collector to sweep (less CPU, less battery). A shape's points stay
// valid until that shape is built again, which callers never outlast.
function slots(arr, n) {
  while (arr.length < n) arr.push([0, 0]);
  return arr;
}

function setPt(p, x, y) {
  p[0] = x;
  p[1] = y;
  return p;
}

// Anchor lists joined once instead of on every frame.
const ORCA_RING = [...ORCA_BOTTOM, ...ORCA_TOP_FRONT];
const ORCA_OUTLINE = [...ORCA_TOP_FRONT, ...ORCA_TOP_BACK, ...ORCA_BOTTOM];

const ORCA_WHITE_BOTTOM = ORCA_BOTTOM.filter(([x]) => x <= 0.77).map(
  ([x, y]) => [x, y * 0.94],
);

const ORCA_BACK = [
  [0.1, -0.07],
  [0.25, -0.095],
  [0.55, -0.08],
  [0.75, -0.04],
];

// The orca being built: its frame, and the last point mapped to screen.
let oHx = 0;
let oY0 = 0;
let oLen = 0;
let oPh = 0;
let oRow = 0;

// The last mapped point, in a typed array: a plain module variable holding a
// fraction is re-boxed on every write, which allocates.
const M = new Float64Array(2);

const oWave = (x) =>
  oY0 +
  oLen *
    (0.004 + 0.036 * Math.pow(clamp(x, 0, 1.1), 2.4)) *
    Math.sin(oPh - x * 4.2);

// Design point -> screen: along the spine, offset along its normal.
function oMap(x, y) {
  const dy = oWave(x + 0.005) - oWave(x - 0.005);
  const dx = 0.01 * oLen;
  const l = norm(dx, dy);
  const c = dx / l;
  const s = -dy / l;
  M[0] = oHx - x * oLen - s * y * oLen;
  M[1] = oWave(x) + c * y * oLen;
}

// The flipper rows about its root before it is mapped.
function oTurnMap(x, y) {
  const dx = x - 0.2;
  const dy = y - 0.095;
  oMap(
    0.2 + dx * Math.cos(oRow) - dy * Math.sin(oRow),
    0.095 + dx * Math.sin(oRow) + dy * Math.cos(oRow),
  );
}

const oBuf = [];

// Smooth curve through anchor points (Catmull-Rom as cubic Béziers).
function oSpline(path, pts, first) {
  const m = slots(oBuf, pts.length);
  for (let i = 0; i < pts.length; i++) {
    oMap(pts[i][0], pts[i][1]);
    setPt(m[i], M[0], M[1]);
  }

  smoothRange(path, m, 0, pts.length, first, false);
}

function oCubic(path, ax, ay, bx, by, cx, cy, turn) {
  const map = turn ? oTurnMap : oMap;
  map(ax, ay);
  const x1 = M[0];
  const y1 = M[1];
  map(bx, by);
  const x2 = M[0];
  const y2 = M[1];
  map(cx, cy);
  path.bezierCurveTo(x1, y1, x2, y2, M[0], M[1]);
}

function oInto(p, x, y) {
  oMap(x, y);
  return setPt(p, M[0], M[1]);
}

function oAlong(out, pts) {
  slots(out, pts.length);
  out.length = pts.length;
  for (let i = 0; i < pts.length; i++) oInto(out[i], pts[i][0], pts[i][1]);
  return out;
}

const orca = {
  body: null,
  white: null,
  mouth: null,
  saddle: { at: [0, 0], w: 0, h: 0, rot: 0 },
  back: [],
  belly: [],
  outline: [],
  finTip: [0, 0],
  flukeTips: [
    [0, 0],
    [0, 0],
  ],
  pecTip: [0, 0],
  eye: [0, 0],
  blow: [0, 0],
};

export function orcaShape(hx, y0, len, t) {
  oHx = hx;
  oY0 = y0;
  oLen = len;
  oPh = TAU * (t / 5.5);
  const ph = oPh;
  const body = new Path2D();

  // Belly from the tail stock to the chin, round the snout, over the melon.
  oSpline(body, ORCA_RING, true);

  // Dorsal fin: bowed leading edge, slightly rounded tip, hollow trailing
  // edge. It leans a touch with the beat.
  const lean = Math.sin(ph - 1.7) * 0.004;
  oCubic(body, 0.335, -0.2, 0.36, -0.3, 0.394 + lean, -0.352);
  oMap(0.406 + lean, -0.364);
  const qx = M[0];
  const qy = M[1];
  oMap(0.41 + lean, -0.347);
  body.quadraticCurveTo(qx, qy, M[0], M[1]);
  oCubic(body, 0.411, -0.27, 0.43, -0.16, 0.47, -0.121);
  oSpline(body, ORCA_TOP_BACK, false);

  // Flukes, seen from the side as two swept lobes either side of the notch.
  oCubic(body, 0.97, -0.036, 1.03, -0.068, 1.085, -0.102);
  oCubic(body, 1.074, -0.07, 1.056, -0.03, 1.05, 0);
  oCubic(body, 1.056, 0.03, 1.074, 0.072, 1.083, 0.106);
  oCubic(body, 1.03, 0.072, 0.97, 0.032, 0.935, 0.02);
  body.closePath();

  // Flipper: a broad paddle hanging back from the chest, rowing gently.
  oRow = Math.sin(ph + 0.8) * 0.12;
  oTurnMap(0.163, 0.088);
  body.moveTo(M[0], M[1]);
  oCubic(body, 0.168, 0.15, 0.205, 0.212, 0.262, 0.238, true);
  oCubic(body, 0.304, 0.256, 0.326, 0.232, 0.312, 0.2, true);
  oCubic(body, 0.292, 0.162, 0.262, 0.126, 0.246, 0.102, true);
  body.closePath();

  // Markings.
  const white = new Path2D();
  oSpline(white, ORCA_WHITE_EDGE, true);
  oSpline(white, ORCA_WHITE_BOTTOM, false);
  white.closePath();

  // Eye patch: a long teardrop above and behind the eye.
  oMap(0.118, 0.0);
  white.moveTo(M[0], M[1]);
  oCubic(white, 0.13, -0.028, 0.188, -0.044, 0.214, -0.031);
  oCubic(white, 0.226, -0.022, 0.192, -0.006, 0.162, -0.001);
  oCubic(white, 0.142, 0.003, 0.124, 0.006, 0.118, 0.0);
  white.closePath();

  const mouth = new Path2D();
  oMap(0.004, 0.03);
  mouth.moveTo(M[0], M[1]);
  oCubic(mouth, 0.03, 0.04, 0.07, 0.043, 0.104, 0.037);
  orca.body = body;
  orca.white = white;
  orca.mouth = mouth;

  // Grey saddle behind the fin, and a light along the back: centre, length
  // and angle, so each sky can paint them soft.
  const sd = orca.saddle;
  oInto(sd.at, 0.53, -0.1);
  sd.w = 0.17 * len;
  sd.h = 0.045 * len;
  oMap(0.6, -0.09);
  const rx = M[0];
  const ry = M[1];
  oMap(0.46, -0.11);
  sd.rot = Math.atan2(ry - M[1], rx - M[0]);
  oAlong(orca.back, ORCA_BACK);
  oAlong(orca.belly, ORCA_BOTTOM);
  oAlong(orca.outline, ORCA_OUTLINE);
  oInto(orca.finTip, 0.406, -0.358);
  oInto(orca.flukeTips[0], 1.085, -0.102);
  oInto(orca.flukeTips[1], 1.083, 0.106);
  oTurnMap(0.3, 0.248);
  setPt(orca.pecTip, M[0], M[1]);
  oInto(orca.eye, 0.112, 0.016);
  oInto(orca.blow, 0.14, -0.106);

  return orca;
}

// ---- Smooth outlines: Catmull-Rom curves through screen points.
// `count` points of `pts` from `from`, optionally in reverse order.
const pick = (pts, from, count, rev, k) =>
  pts[rev ? from + count - 1 - k : from + k];

export function smoothRange(path, pts, from, count, first, rev) {
  const s0 = pick(pts, from, count, rev, 0);
  if (first) path.moveTo(s0[0], s0[1]);
  else path.lineTo(s0[0], s0[1]);

  for (let i = 0; i < count - 1; i++) {
    const p0 = pick(pts, from, count, rev, Math.max(0, i - 1));
    const p1 = pick(pts, from, count, rev, i);
    const p2 = pick(pts, from, count, rev, i + 1);
    const p3 = pick(pts, from, count, rev, Math.min(count - 1, i + 2));
    path.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
      p2[0],
      p2[1],
    );
  }
}

export function smoothPath(path, pts, first = true) {
  smoothRange(path, pts, 0, pts.length, first, false);
}

export function smoothClosed(path, pts, n = pts.length) {
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    path.bezierCurveTo(
      p1[0] + (p2[0] - p0[0]) / 6,
      p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6,
      p2[1] - (p3[1] - p1[1]) / 6,
      p2[0],
      p2[1],
    );
  }
  path.closePath();
}

// ---- Eastern dragon (wanderer 31), shared by both skies. A long serpent
// body that tapers from a slim neck to a full chest and on to a fine tail,
// a sawtooth crest along the back, a pale scaled belly, four clawed legs that
// paddle as it swims through the air, and a long-snouted head with antlers,
// brow ridge, fangs, mane and flowing whiskers.
// The body rolls as it turns: `side` runs from 1 (back up) through 0 (seen
// from above) to -1 (back down), so crest and belly slide round the body
// instead of flipping.
const dragon = {
  body: null,
  belly: null,
  crest: null,
  scales: [],
  legs: [{ k: 0 }, { k: 1 }],
  mane: [],
  tailFan: [],
  tip: [0, 0],
  left: [],
  right: [],
  bandIn: [],
  bandOut: [],
};

const LEG_AT = [0.15, 0.47];

export function dragonBody(spine, R) {
  const N = spine.length;
  const d = dragon;
  const left = slots(d.left, N);
  const right = slots(d.right, N);
  left.length = right.length = N;
  for (let i = 0; i < N; i++) {
    const p = spine[i];
    const s = i / (N - 1);
    const neck = mix(0.62, 1, smooth(0, 0.16, s));
    p.r = Math.max(1.2, R * neck * (1 - 0.9 * smooth(0.3, 1, s)));
    p.side = clamp(Math.cos(p.ang) * 2.2, -1, 1);
    p.nx = Math.sin(p.ang);
    p.ny = -Math.cos(p.ang);
    p.tx = Math.cos(p.ang);
    p.ty = Math.sin(p.ang);
    setPt(left[i], p.x + p.nx * p.r, p.y + p.ny * p.r);
    setPt(right[i], p.x - p.nx * p.r, p.y - p.ny * p.r);
  }

  const end = spine[N - 1];
  const tip = setPt(d.tip, end.x - end.tx * R * 0.9, end.y - end.ty * R * 0.9);
  const body = new Path2D();
  smoothRange(body, left, 0, N, true, false);
  body.lineTo(tip[0], tip[1]);
  smoothRange(body, right, 0, N, false, true);
  body.closePath();

  // Belly band, on the underside of the roll.
  const bandIn = slots(d.bandIn, N);
  const bandOut = slots(d.bandOut, N);
  for (let i = 0; i < N; i++) {
    const p = spine[i];
    const c = -p.side * p.r * 0.42;
    const w = p.r * (0.3 + 0.18 * Math.abs(p.side));
    const ki = clamp(c + w, -p.r, p.r);
    const ko = clamp(c - w, -p.r, p.r);

    setPt(bandIn[i], p.x + p.nx * ki, p.y + p.ny * ki);
    setPt(bandOut[i], p.x + p.nx * ko, p.y + p.ny * ko);
  }

  const belly = new Path2D();
  smoothRange(belly, bandIn, 1, N - 3, true, false);
  smoothRange(belly, bandOut, 1, N - 3, false, true);
  belly.closePath();

  // Scale rings across the belly band.
  const scales = d.scales;
  let ns = 0;
  for (let i = 3; i < N - 4; i += 2) {
    const sc = scales[ns] || (scales[ns] = [null, null, null]);
    sc[0] = bandIn[i];
    sc[1] = bandOut[i];
    sc[2] = spine[i];
    ns++;
  }

  scales.length = ns;

  // Crest: soft sawtooth fins along the back, tallest over the shoulders.
  const crest = new Path2D();
  for (let i = 2; i < N - 3; i += 2) {
    const p = spine[i];
    const q = spine[i + 2];
    const h =
      p.r * (0.35 + 0.5 * (1 - i / N)) * (0.35 + 0.65 * Math.abs(p.side));
    const sd = p.side >= 0 ? 1 : -1;
    const kp = p.side * p.r * 0.85;
    const kq = q.side * q.r * 0.85;
    const a0x = p.x + p.nx * kp;
    const a0y = p.y + p.ny * kp;
    const a1x = q.x + q.nx * kq;
    const a1y = q.y + q.ny * kq;
    const topx = a0x + p.nx * sd * h - p.tx * p.r * 0.6;
    const topy = a0y + p.ny * sd * h - p.ty * p.r * 0.6;

    crest.moveTo(a0x, a0y);
    crest.quadraticCurveTo(
      a0x + p.nx * sd * h * 0.8,
      a0y + p.ny * sd * h * 0.8,
      topx,
      topy,
    );
    crest.quadraticCurveTo((topx + a1x) / 2, (topy + a1y) / 2 + 0, a1x, a1y);
    crest.closePath();
  }

  // Legs: front pair under the chest, hind pair before the tail. They hang
  // on the belly side and, when the body is seen from above, towards the
  // ground, so they never swing up over the back.
  for (let k = 0; k < 2; k++) {
    const p = spine[Math.round(LEG_AT[k] * (N - 1))];
    let bx = -p.nx * p.side;
    let by = -p.ny * p.side + (1 - Math.abs(p.side));
    by = Math.max(by, 0.35);
    const bl = norm(bx, by);
    bx /= bl;
    by /= bl;
    const leg = d.legs[k];
    leg.x = p.x + bx * p.r * 0.55;
    leg.y = p.y + by * p.r * 0.55;
    leg.ang = p.ang;
    leg.bx = bx;
    leg.by = by;
    leg.fore = 0.7 + 0.3 * Math.abs(p.side);
    leg.r = p.r;
  }

  // Mane: long hair streaming back from the nape along the neck.
  const mane = d.mane;
  let nm = 0;
  for (let i = 1; i < Math.round(N * 0.3); i++) {
    const p = spine[i];
    const sd = p.side >= 0 ? 1 : -1;
    const kr = p.side * p.r * 0.7;
    const rx = p.x + p.nx * kr;
    const ry = p.y + p.ny * kr;
    const L = R * (1.9 - (i / N) * 3);
    const strandPts = slots(mane[nm] || (mane[nm] = []), 6);
    setPt(strandPts[0], rx, ry);

    for (let j = 1; j <= 5; j++) {
      const k = j / 5;
      const wv = Math.sin((spine.t || 0) * 3.9 + i * 0.9 + j * 0.8) * 0.12;
      setPt(
        strandPts[j],
        rx - p.tx * L * k + p.nx * sd * L * (0.35 + wv) * k,
        ry - p.ty * L * k + p.ny * sd * L * (0.35 + wv) * k,
      );
    }

    nm++;
  }

  mane.length = nm;

  // Tail tuft: a flame-like fan of hair at the tip.
  const tailFan = d.tailFan;
  for (let m = 0; m < 6; m++) {
    const sp = (m - 2.5) * 0.22;
    const a = end.ang + Math.PI + sp;
    const L = R * (2.4 - Math.abs(m - 2.5) * 0.35);
    const pts = slots(tailFan[m] || (tailFan[m] = []), 6);
    setPt(pts[0], end.x, end.y);

    for (let j = 1; j <= 5; j++) {
      const k = j / 5;
      const bend = Math.sin(j * 0.9 + m) * 0.25 * k;
      setPt(
        pts[j],
        end.x + Math.cos(a + bend) * L * k,
        end.y + Math.sin(a + bend) * L * k,
      );
    }
  }

  d.body = body;
  d.belly = belly;
  d.crest = crest;

  return d;
}

// One clawed leg, shaped rather than stroked: a muscular thigh tapering
// through the knee to a slim wrist, three hooked claws, and the tuft of fur
// at the elbow of an Eastern dragon. Thigh and shin swing as it paddles.
const legOut = [{}, {}];
const legRing = slots([], 8);
const CLAW_SPREAD = [-0.75, -0.25, 0.25, 0.75];

export function dragonLeg(leg, len, t) {
  const swing = Math.sin(TAU * (t / 1.6) + leg.k * 2.1);
  const fx = Math.cos(leg.ang);
  const fy = Math.sin(leg.ang);
  const L = len * leg.fore;

  // Thigh reaches back and down; the forearm swings down and forward to a
  // splayed foot, as a dragon paddles through cloud.
  let ux = -fx * (0.55 + 0.3 * swing) + leg.bx;
  let uy = -fy * (0.55 + 0.3 * swing) + leg.by;
  let ul = norm(ux, uy) || 1;
  const d1x = ux / ul;
  const d1y = uy / ul;
  const kx = leg.x + d1x * L;
  const ky = leg.y + d1y * L;

  ux = fx * (0.3 + 0.3 * swing) + leg.bx;
  uy = fy * (0.3 + 0.3 * swing) + leg.by;
  ul = norm(ux, uy) || 1;
  let d2x = ux / ul;
  let d2y = uy / ul;
  if (d2y < 0.1) {
    ul = norm(d2x, 0.1) || 1;
    d2x = d2x / ul;
    d2y = 0.1 / ul;
  }

  const footx = kx + d2x * L * 0.85;
  const footy = ky + d2y * L * 0.85;
  const w1 = leg.r * 0.7;
  const w2 = leg.r * 0.34;
  const w3 = leg.r * 0.26;

  ux = d1x + d2x;
  uy = d1y + d2y;
  ul = norm(ux, uy) || 1;
  const dkx = ux / ul;
  const dky = uy / ul;
  const out = legOut[leg.k];
  const shape = new Path2D();
  const ring = legRing;
  setPt(ring[0], leg.x - d1y * w1, leg.y + d1x * w1);
  setPt(ring[1], kx - dky * w2, ky + dkx * w2);
  setPt(ring[2], footx - d2y * w3, footy + d2x * w3);
  setPt(ring[3], footx + d2x * w3 * 1.5, footy + d2y * w3 * 1.5);
  setPt(ring[4], footx - d2y * -w3, footy + d2x * -w3);
  setPt(ring[5], kx - dky * -w2, ky + dkx * -w2);
  setPt(ring[6], leg.x - d1y * -w1, leg.y + d1x * -w1);
  setPt(ring[7], leg.x - d1x * w1 * 0.6, leg.y - d1y * w1 * 0.6);
  smoothClosed(shape, ring, 8);

  // Four splayed talons hooking downwards.
  const claws = new Path2D();
  const a2 = Math.atan2(d2y, d2x);
  for (let n = 0; n < 4; n++) {
    const a = a2 + CLAW_SPREAD[n];
    const cx = footx + Math.cos(a) * L * 0.4;
    const cy = footy + Math.sin(a) * L * 0.4;

    ux = Math.cos(a) * 0.3 + leg.bx;
    uy = Math.sin(a) * 0.3 + leg.by;
    ul = norm(ux, uy) || 1;
    claws.moveTo(footx + Math.cos(a) * w3, footy + Math.sin(a) * w3);
    claws.quadraticCurveTo(
      cx,
      cy,
      cx + (ux / ul) * L * 0.18,
      cy + (uy / ul) * L * 0.18,
    );
  }

  // Elbow tuft streaming back from the knee.
  const tuft = new Path2D();
  const b0x = kx - dky * w2 * 1.4;
  const b0y = ky + dkx * w2 * 1.4;
  const b1x = kx - dky * -w2 * 1.4;
  const b1y = ky + dkx * -w2 * 1.4;
  for (let m = 0; m < 3; m++) {
    const l = L * (0.4 - m * 0.08);
    const ta =
      Math.atan2(-fy - leg.by * 0.3, -fx - leg.bx * 0.3) + (m - 1) * 0.42;
    const tipx = kx + Math.cos(ta) * l;
    const tipy =
      ky + Math.sin(ta) * l + Math.sin(TAU * (t / 1.6) - m) * l * 0.08;

    tuft.moveTo(b0x, b0y);
    tuft.quadraticCurveTo(
      (b0x + tipx) / 2 + Math.cos(ta + 1.2) * l * 0.3,
      (b0y + tipy) / 2 + Math.sin(ta + 1.2) * l * 0.3,
      tipx,
      tipy,
    );
    tuft.quadraticCurveTo(
      (b1x + tipx) / 2 - Math.cos(ta + 1.2) * l * 0.1,
      (b1y + tipy) / 2 - Math.sin(ta + 1.2) * l * 0.1,
      b1x,
      b1y,
    );
    tuft.closePath();
  }

  out.shape = shape;
  out.claws = claws;
  out.tuft = tuft;

  return out;
}

// The head in its own frame: x forward (one unit ~ head length / 36), y
// down; created once, drawn under a transform.
let headPaths = null;

export function dragonHeadPaths() {
  if (headPaths) return headPaths;

  headPaths = {
    head: new Path2D(
      "M-7 -1 C-8 -9 2 -12.5 9 -11 C15 -9.5 19 -7 25 -6 C30 -5.2 34.5 -3.5 35.5 -0.5 C36 2 33 3.6 28.5 3.4 L13 3.2 C6 3.4 -3 5 -7 -1 Z",
    ),
    jaw: new Path2D(
      "M11 3.6 C18 4.2 25 5.2 31 5.8 C30.5 8.4 25 9.6 17 9 C9 8.4 2.5 6.6 0 3 Z",
    ),
    brow: new Path2D("M3 -8.6 C7 -12.2 12.5 -11.8 15.5 -8.6"),
    nostril: new Path2D("M31.5 -3.2 C33 -4.6 34.6 -3.6 33.6 -2.2"),
    antler: new Path2D(
      "M1 -10 C-5 -15 -11 -20 -23 -26 M-9 -17 C-9 -22 -11 -26 -13.5 -29.5 M-16 -21.5 C-19.5 -21.5 -23 -20.5 -26.5 -18.5",
    ),
    fangs: new Path2D(
      "M25.5 3.6 L24.6 7.4 L23.2 3.8 Z M19 3.4 L18.4 6 L17.3 3.5 Z",
    ),
    beard: new Path2D(
      "M13 8.6 C12 14 9 18.5 4.5 22 M17.5 9 C17 14.5 15 18 11.5 21.5 M21.5 9 C21.5 13.5 20.5 16.5 18 19.5",
    ),
    eye: [9.5, -5.4],
    whiskerRoots: [
      [31, 1.5],
      [30, 3.5],
    ],
    maneRoots: [
      [-1, -9.5],
      [-4, -6.5],
      [-6.5, -2.5],
      [-5, 2],
    ],
  };

  return headPaths;
}

// Wavy strand trailing back from a root in the head frame (mane, whiskers).
// The points are reused: draw them before asking for the next strand.
const strandBuf = [];

export function strand(root, len, n, t, phase, droop) {
  const pts = slots(strandBuf, n + 1);
  pts.length = n + 1;
  setPt(pts[0], root[0], root[1]);

  for (let j = 1; j <= n; j++) {
    const k = j / n;
    setPt(
      pts[j],
      root[0] - k * len,
      root[1] +
        droop * k * k * len +
        Math.sin(TAU * (t / 1.6) - j * 0.55 + phase) * k * len * 0.09,
    );
  }

  return pts;
}

// A strand of hair or whisker as one smooth stroke through its points.
export function strokeStrand(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    g.quadraticCurveTo(
      pts[i][0],
      pts[i][1],
      (pts[i][0] + pts[i + 1][0]) / 2,
      (pts[i][1] + pts[i + 1][1]) / 2,
    );
  }

  const last = pts[pts.length - 1];
  g.lineTo(last[0], last[1]);
  g.stroke();
}

// One leg as dragonLeg built it: elbow tuft, the limb with a fine edge, then
// the claws.
export function paintLeg(g, l, fill, edge, tuft, claw, zk) {
  g.fillStyle = tuft;
  g.fill(l.tuft);
  g.fillStyle = fill;
  g.fill(l.shape);
  g.strokeStyle = edge;
  g.lineWidth = 0.8;
  g.stroke(l.shape);
  g.strokeStyle = claw;
  g.lineWidth = 1.3 * zk;
  g.stroke(l.claws);
}

// ---- Interaction: short responses layered over the clock-driven sky.
//
// The sky stays a pure function of its clock; input only adds offsets that
// fade back to rest. Nothing here allocates once created.

// `v` halved every `half` seconds, snapped to 0 when it no longer shows.
export function decay(v, dt, half) {
  if (v < 0.001 && v > -0.001) return 0;
  return v * Math.pow(0.5, dt / half);
}

// A critically damped spring pulling `s.x` back to 0 (no overshoot), at
// angular speed `w` (about 4 / w seconds to settle). `s` is {x, v}; kick it
// by setting x (a displacement) or v (a push).
export function settle(s, dt, w) {
  s.v += (-w * w * s.x - 2 * w * s.v) * dt;
  s.x += s.v * dt;
  if (Math.abs(s.x) < 0.01 && Math.abs(s.v) < 0.01) s.x = s.v = 0;
}

// A small pool of particles and rings for input responses: fixed size,
// typed storage, drawn with sprites the scene already painted (no gradient
// per frame). Each particle eases in, drifts with drag (and an optional
// fall), grows and fades out; each ring widens with an ease-out and fades.
// `max` caps the alpha of everything drawn, so a response never covers text.
const P = 12; // x y vx vy age life size alpha drag fall grow sprite
const R = 8; // x y r0 r1 age life width alpha
const RING_STYLE = 8; // ring colours, as strings, per pool

export function createFx(cap, sprites, max = 0.5) {
  const p = new Float32Array(cap * P);
  const r = new Float32Array(4 * R);
  const rStyle = new Uint8Array(4);
  const styles = [];
  let n = 0;
  let rn = 0;
  return {
    // `style` is a colour string; it is kept in a small table, so a scene
    // should pass the same few constants.
    ring(x, y, r0, r1, life, width, alpha, style) {
      let i = styles.indexOf(style);
      if (i < 0 && styles.length < RING_STYLE) i = styles.push(style) - 1;
      if (i < 0) i = 0;

      // Full: the oldest ring makes way.
      let k = rn;
      if (rn === 4) {
        k = 0;
        for (let j = 1; j < 4; j++)
          if (r[j * R + 4] / r[j * R + 5] > r[k * R + 4] / r[k * R + 5]) k = j;
      } else rn++;

      const o = k * R;
      r[o] = x;
      r[o + 1] = y;
      r[o + 2] = r0;
      r[o + 3] = r1;
      r[o + 4] = 0;
      r[o + 5] = life;
      r[o + 6] = width;
      r[o + 7] = alpha;
      rStyle[k] = i;
    },

    // Returns false when the pool is full (the particle is dropped).
    spawn(
      sprite,
      x,
      y,
      vx,
      vy,
      life,
      size,
      alpha,
      drag = 0,
      fall = 0,
      grow = 0,
    ) {
      if (n === cap) return false;

      const o = n++ * P;
      p[o] = x;
      p[o + 1] = y;
      p[o + 2] = vx;
      p[o + 3] = vy;
      p[o + 4] = 0;
      p[o + 5] = life;
      p[o + 6] = size;
      p[o + 7] = alpha;
      p[o + 8] = drag;
      p[o + 9] = fall;
      p[o + 10] = grow;
      p[o + 11] = sprite;

      return true;
    },

    step(dt) {
      for (let i = 0; i < n;) {
        const o = i * P;
        p[o + 4] += dt;
        if (p[o + 4] >= p[o + 5]) {
          // Dead: the last particle takes its slot.
          n--;
          if (i !== n) p.copyWithin(o, n * P, n * P + P);
          continue;
        }

        const keep = Math.exp(-p[o + 8] * dt);
        p[o + 2] *= keep;
        p[o + 3] = p[o + 3] * keep + p[o + 9] * dt;
        p[o] += p[o + 2] * dt;
        p[o + 1] += p[o + 3] * dt;
        i++;
      }

      for (let i = 0; i < rn;) {
        const o = i * R;
        r[o + 4] += dt;
        if (r[o + 4] >= r[o + 5]) {
          rn--;

          if (i !== rn) {
            r.copyWithin(o, rn * R, rn * R + R);
            rStyle[i] = rStyle[rn];
          }

          continue;
        }

        i++;
      }
    },

    draw(g) {
      if (n + rn === 0) return;

      for (let i = 0; i < n; i++) {
        const o = i * P;
        const k = p[o + 4] / p[o + 5];
        g.globalAlpha = Math.min(
          max,
          p[o + 7] * Math.min(1, k * 8) * (1 - k) * (1 - k),
        );
        drawAt(
          g,
          sprites[p[o + 11]],
          p[o],
          p[o + 1],
          p[o + 6] * (1 + p[o + 10] * k),
        );
      }

      for (let i = 0; i < rn; i++) {
        const o = i * R;
        const k = r[o + 4] / r[o + 5];
        const e = 1 - (1 - k) * (1 - k) * (1 - k) * (1 - k);

        g.globalAlpha = Math.min(max, r[o + 7] * (1 - k));
        g.strokeStyle = styles[rStyle[i]];
        g.lineWidth = r[o + 6] * (1 - 0.6 * k);
        g.beginPath();
        g.arc(r[o], r[o + 1], r[o + 2] + (r[o + 3] - r[o + 2]) * e, 0, TAU);
        g.stroke();
      }

      g.globalAlpha = 1;
    },

    busy() {
      return n + rn > 0;
    },

    clear() {
      n = rn = 0;
    },
  };
}
