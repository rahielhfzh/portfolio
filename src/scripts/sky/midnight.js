// Twin of sunrise.js: each object keeps the same place, size and rhythm.
import {
  TAU,
  bell,
  breathe,
  clamp,
  drawAt,
  decay,
  createFx,
  createStage,
  free,
  freeze,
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
  paintRings,
  paintStreak,
  rng,
  smooth,
  sprite,
  store,
  streak,
  texture,
  dragonBody,
  dragonLeg,
  paintLeg,
  haloStroke,
  spineBox,
  strokeHair,
  strokeScales,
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

// Radius (in R) and seconds per turn.
const RING_K = [1.75, 2.6, 3.7];
const RING_P = [8, 9, 10];
const RING_C = ["rgb(207,224,255)", "rgb(142,195,181)", "rgb(207,224,255)"];

// AURORA: colour, height above the limb, phase; SPIRES: offset, height, lean.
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

// Painted once per colour.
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
    auroraFades[rgb] = freeze(c);
  }
  return auroraFades[rgb];
}

const CHART_STARS = [
  [-12, -8],
  [-4, -6],
  [6, -4],
  [-14, -3],
  [0, 7],
  [-8, 6],
];

function tri(g, color, x0, y0, x1, y1, x2, y2) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.lineTo(x2, y2);
  g.fill();
}

// Path helpers write their point here, so asking for one allocates nothing.
const AT = new Float64Array(2);

// Share of each picture that shows, so the text over it stays readable: the
// wanderers, the star's core and the star field.
const SHOW = 0.16;
const CORE_SHOW = 0.45;
const STARS_SHOW = 0.45;

const SPROUT_C = ["#8ec3b5", "#a79be6", "#cfe0ff", "#f6cfa6"];
const HAIR = ["rgba(167,155,230,0.9)", "rgba(142,195,181,0.85)"];
const MINT = "#8ec3b5";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const art = store(onAsset);

  // Fetched only once the camera nears `at` (viewport heights; null: always).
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

  // Indexed by the pool; capped at half alpha, so a response never covers text.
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

  const puffs = [];
  [0, 1, 2].forEach((i) =>
    texture(`cloud-${i}`).then(
      (img) => {
        const tinted = tintPuff(img, i);
        // One rim per side, chosen by where the light is.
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

  const stage = createStage();
  const cell = {
    haze: stage.cell(true),
    aurora: stage.cell(true),
    flora: stage.cell(true),
    dragon: stage.cell(),
    flock: stage.cell(),
    plane: stage.cell(),
    comet: stage.cell(),
    cygnus: stage.cell(),
    beacon: stage.cell(),
    fox: stage.cell(),
  };

  const frost = paintStreak("190,215,255");
  const frostCore = paintStreak("235,242,255");
  const meteorArt = paintStreak(IVORY);
  const spireArt = paintSpires();
  const sproutArt = SPROUT_C.map(paintSprout);

  let v = view;
  let u = 1;
  let starLayers = [];
  let blinkers = [];
  let field = [];
  let spores = [];
  let sprouts = [];
  let crystals = [];
  let limb = null;
  const sunNow = { x: 0, y: 0, R: 60 };
  let core = null;
  let rings = [];

  // State for the email button only; the rest is a pure function of the clock.
  let lastT = null;
  let foxT = 0;

  function resize(next) {
    v = next;
    drop();
    stage.stale();

    // Tablets sit between phones and desktops.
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
        // Offsets from input (react.js), and where last drawn.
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
      c: (r() * 4) | 0,
      p: r() * 10,
    }));

    const nCrystals = v.desk ? 9 : 5;
    crystals = Array.from({ length: nCrystals }, (_, i) => ({
      x: (i + 0.2 + r() * 0.6) / nCrystals,
      size: 20 + r() * 14,
      p: r() * 10,
    }));
    limb = paintLimb();
    sunNow.R = v.desk ? clamp(v.H * 0.09, 58, 92) : clamp(v.W * 0.13, 44, 76);
    core = paintCore(sunNow.R);
    rings = paintRings(
      RING_K.map((k, i) => ({
        r: sunNow.R * k,
        dir: i === 1 ? -1 : 1,
        lineA: 0.5 - i * 0.12,
        beadA: 0.9 - i * 0.15,
        color: RING_C[i],
      })),
      "rgb(236,233,226)",
      v.dpr,
    );
  }

  // Halos and disc never change: one picture instead of three.
  function paintCore(R) {
    const half = R * 3.5;
    const c = makeCanvas(half * 2 * v.dpr, half * 2 * v.dpr);
    const g = c.getContext("2d");
    g.scale(v.dpr, v.dpr);
    g.globalAlpha = 0.35;
    drawAt(g, coldHalo, half, half, R * 7);
    g.globalAlpha = 0.45;
    drawAt(g, iceHalo, half, half, R * 3.6);
    g.globalAlpha = 0.62;
    drawAt(g, disc, half, half, R * 2.14);
    return freeze(c);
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

      g.globalAlpha = mix(a[0], a[1], r()) * STARS_SHOW;
      g.beginPath();
      g.arc(r() * v.W, r() * v.H, mix(size[0], size[1], r()), 0, TAU);
      g.fill();
    }

    return freeze(c);
  }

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

    return freeze(c);
  }

  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.12;
  const seen = (y, r) => y > -r && y < v.H + r;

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

  function drawBlinkers(g, f) {
    for (let n = 0; n < blinkers.length; n++) {
      const b = blinkers[n];
      let tw = Math.pow(breathe(f.t, b.period, b.phase), 2);
      const rise = 4 + (b.phase % 1) * 6;
      const y =
        wrap(b.y * v.H - f.t * rise - f.cam * v.H * 0.3 * b.depth, v.H + 40) -
        20;
      const x = b.x * v.W + Math.sin((f.t / 6) * TAU + b.phase) * 10;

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

      // The gust arrives when its travelling front does.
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

  function sunPos(f) {
    const x = v.gapX - f.px * 6;

    const y =
      mix(v.H * (v.desk ? 0.72 : 0.78), v.H * 0.2, smooth(0, 1, f.s)) +
      (1 - f.enter) * v.H * 0.12 -
      f.py * 6;

    sunNow.x = x;
    sunNow.y = y;
  }

  // Beams and halo: soft, so they are painted at half the resolution.
  function drawBeams(g, f) {
    const { x, y } = sunNow;
    const cold = 1 - smooth(0, 0.8, f.s);
    const big = Math.max(v.W, v.H);
    g.globalAlpha = f.enter * (0.25 + 0.4 * cold);
    drawAt(g, coldHalo, x, y, big * 1.1, big * 0.75);
    g.globalAlpha = f.enter * 0.2;
    drawAt(g, spikes, x, y, big * 0.6, big * 0.6, -f.t * 0.08 + 0.2);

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
  }

  function drawStar(g, f) {
    const { x, y, R } = sunNow;
    if (!seen(y, R * 4)) return;

    g.globalAlpha = f.enter * CORE_SHOW;
    drawAt(g, core, x, y, R * 7);
    for (let i = 0; i < rings.length; i++) {
      const dir = i === 1 ? -1 : 1;
      drawAt(
        g,
        rings[i].img,
        x,
        y,
        rings[i].size * (1 + Math.sin((f.t / 9) * TAU - i * 0.9) * 0.02),
        undefined,
        (dir * TAU * f.t) / RING_P[i] + i * 2.2,
      );
    }
    g.globalAlpha = 1;
  }

  // Path at time t, written to AT.
  function dragonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    AT[0] = cx + Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  // Reused every frame.
  const spine = [];
  const box = [0, 0, 0, 0];

  function drawDragon(f) {
    const zk = u * 1.5;
    const y = sy(0.95, f);
    const Ay = v.H * 0.12;
    if (!seen(y, Ay + 160 * zk)) return;

    const cx = v.W * 0.5 - f.px * 4;
    const cy = y - f.py * 4;
    const Ax = v.W * 0.38;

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
    const h = spine[0];
    const hs = h.side >= 0 ? Math.max(0.3, h.side) : Math.min(-0.3, h.side);

    const hx = h.x + h.tx * R * 0.25;
    const hy = h.y + h.ty * R * 0.25;
    dragonGaze(dm, f, hx, hy, h.ang, 220 * u);
    const hang = h.ang + dm.gaze;

    dragonAt(T + 0.35, cx, cy, Ax, Ay);
    const ex = AT[0];
    const ey = AT[1];
    spineBox(box, spine, 92 * zk);
    stage.lay(
      v,
      cell.dragon,
      Math.min(box[0], ex - 36 * zk),
      Math.min(box[1], ey - 36 * zk),
      Math.max(box[2], ex + 36 * zk),
      Math.max(box[3], ey + 36 * zk),
      SHOW,
      (g) => paintDragon(g, f, d, hx, hy, hang, hs, ex, ey, zk),
    );

    // Read by taps and the breath.
    dm.seen = true;
    dm.hx = hx;
    dm.hy = hy;
    dm.dx = Math.cos(hang);
    dm.dy = Math.sin(hang);
    dm.mx = hx + dm.dx * 33 * zk * 1.95;
    dm.my = hy + dm.dy * 33 * zk * 1.95;
    if (dm.breath > 0 && !f.calm) breathOut(f, zk);
    else breathAcc = 0;
  }

  function paintDragon(g, f, d, hx, hy, hang, hs, ex, ey, zk) {
    const N = spine.length;
    const R = 20 * zk;
    const hp = dragonHeadPaths();
    const jaw = 0.06 + 0.06 * breathe(f.t, 3);

    // Head frame: x along the heading, y rolled with the body.
    const inHead = () => {
      g.save();
      g.translate(hx, hy);
      g.rotate(hang);
      g.scale(zk * 1.95, zk * 1.95 * hs);
    };

    const leg0 = dragonLeg(d.legs[0], R * 1.45, f.t);
    const leg1 = dragonLeg(d.legs[1], R * 1.45, f.t);
    const pulse = breathe(f.t, 2);
    const a = 0.66 * f.enter;

    g.lineCap = "round";
    g.lineJoin = "round";

    const glowUp = 0.3 * dm.near + 0.6 * dm.flash;
    g.globalAlpha = glowUp
      ? Math.min(1, a * (0.6 + 0.4 * pulse) * (1 + glowUp))
      : a * (0.6 + 0.4 * pulse);
    drawAt(g, sunGlow, ex, ey, (40 + 16 * pulse) * zk * (1 + 0.2 * dm.near));
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * zk);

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

    g.lineWidth = 2.2 * zk;
    g.globalAlpha = a * 0.85;
    strokeHair(g, d, HAIR);

    haloStroke(g, d.body, "rgb(140,150,255)", zk, a * 0.43);
    g.globalAlpha = a;
    g.fillStyle = "rgba(24,30,64,0.72)";
    g.fill(d.body);

    g.globalAlpha = a * 0.85;
    g.fillStyle = "rgba(167,155,230,0.85)";
    g.fill(d.crest);
    g.fillStyle = "rgba(142,195,181,0.32)";
    g.fill(d.belly);
    g.strokeStyle = "rgba(142,195,181,0.4)";
    g.lineWidth = 0.8 * zk;
    strokeScales(g, d.scales);

    g.globalAlpha = a * 0.6;
    g.strokeStyle = "rgb(236,233,226)";
    g.lineWidth = 0.9;
    g.stroke(d.body);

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

  }

  // V, circle, spiral, wave.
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

  function drawMantas(f) {
    const y = sy(0.45, f);
    if (!seen(y, 160 * u)) return;

    const cx = v.W * 0.5 + Math.sin((f.t / 10) * TAU) * v.W * 0.22 - f.px * 6;
    const cy = y + Math.sin((f.t / 5) * TAU) * 12 - f.py * 6;
    const dir = clamp(Math.cos((f.t / 10) * TAU) * 4, -1, 1);
    const k = wrap(f.t + fm.lead, 10) / 2.5;
    const from = Math.floor(k);
    const m = smooth(0.48, 1, k - from);
    const to = (from + 1) % 4;

    const flip = dir || 1;
    let far = 0;
    for (let i = 0; i < 24; i++) {
      FORM(from, i, f.t);
      const ax = AT[0];
      const ay = AT[1];
      FORM(to, i, f.t);
      const bx = AT[0];
      const by = AT[1];
      const x = cx + mix(ax, bx, m) * u * dir + Math.sin(f.t * 0.7 + i) * 3;
      const yy = cy + mix(ay, by, m) * u + Math.sin(f.t * 0.9 + i * 2) * 3;

      const b = fm.birds[i];
      flockShy(b, x + b.ox, yy + b.oy, f, 110 * u);
      b.sx = x + b.ox;
      b.sy = yy + b.oy;
      far = Math.max(far, Math.abs(b.sx - cx), Math.abs(b.sy - cy) * 1.5);
    }

    const rx = far + 16 * u;
    const ry = far / 1.5 + 16 * u;
    stage.lay(
      v,
      cell.flock,
      cx - rx,
      cy - ry,
      cx + rx,
      cy + ry,
      f.enter * SHOW * 0.8,
      (s) => paintMantas(s, f, flip),
    );

    fm.seen = true;
    fm.cx = cx;
    fm.cy = cy;
    fm.r = 130 * u;
  }

  // One fill and one stroke for the whole flock.
  function paintMantas(g, f, flip) {
    const w = 8 * u;
    g.beginPath();
    for (let i = 0; i < 24; i++) {
      const b = fm.birds[i];
      const x = b.sx;
      const y = b.sy;
      const k = w * flip;
      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 6 + i * 1.3), 0.2, rest * 0.8);
      const near = w * (0.3 + flap * 0.5);
      const tip = w * (0.9 + flap * 0.6);
      g.moveTo(x + k * 0.7, y);
      g.quadraticCurveTo(x, y - near, x - k * 0.3, y - tip);
      g.quadraticCurveTo(x - k * 0.1, y - w * 0.1, x - k * 0.5, y);
      g.quadraticCurveTo(x - k * 0.1, y + w * 0.1, x - k * 0.3, y + tip);
      g.quadraticCurveTo(x, y + near, x + k * 0.7, y);
    }
    g.fillStyle = "#9fb7cf";
    g.fill();

    g.beginPath();
    for (let i = 0; i < 24; i++) {
      const b = fm.birds[i];
      g.moveTo(b.sx - w * flip * 0.5, b.sy);
      g.lineTo(b.sx - w * flip * 1.3, b.sy + Math.sin(f.t * 4 + i) * 2);
    }
    g.strokeStyle = "rgba(159,183,207,0.8)";
    g.lineWidth = 0.8;
    g.stroke();
  }

  // Figure-eight (8 s a lap) with one loop per lap, written to AT.
  function planeAt(t, cx, cy, Ax, Ay) {
    const fr = frac(t / 8);
    const th = TAU * fr;
    const loop = smooth(0.12, 0.3, fr) * TAU;
    const r = 44 * u;
    AT[0] = cx + Ax * Math.sin(th) + Math.sin(loop) * r;
    AT[1] = cy + Ay * Math.sin(2 * th) - (1 - Math.cos(loop)) * r;
  }

  function drawPaperPlane(f) {
    const cy = sy(2.0, f) - f.py * 10;
    if (!seen(cy, 140 * u)) return;

    const cx = v.W * (v.desk ? 0.56 : 0.5) - f.px * 10;
    const Ax = v.W * 0.3;
    const Ay = 50 * u;

    planeAt(f.t, cx, cy, Ax, Ay);
    const x = AT[0];
    const y = AT[1];
    planeAt(f.t - 0.02, cx, cy, Ax, Ay);
    const bx = AT[0];
    const by = AT[1];
    const r = 36 * u;
    stage.lay(v, cell.plane, x - r, y - r, x + r, y + r, SHOW, (s) =>
      paintPlane(s, f, x, y, Math.atan2(y - by, x - bx)),
    );
  }

  function drawPlaneTrail(g, f) {
    if (!cell.plane.on) return;

    const cy = sy(2.0, f) - f.py * 10;
    const cx = v.W * (v.desk ? 0.56 : 0.5) - f.px * 10;
    g.fillStyle = "rgb(142,195,181)";
    for (let i = 2; i < 30; i++) {
      planeAt(f.t - i * 0.03, cx, cy, v.W * 0.3, 50 * u);
      g.globalAlpha = f.enter * SHOW * 0.6 * (1 - i / 30);
      g.fillRect(AT[0] - 1, AT[1] - 1, 2, 2);
    }
    g.globalAlpha = 1;
  }

  function paintPlane(g, f, x, y, ang) {
    g.globalAlpha = f.enter * 0.6;
    drawAt(g, tealGlow, x, y, 56 * u);
    g.globalAlpha = f.enter;

    g.save();
    g.translate(x, y);
    g.rotate(ang);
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
        f.enter *
        SHOW *
        0.85 *
        smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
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

  // The fox's own clock pauses while the email button is on screen.
  function tick(f) {
    stir = react(f);
    const dt = lastT === null ? 0 : clamp(f.t - lastT, 0, 0.1);
    lastT = f.t;
    foxT += dt * (1 - f.live);
  }

  // `ground`: where the ground is this frame, or null while out of sight.
  let ground = null;

  function layGround(f) {
    ground = null;
    const h = v.H * 0.62;
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;

    // On whole device pixels, so the kept pictures stay sharp.
    const y = Math.round(sy(5.45, f) * v.dpr) / v.dpr;
    if (y + h * 0.52 - 120 * u > v.H) return;

    const cyc = y + h * 0.52 + R;
    const crest = (x) => cyc - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
    const slope = (x) =>
      Math.atan((x - cx) / Math.sqrt(Math.max(1, R * R - (x - cx) ** 2)));

    // Aurora and plants move slowly: each is repainted in turn at a lower
    // rate in its own strip, and only moved with the camera in between.
    const every = v.desk ? 0.03 : 0.06;
    const drop = R - Math.sqrt(Math.max(0, R * R - cx * cx));
    const strip = Math.ceil(drop + 106 * u + 28);
    const top = Math.round((y + h * 0.52 - 94 * u - 14) * v.dpr) / v.dpr;
    const floor = Math.ceil(drop + 92 * u);
    const bed = Math.round((y + h * 0.52 - 46 * u) * v.dpr) / v.dpr;
    stage.keep(v, cell.aurora, 0, top, v.W, strip, every, f.enter, (s) =>
      paintAurora(s, f, (x) => crest(x) - top),
    );
    stage.keep(v, cell.flora, 0, bed, v.W, floor, every, f.enter, (s) =>
      paintFlora(s, f, (x) => crest(x) - bed, slope),
    );

    // Desktop: in the right margin, clear of the text column.
    const bx = v.desk ? v.right + (v.W - v.right) / 2 : v.W * 0.18;
    const by = crest(bx) + 12 * u;
    stage.lay(
      v,
      cell.beacon,
      bx - 58 * u,
      by - 104 * u,
      bx + 58 * u,
      by + 14 * u,
      f.enter,
      (s) => drawBeacon(s, f, bx, by),
    );

    const dist = (v.desk ? 150 : 100) * u;
    const fx = (v.desk ? v.gapX - 20 : v.W * 0.58) - dist / 2;
    const fy = crest(fx + dist / 2) + 16 * u;
    stage.lay(
      v,
      cell.fox,
      fx - 56 * u,
      fy - 56 * u,
      fx + dist + 56 * u,
      fy + 24 * u,
      f.enter,
      (s) => drawFox(s, f, crest, slope),
    );
    ground = { y, h, crest };
  }

  function putGround(g, f) {
    if (!ground) return;

    const { y, h, crest } = ground;
    stage.put(g, cell.aurora);
    g.globalAlpha = f.enter;
    g.drawImage(limb, 0, y, v.W, h);
    for (let i = 0; i < 2; i++) {
      const mx = wrap(i * v.W * 0.6 + f.t * (6 + i * 3), v.W + 400) - 200;
      g.globalAlpha = f.enter * (0.15 + 0.2 * breathe(f.t, 8, i * 3));
      drawAt(g, tealGlow, mx, crest(mx) - 4 + i * 12, v.W * 0.45, 26);
    }
    stage.put(g, cell.flora);
    stage.put(g, cell.beacon);
    stage.put(g, cell.fox);
  }

  // Drawn from one fade sprite instead of a gradient for every line.
  function paintAurora(s, f, crest) {
    for (let i = 0; i < AURORA.length; i++) {
      const off = AURORA[i][1];
      const ph = AURORA[i][2];
      const lw = (14 - i * 3) * u;
      const img = auroraFade(AURORA[i][0]);
      for (let x = 0; x < v.W; x += 12) {
        const glowK = 0.35 + 0.65 * gust(gustLag(f.t, x, v.W));
        const wv =
          Math.sin(x * 0.012 + (f.t / 6) * TAU + ph) * 8 +
          Math.sin(x * 0.031 - (f.t / 4) * TAU) * 4;
        s.globalAlpha =
          (0.06 + 0.1 * glowK) *
          (0.6 + 0.4 * Math.sin(x * 0.02 + (f.t / 3) * TAU + ph));
        s.drawImage(
          img,
          x - lw / 2,
          crest(x) - off * u + wv - 30 * u,
          lw,
          40 * u,
        );
      }
    }
  }

  function paintFlora(s, f, crest, slope) {
    for (let n = 0; n < crystals.length; n++) {
      const c = crystals[n];
      const gx = c.x * v.W;
      const t = c.size * u;

      s.save();
      s.translate(gx, crest(gx) + 3);
      s.rotate(slope(gx));
      s.globalAlpha = 1;
      s.drawImage(spireArt, -t * 0.6, -t * 1.1, t * 1.2, t * 1.2);

      const gl = Math.min(
        1,
        Math.pow(breathe(f.t, 3.4, c.p), 8) +
          Math.max(0, gustKick(gustLag(f.t, gx, v.W))) * 0.6,
      );
      if (gl > 0.03) {
        s.globalAlpha = gl;
        drawAt(s, spark, 0, -t, 16 * u);
      }
      s.restore();
    }

    // Stems in one stroke, heads as sprites.
    s.lineCap = "round";
    s.strokeStyle = "rgba(92,143,136,0.8)";
    s.lineWidth = 1;
    s.globalAlpha = 1;
    s.beginPath();
    for (let n = 0; n < sprouts.length; n++) {
      const sp = sprouts[n];
      const gx = sp.x * v.W;
      const gy = crest(gx) + sp.d * u;
      const sway =
        Math.sin((f.t / 3) * TAU - gx * 0.012) *
        0.16 *
        (1 + 1.5 * gust(gustLag(f.t, gx, v.W)));
      sp.tx = gx + Math.sin(sway) * sp.h * u;
      sp.ty = gy - Math.cos(sway) * sp.h * u;
      s.moveTo(gx, gy);
      s.lineTo(sp.tx, sp.ty);
    }
    s.stroke();

    for (let n = 0; n < sprouts.length; n++) {
      const sp = sprouts[n];
      s.globalAlpha = 0.5 + 0.5 * breathe(f.t, 2.6, sp.p);
      drawAt(s, sproutArt[sp.c], sp.tx, sp.ty, sp.r * u * 2.5);
    }
  }

  function drawBeacon(s, f, x, gy) {
    s.lineCap = "round";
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

  function drawFoxBody(s, f, run, alert) {
    const p = (TAU * foxT) / 0.5;
    const bob = -Math.abs(Math.sin(p)) * 2 * run;

    const dig = bell(wrap(f.t, 8) / 0.9) * (1 - alert);

    s.lineCap = "round";

    // While alert the fox sits: the body tips back and the hind legs fold.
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

  function drawMilkyWay(g, f) {
    const n = use("milkyway", f);
    if (!n) return;

    const w = Math.hypot(v.W, v.H) * 1.2;
    const h = Math.max(v.H * 0.46, 280);
    const ang = -0.42 + f.s * 0.2;

    g.globalAlpha = n.k * f.enter * 0.74 * (0.8 + 0.2 * breathe(f.t, 10));

    g.save();
    g.translate(v.W * 0.5 - f.px * 3, v.H * 0.48 - f.py * 3);
    g.rotate(ang);
    g.drawImage(n.a, -w / 2, -h / 2, w, h);
    g.restore();

    g.globalAlpha = 1;
  }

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
      g.globalAlpha = 0.85 * fade * f.enter * SHOW;
      streak(g, meteorArt, x, y, -dx, -dy, (40 + 130 * fade) * u, 1.4 * u);
      g.globalAlpha = fade * f.enter * SHOW;
      drawAt(g, softStar, x, y, 14 * u);
    }

    g.globalAlpha = 1;
  }

  function cometAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    AT[0] = cx - Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  function drawComet(f) {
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

    const r = 180 * u;
    const tipX = x + ax * 200 * u;
    const tipY = hy + ay * 200 * u;
    stage.lay(
      v,
      cell.comet,
      Math.min(x - 30 * u, tipX - 6, x + Math.min(ax, vx) * r - 24 * u),
      Math.min(hy - 30 * u, tipY - 6, hy + Math.min(ay, vy) * r - 24 * u),
      Math.max(x + 30 * u, tipX + 6, x + Math.max(ax, vx) * r + 24 * u),
      Math.max(hy + 30 * u, tipY + 6, hy + Math.max(ay, vy) * r + 24 * u),
      SHOW,
      (s) => paintComet(s, f, x, hy, ax, ay, vx, vy),
    );
  }

  function paintComet(g, f, x, hy, ax, ay, vx, vy) {
    const a = f.enter;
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

    g.globalAlpha = 0.7 * a;
    streak(g, frost, x, hy, ax, ay, 200 * u, 2.4 * u);
    g.globalAlpha = 0.8 * a;
    streak(g, frostCore, x, hy, ax, ay, 120 * u, 1 * u);
    const pulse = breathe(f.t, 2);
    g.globalAlpha = a * (0.5 + 0.3 * pulse);
    drawAt(g, coldHalo, x, hy, (46 + 10 * pulse) * u);
    g.globalAlpha = a;
    drawAt(g, spark, x, hy, 16 * u);
    g.globalAlpha = 1;
  }

  function drawCygnus(f) {
    const y0 = sy(4.5, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 140 * u)) return;

    const k = 1.7 * u;
    const span = v.W + 260 * k;
    const x0 =
      v.W + 120 * k - wrap(f.t * (v.W / 22) + span * 0.6, span) - f.px * 8;
    const flap = Math.sin(TAU * (f.t / 2.2));
    const wy = 0.6 + 0.4 * flap;

    // In the constellation's own frame, then on screen.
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

    stage.lay(
      v,
      cell.cygnus,
      x0 - 80 * k,
      y0 - 68 * k,
      x0 + 80 * k,
      y0 + 68 * k,
      f.enter * SHOW,
      (s) => paintCygnus(s, f, x0, y0, k),
    );
  }

  function paintCygnus(g, f, x0, y0, k) {
    const cx = cygX;
    const cy = cygY;
    g.globalAlpha = 0.3;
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

    g.globalAlpha = 1;
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const tw = Math.pow(breathe(f.t, 2.6, i * 0.3), 4);
      const big = i === 0 ? 1.6 : i === 1 ? 1.3 : 1;
      g.globalAlpha = 0.7 + 0.3 * tw;
      drawAt(g, softStar, cx[i], cy[i], (12 + 6 * tw) * big * u);
    }

    const bx = cx[3];
    const by = cy[3];
    g.globalAlpha = 0.9;
    drawAt(g, sunGlow, bx - 2 * u, by, 14 * u);
    drawAt(g, coldHalo, bx + 3 * u, by + 2 * u, 12 * u);
    g.globalAlpha = 1;
  }

  // Responses only add offsets that settle back; idle, the sky is unchanged.
  const dm = dragonMind();
  const fm = flockMind(24);
  let stir = false;
  let breathAcc = 0;

  // BREATH_FX: indices into FX; BODY: the dragon's body radius.
  const BREATH_FX = [0, 1, 2];
  const BODY = 30;

  // Runs before the wanderers are drawn; returns whether anything still moves.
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

  // From a point when dx = dy = 0, else along that direction.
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

  // `kick`: spike brightness and length; `ring`: age of the shock ring.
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

  // Front to back: dragon, flock, star, open sky.
  function input(ev, f) {
    if (onDragon(dm, spine, ev.x, ev.y, BODY * u))
      dragonTap(dm, f.real, f.calm);
    else if (onFlock(fm, ev.x, ev.y)) scatter(ev, f);
    else if (onStar(ev.x, ev.y)) flare(f);
    else skyTap(ev, f);
  }

  // Soft light first, at half the resolution.
  const haze = (f) => (g) => {
    drawNebula(g, f);
    drawMilkyWay(g, f);
    drawBeams(g, f);
  };

  function draw(g, f) {
    prepare(f.cam);
    sunPos(f);
    tick(f);

    // The sheet first, in one go.
    stage.begin();
    stage.soft(v, cell.haze, haze(f));
    layGround(f);
    drawDragon(f);
    drawMantas(f);
    drawPaperPlane(f);
    drawComet(f);
    drawCygnus(f);
    stage.flush(v, f.real);

    // Then the screen, farthest first.
    stage.put(g, cell.haze);
    drawStars(g, f);
    drawStar(g, f);
    drawBlinkers(g, f);
    drawPuffs(g, f, 0, 0.6);
    putGround(g, f);
    drawMeteors(g, f);
    stage.put(g, cell.dragon);
    stage.put(g, cell.flock);
    drawPlaneTrail(g, f);
    stage.put(g, cell.plane);
    stage.put(g, cell.comet);
    stage.put(g, cell.cygnus);
    drawSpores(g, f);
    drawPuffs(g, f, 0.6, 2);
    fx.step(f.dt);
    fx.draw(g);
  }

  resize(view);

  // Pictures made for one screen size; resize() repaints them identically
  // (seeded).
  function drop() {
    starLayers.forEach((l) => free(l.img));
    rings.forEach((l) => free(l.img));
    free(limb);
    free(core);
    starLayers = [];
    rings = [];
    limb = core = null;
  }

  function sleep() {
    fx.clear();
    drop();
    stage.release();
  }

  // The loop keeps running while a response is playing.
  const busy = () => fx.busy() || stir;

  return { resize, draw, sleep, busy, input };
}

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

  return freeze(c);
}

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

// A crystal 50 tall, its base at (30, 55) of 60.
function paintSpires() {
  return sprite(60, 60, (g) => {
    g.scale(0.5, 0.5);
    const fill = g.createLinearGradient(-12, 0, 12, 0);
    fill.addColorStop(0, "rgba(167,155,230,0.85)");
    fill.addColorStop(1, "rgba(207,224,255,0.6)");
    g.translate(60, 110);
    g.fillStyle = fill;
    for (let m = 0; m < SPIRES.length; m++) {
      const [x, h, lean] = SPIRES[m];
      g.save();
      g.translate(x * 100, 0);
      g.rotate(lean);
      g.beginPath();
      g.moveTo(-10, 0);
      g.lineTo(0, -100 * h);
      g.lineTo(10, 0);
      g.fill();
      g.restore();
    }
  });
}

// A bead of radius 4 in a box of 10.
function paintSprout(color) {
  return sprite(10, 10, (g) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(5, 5, 4, 0, TAU);
    g.fill();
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
