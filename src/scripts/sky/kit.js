import { TAU, clamp, mix, smooth } from "./math.js";

// Math.hypot allocates its argument list on each call.
export const norm = (x, y) => Math.sqrt(x * x + y * y);

export * from "./math.js";

const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

export function makeCanvas(w, h) {
  const W = Math.max(1, Math.round(w));
  const H = Math.max(1, Math.round(h));
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(W, H);

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  return c;
}

// A finished picture: the browser takes a fresh snapshot of a canvas on every
// drawImage, but draws a bitmap as it is.
export const freeze = (c) =>
  c.transferToImageBitmap ? c.transferToImageBitmap() : c;

// Gives a picture's memory back.
export function free(img) {
  if (!img) return;
  if (img.close) img.close();
  else img.width = img.height = 1;
}

// Paints at 2x so sprites stay crisp on dense screens.
export function sprite(w, h, paint) {
  const c = makeCanvas(w * 2, h * 2);
  const g = c.getContext("2d");
  g.scale(2, 2);
  paint(g);

  return freeze(c);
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

// Everything that is not a plain picture is painted on one off-screen sheet,
// then laid on the screen from there:
// - paths stay on small boxes: on the screen-sized canvas, a single curve
//   costs the GPU a full-screen pass;
// - the sheet is finished before the screen is started, since each switch
//   between two canvases makes the browser flush both.
// So a frame is: begin, lay / keep / soft, flush, then put in painter's order.
export function createStage() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const s = canvas.getContext("2d");
  const cells = [];

  const fit = (c, w, h) => {
    if (c.w !== w || c.h !== h) c.at = -1;
    c.w = w;
    c.h = h;
    c.on = w > 0 && h > 0;
  };

  function paint(c) {
    s.save();
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.clearRect(c.sx, c.sy, c.w, c.h);
    s.beginPath();
    s.rect(c.sx, c.sy, c.w, c.h);
    s.clip();
    s.setTransform(c.k, 0, 0, c.k, c.sx - c.px, c.sy - c.py);
    c.paint(s);
    s.restore();
  }

  // Kept cells have fixed rows at the top; the others are packed below.
  function arrange(W) {
    let y = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (!c.kept) continue;

      if (c.sy !== y) c.at = -1;
      c.sx = 0;
      c.sy = y;
      y += c.h + 1;
    }

    let x = 0;
    let row = 0;
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      if (c.kept || !c.on) continue;

      if (x + c.w > W) {
        x = 0;
        y += row + 1;
        row = 0;
      }
      c.sx = x;
      c.sy = y;
      x += c.w + 1;
      row = Math.max(row, c.h);
    }
    y += row;

    if (canvas.width >= W && canvas.height >= y) return;

    // Grown in steps, so a box that breathes does not reallocate each frame.
    canvas.width = Math.max(canvas.width, W);
    canvas.height = Math.max(canvas.height, Math.ceil(y / 128) * 128);
    for (let i = 0; i < cells.length; i++) cells[i].at = -1;
  }

  return {
    cell(kept = false) {
      const c = { kept, on: false, at: -1, every: 0, alpha: 1, paint: null };
      c.sx = c.sy = c.px = c.py = c.x = c.y = c.w = c.h = 0;
      c.k = 1;
      cells.push(c);
      return c;
    },

    begin() {
      for (let i = 0; i < cells.length; i++) cells[i].on = false;
    },

    // A box in screen px, cut to the screen; its parts share one `alpha`.
    lay(v, c, x0, y0, x1, y1, alpha, draw) {
      const d = v.dpr;
      c.k = d;
      c.px = Math.max(0, Math.floor(x0 * d));
      c.py = Math.max(0, Math.floor(y0 * d));
      fit(
        c,
        Math.min(Math.ceil(v.W * d), Math.ceil(x1 * d)) - c.px,
        Math.min(Math.ceil(v.H * d), Math.ceil(y1 * d)) - c.py,
      );
      c.x = c.px / d;
      c.y = c.py / d;
      c.alpha = alpha;
      c.paint = draw;
    },

    // A slow picture of w x h with its own origin, shown at (x, y): repainted
    // every `every` seconds, and only moved in between.
    keep(v, c, x, y, w, h, every, alpha, draw) {
      c.k = v.dpr;
      fit(c, Math.ceil(w * c.k), Math.ceil(h * c.k));
      c.x = x;
      c.y = y;
      c.every = every;
      c.alpha = alpha;
      c.paint = draw;
    },

    // The soft light of the whole screen, at half the resolution.
    soft(v, c, draw) {
      c.k = v.dpr / 2;
      fit(c, Math.ceil(v.W * c.k), Math.ceil(v.H * c.k));
      c.paint = draw;
    },

    flush(v, real) {
      arrange(Math.ceil(v.W * v.dpr));

      // At most one slow picture a frame, the oldest first.
      let next = null;
      for (let i = 0; i < cells.length; i++) {
        const c = cells[i];
        if (!c.on) continue;

        if (c.at < 0 || !c.every) {
          paint(c);
          c.at = real;
        } else if (real - c.at >= c.every && (!next || c.at < next.at))
          next = c;
      }

      if (next) {
        paint(next);
        next.at = real;
      }
    },

    put(g, c) {
      if (!c.on) return;

      g.globalAlpha = c.alpha;
      g.drawImage(
        canvas,
        c.sx,
        c.sy,
        c.w,
        c.h,
        c.x,
        c.y,
        c.w / c.k,
        c.h / c.k,
      );
      g.globalAlpha = 1;
    },

    stale() {
      for (let i = 0; i < cells.length; i++) cells[i].at = -1;
    },

    release() {
      canvas.width = canvas.height = 1;
    },
  };
}

// The orbit rings of the sun and the star: line, comet trail and bead never
// change, so each ring is painted once and only turned. `rings`: radius,
// direction, line alpha, bead alpha, colour.
export function paintRings(rings, line, dpr) {
  return rings.map(({ r, dir, lineA, beadA, color }) => {
    const half = r + 4;
    const c = makeCanvas(half * 2 * dpr, half * 2 * dpr);
    const g = c.getContext("2d");
    g.scale(dpr, dpr);
    g.translate(half, half);
    g.lineWidth = 1;
    g.globalAlpha = lineA;
    g.strokeStyle = line;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = g.fillStyle = color;

    for (let j = 0; j < 6; j++) {
      const a0 = -dir * (j + 1) * 0.07;
      const a1 = -dir * j * 0.07;
      g.globalAlpha = 0.55 * (1 - j / 6);
      g.beginPath();
      g.arc(0, 0, r, Math.min(a0, a1), Math.max(a0, a1));
      g.stroke();
    }

    g.globalAlpha = beadA;
    g.beginPath();
    g.arc(r, 0, 2.6, 0, TAU);
    g.fill();
    return { img: freeze(c), size: half * 2 };
  });
}

export function loadImage(src) {
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  return img.decode().then(() => img);
}

// Prebuilt at build time (src/scripts/sky/textures.js).
export const texture = (name) => loadImage(`${BASE}sky/${name}.webp`);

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

// `side`: 1 for a rim on the right, -1 for the left.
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

  // Blurred, so the rim never shows pixels when drawn enlarged.
  const soft = makeCanvas(w, h);
  const sg = soft.getContext("2d");
  sg.filter = "blur(2px)";
  sg.drawImage(c, 0, 0);

  return freeze(soft);
}

// A fading trail, painted once and then only stretched and turned.
const STREAK_L = 160;
const STREAK_W = 6;

export function paintStreak(rgb) {
  return sprite(STREAK_L, STREAK_W * 2, (g) => {
    const grad = g.createLinearGradient(0, 0, STREAK_L, 0);
    grad.addColorStop(0, `rgba(${rgb},1)`);
    grad.addColorStop(0.35, `rgba(${rgb},0.35)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, STREAK_W * 0.7);
    g.lineTo(0, STREAK_W * 1.3);
    g.lineTo(STREAK_L, STREAK_W * 2);
    g.lineTo(STREAK_L, 0);
    g.fill();
  });
}

// From (x, y) along the unit vector (dx, dy).
export function streak(g, img, x, y, dx, dy, len, width) {
  g.save();
  g.translate(x, y);
  g.rotate(Math.atan2(dy, dx));
  g.drawImage(img, 0, -width, len, width * 2);
  g.restore();
}

// Points are overwritten in place: valid only until the shape is built again.
function slots(arr, n) {
  while (arr.length < n) arr.push([0, 0]);
  return arr;
}

function setPt(p, x, y) {
  p[0] = x;
  p[1] = y;
  return p;
}

// Catmull-Rom through `count` points of `pts` from `from`, optionally reversed.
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

// `side`: 1 back up, 0 seen from above, -1 back down, so nothing flips.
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

  // Belly side or towards the ground, so they never swing over the back.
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

const legOut = [{}, {}];
const legRing = slots([], 8);
const CLAW_SPREAD = [-0.75, -0.25, 0.25, 0.75];

export function dragonLeg(leg, len, t) {
  const swing = Math.sin(TAU * (t / 1.6) + leg.k * 2.1);
  const fx = Math.cos(leg.ang);
  const fy = Math.sin(leg.ang);
  const L = len * leg.fore;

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

// Head frame: x forward (one unit ~ head length / 36), y down.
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

// Points are reused: draw a strand before asking for the next one.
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

// Adds a strand to the current path: strands of one colour share a stroke.
function traceStrand(g, pts) {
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
}

export function strokeStrand(g, pts) {
  g.beginPath();
  traceStrand(g, pts);
  g.stroke();
}

// A soft rim around `path`, in place of shadowBlur (a blur pass per frame).
const HALO = [
  [16, 0.1],
  [9.4, 0.18],
  [4, 0.2],
];

export function haloStroke(g, path, color, width, alpha) {
  g.strokeStyle = color;
  for (let i = 0; i < HALO.length; i++) {
    g.lineWidth = HALO[i][0] * width;
    g.globalAlpha = HALO[i][1] * alpha;
    g.stroke(path);
  }
}

// The dragon's box: every spine point plus room for legs, mane and head.
export function spineBox(out, spine, pad) {
  out[0] = out[1] = Infinity;
  out[2] = out[3] = -Infinity;
  for (let i = 0; i < spine.length; i++) {
    const p = spine[i];
    if (p.x - pad < out[0]) out[0] = p.x - pad;
    if (p.y - pad < out[1]) out[1] = p.y - pad;
    if (p.x + pad > out[2]) out[2] = p.x + pad;
    if (p.y + pad > out[3]) out[3] = p.y + pad;
  }
  return out;
}

// Mane and tail in two strokes, one per colour, instead of one per strand.
export function strokeHair(g, d, colors) {
  const n = d.mane.length;
  for (let c = 0; c < 2; c++) {
    g.strokeStyle = colors[c];
    g.beginPath();
    for (let i = c; i < n; i += 2) traceStrand(g, d.mane[i]);
    for (let i = 1 - c; i < d.tailFan.length; i += 2)
      traceStrand(g, d.tailFan[i]);
    g.stroke();
  }
}

export function strokeScales(g, scales) {
  g.beginPath();
  for (let i = 0; i < scales.length; i++) {
    const p = scales[i][0];
    const q = scales[i][1];
    const c = scales[i][2];
    g.moveTo(p[0], p[1]);
    g.quadraticCurveTo(
      c.x - c.tx * c.r * 0.5,
      c.y - c.ty * c.r * 0.5,
      q[0],
      q[1],
    );
  }
  g.stroke();
}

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

// Input only adds offsets that fade back to rest; nothing here allocates.

// `v` halved every `half` seconds, snapped to 0 when it no longer shows.
export function decay(v, dt, half) {
  if (v < 0.001 && v > -0.001) return 0;
  return v * Math.pow(0.5, dt / half);
}

// Critically damped: settles in about 4 / w s; kick `s` by setting x or v.
export function settle(s, dt, w) {
  s.v += (-w * w * s.x - 2 * w * s.v) * dt;
  s.x += s.v * dt;
  if (Math.abs(s.x) < 0.01 && Math.abs(s.v) < 0.01) s.x = s.v = 0;
}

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
    // `style` is kept in a small table: pass the same few constants.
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
