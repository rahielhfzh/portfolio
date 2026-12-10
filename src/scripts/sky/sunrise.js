// Sunrise: a calm morning sky behind the page. Only the backdrop moves: a
// pink-gold veil, drifting clouds, light dust, twinkling motes and the sun,
// which climbs as the page scrolls, plus a few things that roam the whole
// sky: a cloud dragon, a murmuration, a paper plane and dandelion seeds.
// At the foot of the page a closing ridge keeps watch over the "Send an
// email" button: a postal fox waits by its mailbox among trees and flowers.
// Reactions read f.live and f.btn (email button).
// Further down the page a silk ribbon rides the breeze, a cloud whale swims
// across, a faint rainbow blooms once the sun is high and a skein of cranes
// flies home. High cirrus drifts behind it all, the clouds catch the sun on
// the side that faces it, and each gust sweeps across from left to right.
// Every loop is a pure function of the scene clock. Each object has a twin in
// the midnight sky (midnight.js) with the same place, size and rhythm.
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
  makeCanvas,
  mix,
  paintRim,
  rng,
  smooth,
  sprite,
  texture,
  orcaShape,
  dragonBody,
  dragonLeg,
  paintLeg,
  strokeStrand,
  dragonHeadPaths,
  strand,
  smoothClosed,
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

const INK = "#4a5f62";
const GOLD = "#e9b45a";
const PINK = "#f2a7b8";
const TEAL = "#2b6a5b";

// Ridge trees' crowns (offset, radius in tree heights, colour), the dawn
// shaft layers' periods, and the two cirrus layers (height, scale, alpha,
// speed).
const TREE_CROWN = [
  [0, -0.78, 0.36, "#8cc470"],
  [-0.22, -0.6, 0.27, "#7fb36a"],
  [0.24, -0.62, 0.26, "#9ccf7f"],
];

const RAY_PERIOD = [6, 4, 3];

const CIRRUS = [
  [0.06, 1, 0.55, 3],
  [0.42, 0.7, 0.35, 1.8],
];

// The three halo rings: radius (in R) and seconds per turn.
const RING_K = [1.75, 2.6, 3.7];
const RING_P = [8, 9, 10];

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
const CORE_VEIL = 0.25;

// Neck mane and tail tuft colours, alternating.
const HAIR = [GOLD, PINK];
const CORAL = "#e58f6a";
const SKY = "#5f86a8";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const haloWarm = glow("255,206,150", [
    [0, 0.95],
    [0.2, 0.6],
    [0.5, 0.2],
    [1, 0],
  ]);

  const haloSoft = glow("255,247,228", [
    [0, 1],
    [0.3, 0.65],
    [1, 0],
  ]);

  const mote = glow("255,222,160", [
    [0, 1],
    [0.25, 0.55],
    [1, 0],
  ]);

  const spark = glow("255,255,250", [
    [0, 1],
    [0.15, 0.8],
    [0.4, 0.2],
    [1, 0],
  ]);

  const pinkGlow = glow("246,186,196", [
    [0, 0.9],
    [0.4, 0.35],
    [1, 0],
  ]);

  const goldGlow = glow("255,214,130", [
    [0, 1],
    [0.3, 0.5],
    [1, 0],
  ]);

  const redLight = glow("236,104,96", [
    [0, 1],
    [0.25, 0.5],
    [1, 0],
  ]);

  // Responses to taps, holds and the mouse (input.js): a fixed pool drawn
  // in the front pass with sprites from this list (by index), never brighter
  // than half, so a response never covers the text.
  const FX = [spark, mote, goldGlow, pinkGlow, haloSoft];
  const fx = createFx(view.desk ? 48 : 24, FX, 0.5);

  const disc = sprite(120, 120, (g) => {
    const grad = g.createLinearGradient(0, 4, 0, 116);
    grad.addColorStop(0, "#fff3d6");
    grad.addColorStop(1, "#ffd6a8");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(60, 60, 56, 0, TAU);
    g.fill();
  });

  const rays = paintRays();
  const seedArt = paintSeed();
  const veilArt = paintVeil();
  const puff = paintPuff();

  const clouds = [];
  [0, 1, 2].forEach((i) =>
    texture(`cloud-${i}`).then(
      (img) => {
        // R5: a warm rim for each side, chosen by where the sun is.
        clouds[i] = {
          img,
          rim: [
            paintRim(img, "255,214,170", 1),
            paintRim(img, "255,214,170", -1),
          ],
          born: null,
        };
        onAsset();
      },
      () => {},
    ),
  );

  // R2: high cirrus, seamless left to right.
  let cirrus = null;
  texture("cirrus").then(
    (img) => {
      cirrus = { img, born: null };
      onAsset();
    },
    () => {},
  );

  // The sun's core and the closing ridge are composed on their own canvases
  // in painter's order, then laid down as one image.
  const scratch = [makeCanvas(2, 2), makeCanvas(2, 2)];

  let v = view;
  let u = 1;
  let field = [];
  let dust = [];
  let twinkles = [];
  let seeds = [];
  let flowers = [];
  let trees = [];
  let ridge = null;
  let sunNow = { x: 0, y: 0, R: 60 };

  // The closing scene reacts to the email button, so it keeps a little state;
  // everything else is a pure function of the clock.
  let lastT = null;
  let foxT = 0;

  function resize(next) {
    v = next;

    // Tablets sit between phones and desktops.
    u = v.desk ? 1 : v.W >= 640 ? 0.82 : 0.64;
    const r = rng(77);
    const area = v.W * v.H;
    dust = [
      { n: area / 9000, size: [0.5, 1], a: [0.25, 0.45], depth: 0.1, sway: 3 },
      {
        n: area / 22000,
        size: [0.8, 1.4],
        a: [0.3, 0.55],
        depth: 0.2,
        sway: 7,
      },
      {
        n: area / 70000,
        size: [1.2, 2],
        a: [0.45, 0.7],
        depth: 0.34,
        sway: 12,
      },
    ].map((spec) => ({ ...spec, img: paintDust(r, spec) }));

    twinkles = Array.from({ length: v.desk ? 26 : 12 }, () => ({
      x: r(),
      y: r(),
      size: 4 + r() * 6,
      period: 2.4 + r() * 3.2,
      phase: r() * 10,
      rise: 4 + r() * 6,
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

    seeds = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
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

    flowers = Array.from({ length: v.desk ? 70 : 36 }, () => ({
      x: r(),
      d: 4 + r() * 26,
      h: 6 + r() * 8,
      r: 2 + r() * 1.4,
      c: [PINK, GOLD, "#ffffff", CORAL, "#b9a3e3"][(r() * 5) | 0],
    }));

    const nTrees = v.desk ? 9 : 5;
    trees = Array.from({ length: nTrees }, (_, i) => ({
      x: (i + 0.2 + r() * 0.6) / nTrees,
      size: 24 + r() * 16,
    }));
    ridge = paintRidge();
  }

  function paintDust(r, { n, size, a }) {
    const c = makeCanvas(v.W * v.dpr, v.H * v.dpr);
    const g = c.getContext("2d");
    g.scale(v.dpr, v.dpr);

    for (let i = 0; i < n; i++) {
      const tone = r();
      g.fillStyle =
        tone < 0.6
          ? "rgb(255,255,255)"
          : tone < 0.9
            ? "rgb(232,186,112)"
            : "rgb(236,156,136)";

      g.globalAlpha = mix(a[0], a[1], r());
      g.beginPath();
      g.arc(r() * v.W, r() * v.H, mix(size[0], size[1], r()), 0, TAU);
      g.fill();
    }

    return c;
  }

  // The closing ridge (28): same arc as the midnight limb, in morning green.
  function paintRidge() {
    const h = v.H * 0.62;
    const c = makeCanvas(v.W / 2, h / 2);
    const g = c.getContext("2d");
    g.scale(0.5, 0.5);
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;
    const cy = h * 0.52 + R;
    const air = g.createRadialGradient(cx, cy, R, cx, cy, R + h * 0.5);
    air.addColorStop(0, "rgba(255,224,188,0.5)");
    air.addColorStop(0.2, "rgba(255,234,212,0.25)");
    air.addColorStop(1, "rgba(255,240,224,0)");
    g.fillStyle = air;
    g.fillRect(0, 0, v.W, h);
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);

    const land = g.createLinearGradient(0, h * 0.5, 0, h);
    land.addColorStop(0, "#c9dfbd");
    land.addColorStop(0.35, "#dae9cd");
    land.addColorStop(1, "#f6ead8");
    g.fillStyle = land;
    g.fill();

    g.save();
    g.clip();
    g.strokeStyle = "rgba(255,255,255,0.65)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, R - 2, 0, TAU);
    g.stroke();
    g.restore();

    // A low fence along the crest.
    const crest = (x) => cy - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
    g.strokeStyle = "rgba(154,115,80,0.5)";
    g.lineWidth = 2;
    for (let x = 12; x < v.W; x += 28) {
      g.beginPath();
      g.moveTo(x, crest(x) + 4);
      g.lineTo(x, crest(x) - 9);
      g.stroke();
    }

    g.lineWidth = 1.2;
    [-2, -6].forEach((o) => {
      g.beginPath();
      for (let x = 0; x <= v.W; x += 10) g.lineTo(x, crest(x) + o);
      g.stroke();
    });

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

  // ---- 1 Light dust, three layers.
  function drawDust(g, f) {
    g.globalAlpha = f.enter;
    for (let n = 0; n < dust.length; n++) {
      const l = dust[n];
      const y =
        -(((f.cam * l.depth * v.H + f.t * l.depth * 1.5) % v.H) + v.H) % v.H;
      const x = -f.px * l.sway;
      const oy = -f.py * l.sway;
      g.drawImage(l.img, x, y + oy, v.W, v.H);
      g.drawImage(l.img, x, y + oy + v.H, v.W, v.H);
    }

    g.globalAlpha = 1;
  }

  // ---- 2 Twinkling light motes: sine-squared, bigger when bright, drifting
  // up 4–10 px/s and swaying over 6 s (twin of midnight 2).
  function drawTwinkles(g, f) {
    for (let n = 0; n < twinkles.length; n++) {
      const m = twinkles[n];
      const y =
        wrap(m.y * v.H - f.t * m.rise - f.cam * v.H * 0.3 * m.depth, v.H + 40) -
        20;

      const x =
        m.x * v.W +
        Math.sin((f.t / 6) * TAU + m.phase) * 10 -
        f.px * 10 * m.depth;

      const tw = Math.pow(breathe(f.t, m.period, m.phase), 2);
      g.globalAlpha = f.enter * (0.12 + 0.78 * tw);
      drawAt(g, mote, x, y - f.py * 10 * m.depth, m.size * (1.2 + 1.2 * tw));
    }
    g.globalAlpha = 1;
  }

  // ---- 3 Dawn veil: a pink-gold wash that sways and rises with the page.
  function drawVeil(g, f) {
    const w = Math.max(v.W * 1.25, v.H * 1.5);
    const h = v.H * 1.9;
    const drift = Math.sin((f.t / 10) * TAU) * v.W * 0.03;

    g.globalAlpha = 0.6 * f.enter;
    g.drawImage(
      veilArt,
      (v.W - w) / 2 + drift - f.px * 5,
      -v.H * 0.1 - f.s * v.H * 0.75 - f.py * 5,
      w,
      h,
    );

    g.globalAlpha = 1;
  }

  // ---- 4 Breathing clouds, pushed by the breeze.
  function drawClouds(g, f, from, to) {
    const base = f.t + gustTravel(f.t) * 1.2;
    const lit = v.desk ? 0.45 * (0.55 + 0.45 * (1 - smooth(0, 0.8, f.s))) : 0;
    for (let n = 0; n < field.length; n++) {
      const c = field[n];
      if (c.depth < from || c.depth >= to) continue;

      const it = clouds[c.kind];
      if (!it) continue;

      if (it.born === null) it.born = f.real;
      const breath = 1 + 0.03 * Math.sin((f.t / 8) * TAU + c.phase);
      const h = c.w * 0.46 * breath;
      const y = (c.y - f.cam * c.depth) * v.H - f.py * 14 * c.depth;
      if (!seen(y, h)) continue;

      const span = v.W + c.w * 2;

      // R3: the gust reaches each cloud when the travelling front gets there.
      const x0 = wrap(c.x * span + base * c.speed, span) - c.w;
      const tl = gustLag(f.t, x0, v.W);

      const x =
        wrap(c.x * span + (f.t + gustTravel(tl) * 1.2) * c.speed, span) -
        c.w -
        f.px * 14 * c.depth;

      const a =
        f.enter * (0.55 + 0.4 * c.depth) * clamp((f.real - it.born) / 1.2);
      g.globalAlpha = a;

      g.save();
      g.translate(x + c.ox, y + c.oy);
      c.sx = x + c.ox;
      c.sy = y + c.oy;
      g.scale(c.flip * breath * (1 + 0.04 * gust(tl)), 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);

      // R5: the side facing the sun is lit, more strongly near it.
      if (lit > 0) {
        const near =
          1 -
          smooth(
            0,
            Math.max(v.W, v.H) * 0.75,
            norm(x - sunNow.x, y - sunNow.y),
          );

        // A tap on the sun sends a wave of light out across the rims.
        const wave = star.ring >= 0 ? sunWave(x, y) : 0;
        if (near > 0.02 || wave > 0.02) {
          const right = sunNow.x > x;
          g.globalAlpha =
            wave > 0
              ? a * Math.min(1, lit * (0.35 + 0.65 * near) + 0.7 * wave)
              : a * lit * (0.35 + 0.65 * near);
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

  // ---- 5–7 The sun, its halo rings and rays. Back pass: top layer first.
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

  function drawSun(g, f) {
    const { x, y, R } = sunNow;
    const warm = 1 - smooth(0, 0.8, f.s);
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
      s.globalAlpha = f.enter * 0.8;
      drawAt(s, haloSoft, x, y, R * 7);
      s.globalAlpha = f.enter * 0.7;
      drawAt(s, haloWarm, x, y, R * 3.6);

      for (let i = 0; i < 3; i++) {
        const k = RING_K[i];
        const rr = R * k * (1 + Math.sin((f.t / 9) * TAU - i * 0.9) * 0.02);
        const dir = i === 1 ? -1 : 1;
        const a = (dir * TAU * f.t) / RING_P[i] + i * 2.2;
        const col = i === 1 ? "rgb(43,106,91)" : "rgb(224,142,94)";

        s.lineWidth = 1;
        s.globalAlpha = f.enter * (0.75 - i * 0.2);
        s.strokeStyle = "#e9ab7c";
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

      s.globalAlpha = f.enter;
      drawAt(s, disc, x, y, R * 2.14);

      // Dimmed evenly, so the glow fades out round instead of being cut
      // off in straight lines at the edges of the text columns.
      s.globalCompositeOperation = "destination-out";
      s.globalAlpha = CORE_VEIL;
      s.fillStyle = "#000";
      s.fillRect(0, 0, v.W, v.H);
    });

    // A tap sweeps the rays round and brightens them.
    const glare = star.kick;
    g.globalAlpha = glare
      ? Math.min(1, f.enter * 0.5 * (1 + 0.5 * glare))
      : f.enter * 0.5;
    drawAt(g, rays, x, y, big * 0.95, big * 0.95, f.t * 0.06 + star.lead);
    g.globalAlpha = glare
      ? Math.min(1, f.enter * 0.35 * (1 + 0.5 * glare))
      : f.enter * 0.35;
    drawAt(
      g,
      rays,
      x,
      y,
      big * 0.75,
      big * 0.75,
      -f.t * 0.08 + 1 - star.lead * 0.6,
    );

    g.globalAlpha = f.enter * (0.35 + 0.45 * warm);
    drawAt(g, haloWarm, x, y, big * 1.25, big * 0.8);
    g.globalAlpha = 1;
  }

  // ---- Sky wanderers (veiled evenly across the screen).

  // 31 Cloud dragon: a body of 20 cloud puffs follows the head along a
  // screen-wide figure-eight (10 s a lap), chasing a glowing pearl; a wave
  // runs down the body, whiskers and mane trail behind, scales glint in turn.
  // Where the dragon's path is at time t, written to AT.
  function dragonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    AT[0] = cx + Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  // The spine's samples, reused every frame.
  const spine = [];

  function drawDragon(g, f) {
    // Cloud dragon: a pearl-white serpent with a peach belly, gold crest and
    // antlers, pink mane, chasing its pearl. Drawn large but soft.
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
    const a = 0.62 * f.enter;

    g.lineCap = "round";
    g.lineJoin = "round";

    // The pearl it chases.
    // The pearl brightens for a near cursor (hover) or a tap.
    const glowUp = 0.3 * dm.near + 0.6 * dm.flash;
    g.globalAlpha = glowUp
      ? Math.min(1, a * (0.6 + 0.4 * pulse) * (1 + glowUp))
      : a * (0.6 + 0.4 * pulse);
    drawAt(g, goldGlow, ex, ey, (40 + 16 * pulse) * zk * (1 + 0.2 * dm.near));
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * zk);

    // Cloud wisps shed from the tail.
    for (let i = 0; i < 4; i++) {
      const p = spine[N - 1 - i * 4];
      g.globalAlpha = a * 0.5 * (1 - i * 0.2);
      drawAt(
        g,
        puff,
        p.x,
        p.y,
        R * (2.2 - i * 0.3),
        R * (1.6 - i * 0.2),
        p.ang,
      );
    }

    // Mane behind the head.
    inHead();
    for (let k = 0; k < hp.maneRoots.length; k++) {
      g.strokeStyle = k % 2 ? PINK : GOLD;
      g.lineWidth = 2.6 - k * 0.3;
      g.globalAlpha = a * 0.85;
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

    // Body with a warm halo, crest, belly band and scales, a sheen.
    g.save();
    g.globalAlpha = a;
    g.shadowColor = "rgba(255,240,222,0.95)";
    g.shadowBlur = 12 * zk;
    g.fillStyle = "#fbf7f1";
    g.fill(d.body);
    g.restore();

    g.globalAlpha = a * 0.9;
    g.fillStyle = GOLD;
    g.fill(d.crest);
    g.fillStyle = "#f3d2b2";
    g.fill(d.belly);
    g.strokeStyle = "rgba(205,150,110,0.55)";
    g.lineWidth = 0.9 * zk;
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

    g.globalAlpha = a * 0.45;
    g.strokeStyle = "rgba(74,95,98,0.6)";
    g.lineWidth = 0.9;
    g.stroke(d.body);

    // Legs over the body edge.
    g.globalAlpha = a;
    paintLeg(
      g,
      leg0,
      "#fbf7f1",
      "rgba(74,95,98,0.4)",
      "rgba(240,190,150,0.8)",
      GOLD,
      zk,
    );

    paintLeg(
      g,
      leg1,
      "#fbf7f1",
      "rgba(74,95,98,0.4)",
      "rgba(240,190,150,0.8)",
      GOLD,
      zk,
    );

    // Head: antlers, skull, jaw, brow, eye, fangs, whiskers.
    inHead();
    {
      g.globalAlpha = a;
      g.strokeStyle = GOLD;
      g.lineWidth = 3;
      g.stroke(hp.antler);

      g.save();
      g.translate(5, 1.5);
      g.lineWidth = 1.8;
      g.globalAlpha = a * 0.7;
      g.stroke(hp.antler);
      g.restore();

      g.save();
      g.translate(1, 3);
      g.rotate(jaw);
      g.translate(-1, -3);
      g.fillStyle = "#f3d2b2";
      g.fill(hp.jaw);
      g.fillStyle = "#fff";
      g.fill(hp.fangs);
      g.restore();

      g.fillStyle = "#fbf7f1";
      g.fill(hp.head);
      g.strokeStyle = "rgba(74,95,98,0.55)";
      g.lineWidth = 0.7;
      g.stroke(hp.head);
      g.strokeStyle = GOLD;
      g.lineWidth = 1.6;
      g.stroke(hp.brow);
      g.strokeStyle = "rgba(74,95,98,0.7)";
      g.lineWidth = 0.9;
      g.stroke(hp.nostril);
      g.fillStyle = "#3b4443";
      g.beginPath();
      g.ellipse(hp.eye[0], hp.eye[1], 2.3, 1.5, -0.15, 0, TAU);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(hp.eye[0] + 0.6, hp.eye[1] - 0.5, 0.6, 0, TAU);
      g.fill();
      g.strokeStyle = GOLD;
      g.globalAlpha = a * 0.9;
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

      g.strokeStyle = GOLD;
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

  // 38 A murmuration: 24 birds morph from V to circle to spiral to wave and
  // back within 10 s, flapping and gliding in turn.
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

  function drawFlock(g, f) {
    const y = sy(0.45, f);
    if (!seen(y, 160 * u)) return;

    const cx = v.W * 0.5 + Math.sin((f.t / 10) * TAU) * v.W * 0.22 - f.px * 6;
    const cy = y + Math.sin((f.t / 5) * TAU) * 12 - f.py * 6;
    const dir = clamp(Math.cos((f.t / 10) * TAU) * 4, -1, 1);
    const k = wrap(f.t + fm.lead, 10) / 2.5;
    const from = Math.floor(k);
    const m = smooth(0.48, 1, k - from);
    const to = (from + 1) % 4;

    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 1.5 * u;
    g.globalAlpha = f.enter * 0.75;
    for (let i = 0; i < 24; i++) {
      FORM(from, i, f.t);
      const ax = AT[0];
      const ay = AT[1];
      FORM(to, i, f.t);
      const bx = AT[0];
      const by = AT[1];
      const x = cx + mix(ax, bx, m) * u * dir + Math.sin(f.t * 0.7 + i) * 3;
      const by2 = cy + mix(ay, by, m) * u + Math.sin(f.t * 0.9 + i * 2) * 3;

      // Hover: shy of a cursor that comes near; a tap scatters them
      // (react.js).
      const b = fm.birds[i];
      flockShy(b, x + b.ox, by2 + b.oy, f, 110 * u);
      b.sx = x + b.ox;
      b.sy = by2 + b.oy;

      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 7.5 + i * 1.3), 0.35, rest * 0.8);
      gull(g, b.sx, b.sy, 7 * u, flap);
    }

    fm.seen = true;
    fm.cx = cx;
    fm.cy = cy;
    fm.r = 130 * u;
    g.globalAlpha = 1;
  }

  function gull(g, x, y, w, flap) {
    g.beginPath();
    g.moveTo(x - w, y - flap * w * 0.55);
    g.quadraticCurveTo(x - w * 0.45, y - w * 0.38 - flap * w * 0.33, x, y);
    g.quadraticCurveTo(
      x + w * 0.45,
      y - w * 0.38 - flap * w * 0.33,
      x + w,
      y - flap * w * 0.55,
    );
    g.stroke();
  }

  // 39 Paper plane on a figure-eight (8 s a lap) with one loop per lap.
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

    g.fillStyle = TEAL;
    for (let i = 2; i < 30; i++) {
      planeAt(f.t - i * 0.03, cx, cy, Ax, Ay);
      const tx = AT[0];
      const ty = AT[1];
      g.globalAlpha = f.enter * 0.5 * (1 - i / 30);
      g.fillRect(tx - 1, ty - 1, 2, 2);
    }

    planeAt(f.t, cx, cy, Ax, Ay);
    const x = AT[0];
    const y = AT[1];
    planeAt(f.t - 0.02, cx, cy, Ax, Ay);
    const bx = AT[0];
    const by = AT[1];
    g.globalAlpha = f.enter;

    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - by, x - bx));
    g.scale(1.4 * u, 1.4 * u);
    tri(g, "#9fb4b8", 22, 0, -16, 3, -11, 12);
    tri(g, "#ffffff", 22, 0, -20, -13, -13, 1);
    tri(g, "#d5e0e1", 22, 0, -13, 1, -16, 5);
    g.strokeStyle = "rgba(74,95,98,0.55)";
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

  // 40 Dandelion seeds drifting right and up, pushed along by the breeze.
  function drawSeeds(g, f) {
    const span = v.W + 80;
    const base = f.t + gustTravel(f.t) * 0.9;
    for (let n = 0; n < seeds.length; n++) {
      const d = seeds[n];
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
        seedArt,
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

  // ---- The closing ridge at the foot of the page.

  // ---- 28 + 29 The closing ridge with its dawn rays (three layers on 6, 4
  // and 3 s, widening in the breeze), its mailbox (an idle roof lamp breathes
  // every 1.6 s) and the postal fox: it sniffs every 8 s with a dust puff and,
  // while the button is live, sits and waves the letter twice per 1.6 s.
  // A shaft's gradient depends only on its layer's length, so each layer's
  // is made once per size instead of for every shaft on every frame.
  const rayGrads = [null, null, null];
  const rayLens = [0, 0, 0];

  function rayGrad(s, L, len) {
    if (rayLens[L] !== len || !rayGrads[L]) {
      const rg = s.createLinearGradient(0, 0, 0, -len);
      rg.addColorStop(0, "rgba(255,214,160,0.5)");
      rg.addColorStop(1, "rgba(255,214,160,0)");
      rayGrads[L] = rg;
      rayLens[L] = len;
    }
    return rayGrads[L];
  }

  function drawRidgeGroup(g, f) {
    const h = v.H * 0.62;
    const y = sy(5.45, f);
    if (y + h * 0.52 - 60 * u > v.H) return;

    const y0 = Math.max(0, Math.floor(y));
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;
    const cyc = y + h * 0.52 + R;
    const crest = (x) => cyc - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
    const slope = (x) =>
      Math.atan((x - cx) / Math.sqrt(Math.max(1, R * R - (x - cx) ** 2)));

    g.globalAlpha = f.enter;
    offscreen(g, 1, 0, y0, v.W, v.H - y0, (s) => {
      s.drawImage(ridge, 0, y, v.W, h);

      for (let i = 0; i < 2; i++) {
        const mx = wrap(i * v.W * 0.6 + f.t * (6 + i * 3), v.W + 400) - 200;
        s.globalAlpha = 0.3 + 0.3 * breathe(f.t, 8, i * 3);
        drawAt(s, haloSoft, mx, crest(mx) - 4 + i * 12, v.W * 0.45, 30);
      }

      // Dawn rays: three layers of light shafts over the crest fanning on
      // 6, 4 and 3 s, widening in each gust.
      for (let L = 0; L < 3; L++) {
        const period = RAY_PERIOD[L];
        for (let i = 0; i < 5; i++) {
          const rx = ((i + 0.5 + L * 0.31) / 5) * v.W;
          const base = crest(rx);
          const len = h * (0.5 - L * 0.1);
          const wid =
            (26 + L * 12) * u * (1 + 0.6 * gust(gustLag(f.t, rx, v.W)));
          const lean = Math.sin((f.t / period) * TAU + i * 1.7) * 0.12;

          s.save();
          s.translate(rx, base);
          s.rotate(lean);
          s.fillStyle = rayGrad(s, L, len);
          s.globalAlpha = 0.18 + 0.14 * breathe(f.t, period, i / 5);
          s.beginPath();
          s.moveTo(-wid * 0.3, 0);
          s.lineTo(-wid, -len);
          s.lineTo(wid, -len);
          s.lineTo(wid * 0.3, 0);
          s.fill();
          s.restore();
        }
      }

      s.globalAlpha = 1;
      for (let n = 0; n < trees.length; n++) {
        const tr = trees[n];
        const gx = tr.x * v.W;
        const t = tr.size * u;
        const kick = gustKick(gustLag(f.t, gx, v.W));
        const sw = Math.sin((f.t / 3.4) * TAU + tr.x * 7) * 0.04 + kick * 0.08;

        s.save();
        s.translate(gx, crest(gx) + 2);
        s.transform(1, 0, sw, 1, 0, 0);
        s.strokeStyle = "#8a6748";
        s.lineWidth = t * 0.12;
        s.beginPath();
        s.moveTo(0, 0);
        s.lineTo(0, -t * 0.55);
        s.stroke();
        for (let m = 0; m < TREE_CROWN.length; m++) {
          const cr = TREE_CROWN[m];
          s.fillStyle = cr[3];
          s.beginPath();
          s.arc(cr[0] * t, cr[1] * t, cr[2] * t, 0, TAU);
          s.fill();
        }
        s.restore();
      }

      s.lineCap = "round";
      for (let n = 0; n < flowers.length; n++) {
        const fl = flowers[n];
        const gx = fl.x * v.W;
        const gy = crest(gx) + fl.d * u;

        const sway =
          Math.sin((f.t / 3) * TAU - gx * 0.012) *
          0.16 *
          (1 + 1.5 * gust(gustLag(f.t, gx, v.W)));

        const hh = fl.h * u;
        const tx = gx + Math.sin(sway) * hh;
        const ty = gy - Math.cos(sway) * hh;

        s.strokeStyle = "#7fb36a";
        s.lineWidth = 1;
        s.beginPath();
        s.moveTo(gx, gy);
        s.lineTo(tx, ty);
        s.stroke();
        s.fillStyle = fl.c;
        s.beginPath();
        s.arc(tx, ty, fl.r * u, 0, TAU);
        s.fill();
      }

      drawMailbox(s, f, crest);
      drawFox(s, f, crest, slope);
    });

    g.globalAlpha = 1;
  }

  function drawMailbox(s, f, crest) {
    // On desktops it stands in the right margin, clear of the text column.
    const x = v.desk ? v.right + (v.W - v.right) / 2 : v.W * 0.18;
    const gy = crest(x) + 12 * u;
    s.save();
    s.translate(x, gy);
    s.scale(u * 1.2, u * 1.2);
    s.fillStyle = "#8a6748";
    s.fillRect(-1.6, -30, 3.2, 30);
    s.fillStyle = SKY;
    s.beginPath();
    s.roundRect(-12, -45, 24, 16, [7, 7, 2, 2]);
    s.fill();
    s.fillStyle = "rgba(0,0,0,0.12)";
    s.fillRect(-12, -33, 24, 4);
    s.strokeStyle = "#e9eef2";
    s.lineWidth = 1;
    s.beginPath();
    s.moveTo(-6, -39);
    s.lineTo(4, -39);
    s.stroke();

    // Idle lamp on the roof, breathing every 1.6 s until the flag goes up.
    const idle = (1 - f.live) * (0.35 + 0.55 * breathe(f.t, 1.6));
    s.globalAlpha = idle;
    drawAt(s, haloWarm, 0, -48, 12 + 12 * idle);
    s.globalAlpha = 1;
    s.fillStyle = "#fff1cf";
    s.beginPath();
    s.arc(0, -47, 1.8, 0, TAU);
    s.fill();

    s.save();
    s.translate(12, -40);
    s.rotate(mix(0.25, -1.45, f.live));
    s.strokeStyle = "#7a6a5a";
    s.lineWidth = 1.6;
    s.beginPath();
    s.moveTo(0, 0);
    s.lineTo(0, -14);
    s.stroke();
    s.fillStyle = "#e0644f";
    s.fillRect(0, -14, 8, 6);

    if (f.live > 0.02) {
      const pulse = breathe(f.t, 1.6);
      s.globalAlpha = f.live * pulse;
      drawAt(s, redLight, 4, -11, 10 + 14 * pulse);
      s.globalAlpha = 1;
    }
    s.restore();
    s.restore();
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

    s.fillStyle = "rgb(120,90,60)";
    for (let j = 1; j <= 14; j++) {
      const q = ph - ((j * 0.35) / 9) * TAU;
      const tx = at(q);
      s.globalAlpha = 0.3 * (1 - j / 15) ** 2 * Math.abs(Math.sin(q));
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

  function drawFoxBody(s, f, run, sit) {
    const p = (TAU * foxT) / 0.5;
    const bob = -Math.abs(Math.sin(p)) * 2 * run;
    s.lineCap = "round";

    s.save();
    s.translate(-16, -16 + bob + sit * 6);

    s.rotate(
      -0.5 +
        Math.sin(p - 1.2) * 0.25 * run +
        Math.sin((f.t / 2) * TAU) * 0.1 -
        sit * 0.5,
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

    const leg = (hx, ph, col, back) => {
      const fold = back ? sit : sit * 0.2;
      s.save();
      s.translate(hx, -10 + bob + (back ? sit * 6 : 0));
      s.rotate(Math.sin(ph) * 0.55 * run - fold * 1.2);
      s.strokeStyle = col;
      s.lineWidth = 3.2;
      s.beginPath();
      s.moveTo(0, 0);
      s.lineTo(0, 10 - fold * 4);
      s.stroke();
      s.fillStyle = "#5a3524";
      s.beginPath();
      s.ellipse(0.8, 10 - fold * 4, 2, 1.3, 0, 0, TAU);
      s.fill();
      s.restore();
    };

    leg(10, p + 0.5, "#c86f38", false);
    leg(-10, p + Math.PI + 0.5, "#c86f38", true);

    s.save();
    s.translate(0, -16 + bob + sit * 4);
    s.rotate(-sit * 0.35);
    s.fillStyle = "#ec9150";
    s.beginPath();
    s.ellipse(0, 0, 18, 8.5, 0, 0, TAU);
    s.fill();
    s.fillStyle = "#fff6ec";
    s.beginPath();
    s.ellipse(12, 3, 6, 5, 0, 0, TAU);
    s.fill();
    s.fillStyle = "#9a7350";
    s.beginPath();
    s.roundRect(-7, -2, 11, 9, 2);
    s.fill();
    s.fillStyle = "#7c5a3d";
    s.fillRect(-7, -2, 11, 3);
    s.strokeStyle = "#7c5a3d";
    s.lineWidth = 1;
    s.beginPath();
    s.moveTo(-3, -2);
    s.lineTo(12, -7);
    s.stroke();
    s.restore();

    leg(12, p, "#e5874a", false);
    leg(-8, p + Math.PI, "#e5874a", true);

    const sniff = bell(wrap(f.t, 8) / 0.9) * (1 - sit);
    s.save();
    s.translate(18, -24 + bob);
    s.rotate(sniff * 0.55 - sit * 0.35);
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
    s.fillStyle = "#2b3340";
    s.beginPath();
    s.arc(13, 1.5, 1.4, 0, TAU);
    s.fill();
    s.beginPath();
    s.arc(3, -2, 1.1, 0, TAU);
    s.fill();
    s.fillStyle = TEAL;
    s.beginPath();
    s.ellipse(2, -6, 7, 1.6, 0, 0, TAU);
    s.fill();
    s.beginPath();
    s.roundRect(-4, -11, 9, 5, 2);
    s.fill();
    s.fillStyle = GOLD;
    s.beginPath();
    s.arc(1, -9, 1, 0, TAU);
    s.fill();
    if (sit > 0.05) {
      // The letter is waved twice in every 1.6 s.
      const wq = wrap(f.t, 1.6) / 1.6;
      const wave = Math.max(bell(wq / 0.22), bell((wq - 0.3) / 0.22));
      s.save();
      s.translate(12, 3);
      s.rotate(-wave * 0.45);
      s.translate(-12, -3);
      s.globalAlpha = sit;
      s.fillStyle = "#ffffff";
      s.strokeStyle = "#c9b9a0";
      s.lineWidth = 0.8;
      s.fillRect(10, 1, 9, 6);
      s.strokeRect(10, 1, 9, 6);
      s.beginPath();
      s.moveTo(10, 1);
      s.lineTo(14.5, 4.5);
      s.lineTo(19, 1);
      s.stroke();
      s.fillStyle = CORAL;
      s.beginPath();
      s.arc(14.5, 4.5, 1, 0, TAU);
      s.fill();
      s.globalAlpha = 1;
      s.restore();
    }
    s.restore();

    // Sniffing kicks up a small dust puff at the nose.
    if (sniff > 0.05) {
      s.fillStyle = "rgb(190,150,110)";
      for (let j = 0; j < 4; j++) {
        const q = wrap(f.t / 0.5 + j / 4, 1);
        s.globalAlpha = sniff * (1 - q) * 0.45;
        s.beginPath();
        s.arc(
          30 + q * 10 * (j % 2 ? 1 : -0.4),
          -2 - q * 10,
          1.6 + q * 3.4,
          0,
          TAU,
        );
        s.fill();
      }

      s.globalAlpha = 1;
    }
  }

  // ---- R2 High cirrus: two thin layers drifting slower than the clouds,
  // nudged by each gust, rising slowly as the page scrolls.
  function drawCirrus(g, f) {
    if (!cirrus) return;

    if (cirrus.born === null) cirrus.born = f.real;
    const k = clamp((f.real - cirrus.born) / 1.2) * f.enter;
    for (let i = 0; i < CIRRUS.length; i++) {
      const ci = CIRRUS[i];
      const y0 = ci[0];
      const scale = ci[1];
      const alpha = ci[2];
      const speed = ci[3];
      const h = v.H * 0.34 * scale;
      const w = h * (512 / 160) * 1.6;

      const y =
        wrap(y0 * v.H - f.cam * v.H * (0.1 + i * 0.05), v.H * 1.4) -
        v.H * 0.2 -
        f.py * 4;

      const x =
        -wrap((f.t + gustTravel(f.t) * 0.6) * speed * u + i * w * 0.37, w) -
        f.px * 4;

      g.globalAlpha = k * alpha * (0.75 + 0.25 * breathe(f.t, 10, i * 0.5));
      for (let xx = x; xx < v.W; xx += w) g.drawImage(cirrus.img, xx, y, w, h);
    }

    g.globalAlpha = 1;
  }

  // ---- R4 Rainbow: a faint arc across the whole sky once the sun is high,
  // blooming and fading over 10 s.
  const BANDS = [
    "255,120,120",
    "255,176,96",
    "255,222,110",
    "130,206,150",
    "110,166,230",
    "168,136,220",
  ];

  const BAND_STOPS = BANDS.map((rgb) => [
    `rgba(${rgb},1)`,
    `rgba(${rgb},0.6)`,
    `rgba(${rgb},0)`,
  ]);

  function drawRainbow(g, f) {
    const y = sy(3.2, f);
    const high = smooth(0.4, 0.6, f.s);
    if (high <= 0 || !seen(y, v.H)) return;

    const R = Math.max(v.W * 0.46, v.H * 0.62);
    const cx = v.W * 0.5 - f.px * 3;
    const cy = y + R * 0.92 - f.py * 3;
    const lw = Math.max(6, R * 0.018);
    const bloom = 0.55 + 0.45 * Math.sin((f.t / 10) * TAU);

    g.lineCap = "butt";
    for (let i = 0; i < BANDS.length; i++) {
      const stops = BAND_STOPS[i];
      const r = R - i * lw;
      const grad = g.createLinearGradient(0, cy - r, 0, cy);
      grad.addColorStop(0, stops[0]);
      grad.addColorStop(0.55, stops[1]);
      grad.addColorStop(1, stops[2]);
      g.strokeStyle = grad;
      g.lineWidth = lw * 1.05;
      g.globalAlpha = f.enter * high * 0.22 * bloom;
      g.beginPath();
      g.arc(cx, cy, r, Math.PI, TAU);
      g.stroke();
    }

    g.globalAlpha = 1;
  }

  // ---- P1 Silk ribbon riding the breeze: its head runs a screen-wide
  // figure-eight (10 s a lap); the cloth twists to show both faces, and each
  // gust, when its front arrives, shakes a fast wave down its length.
  function ribbonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    AT[0] = cx - Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  // The ribbon's cross-sections, reused every frame.
  const ribbonPts = [];

  function drawRibbon(g, f) {
    const y = sy(2.7, f);
    const Ay = v.H * 0.09;
    if (!seen(y, Ay + 120 * u)) return;

    const cx = v.W * 0.5 - f.px * 6;
    const cy = y - f.py * 6;
    const Ax = v.W * 0.36;
    const N = 34;
    const pts = ribbonPts;
    for (let i = 0; i < N; i++) {
      const tt = f.t - i * 0.06;
      ribbonAt(tt, cx, cy, Ax, Ay);
      const px = AT[0];
      const py = AT[1];
      ribbonAt(tt - 0.02, cx, cy, Ax, Ay);
      const qx = AT[0];
      const qy = AT[1];
      const ang = Math.atan2(py - qy, px - qx);
      const gk = gust(gustLag(f.t - i * 0.05, px, v.W));
      const amp = (5 + 16 * gk) * u * (0.2 + i / N);
      const wave = Math.sin(TAU * (f.t / (1.8 - 0.9 * gk)) - i * 0.42) * amp;
      const twist = Math.cos(f.t * 1.2 - i * 0.2);
      const w = 8 * u * (1 - (i / N) * 0.55);
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      const mx = px + nx * wave;
      const my = py + ny * wave;
      const r = pts[i] || (pts[i] = { ax: 0, ay: 0, bx: 0, by: 0, tw: 0 });
      r.ax = mx + nx * w * twist;
      r.ay = my + ny * w * twist;
      r.bx = mx - nx * w * twist;
      r.by = my - ny * w * twist;
      r.tw = twist;
    }

    g.globalAlpha = f.enter * 0.85;
    for (let i = 0; i < N - 1; i++) {
      const p = pts[i];
      const q = pts[i + 1];
      g.fillStyle = p.tw > 0 ? "#f4ae8c" : "#f2cf86";
      g.beginPath();
      g.moveTo(p.ax, p.ay);
      g.lineTo(q.ax, q.ay);
      g.lineTo(q.bx, q.by);
      g.lineTo(p.bx, p.by);
      g.closePath();
      g.fill();
    }

    // A thin gold hem along one edge.
    g.strokeStyle = "rgba(233,180,90,0.8)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(pts[0].ax, pts[0].ay);
    for (let i = 1; i < N; i++) g.lineTo(pts[i].ax, pts[i].ay);
    g.stroke();
    g.globalAlpha = 1;
  }

  // ---- P2 Cloud orca: swims across the whole sky (one crossing in about
  // half a minute, like the clouds), its body rolling in a 4 s wave; it
  // blows a cloud spout every 8 s.
  const sheen = glow("255,255,255", [
    [0, 0.9],
    [0.45, 0.35],
    [1, 0],
  ]);

  const shade = glow("40,52,64", [
    [0, 0.8],
    [0.5, 0.3],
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

    // Dusk-blue orca: countershaded body with a cream halo, a sheen along
    // the back, shade under the chest, cream markings and a misty saddle.
    for (let i = 0; i < w.belly.length; i += 3) {
      g.globalAlpha = a * 0.18;
      drawAt(
        g,
        pinkGlow,
        w.belly[i][0],
        w.belly[i][1] + 0.03 * len,
        0.16 * len,
        0.06 * len,
      );
    }

    const grad = g.createLinearGradient(0, y0 - 0.13 * len, 0, y0 + 0.13 * len);
    grad.addColorStop(0, "#4a5e70");
    grad.addColorStop(0.55, "#64798c");
    grad.addColorStop(1, "#7d91a4");

    g.save();
    g.globalAlpha = a * 0.82;
    g.shadowColor = "rgba(255,244,230,0.9)";
    g.shadowBlur = 16 * u;
    g.fillStyle = grad;
    g.fill(w.body);
    g.restore();

    const b1 = w.back[0];
    const b2 = w.back[1];
    clipGlow(
      g,
      w.body,
      sheen,
      b2[0],
      b2[1],
      0.42 * len,
      0.06 * len,
      w.saddle.rot,
      a * 0.22,
    );

    clipGlow(
      g,
      w.body,
      sheen,
      b1[0],
      b1[1],
      0.18 * len,
      0.04 * len,
      w.saddle.rot,
      a * 0.18,
    );

    clipGlow(
      g,
      w.body,
      shade,
      w.belly[9][0],
      w.belly[9][1],
      0.3 * len,
      0.08 * len,
      w.saddle.rot,
      a * 0.25,
    );

    g.globalAlpha = a * 0.94;
    g.fillStyle = "#fbf6ee";
    g.fill(w.white);
    clipGlow(
      g,
      w.body,
      sheen,
      w.saddle.at[0],
      w.saddle.at[1],
      w.saddle.w,
      w.saddle.h,
      w.saddle.rot,
      a * 0.55,
    );

    g.globalAlpha = a * 0.45;
    g.strokeStyle = "#2f3a40";
    g.lineWidth = 1 * u;
    g.stroke(w.mouth);
    g.globalAlpha = a;
    g.fillStyle = "#2a3338";
    g.beginPath();
    g.arc(w.eye[0], w.eye[1], 2.4 * u, 0, TAU);
    g.fill();

    // The spout: five puffs rise and open out, every 8 s.
    const k = wrap(f.t, 8);
    if (k < 2.2) {
      const q = k / 2.2;
      const bx = w.blow[0];
      const by = w.blow[1];
      for (let j = 0; j < 5; j++) {
        const s = (j - 2) / 2;
        g.globalAlpha = a * bell(q) * 0.9;
        drawAt(
          g,
          puff,
          bx + s * 40 * u * easeOut(q),
          by - (14 + 90 * easeOut(q)) * u + Math.abs(s) * 20 * u * q,
          (20 + 16 * q) * u,
          (17 + 12 * q) * u,
        );
      }
    }

    g.globalAlpha = 1;

    return whaleBox(w, len);
  }

  // ---- P3 A skein of six cranes flying home, right to left, in a slow V;
  // their wings beat on a 1.8 s stroke a beat apart, and the lead drops back
  // every 10 s while the next bird takes the point.
  function drawCranes(g, f) {
    const y0 = sy(4.5, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 140 * u)) return;

    const n = 6;
    const span = v.W + 720 * u;
    const lx =
      v.W + 220 * u - wrap(f.t * (v.W / 22) + span * 0.6, span) - f.px * 8;
    const lap = Math.floor(f.t / 10);
    const e = smooth(0.7, 1, frac(f.t / 10));

    g.lineCap = "round";
    g.lineJoin = "round";
    for (let b = 0; b < n; b++) {
      const ka = (((b - lap) % n) + n) % n;
      const kb = (((b - lap - 1) % n) + n) % n;
      const ax = Math.ceil(ka / 2) * 62 * u;
      const ay = (ka % 2 ? 1 : -1) * Math.ceil(ka / 2) * 28 * u;
      const bx = Math.ceil(kb / 2) * 62 * u;
      const by = (kb % 2 ? 1 : -1) * Math.ceil(kb / 2) * 28 * u;
      const x = lx + mix(ax, bx, e);
      const y = y0 + mix(ay, by, e) + Math.sin(f.t * 0.8 + b) * 3 * u;

      g.globalAlpha = f.enter * 0.9;
      drawCrane(
        g,
        x,
        y,
        1.35 * u,
        TAU * (f.t / 1.8) - b * 0.55,
        1 - Math.abs(ay) / (300 * u),
      );
    }

    g.globalAlpha = 1;
  }

  // One crane facing left: long neck forward, legs trailing behind.
  function drawCrane(g, x, y, k, phase, depth) {
    // A red-crowned crane in side view from slightly above: neck stretched
    // forward (to the left), legs trailing, white wings with black
    // secondaries and fingered primaries. The beat is a quick downstroke and
    // a slower upstroke in which the hand folds and sweeps back.
    const ph = phase + 0.28 * Math.sin(phase);
    const e = 0.95 * Math.cos(ph); // wing elevation
    const fold = Math.max(0, -Math.sin(ph));
    const e2 = -0.75 * fold;
    const tilt = 0.85; // seen from below, as birds overhead are
    const L = 46;
    const wrist = L * 0.42;
    const bob = 1.6 * Math.sin(ph);

    crane.e = e;
    crane.e2 = e2;
    crane.fold = fold;
    crane.tilt = tilt;
    crane.wrist = wrist;
    crane.bob = bob;
    crane.L = L;

    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.globalAlpha *= depth;

    // Far wing behind the body, a shade darker; its underside shows when up.
    craneWing(g, -1, "#e3ddd2");

    // Legs trailing behind, feet together.
    g.strokeStyle = "#4b4c4a";
    g.lineWidth = 1.1;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(12, 2.8 + bob);
    g.lineTo(37, 3.6 + bob);
    g.moveTo(12, 3.4 + bob);
    g.lineTo(36, 4.6 + bob);
    g.stroke();

    // Body, black tertials draping the tail, neck, head, bill.
    const { body, neck, tertials, bill } = cranePaths();
    g.save();
    g.translate(0, bob);
    g.fillStyle = "#fbf8f2";
    g.fill(body);
    g.strokeStyle = "rgba(74,95,98,0.4)";
    g.lineWidth = 0.6;
    g.stroke(body);
    g.fillStyle = "#3d4648";
    g.fill(tertials);
    g.fill(neck);
    g.strokeStyle = "#fbf8f2";
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(-16, -3.4);
    g.quadraticCurveTo(-28, -4.6, -36, -4.6);
    g.stroke();
    g.fillStyle = "#3d4648";
    g.beginPath();
    g.ellipse(-39.2, -3.4, 3.4, 2.5, -0.05, 0, TAU);
    g.fill();
    g.fillStyle = "#fbf8f2";
    g.beginPath();
    g.ellipse(-38, -4.4, 1.6, 1.1, -0.1, 0, TAU);
    g.fill();
    g.fillStyle = "#d65a4a";
    g.beginPath();
    g.ellipse(-40, -5.3, 1.7, 1, -0.1, 0, TAU);
    g.fill();
    g.fillStyle = "#8f8f62";
    g.fill(bill);
    g.restore();

    // Near wing in front.
    craneWing(g, 1, "#fdfbf7");
    g.restore();
  }

  // ---- Answers to a click or a tap (input.js, react.js), left or right
  // button alike. They only add offsets that settle back; idle, the sky is
  // unchanged.
  const dm = dragonMind();
  const fm = flockMind(24);
  let stir = false;
  let breathAcc = 0;

  // Breath sprites (indices into FX) and the dragon's body radius.
  const BREATH_FX = [1, 2, 4];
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

    for (let n = 0; n < seeds.length; n++) {
      const d = seeds[n];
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

    for (let n = 0; n < seeds.length; n++) {
      const d = seeds[n];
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
      const sp = (160 + 120 * Math.random()) * u * (0.8 + 0.3 * dm.power);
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
        -14,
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

  // The sun: a tap sweeps its rays round (`lead`) and brightens them
  // (`kick`, half-life 0.35 s), and sends a gold wave out to 9 sun radii
  // over 1.4 s that lights the clouds' rims as it passes (`ring` is its age).
  const WAVE_LIFE = 1.4;
  const star = { kick: 0, at: -99, lead: 0, ring: -1, rx: 0, ry: 0, R: 1 };

  function starStep(f) {
    star.kick = decay(star.kick, f.dt, 0.35);
    if (!f.calm) star.lead += 1.2 * star.kick * f.dt;

    if (star.ring >= 0) {
      star.ring += f.dt;
      if (star.ring > WAVE_LIFE) star.ring = -1;
    }

    return star.kick > 0 || star.ring >= 0;
  }

  function sunWave(x, y) {
    const k = star.ring / WAVE_LIFE;
    const e = 1 - (1 - k) * (1 - k) * (1 - k);
    const d = norm(x - star.rx, y - star.ry) - star.R * (1 + 8 * e);
    return Math.exp(-(d * d) / 39200) * (1 - k);
  }

  // At most every 0.8 s; reduced motion keeps the light, not the wave.
  function sunTap(f) {
    if (f.real - star.at < 0.8) return;

    star.at = f.real;
    star.kick = 1;
    if (f.calm) return;

    const R = sunNow.R;
    fx.ring(
      sunNow.x,
      sunNow.y,
      R,
      R * 9,
      WAVE_LIFE,
      2.4,
      0.8,
      "rgb(255,206,150)",
    );

    star.ring = 0;
    star.rx = sunNow.x;
    star.ry = sunNow.y;
    star.R = R;
  }

  // Open sky: a breath of breeze that blows the clouds and seeds aside and
  // sends a few motes of light spinning out. At most every 0.35 s.
  let skyAt = -99;

  function skyTap(ev, f) {
    if (f.real - skyAt < 0.35) return;

    skyAt = f.real;

    if (f.calm) {
      fx.spawn(4, ev.x, ev.y, 0, 0, 0.45, 70 * u, 0.5);
      return;
    }

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU + Math.random() * 0.4;
      const sp = (90 + 60 * Math.random()) * u;
      fx.spawn(
        1,
        ev.x,
        ev.y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        0.9 + 0.3 * Math.random(),
        (10 + 8 * Math.random()) * u,
        0.9,
        1.6,
        -12,
        0.4,
      );
    }

    gustAt(ev.x, ev.y, 0, 0, 320 * u, 260 * u);
  }

  // The dragon first (it flies in front), then the flock, the sun, then open sky.
  function input(ev, f) {
    if (onDragon(dm, spine, ev.x, ev.y, BODY * u))
      dragonTap(dm, f.real, f.calm);
    else if (onFlock(fm, ev.x, ev.y)) scatter(ev, f);
    else if (onStar(ev.x, ev.y)) sunTap(f);
    else skyTap(ev, f);
  }

  // ---- Passes. The backdrop slides in underneath, nearest layer first.
  function back(g, f) {
    sunPos(f);
    drawRidgeGroup(g, f);
    drawClouds(g, f, 0, 0.6);
    drawTwinkles(g, f);
    drawSun(g, f);
    drawCirrus(g, f);
    drawDust(g, f);
    drawVeil(g, f);
  }

  function objects(g, f) {
    tick(f);
    drawRainbow(g, f);
    drawDragon(g, f);
    drawFlock(g, f);
    drawPaperPlane(g, f);
    drawRibbon(g, f);
    drawCranes(g, f);
    drawSeeds(g, f);
  }

  function front(g, f) {
    drawClouds(g, f, 0.6, 2);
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

    for (let n = 0; n < dust.length; n++) {
      const l = dust[n];
      l.img.width = l.img.height = 1;
    }

    dust = [];
    ridge = null;
  }

  // Whether a response is still playing (the loop keeps running for it).
  const busy = () => fx.busy() || stir;

  return { resize, objects, soft, front, back, sleep, busy, input };
}

// One crane wing. The pose (elevation, hand fold, bob, size) is set by
// drawCrane in `crane`; outline points are reused between wings.
const CRANE_PLAN = [
  [-3, 0],
  [-6, 0.2],
  [-7.5, 0.42],
  [-4, 0.64],
  [0, 0.84],
  [3.5, 1.0],
  [6, 1.0],
  [7, 0.91],
  [9, 0.965],
  [10.2, 0.87],
  [12, 0.92],
  [13, 0.83],
  [14.8, 0.87],
  [15.4, 0.78],
  [17, 0.8],
  [17.4, 0.7],
  [18.4, 0.55],
  [18.4, 0.35],
  [17, 0.16],
  [12, 0.02],
];

// Planform: wrist forward, five fingered primaries, broad secondaries; the
// black secondaries as their own patch.
const CRANE_SECOND = [
  [18.4, 0.55],
  [18.4, 0.35],
  [17, 0.16],
  [12, 0.02],
  [7, 0.05],
  [9, 0.22],
  [10, 0.4],
  [10.8, 0.56],
  [12.6, 0.68],
  [17.4, 0.7],
];

const crane = { e: 0, e2: 0, fold: 0, tilt: 0, wrist: 0, bob: 0, L: 0 };
const wingPts = Array.from({ length: CRANE_PLAN.length }, () => [0, 0]);

// Wing point (x along the body, s along the span) projected to screen.
function craneWingPts(sd, list) {
  const { e, e2, fold, tilt, wrist, bob, L } = crane;
  for (let i = 0; i < list.length; i++) {
    const wx = list[i][0];
    const s = list[i][1] * L;
    const hand = Math.max(0, s - wrist);
    const arm = Math.min(s, wrist);
    const yy = arm * Math.sin(e) + hand * Math.sin(e + e2);
    const zz = arm * Math.cos(e) + hand * Math.cos(e + e2);

    wingPts[i][0] = -3 + wx + hand * 0.4 * fold;
    wingPts[i][1] = -2 + bob - yy * Math.cos(tilt) + sd * zz * Math.sin(tilt);
  }

  return wingPts;
}

function craneWing(g, sd, light) {
  const path = new Path2D();
  smoothClosed(path, craneWingPts(sd, CRANE_PLAN), CRANE_PLAN.length);
  g.fillStyle = light;
  g.fill(path);

  const sec = new Path2D();
  smoothClosed(sec, craneWingPts(sd, CRANE_SECOND), CRANE_SECOND.length);
  g.fillStyle = "#3d4648";
  g.fill(sec);
  g.strokeStyle = "rgba(74,95,98,0.4)";
  g.lineWidth = 0.6;
  g.stroke(path);
}

// The crane's rigid parts, parsed once on first use.
let craneCache = null;

function cranePaths() {
  if (!craneCache)
    craneCache = {
      body: new Path2D(
        "M-12 0 C-10 -4.6 2 -5.6 12 -3.6 C17 -2.6 21 -1.2 24 0 C20 2.2 12 4.2 2 4.2 C-6 4.2 -12 3 -12 0 Z",
      ),
      neck: new Path2D(
        "M-10 -2.6 C-20 -3.4 -30 -4.6 -37 -5 L-37.6 -1.6 C-30 -1.1 -20 0 -10 2.4 Z",
      ),
      tertials: new Path2D(
        "M12 -3.2 C18 -3.4 24 -1.6 30 0.6 C24 1.8 18 1.6 12 1.2 Z",
      ),
      bill: new Path2D("M-42 -4.2 L-51 -2.8 L-42 -2.2 Z"),
    };
  return craneCache;
}

// ---- Sprites, painted once.

function paintRays() {
  const r = rng(5);
  return sprite(400, 400, (g) => {
    g.translate(200, 200);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU + r() * 0.25;
      const w = 0.03 + r() * 0.07;
      const len = 130 + r() * 68;
      const grad = g.createRadialGradient(0, 0, 14, 0, 0, len);
      grad.addColorStop(0, "rgba(255,244,214,0.75)");
      grad.addColorStop(1, "rgba(255,244,214,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a - w) * len, Math.sin(a - w) * len);
      g.lineTo(Math.cos(a + w) * len, Math.sin(a + w) * len);
      g.fill();
    }
  });
}

function paintVeil() {
  return sprite(256, 256, (g) => {
    [
      [90, 80, 120, "255,186,196", 0.5],
      [176, 120, 130, "255,212,146", 0.45],
      [120, 196, 110, "255,230,200", 0.4],
    ].forEach(([x, y, r, c, a]) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, `rgba(${c},${a})`);
      grad.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
    });
  });
}

function paintPuff() {
  return sprite(64, 56, (g) => {
    [
      [22, 30, 17],
      [38, 24, 19],
      [48, 34, 14],
      [30, 40, 13],
    ].forEach(([x, y, r]) => {
      const grad = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
      grad.addColorStop(0, "rgba(255,255,255,0.98)");
      grad.addColorStop(0.7, "rgba(255,250,246,0.85)");
      grad.addColorStop(1, "rgba(255,246,240,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    });

    const shade = g.createLinearGradient(0, 30, 0, 56);
    shade.addColorStop(0, "rgba(240,196,190,0)");
    shade.addColorStop(1, "rgba(240,196,190,0.3)");
    g.globalCompositeOperation = "source-atop";
    g.fillStyle = shade;
    g.fillRect(0, 0, 64, 56);
  });
}

// A dandelion seed: a short stalk under a clock of fine filaments.
function paintSeed() {
  return sprite(24, 24, (g) => {
    g.strokeStyle = "rgba(122,106,90,0.75)";
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(12, 11);
    g.lineTo(12.4, 22);
    g.stroke();
    g.fillStyle = "#9a7350";
    g.beginPath();
    g.ellipse(12.4, 21.5, 0.9, 1.8, 0, 0, TAU);
    g.fill();
    for (let i = 0; i < 11; i++) {
      const a = Math.PI + (i / 10) * Math.PI;
      const x = 12 + Math.cos(a) * 8;
      const y = 11 + Math.sin(a) * 7;

      g.strokeStyle = "rgba(140,128,116,0.5)";
      g.lineWidth = 0.5;
      g.beginPath();
      g.moveTo(12, 11);
      g.lineTo(x, y);
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.beginPath();
      g.arc(x, y, 1, 0, TAU);
      g.fill();
    }
  });
}
