// Twin of midnight.js: each object keeps the same place, size and rhythm.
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
  gust,
  gustKick,
  gustLag,
  gustTravel,
  makeCanvas,
  mix,
  paintRim,
  paintRings,
  rng,
  smooth,
  sprite,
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

// CIRRUS: height, scale, alpha, speed.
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

// Radius (in R) and seconds per turn.
const RING_K = [1.75, 2.6, 3.7];
const RING_P = [8, 9, 10];
const RING_C = ["rgb(224,142,94)", "rgb(43,106,91)", "rgb(224,142,94)"];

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
// wanderers and the sun's core.
const SHOW = 0.24;
const CORE_SHOW = 0.75;

const HAIR = [GOLD, PINK];
const CORAL = "#e58f6a";
const FLOWER_C = [PINK, GOLD, "#ffffff", CORAL, "#b9a3e3"];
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

  // Indexed by the pool; capped at half alpha, so a response never covers text.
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
        // One rim per side, chosen by where the light is.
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

  let cirrus = null;
  texture("cirrus").then(
    (img) => {
      cirrus = { img, born: null };
      onAsset();
    },
    () => {},
  );

  const stage = createStage();
  const cell = {
    haze: stage.cell(true),
    rays: stage.cell(true),
    flora: stage.cell(true),
    dragon: stage.cell(),
    flock: stage.cell(),
    plane: stage.cell(),
    ribbon: stage.cell(),
    cranes: stage.cell(),
    mailbox: stage.cell(),
    fox: stage.cell(),
  };

  const beamArt = paintBeam();
  const treeArt = paintTree();
  const flowerArt = FLOWER_C.map(paintFlower);

  let v = view;
  let u = 1;
  let field = [];
  let dust = [];
  let twinkles = [];
  let seeds = [];
  let flowers = [];
  let trees = [];
  let ridge = null;
  let arch = null;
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
        // Offsets from input (react.js), and where last drawn.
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
      c: (r() * 5) | 0,
    }));

    const nTrees = v.desk ? 9 : 5;
    trees = Array.from({ length: nTrees }, (_, i) => ({
      x: (i + 0.2 + r() * 0.6) / nTrees,
      size: 24 + r() * 16,
    }));
    ridge = paintRidge();
    sunNow.R = v.desk ? clamp(v.H * 0.09, 58, 92) : clamp(v.W * 0.13, 44, 76);
    core = paintCore(sunNow.R);
    rings = paintRings(
      RING_K.map((k, i) => ({
        r: sunNow.R * k,
        dir: i === 1 ? -1 : 1,
        lineA: 0.75 - i * 0.2,
        beadA: 0.9 - i * 0.15,
        color: RING_C[i],
      })),
      "#e9ab7c",
      v.dpr,
    );
  }

  // Halos and disc never change: one picture instead of three.
  function paintCore(R) {
    const half = R * 3.5;
    const c = makeCanvas(half * 2 * v.dpr, half * 2 * v.dpr);
    const g = c.getContext("2d");
    g.scale(v.dpr, v.dpr);
    g.globalAlpha = 0.8;
    drawAt(g, haloSoft, half, half, R * 7);
    g.globalAlpha = 0.7;
    drawAt(g, haloWarm, half, half, R * 3.6);
    g.globalAlpha = 1;
    drawAt(g, disc, half, half, R * 2.14);
    return freeze(c);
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

    return freeze(c);
  }

  // Same arc as the midnight limb.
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

    return freeze(c);
  }

  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.12;
  const seen = (y, r) => y > -r && y < v.H + r;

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

      // The gust arrives when its travelling front does.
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

      if (lit > 0) {
        const near =
          1 -
          smooth(
            0,
            Math.max(v.W, v.H) * 0.75,
            norm(x - sunNow.x, y - sunNow.y),
          );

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

  function sunPos(f) {
    const x = v.gapX - f.px * 6;

    const y =
      mix(v.H * (v.desk ? 0.72 : 0.78), v.H * 0.2, smooth(0, 1, f.s)) +
      (1 - f.enter) * v.H * 0.12 -
      f.py * 6;

    sunNow.x = x;
    sunNow.y = y;
  }

  // Halo and rays: soft, so they are painted at half the resolution.
  function drawBeams(g, f) {
    const { x, y } = sunNow;
    const warm = 1 - smooth(0, 0.8, f.s);
    const big = Math.max(v.W, v.H);
    g.globalAlpha = f.enter * (0.35 + 0.45 * warm);
    drawAt(g, haloWarm, x, y, big * 1.25, big * 0.8);

    const glare = star.kick;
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

    g.globalAlpha = glare
      ? Math.min(1, f.enter * 0.5 * (1 + 0.5 * glare))
      : f.enter * 0.5;
    drawAt(g, rays, x, y, big * 0.95, big * 0.95, f.t * 0.06 + star.lead);
  }

  function drawSun(g, f) {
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
    const a = 0.62 * f.enter;

    g.lineCap = "round";
    g.lineJoin = "round";

    const glowUp = 0.3 * dm.near + 0.6 * dm.flash;
    g.globalAlpha = glowUp
      ? Math.min(1, a * (0.6 + 0.4 * pulse) * (1 + glowUp))
      : a * (0.6 + 0.4 * pulse);
    drawAt(g, goldGlow, ex, ey, (40 + 16 * pulse) * zk * (1 + 0.2 * dm.near));
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * zk);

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

    g.lineWidth = 2.2 * zk;
    g.globalAlpha = a * 0.85;
    strokeHair(g, d, HAIR);

    haloStroke(g, d.body, "rgb(255,240,222)", zk, a * 0.95);
    g.globalAlpha = a;
    g.fillStyle = "#fbf7f1";
    g.fill(d.body);

    g.globalAlpha = a * 0.9;
    g.fillStyle = GOLD;
    g.fill(d.crest);
    g.fillStyle = "#f3d2b2";
    g.fill(d.belly);
    g.strokeStyle = "rgba(205,150,110,0.55)";
    g.lineWidth = 0.9 * zk;
    strokeScales(g, d.scales);

    g.globalAlpha = a * 0.45;
    g.strokeStyle = "rgba(74,95,98,0.6)";
    g.lineWidth = 0.9;
    g.stroke(d.body);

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

  function drawFlock(f) {
    const y = sy(0.45, f);
    if (!seen(y, 160 * u)) return;

    const cx = v.W * 0.5 + Math.sin((f.t / 10) * TAU) * v.W * 0.22 - f.px * 6;
    const cy = y + Math.sin((f.t / 5) * TAU) * 12 - f.py * 6;
    const dir = clamp(Math.cos((f.t / 10) * TAU) * 4, -1, 1);
    const k = wrap(f.t + fm.lead, 10) / 2.5;
    const from = Math.floor(k);
    const m = smooth(0.48, 1, k - from);
    const to = (from + 1) % 4;

    let far = 0;
    for (let i = 0; i < 24; i++) {
      FORM(from, i, f.t);
      const ax = AT[0];
      const ay = AT[1];
      FORM(to, i, f.t);
      const bx = AT[0];
      const by = AT[1];
      const x = cx + mix(ax, bx, m) * u * dir + Math.sin(f.t * 0.7 + i) * 3;
      const by2 = cy + mix(ay, by, m) * u + Math.sin(f.t * 0.9 + i * 2) * 3;

      const b = fm.birds[i];
      flockShy(b, x + b.ox, by2 + b.oy, f, 110 * u);
      b.sx = x + b.ox;
      b.sy = by2 + b.oy;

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
      f.enter * SHOW * 0.75,
      (s) => paintGulls(s, f),
    );

    fm.seen = true;
    fm.cx = cx;
    fm.cy = cy;
    fm.r = 130 * u;
  }

  // One stroke for the whole flock.
  function paintGulls(g, f) {
    const w = 7 * u;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 1.5 * u;
    g.beginPath();
    for (let i = 0; i < 24; i++) {
      const x = fm.birds[i].sx;
      const y = fm.birds[i].sy;
      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 7.5 + i * 1.3), 0.35, rest * 0.8);
      const mid = y - w * 0.38 - flap * w * 0.33;
      const tip = y - flap * w * 0.55;
      g.moveTo(x - w, tip);
      g.quadraticCurveTo(x - w * 0.45, mid, x, y);
      g.quadraticCurveTo(x + w * 0.45, mid, x + w, tip);
    }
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
    stage.lay(
      v,
      cell.plane,
      x - r,
      y - r,
      x + r,
      y + r,
      f.enter * SHOW,
      (s) => paintPlane(s, x, y, Math.atan2(y - by, x - bx)),
    );
  }

  function drawPlaneTrail(g, f) {
    if (!cell.plane.on) return;

    const cy = sy(2.0, f) - f.py * 10;
    const cx = v.W * (v.desk ? 0.56 : 0.5) - f.px * 10;
    g.fillStyle = TEAL;
    for (let i = 2; i < 30; i++) {
      planeAt(f.t - i * 0.03, cx, cy, v.W * 0.3, 50 * u);
      g.globalAlpha = f.enter * SHOW * 0.5 * (1 - i / 30);
      g.fillRect(AT[0] - 1, AT[1] - 1, 2, 2);
    }
    g.globalAlpha = 1;
  }

  function paintPlane(g, x, y, ang) {
    g.globalAlpha = 1;
    g.save();
    g.translate(x, y);
    g.rotate(ang);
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
        f.enter *
        SHOW *
        0.85 *
        smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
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
    if (y + h * 0.52 - 60 * u > v.H) return;

    const cyc = y + h * 0.52 + R;
    const crest = (x) => cyc - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
    const slope = (x) =>
      Math.atan((x - cx) / Math.sqrt(Math.max(1, R * R - (x - cx) ** 2)));

    // Rays and plants move slowly: each is repainted in turn at a lower rate
    // in its own strip, and only moved with the camera in between.
    const every = v.desk ? 0.03 : 0.06;
    const drop = R - Math.sqrt(Math.max(0, R * R - cx * cx));
    const tall = h * 0.5 + 12;
    const top = Math.round((y + h * 0.52 - tall) * v.dpr) / v.dpr;
    const floor = Math.ceil(drop + 98 * u);
    const bed = Math.round((y + h * 0.52 - 52 * u) * v.dpr) / v.dpr;
    const strip = Math.ceil(tall + drop + 16);
    stage.keep(v, cell.rays, 0, top, v.W, strip, every, f.enter, (s) =>
      paintRidgeRays(s, f, h, (x) => crest(x) - top),
    );
    stage.keep(v, cell.flora, 0, bed, v.W, floor, every, f.enter, (s) =>
      paintFlora(s, f, (x) => crest(x) - bed),
    );

    // Desktop: in the right margin, clear of the text column.
    const bx = v.desk ? v.right + (v.W - v.right) / 2 : v.W * 0.18;
    const by = crest(bx) + 12 * u;
    stage.lay(
      v,
      cell.mailbox,
      bx - 40 * u,
      by - 78 * u,
      bx + 46 * u,
      by + 6 * u,
      f.enter,
      (s) => drawMailbox(s, f, bx, by),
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
    g.globalAlpha = f.enter;
    g.drawImage(ridge, 0, y, v.W, h);
    for (let i = 0; i < 2; i++) {
      const mx = wrap(i * v.W * 0.6 + f.t * (6 + i * 3), v.W + 400) - 200;
      g.globalAlpha = f.enter * (0.3 + 0.3 * breathe(f.t, 8, i * 3));
      drawAt(g, haloSoft, mx, crest(mx) - 4 + i * 12, v.W * 0.45, 30);
    }
    stage.put(g, cell.rays);
    stage.put(g, cell.flora);
    stage.put(g, cell.mailbox);
    stage.put(g, cell.fox);
  }

  function paintRidgeRays(s, f, h, crest) {
    for (let L = 0; L < 3; L++) {
      const period = RAY_PERIOD[L];
      const len = h * (0.5 - L * 0.1);
      for (let i = 0; i < 5; i++) {
        const rx = ((i + 0.5 + L * 0.31) / 5) * v.W;
        const wid =
          (26 + L * 12) * u * (1 + 0.6 * gust(gustLag(f.t, rx, v.W)));

        s.save();
        s.translate(rx, crest(rx));
        s.rotate(Math.sin((f.t / period) * TAU + i * 1.7) * 0.12);
        s.globalAlpha = 0.18 + 0.14 * breathe(f.t, period, i / 5);
        s.drawImage(beamArt, -wid, -len, wid * 2, len);
        s.restore();
      }
    }
  }

  function paintFlora(s, f, crest) {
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
      s.drawImage(treeArt, -t * 0.6, -t * 1.2, t * 1.2, t * 1.2);
      s.restore();
    }

    // Stems in one stroke, heads as sprites.
    s.lineCap = "round";
    s.strokeStyle = "#7fb36a";
    s.lineWidth = 1;
    s.beginPath();
    for (let n = 0; n < flowers.length; n++) {
      const fl = flowers[n];
      const gx = fl.x * v.W;
      const gy = crest(gx) + fl.d * u;
      const sway =
        Math.sin((f.t / 3) * TAU - gx * 0.012) *
        0.16 *
        (1 + 1.5 * gust(gustLag(f.t, gx, v.W)));
      fl.tx = gx + Math.sin(sway) * fl.h * u;
      fl.ty = gy - Math.cos(sway) * fl.h * u;
      s.moveTo(gx, gy);
      s.lineTo(fl.tx, fl.ty);
    }
    s.stroke();

    for (let n = 0; n < flowers.length; n++) {
      const fl = flowers[n];
      drawAt(s, flowerArt[fl.c], fl.tx, fl.ty, fl.r * u * 2.5);
    }
  }

  function drawMailbox(s, f, x, gy) {
    s.lineCap = "round";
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

  const BANDS = [
    "255,120,120",
    "255,176,96",
    "255,222,110",
    "130,206,150",
    "110,166,230",
    "168,136,220",
  ];

  // Painted once on first sight, then only moved and faded.
  function paintArch(R, lw) {
    const w = Math.min(v.W + 12, R * 2 + lw * 2);
    const h = R + lw;
    const k = v.desk ? 1 : v.dpr;
    const c = makeCanvas(w * k, h * k);
    const g = c.getContext("2d");
    g.scale(k, k);
    for (let i = 0; i < BANDS.length; i++) {
      const r = R - i * lw;
      const grad = g.createLinearGradient(0, h - r, 0, h);
      grad.addColorStop(0, `rgba(${BANDS[i]},1)`);
      grad.addColorStop(0.55, `rgba(${BANDS[i]},0.6)`);
      grad.addColorStop(1, `rgba(${BANDS[i]},0)`);
      g.strokeStyle = grad;
      g.lineWidth = lw * 1.05;
      g.beginPath();
      g.arc(w / 2, h, r, Math.PI, TAU);
      g.stroke();
    }
    return { img: freeze(c), w, h };
  }

  function drawRainbow(g, f) {
    const y = sy(3.2, f);
    const high = smooth(0.4, 0.6, f.s);
    const R = Math.max(v.W * 0.46, v.H * 0.62);
    const lw = Math.max(6, R * 0.018);
    const top = y - R * 0.08 - lw - f.py * 3;
    if (high <= 0 || top > v.H || top + R + lw < 0) return;

    if (!arch) arch = paintArch(R, lw);
    const bloom = 0.55 + 0.45 * Math.sin((f.t / 10) * TAU);
    g.globalAlpha = f.enter * high * 0.22 * bloom * SHOW;
    g.drawImage(
      arch.img,
      v.W * 0.5 - f.px * 3 - arch.w / 2,
      top,
      arch.w,
      arch.h,
    );
    g.globalAlpha = 1;
  }

  function ribbonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    AT[0] = cx - Ax * Math.sin(th);
    AT[1] = cy + Ay * Math.sin(2 * th);
  }

  // Reused every frame.
  const ribbonPts = [];

  function drawRibbon(f) {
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
      if (i === 0) {
        box[0] = box[2] = mx;
        box[1] = box[3] = my;
      }
      box[0] = Math.min(box[0], mx);
      box[1] = Math.min(box[1], my);
      box[2] = Math.max(box[2], mx);
      box[3] = Math.max(box[3], my);
    }

    const pad = 12 * u;
    stage.lay(
      v,
      cell.ribbon,
      box[0] - pad,
      box[1] - pad,
      box[2] + pad,
      box[3] + pad,
      f.enter * SHOW * 0.85,
      paintRibbon,
    );
  }

  // One fill per side of the silk.
  function paintRibbon(g) {
    const pts = ribbonPts;
    const N = pts.length;
    for (let side = 0; side < 2; side++) {
      g.fillStyle = side ? "#f2cf86" : "#f4ae8c";
      g.beginPath();
      for (let i = 0; i < N - 1; i++) {
        const p = pts[i];
        if (p.tw > 0 === side > 0) continue;

        const q = pts[i + 1];
        g.moveTo(p.ax, p.ay);
        g.lineTo(q.ax, q.ay);
        g.lineTo(q.bx, q.by);
        g.lineTo(p.bx, p.by);
        g.closePath();
      }
      g.fill();
    }

    g.strokeStyle = "rgba(233,180,90,0.8)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(pts[0].ax, pts[0].ay);
    for (let i = 1; i < N; i++) g.lineTo(pts[i].ax, pts[i].ay);
    g.stroke();
    g.globalAlpha = 1;
  }

  function drawCranes(f) {
    const y0 = sy(4.5, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 140 * u)) return;

    const n = 6;
    const span = v.W + 720 * u;
    const lx =
      v.W + 220 * u - wrap(f.t * (v.W / 22) + span * 0.6, span) - f.px * 8;
    const lap = Math.floor(f.t / 10);
    const e = smooth(0.7, 1, frac(f.t / 10));

    stage.lay(
      v,
      cell.cranes,
      lx - 78 * u,
      y0 - 160 * u,
      lx + 250 * u,
      y0 + 160 * u,
      SHOW,
      (s) => paintCranes(s, f, n, lx, y0, lap, e),
    );
  }

  function paintCranes(g, f, n, lx, y0, lap, e) {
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

  function drawCrane(g, x, y, k, phase, depth) {
    // A quick downstroke and a slower upstroke.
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

    // Far wing first, behind the body.
    craneWing(g, -1, "#e3ddd2");

    g.strokeStyle = "#4b4c4a";
    g.lineWidth = 1.1;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(12, 2.8 + bob);
    g.lineTo(37, 3.6 + bob);
    g.moveTo(12, 3.4 + bob);
    g.lineTo(36, 4.6 + bob);
    g.stroke();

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

    craneWing(g, 1, "#fdfbf7");
    g.restore();
  }

  // Responses only add offsets that settle back; idle, the sky is unchanged.
  const dm = dragonMind();
  const fm = flockMind(24);
  let stir = false;
  let breathAcc = 0;

  // BREATH_FX: indices into FX; BODY: the dragon's body radius.
  const BREATH_FX = [1, 2, 4];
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

    for (let n = 0; n < seeds.length; n++) {
      const d = seeds[n];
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

    for (let n = 0; n < seeds.length; n++) {
      const d = seeds[n];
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

  // `lead`: ray sweep; `kick`: brightness; `ring`: age of the light wave.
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

  // At most every 0.35 s.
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

  // Front to back: dragon, flock, sun, open sky.
  function input(ev, f) {
    if (onDragon(dm, spine, ev.x, ev.y, BODY * u))
      dragonTap(dm, f.real, f.calm);
    else if (onFlock(fm, ev.x, ev.y)) scatter(ev, f);
    else if (onStar(ev.x, ev.y)) sunTap(f);
    else skyTap(ev, f);
  }

  // Soft light first, at half the resolution.
  const haze = (f) => (g) => {
    drawVeil(g, f);
    drawCirrus(g, f);
    drawBeams(g, f);
  };

  function draw(g, f) {
    sunPos(f);
    tick(f);

    // The sheet first, in one go.
    stage.begin();
    stage.soft(v, cell.haze, haze(f));
    layGround(f);
    drawDragon(f);
    drawFlock(f);
    drawPaperPlane(f);
    drawRibbon(f);
    drawCranes(f);
    stage.flush(v, f.real);

    // Then the screen, farthest first.
    stage.put(g, cell.haze);
    drawDust(g, f);
    drawSun(g, f);
    drawTwinkles(g, f);
    drawClouds(g, f, 0, 0.6);
    putGround(g, f);
    drawRainbow(g, f);
    stage.put(g, cell.dragon);
    stage.put(g, cell.flock);
    drawPlaneTrail(g, f);
    stage.put(g, cell.plane);
    stage.put(g, cell.ribbon);
    stage.put(g, cell.cranes);
    drawSeeds(g, f);
    drawClouds(g, f, 0.6, 2);
    fx.step(f.dt);
    fx.draw(g);
  }

  resize(view);

  // Pictures made for one screen size; resize() repaints them identically
  // (seeded).
  function drop() {
    dust.forEach((l) => free(l.img));
    rings.forEach((l) => free(l.img));
    free(ridge);
    free(core);
    free(arch && arch.img);
    dust = [];
    rings = [];
    ridge = arch = core = null;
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

// Pose is set by drawCrane in `crane`; outline points are reused.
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

// x along the body, s along the span, projected to screen.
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

// Parsed once on first use.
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

// A beam 64 wide at the top, narrowing to the ground, full at its foot.
function paintBeam() {
  return sprite(64, 128, (g) => {
    const fade = g.createLinearGradient(0, 128, 0, 0);
    fade.addColorStop(0, "rgba(255,214,160,0.5)");
    fade.addColorStop(1, "rgba(255,214,160,0)");
    g.fillStyle = fade;
    g.beginPath();
    g.moveTo(22.4, 128);
    g.lineTo(0, 0);
    g.lineTo(64, 0);
    g.lineTo(41.6, 128);
    g.fill();
  });
}

// A tree 50 tall, its foot at (30, 60) of 60.
function paintTree() {
  return sprite(60, 60, (g) => {
    const t = 50;
    g.translate(30, 60);
    g.strokeStyle = "#8a6748";
    g.lineWidth = t * 0.12;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(0, -t * 0.55);
    g.stroke();
    for (let m = 0; m < TREE_CROWN.length; m++) {
      const cr = TREE_CROWN[m];
      g.fillStyle = cr[3];
      g.beginPath();
      g.arc(cr[0] * t, cr[1] * t, cr[2] * t, 0, TAU);
      g.fill();
    }
  });
}

// A bead of radius 4 in a box of 10.
function paintFlower(color) {
  return sprite(10, 10, (g) => {
    g.fillStyle = color;
    g.beginPath();
    g.arc(5, 5, 4, 0, TAU);
    g.fill();
  });
}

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
