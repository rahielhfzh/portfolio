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
  decay,
  createFx,
  clipGlow,
  norm,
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
  orcaShape,
  dragonBody,
  dragonLeg,
  paintLeg,
  strokeStrand,
  dragonHeadPaths,
  strand,
} from "./kit.js";
import {
  carry,
  dragonGaze,
  dragonMind,
  dragonStep,
  dragonTap,
  drift,
  flockMind,
  flockNext,
  flockShy,
  flockStep,
  onDragon,
  onFlock,
  push,
} from "./react.js";

const IVORY = "236,233,226";
const TEAL = "142,195,181";

// The three halo rings: radius (in R) and seconds per turn.
const RING_K = [1.75, 2.6, 3.7];
const RING_P = [8, 9, 10];

// Aurora curtains (colour, height above the limb, phase); crystal spires
// (offset, height, lean); Cygnus's stars in drawing order and its two lines.
const AURORA = [
  ["142,195,181", 26, 0],
  ["167,155,230", 46, 1.7],
  ["142,195,181", 64, 3.1],
];

const SPIRES = [
  [-0.25, 0.6, -0.2],
  [0, 1, 0],
  [0.22, 0.7, 0.18],
];

const CYG_LINES = [
  [0, 1, 2, 3],
  [5, 4, 1, 6, 7],
]; // deneb-sadr-eta-albireo; kappa-delta-sadr-gienah-zeta

const cygX = new Float64Array(8);
const cygY = new Float64Array(8);

// The aurora's vertical fade for one colour, painted once.
const auroraFades = {};

function auroraFade(rgb) {
  if (!auroraFades[rgb]) {
    const c = makeCanvas(4, 128);
    const g = c.getContext("2d");
    const grad = g.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, `rgba(${rgb},0)`);
    grad.addColorStop(0.7, `rgba(${rgb},1)`);
    grad.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = grad;
    g.fillRect(0, 0, 4, 128);
    auroraFades[rgb] = c;
  }
  return auroraFades[rgb];
}

// Stars printed on the paper plane's chart.
const CHART_STARS = [
  [-12, -8],
  [-4, -6],
  [6, -4],
  [-14, -3],
  [0, 7],
  [-8, 6],
];

// A filled triangle (the paper plane's folds).
function tri(g, color, x0, y0, x1, y1, x2, y2) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.lineTo(x2, y2);
  g.fill();
}

// Where a path helper (dragonAt, planeAt, ...) puts its point: a typed pair,
// so asking for a point allocates nothing.
const AT = new Float64Array(2);

// How much of the sun's core (halos, rings, disc) is dissolved, evenly.
const CORE_VEIL = 0.55;

// Neck mane and tail tuft colours, alternating.
const HAIR = ["rgba(167,155,230,0.9)", "rgba(142,195,181,0.85)"];
const MINT = "#8ec3b5";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const art = store(onAsset);

  // Assets are only fetched and prepared once the camera comes near their
  // place ("at", in viewport heights; null means always).
  const plans = [];
  const add = (name, at, make) => plans.push({ name, at, make });

  const prepare = (cam) =>
    plans.forEach((p) => {
      if (p.at === null || Math.abs(p.at - cam - 0.5) < 1.7)
        art.load(p.name, p.make);
    });

  const use = (name, f) => art.use(name, f);
  add("nebula", null, () => texture("nebula"));
  add("milkyway", null, () => texture("milkyway"));

  const softStar = glow(IVORY, [
    [0, 1],
    [0.12, 0.55],
    [0.35, 0.1],
    [1, 0],
  ]);

  const spark = glow("246,250,255", [
    [0, 1],
    [0.15, 0.8],
    [0.4, 0.2],
    [1, 0],
  ]);

  const coldHalo = glow("170,200,255", [
    [0, 0.9],
    [0.2, 0.5],
    [0.5, 0.16],
    [1, 0],
  ]);

  const iceHalo = glow("226,236,255", [
    [0, 1],
    [0.3, 0.6],
    [1, 0],
  ]);

  const sunGlow = glow("255,214,160", [
    [0, 1],
    [0.16, 0.6],
    [0.4, 0.14],
    [1, 0],
  ]);

  const tealGlow = glow(TEAL, [
    [0, 0.9],
    [0.3, 0.3],
    [1, 0],
  ]);

  const violetGlow = glow("167,155,230", [
    [0, 0.9],
    [0.35, 0.3],
    [1, 0],
  ]);

  const lampGlow = glow("255,222,160", [
    [0, 1],
    [0.2, 0.55],
    [1, 0],
  ]);

  const redLight = glow("255,120,110", [
    [0, 1],
    [0.25, 0.5],
    [1, 0],
  ]);

  // Responses to taps, holds and the mouse (input.js): a fixed pool drawn
  // in the front pass with sprites from this list (by index), never brighter
  // than half, so a response never covers the text.
  const FX = [softStar, spark, tealGlow, violetGlow, iceHalo];
  const fx = createFx(view.desk ? 48 : 24, FX, 0.5);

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
          rim: [
            paintRim(img, "214,228,255", 1),
            paintRim(img, "214,228,255", -1),
          ],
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
      {
        n: area / 3400,
        size: [0.35, 0.75],
        a: [0.3, 0.65],
        depth: 0.1,
        sway: 3,
      },
      {
        n: area / 8500,
        size: [0.6, 1.1],
        a: [0.45, 0.85],
        depth: 0.2,
        sway: 7,
      },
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
        // Pushed by taps, breath and the mouse (react.js); where last drawn.
        ox: 0,
        oy: 0,
        ovx: 0,
        ovy: 0,
        sx: -999,
        sy: -999,
      };
    });

    spores = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
      x: (i + r() * 0.6) / (v.desk ? 9 : 5),
      y: 0.35 + r() * 0.5,
      speed: 14 + r() * 12,
      size: (22 + r() * 8) * (v.desk ? 1 : 0.85),
      phase: r() * TAU,
      ox: 0,
      oy: 0,
      ovx: 0,
      ovy: 0,
      sx: -999,
      sy: -999,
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
        tone < 0.72
          ? "rgb(236,233,226)"
          : tone < 0.88
            ? "rgb(176,200,240)"
            : "rgb(250,214,176)";

      g.globalAlpha = mix(a[0], a[1], r());
      g.beginPath();
      g.arc(r() * v.W, r() * v.H, mix(size[0], size[1], r()), 0, TAU);
      g.fill();
    }

    // Stars are dimmed once, when painted, by the same even veil as the sky
    // objects, so the gap between the columns is no brighter than they are.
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
    for (let n = 0; n < starLayers.length; n++) {
      const l = starLayers[n];
      const y =
        -(((f.cam * l.depth * v.H + f.t * l.depth * 1.5) % v.H) + v.H) % v.H;
      const x = -f.px * l.sway;
      const oy = -f.py * l.sway;
      g.drawImage(l.img, x, y + oy, v.W, v.H);
      g.drawImage(l.img, x, y + oy + v.H, v.W, v.H);
    }

    g.globalAlpha = 1;
  }

  // ---- 2 Twinkling stars: sine-squared, bigger when bright, drifting up
  // 4–10 px/s and swaying over 6 s.
  function drawBlinkers(g, f) {
    for (let n = 0; n < blinkers.length; n++) {
      const b = blinkers[n];
      let tw = Math.pow(breathe(f.t, b.period, b.phase), 2);
      const rise = 4 + (b.phase % 1) * 6;
      const y =
        wrap(b.y * v.H - f.t * rise - f.cam * v.H * 0.3 * b.depth, v.H + 40) -
        20;
      const x = b.x * v.W + Math.sin((f.t / 6) * TAU + b.phase) * 10;

      // The flare's shock ring lights each star as it passes.
      if (star.ring >= 0) tw = Math.max(tw, ringGlow(x, y));
      g.globalAlpha = f.enter * (0.12 + 0.78 * tw);
      drawAt(
        g,
        softStar,
        x - f.px * 10 * b.depth,
        y - f.py * 10 * b.depth,
        b.size * (1.2 + 1.2 * tw),
      );
    }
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
    g.drawImage(
      n.a,
      (v.W - w) / 2 + drift - f.px * 5,
      -v.H * 0.1 - f.s * v.H * 0.75 - f.py * 5,
      w,
      h,
    );

    g.globalAlpha = 1;
  }

  // ---- 4 Nebula puffs, breathing and pushed by the solar wind.
  function drawPuffs(g, f, from, to) {
    const base = f.t + gustTravel(f.t) * 1.2;
    const lit = v.desk ? 1 : 0;
    for (let n = 0; n < field.length; n++) {
      const c = field[n];
      if (c.depth < from || c.depth >= to) continue;

      const it = puffs[c.kind];
      if (!it) continue;

      if (it.born === null) it.born = f.real;
      const breath = 1 + 0.03 * Math.sin((f.t / 8) * TAU + c.phase);
      const h = c.w * 0.46 * breath;
      const y = (c.y - f.cam * c.depth) * v.H - f.py * 14 * c.depth;
      if (!seen(y, h)) continue;

      const span = v.W + c.w * 2;

      // R3: the solar wind reaches each puff when its travelling front does.
      const x0 = wrap(c.x * span + base * c.speed, span) - c.w;
      const tl = gustLag(f.t, x0, v.W);

      const x =
        wrap(c.x * span + (f.t + gustTravel(tl) * 1.2) * c.speed, span) -
        c.w -
        f.px * 14 * c.depth;

      const a =
        f.enter * (0.16 + 0.14 * c.depth) * clamp((f.real - it.born) / 1.2);
      g.globalAlpha = a;

      g.save();
      g.translate(x + c.ox, y + c.oy);
      c.sx = x + c.ox;
      c.sy = y + c.oy;
      g.scale(c.flip * breath * (1 + 0.04 * gust(tl)), 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);

      // R5: the side facing the Dawn Star catches its light.
      if (lit > 0) {
        const near =
          1 -
          smooth(
            0,
            Math.max(v.W, v.H) * 0.75,
            norm(x - sunNow.x, y - sunNow.y),
          );
        if (near > 0.02) {
          const right = sunNow.x > x;
          g.globalAlpha = Math.min(1, a * 1.3) * (0.3 + 0.7 * near);
          g.drawImage(
            it.rim[right === c.flip > 0 ? 0 : 1],
            -c.w / 2,
            -h / 2,
            c.w,
            h,
          );
        }
      }
      g.restore();
    }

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

    sunNow.x = x;
    sunNow.y = y;
    sunNow.R = R;
  }

  function drawStar(g, f) {
    const { x, y, R } = sunNow;
    const cold = 1 - smooth(0, 0.8, f.s);
    const big = Math.max(v.W, v.H);

    // The core (the 7R and 3.6R halos, the three rings and the disc) is painted
    // apart and dissolved evenly by CORE_VEIL, so text over it stays readable
    // and the glow has no edge at the text columns; it still sits in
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

      for (let i = 0; i < 3; i++) {
        const k = RING_K[i];
        const rr = R * k * (1 + Math.sin((f.t / 9) * TAU - i * 0.9) * 0.02);
        const dir = i === 1 ? -1 : 1;
        const a = (dir * TAU * f.t) / RING_P[i] + i * 2.2;
        const col = i === 1 ? "rgb(142,195,181)" : "rgb(207,224,255)";

        s.lineWidth = 1;
        s.globalAlpha = f.enter * (0.5 - i * 0.12);
        s.strokeStyle = "rgb(236,233,226)";
        s.beginPath();
        s.arc(x, y, rr, 0, TAU);
        s.stroke();
        s.lineWidth = 2;
        for (let j = 0; j < 6; j++) {
          const a0 = a - dir * (j + 1) * 0.07;
          const a1 = a - dir * j * 0.07;
          s.globalAlpha = f.enter * 0.55 * (1 - j / 6);
          s.strokeStyle = col;
          s.beginPath();
          s.arc(x, y, rr, Math.min(a0, a1), Math.max(a0, a1));
          s.stroke();
        }

        s.globalAlpha = f.enter * (0.9 - i * 0.15);
        s.fillStyle = col;
        s.beginPath();
        s.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, 2.6, 0, TAU);
        s.fill();
      }

      s.globalAlpha = f.enter * 0.62;
      drawAt(s, disc, x, y, R * 2.14);

      // Dimmed evenly, so the glow fades out round instead of being cut
      // off in straight lines at the edges of the text columns.
      s.globalCompositeOperation = "destination-out";
      s.globalAlpha = CORE_VEIL;
      s.fillStyle = "#000";
      s.fillRect(0, 0, v.W, v.H);
    });

    // Spikes span the screen, so they are not veiled; they are kept dim
    // enough for the text instead.
    // A tap flares the spikes: brighter and a little longer (react below).
    const flare = star.kick;
    g.globalAlpha = flare
      ? Math.min(1, f.enter * 0.3 * (1 + 1.2 * flare))
      : f.enter * 0.3;
    drawAt(
      g,
      spikes,
      x,
      y,
      big * 0.8 * (1 + 0.15 * flare),
      big * 0.8 * (1 + 0.15 * flare),
      f.t * 0.06,
    );

    g.globalAlpha = f.enter * 0.2;
    drawAt(g, spikes, x, y, big * 0.6, big * 0.6, -f.t * 0.08 + 0.2);
    g.globalAlpha = f.enter * (0.25 + 0.4 * cold);
    drawAt(g, coldHalo, x, y, big * 1.1, big * 0.75);
    g.globalAlpha = 1;
  }

  // ---- Sky wanderers (veiled evenly across the screen).

  // 31 Star dragon: 20 stars joined by constellation lines follow the head
  // along a screen-wide figure-eight (10 s a lap) chasing a pearl of light;
  // a wave runs down the body, a nebula ribbon mane and whiskers trail, and
  // the body stars twinkle in turn from head to tail.
  // Where the dragon's path is at time t, written to AT.
  function dragonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    AT[0] = cx + Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  // The spine's samples, reused every frame.
  const spine = [];

  function drawDragon(g, f) {
    // Star dragon: a dark serpent lit from within by the nebula, a violet
    // crest, a teal-lit belly, stars along the spine and an ivory head.
    const zk = u * 1.5;
    const y = sy(0.95, f);
    const Ay = v.H * 0.12;
    if (!seen(y, Ay + 160 * zk)) return;

    const cx = v.W * 0.5 - f.px * 4;
    const cy = y - f.py * 4;
    const Ax = v.W * 0.38;

    // 40 spine samples trail the head by 1.95 s along its path, with a
    // serpentine wave travelling down the body.
    const N = 36;

    // Its path runs on its own clock, sped ahead by a sprint (react.js).
    const T = f.t + dm.lead;
    for (let i = 0; i < N; i++) {
      const tt = T - i * 0.046;
      dragonAt(tt, cx, cy, Ax, Ay);
      const px = AT[0];
      const py = AT[1];
      dragonAt(tt - 0.02, cx, cy, Ax, Ay);
      const ang = Math.atan2(py - AT[1], px - AT[0]);
      const s = i / (N - 1);

      const wave =
        Math.sin(TAU * (f.t / 3.2) - s * 11) *
        15 *
        zk *
        (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, s * 1.4)));

      const p =
        spine[i] ||
        (spine[i] = {
          x: 0,
          y: 0,
          ang: 0,
          r: 0,
          side: 0,
          nx: 0,
          ny: 0,
          tx: 0,
          ty: 0,
        });
      p.x = px - Math.sin(ang) * wave;
      p.y = py + Math.cos(ang) * wave;
      p.ang = ang;
    }

    spine.length = N;
    const R = 20 * zk;
    spine.t = f.t;
    const d = dragonBody(spine, R);
    const hp = dragonHeadPaths();
    const h = spine[0];
    const hs = h.side >= 0 ? Math.max(0.3, h.side) : Math.min(-0.3, h.side);
    const jaw = 0.06 + 0.06 * breathe(f.t, 3);

    // The head turns a little toward a cursor that comes near.
    const hx = h.x + h.tx * R * 0.25;
    const hy = h.y + h.ty * R * 0.25;
    dragonGaze(dm, f, hx, hy, h.ang, 220 * u);
    const hang = h.ang + dm.gaze;

    // Head frame: x along the heading, y rolled with the body.
    const inHead = () => {
      g.save();
      g.translate(hx, hy);
      g.rotate(hang);
      g.scale(zk * 1.95, zk * 1.95 * hs);
    };

    const leg0 = dragonLeg(d.legs[0], R * 1.45, f.t);
    const leg1 = dragonLeg(d.legs[1], R * 1.45, f.t);
    dragonAt(T + 0.35, cx, cy, Ax, Ay);
    const ex = AT[0];
    const ey = AT[1];
    const pulse = breathe(f.t, 2);
    const a = 0.66 * f.enter;

    g.lineCap = "round";
    g.lineJoin = "round";

    // The pearl brightens for a near cursor (hover) or a tap.
    const glowUp = 0.3 * dm.near + 0.6 * dm.flash;
    g.globalAlpha = glowUp
      ? Math.min(1, a * (0.6 + 0.4 * pulse) * (1 + glowUp))
      : a * (0.6 + 0.4 * pulse);
    drawAt(g, sunGlow, ex, ey, (40 + 16 * pulse) * zk * (1 + 0.2 * dm.near));
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * zk);

    // Nebula haze along the body.
    for (let i = 0; i < N; i += 3) {
      const p = spine[i];
      g.globalAlpha = a * 0.24;
      drawAt(
        g,
        i % 2 ? violetGlow : tealGlow,
        p.x,
        p.y,
        (p.r || R) * 4,
        (p.r || R) * 3,
        p.ang,
      );
    }

    inHead();
    for (let k = 0; k < hp.maneRoots.length; k++) {
      g.strokeStyle =
        k % 2 ? "rgba(142,195,181,0.8)" : "rgba(167,155,230,0.85)";
      g.lineWidth = 2.6 - k * 0.3;
      g.globalAlpha = a;
      strokeStrand(
        g,
        strand(hp.maneRoots[k], 34 + k * 5, 8, f.t, k * 0.7, 0.12 * (k - 1.5)),
      );
    }
    g.restore();

    // Neck mane and tail tuft, behind the body.
    for (let i = 0; i < d.mane.length + d.tailFan.length; i++) {
      const tail = i >= d.mane.length;
      g.strokeStyle = HAIR[(tail ? i - d.mane.length + 1 : i) % 2];
      g.lineWidth = 2.2 * zk;
      g.globalAlpha = a * 0.85;
      strokeStrand(g, tail ? d.tailFan[i - d.mane.length] : d.mane[i]);
    }

    g.save();
    g.globalAlpha = a;
    g.shadowColor = "rgba(140,150,255,0.6)";
    g.shadowBlur = 14 * zk;
    g.fillStyle = "rgba(24,30,64,0.72)";
    g.fill(d.body);
    g.restore();

    g.globalAlpha = a * 0.85;
    g.fillStyle = "rgba(167,155,230,0.85)";
    g.fill(d.crest);
    g.fillStyle = "rgba(142,195,181,0.32)";
    g.fill(d.belly);
    g.strokeStyle = "rgba(142,195,181,0.4)";
    g.lineWidth = 0.8 * zk;
    for (let i = 0; i < d.scales.length; i++) {
      const sc = d.scales[i];
      const p = sc[0];
      const q = sc[1];
      const c = sc[2];

      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(
        c.x - c.tx * c.r * 0.5,
        c.y - c.ty * c.r * 0.5,
        q[0],
        q[1],
      );
      g.stroke();
    }

    g.globalAlpha = a * 0.6;
    g.strokeStyle = "rgb(236,233,226)";
    g.lineWidth = 0.9;
    g.stroke(d.body);

    // Stars along the spine twinkle from head to tail.
    for (let i = 2; i < N; i += 4) {
      const p = spine[i];
      const tw = Math.pow(breathe(f.t, 2, -i * 0.04), 6);
      g.globalAlpha = dm.flash
        ? a * Math.min(1, 0.6 + 0.4 * tw + 0.5 * dm.flash)
        : a * (0.6 + 0.4 * tw);
      drawAt(g, softStar, p.x, p.y, p.r * (0.9 + 0.7 * tw));
    }

    g.globalAlpha = a;
    paintLeg(
      g,
      leg0,
      "rgba(30,36,76,0.92)",
      "rgba(236,233,226,0.6)",
      "rgba(167,155,230,0.8)",
      "rgba(236,233,226,0.85)",
      zk,
    );

    paintLeg(
      g,
      leg1,
      "rgba(30,36,76,0.92)",
      "rgba(236,233,226,0.6)",
      "rgba(167,155,230,0.8)",
      "rgba(236,233,226,0.85)",
      zk,
    );

    inHead();
    {
      g.globalAlpha = a;
      g.strokeStyle = "rgba(236,233,226,0.85)";
      g.lineWidth = 2.6;
      g.stroke(hp.antler);

      g.save();
      g.translate(5, 1.5);
      g.globalAlpha = a * 0.6;
      g.stroke(hp.antler);
      g.restore();

      g.save();
      g.translate(1, 3);
      g.rotate(jaw);
      g.translate(-1, -3);
      g.fillStyle = "rgba(40,48,96,0.85)";
      g.fill(hp.jaw);
      g.fillStyle = "rgb(236,233,226)";
      g.fill(hp.fangs);
      g.restore();

      g.fillStyle = "rgba(30,36,76,0.9)";
      g.fill(hp.head);
      g.strokeStyle = "rgba(236,233,226,0.75)";
      g.lineWidth = 0.8;
      g.stroke(hp.head);
      g.strokeStyle = "rgba(167,155,230,0.9)";
      g.lineWidth = 1.5;
      g.stroke(hp.brow);
      g.strokeStyle = "rgba(236,233,226,0.6)";
      g.lineWidth = 0.8;
      g.stroke(hp.nostril);
      drawAt(g, spark, hp.eye[0], hp.eye[1], 9);
      g.strokeStyle = "rgba(167,155,230,0.85)";
      for (let k = 0; k < hp.whiskerRoots.length; k++) {
        g.lineWidth = 1.4 - k * 0.3;
        strokeStrand(
          g,
          strand(
            hp.whiskerRoots[k],
            46 - k * 8,
            10,
            f.t,
            k * 1.1,
            0.18 + k * 0.1,
          ),
        );
      }

      g.strokeStyle = "rgba(167,155,230,0.85)";
      g.lineWidth = 1.3;
      g.stroke(hp.beard);
    }
    g.restore();

    // Where it is now, for taps and its breath.
    dm.seen = true;
    dm.hx = hx;
    dm.hy = hy;
    dm.dx = Math.cos(hang);
    dm.dy = Math.sin(hang);
    dm.mx = hx + dm.dx * 33 * zk * 1.95;
    dm.my = hy + dm.dy * 33 * zk * 1.95;
    if (dm.breath > 0 && !f.calm) breathOut(f, zk);
    else breathAcc = 0;
    g.globalAlpha = 1;
  }

  // 38 A murmuration of 24 small mantas: V, circle, spiral, wave and back
  // within 10 s, flapping and gliding in turn.
  const FORM = (n, i, t) => {
    if (n === 0) {
      const row = (i + 1) >> 1;
      AT[0] = -row * 16;
      AT[1] = (i % 2 ? 1 : -1) * row * 9;
      return;
    }

    if (n === 1) {
      const a = (i / 24) * TAU + t * 0.5;
      AT[0] = Math.cos(a) * 90;
      AT[1] = Math.sin(a) * 40;
      return;
    }

    if (n === 2) {
      const a = i * 0.55 + t * 0.4;
      const r = 8 + i * 4;
      AT[0] = Math.cos(a) * r * 1.4;
      AT[1] = Math.sin(a) * r * 0.6;
      return;
    }

    AT[0] = (i - 11.5) * 14;
    AT[1] = Math.sin(i * 0.6 + (TAU * t) / 2.5) * 14;
  };

  function drawMantas(g, f) {
    const y = sy(0.45, f);
    if (!seen(y, 160 * u)) return;

    const cx = v.W * 0.5 + Math.sin((f.t / 10) * TAU) * v.W * 0.22 - f.px * 6;
    const cy = y + Math.sin((f.t / 5) * TAU) * 12 - f.py * 6;
    const dir = clamp(Math.cos((f.t / 10) * TAU) * 4, -1, 1);
    const k = wrap(f.t + fm.lead, 10) / 2.5;
    const from = Math.floor(k);
    const m = smooth(0.48, 1, k - from);
    const to = (from + 1) % 4;

    g.fillStyle = "#9fb7cf";
    g.globalAlpha = f.enter * 0.8;
    for (let i = 0; i < 24; i++) {
      FORM(from, i, f.t);
      const ax = AT[0];
      const ay = AT[1];
      FORM(to, i, f.t);
      const bx = AT[0];
      const by = AT[1];
      const x = cx + mix(ax, bx, m) * u * dir + Math.sin(f.t * 0.7 + i) * 3;
      const yy = cy + mix(ay, by, m) * u + Math.sin(f.t * 0.9 + i * 2) * 3;

      // Hover: shy of a cursor that comes near; a tap scatters them
      // (react.js).
      const b = fm.birds[i];
      flockShy(b, x + b.ox, yy + b.oy, f, 110 * u);
      b.sx = x + b.ox;
      b.sy = yy + b.oy;

      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 6 + i * 1.3), 0.2, rest * 0.8);
      const w = 8 * u;

      g.save();
      g.translate(b.sx, b.sy);
      g.scale(dir || 1, 1);
      g.beginPath();
      g.moveTo(w * 0.7, 0);
      g.quadraticCurveTo(
        0,
        -w * 0.3 - flap * w * 0.5,
        -w * 0.3,
        -w * 0.9 - flap * w * 0.6,
      );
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

    fm.seen = true;
    fm.cx = cx;
    fm.cy = cy;
    fm.r = 130 * u;
    g.globalAlpha = 1;
  }

  // 39 A paper plane folded from a star chart, on a figure-eight (8 s a lap)
  // with one loop per lap and a trail of 28 fading dots.
  function planeAt(t, cx, cy, Ax, Ay) {
    const fr = frac(t / 8);
    const th = TAU * fr;
    const loop = smooth(0.12, 0.3, fr) * TAU;
    const r = 44 * u;
    AT[0] = cx + Ax * Math.sin(th) + Math.sin(loop) * r;
    AT[1] = cy + Ay * Math.sin(2 * th) - (1 - Math.cos(loop)) * r;
  }

  function drawPaperPlane(g, f) {
    const cy = sy(2.0, f) - f.py * 10;
    if (!seen(cy, 140 * u)) return;

    const cx = v.W * (v.desk ? 0.56 : 0.5) - f.px * 10;
    const Ax = v.W * 0.3;
    const Ay = 50 * u;

    g.fillStyle = "rgb(142,195,181)";
    for (let i = 2; i < 30; i++) {
      planeAt(f.t - i * 0.03, cx, cy, Ax, Ay);
      const tx = AT[0];
      const ty = AT[1];
      g.globalAlpha = f.enter * 0.6 * (1 - i / 30);
      g.fillRect(tx - 1, ty - 1, 2, 2);
    }

    planeAt(f.t, cx, cy, Ax, Ay);
    const x = AT[0];
    const y = AT[1];
    planeAt(f.t - 0.02, cx, cy, Ax, Ay);
    const bx = AT[0];
    const by = AT[1];
    g.globalAlpha = f.enter * 0.6;
    drawAt(g, tealGlow, x, y, 56 * u);
    g.globalAlpha = f.enter;

    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - by, x - bx));
    g.scale(1.4 * u, 1.4 * u);
    tri(g, "#24345a", 22, 0, -16, 3, -11, 12);
    tri(g, "#3b5288", 22, 0, -20, -13, -13, 1);
    tri(g, "#2d4170", 22, 0, -13, 1, -16, 5);
    g.fillStyle = "#f4f1e8";
    for (let i = 0; i < CHART_STARS.length; i++) {
      g.globalAlpha =
        f.enter * (0.5 + 0.5 * Math.pow(breathe(f.t, 1.6, i * 0.3), 3));
      g.fillRect(CHART_STARS[i][0] - 0.7, CHART_STARS[i][1] - 0.7, 1.4, 1.4);
    }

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
    for (let n = 0; n < spores.length; n++) {
      const d = spores[n];
      const q0 = wrap(d.x * span + base * d.speed, span);
      const tl = gustLag(f.t, q0 - 40, v.W);
      const q = wrap(d.x * span + (f.t + gustTravel(tl) * 0.9) * d.speed, span);
      const x = q - 40 - f.px * 16;

      const y =
        v.H * d.y -
        (q / span) * v.H * 0.18 +
        Math.sin((f.t / 7) * TAU + d.phase) * 10 -
        f.py * 16;

      g.globalAlpha =
        f.enter * 0.85 * smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
      d.sx = x + d.ox;
      d.sy = y + d.oy;
      drawAt(
        g,
        sporeArt,
        d.sx,
        d.sy,
        d.size,
        d.size,
        Math.sin((f.t / 9) * TAU + d.phase) * 0.5,
      );
    }

    g.globalAlpha = 1;
  }

  // The fox advances its own clock by the scene clock's step, pausing while
  // the email button is on screen.
  function tick(f) {
    stir = react(f);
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
    const slope = (x) =>
      Math.atan((x - cx) / Math.sqrt(Math.max(1, R * R - (x - cx) ** 2)));

    g.globalAlpha = f.enter;
    offscreen(g, 1, 0, y0, v.W, v.H - y0, (s) => {
      // Aurora: curtains along the edge of the atmosphere, brighter with
      // each gust of solar wind.

      // Each curtain line is a vertical fade (clear, the colour at 70%,
      // clear) 40u tall: drawn from a sprite of that fade, at the line's
      // strength, instead of building a gradient for every line.
      for (let i = 0; i < AURORA.length; i++) {
        const rgb = AURORA[i][0];
        const off = AURORA[i][1];
        const ph = AURORA[i][2];
        const lw = (14 - i * 3) * u;
        s.lineWidth = lw;
        s.lineCap = "round";
        const img = auroraFade(rgb);
        for (let x = 0; x < v.W; x += 12) {
          const glowK = 0.35 + 0.65 * gust(gustLag(f.t, x, v.W));
          const wv =
            Math.sin(x * 0.012 + (f.t / 6) * TAU + ph) * 8 +
            Math.sin(x * 0.031 - (f.t / 4) * TAU) * 4;
          const top = crest(x) - off * u + wv;
          const a =
            (0.06 + 0.1 * glowK) *
            (0.6 + 0.4 * Math.sin(x * 0.02 + (f.t / 3) * TAU + ph));
          s.globalAlpha = a;
          s.drawImage(img, x - lw / 2, top - 30 * u, lw, 40 * u);
        }
      }

      s.globalAlpha = 1;
      s.drawImage(limb, 0, y, v.W, h);

      for (let i = 0; i < 2; i++) {
        const mx = wrap(i * v.W * 0.6 + f.t * (6 + i * 3), v.W + 400) - 200;
        s.globalAlpha = 0.15 + 0.2 * breathe(f.t, 8, i * 3);
        drawAt(s, tealGlow, mx, crest(mx) - 4 + i * 12, v.W * 0.45, 26);
      }

      s.globalAlpha = 1;

      // Crystal spires on the crest, glinting in turn every 3.4 s and
      // flaring with each gust.
      for (let n = 0; n < crystals.length; n++) {
        const c = crystals[n];
        const gx = c.x * v.W;
        const t = c.size * u;

        s.save();
        s.translate(gx, crest(gx) + 3);
        s.rotate(slope(gx));

        // The spires' sideways gradient depends only on the crystal's size:
        // made once per size, not three times a frame.
        if (c.cgT !== t || !c.cg) {
          c.cg = s.createLinearGradient(-t * 0.12, 0, t * 0.12, 0);
          c.cg.addColorStop(0, "rgba(167,155,230,0.85)");
          c.cg.addColorStop(1, "rgba(207,224,255,0.6)");
          c.cgT = t;
        }

        for (let m = 0; m < SPIRES.length; m++) {
          const sp = SPIRES[m];
          s.save();
          s.translate(sp[0] * t, 0);
          s.rotate(sp[2]);
          s.fillStyle = c.cg;
          s.beginPath();
          s.moveTo(-t * 0.1, 0);
          s.lineTo(0, -t * sp[1]);
          s.lineTo(t * 0.1, 0);
          s.fill();
          s.restore();
        }

        const gl = Math.min(
          1,
          Math.pow(breathe(f.t, 3.4, c.p), 8) +
            Math.max(0, gustKick(gustLag(f.t, gx, v.W))) * 0.6,
        );
        if (gl > 0.03) {
          s.globalAlpha = gl;
          drawAt(s, spark, 0, -t, 16 * u);
          s.globalAlpha = 1;
        }
        s.restore();
      }

      s.lineCap = "round";
      for (let n = 0; n < sprouts.length; n++) {
        const sp = sprouts[n];
        const gx = sp.x * v.W;
        const gy = crest(gx) + sp.d * u;

        const sway =
          Math.sin((f.t / 3) * TAU - gx * 0.012) *
          0.16 *
          (1 + 1.5 * gust(gustLag(f.t, gx, v.W)));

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
      }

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
      s.ellipse(
        tx + (j % 2 ? 2 : -2) * u,
        ground(tx) + 1,
        1.6 * u,
        0.8 * u,
        0,
        0,
        TAU,
      );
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

    s.rotate(
      -0.5 +
        Math.sin(p - 1.2) * 0.25 * run +
        Math.sin((f.t / 2) * TAU) * 0.1 +
        dig * 0.4,
    );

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
      s.rotate(
        Math.sin(ph) * 0.55 * run +
          (hx > 0 ? dig * Math.sin(f.t * TAU * 4) * 0.5 + alert * 0.38 : 0) -
          fold * 0.9,
      );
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
        drawAt(
          s,
          softStar,
          26 + q * 10 * (j % 2 ? 1 : -0.4),
          -2 - q * 12,
          4 + q * 6,
        );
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
      streak(
        g,
        x,
        y,
        -dx,
        -dy,
        (40 + 130 * fade) * u,
        1.4 * u,
        IVORY,
        0.85 * fade * f.enter,
      );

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
    AT[0] = cx - Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  function drawComet(g, f) {
    const y = sy(2.7, f);
    const Ay = v.H * 0.09;
    if (!seen(y, Ay + 160 * u)) return;

    const cx = v.W * 0.5 - f.px * 6;
    const cy = y - f.py * 6;
    const Ax = v.W * 0.36;
    cometAt(f.t, cx, cy, Ax, Ay);
    const x = AT[0];
    const hy = AT[1];
    cometAt(f.t - 0.05, cx, cy, Ax, Ay);
    const px = AT[0];
    const py = AT[1];
    let ax = x - sunNow.x;
    let ay = hy - sunNow.y;
    const al = norm(ax, ay) || 1;
    ax /= al;
    ay /= al;
    let vx = px - x;
    let vy = py - hy;
    const vl = norm(vx, vy) || 1;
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
      const dl = norm(dx, dy) || 1;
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

  // ---- P2 Star orca: swims across the whole sky (one crossing in about
  // half a minute), a nebula body outlined in constellation lines, rolling
  // in a 4 s wave; every 8 s it blows a fountain of stars.
  const sheen = glow("214,228,255", [
    [0, 0.9],
    [0.45, 0.35],
    [1, 0],
  ]);

  // The rectangle the whale painted in: its outline plus room for the halo,
  // glows and the spout above the blowhole.
  const box = [0, 0, 0, 0];

  const grow = (p) => {
    if (p[0] < box[0]) box[0] = p[0];
    if (p[0] > box[2]) box[2] = p[0];
    if (p[1] < box[1]) box[1] = p[1];
    if (p[1] > box[3]) box[3] = p[1];
  };

  function whaleBox(w, len) {
    box[0] = box[1] = Infinity;
    box[2] = box[3] = -Infinity;
    for (let i = 0; i < w.outline.length; i++) grow(w.outline[i]);
    grow(w.finTip);
    grow(w.pecTip);
    grow(w.flukeTips[0]);
    grow(w.flukeTips[1]);

    const pad = 0.12 * len + 30 * u;
    box[0] = Math.min(box[0] - pad, w.blow[0] - 90 * u);
    box[1] = Math.min(box[1] - pad, w.blow[1] - 150 * u);
    box[2] = Math.max(box[2] + pad, w.blow[0] + 90 * u);
    box[3] = box[3] + pad;

    return box;
  }

  function outlineStar(g, p, i, a, t) {
    const tw = Math.pow(breathe(t, 2.4, -i * 0.09), 6);
    g.globalAlpha = a * (0.6 + 0.4 * tw);
    drawAt(g, softStar, p[0], p[1], (12 + 9 * tw) * u);
  }

  function drawWhale(g, f) {
    // The largest wanderer: an apex predator, unhurried and heavy.
    const len = 470 * u;
    const y0 = sy(3.6, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 0.4 * len)) return false;

    const span = v.W + len * 2.2;
    const hx =
      wrap(f.t * (v.W / 36) + span * 0.35, span) - len * 0.6 - f.px * 8;
    if (hx < -40 * u || hx - len * 1.1 > v.W + 40 * u) return false;

    const w = orcaShape(hx, y0, len, f.t);
    const a = f.enter;

    // Night orca: a dark translucent body lit from within by the nebula,
    // a cold sheen on the back, markings glowing like star dust, and stars
    // along the outline.
    for (let i = 0; i < w.outline.length; i += 3) {
      g.globalAlpha = a * 0.22;
      drawAt(
        g,
        i % 2 ? violetGlow : tealGlow,
        w.outline[i][0],
        w.outline[i][1],
        0.22 * len,
        0.16 * len,
      );
    }

    const grad = g.createLinearGradient(0, y0 - 0.13 * len, 0, y0 + 0.13 * len);
    grad.addColorStop(0, "rgba(16,20,44,0.78)");
    grad.addColorStop(1, "rgba(30,38,78,0.6)");

    g.save();
    g.globalAlpha = a;
    g.shadowColor = "rgba(140,150,255,0.55)";
    g.shadowBlur = 18 * u;
    g.fillStyle = grad;
    g.fill(w.body);
    g.restore();

    clipGlow(
      g,
      w.body,
      sheen,
      w.back[1][0],
      w.back[1][1],
      0.42 * len,
      0.06 * len,
      w.saddle.rot,
      a * 0.2,
    );

    g.save();
    g.globalAlpha = a * 0.55;
    g.shadowColor = "rgba(150,235,225,0.8)";
    g.shadowBlur = 10 * u;
    g.fillStyle = "rgb(226,236,255)";
    g.fill(w.white);
    g.restore();

    clipGlow(
      g,
      w.body,
      sheen,
      w.saddle.at[0],
      w.saddle.at[1],
      w.saddle.w,
      w.saddle.h,
      w.saddle.rot,
      a * 0.4,
    );

    g.globalAlpha = a * 0.35;
    g.strokeStyle = "rgb(236,233,226)";
    g.lineWidth = 1;
    g.stroke(w.body);

    // Stars along the outline twinkle from head to tail.
    let si = 0;
    for (let i = 1; i < w.outline.length; i += 3)
      outlineStar(g, w.outline[i], si++, a, f.t);
    outlineStar(g, w.finTip, si++, a, f.t);
    outlineStar(g, w.pecTip, si++, a, f.t);
    outlineStar(g, w.flukeTips[0], si++, a, f.t);
    outlineStar(g, w.flukeTips[1], si++, a, f.t);
    g.globalAlpha = a;
    drawAt(g, spark, w.eye[0], w.eye[1], 13 * u);

    // The fountain: six stars rise and arc out, every 8 s.
    const k = wrap(f.t, 8);
    if (k < 2.2) {
      const q = k / 2.2;
      const bx = w.blow[0];
      const by = w.blow[1];
      for (let j = 0; j < 6; j++) {
        const s = (j - 2.5) / 2.5;
        const rise = Math.sin(Math.PI * Math.min(1, q * 1.2)) * 100 * u;
        g.globalAlpha = a * bell(q);
        drawAt(
          g,
          softStar,
          bx + s * 56 * u * q,
          by - rise * (1 - Math.abs(s) * 0.3),
          14 * u,
        );
      }
    }

    g.globalAlpha = 1;

    return whaleBox(w, len);
  }

  // ---- P3 Cygnus, the Swan: nine stars and their lines fly home right to
  // left, the wings beating on a 2.2 s stroke; Albireo at the beak shows its
  // gold and blue pair.
  function drawCygnus(g, f) {
    const y0 = sy(4.5, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 140 * u)) return;

    const k = 1.7 * u;
    const span = v.W + 260 * k;
    const x0 =
      v.W + 120 * k - wrap(f.t * (v.W / 22) + span * 0.6, span) - f.px * 8;
    const flap = Math.sin(TAU * (f.t / 2.2));
    const wy = 0.6 + 0.4 * flap;

    // Star positions in the constellation's own frame (CYG order), then on
    // screen; written into reused typed arrays.
    const cx = cygX;
    const cy = cygY;

    cx[0] = 52;
    cy[0] = 0; // deneb
    cx[1] = 0;
    cy[1] = 0; // sadr
    cx[2] = -30;
    cy[2] = 1; // eta
    cx[3] = -64;
    cy[3] = -2; // albireo
    cx[4] = -4;
    cy[4] = -26 * wy; // delta
    cx[5] = 6 - 6 * flap;
    cy[5] = -54 * wy; // kappa
    cx[6] = -4;
    cy[6] = 26 * wy; // gienah
    cx[7] = 6 - 6 * flap;
    cy[7] = 54 * wy; // zeta
    for (let n = 0; n < 8; n++) {
      cx[n] = x0 + cx[n] * k;
      cy[n] = y0 + cy[n] * k;
    }

    const a = f.enter;
    g.globalAlpha = a * 0.3;
    drawAt(g, violetGlow, x0, y0, 150 * k, 70 * k);
    g.strokeStyle = "rgba(236,233,226,0.45)";
    g.lineWidth = 1;
    g.beginPath();
    for (let l = 0; l < CYG_LINES.length; l++) {
      const line = CYG_LINES[l];
      for (let i = 0; i < line.length; i++) {
        if (i) g.lineTo(cx[line[i]], cy[line[i]]);
        else g.moveTo(cx[line[i]], cy[line[i]]);
      }
    }

    g.globalAlpha = a;
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const tw = Math.pow(breathe(f.t, 2.6, i * 0.3), 4);
      const big = i === 0 ? 1.6 : i === 1 ? 1.3 : 1;
      g.globalAlpha = a * (0.7 + 0.3 * tw);
      drawAt(g, softStar, cx[i], cy[i], (12 + 6 * tw) * big * u);
    }

    const bx = cx[3];
    const by = cy[3];
    g.globalAlpha = a * 0.9;
    drawAt(g, sunGlow, bx - 2 * u, by, 14 * u);
    drawAt(g, coldHalo, bx + 3 * u, by + 2 * u, 12 * u);
    g.globalAlpha = 1;
  }

  // ---- Answers to a click or a tap (input.js, react.js), left or right
  // button alike. They only add offsets that settle back; idle, the sky is
  // unchanged.
  const dm = dragonMind();
  const fm = flockMind(24);
  let stir = false;
  let breathAcc = 0;

  // Breath sprites (indices into FX) and the dragon's body radius.
  const BREATH_FX = [0, 1, 2];
  const BODY = 30;

  // Once a frame, before the wanderers are drawn: everything settles a step.
  // Returns whether anything still moves (the loop keeps running for it).
  function react(f) {
    dm.seen = false;
    fm.seen = false;
    let busy = dragonStep(dm, f);
    if (flockStep(fm, f)) busy = true;
    if (dm.breath === 0) dm.burst = false;
    if (starStep(f)) busy = true;
    const inp = f.calm ? null : f.inp;
    for (let n = 0; n < field.length; n++) {
      const c = field[n];
      // Hover: carried a little by a cursor passing quickly.
      if (inp) carry(c, c.sx, c.sy, inp, 220 * u, f.dt);
      if (drift(c, f.dt, 2.2, 90 * u)) busy = true;
    }

    for (let n = 0; n < spores.length; n++) {
      const d = spores[n];
      if (inp) carry(d, d.sx, d.sy, inp, 180 * u, f.dt);
      if (drift(d, f.dt, 2.6, 60 * u)) busy = true;
    }

    return busy;
  }

  // A push on the clouds and the light ones, from a point (dx = dy = 0) or
  // along a direction.
  function gustAt(x, y, dx, dy, radius, kick) {
    for (let n = 0; n < field.length; n++) {
      const c = field[n];
      push(c, c.sx, c.sy, x, y, dx, dy, radius, kick);
    }

    for (let n = 0; n < spores.length; n++) {
      const d = spores[n];
      push(d, d.sx, d.sy, x, y, dx, dy, radius * 0.8, kick * 1.3);
    }
  }

  // The breath: a stream of light from the mouth for as long as it lasts,
  // its first moment a gust that pushes what lies ahead.
  function breathOut(f, zk) {
    if (dm.burst) {
      dm.burst = false;
      const r = 300 * u * dm.power;
      gustAt(
        dm.mx + dm.dx * r * 0.5,
        dm.my + dm.dy * r * 0.5,
        dm.dx,
        dm.dy,
        r,
        200 * u * dm.power,
      );
    }

    breathAcc += f.dt * 40 * dm.power;
    while (breathAcc >= 1) {
      breathAcc -= 1;
      const s = (Math.random() - 0.5) * 0.6;
      const cs = Math.cos(s);
      const sn = Math.sin(s);
      const dx = dm.dx * cs - dm.dy * sn;
      const dy = dm.dx * sn + dm.dy * cs;
      const sp = (200 + 140 * Math.random()) * u * (0.8 + 0.3 * dm.power);
      fx.spawn(
        BREATH_FX[(Math.random() * 3) | 0],
        dm.mx,
        dm.my,
        dx * sp,
        dy * sp,
        0.7 + 0.4 * Math.random(),
        (8 + 10 * Math.random()) * zk,
        0.95,
        1.8,
        0,
        1.2,
      );
    }
  }

  // A click or tap on the flock: it scatters from that point and moves on
  // to its next figure.
  function scatter(ev, f) {
    if (f.calm) return;

    flockNext(fm, f.t);

    for (let i = 0; i < fm.birds.length; i++) {
      const b = fm.birds[i];
      push(b, b.sx, b.sy, ev.x, ev.y, 0, 0, 160 * u, 420 * u);
    }
  }

  function onStar(x, y) {
    const dx = x - sunNow.x;
    const dy = y - sunNow.y;
    const r = sunNow.R * 1.6;
    return dx * dx + dy * dy < r * r && sunNow.y > -r && sunNow.y < v.H + r;
  }

  // The Dawn Star's flare: `kick` brightens and lengthens its spikes, and
  // `ring` is the age of the shock ring, which lights the stars it passes.
  const RING_LIFE = 1.2;
  const star = { kick: 0, at: -99, ring: -1, rx: 0, ry: 0, R: 1 };

  function starStep(f) {
    star.kick = decay(star.kick, f.dt, 0.3);
    if (star.ring >= 0) {
      star.ring += f.dt;
      if (star.ring > RING_LIFE) star.ring = -1;
    }

    return star.kick > 0 || star.ring >= 0;
  }

  function ringGlow(x, y) {
    const k = star.ring / RING_LIFE;
    const e = 1 - (1 - k) * (1 - k) * (1 - k) * (1 - k);
    const d = norm(x - star.rx, y - star.ry) - star.R * (1 + 5 * e);
    return Math.exp(-(d * d) / 2500) * (1 - k);
  }

  // At most every 0.6 s; reduced motion keeps the flare, not the ring.
  function flare(f) {
    if (f.real - star.at < 0.6) return;

    star.at = f.real;
    star.kick = 1;
    if (f.calm) return;

    const R = sunNow.R;
    fx.ring(
      sunNow.x,
      sunNow.y,
      R,
      R * 6,
      RING_LIFE,
      2.2,
      0.9,
      "rgb(207,224,255)",
    );

    fx.ring(
      sunNow.x,
      sunNow.y,
      R * 0.8,
      R * 4.2,
      0.9,
      1.4,
      0.7,
      "rgb(142,195,181)",
    );

    star.ring = 0;
    star.rx = sunNow.x;
    star.ry = sunNow.y;
    star.R = R;
  }

  // Open sky: a ripple of energy that pushes the nebula and spores aside.
  // At most every 0.35 s.
  let skyAt = -99;

  function skyTap(ev, f) {
    if (f.real - skyAt < 0.35) return;

    skyAt = f.real;

    if (f.calm) {
      fx.spawn(4, ev.x, ev.y, 0, 0, 0.45, 70 * u, 0.5);
      return;
    }

    fx.ring(ev.x, ev.y, 4 * u, 70 * u, 0.7, 1.6, 0.8, "rgb(142,195,181)");
    fx.ring(ev.x, ev.y, 2 * u, 110 * u, 0.95, 1.2, 0.6, "rgb(167,155,230)");
    fx.spawn(2, ev.x, ev.y, 0, 0, 0.6, 60 * u, 0.6, 0, 0, 0.8);
    gustAt(ev.x, ev.y, 0, 0, 280 * u, 260 * u);
  }

  // The dragon first (it flies in front), then the flock, the star, then open sky.
  function input(ev, f) {
    if (onDragon(dm, spine, ev.x, ev.y, BODY * u))
      dragonTap(dm, f.real, f.calm);
    else if (onFlock(fm, ev.x, ev.y)) scatter(ev, f);
    else if (onStar(ev.x, ev.y)) flare(f);
    else skyTap(ev, f);
  }

  // ---- Passes. The backdrop slides in underneath, nearest layer first.
  function back(g, f) {
    prepare(f.cam);
    sunPos(f);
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
    drawCygnus(g, f);
    drawSpores(g, f);
  }

  function front(g, f) {
    drawPuffs(g, f, 0.6, 2);
    fx.step(f.dt);
    fx.draw(g);
  }

  resize(view);

  // The whale swims on its own layer with a lighter veil (index.js), so
  // the largest wanderer still reads behind the text columns.
  const soft = (g, f) => drawWhale(g, f);

  // While the other theme shows, the screen-sized textures are given back;
  // resize() repaints them identically (seeded) when this scene returns.
  function sleep() {
    fx.clear();

    for (let n = 0; n < starLayers.length; n++) {
      const l = starLayers[n];
      l.img.width = l.img.height = 1;
    }

    starLayers = [];
    limb = null;
  }

  // Whether a response is still playing (the loop keeps running for it).
  const busy = () => fx.busy() || stir;

  return { resize, objects, soft, front, back, sleep, busy, input };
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
