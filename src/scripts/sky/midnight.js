// Midnight: a calm night sky behind the page. Only the backdrop moves: a
// nebula veil, drifting nebula puffs, three layers of stars, twinkling stars
// and the Dawn Star, which climbs as the page scrolls, plus a few things that
// roam the whole sky: a star dragon, a murmuration of mantas, a star-chart
// paper plane and cosmic spores. Every loop is a pure function of the scene
// clock. Further down the page a comet crosses with its tail turned from the
// Dawn Star, a star whale swims past, meteors fall in a quiet shower and the
// Swan (Cygnus) flies home. The Milky Way lies behind it all, the nebula
// puffs catch the starlight on the side that faces it, and each gust of solar
// wind sweeps across from left to right. Each object is the twin of the same object in the sunrise sky
// (sunrise.js): the same place, size and rhythm, in a different form.
// At the foot of the page the limb of a planet keeps watch over the "Send an
// email" button: an astronaut fox waits by its landing beacon. Reactions
// read f.live and f.btn (email button).
import {
  TAU,
  bell,
  breathe,
  clamp,
  drawAt,
  glow,
  easeOut,
  gust,
  gustKick,
  gustLag,
  gustTravel,
  hash,
  makeCanvas,
  mix,
  noise,
  paintRim,
  rng,
  smooth,
  sprite,
  store,
  streak,
  texture,
  whaleShape,
} from "./kit.js";

const IVORY = "236,233,226";
const TEAL = "142,195,181";
const MINT = "#8ec3b5";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const art = store(onAsset);
  // Assets are only fetched and prepared once the camera comes near their
  // place (`at`, in viewport heights; null means always).
  const plans = [];
  const add = (name, at, make) => plans.push({ name, at, make });
  const prepare = (cam) =>
    plans.forEach((p) => {
      if (p.at === null || Math.abs(p.at - cam - 0.5) < 1.7) art.load(p.name, p.make);
    });
  const use = (name, f) => art.use(name, f);
  add("nebula", null, () => texture("nebula"));
  add("milkyway", null, () => texture("milkyway"));

  const softStar = glow(IVORY, [[0, 1], [0.12, 0.55], [0.35, 0.1], [1, 0]]);
  const spark = glow("246,250,255", [[0, 1], [0.15, 0.8], [0.4, 0.2], [1, 0]]);
  const coldHalo = glow("170,200,255", [[0, 0.9], [0.2, 0.5], [0.5, 0.16], [1, 0]]);
  const iceHalo = glow("226,236,255", [[0, 1], [0.3, 0.6], [1, 0]]);
  const sunGlow = glow("255,214,160", [[0, 1], [0.16, 0.6], [0.4, 0.14], [1, 0]]);
  const tealGlow = glow(TEAL, [[0, 0.9], [0.3, 0.3], [1, 0]]);
  const violetGlow = glow("167,155,230", [[0, 0.9], [0.35, 0.3], [1, 0]]);
  const lampGlow = glow("255,222,160", [[0, 1], [0.2, 0.55], [1, 0]]);
  const redLight = glow("255,120,110", [[0, 1], [0.25, 0.5], [1, 0]]);
  const disc = sprite(120, 120, (g) => {
    const grad = g.createRadialGradient(54, 54, 4, 60, 60, 56);
    grad.addColorStop(0, "#e6eeff");
    grad.addColorStop(0.55, "#a9bce8");
    grad.addColorStop(1, "#7086bd");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(60, 60, 56, 0, TAU);
    g.fill();
  });
  const spikes = paintSpikes();
  const sporeArt = paintSpore();
  // Nebula puffs: the cloud textures, tinted violet and teal once loaded.
  const puffs = [];
  [0, 1, 2].forEach((i) =>
    texture(`cloud-${i}`).then(
      (img) => {
        const tinted = tintPuff(img, i);
        // R5: a cold rim for each side, chosen by where the Dawn Star is.
        puffs[i] = {
          img: tinted,
          rim: [paintRim(img, "214,228,255", 1), paintRim(img, "214,228,255", -1)],
          born: null,
        };
        onAsset();
      },
      () => {},
    ),
  );

  // The Dawn Star's core and the closing limb are composed on their own
  // canvases in painter's order, then laid down as one image.
  const scratch = [makeCanvas(2, 2), makeCanvas(2, 2)];

  let v = view;
  let u = 1;
  let starLayers = [];
  let blinkers = [];
  let field = [];
  let spores = [];
  let sprouts = [];
  let crystals = [];
  let limb = null;
  let sunNow = { x: 0, y: 0, R: 60 };

  // The closing scene reacts to the email button, so it keeps a little state;
  // everything else is a pure function of the clock.
  let lastT = null;
  let foxT = 0;

  function resize(next) {
    v = next;
    // Tablets sit between phones and desktops (General 15).
    u = v.desk ? 1 : v.W >= 640 ? 0.82 : 0.64;
    const area = v.W * v.H;
    const r = rng(41);
    starLayers = [
      { n: area / 3400, size: [0.35, 0.75], a: [0.3, 0.65], depth: 0.1, sway: 3 },
      { n: area / 8500, size: [0.6, 1.1], a: [0.45, 0.85], depth: 0.2, sway: 7 },
      { n: area / 32000, size: [1, 1.7], a: [0.7, 1], depth: 0.34, sway: 12 },
    ].map((spec) => ({ ...spec, img: paintStars(r, spec) }));
    blinkers = Array.from({ length: v.desk ? 26 : 12 }, () => ({
      x: r(),
      y: r(),
      size: 4 + r() * 6,
      period: 2.4 + r() * 3.2,
      phase: r() * 10,
      depth: 0.2 + r() * 0.5,
    }));
    const count = v.desk ? 22 : 15;
    field = Array.from({ length: count }, (_, i) => {
      const depth = 0.35 + (i / count) * 0.75;
      return {
        x: r(),
        y: mix(0.04, 0.8 + 5 * depth, (i * 0.618) % 1),
        depth,
        w: (v.desk ? 250 : 170) * (0.6 + depth * 0.9) * (0.8 + r() * 0.5),
        speed: 2 + depth * 6,
        kind: i % 3,
        flip: r() < 0.5 ? -1 : 1,
        phase: r() * TAU,
      };
    });
    spores = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
      x: (i + r() * 0.6) / (v.desk ? 9 : 5),
      y: 0.35 + r() * 0.5,
      speed: 14 + r() * 12,
      size: (22 + r() * 8) * (v.desk ? 1 : 0.85),
      phase: r() * TAU,
    }));
    sprouts = Array.from({ length: v.desk ? 70 : 36 }, () => ({
      x: r(),
      d: 4 + r() * 26,
      h: 6 + r() * 8,
      r: 1.6 + r() * 1.2,
      c: ["#8ec3b5", "#a79be6", "#cfe0ff", "#f6cfa6"][(r() * 4) | 0],
      p: r() * 10,
    }));
    const nCrystals = v.desk ? 9 : 5;
    crystals = Array.from({ length: nCrystals }, (_, i) => ({
      x: (i + 0.2 + r() * 0.6) / nCrystals,
      size: 20 + r() * 14,
      p: r() * 10,
    }));
    limb = paintLimb();
  }

  function paintStars(r, { n, size, a }) {
    const c = makeCanvas(v.W * v.dpr, v.H * v.dpr);
    const g = c.getContext("2d");
    g.scale(v.dpr, v.dpr);
    for (let i = 0; i < n; i++) {
      const tone = r();
      g.fillStyle =
        tone < 0.72 ? `rgb(${IVORY})` : tone < 0.88 ? "rgb(176,200,240)" : "rgb(250,214,176)";
      g.globalAlpha = mix(a[0], a[1], r());
      g.beginPath();
      g.arc(r() * v.W, r() * v.H, mix(size[0], size[1], r()), 0, TAU);
      g.fill();
    }
    // Stars over the text columns are dimmed once, when painted: the columns
    // only vary across the screen, and the layer only moves up and down.
    if (v.veil) {
      g.globalAlpha = 0.55;
      g.globalCompositeOperation = "destination-out";
      g.drawImage(v.veil, 0, 0, v.W, v.H);
    }
    return c;
  }

  // 28 The closing limb: the night side of a planet with city lights.
  function paintLimb() {
    const h = v.H * 0.62;
    const c = makeCanvas(v.W / 2, h / 2);
    const g = c.getContext("2d");
    g.scale(0.5, 0.5);
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;
    const cy = h * 0.52 + R;
    const air = g.createRadialGradient(cx, cy, R, cx, cy, R + h * 0.5);
    air.addColorStop(0, "rgba(150,214,208,0.15)");
    air.addColorStop(0.07, "rgba(110,176,190,0.15)");
    air.addColorStop(0.35, "rgba(78,116,170,0.09)");
    air.addColorStop(1, "rgba(60,80,140,0)");
    g.fillStyle = air;
    g.fillRect(0, 0, v.W, h);
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.fillStyle = "#070b12";
    g.fill();
    g.clip();
    const body = g.createRadialGradient(cx, cy, R - h * 0.3, cx, cy, R);
    body.addColorStop(0, "rgba(22,48,62,0)");
    body.addColorStop(0.8, "rgba(40,92,104,0.25)");
    body.addColorStop(1, "rgba(160,222,212,0.2)");
    g.fillStyle = body;
    g.fillRect(0, 0, v.W, h);
    g.strokeStyle = "rgba(160,222,212,0.45)";
    g.lineWidth = 3;
    g.beginPath();
    g.arc(cx, cy, R - 1.5, 0, TAU);
    g.stroke();
    const r = rng(9);
    for (let i = 0; i < 260; i++) {
      const x = r() * v.W;
      const y = h * 0.6 + r() * h * 0.4;
      if (noise(x / 90, y / 40) < 0.56) continue;
      g.fillStyle = `rgba(255,206,140,${(0.1 + r() * 0.25).toFixed(2)})`;
      g.fillRect(x, y, 2, 1.4);
    }
    return c;
  }

  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.12;
  const seen = (y, r) => y > -r && y < v.H + r;

  function offscreen(g, i, x0, y0, w, h, paint) {
    const c = scratch[i];
    const d = v.dpr;
    const cw = Math.ceil(w * d);
    const ch = Math.ceil(h * d);
    if (cw < 1 || ch < 1) return;
    if (c.width < cw || c.height < ch) {
      c.width = Math.max(c.width, cw);
      c.height = Math.max(c.height, ch);
    }
    const s = c.getContext("2d");
    s.setTransform(1, 0, 0, 1, 0, 0);
    s.globalAlpha = 1;
    s.globalCompositeOperation = "source-over";
    s.clearRect(0, 0, cw, ch);
    s.setTransform(d, 0, 0, d, -x0 * d, -y0 * d);
    paint(s);
    g.drawImage(c, 0, 0, cw, ch, x0, y0, w, h);
  }

  // ---- 1 Three layers of stars.
  function drawStars(g, f) {
    g.globalAlpha = f.enter;
    starLayers.forEach((l) => {
      const y = -(((f.cam * l.depth * v.H + f.t * l.depth * 1.5) % v.H) + v.H) % v.H;
      const x = -f.px * l.sway;
      const oy = -f.py * l.sway;
      g.drawImage(l.img, x, y + oy, v.W, v.H);
      g.drawImage(l.img, x, y + oy + v.H, v.W, v.H);
    });
    g.globalAlpha = 1;
  }

  // ---- 2 Twinkling stars: sine-squared, bigger when bright, drifting up
  // 4–10 px/s and swaying over 6 s.
  function drawBlinkers(g, f) {
    blinkers.forEach((b) => {
      const tw = Math.pow(breathe(f.t, b.period, b.phase), 2);
      const rise = 4 + (b.phase % 1) * 6;
      const y = wrap(b.y * v.H - f.t * rise - f.cam * v.H * 0.3 * b.depth, v.H + 40) - 20;
      const x = b.x * v.W + Math.sin((f.t / 6) * TAU + b.phase) * 10;
      g.globalAlpha = f.enter * (0.12 + 0.78 * tw);
      drawAt(g, softStar, x - f.px * 10 * b.depth, y - f.py * 10 * b.depth, b.size * (1.2 + 1.2 * tw));
    });
    g.globalAlpha = 1;
  }

  // ---- 3 The nebula veil.
  function drawNebula(g, f) {
    const n = use("nebula", f);
    if (!n) return;
    const w = Math.max(v.W * 1.25, v.H * 1.5);
    const h = v.H * 1.9;
    const drift = Math.sin((f.t / 10) * TAU) * v.W * 0.03;
    g.globalAlpha = n.k * f.enter;
    g.drawImage(n.a, (v.W - w) / 2 + drift - f.px * 5, -v.H * 0.1 - f.s * v.H * 0.75 - f.py * 5, w, h);
    g.globalAlpha = 1;
  }

  // ---- 4 Nebula puffs, breathing and pushed by the solar wind.
  function drawPuffs(g, f, from, to) {
    const base = f.t + gustTravel(f.t) * 1.2;
    const lit = v.desk ? 1 : 0;
    field.forEach((c) => {
      if (c.depth < from || c.depth >= to) return;
      const it = puffs[c.kind];
      if (!it) return;
      if (it.born === null) it.born = f.real;
      const breath = 1 + 0.03 * Math.sin((f.t / 8) * TAU + c.phase);
      const h = c.w * 0.46 * breath;
      const y = (c.y - f.cam * c.depth) * v.H - f.py * 14 * c.depth;
      if (!seen(y, h)) return;
      const span = v.W + c.w * 2;
      // R3: the solar wind reaches each puff when its travelling front does.
      const x0 = wrap(c.x * span + base * c.speed, span) - c.w;
      const tl = gustLag(f.t, x0, v.W);
      const x = wrap(c.x * span + (f.t + gustTravel(tl) * 1.2) * c.speed, span) - c.w - f.px * 14 * c.depth;
      const a = f.enter * (0.16 + 0.14 * c.depth) * clamp((f.real - it.born) / 1.2);
      g.globalAlpha = a;
      g.save();
      g.translate(x, y);
      g.scale(c.flip * breath * (1 + 0.04 * gust(tl)), 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);
      // R5: the side facing the Dawn Star catches its light.
      if (lit > 0) {
        const near = 1 - smooth(0, Math.max(v.W, v.H) * 0.75, Math.hypot(x - sunNow.x, y - sunNow.y));
        if (near > 0.02) {
          const right = sunNow.x > x;
          g.globalAlpha = Math.min(1, a * 1.3) * (0.3 + 0.7 * near);
          g.drawImage(it.rim[right === c.flip > 0 ? 0 : 1], -c.w / 2, -h / 2, c.w, h);
        }
      }
      g.restore();
    });
    g.globalAlpha = 1;
  }

  // ---- 5–7 The Dawn Star, its halo rings and diffraction spikes. Back
  // pass: top layer first.
  function sunPos(f) {
    const R = v.desk ? clamp(v.H * 0.09, 58, 92) : clamp(v.W * 0.13, 44, 76);
    const x = v.gapX - f.px * 6;
    const y =
      mix(v.H * (v.desk ? 0.72 : 0.78), v.H * 0.2, smooth(0, 1, f.s)) +
      (1 - f.enter) * v.H * 0.12 -
      f.py * 6;
    return { x, y, R };
  }

  function drawStar(g, f) {
    const { x, y, R } = sunNow;
    const cold = 1 - smooth(0, 0.8, f.s);
    const big = Math.max(v.W, v.H);
    // The core (the 7R and 3.6R halos, the three rings and the disc) is painted
    // apart and dissolved behind the text columns with the same veil as the
    // sky objects (0.84), so text over it stays readable; it still sits in
    // the back pass, behind the landscape.
    const reach = R * 3.8;
    const x0 = Math.max(0, Math.floor(x - reach));
    const y0 = Math.max(0, Math.floor(y - reach));
    const x1 = Math.min(v.W, Math.ceil(x + reach));
    const y1 = Math.min(v.H, Math.ceil(y + reach));
    g.globalAlpha = 1;
    offscreen(g, 0, x0, y0, x1 - x0, y1 - y0, (s) => {
      s.globalAlpha = f.enter * 0.35;
      drawAt(s, coldHalo, x, y, R * 7);
      s.globalAlpha = f.enter * 0.45;
      drawAt(s, iceHalo, x, y, R * 3.6);
      [1.75, 2.6, 3.7].forEach((k, i) => {
        const rr = R * k * (1 + Math.sin((f.t / 9) * TAU - i * 0.9) * 0.02);
        const dir = i === 1 ? -1 : 1;
        const a = (dir * TAU * f.t) / [8, 9, 10][i] + i * 2.2;
        const col = i === 1 ? TEAL : "207,224,255";
        s.lineWidth = 1;
        s.globalAlpha = f.enter * (0.5 - i * 0.12);
        s.strokeStyle = `rgb(${IVORY})`;
        s.beginPath();
        s.arc(x, y, rr, 0, TAU);
        s.stroke();
        s.lineWidth = 2;
        for (let j = 0; j < 6; j++) {
          const a0 = a - dir * (j + 1) * 0.07;
          const a1 = a - dir * j * 0.07;
          s.globalAlpha = f.enter * 0.55 * (1 - j / 6);
          s.strokeStyle = `rgb(${col})`;
          s.beginPath();
          s.arc(x, y, rr, Math.min(a0, a1), Math.max(a0, a1));
          s.stroke();
        }
        s.globalAlpha = f.enter * (0.9 - i * 0.15);
        s.fillStyle = `rgb(${col})`;
        s.beginPath();
        s.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2.6, 0, TAU);
        s.fill();
      });
      s.globalAlpha = f.enter * 0.62;
      drawAt(s, disc, x, y, R * 2.14);
      s.globalCompositeOperation = "destination-out";
      s.globalAlpha = 0.84;
      s.drawImage(v.veil, 0, 0, v.W, v.H);
    });
    // Spikes span the screen, so they are not veiled; they are kept dim
    // enough for the text instead.
    g.globalAlpha = f.enter * 0.3;
    drawAt(g, spikes, x, y, big * 0.8, big * 0.8, f.t * 0.06);
    g.globalAlpha = f.enter * 0.2;
    drawAt(g, spikes, x, y, big * 0.6, big * 0.6, -f.t * 0.08 + 0.2);
    g.globalAlpha = f.enter * (0.25 + 0.4 * cold);
    drawAt(g, coldHalo, x, y, big * 1.1, big * 0.75);
    g.globalAlpha = 1;
  }

  // ---- Sky wanderers (veiled behind the text columns).

  // 31 Star dragon: 20 stars joined by constellation lines follow the head
  // along a screen-wide figure-eight (10 s a lap) chasing a pearl of light;
  // a wave runs down the body, a nebula ribbon mane and whiskers trail, and
  // the body stars twinkle in turn from head to tail.
  function dragonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    return [cx + Ax * Math.sin(th), cy + Ay * Math.sin(2 * th)];
  }

  function drawDragon(g, f) {
    // Drawn large but soft, so it reads as part of the sky, not over the text.
    const zk = u * 1.5;
    const y = sy(0.95, f);
    const Ay = v.H * 0.12;
    if (!seen(y, Ay + 140 * zk)) return;
    const cx = v.W * 0.5 - f.px * 4;
    const cy = y - f.py * 4;
    const Ax = v.W * 0.38;
    const N = 20;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const tt = f.t - i * 0.1;
      const [px, py] = dragonAt(tt, cx, cy, Ax, Ay);
      const [qx, qy] = dragonAt(tt - 0.02, cx, cy, Ax, Ay);
      const ang = Math.atan2(py - qy, px - qx);
      const wave = Math.sin(TAU * (f.t / 3.2) - i * 0.45) * 9 * zk * (0.3 + i / N);
      pts.push({ x: px - Math.sin(ang) * wave, y: py + Math.cos(ang) * wave, ang, r: mix(24, 7, i / (N - 1)) * zk });
    }
    const a = 0.6 * f.enter;
    const [ex, ey] = dragonAt(f.t + 0.35, cx, cy, Ax, Ay);
    const pulse = breathe(f.t, 2);
    g.globalAlpha = a * (0.6 + 0.4 * pulse);
    drawAt(g, sunGlow, ex, ey, (40 + 16 * pulse) * zk);
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * zk);
    // Nebula ribbon mane and body haze.
    for (let i = N - 1; i >= 1; i--) {
      const p = pts[i];
      g.globalAlpha = a * 0.28;
      drawAt(g, i % 3 ? violetGlow : tealGlow, p.x, p.y, p.r * 3.2, p.r * 2);
    }
    [["167,155,230", 6, 0.9], [TEAL, 3, 0.6]].forEach(([rgb, lw, o]) => {
      g.strokeStyle = `rgba(${rgb},0.55)`;
      g.lineWidth = lw * zk;
      g.lineCap = "round";
      g.globalAlpha = a;
      g.beginPath();
      for (let i = 1; i < 12; i++) {
        const p = pts[i];
        const fl = Math.sin((f.t / 1.2) * TAU - i * 0.6) * 4 * zk;
        const nx = p.x + Math.sin(p.ang) * (p.r * o + fl);
        const ny = p.y - Math.cos(p.ang) * (p.r * o + fl);
        if (i === 1) g.moveTo(nx, ny);
        else g.lineTo(nx, ny);
      }
      g.stroke();
    });
    // Constellation lines: spine and belly.
    g.strokeStyle = `rgba(${IVORY},0.55)`;
    g.lineWidth = 1;
    g.globalAlpha = a;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.stroke();
    g.strokeStyle = `rgba(${IVORY},0.22)`;
    g.beginPath();
    for (let i = 2; i < N; i += 3) {
      const p = pts[i];
      const bx = p.x - Math.sin(p.ang) * p.r * 0.8;
      const by = p.y + Math.cos(p.ang) * p.r * 0.8;
      g.moveTo(p.x, p.y);
      g.lineTo(bx, by);
    }
    g.stroke();
    for (let i = N - 1; i >= 1; i--) {
      const p = pts[i];
      const tw = Math.pow(breathe(f.t, 2, -i * 0.08), 6);
      g.globalAlpha = a * (0.6 + 0.4 * tw);
      drawAt(g, softStar, p.x, p.y, p.r * (0.9 + 0.8 * tw));
    }
    const h = pts[0];
    g.save();
    g.translate(h.x, h.y);
    g.rotate(h.ang);
    if (Math.cos(h.ang) < 0) g.scale(1, -1);
    g.scale(zk, zk);
    g.globalAlpha = a;
    g.strokeStyle = `rgba(${IVORY},0.7)`;
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-6, -10);
    g.lineTo(-26, -26);
    g.moveTo(-1, -12);
    g.lineTo(-18, -32);
    g.moveTo(-14, -6);
    g.lineTo(8, -12);
    g.lineTo(26, -2);
    g.lineTo(22, 8);
    g.lineTo(0, 10);
    g.lineTo(-14, -6);
    g.stroke();
    g.strokeStyle = "rgba(167,155,230,0.75)";
    [-1, 1].forEach((w) => {
      g.beginPath();
      g.moveTo(24, 4 * w);
      for (let j = 1; j <= 8; j++)
        g.lineTo(24 - j * 6, 4 * w + Math.sin((f.t / 1.6) * TAU - j * 0.5) * j * 0.9 + w * j * 0.8);
      g.stroke();
    });
    [[8, -12], [26, -2], [22, 8], [0, 10], [-26, -26], [-18, -32]].forEach(([sx, s2], i) => {
      g.globalAlpha = a * (0.7 + 0.3 * Math.pow(breathe(f.t, 1.4, i * 0.3), 4));
      drawAt(g, softStar, sx, s2, 14);
    });
    g.globalAlpha = a;
    drawAt(g, spark, 10, -4, 16);
    g.restore();
    g.globalAlpha = 1;
  }

  // 38 A murmuration of 24 small mantas: V, circle, spiral, wave and back
  // within 10 s, flapping and gliding in turn.
  const FORM = (n, i, t) => {
    if (n === 0) {
      const row = (i + 1) >> 1;
      return [-row * 16, (i % 2 ? 1 : -1) * row * 9];
    }
    if (n === 1) {
      const a = (i / 24) * TAU + t * 0.5;
      return [Math.cos(a) * 90, Math.sin(a) * 40];
    }
    if (n === 2) {
      const a = i * 0.55 + t * 0.4;
      const r = 8 + i * 4;
      return [Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.6];
    }
    return [(i - 11.5) * 14, Math.sin(i * 0.6 + (TAU * t) / 2.5) * 14];
  };

  function drawMantas(g, f) {
    const y = sy(0.45, f);
    if (!seen(y, 160 * u)) return;
    const cx = v.W * 0.5 + Math.sin((f.t / 10) * TAU) * v.W * 0.22 - f.px * 6;
    const cy = y + Math.sin((f.t / 5) * TAU) * 12 - f.py * 6;
    const dir = clamp(Math.cos((f.t / 10) * TAU) * 4, -1, 1);
    const k = wrap(f.t, 10) / 2.5;
    const from = Math.floor(k);
    const m = smooth(0.48, 1, k - from);
    const to = (from + 1) % 4;
    g.fillStyle = "#9fb7cf";
    g.globalAlpha = f.enter * 0.8;
    for (let i = 0; i < 24; i++) {
      const [ax, ay] = FORM(from, i, f.t);
      const [bx, by] = FORM(to, i, f.t);
      const x = cx + mix(ax, bx, m) * u * dir + Math.sin(f.t * 0.7 + i) * 3;
      const yy = cy + mix(ay, by, m) * u + Math.sin(f.t * 0.9 + i * 2) * 3;
      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 6 + i * 1.3), 0.2, rest * 0.8);
      const w = 8 * u;
      g.save();
      g.translate(x, yy);
      g.scale(dir || 1, 1);
      g.beginPath();
      g.moveTo(w * 0.7, 0);
      g.quadraticCurveTo(0, -w * 0.3 - flap * w * 0.5, -w * 0.3, -w * 0.9 - flap * w * 0.6);
      g.quadraticCurveTo(-w * 0.1, -w * 0.1, -w * 0.5, 0);
      g.quadraticCurveTo(-w * 0.1, w * 0.1, -w * 0.3, w * 0.9 + flap * w * 0.6);
      g.quadraticCurveTo(0, w * 0.3 + flap * w * 0.5, w * 0.7, 0);
      g.fill();
      g.strokeStyle = "rgba(159,183,207,0.8)";
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(-w * 0.5, 0);
      g.lineTo(-w * 1.3, Math.sin(f.t * 4 + i) * 2);
      g.stroke();
      g.restore();
    }
    g.globalAlpha = 1;
  }

  // 39 A paper plane folded from a star chart, on a figure-eight (8 s a lap)
  // with one loop per lap and a trail of 28 fading dots.
  function planeAt(t, cx, cy, Ax, Ay) {
    const fr = frac(t / 8);
    const th = TAU * fr;
    const loop = smooth(0.12, 0.3, fr) * TAU;
    const r = 44 * u;
    return [cx + Ax * Math.sin(th) + Math.sin(loop) * r, cy + Ay * Math.sin(2 * th) - (1 - Math.cos(loop)) * r];
  }

  function drawPaperPlane(g, f) {
    const cy = sy(2.0, f) - f.py * 10;
    if (!seen(cy, 140 * u)) return;
    const cx = v.W * (v.desk ? 0.56 : 0.5) - f.px * 10;
    const Ax = v.W * 0.3;
    const Ay = 50 * u;
    g.fillStyle = `rgb(${TEAL})`;
    for (let i = 2; i < 30; i++) {
      const [tx, ty] = planeAt(f.t - i * 0.03, cx, cy, Ax, Ay);
      g.globalAlpha = f.enter * 0.6 * (1 - i / 30);
      g.fillRect(tx - 1, ty - 1, 2, 2);
    }
    const [x, y] = planeAt(f.t, cx, cy, Ax, Ay);
    const [bx, by] = planeAt(f.t - 0.02, cx, cy, Ax, Ay);
    g.globalAlpha = f.enter * 0.6;
    drawAt(g, tealGlow, x, y, 56 * u);
    g.globalAlpha = f.enter;
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - by, x - bx));
    g.scale(1.4 * u, 1.4 * u);
    const tri = (color, ...p) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(p[2], p[3]);
      g.lineTo(p[4], p[5]);
      g.fill();
    };
    tri("#24345a", 22, 0, -16, 3, -11, 12);
    tri("#3b5288", 22, 0, -20, -13, -13, 1);
    tri("#2d4170", 22, 0, -13, 1, -16, 5);
    g.fillStyle = "#f4f1e8";
    [[-12, -8], [-4, -6], [6, -4], [-14, -3], [0, 7], [-8, 6]].forEach(([sx, s2], i) => {
      g.globalAlpha = f.enter * (0.5 + 0.5 * Math.pow(breathe(f.t, 1.6, i * 0.3), 3));
      g.fillRect(sx - 0.7, s2 - 0.7, 1.4, 1.4);
    });
    g.globalAlpha = f.enter;
    g.strokeStyle = "rgba(207,224,255,0.45)";
    g.lineWidth = 0.6;
    g.beginPath();
    g.moveTo(-12, -8);
    g.lineTo(-4, -6);
    g.lineTo(6, -4);
    g.moveTo(-8, 6);
    g.lineTo(0, 7);
    g.stroke();
    g.strokeStyle = "rgba(207,224,255,0.7)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-20, -13);
    g.lineTo(22, 0);
    g.lineTo(-11, 12);
    g.lineTo(-13, 1);
    g.closePath();
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

  // 40 Cosmic spores drifting right and up, pushed along by the solar wind.
  function drawSpores(g, f) {
    const span = v.W + 80;
    const base = f.t + gustTravel(f.t) * 0.9;
    spores.forEach((d) => {
      const q0 = wrap(d.x * span + base * d.speed, span);
      const tl = gustLag(f.t, q0 - 40, v.W);
      const q = wrap(d.x * span + (f.t + gustTravel(tl) * 0.9) * d.speed, span);
      const x = q - 40 - f.px * 16;
      const y = v.H * d.y - (q / span) * v.H * 0.18 + Math.sin((f.t / 7) * TAU + d.phase) * 10 - f.py * 16;
      g.globalAlpha = f.enter * 0.85 * smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
      drawAt(g, sporeArt, x, y, d.size, d.size, Math.sin((f.t / 9) * TAU + d.phase) * 0.5);
    });
    g.globalAlpha = 1;
  }

  // The fox advances its own clock by the scene clock's step, pausing while
  // the email button is on screen.
  function tick(f) {
    const dt = lastT === null ? 0 : clamp(f.t - lastT, 0, 0.1);
    lastT = f.t;
    foxT += dt * (1 - f.live);
  }

  // ---- The closing limb at the foot of the page.

  // ---- 28 + 29 The closing limb with its landing beacon, aurora and the
  // astronaut fox.
  function drawLimbGroup(g, f) {
    const h = v.H * 0.62;
    const y = sy(5.45, f);
    if (y + h * 0.52 - 120 * u > v.H) return;
    const y0 = Math.max(0, Math.floor(y));
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;
    const cyc = y + h * 0.52 + R;
    const crest = (x) => cyc - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
    const slope = (x) => Math.atan((x - cx) / Math.sqrt(Math.max(1, R * R - (x - cx) ** 2)));
    g.globalAlpha = f.enter;
    offscreen(g, 1, 0, y0, v.W, v.H - y0, (s) => {
      // Aurora: curtains along the edge of the atmosphere, brighter with
      // each gust of solar wind.

      [["142,195,181", 26, 0], ["167,155,230", 46, 1.7], ["142,195,181", 64, 3.1]].forEach(([rgb, off, ph], i) => {
        s.lineWidth = (14 - i * 3) * u;
        s.lineCap = "round";
        for (let x = 0; x < v.W; x += 12) {
          const glowK = 0.35 + 0.65 * gust(gustLag(f.t, x, v.W));
          const wv = Math.sin(x * 0.012 + (f.t / 6) * TAU + ph) * 8 + Math.sin(x * 0.031 - (f.t / 4) * TAU) * 4;
          const top = crest(x) - off * u + wv;
          const a = (0.06 + 0.1 * glowK) * (0.6 + 0.4 * Math.sin(x * 0.02 + (f.t / 3) * TAU + ph));
          const grad = s.createLinearGradient(0, top - 30 * u, 0, top + 10 * u);
          grad.addColorStop(0, `rgba(${rgb},0)`);
          grad.addColorStop(0.7, `rgba(${rgb},${a.toFixed(3)})`);
          grad.addColorStop(1, `rgba(${rgb},0)`);
          s.strokeStyle = grad;
          s.beginPath();
          s.moveTo(x, top - 30 * u);
          s.lineTo(x, top + 10 * u);
          s.stroke();
        }
      });
      s.drawImage(limb, 0, y, v.W, h);
      for (let i = 0; i < 2; i++) {
        const mx = wrap(i * v.W * 0.6 + f.t * (6 + i * 3), v.W + 400) - 200;
        s.globalAlpha = 0.15 + 0.2 * breathe(f.t, 8, i * 3);
        drawAt(s, tealGlow, mx, crest(mx) - 4 + i * 12, v.W * 0.45, 26);
      }
      s.globalAlpha = 1;
      // Crystal spires on the crest, glinting in turn every 3.4 s and
      // flaring with each gust.
      crystals.forEach((c) => {
        const gx = c.x * v.W;
        const t = c.size * u;
        s.save();
        s.translate(gx, crest(gx) + 3);
        s.rotate(slope(gx));
        [[-0.25, 0.6, -0.2], [0, 1, 0], [0.22, 0.7, 0.18]].forEach(([dx, hh, rot]) => {
          s.save();
          s.translate(dx * t, 0);
          s.rotate(rot);
          const cg = s.createLinearGradient(-t * 0.12, 0, t * 0.12, 0);
          cg.addColorStop(0, "rgba(167,155,230,0.85)");
          cg.addColorStop(1, "rgba(207,224,255,0.6)");
          s.fillStyle = cg;
          s.beginPath();
          s.moveTo(-t * 0.1, 0);
          s.lineTo(0, -t * hh);
          s.lineTo(t * 0.1, 0);
          s.fill();
          s.restore();
        });
        const gl = Math.min(1, Math.pow(breathe(f.t, 3.4, c.p), 8) + Math.max(0, gustKick(gustLag(f.t, gx, v.W))) * 0.6);
        if (gl > 0.03) {
          s.globalAlpha = gl;
          drawAt(s, spark, 0, -t, 16 * u);
          s.globalAlpha = 1;
        }
        s.restore();
      });
      s.lineCap = "round";
      sprouts.forEach((sp) => {
        const gx = sp.x * v.W;
        const gy = crest(gx) + sp.d * u;
        const sway = Math.sin((f.t / 3) * TAU - gx * 0.012) * 0.16 * (1 + 1.5 * gust(gustLag(f.t, gx, v.W)));
        const hh = sp.h * u;
        const tx = gx + Math.sin(sway) * hh;
        const ty = gy - Math.cos(sway) * hh;
        s.strokeStyle = "rgba(92,143,136,0.8)";
        s.lineWidth = 1;
        s.beginPath();
        s.moveTo(gx, gy);
        s.lineTo(tx, ty);
        s.stroke();
        s.globalAlpha = 0.5 + 0.5 * breathe(f.t, 2.6, sp.p);
        s.fillStyle = sp.c;
        s.beginPath();
        s.arc(tx, ty, sp.r * u, 0, TAU);
        s.fill();
        s.globalAlpha = 1;
      });
      drawBeacon(s, f, crest);
      drawFox(s, f, crest, slope);
    });
    g.globalAlpha = 1;
  }

  function drawBeacon(s, f, crest) {
    // On desktops it stands in the right margin, clear of the text column.
    const x = v.desk ? v.right + (v.W - v.right) / 2 : v.W * 0.18;
    const gy = crest(x) + 12 * u;
    s.save();
    s.translate(x, gy);
    s.scale(u * 1.2, u * 1.2);
    s.strokeStyle = "#566377";
    s.lineWidth = 2;
    s.beginPath();
    s.moveTo(-6, 0);
    s.lineTo(-1.5, -34);
    s.moveTo(6, 0);
    s.lineTo(1.5, -34);
    s.moveTo(-4.5, -10);
    s.lineTo(3.5, -20);
    s.moveTo(4.5, -10);
    s.lineTo(-3.5, -20);
    s.stroke();
    s.fillStyle = "#c9d3d8";
    s.fillRect(-5, -40, 10, 6);
    s.fillStyle = "#3b4658";
    s.fillRect(-6, -34, 12, 2);
    const idle = 0.3 + 0.2 * breathe(f.t, 1.6);
    const k = wrap(f.t, 1.6) / 1.6;
    const pulse = bell(k / 0.4);
    const on = mix(idle, 0.35 + 0.65 * pulse, f.live);
    s.globalAlpha = on;
    drawAt(s, redLight, 0, -37, 14 + 22 * on);
    if (f.live > 0.02) {
      s.strokeStyle = "rgba(255,140,120,0.9)";
      s.lineWidth = 1;
      for (let j = 0; j < 2; j++) {
        const q = wrap(k + j * 0.5, 1);
        s.globalAlpha = f.live * (1 - q) * 0.7;
        s.beginPath();
        s.arc(0, -37, 6 + q * 40, 0, TAU);
        s.stroke();
      }
    }
    s.restore();
    s.globalAlpha = 1;
  }

  function drawFox(s, f, crest, slope) {
    const dist = (v.desk ? 150 : 100) * u;
    const x0 = (v.desk ? v.gapX - 20 : v.W * 0.58) - dist / 2;
    const ph = (TAU * foxT) / 9;
    const at = (q) => x0 + dist * (0.5 - 0.5 * Math.cos(q));
    const x = at(ph);
    const run = Math.abs(Math.sin(ph)) * (1 - f.live);
    let face = clamp(Math.sin(ph) * 5, -1, 1);
    const ground = (px) => crest(px) + 16 * u;
    if (f.btn && f.live > 0.01) {
      const toward = Math.sign(f.btn.left + f.btn.width / 2 - x) || 1;
      face = mix(face, toward, f.live);
    }
    s.fillStyle = "rgb(160,214,208)";
    for (let j = 1; j <= 14; j++) {
      const q = ph - ((j * 0.35) / 9) * TAU;
      const tx = at(q);
      s.globalAlpha = 0.4 * (1 - j / 15) ** 2 * Math.abs(Math.sin(q));
      s.beginPath();
      s.ellipse(tx + (j % 2 ? 2 : -2) * u, ground(tx) + 1, 1.6 * u, 0.8 * u, 0, 0, TAU);
      s.fill();
    }
    s.globalAlpha = 1;
    const fx = Math.abs(face) < 0.15 ? 0.15 * Math.sign(face || 1) : face;
    s.save();
    s.translate(x, ground(x));
    s.rotate(slope(x));
    s.scale(u * fx, u);
    drawFoxBody(s, f, run, f.live);
    s.restore();
  }

  // Astronaut fox body; sits (body tipped back, hind legs folded) while alert.
  function drawFoxBody(s, f, run, alert) {
    const p = (TAU * foxT) / 0.5;
    const bob = -Math.abs(Math.sin(p)) * 2 * run;
    // Digging for a sample every 8 s (not while alert).
    const dig = bell(wrap(f.t, 8) / 0.9) * (1 - alert);
    s.lineCap = "round";
    // While alert the fox sits: the body tips back round the front paws and
    // the hind legs fold.
    s.save();
    s.translate(12, 0);
    s.rotate(-0.38 * alert);
    s.translate(-12, 3 * alert);
    s.save();
    s.translate(-16, -16 + bob);
    s.rotate(-0.5 + Math.sin(p - 1.2) * 0.25 * run + Math.sin((f.t / 2) * TAU) * 0.1 + dig * 0.4);
    s.fillStyle = "#e5874a";
    s.beginPath();
    s.moveTo(0, 0);
    s.quadraticCurveTo(-14, -14, -32, -5);
    s.quadraticCurveTo(-22, 7, 0, 4);
    s.fill();
    s.fillStyle = "#fff6ec";
    s.beginPath();
    s.ellipse(-28, -3, 6, 4, 0.2, 0, TAU);
    s.fill();
    s.restore();
    const leg = (hx, ph, col) => {
      s.save();
      s.translate(hx, -10 + bob);
      const fold = hx < 0 ? alert : 0;
      s.rotate(Math.sin(ph) * 0.55 * run + (hx > 0 ? dig * Math.sin(f.t * TAU * 4) * 0.5 + alert * 0.38 : 0) - fold * 0.9);
      const len = 10 * (1 - 0.45 * fold);
      s.strokeStyle = col;
      s.lineWidth = 3.2;
      s.beginPath();
      s.moveTo(0, 0);
      s.lineTo(0, len);
      s.stroke();
      s.fillStyle = "#dfe6ee";
      s.beginPath();
      s.ellipse(0.8, len, 2.2, 1.5, 0, 0, TAU);
      s.fill();
      s.restore();
    };
    leg(10, p + 0.5, "#c86f38");
    leg(-10, p + Math.PI + 0.5, "#c86f38");
    s.save();
    s.translate(0, -16 + bob);
    s.fillStyle = "#ec9150";
    s.beginPath();
    s.ellipse(0, 0, 18, 8.5, 0, 0, TAU);
    s.fill();
    // Suit vest, chest lamp and the sample pouch.
    s.fillStyle = "#dfe6ee";
    s.beginPath();
    s.ellipse(4, 0, 11, 7.5, 0, 0, TAU);
    s.fill();
    s.fillStyle = "#5c6b80";
    s.beginPath();
    s.roundRect(-9, 0, 8, 7, 2);
    s.fill();
    s.fillStyle = MINT;
    s.fillRect(-7, 2, 4, 3);
    const tw = wrap(f.t, 1.6) / 1.6;
    const blink = Math.max(bell(tw / 0.18), bell((tw - 0.26) / 0.18));
    const lamp = mix(0.55 + 0.25 * breathe(f.t, 2.4), 0.2 + 0.8 * blink, alert);
    s.globalAlpha = lamp;
    drawAt(s, lampGlow, 11, -1, 14 + 12 * lamp);
    s.globalAlpha = 1;
    s.fillStyle = "#fff4d8";
    s.beginPath();
    s.arc(11, -1, 1.8, 0, TAU);
    s.fill();
    s.restore();
    leg(12, p, "#e5874a");
    leg(-8, p + Math.PI, "#e5874a");
    s.save();
    s.translate(18, -24 + bob);
    s.rotate(dig * 0.8 - alert * 0.2);
    s.fillStyle = "#e5874a";
    s.beginPath();
    s.moveTo(-4, -5);
    s.lineTo(-2, -15);
    s.lineTo(2, -6);
    s.moveTo(1, -6);
    s.lineTo(5, -14);
    s.lineTo(7, -4);
    s.fill();
    s.fillStyle = "#ec9150";
    s.beginPath();
    s.arc(0, 0, 7, 0, TAU);
    s.fill();
    s.beginPath();
    s.moveTo(4, -3);
    s.lineTo(13, 1.5);
    s.lineTo(4, 4);
    s.fill();
    s.fillStyle = "#fff6ec";
    s.beginPath();
    s.moveTo(2, 2);
    s.lineTo(11, 2.5);
    s.lineTo(3, 6);
    s.fill();
    s.fillStyle = "#14202c";
    s.beginPath();
    s.arc(13, 1.5, 1.4, 0, TAU);
    s.fill();
    s.beginPath();
    s.arc(3, -2, 1.1, 0, TAU);
    s.fill();
    // Glass helmet.
    const glass = s.createRadialGradient(-2, -6, 1, 2, -1, 15);
    glass.addColorStop(0, "rgba(255,255,255,0.35)");
    glass.addColorStop(0.7, "rgba(170,210,230,0.12)");
    glass.addColorStop(1, "rgba(207,224,255,0.4)");
    s.fillStyle = glass;
    s.beginPath();
    s.arc(3, -3, 14, 0, TAU);
    s.fill();
    s.strokeStyle = "rgba(207,224,255,0.85)";
    s.lineWidth = 1;
    s.stroke();
    s.strokeStyle = "rgba(255,255,255,0.8)";
    s.lineWidth = 1.4;
    s.beginPath();
    s.arc(3, -3, 10.5, -2.6, -1.9);
    s.stroke();
    s.fillStyle = "#c9d3d8";
    s.fillRect(-9, 6, 22, 3);
    s.restore();
    if (dig > 0.05) {
      for (let j = 0; j < 4; j++) {
        const q = wrap(f.t / 0.5 + j / 4, 1);
        s.globalAlpha = dig * (1 - q) * 0.6;
        drawAt(s, softStar, 26 + q * 10 * (j % 2 ? 1 : -0.4), -2 - q * 12, 4 + q * 6);
      }
      s.globalAlpha = 1;
    }
    s.restore();
  }



  // ---- R2 The Milky Way: a band of star dust laid diagonally across the
  // sky, turning a little as the page scrolls and breathing over 10 s.
  function drawMilkyWay(g, f, strength = 1) {
    const n = use("milkyway", f);
    if (!n) return;
    const w = Math.hypot(v.W, v.H) * 1.2;
    const h = Math.max(v.H * 0.46, 280);
    const ang = -0.42 + f.s * 0.2;
    g.globalAlpha = n.k * f.enter * strength * (0.8 + 0.2 * breathe(f.t, 10));
    g.save();
    g.translate(v.W * 0.5 - f.px * 3, v.H * 0.48 - f.py * 3);
    g.rotate(ang);
    g.drawImage(n.a, -w / 2, -h / 2, w, h);
    g.restore();
    g.globalAlpha = 1;
  }

  // ---- R4 A quiet meteor shower: four meteors fall from the same radiant,
  // one every 2.5 s, each in 0.9 s; where each one falls changes every lap.
  function drawMeteors(g, f) {
    const yc = sy(3.2, f);
    if (!seen(yc, v.H * 0.7)) return;
    const dx = -0.8;
    const dy = 0.6;
    for (let i = 0; i < 4; i++) {
      const off = i * 2.5 + hash(i + 1) * 0.6;
      const lap = Math.floor((f.t - off) / 10);
      const k = (f.t - off - lap * 10) / 0.9;
      if (k < 0 || k > 1) continue;
      const sx = v.W * (0.3 + 0.65 * hash(i * 7 + lap * 13.1));
      const sy0 = yc - v.H * 0.35 + v.H * 0.4 * hash(i * 3 + lap * 5.7 + 1);
      const d = (220 + 120 * hash(i + lap * 2.3)) * u * easeOut(k);
      const x = sx + dx * d - f.px * 6;
      const y = sy0 + dy * d - f.py * 6;
      const fade = Math.sin(Math.PI * k);
      streak(g, x, y, -dx, -dy, (40 + 130 * fade) * u, 1.4 * u, IVORY, 0.85 * fade * f.enter);
      g.globalAlpha = fade * f.enter;
      drawAt(g, softStar, x, y, 14 * u);
    }
    g.globalAlpha = 1;
  }

  // ---- P1 Comet: its head runs a screen-wide figure-eight (10 s a lap); the
  // straight ion tail always points away from the Dawn Star, and the curved
  // dust tail bends back along its path.
  function cometAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    return [cx - Ax * Math.sin(th), cy + Ay * Math.sin(2 * th)];
  }

  function drawComet(g, f) {
    const y = sy(2.7, f);
    const Ay = v.H * 0.09;
    if (!seen(y, Ay + 160 * u)) return;
    const cx = v.W * 0.5 - f.px * 6;
    const cy = y - f.py * 6;
    const Ax = v.W * 0.36;
    const [x, hy] = cometAt(f.t, cx, cy, Ax, Ay);
    const [px, py] = cometAt(f.t - 0.05, cx, cy, Ax, Ay);
    let ax = x - sunNow.x;
    let ay = hy - sunNow.y;
    const al = Math.hypot(ax, ay) || 1;
    ax /= al;
    ay /= al;
    let vx = px - x;
    let vy = py - hy;
    const vl = Math.hypot(vx, vy) || 1;
    vx /= vl;
    vy /= vl;
    const a = f.enter;
    // Dust tail: warm, curving from anti-star towards the path behind.
    let tx = x;
    let ty = hy;
    for (let j = 1; j <= 14; j++) {
      const m = 0.15 + j * 0.045;
      let dx = mix(ax, vx, m);
      let dy = mix(ay, vy, m);
      const dl = Math.hypot(dx, dy) || 1;
      tx += (dx / dl) * 11 * u;
      ty += (dy / dl) * 11 * u;
      g.globalAlpha = a * 0.5 * (1 - j / 15);
      drawAt(g, lampGlow, tx, ty, (10 + j * 2.2) * u);
    }
    streak(g, x, hy, ax, ay, 200 * u, 2.4 * u, "190,215,255", 0.7 * a);
    streak(g, x, hy, ax, ay, 120 * u, 1 * u, "235,242,255", 0.8 * a);
    const pulse = breathe(f.t, 2);
    g.globalAlpha = a * (0.5 + 0.3 * pulse);
    drawAt(g, coldHalo, x, hy, (46 + 10 * pulse) * u);
    g.globalAlpha = a;
    drawAt(g, spark, x, hy, 16 * u);
    g.globalAlpha = 1;
  }

  // ---- P2 Star whale: swims across the whole sky (one crossing in about
  // half a minute), a nebula body outlined in constellation lines, rolling
  // in a 4 s wave; every 8 s it blows a fountain of stars.
  function drawWhale(g, f) {
    const zk = u * 1.5;
    const y0 = sy(3.6, f) + Math.sin((f.t / 9) * TAU) * 14 * zk - f.py * 8;
    if (!seen(y0, 150 * zk)) return;
    const len = 270 * zk;
    const span = v.W + len * 2;
    const hx = wrap(f.t * (v.W / 26) + span * 0.35, span) - len * 0.6 - f.px * 8;
    const w = whaleShape(hx, y0, len, zk, f.t);
    const a = f.enter;
    // Nebula light inside, a translucent body, then constellation lines.
    w.spine.forEach((p, i) => {
      if (i % 2) return;
      g.globalAlpha = a * 0.3;
      drawAt(g, i % 6 ? violetGlow : tealGlow, p.x, p.y, p.w * 4.2, p.w * 3.2);
    });
    const grad = g.createLinearGradient(0, y0 - 34 * zk, 0, y0 + 40 * zk);
    grad.addColorStop(0, "rgba(170,170,240,0.34)");
    grad.addColorStop(0.55, "rgba(110,130,210,0.24)");
    grad.addColorStop(1, "rgba(90,200,190,0.2)");
    g.save();
    g.globalAlpha = a;
    g.shadowColor = "rgba(150,160,255,0.6)";
    g.shadowBlur = 18 * zk;
    g.fillStyle = grad;
    g.fill(w.path);
    g.restore();
    g.globalAlpha = a;
    g.strokeStyle = `rgba(${IVORY},0.55)`;
    g.lineWidth = 1.1;
    g.stroke(w.path);
    g.strokeStyle = `rgba(${IVORY},0.25)`;
    w.grooves.forEach(([p, q, r]) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(q[0], q[1], r[0], r[1]);
      g.stroke();
    });
    // Stars on the outline twinkle from head to tail.
    [...w.top.filter((_, i) => i % 4 === 2), ...w.bot.filter((_, i) => i % 5 === 3), ...w.flukeTips, w.finTip].forEach(([x, y], i) => {
      const tw = Math.pow(breathe(f.t, 2.4, -i * 0.09), 6);
      g.globalAlpha = a * (0.6 + 0.4 * tw);
      drawAt(g, softStar, x, y, (10 + 8 * tw) * zk);
    });
    g.globalAlpha = a;
    drawAt(g, spark, w.eye[0], w.eye[1], 13 * zk);
    // The fountain: six stars rise and arc out, every 8 s.
    const k = wrap(f.t, 8);
    if (k < 2.2) {
      const q = k / 2.2;
      const [bx, by] = w.blow;
      for (let j = 0; j < 6; j++) {
        const s = (j - 2.5) / 2.5;
        const rise = Math.sin(Math.PI * Math.min(1, q * 1.2)) * 70 * zk;
        g.globalAlpha = a * bell(q);
        drawAt(g, softStar, bx + s * 40 * zk * q, by - rise * (1 - Math.abs(s) * 0.3), 10 * zk);
      }
    }
    g.globalAlpha = 1;
  }

  // ---- P3 Cygnus, the Swan: nine stars and their lines fly home right to
  // left, the wings beating on a 2.2 s stroke; Albireo at the beak shows its
  // gold and blue pair.
  function drawCygnus(g, f) {
    const y0 = sy(4.5, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 140 * u)) return;
    const k = 1.7 * u;
    const span = v.W + 260 * k;
    const x0 = v.W + 120 * k - wrap(f.t * (v.W / 22) + span * 0.6, span) - f.px * 8;
    const flap = Math.sin(TAU * (f.t / 2.2));
    const wy = 0.6 + 0.4 * flap;
    const P = {
      deneb: [52, 0],
      sadr: [0, 0],
      eta: [-30, 1],
      albireo: [-64, -2],
      delta: [-4, -26 * wy],
      kappa: [6 - 6 * flap, -54 * wy],
      gienah: [-4, 26 * wy],
      zeta: [6 - 6 * flap, 54 * wy],
    };
    const at = ([x, y]) => [x0 + x * k, y0 + y * k];
    const a = f.enter;
    g.globalAlpha = a * 0.3;
    drawAt(g, violetGlow, x0, y0, 150 * k, 70 * k);
    g.strokeStyle = `rgba(${IVORY},0.45)`;
    g.lineWidth = 1;
    g.beginPath();
    [["deneb", "sadr", "eta", "albireo"], ["kappa", "delta", "sadr", "gienah", "zeta"]].forEach((line) =>
      line.forEach((n, i) => {
        const [x, y] = at(P[n]);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      }),
    );
    g.globalAlpha = a;
    g.stroke();
    Object.entries(P).forEach(([n, pt], i) => {
      const [x, y] = at(pt);
      const tw = Math.pow(breathe(f.t, 2.6, i * 0.3), 4);
      const big = n === "deneb" ? 1.6 : n === "sadr" ? 1.3 : 1;
      g.globalAlpha = a * (0.7 + 0.3 * tw);
      drawAt(g, softStar, x, y, (12 + 6 * tw) * big * u);
    });
    const [bx, by] = at(P.albireo);
    g.globalAlpha = a * 0.9;
    drawAt(g, sunGlow, bx - 2 * u, by, 14 * u);
    drawAt(g, coldHalo, bx + 3 * u, by + 2 * u, 12 * u);
    g.globalAlpha = 1;
  }

  // ---- Passes. The backdrop slides in underneath, nearest layer first.
  function back(g, f) {
    prepare(f.cam);
    sunNow = sunPos(f);
    drawLimbGroup(g, f);
    drawPuffs(g, f, 0, 0.6);
    drawBlinkers(g, f);
    drawStar(g, f);
    drawStars(g, f);
    drawMilkyWay(g, f, 0.6);
    drawNebula(g, f);
  }

  function objects(g, f) {
    tick(f);
    // The Milky Way again, brighter, among the objects: it glows in the open
    // sky and is dissolved behind the text columns with them.
    drawMilkyWay(g, f, 0.9);
    drawMeteors(g, f);
    drawDragon(g, f);
    drawMantas(g, f);
    drawPaperPlane(g, f);
    drawComet(g, f);
    drawWhale(g, f);
    drawCygnus(g, f);
    drawSpores(g, f);
  }

  function front(g, f) {
    drawPuffs(g, f, 0.6, 2);
  }

  resize(view);
  return { resize, objects, front, back };
}

// ---- Sprites, painted once.

function tintPuff(img, i) {
  const c = makeCanvas(img.naturalWidth, img.naturalHeight);
  const g = c.getContext("2d");
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = "source-atop";
  const grad = g.createLinearGradient(0, 0, c.width, c.height);
  const pair = [
    ["#8d7fd6", "#5fa7a0"],
    ["#5fa7a0", "#6c86c9"],
    ["#b58ccf", "#6c86c9"],
  ][i];
  grad.addColorStop(0, pair[0]);
  grad.addColorStop(1, pair[1]);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

// 7 Diffraction spikes: four long, twelve short, thin and cool.
function paintSpikes() {
  return sprite(400, 400, (g) => {
    g.translate(200, 200);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const main = i % 4 === 0;
      const len = main ? 196 : 70 + (i % 3) * 24;
      const w = main ? 0.012 : 0.008;
      const grad = g.createRadialGradient(0, 0, 8, 0, 0, len);
      grad.addColorStop(0, `rgba(226,236,255,${main ? 0.9 : 0.6})`);
      grad.addColorStop(1, "rgba(226,236,255,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(Math.cos(a - w * 6) * 8, Math.sin(a - w * 6) * 8);
      g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      g.lineTo(Math.cos(a + w * 6) * 8, Math.sin(a + w * 6) * 8);
      g.fill();
    }
  });
}

function paintSpore() {
  return sprite(24, 24, (g) => {
    const grad = g.createRadialGradient(12, 12, 0, 12, 12, 12);
    grad.addColorStop(0, "rgba(220,255,246,1)");
    grad.addColorStop(0.25, "rgba(142,195,181,0.75)");
    grad.addColorStop(1, "rgba(142,195,181,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 24, 24);
    g.strokeStyle = "rgba(207,224,255,0.7)";
    g.lineWidth = 0.6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      g.beginPath();
      g.moveTo(12 + Math.cos(a) * 3, 12 + Math.sin(a) * 3);
      g.lineTo(12 + Math.cos(a) * 9, 12 + Math.sin(a) * 9);
      g.stroke();
    }
  });
}


