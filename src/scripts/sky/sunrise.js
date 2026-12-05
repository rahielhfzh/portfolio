// Sunrise: a storybook morning. At the top of the page the sun is just
// leaving the hills; scrolling lets it climb past a rainbow bubble, a brass
// armillary, a teapot pouring clouds, a sky ferris wheel, a turtle carrying
// an island, a glass garden and a sunflower, down to a closing ridge where a
// postal fox keeps watch over the "Send an email" button.
//
// Rules (see the brief): every object always stays in its place and moves in
// closed loops that are pure functions of the scene clock, with no loop longer
// than 10 s; there are no timetables and nothing random. Each numbered object
// has a twin in the midnight sky with the same place, size and rhythm.
// Reactions read the shared frame fields: f.gust (breeze), f.live and f.btn
// (email button), f.mx/f.my (pointer).
import {
  TAU,
  bell,
  breathe,
  clamp,
  drawAt,
  easeOut,
  fbm,
  glow,
  gustKick,
  gustTravel,
  hash,
  makeCanvas,
  mix,
  rng,
  smooth,
  sprite,
  store,
  svgSprite,
  texture,
} from "./kit.js";
import gliderUrl from "../../assets/sky/paraglider.svg?url";

const INK = "#4a5f62";
const TEAL = "#2b6a5b";
const CORAL = "#e58f6a";
const GOLD = "#e9b45a";
const PINK = "#f2a7b8";
const SKY = "#5f86a8";
const BRASS = "#b8894a";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const haloWarm = glow("255,206,150", [[0, 0.95], [0.2, 0.6], [0.5, 0.2], [1, 0]]);
  const haloSoft = glow("255,247,228", [[0, 1], [0.3, 0.65], [1, 0]]);
  const mote = glow("255,222,160", [[0, 1], [0.25, 0.55], [1, 0]]);
  const smoke = glow("214,206,198", [[0, 0.9], [0.4, 0.45], [1, 0]]);
  const flare = glow("255,170,90", [[0, 1], [0.3, 0.55], [1, 0]]);
  const spark = glow("255,255,250", [[0, 1], [0.15, 0.8], [0.4, 0.2], [1, 0]]);
  const pinkGlow = glow("246,186,196", [[0, 0.9], [0.4, 0.35], [1, 0]]);
  const greenGlow = glow("176,222,170", [[0, 0.9], [0.4, 0.35], [1, 0]]);
  const goldGlow = glow("255,214,130", [[0, 1], [0.3, 0.5], [1, 0]]);
  const redLight = glow("236,104,96", [[0, 1], [0.25, 0.5], [1, 0]]);
  const greenLight = glow("80,180,120", [[0, 1], [0.25, 0.5], [1, 0]]);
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
  const bubbleArt = [
    [255, 176, 200],
    [150, 214, 200],
    [255, 210, 140],
    [170, 196, 240],
  ].map((c) => paintBubble(c, 64));
  const bigBubble = paintBubble([190, 210, 236], 160);
  const brassBall = paintBrassBall();
  const moonArt = paintMoon();
  const teapot = paintTeapot();
  const wheelArt = paintWheel();
  const shellArt = paintShell();
  const flowerHead = paintSunflower();
  const house = paintMushroom();
  const puff = paintPuff();
  const balloonArt = ["fish", "fox", "moon", "star"].map(paintShapedBalloon);
  const cargo = paintBalloon("#5f86a8", "#f3efe6", "#a9c4d6");
  // Cloud shapes are prebuilt textures (textures.js).
  const clouds = [];
  [0, 1, 2].forEach((i) =>
    texture(`cloud-${i}`).then(
      (img) => {
        clouds[i] = { img, born: null };
        onAsset();
      },
      () => {},
    ),
  );
  const art = store(onAsset);
  // The paraglider art is only fetched once the camera comes within 1.7
  // viewport heights of its place (3.25), as in the midnight sky.
  const prepare = (cam) => {
    if (Math.abs(3.25 - cam - 0.5) < 1.7) art.load("glider", () => svgSprite(gliderUrl, 140, 150));
  };

  // Ground groups are composed on their own canvas in painter's order, then
  // laid into the back pass (which paints underneath) as one image.
  const scratch = [makeCanvas(2, 2), makeCanvas(2, 2)];

  let v = view;
  let u = 1;
  let field = [];
  let hills = [];
  let dust = [];
  let twinkles = [];
  let seeds = [];
  let belt = [];
  let flowers = [];
  let trees = [];
  let ridge = null;
  let sunNow = { x: 0, y: 0, R: 60 };

  // Objects that react (the fox, the paraglider, the trumpet flower) keep a
  // little state; everything else is a pure function of the clock.
  let lastT = null;
  let foxT = 0;
  let gliderT = 0;
  let glNear = 0;
  let wasNear = false;
  let waveT = 9;
  let aim = -0.35;
  let postPos = null;

  function resize(next) {
    v = next;
    // Tablets sit between phones and desktops (General 15).
    u = v.desk ? 1 : v.W >= 640 ? 0.82 : 0.64;
    const r = rng(77);
    const area = v.W * v.H;
    dust = [
      { n: area / 9000, size: [0.5, 1], a: [0.25, 0.45], depth: 0.1, sway: 3 },
      { n: area / 22000, size: [0.8, 1.4], a: [0.3, 0.55], depth: 0.2, sway: 7 },
      { n: area / 70000, size: [1.2, 2], a: [0.45, 0.7], depth: 0.34, sway: 12 },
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
      };
    });
    hills = [
      ["#e0eaec", 0.2, 0.5, 5],
      ["#d9e5e6", 0.14, 0.7, 19],
      ["#d2e1df", 0.08, 1, 33],
    ].map(([color, base, depth, seed]) => ({
      depth,
      base,
      seed,
      img: paintHill(color, base, seed),
    }));
    seeds = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
      x: (i + r() * 0.6) / (v.desk ? 9 : 5),
      y: 0.35 + r() * 0.5,
      speed: 14 + r() * 12,
      size: (22 + r() * 8) * (v.desk ? 1 : 0.85),
      phase: r() * TAU,
    }));
    belt = Array.from({ length: v.desk ? 46 : 22 }, () => ({
      a: r() * TAU,
      d: 0.86 + r() * 0.3,
      s: 8 + r() * r() * 18,
      w: 0.03 + r() * 0.02,
      spin: (r() - 0.5) * 0.8,
      img: bubbleArt[(r() * bubbleArt.length) | 0],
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
        tone < 0.6 ? "rgb(255,255,255)" : tone < 0.9 ? "rgb(232,186,112)" : "rgb(236,156,136)";
      g.globalAlpha = mix(a[0], a[1], r());
      g.beginPath();
      g.arc(r() * v.W, r() * v.H, mix(size[0], size[1], r()), 0, TAU);
      g.fill();
    }
    return c;
  }

  function paintHill(color, base, seed) {
    const h = v.H * 0.36;
    const c = makeCanvas((v.W + 60) / 1.5, h / 1.5);
    const g = c.getContext("2d");
    g.scale(1 / 1.5, 1 / 1.5);
    const grad = g.createLinearGradient(0, h * 0.35, 0, h);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "#fbe9da");
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, h);
    for (let x = 0; x <= v.W + 66; x += 6)
      g.lineTo(x, h - v.H * (base + (fbm(x / 260 + seed, seed, 0, 4) - 0.5) * 0.2));
    g.lineTo(v.W + 66, h);
    g.fill();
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

  // ---- Layout helpers.
  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.12;
  const seen = (y, r) => y > -r && y < v.H + r;
  // Right zone: beside the content on desktops, at the edge on small screens.
  const zoneR = (w) =>
    v.desk ? Math.max(v.right + w * 0.2, v.W - w * 0.55) : v.W - w * 0.4;
  // Gap zone: the empty column on desktops; on small screens the objects
  // alternate between the two edges so they never sit in the middle.
  const zoneG = (w, side = 1) =>
    v.desk ? v.gapX : side > 0 ? v.W - w * 0.42 : w * 0.42;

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

  // Reacting objects advance their own clocks by the scene clock's step.
  function tick(f) {
    const dt = lastT === null ? 0 : clamp(f.t - lastT, 0, 0.1);
    lastT = f.t;
    foxT += dt * (1 - f.live);
    gliderT += dt * (1 - 0.75 * glNear);
    waveT += dt;
  }

  // ---- 1 Light dust, three layers.
  function drawDust(g, f) {
    g.globalAlpha = f.enter;
    dust.forEach((l) => {
      const y = -(((f.cam * l.depth * v.H + f.t * l.depth * 1.5) % v.H) + v.H) % v.H;
      const x = -f.px * l.sway;
      const oy = -f.py * l.sway;
      g.drawImage(l.img, x, y + oy, v.W, v.H);
      g.drawImage(l.img, x, y + oy + v.H, v.W, v.H);
    });
    g.globalAlpha = 1;
  }

  // ---- 2 Twinkling light motes: sine-squared, bigger when bright, drifting
  // up 4–10 px/s and swaying over 6 s (twin of midnight 2).
  function drawTwinkles(g, f) {
    twinkles.forEach((m) => {
      const y = wrap(m.y * v.H - f.t * m.rise - f.cam * v.H * 0.3 * m.depth, v.H + 40) - 20;
      const x = m.x * v.W + Math.sin((f.t / 6) * TAU + m.phase) * 10 - f.px * 10 * m.depth;
      const tw = Math.pow(breathe(f.t, m.period, m.phase), 2);
      g.globalAlpha = f.enter * (0.12 + 0.78 * tw);
      drawAt(g, mote, x, y - f.py * 10 * m.depth, m.size * (1.2 + 1.2 * tw));
    });
    g.globalAlpha = 1;
  }

  // ---- 3 Dawn veil: a pink-gold wash that sways and rises with the page.
  function drawVeil(g, f) {
    const w = Math.max(v.W * 1.25, v.H * 1.5);
    const h = v.H * 1.9;
    const drift = Math.sin((f.t / 10) * TAU) * v.W * 0.03;
    g.globalAlpha = 0.6 * f.enter;
    g.drawImage(veilArt, (v.W - w) / 2 + drift - f.px * 5, -v.H * 0.1 - f.s * v.H * 0.75 - f.py * 5, w, h);
    g.globalAlpha = 1;
  }

  // ---- 4 Breathing clouds, pushed by the breeze.
  function drawClouds(g, f, from, to) {
    const push = f.t + gustTravel(f.t) * 1.2;
    field.forEach((c) => {
      if (c.depth < from || c.depth >= to) return;
      const it = clouds[c.kind];
      if (!it) return;
      if (it.born === null) it.born = f.real;
      const breath = 1 + 0.03 * Math.sin((f.t / 8) * TAU + c.phase);
      const h = c.w * 0.46 * breath;
      const y = (c.y - f.cam * c.depth) * v.H - f.py * 14 * c.depth;
      if (!seen(y, h)) return;
      const span = v.W + c.w * 2;
      const x = wrap(c.x * span + push * c.speed, span) - c.w - f.px * 14 * c.depth;
      g.globalAlpha = f.enter * (0.55 + 0.4 * c.depth) * clamp((f.real - it.born) / 1.2);
      g.save();
      g.translate(x, y);
      g.scale(c.flip * breath * (1 + 0.04 * f.gust), 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);
      g.restore();
    });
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
    return { x, y, R };
  }

  function drawSun(g, f) {
    const { x, y, R } = sunNow;
    const warm = 1 - smooth(0, 0.8, f.s);
    const big = Math.max(v.W, v.H);
    // The core (the 7R and 3.6R halos, the three rings and the disc) is painted
    // apart and dissolved behind the text columns with the same veil as the
    // sky objects (0.76), so text over it stays readable; it still sits in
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
      [1.75, 2.6, 3.7].forEach((k, i) => {
        const rr = R * k * (1 + Math.sin((f.t / 9) * TAU - i * 0.9) * 0.02);
        const dir = i === 1 ? -1 : 1;
        const a = (dir * TAU * f.t) / [8, 9, 10][i] + i * 2.2;
        const col = i === 1 ? "43,106,91" : "224,142,94";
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
      s.globalAlpha = f.enter;
      drawAt(s, disc, x, y, R * 2.14);
      s.globalCompositeOperation = "destination-out";
      s.globalAlpha = 0.76;
      s.drawImage(v.veil, 0, 0, v.W, v.H);
    });
    g.globalAlpha = f.enter * 0.5;
    drawAt(g, rays, x, y, big * 0.95, big * 0.95, f.t * 0.06);
    g.globalAlpha = f.enter * 0.35;
    drawAt(g, rays, x, y, big * 0.75, big * 0.75, -f.t * 0.08 + 1);
    g.globalAlpha = f.enter * (0.35 + 0.45 * warm);
    drawAt(g, haloWarm, x, y, big * 1.25, big * 0.8);
    g.globalAlpha = 1;
  }

  // ---- 8–14 The opening landscape: three hills that sink as the page
  // scrolls, with the creatures and houses that live on them.
  const groundAt = (hill, top, h, x, f) => {
    const local = x + 30 + f.px * 10 * hill.depth;
    return top + h - v.H * (hill.base + (fbm(local / 260 + hill.seed, hill.seed, 0, 4) - 0.5) * 0.2);
  };

  function drawLandscape(g, f) {
    const h = v.H * 0.36;
    const tops = hills.map(
      (l) => v.H - h + f.cam * v.H * 0.35 * l.depth + (1 - f.enter) * h * 0.5,
    );
    const top0 = Math.min(...tops);
    if (top0 >= v.H) return;
    const y0 = Math.max(0, top0 - 190 * u);
    g.globalAlpha = f.enter;
    offscreen(g, 0, 0, y0, v.W, v.H - y0, (s) => {
      hills.forEach((l, i) => {
        const top = tops[i];
        if (top >= v.H) return;
        s.globalAlpha = 1;
        s.drawImage(l.img, -30 - f.px * 10 * l.depth, top, v.W + 60, h + 2);
        if (l.depth === 0.5) drawSnail(s, f, l, top, h);
        if (l.depth === 0.7) {
          drawMills(s, f, l, top, h);
          drawCaterpillar(s, f, l, top, h);
        }
        if (l.depth === 1) {
          drawLake(s, f, l, top, h);
          drawMushroom(s, f, l, top, h);
        }
        if (l.depth < 1) drawMist(s, f, l, top, h);
      });
    });
    g.globalAlpha = 1;
  }

  // 9 Morning mist at the foot of the far hills.
  function drawMist(s, f, hill, top, h) {
    const w = v.W * (v.desk ? 0.42 : 0.7);
    const span = v.W + w;
    const line = top + h - v.H * hill.base;
    for (let i = 0; i < 3; i++) {
      const x = wrap(i * (span / 3) + f.t * (5 + i * 2) * (hill.depth + 0.3), span) - w / 2;
      const y = line + (i - 1) * 9 + Math.sin((f.t / 10) * TAU + i * 2 + hill.seed) * 4;
      s.globalAlpha = 0.3 + 0.3 * breathe(f.t, 8, i * 2.5 + hill.seed);
      drawAt(s, haloSoft, x, y, w, 34 + i * 6);
    }
    s.globalAlpha = 1;
  }

  // 10 Daisy windmills: petal sails turning every 5.7 s, faster in a gust;
  // a petal glows when it faces the sun.
  function drawMills(s, f, hill, top, h) {
    const spots = v.desk
      ? [[v.gapX - 50, 0.95], [v.gapX + 48, 0.8], [v.W - 170, 0.9]]
      : v.W >= 640
        ? [[v.W * 0.12, 0.85], [v.W * 0.88, 0.75], [v.W * 0.64, 0.7]]
        : [[v.W * 0.14, 0.8], [v.W * 0.86, 0.7]];
    const turn = (TAU * (f.t + 0.4 * gustTravel(f.t))) / 5.7;
    spots.forEach(([x, size], i) => {
      const k = u * size;
      const gy = groundAt(hill, top, h, x, f) + 2;
      const H0 = 58 * k;
      const R = 50 * k;
      s.fillStyle = "#f4ecdd";
      s.beginPath();
      s.moveTo(x - 12 * k, gy);
      s.lineTo(x + 12 * k, gy);
      s.lineTo(x + 8 * k, gy - H0);
      s.lineTo(x - 8 * k, gy - H0);
      s.closePath();
      s.fill();
      s.fillStyle = "rgba(120,90,60,0.08)";
      s.fillRect(x, gy - H0, 10 * k, H0);
      s.fillStyle = "#9a7350";
      s.beginPath();
      s.moveTo(x - 4 * k, gy);
      s.lineTo(x - 4 * k, gy - 9 * k);
      s.arc(x, gy - 9 * k, 4 * k, Math.PI, 0);
      s.lineTo(x + 4 * k, gy);
      s.fill();
      s.fillStyle = TEAL;
      s.beginPath();
      s.moveTo(x - 12 * k, gy - H0);
      s.lineTo(x + 12 * k, gy - H0);
      s.lineTo(x, gy - H0 - 15 * k);
      s.closePath();
      s.fill();
      const hx = x;
      const hy = gy - H0 - 3 * k;
      const toSun = Math.atan2(sunNow.y - hy, sunNow.x - hx);
      for (let j = 0; j < 8; j++) {
        const a = turn + [0, 0.55, 1.2][i] + (j * TAU) / 8;
        s.save();
        s.translate(hx, hy);
        s.rotate(a);
        s.fillStyle = "#fffaf4";
        s.strokeStyle = "rgba(226,160,176,0.75)";
        s.lineWidth = 1;
        s.beginPath();
        s.ellipse(R * 0.54, 0, R * 0.46, R * 0.12, 0, 0, TAU);
        s.fill();
        s.stroke();
        s.strokeStyle = "rgba(242,167,184,0.5)";
        s.beginPath();
        s.moveTo(R * 0.16, 0);
        s.lineTo(R * 0.9, 0);
        s.stroke();
        s.restore();
        const lit = Math.pow(Math.max(0, Math.cos(a - toSun)), 6);
        if (lit > 0.03) {
          s.globalAlpha = lit * 0.9;
          drawAt(s, spark, hx + Math.cos(a) * R * 0.6, hy + Math.sin(a) * R * 0.6, 6 + 18 * k * lit);
          s.globalAlpha = 1;
        }
      }
      s.fillStyle = "#f2c14e";
      s.strokeStyle = "#d99a2b";
      s.lineWidth = 1.2;
      s.beginPath();
      s.arc(hx, hy, R * 0.16, 0, TAU);
      s.fill();
      s.stroke();
    });
  }

  // 11 Caterpillar train: crawls a rounded loop over the middle hill (one lap
  // every 10 s). Its legs ripple head to tail, steam bubbles rise from the
  // driver's hat and the antennae wobble harder in the turns.
  function drawCaterpillar(s, f, hill, top, h) {
    const from = v.desk ? v.gapX - 120 : v.W * 0.3;
    const to = v.desk ? v.gapX + 40 : v.W * 0.64;
    const Ls = to - from;
    const rr = 16 * u;
    const ry = rr * 0.45;
    const L = 2 * Ls + 2 * Math.PI * rr;
    const at = (d) => {
      let q = wrap(d, L);
      if (q < Ls) return { x: from + q, dy: ry, z: 1, dir: 1 };
      q -= Ls;
      if (q < Math.PI * rr) {
        const p = q / rr;
        return { x: to + Math.sin(p) * rr, dy: Math.cos(p) * ry, z: Math.cos(p), dir: Math.cos(p) };
      }
      q -= Math.PI * rr;
      if (q < Ls) return { x: to - q, dy: -ry, z: -1, dir: -1 };
      q -= Ls;
      const p = q / rr;
      return { x: from - Math.sin(p) * rr, dy: -Math.cos(p) * ry, z: -Math.cos(p), dir: -Math.cos(p) };
    };
    const head = (f.t / 10) * L;
    const gap = 11 * u;
    const segs = [];
    for (let i = 0; i < 6; i++) {
      const p = at(head - i * gap);
      p.i = i;
      p.k = 0.9 + 0.1 * p.z;
      p.y = groundAt(hill, top, h, p.x, f) - 7 * u * p.k + p.dy;
      segs.push(p);
    }
    segs.sort((a, b) => a.z - b.z || b.i - a.i);
    segs.forEach((p) => {
      const r = (p.i === 0 ? 8.5 : 7.6 - p.i * 0.25) * u * p.k;
      s.fillStyle = "rgba(60,90,60,0.12)";
      s.beginPath();
      s.ellipse(p.x, p.y + r * 0.95, r, r * 0.25, 0, 0, TAU);
      s.fill();
      if (p.i > 0) {
        const ph = TAU * (f.t / 0.6) - p.i * 0.9;
        const lift = Math.max(0, Math.sin(ph)) * 2.5 * u;
        s.strokeStyle = "#5f8f4e";
        s.lineWidth = 1.4 * u;
        s.lineCap = "round";
        [-0.4, 0.4].forEach((o, j) => {
          const lx = p.x + o * r + Math.cos(ph + j * Math.PI) * 1.2 * u;
          s.beginPath();
          s.moveTo(lx, p.y + r * 0.6);
          s.lineTo(lx, p.y + r * 0.6 + 4 * u - (j ? 2.5 * u - lift : lift));
          s.stroke();
        });
      }
      const body = s.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
      body.addColorStop(0, "#c6e7a8");
      body.addColorStop(1, p.i % 2 ? "#7fbb63" : "#8cc470");
      s.fillStyle = body;
      s.strokeStyle = "rgba(70,110,60,0.4)";
      s.lineWidth = 1;
      s.beginPath();
      s.arc(p.x, p.y, r, 0, TAU);
      s.fill();
      s.stroke();
      if (p.i > 0) {
        s.fillStyle = "#f6d58c";
        s.beginPath();
        s.arc(p.x, p.y - r * 0.45, r * 0.18, 0, TAU);
        s.fill();
        return;
      }
      // The head, squashing through zero width as it turns.
      const fx = Math.sign(p.dir || 1) * Math.max(0.18, Math.abs(p.dir));
      const wob = (0.15 + 0.6 * (1 - Math.abs(p.dir))) * Math.sin((f.t / 0.7) * TAU);
      s.save();
      s.translate(p.x, p.y);
      s.scale(fx, 1);
      s.strokeStyle = "#5f8f4e";
      s.lineWidth = 1.2 * u;
      [[-2, -5], [2, 1]].forEach(([bx, tx]) => {
        const ex = tx * u + wob * 4 * u;
        const ey = -r - 9 * u;
        s.beginPath();
        s.moveTo(bx * u, -r * 0.8);
        s.quadraticCurveTo(bx * u, ey + 3 * u, ex, ey);
        s.stroke();
        s.fillStyle = CORAL;
        s.beginPath();
        s.arc(ex, ey, 1.7 * u, 0, TAU);
        s.fill();
      });
      s.fillStyle = "#fff";
      s.beginPath();
      s.arc(3.6 * u, -2 * u, 2.4 * u, 0, TAU);
      s.fill();
      s.fillStyle = "#2b3340";
      s.beginPath();
      s.arc(4.3 * u, -2 * u, 1.2 * u, 0, TAU);
      s.fill();
      s.fillStyle = "rgba(242,140,150,0.6)";
      s.beginPath();
      s.arc(4 * u, 2.6 * u, 1.6 * u, 0, TAU);
      s.fill();
      // Driver's hat.
      s.fillStyle = TEAL;
      s.beginPath();
      s.ellipse(1 * u, -r * 0.85, r * 0.85, 1.6 * u, 0, 0, TAU);
      s.fill();
      s.fillRect(-r * 0.45, -r * 0.85 - 6 * u, r * 0.95, 6 * u);
      s.fillStyle = CORAL;
      s.fillRect(-r * 0.45, -r * 0.85 - 2.4 * u, r * 0.95, 1.4 * u);
      s.restore();
      for (let j = 0; j < 4; j++) {
        const k = wrap(f.t / 1.4 + j / 4, 1);
        s.globalAlpha = 0.75 * (1 - k) * smooth(0, 0.1, k);
        s.strokeStyle = "#ffffff";
        s.lineWidth = 1;
        s.beginPath();
        s.arc(p.x + Math.sin(k * 6 + j) * 3 * u, p.y - r - 9 * u - k * 24 * u, (1.5 + k * 2) * u, 0, TAU);
        s.stroke();
      }
      s.globalAlpha = 1;
    });
  }

  // 12 Snail observatory: the shell is the dome. It turns once in 6.4 s,
  // stops facing the sun, the telescope slides out toward the sun and its
  // lens glints, then slides back in; a 9 s loop. The eye stalks blink
  // every 7 s.
  function drawSnail(s, f, hill, top, h) {
    const k = u * 1.05;
    const x = v.desk ? Math.max(v.left * 0.6, 84) : v.W * 0.46;
    const y = groundAt(hill, top, h, x, f) + 2;
    const c = wrap(f.t, 9);
    // The turn starts and ends with the slot facing the sun.
    const aim = clamp((sunNow.x - x) / (v.W * 0.5), -1, 1) * 0.9;
    const th = aim + TAU * smooth(0, 6.4, c);
    const ext = smooth(6.4, 7.2, c) * (1 - smooth(8.2, 9, c));
    const glint = bell((c - 7.1) / 1.1);
    const blink = bell(wrap(f.t, 7) / 0.25);
    s.save();
    s.translate(x, y);
    s.scale(k, k);
    s.fillStyle = "#f1d3bd";
    s.beginPath();
    s.ellipse(0, -5, 40, 6, 0, 0, TAU);
    s.fill();
    s.strokeStyle = "#f1d3bd";
    s.lineWidth = 12;
    s.lineCap = "round";
    s.beginPath();
    s.moveTo(24, -7);
    s.quadraticCurveTo(34, -10, 36, -22);
    s.stroke();
    s.fillStyle = "rgba(190,130,110,0.25)";
    s.beginPath();
    s.ellipse(2, -1, 38, 2.4, 0, 0, TAU);
    s.fill();
    const len = 14 * (1 - 0.7 * blink);
    s.lineWidth = 2;
    [[36, 40], [31, 31]].forEach(([bx, ex]) => {
      s.beginPath();
      s.moveTo(bx, -27);
      s.lineTo(ex, -27 - len);
      s.stroke();
      s.fillStyle = "#fff";
      s.beginPath();
      s.arc(ex, -27 - len, 2.6, 0, TAU);
      s.fill();
      s.fillStyle = "#2b3340";
      s.beginPath();
      s.arc(ex + 0.8, -27 - len, 1.2, 0, TAU);
      s.fill();
    });
    s.strokeStyle = "#a9705a";
    s.lineWidth = 1;
    s.beginPath();
    s.arc(39, -22, 2.4, 0.2, 2.2);
    s.stroke();
    // The shell dome.
    const cx = -6;
    const cy = -30;
    const r = 26;
    const shell = s.createRadialGradient(cx - 8, cy - 10, 2, cx, cy, r);
    shell.addColorStop(0, "#fbe0b8");
    shell.addColorStop(0.6, "#e8a86a");
    shell.addColorStop(1, "#c47b45");
    s.fillStyle = shell;
    s.beginPath();
    s.arc(cx, cy, r, 0, TAU);
    s.fill();
    s.save();
    s.clip();
    s.strokeStyle = "rgba(140,80,40,0.45)";
    s.lineWidth = 2.4;
    s.beginPath();
    for (let a = 0; a < 5 * Math.PI; a += 0.2) {
      const rad = 3 + a * 1.55;
      s.lineTo(cx + Math.cos(a + th) * rad, cy + Math.sin(a + th) * rad * 0.92);
    }
    s.stroke();
    const facing = Math.cos(th);
    if (facing > 0) {
      s.globalAlpha = smooth(0, 0.3, facing);
      s.fillStyle = "#7d8f9c";
      s.fillRect(cx + Math.sin(th) * r * 0.6 - 4 * facing, cy - r, 8 * facing, r * 1.1);
    }
    s.restore();
    s.globalAlpha = 1;
    if (ext > 0.01) {
      let a = Math.atan2(sunNow.y - (y + (cy - r * 0.8) * k), sunNow.x - (x + cx * k));
      a = clamp(a, -Math.PI + 0.35, -0.35);
      const bx = cx;
      const by = cy - r * 0.8;
      const tx = bx + Math.cos(a) * 30 * ext;
      const ty = by + Math.sin(a) * 30 * ext;
      s.strokeStyle = BRASS;
      s.lineWidth = 6;
      s.lineCap = "butt";
      s.beginPath();
      s.moveTo(bx, by);
      s.lineTo(tx, ty);
      s.stroke();
      s.strokeStyle = "#8a5f2c";
      s.lineWidth = 7.5;
      s.beginPath();
      s.moveTo(tx - Math.cos(a) * 2, ty - Math.sin(a) * 2);
      s.lineTo(tx, ty);
      s.stroke();
      if (glint > 0.02) {
        s.globalAlpha = glint;
        drawAt(s, spark, tx, ty, 26);
        s.globalAlpha = 1;
      }
    }
    s.restore();
  }

  // 13 Mushroom house with a ginger cat on the cap; windows breathe warm
  // light every 4.8 s, a puff leaves the chimney every 0.9 s and two
  // butterflies circle the cap.
  function drawMushroom(s, f, hill, top, h) {
    const k = (115 * u) / 120;
    const x = v.desk ? v.W - 90 : v.W * 0.82;
    const y = groundAt(hill, top, h, x, f) + 4 * u;
    s.save();
    s.translate(x - 60 * k, y - 110 * k);
    s.scale(k, k);
    const fly = (back) =>
      [[CORAL, 0, 7], [SKY, 2.6, 9]].forEach(([col, p, per]) => {
        const a = (f.t / per) * TAU + p;
        if (Math.sin(a) < 0 !== back) return;
        const bx = 60 + Math.cos(a) * 70;
        const by = 34 + Math.sin(a) * 18 + Math.sin(f.t * 3 + p) * 3;
        const open = 0.25 + 0.75 * Math.abs(Math.sin(f.t * 11 + p));
        s.fillStyle = col;
        s.globalAlpha = back ? 0.6 : 0.95;
        s.beginPath();
        s.ellipse(bx - 3 * open, by, 3.6 * open, 3, -0.4, 0, TAU);
        s.ellipse(bx + 3 * open, by, 3.6 * open, 3, 0.4, 0, TAU);
        s.fill();
        s.globalAlpha = 1;
      });
    fly(true);
    for (let i = 0; i < 5; i++) {
      const q = wrap(f.t / 4.5 + i / 5, 1);
      s.globalAlpha = 0.55 * (1 - q) * smooth(0, 0.12, q);
      drawAt(s, smoke, 90 + q * 18 + Math.sin(q * 5 + i) * 4, 6 - q * 40, 10 + q * 26);
    }
    s.globalAlpha = 1;
    s.drawImage(house, 0, 0, 120, 110);
    const warm = 0.55 + 0.4 * breathe(f.t, 4.8);
    s.globalAlpha = warm * 0.7;
    drawAt(s, haloWarm, 51, 77, 30 + 10 * warm);
    drawAt(s, haloWarm, 71, 77, 30 + 10 * warm);
    s.globalAlpha = warm;
    s.fillStyle = "#ffd59a";
    s.fillRect(47, 73, 8, 8);
    s.fillRect(67, 73, 8, 8);
    s.globalAlpha = 1;
    // The cat, sitting on top of the cap.
    s.save();
    s.translate(46, 10);
    s.strokeStyle = "#e9934f";
    s.lineCap = "round";
    let tx = -6;
    let ty = -3;
    for (let j = 0; j < 4; j++) {
      const a = -2.4 + Math.sin((f.t / 2.4) * TAU - j * 0.6) * 0.45 + j * 0.25;
      s.lineWidth = 2.8 - j * 0.4;
      s.beginPath();
      s.moveTo(tx, ty);
      tx += Math.cos(a) * 4;
      ty += Math.sin(a) * 4;
      s.lineTo(tx, ty);
      s.stroke();
    }
    s.fillStyle = "#e9934f";
    s.beginPath();
    s.ellipse(0, -6, 7, 6.5, 0, 0, TAU);
    s.fill();
    s.beginPath();
    s.arc(4, -14, 5, 0, TAU);
    s.fill();
    s.beginPath();
    s.moveTo(0.5, -16);
    s.lineTo(1.5, -21.5);
    s.lineTo(4.5, -18);
    s.moveTo(4.5, -18.5);
    s.lineTo(8, -21);
    s.lineTo(8.6, -15.5);
    s.fill();
    s.fillStyle = "#fff3e2";
    s.beginPath();
    s.ellipse(2.5, -3, 3.4, 3.6, 0, 0, TAU);
    s.fill();
    const lid = bell(wrap(f.t, 4) / 0.25);
    s.fillStyle = "#3b4443";
    [2.2, 6].forEach((ex) => {
      s.beginPath();
      s.ellipse(ex, -14.5, 0.9, Math.max(0.15, 1.3 * (1 - lid)), 0, 0, TAU);
      s.fill();
    });
    s.restore();
    fly(false);
    s.restore();
  }

  // 14 Lake with a leaf boat crewed by a frog: the hull rocks every 3.6 s and
  // the petal sail follows 0.9 rad later; ripples every 3.2 s, sparkles, and a
  // fish leaps across every 7 s.
  function drawLake(s, f, hill, top, h) {
    const ground = (x) => groundAt(hill, top, h, x, f);
    const lx = v.desk ? v.gapX - 10 : v.W * 0.3;
    const rx = 96 * u;
    const ry = 12 * u;
    const ly = Math.max(ground(lx - rx), ground(lx), ground(lx + rx)) + ry * 1.6;
    s.fillStyle = "#cfe0d6";
    s.beginPath();
    s.ellipse(lx, ly + 1.5, rx + 6, ry + 3, 0, 0, TAU);
    s.fill();
    s.fillStyle = "#bcd9e0";
    s.beginPath();
    s.ellipse(lx, ly, rx, ry, 0, 0, TAU);
    s.fill();
    s.globalAlpha = 0.6;
    s.fillStyle = "#f3f8f8";
    s.beginPath();
    s.ellipse(lx - rx * 0.25, ly - ry * 0.3, rx * 0.5, ry * 0.25, 0, 0, TAU);
    s.fill();
    const bx = lx + Math.sin((f.t / 10) * TAU) * 14 * u;
    s.strokeStyle = "#ffffff";
    s.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
      const q = wrap(f.t / 3.2 + i / 3, 1);
      const rad = (16 + q * 34) * u;
      s.globalAlpha = 0.55 * (1 - q) * smooth(0, 0.1, q);
      s.beginPath();
      s.ellipse(bx, ly, rad, rad * 0.17, 0, 0, TAU);
      s.stroke();
    }
    [-0.7, -0.25, 0.35, 0.75].forEach((o, i) => {
      const tw = Math.pow(breathe(f.t, 2.3 + i * 0.4, i * 0.9), 6);
      if (tw < 0.03) return;
      s.globalAlpha = tw;
      drawAt(s, spark, lx + o * rx, ly + Math.sin(i * 2) * ry * 0.4, 9 * tw + 3);
    });
    // The leaping fish, with a splash ring where it leaves and lands.
    const c = wrap(f.t, 7);
    const x0 = lx + rx * 0.2;
    const x1 = lx + rx * 0.68;
    [[x0, c / 0.6], [x1, (c - 1.1) / 0.6]].forEach(([sx, q]) => {
      if (q <= 0 || q >= 1) return;
      s.globalAlpha = 0.7 * (1 - q);
      s.strokeStyle = "#ffffff";
      s.beginPath();
      s.ellipse(sx, ly, (4 + q * 14) * u, (1 + q * 3) * u, 0, 0, TAU);
      s.stroke();
    });
    const jk = c / 1.1;
    if (jk < 1) {
      const px = mix(x0, x1, jk);
      const py = ly - Math.sin(Math.PI * jk) * 28 * u;
      const ang = Math.atan2(-Math.cos(Math.PI * jk) * Math.PI * 28 * u, x1 - x0);
      s.globalAlpha = 1;
      s.save();
      s.translate(px, py);
      s.rotate(ang);
      s.scale(u, u);
      s.fillStyle = "#f08a52";
      s.beginPath();
      s.ellipse(0, 0, 7.5, 3.4, 0, 0, TAU);
      s.fill();
      s.beginPath();
      s.moveTo(-6, 0);
      s.lineTo(-12, -4);
      s.lineTo(-12, 4);
      s.fill();
      s.fillStyle = "#2b3340";
      s.beginPath();
      s.arc(4.2, -0.8, 0.9, 0, TAU);
      s.fill();
      s.restore();
    }
    s.globalAlpha = 1;
    const rock = (f.t / 3.6) * TAU;
    const hull = Math.sin(rock) * 0.06;
    const sail = Math.sin(rock - 0.9) * 0.08;
    s.save();
    s.translate(bx, ly - 2 * u);
    s.rotate(hull);
    s.scale(u * 1.15, u * 1.15);
    s.save();
    s.rotate(sail - hull * 0.5);
    s.strokeStyle = "#8a6748";
    s.lineWidth = 1.4;
    s.beginPath();
    s.moveTo(3, -2);
    s.lineTo(3, -32);
    s.stroke();
    s.fillStyle = "#f6c1cf";
    s.strokeStyle = "#e590a6";
    s.lineWidth = 1;
    s.beginPath();
    s.moveTo(4, -31);
    s.quadraticCurveTo(20, -18, 4, -5);
    s.quadraticCurveTo(9, -18, 4, -31);
    s.fill();
    s.stroke();
    s.restore();
    s.fillStyle = "#7fb36a";
    s.beginPath();
    s.moveTo(-26, -2);
    s.quadraticCurveTo(0, 10, 26, -2);
    s.quadraticCurveTo(0, -5, -26, -2);
    s.fill();
    s.strokeStyle = "#5b8f4e";
    s.lineWidth = 1;
    s.beginPath();
    s.moveTo(-24, -1);
    s.quadraticCurveTo(0, 3, 24, -1);
    s.stroke();
    s.beginPath();
    s.moveTo(26, -2);
    s.quadraticCurveTo(31, -4, 30, -9);
    s.stroke();
    const hop = Math.sin((f.t / 1.8) * TAU) * 0.8;
    s.fillStyle = "#8cc96a";
    s.beginPath();
    s.ellipse(-11, -6 + hop, 7, 5, 0, 0, TAU);
    s.fill();
    [-14, -8].forEach((ex) => {
      s.fillStyle = "#8cc96a";
      s.beginPath();
      s.arc(ex, -10.5 + hop, 2.8, 0, TAU);
      s.fill();
      s.fillStyle = "#fff";
      s.beginPath();
      s.arc(ex, -10.8 + hop, 1.8, 0, TAU);
      s.fill();
      s.fillStyle = "#2b3340";
      s.beginPath();
      s.arc(ex + 0.4, -10.8 + hop, 0.9, 0, TAU);
      s.fill();
    });
    s.strokeStyle = "#4d7f3e";
    s.beginPath();
    s.arc(-11, -6 + hop, 3, 0.3, 2.8);
    s.stroke();
    s.restore();
  }

  // ---- Sky objects (veiled behind the text columns).

  // 15 Giant rainbow bubble with a ribbon ring and a bubble moon; its swirl
  // turns once every 10 s.
  const RIBBON = [[PINK, 1.45], ["#f6d58c", 1.56], ["#9fd3c7", 1.67], ["#a9c4e6", 1.78]];
  const SWIRL = ["rgba(255,170,200,1)", "rgba(150,214,200,1)", "rgba(255,214,140,1)"];
  function drawGiantBubble(g, f) {
    const r = 120 * u;
    const y = sy(0.24, f) + Math.sin((f.t / 8) * TAU) * 4 - f.py * 16;
    if (!seen(y, r * 2.4)) return;
    const x = zoneR(r * 2) - f.px * 16;
    const spin = (f.t / 10) * TAU;
    const a = f.enter;
    const ribbon = (front) => {
      g.save();
      g.translate(x, y);
      g.rotate(-0.38);
      g.beginPath();
      g.rect(-r * 3, front ? 0 : -r * 3, r * 6, r * 3);
      g.clip();
      g.scale(1, 0.27);
      g.lineWidth = r * 0.09;
      RIBBON.forEach(([col, k]) => {
        g.strokeStyle = col;
        g.globalAlpha = a * 0.55;
        g.beginPath();
        g.arc(0, 0, r * k, 0, TAU);
        g.stroke();
      });
      g.restore();
    };
    ribbon(false);
    g.globalAlpha = a;
    drawAt(g, bigBubble, x, y, r * 2);
    g.save();
    g.beginPath();
    g.arc(x, y, r * 0.95, 0, TAU);
    g.clip();
    g.lineWidth = r * 0.06;
    g.lineCap = "round";
    SWIRL.forEach((col, j) => {
      const o = spin + j * 2.1;
      g.strokeStyle = col;
      g.globalAlpha = a * 0.3;
      g.beginPath();
      g.arc(x + Math.cos(o) * r * 0.12, y + Math.sin(o) * r * 0.08, r * (0.5 + j * 0.16), o, o + 1.6);
      g.stroke();
    });
    g.restore();
    ribbon(true);
    const m = (f.t / 10) * TAU + 0.6;
    const mx = Math.cos(m) * r * 2.4;
    const my = Math.sin(m) * r * 0.45;
    if (!(Math.sin(m) < 0 && Math.abs(mx) < r)) {
      g.globalAlpha = a;
      drawAt(g, bubbleArt[0], x + mx * 0.93 + my * 0.37, y - mx * 0.37 + my * 0.93, r * 0.32);
    }
    g.globalAlpha = 1;
  }

  // 16 Brass armillary with 42 the origami crane orbiting it; a paper ribbon
  // (50–160 px) streams away from the armillary and grows as the crane swings
  // close, with 4–10 paper scraps in its wake.
  function craneAt(t, R) {
    const e = 0.45;
    const A = R * 1.6;
    const M = (TAU * t) / 10;
    const E = M + e * Math.sin(M) + 0.5 * e * e * Math.sin(2 * M);
    return { px: A * (Math.cos(E) - e), pz: A * Math.sqrt(1 - e * e) * Math.sin(E), near: (1 + Math.cos(E)) / 2 };
  }

  function drawArmillary(g, f) {
    const R = 115 * u;
    const y = sy(0.7, f) - f.py * 11;
    if (!seen(y, R * 2)) return;
    const x = zoneG(R * 2, -1) - f.px * 11;
    const TILT = -0.3;
    const project = (c) => {
      const lz = c.pz * 0.34;
      return [
        x + c.px * Math.cos(TILT) - lz * Math.sin(TILT),
        y + c.px * Math.sin(TILT) + lz * Math.cos(TILT),
      ];
    };
    const now = craneAt(f.t, R);
    const crane = () => {
      // A paper ribbon streams away from the armillary, 50–160 px, longer
      // and brighter as the crane swings close.
      {
        const [cx, cy] = project(now);
        const dx = cx - x;
        const dy = cy - y;
        const d = Math.hypot(dx, dy) || 1;
        const ux = dx / d;
        const uy = dy / d;
        const len = (50 + 110 * now.near) * u;
        const rg = g.createLinearGradient(cx, cy, cx + ux * len, cy + uy * len);
        rg.addColorStop(0, "rgba(243,182,160,0.85)");
        rg.addColorStop(1, "rgba(251,233,216,0)");
        g.globalAlpha = f.enter * (0.35 + 0.65 * now.near);
        g.strokeStyle = rg;
        g.lineWidth = 3.2 * u;
        g.lineCap = "round";
        g.beginPath();
        for (let k = 0; k <= 12; k++) {
          const q = k / 12;
          const wv = Math.sin(q * 9 - f.t * 6) * 5 * u * q;
          const px = cx + ux * len * q - uy * wv;
          const py = cy + uy * len * q + ux * wv;
          if (k) g.lineTo(px, py);
          else g.moveTo(px, py);
        }
        g.stroke();
      }
      for (let j = 10; j >= 1; j--) {
        if (j > 4 + 6 * now.near) continue;
        const c = craneAt(f.t - j * 0.09, R);
        const [bx, by] = project(c);
        g.globalAlpha = f.enter * (1 - j / 11) * (0.3 + 0.7 * now.near);
        g.fillStyle = j % 2 ? "#f3b6a0" : "#fbe9d8";
        g.save();
        g.translate(bx, by);
        g.rotate(f.t * 3 + j);
        g.fillRect(-2 * u, -2 * u, 4 * u, 4 * u);
        g.restore();
      }
      const [cx, cy] = project(now);
      const [qx, qy] = project(craneAt(f.t - 0.05, R));
      const z = now.pz >= 0 ? 1 : -1;
      g.globalAlpha = f.enter;
      drawCrane(g, f, cx, cy, cx - qx, cy - qy, 1.4 * u * (0.85 + 0.15 * z));
      if (now.near > 0.7) {
        g.globalAlpha = f.enter * smooth(0.7, 1, now.near);
        drawAt(g, spark, cx, cy, 30 * u);
      }
    };
    if (now.pz < 0) crane();
    g.save();
    g.translate(x, y);
    g.rotate(TILT);
    g.globalAlpha = f.enter;
    const mer = Math.cos((TAU * f.t) / 10);
    g.strokeStyle = "rgba(184,137,74,0.5)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.ellipse(0, 0, R * 0.42 * Math.abs(mer) + 0.5, R * 0.42, 0, 0, TAU);
    g.stroke();
    const beads = [0.3, 0.5, 0.74, 1].map((k, i) => {
      const rx = R * k * mix(0.5, 1, f.enter);
      const a = (TAU * f.t) / [1.6, 3.5, 6.4, 10][i] + i * 2.1 + 0.8;
      g.strokeStyle = "rgba(184,137,74,0.6)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.ellipse(0, 0, rx, rx * 0.34, 0, 0, TAU);
      g.stroke();
      for (let s = 0; s < 6; s++) {
        g.strokeStyle = `rgba(${i === 1 ? "43,106,91" : "233,170,80"},${(0.5 * (1 - s / 6)).toFixed(3)})`;
        g.lineWidth = 2.2;
        g.beginPath();
        g.ellipse(0, 0, rx, rx * 0.34, 0, a - (s + 1) * 0.12, a - s * 0.12);
        g.stroke();
      }
      return { x: Math.cos(a) * rx, y: Math.sin(a) * rx * 0.34, z: Math.sin(a), i };
    });
    const bead = (b) => {
      const sz = [8, 10, 12, 9][b.i] * (1 + b.z * 0.16) * (R / 115);
      drawAt(g, brassBall, b.x, b.y, sz);
    };
    beads.filter((b) => b.z < 0).forEach(bead);
    const pulse = 1 + Math.sin((TAU * f.t) / 7) * 0.04;
    g.globalAlpha = f.enter * 0.7;
    drawAt(g, goldGlow, 0, 0, R * 0.75 * pulse);
    g.globalAlpha = f.enter;
    drawAt(g, brassBall, 0, 0, R * 0.24 * pulse);
    beads.filter((b) => b.z >= 0).forEach(bead);
    g.restore();
    if (now.pz >= 0) crane();
    g.globalAlpha = 1;
  }

  // An origami crane in side view, flying along (vx, vy); wings fold on a
  // 0.9 s flap.
  function drawCrane(g, f, x, y, vx, vy, k) {
    const flap = Math.sin((f.t / 0.9) * TAU);
    const tip = -10 - 50 * (0.5 + 0.5 * flap);
    g.save();
    g.translate(x, y);
    g.scale(vx < 0 ? -k : k, k);
    g.rotate(clamp(Math.atan2(vy, Math.abs(vx) + 1e-3), -0.5, 0.5) * (vx < 0 ? -1 : 1));
    const tri = (col, pts) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.closePath();
      g.fill();
    };
    tri("#e4c7b4", [-4, -3, 10, -3, -14 + 6 * flap, tip * 0.8]);
    tri("#f3b6a0", [-18, 0, 0, -8, 22, 0, 0, 6]);
    tri("#f7cbb8", [12, -2, 38, -26, 42, -24, 16, 2]);
    tri("#e9a98f", [38, -26, 48, -26, 42, -22]);
    tri("#f7cbb8", [-12, -2, -42, -20, -36, -14, -10, 3]);
    tri("#fbe9d8", [-8, -3, 12, -3, -10, tip]);
    g.strokeStyle = "rgba(180,120,100,0.6)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(2, -3);
    g.lineTo(-10, tip);
    g.moveTo(-18, 0);
    g.lineTo(22, 0);
    g.stroke();
    g.restore();
  }

  // 17 Day moon: breathing halo, a glint running once round its rim in 8 s.
  function drawMoon(g, f) {
    const r = 40 * u;
    const y = sy(1.2, f) - f.py * 14;
    if (!seen(y, r * 4)) return;
    const x = (v.desk ? v.W - Math.max((v.W - v.right) / 2, r * 1.4) : v.W - r * 1.6) - f.px * 14;
    const breath = 1 + 0.06 * Math.sin((f.t / 4) * TAU);
    g.globalAlpha = f.enter * 0.75;
    drawAt(g, haloSoft, x, y, r * 6 * breath);
    g.globalAlpha = f.enter;
    drawAt(g, moonArt, x, y, r * 2, r * 2, -0.3);
    const ang = 2.2 + (f.t / 8) * TAU;
    const gl = 0.25 + 0.75 * Math.pow(breathe(f.t, 8, 2), 3);
    const dx = x + Math.cos(ang) * r * 0.92;
    const dy = y + Math.sin(ang) * r * 0.92;
    g.globalAlpha = f.enter * gl;
    drawAt(g, spark, dx, dy, r * 1.3);
    drawAt(g, spark, dx, dy, r * 2.4 * gl, 2, ang + Math.PI / 2);
    g.globalAlpha = 1;
  }

  // 18 Cloud teapot: pours a stream of cloud; the lid rattles every 0.8 s,
  // the handle lamps pulse in a 1.6 s rhythm, a cargo balloon swings on its
  // tether.
  function drawTeapot(g, f) {
    const w = 180 * u;
    const k = w / 180;
    const y = sy(1.55, f) + Math.sin((f.t / 8) * TAU) * 6 - f.py * 11;
    if (!seen(y, 140 * k)) return;
    const x = zoneG(w, 1) - f.px * 11;
    g.save();
    g.translate(x, y);
    g.rotate(-0.28 + Math.sin((f.t / 8) * TAU) * 0.03);
    g.scale(k, k);
    g.translate(-90, -70);
    const sw = Math.sin((f.t / 4) * TAU) * 0.025;
    const bx = 150 + Math.sin(sw) * 92 + 26;
    const by = 50 - Math.cos(sw) * 92;
    g.globalAlpha = f.enter;
    g.strokeStyle = "rgba(122,106,90,0.6)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(150, 52);
    g.quadraticCurveTo(160, 20, bx, by + 18);
    g.stroke();
    drawAt(g, cargo, bx, by, 30, 42, sw * 4);
    for (let j = 0; j < 9; j++) {
      const q = wrap(f.t / 1.6 + j / 9, 1);
      const px = 14 - q * 36 - q * q * 12 + Math.sin(q * 6 + j) * 3;
      const py = 50 + q * 80;
      const sz = 12 + q * 36;
      g.globalAlpha = f.enter * 0.8 * (1 - q) * smooth(0, 0.12, q);
      const cl = clouds[j % 3];
      if (cl) drawAt(g, cl.img, px, py, sz * 1.6, sz * 0.8);
      else drawAt(g, haloSoft, px, py, sz * 1.4, sz);
    }
    g.globalAlpha = f.enter;
    g.drawImage(teapot, 0, 0, 180, 130);
    const kk = wrap(f.t, 0.8) / 0.8;
    const lift = bell(kk / 0.3);
    g.save();
    g.translate(90, 36 - lift * 3);
    g.rotate(Math.sin(kk * TAU * 2) * 0.06 * lift);
    const lidFill = g.createLinearGradient(0, -12, 0, 0);
    lidFill.addColorStop(0, "#ffffff");
    lidFill.addColorStop(1, "#dfe7ee");
    g.fillStyle = lidFill;
    g.beginPath();
    g.ellipse(0, 0, 24, 10, 0, Math.PI, TAU);
    g.fill();
    g.strokeStyle = "rgba(95,134,168,0.6)";
    g.lineWidth = 1.2;
    g.stroke();
    g.fillStyle = SKY;
    g.beginPath();
    g.arc(0, -11, 5, 0, TAU);
    g.fill();
    g.restore();
    for (let j = 0; j < 3; j++) {
      const q = wrap(f.t / 1.2 + j / 3, 1);
      g.globalAlpha = f.enter * 0.6 * (1 - q) * smooth(0, 0.15, q);
      drawAt(g, haloSoft, 90 + (j - 1) * 10 + Math.sin(q * 5 + j) * 4, 30 - q * 34, 12 + q * 18);
    }
    [[156, 58, 0], [163, 78, 0.27], [156, 98, 0.54]].forEach(([lx, ly, off]) => {
      const q = wrap(f.t + off, 1.6);
      const on = Math.max(bell(q / 0.32), bell((q - 0.44) / 0.32));
      g.globalAlpha = f.enter * (0.3 + 0.7 * on);
      drawAt(g, goldGlow, lx, ly, 10 + 18 * on);
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 19 A belt of soap bubbles orbiting a wide ellipse.
  function drawBubbleBelt(g, f) {
    const y = sy(1.75, f);
    const rx = Math.max(v.W * 0.62, 420 * u);
    if (!seen(y, v.H * 0.4)) return;
    g.globalAlpha = 0.85 * f.enter;
    belt.forEach((b) => {
      const a = b.a + f.t * b.w;
      const ex = Math.cos(a) * rx * b.d;
      const ey = Math.sin(a) * rx * 0.2 * b.d;
      const near = 1 + Math.sin(a) * 0.4;
      const s = b.s * near * (v.desk ? 1 : 0.8);
      drawAt(
        g,
        b.img,
        v.W * 0.5 + ex * 0.97 + ey * 0.25 - f.px * 10 * near,
        y - ex * 0.25 + ey * 0.97 - f.py * 10 * near,
        s,
        s,
        f.t * b.spin + b.a,
      );
    });
    g.globalAlpha = 1;
  }

  // 20 Sky ferris wheel on a cloud: a turn every 10 s, cabins stay upright
  // and swing a little, rim lamps breathe red and green in turn.
  const CABINS = [TEAL, CORAL, GOLD, SKY];
  function drawWheel(g, f) {
    const R = 100 * u;
    const y = sy(2.1, f) - f.py * 12;
    if (!seen(y, R * 2.4)) return;
    const x = zoneG(R * 2.2, -1) - f.px * 12;
    const rot = (TAU * f.t) / 10;
    g.globalAlpha = f.enter;
    g.strokeStyle = "#c98f6a";
    g.lineWidth = 3 * u;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x - R * 0.55, y + R * 1.15);
    g.moveTo(x, y);
    g.lineTo(x + R * 0.55, y + R * 1.15);
    g.moveTo(x - R * 0.3, y + R * 0.64);
    g.lineTo(x + R * 0.3, y + R * 0.64);
    g.stroke();
    [-0.6, 0, 0.6].forEach((k, j) => {
      const cl = clouds[j];
      if (cl) drawAt(g, cl.img, x + k * R * 0.7, y + R * 1.2, R * 1.1, R * 0.5);
      else drawAt(g, haloSoft, x + k * R * 0.7, y + R * 1.2, R, R * 0.5);
    });
    drawAt(g, wheelArt, x, y, R * 2.1, R * 2.1, rot);
    for (let j = 0; j < 8; j++) {
      const a = rot + ((j + 0.5) * TAU) / 8;
      const on = Math.pow(breathe(f.t, 1.8, j % 2 ? 0.9 : 0), 1.6);
      g.globalAlpha = f.enter * (0.25 + 0.75 * on);
      drawAt(g, j % 2 ? greenLight : redLight, x + Math.cos(a) * R * 0.98, y + Math.sin(a) * R * 0.98, (6 + on * 10) * u);
    }
    g.globalAlpha = f.enter;
    for (let j = 0; j < 8; j++) {
      const a = rot + (j * TAU) / 8;
      const px = x + Math.cos(a) * R;
      const py = y + Math.sin(a) * R;
      g.save();
      g.translate(px, py);
      g.rotate(Math.cos(a) * 0.08 + Math.sin((f.t / 2.5) * TAU + j) * 0.04);
      g.scale(u, u);
      g.strokeStyle = "#8a6748";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 5);
      g.stroke();
      g.fillStyle = CABINS[j % 4];
      g.beginPath();
      g.roundRect(-9, 5, 18, 14, 4);
      g.fill();
      g.fillStyle = "#fff6ec";
      g.fillRect(-6, 8, 12, 5);
      g.fillStyle = "rgba(0,0,0,0.12)";
      g.fillRect(-9, 16, 18, 3);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  // 21 Turtle island: a giant turtle paddles through the air (6 s stroke)
  // carrying a grassy island with a swaying tree and a waterfall that ends in
  // mist and a small rainbow. Its head turns slowly.
  function flipper(g, x, y, k, ang, col) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.scale(k, k);
    g.fillStyle = col;
    g.beginPath();
    g.ellipse(-4, 16, 10, 26, 0.25, 0, TAU);
    g.fill();
    g.restore();
  }

  function drawTurtle(g, f) {
    const y = sy(2.55, f) + Math.sin((f.t / 6) * TAU) * 5 - f.py * 13;
    if (!seen(y, 220 * u)) return;
    const x = zoneG(300 * u, 1) - f.px * 13;
    const paddle = (f.t / 6) * TAU;
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.rotate(Math.sin(paddle + 0.8) * 0.03);
    g.globalAlpha = f.enter;
    flipper(g, -50, 20, 0.9, -0.5 + Math.sin(paddle + 0.6) * 0.45, "#6f9c7a");
    flipper(g, 66, 22, 0.7, 0.6 + Math.sin(paddle + Math.PI + 0.6) * 0.35, "#6f9c7a");
    g.save();
    g.translate(-90, 6);
    g.rotate(Math.sin((f.t / 10) * TAU) * 0.15 + Math.sin((f.t / 3) * TAU) * 0.03);
    g.fillStyle = "#8dbb8f";
    g.beginPath();
    g.ellipse(-10, 2, 22, 12, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(-32, -3, 18, 14, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#2b3340";
    g.beginPath();
    g.arc(-38, -7, 2.8, 0, TAU);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(-38.8, -7.8, 1, 0, TAU);
    g.fill();
    g.strokeStyle = "#4d7f5a";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(-40, 1, 5, 0.2, 1.6);
    g.stroke();
    g.restore();
    g.fillStyle = "#efe2b6";
    g.beginPath();
    g.ellipse(0, 22, 92, 16, 0, 0, TAU);
    g.fill();
    g.drawImage(shellArt, -100, -58, 200, 84);
    flipper(g, -60, 28, 1, -0.3 + Math.sin(paddle) * 0.5, "#8dbb8f");
    flipper(g, 70, 28, 0.8, 0.45 + Math.sin(paddle + Math.PI) * 0.4, "#8dbb8f");
    g.fillStyle = "#8fbf7c";
    g.beginPath();
    g.ellipse(6, -50, 72, 15, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#a6d293";
    g.beginPath();
    g.ellipse(2, -54, 62, 10, 0, 0, TAU);
    g.fill();
    [[-40, -55, PINK], [-22, -50, GOLD], [42, -54, "#fff"], [54, -49, PINK], [-52, -50, "#fff"]].forEach(([fx, fy, c]) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(fx, fy, 2.4, 0, TAU);
      g.fill();
    });
    const sway = Math.sin((f.t / 3.4) * TAU) * 0.03 + Math.sin((f.t / 1.6) * TAU + 1) * 0.008 + gustKick(f.t) * 0.05;
    g.save();
    g.translate(18, -56);
    g.transform(1, 0, sway, 1, 0, 0);
    g.strokeStyle = "#8a6748";
    g.lineWidth = 7;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-4, -30, 2, -56);
    g.stroke();
    [[-18, -62, 22, "#7fb36a"], [14, -64, 24, "#8cc470"], [-2, -84, 24, "#9ccf7f"], [22, -86, 16, "#8cc470"], [-24, -80, 14, "#7fb36a"]].forEach(([cx, cy, r, c]) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.fill();
    });
    g.restore();
    const lx = -86;
    const ly = -38;
    const fall = 110;
    const water = g.createLinearGradient(0, ly, 0, ly + fall);
    water.addColorStop(0, "rgba(150,198,214,0.95)");
    water.addColorStop(1, "rgba(150,198,214,0)");
    g.strokeStyle = water;
    g.setLineDash([7, 6]);
    [0, 1].forEach((i) => {
      g.lineWidth = 2.6 - i * 0.9;
      g.lineDashOffset = -f.t * (40 + i * 10);
      g.globalAlpha = f.enter * (0.85 - i * 0.3);
      g.beginPath();
      g.moveTo(lx + i * 3, ly);
      g.quadraticCurveTo(lx - 8 + i * 2, ly + fall * 0.4, lx - 10 + i * 3, ly + fall);
      g.stroke();
    });
    g.setLineDash([]);
    const mist = 0.5 + 0.5 * breathe(f.t, 2.4);
    g.globalAlpha = f.enter * (0.4 + 0.3 * mist);
    drawAt(g, haloSoft, lx - 9, ly + fall * 0.88, 46, 22);
    g.lineWidth = 2;
    [["242,120,120", 14], ["246,200,110", 12], ["120,170,220", 10]].forEach(([c, rr]) => {
      g.strokeStyle = `rgba(${c},${(0.35 * mist * f.enter).toFixed(3)})`;
      g.globalAlpha = 1;
      g.beginPath();
      g.arc(lx - 9, ly + fall * 0.92, rr, Math.PI * 1.1, Math.PI * 1.9);
      g.stroke();
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 22 Phoenix kite: cloth wings breathe over 7 s, ribbon tails ripple, the
  // breeze makes it dip and recover like a damped spring.
  const TAILS = [[CORAL, -6, 0], [GOLD, 0, 1.3], [PINK, 6, 2.6]];
  function drawKite(g, f) {
    const y0 = sy(3.0, f);
    if (!seen(y0, 270 * u)) return;
    const x = zoneG(170 * u, -1) + Math.sin((f.t / 10) * TAU) * 20 * u - f.px * 14;
    const y = y0 + Math.sin((f.t / 7) * TAU) * 14 * u - f.py * 14;
    const kick = gustKick(f.t);
    const lean = 0.22 + Math.sin((f.t / 8) * TAU) * 0.1 + kick * 0.5;
    const swell = breathe(f.t, 7) + Math.max(0, kick) * 0.6;
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.globalAlpha = f.enter;
    g.strokeStyle = "rgba(59,68,67,0.4)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(0, 10);
    g.quadraticCurveTo(-30 + Math.sin((f.t / 6) * TAU) * 8, 150, -120, 260);
    g.stroke();
    g.rotate(lean);
    g.lineCap = "round";
    TAILS.forEach(([col, dx, ph]) => {
      g.strokeStyle = col;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(dx, 22);
      for (let i = 1; i <= 18; i++)
        g.lineTo(dx * (1 + i * 0.12) + Math.sin((f.t / 1.4) * TAU - i * 0.45 + ph) * i * 0.9, 22 + i * 6);
      g.stroke();
    });
    [-1, 1].forEach((side) => {
      g.save();
      g.scale(side * (1 + 0.1 * swell), 1 + 0.06 * swell);
      g.transform(1, 0.05 * swell, 0, 1, 0, 0);
      g.beginPath();
      g.moveTo(4, -2);
      g.bezierCurveTo(30, -40, 60, -50, 84, -34);
      g.lineTo(70, -26);
      g.lineTo(78, -16);
      g.lineTo(62, -12);
      g.lineTo(66, -2);
      g.lineTo(48, 0);
      g.lineTo(50, 8);
      g.quadraticCurveTo(24, 10, 4, 8);
      g.closePath();
      const wing = g.createLinearGradient(0, 0, 84, -34);
      wing.addColorStop(0, CORAL);
      wing.addColorStop(0.55, GOLD);
      wing.addColorStop(1, "#fbe3b0");
      g.fillStyle = wing;
      g.fill();
      g.strokeStyle = "rgba(200,110,70,0.55)";
      g.lineWidth = 1;
      g.stroke();
      g.save();
      g.clip();
      g.globalAlpha = f.enter * 0.4;
      drawAt(g, spark, 16 + 56 * breathe(f.t, 7), -22, 50);
      g.restore();
      g.strokeStyle = "rgba(200,110,70,0.35)";
      [[20, -8, 64, -30], [24, 0, 60, -14]].forEach(([a, b, c, d]) => {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.stroke();
      });
      g.restore();
    });
    const body = g.createLinearGradient(0, -20, 0, 24);
    body.addColorStop(0, "#f7d27a");
    body.addColorStop(1, CORAL);
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(0, 4, 9, 19, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#f4c56a";
    g.beginPath();
    g.arc(0, -18, 8, 0, TAU);
    g.fill();
    g.fillStyle = "#e08e5e";
    g.beginPath();
    g.moveTo(-2.5, -15);
    g.lineTo(2.5, -15);
    g.lineTo(0, -9);
    g.fill();
    g.fillStyle = "#2b3340";
    [-3, 3].forEach((ex) => {
      g.beginPath();
      g.arc(ex, -19, 1.2, 0, TAU);
      g.fill();
    });
    g.strokeStyle = CORAL;
    g.lineWidth = 1.6;
    [-5, 0, 5].forEach((cx, i) => {
      g.beginPath();
      g.moveTo(cx * 0.5, -25);
      g.quadraticCurveTo(cx * 1.4, -34 - (i === 1 ? 4 : 0), cx * 1.8 + Math.sin((f.t / 1.2) * TAU + i) * 1.5, -30);
      g.stroke();
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 23 Glass garden: a small garden turns inside a glass globe (10 s) while
  // a hummingbird circles low, passing behind it.
  const GARDEN = [
    [0, "tree"], [0.7, "flower", PINK], [1.4, "mush"], [2.1, "tree"], [2.8, "flower", GOLD],
    [3.5, "flower", SKY], [4.2, "flower", CORAL], [4.9, "tree"], [5.6, "mush"],
  ];
  function drawTerrarium(g, f) {
    const r = 120 * u;
    const y = sy(3.4, f) - f.py * 16;
    if (!seen(y, r * 2)) return;
    const x = zoneR(r * 2) - f.px * 16;
    const rot = (TAU * f.t) / 10;
    const ha = (TAU * f.t) / 8;
    const bird = {
      x: x + Math.cos(ha) * r * 1.3,
      y: y + r * 0.25 + Math.sin(ha) * r * 0.3,
      z: Math.sin(ha),
      dir: -Math.sin(ha) < 0 ? -1 : 1,
    };
    g.globalAlpha = f.enter * 0.5;
    drawAt(g, greenGlow, x - r * 0.1, y - r * 0.1, r * 3.1);
    if (bird.z < 0) {
      g.globalAlpha = f.enter * 0.55;
      drawHummer(g, f, bird);
    }
    g.save();
    g.beginPath();
    g.arc(x, y, r * 0.96, 0, TAU);
    g.clip();
    g.globalAlpha = f.enter;
    g.fillStyle = "#e3d0ae";
    g.fillRect(x - r, y + r * 0.38, r * 2, r);
    g.fillStyle = "#cfe5c0";
    g.beginPath();
    g.ellipse(x, y + r * 0.38, r * 0.94, r * 0.26, 0, 0, TAU);
    g.fill();
    const pa = rot + 2.5;
    g.fillStyle = "#b9dbe6";
    g.beginPath();
    g.ellipse(x + Math.cos(pa) * r * 0.3, y + r * 0.38 + Math.sin(pa) * r * 0.07, r * 0.22, r * 0.05, 0, 0, TAU);
    g.fill();
    GARDEN.map(([a, kind, col]) => {
      const ang = a + rot;
      return { kind, col, x: x + Math.cos(ang) * r * 0.66, z: Math.sin(ang), y: y + r * 0.38 + Math.sin(ang) * r * 0.17 };
    })
      .sort((p, q) => p.z - q.z)
      .forEach((p) => {
        const k = (0.75 + 0.25 * p.z) * r;
        g.globalAlpha = f.enter * (0.75 + 0.25 * (p.z + 1) * 0.5);
        if (p.kind === "tree") {
          g.strokeStyle = "#8a6748";
          g.lineWidth = k * 0.03;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x, p.y - k * 0.24);
          g.stroke();
          g.fillStyle = "#7fb36a";
          g.beginPath();
          g.arc(p.x, p.y - k * 0.3, k * 0.12, 0, TAU);
          g.fill();
          g.fillStyle = "#9ccf7f";
          g.beginPath();
          g.arc(p.x - k * 0.04, p.y - k * 0.34, k * 0.07, 0, TAU);
          g.fill();
        } else if (p.kind === "flower") {
          g.strokeStyle = "#6aa35c";
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(p.x, p.y);
          g.lineTo(p.x, p.y - k * 0.12);
          g.stroke();
          g.fillStyle = p.col;
          g.beginPath();
          g.arc(p.x, p.y - k * 0.13, k * 0.04, 0, TAU);
          g.fill();
        } else {
          g.fillStyle = "#fbf3e4";
          g.fillRect(p.x - k * 0.02, p.y - k * 0.07, k * 0.04, k * 0.07);
          g.fillStyle = "#e0644f";
          g.beginPath();
          g.arc(p.x, p.y - k * 0.07, k * 0.06, Math.PI, TAU);
          g.fill();
        }
      });
    g.restore();
    g.globalAlpha = f.enter;
    drawAt(g, bigBubble, x, y, r * 2);
    g.fillStyle = BRASS;
    g.beginPath();
    g.ellipse(x, y + r * 0.97, r * 0.32, r * 0.07, 0, 0, TAU);
    g.fill();
    if (bird.z >= 0) drawHummer(g, f, bird);
    g.globalAlpha = 1;
  }

  function drawHummer(g, f, b) {
    const k = u * (0.9 + 0.1 * b.z);
    g.save();
    g.translate(b.x, b.y + Math.sin(f.t * TAU * 1.5) * 2);
    g.scale(b.dir * k, k);
    g.fillStyle = "rgba(220,236,240,0.7)";
    g.beginPath();
    g.ellipse(-1, -6, 3, 9 * Math.abs(Math.sin(f.t * TAU * 12)) + 1, -0.3, 0, TAU);
    g.fill();
    g.fillStyle = "#3f9f8c";
    g.beginPath();
    g.ellipse(0, 0, 8, 3.8, -0.15, 0, TAU);
    g.fill();
    g.fillStyle = "#e0644f";
    g.beginPath();
    g.arc(5, 1, 1.8, 0, TAU);
    g.fill();
    g.strokeStyle = "#3b4443";
    g.lineWidth = 1.1;
    g.beginPath();
    g.moveTo(7, -1);
    g.lineTo(16, 0);
    g.moveTo(-7, 0);
    g.lineTo(-13, 3);
    g.moveTo(-7, 0);
    g.lineTo(-13, -1);
    g.stroke();
    g.restore();
  }

  // 24 Brass telescope under a small balloon: a glint runs round the lens
  // ring segment by segment, one sweep every 5.4 s.
  function drawTelescope(g, f) {
    const y = sy(3.88, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 10;
    if (!seen(y, 140 * u)) return;
    const x = zoneG(150 * u, 1) - f.px * 10;
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.rotate(Math.sin((f.t / 5) * TAU) * 0.04);
    g.globalAlpha = f.enter;
    g.strokeStyle = "rgba(122,106,90,0.7)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(-6, -48);
    g.lineTo(-36, 8);
    g.moveTo(6, -48);
    g.lineTo(30, -14);
    g.stroke();
    drawAt(g, cargo, 0, -76, 46, 64);
    g.rotate(-0.35);
    [[-56, 6, 10, "#8a5f2c"], [-48, 30, 12, "#b8894a"], [-18, 34, 14, "#c9995a"], [16, 40, 16, "#d9aa66"]].forEach(([sx, w, hh, c]) => {
      const grad = g.createLinearGradient(0, -hh / 2, 0, hh / 2);
      grad.addColorStop(0, "#fbe3b0");
      grad.addColorStop(0.35, c);
      grad.addColorStop(1, "#7a5630");
      g.fillStyle = grad;
      g.fillRect(sx, -hh / 2, w, hh);
    });
    g.fillStyle = "#8a5f2c";
    g.beginPath();
    g.ellipse(56, 0, 4, 11, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#cfe6f0";
    g.beginPath();
    g.ellipse(57, 0, 2.6, 9, 0, 0, TAU);
    g.fill();
    for (let i = 0; i < 12; i++) {
      const on = bell(wrap(f.t - i * 0.2, 5.4) / 0.7);
      if (on < 0.01) continue;
      const a = (i / 12) * TAU;
      g.globalAlpha = f.enter * on;
      drawAt(g, goldGlow, 56 + Math.cos(a) * 3.5, Math.sin(a) * 10.5, 16);
    }
    g.restore();
    g.globalAlpha = 1;
  }

  // 25 Floating sunflower; a bee circles it, passing behind and in front.
  function drawSunflower(g, f) {
    const r = 62 * u;
    const y = sy(4.35, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 12;
    if (!seen(y, r * 3)) return;
    const x = zoneG(r * 2, -1) - f.px * 12;
    const ba = (TAU * f.t) / 8;
    const c = Math.cos(ba) * r * 2;
    const s2 = Math.sin(ba) * r * 0.55;
    const bee = {
      x: x + c * Math.cos(0.35) - s2 * Math.sin(0.35),
      y: y + c * Math.sin(0.35) + s2 * Math.cos(0.35),
      z: Math.sin(ba),
      dir: -Math.sin(ba) < 0 ? -1 : 1,
    };
    g.globalAlpha = f.enter;
    if (bee.z < 0) drawBee(g, f, bee);
    g.strokeStyle = "#6aa35c";
    g.lineWidth = 4 * u;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(x, y + r * 0.4);
    g.quadraticCurveTo(x + r * 0.35, y + r * 1.2, x - r * 0.1, y + r * 1.7);
    g.stroke();
    [[0.25, 1.05, -0.7], [0.05, 1.4, 0.6]].forEach(([dx, dy, a]) => {
      g.save();
      g.translate(x + dx * r, y + dy * r);
      g.rotate(a + Math.sin((f.t / 4) * TAU + dy) * 0.08);
      g.fillStyle = "#8cc470";
      g.beginPath();
      g.ellipse(a < 0 ? -r * 0.22 : r * 0.22, 0, r * 0.24, r * 0.09, 0, 0, TAU);
      g.fill();
      g.restore();
    });
    drawAt(g, haloSoft, x - r * 0.1, y + r * 1.75, r * 1.4, r * 0.55);
    drawAt(g, flowerHead, x, y, r * 2, r * 2, (TAU * f.t) / 10);
    if (bee.z >= 0) drawBee(g, f, bee);
    g.globalAlpha = 1;
  }

  function drawBee(g, f, b) {
    const k = u * (0.9 + 0.15 * b.z) * 1.2;
    g.save();
    g.translate(b.x, b.y + Math.sin(f.t * TAU * 2) * 1.5);
    g.scale(b.dir * k, k);
    g.fillStyle = "rgba(240,248,252,0.8)";
    const flap = Math.abs(Math.sin(f.t * TAU * 15));
    g.beginPath();
    g.ellipse(-1, -5, 3, 5 * flap + 1, -0.4, 0, TAU);
    g.ellipse(2, -5, 2.6, 4 * flap + 1, 0.3, 0, TAU);
    g.fill();
    g.fillStyle = "#f2c14e";
    g.beginPath();
    g.ellipse(0, 0, 6.5, 4.6, 0, 0, TAU);
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = "#3b4443";
    g.fillRect(-3, -5, 2, 10);
    g.fillRect(1, -5, 2, 10);
    g.restore();
    g.fillStyle = "#3b4443";
    g.beginPath();
    g.arc(6, -0.5, 2.6, 0, TAU);
    g.fill();
    g.restore();
  }

  // 26 Dawn prism: two rainbow fans sweep round every 8 s with fading
  // afterglows; the crystal flares when a fan points at the content.
  const BANDS = ["255,120,120", "255,176,96", "255,222,110", "130,206,150", "110,166,230", "168,136,220"];
  function drawPrism(g, f) {
    const L = 260 * u;
    const y = sy(4.92, f) - f.py * 9;
    if (!seen(y, L)) return;
    const x = (v.desk ? v.gapX + 30 : zoneG(120 * u, 1)) - f.px * 9;
    const a = 0.5 + (TAU * f.t) / 8;
    const face = Math.pow(Math.abs(Math.cos(a - 2.3)), 10);
    g.save();
    g.translate(x, y);
    g.globalAlpha = f.enter;
    [0, Math.PI].forEach((side) => {
      for (let s = 4; s >= 1; s--) {
        const fade = 0.22 * (1 - s / 5);
        const len = L * (1 - s * 0.06);
        g.save();
        g.rotate(a + side - s * 0.07);
        const grad = g.createLinearGradient(0, 0, len, 0);
        grad.addColorStop(0, `rgba(255,236,214,${(0.5 * fade).toFixed(3)})`);
        grad.addColorStop(0.4, `rgba(255,220,200,${(0.18 * fade).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255,220,200,0)");
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, -1);
        g.lineTo(len, -len * 0.07);
        g.lineTo(len, len * 0.07);
        g.lineTo(0, 1);
        g.fill();
        g.restore();
      }
      BANDS.forEach((rgb, k) => {
        g.save();
        g.rotate(a + side + (k - 2.5) * 0.024);
        const grad = g.createLinearGradient(0, 0, L, 0);
        grad.addColorStop(0, `rgba(${rgb},0.42)`);
        grad.addColorStop(0.4, `rgba(${rgb},0.16)`);
        grad.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, -0.6);
        g.lineTo(L, -L * 0.013);
        g.lineTo(L, L * 0.013);
        g.lineTo(0, 0.6);
        g.fill();
        g.restore();
      });
    });
    g.globalAlpha = f.enter * (0.5 + 0.5 * face);
    drawAt(g, spark, 0, 0, (50 + 40 * face) * u);
    g.globalAlpha = f.enter;
    g.rotate(a * 0.5);
    const p = 17 * u;
    const glass = g.createLinearGradient(-p, -p, p, p);
    glass.addColorStop(0, "rgba(255,255,255,0.95)");
    glass.addColorStop(1, "rgba(190,228,236,0.85)");
    g.fillStyle = glass;
    g.strokeStyle = "rgba(100,140,160,0.75)";
    g.lineWidth = 1.2;
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const q = -Math.PI / 2 + (i * TAU) / 3;
      g.lineTo(Math.cos(q) * p, Math.sin(q) * p);
    }
    g.closePath();
    g.fill();
    g.stroke();
    g.beginPath();
    g.moveTo(0, -p);
    g.lineTo(0, p * 0.5);
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

  // 27 Trumpet flower: turns to face the email button while it is on screen
  // and sweeps a small arc, sending four ripples and four music notes that
  // flow to the button (2.4 s each); otherwise it settles to a neutral pose.
  function drawTrumpet(g, f) {
    const y = sy(5.38, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 9;
    if (!seen(y, 140 * u)) return;
    const x = (v.desk ? v.gapX - 40 : zoneG(125 * u, -1)) - f.px * 9;
    const fx = x + 8 * u;
    const fy = y - 52 * u;
    const face = v.desk || fx < v.W / 2 ? 1 : -1;
    let want = -0.35;
    if (f.btn) {
      const b = f.btn;
      want = clamp(Math.atan2(b.top + b.height / 2 - fy, (b.left + b.width / 2 - fx) * face), -1.2, 1.2);
    }
    aim += (mix(-0.35, want, f.live) - aim) * (1 - Math.exp(-f.dt * 1.6));
    const ang = aim + f.live * 0.13 * Math.sin((TAU * f.t) / 4.5);
    g.save();
    g.translate(x, y);
    g.scale(u * face, u);
    g.globalAlpha = f.enter;
    drawAt(g, haloSoft, 0, 18, 100, 36);
    [[-18, 6, -0.6], [16, 2, 0.5], [2, -22, -0.3]].forEach(([lx, ly, a]) => {
      g.save();
      g.translate(lx, ly);
      g.rotate(a + Math.sin((f.t / 4) * TAU + lx) * 0.06);
      g.fillStyle = "#7fb36a";
      g.beginPath();
      g.moveTo(0, 8);
      g.bezierCurveTo(-14, -2, -6, -12, 0, -5);
      g.bezierCurveTo(6, -12, 14, -2, 0, 8);
      g.fill();
      g.restore();
    });
    g.strokeStyle = "#6aa35c";
    g.lineWidth = 3.2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(0, 14);
    g.bezierCurveTo(-14, -10, 18, -30, 8, -52);
    g.stroke();
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(-8, -18, 4, 0, 4.5);
    g.stroke();
    g.save();
    g.translate(8, -52);
    g.rotate(ang);
    g.fillStyle = "#8cc470";
    g.beginPath();
    g.moveTo(-4, -5);
    g.lineTo(4, -3);
    g.lineTo(4, 3);
    g.lineTo(-4, 5);
    g.fill();
    const funnel = g.createLinearGradient(0, 0, 36, 0);
    funnel.addColorStop(0, "#5f6fc4");
    funnel.addColorStop(1, "#aab4ee");
    g.fillStyle = funnel;
    g.beginPath();
    g.moveTo(2, -4);
    g.lineTo(30, -17);
    g.quadraticCurveTo(38, 0, 30, 17);
    g.lineTo(2, 4);
    g.closePath();
    g.fill();
    g.fillStyle = "#c9d1f6";
    g.strokeStyle = "#7f8de0";
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(32, 0, 6, 18, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.85)";
    for (let i = 0; i < 5; i++) {
      const q = (i / 5) * TAU;
      g.beginPath();
      g.moveTo(32, 0);
      g.lineTo(32 + Math.cos(q) * 5, Math.sin(q) * 16);
      g.stroke();
    }
    g.fillStyle = "#fbe7a6";
    g.beginPath();
    g.arc(32, 0, 2.2, 0, TAU);
    g.fill();
    g.restore();
    g.restore();
    if (f.live > 0.02) {
      const dx = face * Math.cos(ang);
      const dy = Math.sin(ang);
      const mx = fx + dx * 36 * u;
      const my = fy + dy * 36 * u;
      const A = Math.atan2(dy, dx);
      g.strokeStyle = "#7f8de0";
      g.lineWidth = 1.2;
      for (let j = 0; j < 4; j++) {
        const q = wrap(f.t / 2.4 + j / 4, 1);
        g.globalAlpha = f.enter * f.live * 0.45 * (1 - q) * smooth(0, 0.08, q);
        g.beginPath();
        g.arc(mx, my, (10 + q * 70) * u, A - 0.5, A + 0.5);
        g.stroke();
      }
      // Four notes flow from the bell to the button, 2.4 s each.
      const tx = f.btn ? f.btn.left + f.btn.width / 2 : mx + dx * 140 * u;
      const ty = f.btn ? f.btn.top + f.btn.height / 2 : my + dy * 140 * u;
      for (let j = 0; j < 4; j++) {
        const q = wrap(f.t / 2.4 + j / 4 + 0.125, 1);
        const e = smooth(0, 1, q);
        const wob = Math.sin(q * 8 + j) * 6 * u;
        g.globalAlpha = f.enter * f.live * bell(q);
        drawNote(g, mix(mx, tx, e) + wob, mix(my, ty, e) - Math.sin(q * Math.PI) * 24 * u, u, j % 2 ? CORAL : "#6f7fd0");
      }
    }
    g.globalAlpha = 1;
  }

  function drawNote(g, x, y, k, col) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.fillStyle = col;
    g.strokeStyle = col;
    g.lineWidth = 1.3;
    g.beginPath();
    g.ellipse(0, 0, 3.4, 2.4, -0.4, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(3, -0.5);
    g.lineTo(3, -11);
    g.quadraticCurveTo(7, -8, 7, -4);
    g.stroke();
    g.restore();
  }

  // 30 Shaped hot-air balloons (fish, fox, crescent, star): the burner fires
  // every 6 s with a small lift; the envelope glows from inside, breathing
  // every 3 s; a sandbag swings like a pendulum.
  const BALLOONS = [[0.5, "R", 0], [1.35, "G", 1], [2.3, "R", 2], [3.65, "R", 3]];
  function drawBalloons(g, f) {
    BALLOONS.forEach(([wy, zone, kind], i) => {
      const hgt = 120 * u;
      const w = hgt * 0.72;
      const lift = smooth(0, 1, breathe(f.t, 6, i * 2.22 + 1.2)) * 6;
      const y = sy(wy, f) + Math.sin((f.t / 8) * TAU + i * 2) * 10 - lift - f.py * 14;
      if (!seen(y, hgt)) return;
      const base =
        zone === "R"
          ? v.desk
            ? v.right + Math.max((v.W - v.right) / 2, 30)
            : v.W - w * 0.6
          : v.desk
            ? v.gapX
            : w * 0.62;
      const bx = base + Math.sin((f.t / 10) * TAU + i) * 12 - f.px * 14;
      const tilt = Math.sin((f.t / 9) * TAU + i) * 0.035;
      const burn = bell(wrap(f.t / 6 + i * 0.37, 1) / 0.18);
      g.save();
      g.translate(bx, y);
      g.rotate(tilt);
      g.globalAlpha = f.enter;
      g.save();
      g.translate(w * 0.08, hgt * 0.37);
      g.rotate(Math.sin((f.t / 2.6) * TAU + i) * 0.3 - tilt * 4);
      g.strokeStyle = "#7a6a5a";
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 10 * u);
      g.stroke();
      g.fillStyle = "#c9a77a";
      g.beginPath();
      g.ellipse(0, 13 * u, 3.2 * u, 4 * u, 0, 0, TAU);
      g.fill();
      g.restore();
      g.drawImage(balloonArt[kind], -w / 2, -hgt / 2, w, hgt);
      // Inner glow of the envelope, breathing every 3 s (brighter as the
      // burner fires).
      g.globalAlpha = f.enter * (0.18 + 0.22 * breathe(f.t, 3, i / 4) + burn * 0.3);
      drawAt(g, haloWarm, 0, -hgt * 0.08, w * 0.9, hgt * 0.75);
      g.globalAlpha = f.enter;
      if (burn > 0.02) {
        g.globalAlpha = f.enter * burn * 0.85;
        drawAt(g, flare, 0, hgt * 0.27, w * 0.45);
      }
      g.restore();
    });
    g.globalAlpha = 1;
  }

  // 31 Cloud dragon: a body of 20 cloud puffs follows the head along a
  // screen-wide figure-eight (10 s a lap), chasing a glowing pearl; a wave
  // runs down the body, whiskers and mane trail behind, scales glint in turn.
  function dragonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    return [cx + Ax * Math.sin(th), cy + Ay * Math.sin(2 * th)];
  }

  function drawDragon(g, f) {
    const y = sy(0.95, f);
    const Ay = v.H * 0.12;
    if (!seen(y, Ay + 140 * u)) return;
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
      const wave = Math.sin(TAU * (f.t / 3.2) - i * 0.45) * 9 * u * (0.3 + i / N);
      pts.push({ x: px - Math.sin(ang) * wave, y: py + Math.cos(ang) * wave, ang, r: mix(24, 7, i / (N - 1)) * u });
    }
    const a = 0.7 * f.enter;
    const [ex, ey] = dragonAt(f.t + 0.35, cx, cy, Ax, Ay);
    const pulse = breathe(f.t, 2);
    g.globalAlpha = a * (0.6 + 0.4 * pulse);
    drawAt(g, goldGlow, ex, ey, (40 + 16 * pulse) * u);
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * u);
    for (let i = N - 1; i >= 1; i--) {
      const p = pts[i];
      g.globalAlpha = a * 0.35;
      drawAt(g, pinkGlow, p.x, p.y + p.r * 0.4, p.r * 2.6, p.r * 1.6);
      g.globalAlpha = a;
      drawAt(g, puff, p.x, p.y, p.r * 2.4, p.r * 2.1, p.ang);
      const gl = Math.pow(breathe(f.t, 2, -i * 0.08), 8);
      if (gl > 0.05) {
        g.globalAlpha = a * gl;
        drawAt(g, spark, p.x + Math.sin(p.ang) * p.r * 0.5, p.y - Math.cos(p.ang) * p.r * 0.5, p.r * 1.2);
      }
    }
    // Mane: a golden ribbon riding the top of the neck.
    [[GOLD, 3, 0.85], [PINK, 1.6, 0.65]].forEach(([col, lw, o]) => {
      g.strokeStyle = col;
      g.lineWidth = lw * u;
      g.globalAlpha = a * 0.85;
      g.beginPath();
      for (let i = 1; i < 10; i++) {
        const p = pts[i];
        const fl = Math.sin((f.t / 1.2) * TAU - i * 0.6) * 3 * u;
        const nx = p.x + Math.sin(p.ang) * (p.r * o + fl);
        const ny = p.y - Math.cos(p.ang) * (p.r * o + fl);
        if (i === 1) g.moveTo(nx, ny);
        else g.lineTo(nx, ny);
      }
      g.stroke();
    });
    const h = pts[0];
    g.save();
    g.translate(h.x, h.y);
    g.rotate(h.ang);
    if (Math.cos(h.ang) < 0) g.scale(1, -1);
    g.scale(u, u);
    g.globalAlpha = a;
    g.strokeStyle = GOLD;
    g.lineWidth = 2.2;
    g.lineCap = "round";
    [[-6, -10, -28, -26], [-1, -12, -20, -32]].forEach(([x0, y0, x1, y1]) => {
      g.beginPath();
      g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2, y1 + 4, x1, y1);
      g.stroke();
    });
    g.lineWidth = 1.4;
    [-1, 1].forEach((w) => {
      g.beginPath();
      g.moveTo(24, 4 * w);
      for (let j = 1; j <= 8; j++)
        g.lineTo(24 - j * 6, 4 * w + Math.sin((f.t / 1.6) * TAU - j * 0.5) * j * 0.9 + w * j * 0.8);
      g.stroke();
    });
    drawAt(g, puff, 0, 0, 56, 42);
    drawAt(g, puff, 20, 4, 32, 24);
    g.fillStyle = "#3b4443";
    g.beginPath();
    g.arc(8, -6, 3, 0, TAU);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(7, -7, 1.1, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(200,140,130,0.7)";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(18, 9);
    g.quadraticCurveTo(26, 11, 32, 7);
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

  // 32 Flying koi: three circle their anchor (10 s), swimming on a 2.6 s beat
  // a fraction apart; each beat sends a ring of light.
  const KOI = [
    ["#fdf8f0", CORAL],
    ["#f4c04f", "#fde49a"],
    ["#fbf5ee", "#d9534a"],
  ];
  function drawKoi(g, f) {
    const y0 = sy(4.6, f) - f.py * 10;
    if (!seen(y0, 120 * u)) return;
    const x0 = zoneR(200 * u) - f.px * 10;
    const rx = 70 * u;
    const ry = 26 * u;
    [0, 1, 2]
      .map((j) => {
        const a = TAU * (f.t / 10 + j / 3);
        return { j, x: x0 + Math.cos(a) * rx, y: y0 + Math.sin(a) * ry, z: Math.sin(a), vx: -Math.sin(a) * rx, vy: Math.cos(a) * ry };
      })
      .sort((p, q) => p.z - q.z)
      .forEach((p) => {
        const fr = frac((f.t + [0, 0.85, 1.6][p.j]) / 2.6);
        const sq = fr < 0.3 ? smooth(0, 0.3, fr) : 1 - smooth(0.3, 1, fr);
        const k = (0.85 + 0.15 * p.z) * u;
        g.globalAlpha = f.enter * 0.45 * (1 - fr);
        g.strokeStyle = "#ffffff";
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(p.x, p.y, (10 + fr * 34) * k, (4 + fr * 12) * k, 0, 0, TAU);
        g.stroke();
        g.save();
        g.translate(p.x, p.y);
        g.rotate(Math.atan2(p.vy, p.vx));
        if (p.vx < 0) g.scale(1, -1);
        g.scale(k, k);
        g.globalAlpha = f.enter * (0.8 + 0.1 * (p.z + 1));
        drawKoiBody(g, f.t + p.j, KOI[p.j], sq);
        g.restore();
      });
    g.globalAlpha = 1;
  }

  function drawKoiBody(g, t, [base, patch], sq) {
    const N = 7;
    const W = [5, 8, 9, 8, 6, 4, 2];
    const sp = [];
    for (let i = 0; i < N; i++)
      sp.push([30 - i * 10, Math.sin((t / 1.3) * TAU - i * 0.7) * i * 0.5 * (1 + sq * 1.2)]);
    const [tx, ty] = sp[N - 1];
    g.fillStyle = patch;
    g.globalAlpha *= 0.8;
    g.beginPath();
    g.moveTo(tx + 2, ty);
    g.quadraticCurveTo(tx - 10, ty - 14 - sq * 4, tx - 18, ty - 12 - sq * 6);
    g.quadraticCurveTo(tx - 12, ty, tx - 18, ty + 12 + sq * 6);
    g.quadraticCurveTo(tx - 10, ty + 14 + sq * 4, tx + 2, ty);
    g.fill();
    g.globalAlpha /= 0.8;
    g.beginPath();
    g.moveTo(sp[0][0] + 5, sp[0][1]);
    for (let i = 0; i < N; i++) g.lineTo(sp[i][0], sp[i][1] - W[i]);
    for (let i = N - 1; i >= 0; i--) g.lineTo(sp[i][0], sp[i][1] + W[i]);
    g.closePath();
    g.fillStyle = base;
    g.fill();
    g.save();
    g.clip();
    g.fillStyle = patch;
    [[1, -4, 6], [3, 3, 7], [4, -6, 4]].forEach(([i, o, r]) => {
      g.beginPath();
      g.arc(sp[i][0], sp[i][1] + o, r, 0, TAU);
      g.fill();
    });
    g.restore();
    g.strokeStyle = "rgba(160,110,90,0.35)";
    g.lineWidth = 0.8;
    g.stroke();
    g.fillStyle = patch;
    g.beginPath();
    g.moveTo(sp[2][0], sp[2][1] - W[2]);
    g.quadraticCurveTo(sp[3][0], sp[3][1] - W[3] - 7, sp[4][0], sp[4][1] - W[4]);
    g.fill();
    g.save();
    g.translate(sp[1][0], sp[1][1] + 7);
    g.rotate(0.7 + Math.sin(t * TAU * 3) * 0.3);
    g.globalAlpha *= 0.7;
    g.beginPath();
    g.ellipse(-4, 0, 6, 2.6, 0, 0, TAU);
    g.fill();
    g.restore();
    g.fillStyle = "#2b3340";
    g.beginPath();
    g.arc(sp[0][0] - 2, sp[0][1] - 2.5, 1.5, 0, TAU);
    g.fill();
  }

  // 33 Glass dragonfly: hovers round a closed ellipse (9 s); wings flutter
  // fast and flash when they face the light.
  function drawDragonfly(g, f) {
    const y0 = sy(1.9, f) - f.py * 10;
    if (!seen(y0, 90 * u)) return;
    const x0 = zoneR(190 * u) - f.px * 10;
    const a = (TAU * f.t) / 9;
    const x = x0 + Math.cos(a) * 60 * u;
    const y = y0 + Math.sin(a) * 22 * u + Math.sin(f.t * TAU * 1.5) * 2;
    const vx = -Math.sin(a);
    const vy = Math.cos(a) * 0.37;
    const head = Math.atan2(vy, vx);
    const fl = Math.abs(Math.sin(TAU * f.t * 14));
    g.save();
    g.translate(x, y);
    g.rotate(head);
    if (vx < 0) g.scale(1, -1);
    g.scale(u * 1.15, u * 1.15);
    g.globalAlpha = f.enter;
    [[5, 1], [5, -1], [-3, 1], [-3, -1]].forEach(([wx, side], i) => {
      const sweep = (i < 2 ? 0.25 : 0.45) + 0.25 * fl;
      g.save();
      g.translate(wx, 0);
      g.rotate(side * (Math.PI / 2 - sweep));
      g.fillStyle = "rgba(222,240,250,0.5)";
      g.strokeStyle = "rgba(110,150,170,0.6)";
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(20, 0, 20, 5, 0, 0, TAU);
      g.fill();
      g.stroke();
      g.beginPath();
      g.moveTo(2, 0);
      g.lineTo(38, 0);
      g.stroke();
      g.restore();
      const wa = head + side * (Math.PI / 2 - sweep);
      const lit = Math.pow(Math.max(0, Math.cos(wa + 2.4)), 14);
      if (lit > 0.02) {
        g.globalAlpha = f.enter * lit * 0.8;
        drawAt(g, spark, wx + Math.cos(side * (Math.PI / 2 - sweep)) * 26, Math.sin(side * (Math.PI / 2 - sweep)) * 26, 10 + 16 * lit);
        g.globalAlpha = f.enter;
      }
    });
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#2b8a7a" : "#3fa08e";
      g.beginPath();
      g.ellipse(-6 - i * 5, 0, 3, 2.2 - i * 0.12, 0, 0, TAU);
      g.fill();
    }
    g.fillStyle = "#3fa08e";
    g.beginPath();
    g.ellipse(4, 0, 7, 4.5, 0, 0, TAU);
    g.fill();
    g.fillStyle = SKY;
    [-3, 3].forEach((o) => {
      g.beginPath();
      g.arc(12, o, 3, 0, TAU);
      g.fill();
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 34 Ladybird plane: loops the loop without end (7 s a lap) and rolls on
  // every second lap; elytra open, propeller blur, spotted smoke behind.
  function ladybirdAt(t, cx, cy, R) {
    const th = -(TAU * t) / 7 + Math.PI / 2;
    return [cx + Math.cos(th) * R * 1.35, cy + Math.sin(th) * R];
  }

  function drawLadybird(g, f) {
    const R = 90 * u;
    const cy = sy(2.75, f) - f.py * 12;
    if (!seen(cy, R + 60 * u)) return;
    const cx = zoneR(R * 2.4) - f.px * 12;
    for (let j = 14; j >= 1; j--) {
      const [px, py] = ladybirdAt(f.t - j * 0.09, cx, cy, R);
      g.globalAlpha = f.enter * (1 - j / 15) * (j % 2 ? 0.35 : 0.6);
      g.fillStyle = j % 2 ? "#3b4443" : "#ffffff";
      g.beginPath();
      g.arc(px, py, (1.5 + j * 0.25) * u, 0, TAU);
      g.fill();
    }
    const [x, y] = ladybirdAt(f.t, cx, cy, R);
    const [qx, qy] = ladybirdAt(f.t - 0.03, cx, cy, R);
    const lap = Math.floor(f.t / 7);
    const fr = frac(f.t / 7);
    const roll = lap % 2 ? smooth(0.15, 0.15 + 1.2 / 7, fr) * TAU : 0;
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - qy, x - qx));
    g.scale(1.6 * u, 1.6 * u * Math.cos(roll));
    g.globalAlpha = f.enter;
    g.fillStyle = "#b8433b";
    g.beginPath();
    g.ellipse(-4, -9, 14, 5.5, -0.55, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.45)";
    g.beginPath();
    g.ellipse(-8, -12, 18, 3.5 * (0.6 + 0.4 * Math.abs(Math.sin(f.t * TAU * 9))), -0.4, 0, TAU);
    g.fill();
    g.fillStyle = "#d9534a";
    g.beginPath();
    g.ellipse(0, 0, 18, 10, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#2b3340";
    [[-8, -3, 2.6], [2, 3, 2.4], [8, -4, 2], [-4, 5, 2]].forEach(([sx, s2, r]) => {
      g.beginPath();
      g.arc(sx, s2, r, 0, TAU);
      g.fill();
    });
    g.beginPath();
    g.arc(17, 2, 7, 0, TAU);
    g.fill();
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(20, 0, 1.8, 0, TAU);
    g.fill();
    g.fillStyle = "#e2605a";
    g.beginPath();
    g.ellipse(0, -7, 14, 5.5, -0.3, 0, TAU);
    g.fill();
    g.fillStyle = "#2b3340";
    g.beginPath();
    g.arc(-3, -8, 1.8, 0, TAU);
    g.arc(5, -7, 1.6, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(60,60,60,0.45)";
    g.beginPath();
    g.ellipse(25, 2, 1.8, 12 * Math.abs(Math.cos(f.t * TAU * 7)) + 2, 0, 0, TAU);
    g.fill();
    g.strokeStyle = "#2b3340";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(20, -4);
    g.quadraticCurveTo(24, -12, 28, -11);
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

  // 35 Paraglider riding a thermal: a 10 s ellipse with banking; the pilot
  // swings, the scarf flutters. Near the pointer it slows and waves.
  function drawGlider(g, f) {
    const ga = art.use("glider", f);
    const y0 = sy(3.25, f);
    if (!ga || !seen(y0, 170 * u)) return;
    const k = 0.65 * u;
    const rx = v.W * 0.3;
    const ry = 40 * u;
    const a = (TAU * gliderT) / 10;
    const x = v.W * 0.5 + Math.cos(a) * rx - f.px * 8;
    const y = y0 + Math.sin(a) * ry - f.py * 8;
    const near = Math.hypot(f.mx - x, f.my - (y + 40 * k)) < 140;
    if (near && !wasNear) waveT = 0;
    wasNear = near;
    glNear += ((near ? 1 : 0) - glNear) * (1 - Math.exp(-f.dt * 4));
    const dir = -Math.sin(a) < 0 ? -1 : 1;
    const z = 0.9 + 0.1 * Math.sin(a);
    const bank = Math.cos(a) * 0.12;
    const sw = (f.t / 3.8) * TAU;
    const pilot = Math.sin(sw - 0.9) * 0.14;
    g.save();
    g.globalAlpha = f.enter * 0.85 * ga.k;
    g.translate(x, y);
    g.scale(k * z, k * z);
    g.rotate(bank + Math.sin(sw) * 0.05);
    g.save();
    g.translate(0, 10);
    g.rotate(pilot);
    g.translate(0, -10);
    g.beginPath();
    g.rect(-70, 14, 140, 110);
    g.clip();
    g.drawImage(ga.a, -70, -30, 140, 150);
    g.strokeStyle = CORAL;
    g.lineWidth = 2;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(0, 82);
    for (let j = 1; j <= 8; j++)
      g.lineTo(-dir * j * 4, 82 + Math.sin((f.t / 0.8) * TAU - j * 0.6) * j * 0.5 + j * 0.3);
    g.stroke();
    if (waveT < 1.2) {
      const arm = -1.2 + Math.sin((TAU * waveT) / 0.4) * 0.6;
      g.strokeStyle = INK;
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(2, 88);
      g.lineTo(2 + Math.cos(arm) * 11, 88 + Math.sin(arm) * 11);
      g.stroke();
    }
    g.restore();
    g.beginPath();
    g.rect(-70, -30, 140, 44);
    g.clip();
    g.drawImage(ga.a, -70, -30, 140, 150);
    g.restore();
    g.globalAlpha = 1;
  }

  // 36 Dawn lion: gallops without end round a tilted cloud track (9 s a
  // lap), smaller and dimmer on the far side; the sun-ray mane opens with
  // each stride, sparks are left where the paws strike.
  function drawLion(g, f) {
    const y0 = sy(4.1, f) - f.py * 12;
    if (!seen(y0, 130 * u)) return;
    const x0 = zoneR(240 * u) - f.px * 12;
    const rx = 80 * u;
    const ry = 22 * u;
    const tilt = -0.12;
    const at = (tt) => {
      const a = (TAU * tt) / 9;
      const ex = Math.cos(a) * rx;
      const ey = Math.sin(a) * ry;
      return {
        x: x0 + ex * Math.cos(tilt) - ey * Math.sin(tilt),
        y: y0 + ex * Math.sin(tilt) + ey * Math.cos(tilt),
        z: Math.sin(a),
        dir: -Math.sin(a),
      };
    };
    g.save();
    g.translate(x0, y0);
    g.rotate(tilt);
    g.globalAlpha = f.enter * 0.7;
    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.lineWidth = 8 * u;
    g.beginPath();
    g.ellipse(0, 12 * u, rx, ry, 0, 0, TAU);
    g.stroke();
    g.strokeStyle = "rgba(233,180,90,0.5)";
    g.lineWidth = 1.2;
    g.setLineDash([4, 6]);
    g.stroke();
    g.setLineDash([]);
    g.restore();
    for (let j = 0; j < 8; j++) {
      const ts = (Math.floor(f.t / 0.4) - j) * 0.4;
      const age = f.t - ts;
      const p = at(ts);
      g.globalAlpha = f.enter * Math.pow(Math.max(0, 1 - age / 3.2), 2) * 0.8;
      drawAt(g, spark, p.x + (j % 2 ? -10 : 10) * u * Math.sign(p.dir || 1), p.y + 12 * u, 10 * u);
    }
    const p = at(f.t);
    const k = (0.8 + 0.2 * (p.z + 1) * 0.5) * u;
    const face = clamp(p.dir * 4, -1, 1);
    const fx = Math.abs(face) < 0.12 ? 0.12 * Math.sign(face || 1) : face;
    g.save();
    g.translate(p.x, p.y + 12 * u);
    g.scale(k * fx, k);
    g.globalAlpha = f.enter * (0.7 + 0.15 * (p.z + 1));
    drawLionBody(g, f.t);
    g.restore();
    g.globalAlpha = 1;
  }

  function drawLionBody(g, t) {
    const p = (TAU * t) / 0.8;
    const stride = Math.abs(Math.sin(p));
    const bob = -stride * 3;
    g.lineCap = "round";
    g.strokeStyle = "#d9963f";
    g.lineWidth = 3;
    let tx = -40;
    let ty = -46 + bob;
    g.beginPath();
    g.moveTo(tx, ty);
    for (let j = 0; j < 4; j++) {
      const a = -2.7 + Math.sin(p - j * 0.7) * 0.3 + j * 0.15;
      tx += Math.cos(a) * 9;
      ty += Math.sin(a) * 9;
      g.lineTo(tx, ty);
    }
    g.stroke();
    g.fillStyle = "#b8742c";
    g.beginPath();
    g.arc(tx, ty, 5, 0, TAU);
    g.fill();
    const leg = (hx, ph, col) => {
      const th = Math.sin(ph) * 0.6;
      const sh = th + Math.max(0, -Math.sin(ph)) * 0.9 * (hx < 0 ? -1 : 1);
      const kx = hx + Math.sin(th) * 14;
      const ky = -36 + bob + Math.cos(th) * 14;
      g.strokeStyle = col;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(hx, -36 + bob);
      g.lineTo(kx, ky);
      g.stroke();
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(kx, ky);
      g.lineTo(kx + Math.sin(sh) * 14, ky + Math.cos(sh) * 14);
      g.stroke();
    };
    leg(28, p + 0.4, "#d38f3a");
    leg(-28, p + Math.PI + 0.4, "#d38f3a");
    g.save();
    g.translate(0, -44 + bob);
    g.scale(1 + 0.06 * Math.cos(2 * p), 1 - 0.06 * Math.cos(2 * p));
    const body = g.createLinearGradient(0, -17, 0, 17);
    body.addColorStop(0, "#f6c96a");
    body.addColorStop(1, "#e3a24a");
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(0, 0, 42, 17, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#fbe1a6";
    g.beginPath();
    g.ellipse(4, 7, 30, 7, 0, 0, TAU);
    g.fill();
    g.restore();
    leg(32, p, "#e9ac55");
    leg(-24, p + Math.PI, "#e9ac55");
    g.save();
    g.translate(40, -58 + bob);
    const rot = (TAU * t) / 10;
    const R2 = 30 * (1 + 0.15 * stride);
    for (let i = 0; i < 14; i++) {
      const a = rot + (i * TAU) / 14;
      g.fillStyle = i % 2 ? "#f0a046" : "#f7d27a";
      g.beginPath();
      g.moveTo(Math.cos(a - 0.22) * 16, Math.sin(a - 0.22) * 16);
      g.lineTo(Math.cos(a) * R2, Math.sin(a) * R2);
      g.lineTo(Math.cos(a + 0.22) * 16, Math.sin(a + 0.22) * 16);
      g.fill();
    }
    g.fillStyle = "#e8913c";
    g.beginPath();
    g.arc(0, 0, 18, 0, TAU);
    g.fill();
    g.fillStyle = "#f6c96a";
    g.beginPath();
    g.arc(0, 0, 13, 0, TAU);
    g.fill();
    g.fillStyle = "#fbe1a6";
    g.beginPath();
    g.ellipse(8, 5, 8, 6, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#5a3524";
    g.beginPath();
    g.moveTo(12, 0);
    g.lineTo(16, 1);
    g.lineTo(13.5, 4);
    g.fill();
    g.beginPath();
    g.arc(5, -4, 1.8, 0, TAU);
    g.fill();
    g.restore();
  }

  // 37 Balloon pufferfish in the left margin: rises and sinks over 10 s,
  // puffing up with spines out on the way up; the breeze turns it.
  function drawPuffer(g, f) {
    const x = (v.desk ? Math.max(v.left * 0.5, 44) : v.W * 0.1) - f.px * 10;
    const y = mix(v.H * 0.76, v.H * 0.2, breathe(f.t, 10)) - f.py * 10;
    const pf = smooth(-0.3, 0.7, Math.sin((TAU * f.t) / 10));
    const r = 22 * u * (1 + 0.35 * pf);
    const kick = gustKick(f.t);
    g.save();
    g.translate(x, y);
    g.rotate(kick * 0.4 + Math.sin((f.t / 3) * TAU) * 0.05);
    g.scale(1 - Math.abs(kick) * 0.25, 1);
    g.globalAlpha = f.enter;
    g.fillStyle = "#d99a5e";
    const len = (3 + 8 * pf) * u;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      g.beginPath();
      g.moveTo(Math.cos(a - 0.12) * r * 0.95, Math.sin(a - 0.12) * r * 0.95);
      g.lineTo(Math.cos(a) * (r + len), Math.sin(a) * (r + len));
      g.lineTo(Math.cos(a + 0.12) * r * 0.95, Math.sin(a + 0.12) * r * 0.95);
      g.fill();
    }
    g.fillStyle = "#f2b07a";
    g.save();
    g.translate(-r - 3 * u, 0);
    g.rotate(Math.sin((f.t / 0.6) * TAU) * 0.3);
    g.beginPath();
    g.moveTo(4 * u, 0);
    g.lineTo(-8 * u, -7 * u);
    g.lineTo(-8 * u, 7 * u);
    g.fill();
    g.restore();
    const body = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    body.addColorStop(0, "#fde3c4");
    body.addColorStop(1, "#f4b98a");
    g.fillStyle = body;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.fillStyle = "#fff3e2";
    g.beginPath();
    g.ellipse(0, r * 0.45, r * 0.8, r * 0.45, 0, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(201,138,85,0.6)";
    [[-0.4, -0.4], [-0.1, -0.6], [0.2, -0.45], [-0.55, -0.05], [0.05, -0.2]].forEach(([sx, s2]) => {
      g.beginPath();
      g.arc(sx * r, s2 * r, 1.8 * u, 0, TAU);
      g.fill();
    });
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(r * 0.45, -r * 0.2, 4.4 * u, 0, TAU);
    g.fill();
    g.fillStyle = "#2b3340";
    g.beginPath();
    g.arc(r * 0.5, -r * 0.2, 2.3 * u, 0, TAU);
    g.fill();
    g.strokeStyle = "#c9785a";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(r * 0.88, r * 0.12, 2 * u, 0, TAU);
    g.stroke();
    g.fillStyle = "#f2b07a";
    g.save();
    g.translate(-r * 0.05, r * 0.15);
    g.rotate(Math.sin(f.t * TAU * 3) * 0.5);
    g.beginPath();
    g.ellipse(-3 * u, 0, 6 * u, 3 * u, 0.3, 0, TAU);
    g.fill();
    g.restore();
    g.restore();
    g.globalAlpha = 1;
  }

  // 38 A murmuration: 24 birds morph from V to circle to spiral to wave and
  // back within 10 s, flapping and gliding in turn.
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

  function drawFlock(g, f) {
    const y = sy(0.45, f);
    if (!seen(y, 160 * u)) return;
    const cx = v.W * 0.5 + Math.sin((f.t / 10) * TAU) * v.W * 0.22 - f.px * 6;
    const cy = y + Math.sin((f.t / 5) * TAU) * 12 - f.py * 6;
    const dir = clamp(Math.cos((f.t / 10) * TAU) * 4, -1, 1);
    const k = wrap(f.t, 10) / 2.5;
    const from = Math.floor(k);
    const m = smooth(0.48, 1, k - from);
    const to = (from + 1) % 4;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 1.5 * u;
    g.globalAlpha = f.enter * 0.75;
    for (let i = 0; i < 24; i++) {
      const [ax, ay] = FORM(from, i, f.t);
      const [bx, by] = FORM(to, i, f.t);
      const x = cx + mix(ax, bx, m) * u * dir + Math.sin(f.t * 0.7 + i) * 3;
      const by2 = cy + mix(ay, by, m) * u + Math.sin(f.t * 0.9 + i * 2) * 3;
      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 7.5 + i * 1.3), 0.35, rest * 0.8);
      gull(g, x, by2, 7 * u, flap);
    }
    g.globalAlpha = 1;
  }

  function gull(g, x, y, w, flap) {
    g.beginPath();
    g.moveTo(x - w, y - flap * w * 0.55);
    g.quadraticCurveTo(x - w * 0.45, y - w * 0.38 - flap * w * 0.33, x, y);
    g.quadraticCurveTo(x + w * 0.45, y - w * 0.38 - flap * w * 0.33, x + w, y - flap * w * 0.55);
    g.stroke();
  }

  // 39 Paper plane on a figure-eight (8 s a lap) with one loop per lap.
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
    g.fillStyle = TEAL;
    for (let i = 2; i < 30; i++) {
      const [tx, ty] = planeAt(f.t - i * 0.03, cx, cy, Ax, Ay);
      g.globalAlpha = f.enter * 0.5 * (1 - i / 30);
      g.fillRect(tx - 1, ty - 1, 2, 2);
    }
    const [x, y] = planeAt(f.t, cx, cy, Ax, Ay);
    const [bx, by] = planeAt(f.t - 0.02, cx, cy, Ax, Ay);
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
    tri("#9fb4b8", 22, 0, -16, 3, -11, 12);
    tri("#ffffff", 22, 0, -20, -13, -13, 1);
    tri("#d5e0e1", 22, 0, -13, 1, -16, 5);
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
    const push = f.t + gustTravel(f.t) * 0.9;
    seeds.forEach((d) => {
      const q = wrap(d.x * span + push * d.speed, span);
      const x = q - 40 - f.px * 16;
      const y = v.H * d.y - (q / span) * v.H * 0.18 + Math.sin((f.t / 7) * TAU + d.phase) * 10 - f.py * 16;
      g.globalAlpha = f.enter * 0.85 * smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
      drawAt(g, seedArt, x, y, d.size, d.size, Math.sin((f.t / 9) * TAU + d.phase) * 0.5);
    });
    g.globalAlpha = 1;
  }

  // 41 Floating cherry tree: a clump of earth with dangling roots; the tree
  // sways over 4 s (pushed by each gust) with a blossom glow breathing every
  // 2.4 s, and keeps letting go of petals, six in every 8 s, each gliding
  // 1.5 s.
  const CROWN = [[-16, -60, 20, "#f6b8c8"], [14, -62, 22, PINK], [0, -80, 22, "#fbd3de"], [24, -80, 14, "#f6b8c8"], [-26, -76, 14, PINK]];
  function drawSakura(g, f) {
    const y = sy(1.6, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 12;
    if (!seen(y, 160 * u)) return;
    const x = zoneR(160 * u) - f.px * 12;
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.globalAlpha = f.enter;
    g.strokeStyle = "#8a6748";
    g.lineWidth = 1.4;
    for (let j = 0; j < 4; j++) {
      const rx = -18 + j * 12;
      g.beginPath();
      g.moveTo(rx, 16);
      g.quadraticCurveTo(rx + Math.sin((f.t / 4) * TAU + j) * 4, 28, rx + Math.sin((f.t / 4) * TAU + j + 1) * 6, 34 + (j % 2) * 8);
      g.stroke();
    }
    g.fillStyle = "#9c7652";
    g.beginPath();
    g.moveTo(-46, 6);
    g.quadraticCurveTo(0, 50, 46, 6);
    g.fill();
    g.fillStyle = "#b48a62";
    g.beginPath();
    g.ellipse(0, 6, 46, 12, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#9cc98a";
    g.beginPath();
    g.ellipse(0, 1, 46, 8, 0, 0, TAU);
    g.fill();
    const sway = Math.sin((f.t / 4) * TAU) * 0.04 + gustKick(f.t) * 0.05;
    g.save();
    g.transform(1, 0, sway, 1, 0, 0);
    g.strokeStyle = "#8a6748";
    g.lineWidth = 6;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(-6, -30, 4, -52);
    g.moveTo(-2, -30);
    g.lineTo(16, -46);
    g.stroke();
    // Blossom glow behind the crown, breathing every 2.4 s.
    const bloom = breathe(f.t, 2.4);
    g.globalAlpha = f.enter * (0.3 + 0.35 * bloom);
    drawAt(g, haloSoft, 0, -72, 120 + 24 * bloom, 96 + 20 * bloom);
    g.globalAlpha = f.enter;
    CROWN.forEach(([cx, cy, r, c]) => {
      g.fillStyle = c;
      g.beginPath();
      g.arc(cx, cy, r, 0, TAU);
      g.fill();
    });
    g.fillStyle = "#fff";
    [[-10, -66], [8, -74], [20, -60], [-20, -78], [4, -90]].forEach(([dx, dy]) => {
      g.beginPath();
      g.arc(dx, dy, 1.6, 0, TAU);
      g.fill();
    });
    g.restore();
    g.restore();
    for (let j = 0; j < 6; j++) {
      const life = wrap(f.t / 8 + j / 6, 1) * (8 / 1.5);
      if (life >= 1) continue;
      const e = easeOut(life);
      const px = x + (hash(j) - 0.5) * 60 * u - e * 150 * u;
      const py = y - 64 * u + (hash(j + 3) - 0.5) * 30 * u + e * 70 * u + Math.sin(life * 6 + j) * 8 * u;
      const spin = Math.cos(TAU * life * 1.5 + j);
      g.globalAlpha = f.enter * (1 - life) * smooth(0, 0.15, life);
      g.fillStyle = "#f6b8c8";
      g.save();
      g.translate(px, py);
      g.rotate(life * 4 + j);
      g.beginPath();
      g.ellipse(0, 0, 5 * u * Math.abs(spin) + 0.5, 3.4 * u, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.globalAlpha = 1;
  }

  // 43 Post airship: cruises a small figure-eight (8 s); the gondola sways
  // every 3 s under the envelope, the propeller spins, five windows light in
  // a chase and a searchlight sweeps slowly below. While the email button is
  // on screen a pigeon flies from the gondola to it and back every 6 s
  // (drawn in the front pass so the text never hides it).
  function drawPost(g, f) {
    postPos = null;
    const y0 = sy(5.1, f) - f.py * 10;
    if (!seen(y0, 100 * u)) return;
    const x0 = zoneR(230 * u) - f.px * 10;
    const a = (TAU * f.t) / 8;
    const x = x0 + Math.sin(a) * 40 * u;
    const y = y0 + Math.sin(2 * a) * 14 * u;
    const k = (90 * u) / 90;
    const lean = Math.cos(a) * 0.06;
    const sway = Math.sin((f.t / 3) * TAU) * 0.12;
    const dir = Math.cos(a) >= 0 ? 1 : -1;
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.rotate(lean);
    g.globalAlpha = f.enter;
    // Searchlight from the gondola, sweeping every 6 s.
    const gy = 26;
    g.save();
    g.translate(0, gy + 6);
    g.rotate(Math.sin((f.t / 6) * TAU) * 0.3 + sway);
    const beam = g.createLinearGradient(0, 0, 0, 90);
    beam.addColorStop(0, "rgba(255,226,170,0.45)");
    beam.addColorStop(1, "rgba(255,226,170,0)");
    g.fillStyle = beam;
    g.beginPath();
    g.moveTo(-4, 0);
    g.lineTo(4, 0);
    g.lineTo(26, 90);
    g.lineTo(-26, 90);
    g.fill();
    g.restore();
    // Tail fins.
    g.fillStyle = CORAL;
    g.beginPath();
    g.moveTo(-dir * 36, -4);
    g.lineTo(-dir * 52, -18);
    g.lineTo(-dir * 48, -2);
    g.lineTo(-dir * 52, 14);
    g.closePath();
    g.fill();
    // Envelope with stripes.
    g.save();
    g.beginPath();
    g.ellipse(0, -2, 44, 17, 0, 0, TAU);
    g.clip();
    const env = g.createLinearGradient(0, -19, 0, 15);
    env.addColorStop(0, "#fff4e2");
    env.addColorStop(1, "#e7cdb0");
    g.fillStyle = env;
    g.fillRect(-46, -20, 92, 36);
    g.fillStyle = TEAL;
    [-24, 0, 24].forEach((sx) => g.fillRect(sx - 4, -20, 8, 36));
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.beginPath();
    g.ellipse(-6, -10, 30, 4, 0, 0, TAU);
    g.fill();
    g.restore();
    // Envelope letter mark.
    g.fillStyle = "#ffffff";
    g.strokeStyle = CORAL;
    g.lineWidth = 1.2;
    g.fillRect(-9, -8, 18, 12);
    g.strokeRect(-9, -8, 18, 12);
    g.beginPath();
    g.moveTo(-9, -8);
    g.lineTo(0, -1);
    g.lineTo(9, -8);
    g.stroke();
    // Gondola, swaying every 3 s on its rigging.
    g.save();
    g.translate(0, 14);
    g.rotate(sway);
    g.strokeStyle = "#7a6a5a";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(-12, 10);
    g.moveTo(14, 0);
    g.lineTo(12, 10);
    g.stroke();
    g.fillStyle = "#9a7350";
    g.beginPath();
    g.roundRect(-16, 10, 32, 10, 3);
    g.fill();
    g.fillStyle = "#7c5a3d";
    g.fillRect(-16, 10, 32, 2.4);
    for (let i = 0; i < 5; i++) {
      const on = 0.5 + 0.5 * Math.sin(f.t * TAU * 1.2 - i * 1.25);
      const wx = -11 + i * 5.5;
      g.fillStyle = "#fff1cf";
      g.globalAlpha = f.enter * (0.35 + 0.65 * on);
      g.fillRect(wx - 1.6, 13.5, 3.2, 3.2);
      g.globalAlpha = f.enter * on * 0.6;
      drawAt(g, haloWarm, wx, 15, 8 + 4 * on);
    }
    g.globalAlpha = f.enter;
    // Propeller at the stern.
    const px = -dir * 18;
    g.strokeStyle = "#7c5a3d";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-dir * 16, 15);
    g.lineTo(px, 15);
    g.stroke();
    const blade = Math.cos(f.t * TAU * 3);
    g.fillStyle = "rgba(90,70,50,0.85)";
    g.beginPath();
    g.ellipse(px - dir * 1.5, 15, 1.4, 7 * Math.abs(blade) + 0.6, 0, 0, TAU);
    g.fill();
    g.restore();
    g.restore();
    g.globalAlpha = 1;
    postPos = { x, y: y + 30 * k };
  }

  function drawPigeon(g, f) {
    if (!postPos || f.live < 0.02 || !f.btn) return;
    const b = f.btn;
    const T = { x: b.right - 14, y: b.top - 10 };
    const P0 = postPos;
    const P1 = { x: (P0.x + T.x) / 2, y: Math.min(P0.y, T.y) - 80 * u };
    const k = wrap(f.t, 6) / 6;
    const e = k < 0.45 ? smooth(0, 1, k / 0.45) : k < 0.55 ? 1 : 1 - smooth(0, 1, (k - 0.55) / 0.45);
    const at = (q) => [
      (1 - q) * (1 - q) * P0.x + 2 * (1 - q) * q * P1.x + q * q * T.x,
      (1 - q) * (1 - q) * P0.y + 2 * (1 - q) * q * P1.y + q * q * T.y,
    ];
    const [px, py] = at(e);
    const back = k >= 0.55;
    const [qx] = at(clamp(e + (back ? -0.02 : 0.02)));
    const dir = Math.sign(qx - px) || (back ? -1 : 1);
    const hover = k >= 0.45 && k < 0.55;
    g.globalAlpha = f.enter * f.live * smooth(0, 0.04, k) * (1 - smooth(0.96, 1, k));
    g.save();
    g.translate(px, py);
    g.scale(dir * u * 1.2, u * 1.2);
    const flap = Math.sin(f.t * TAU * 5) * (hover ? 0.35 : 1);
    g.fillStyle = "#e9ecef";
    g.strokeStyle = "#8a9a9c";
    g.lineWidth = 0.8;
    g.beginPath();
    g.ellipse(0, 0, 8, 5, -0.1, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(7, -3, 3.4, 0, TAU);
    g.fill();
    g.stroke();
    g.fillStyle = "#c9785a";
    g.beginPath();
    g.moveTo(10, -3.4);
    g.lineTo(13, -2.4);
    g.lineTo(10, -1.6);
    g.fill();
    g.fillStyle = "#2b3340";
    g.beginPath();
    g.arc(8, -3.8, 0.8, 0, TAU);
    g.fill();
    g.fillStyle = "#d5dcdf";
    g.beginPath();
    g.moveTo(-2, -2);
    g.quadraticCurveTo(-6, -12 * flap - 2, -14, -10 * flap - 1);
    g.quadraticCurveTo(-8, -2, 2, 1);
    g.fill();
    g.beginPath();
    g.moveTo(-7, 1);
    g.lineTo(-14, -1);
    g.lineTo(-13, 4);
    g.fill();
    if (!back) {
      g.fillStyle = "#ffffff";
      g.strokeStyle = "#c9b9a0";
      g.fillRect(9, -1, 8, 5.5);
      g.strokeRect(9, -1, 8, 5.5);
      g.fillStyle = CORAL;
      g.beginPath();
      g.arc(13, 1.6, 1, 0, TAU);
      g.fill();
    }
    g.restore();
    g.globalAlpha = 1;
  }

  // ---- 28 + 29 The closing ridge with its dawn rays (three layers on 6, 4
  // and 3 s, widening in the breeze), its mailbox (an idle roof lamp breathes
  // every 1.6 s) and the postal fox: it sniffs every 8 s with a dust puff and,
  // while the button is live, sits and waves the letter twice per 1.6 s.
  function drawRidgeGroup(g, f) {
    const h = v.H * 0.62;
    const y = sy(5.45, f);
    if (y + h * 0.52 - 60 * u > v.H) return;
    const y0 = Math.max(0, Math.floor(y));
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;
    const cyc = y + h * 0.52 + R;
    const crest = (x) => cyc - Math.sqrt(Math.max(0, R * R - (x - cx) ** 2));
    const slope = (x) => Math.atan((x - cx) / Math.sqrt(Math.max(1, R * R - (x - cx) ** 2)));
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
      [6, 4, 3].forEach((period, L) => {
        for (let i = 0; i < 5; i++) {
          const rx = ((i + 0.5 + L * 0.31) / 5) * v.W;
          const base = crest(rx);
          const len = h * (0.5 - L * 0.1);
          const wid = (26 + L * 12) * u * (1 + 0.6 * f.gust);
          const lean = Math.sin((f.t / period) * TAU + i * 1.7) * 0.12;
          s.save();
          s.translate(rx, base);
          s.rotate(lean);
          const rg = s.createLinearGradient(0, 0, 0, -len);
          rg.addColorStop(0, "rgba(255,214,160,0.5)");
          rg.addColorStop(1, "rgba(255,214,160,0)");
          s.fillStyle = rg;
          s.globalAlpha = 0.18 + 0.14 * breathe(f.t, period, i / 5);
          s.beginPath();
          s.moveTo(-wid * 0.3, 0);
          s.lineTo(-wid, -len);
          s.lineTo(wid, -len);
          s.lineTo(wid * 0.3, 0);
          s.fill();
          s.restore();
        }
      });
      s.globalAlpha = 1;
      const kick = gustKick(f.t);
      trees.forEach((tr) => {
        const gx = tr.x * v.W;
        const t = tr.size * u;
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
        [[0, -0.78, 0.36, "#8cc470"], [-0.22, -0.6, 0.27, "#7fb36a"], [0.24, -0.62, 0.26, "#9ccf7f"]].forEach(([dx, dy, r, c]) => {
          s.fillStyle = c;
          s.beginPath();
          s.arc(dx * t, dy * t, r * t, 0, TAU);
          s.fill();
        });
        s.restore();
      });
      s.lineCap = "round";
      flowers.forEach((fl) => {
        const gx = fl.x * v.W;
        const gy = crest(gx) + fl.d * u;
        const sway = Math.sin((f.t / 3) * TAU - gx * 0.012) * 0.16 * (1 + 1.5 * f.gust);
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
      });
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

  function drawFoxBody(s, f, run, sit) {
    const p = (TAU * foxT) / 0.5;
    const bob = -Math.abs(Math.sin(p)) * 2 * run;
    s.lineCap = "round";
    s.save();
    s.translate(-16, -16 + bob + sit * 6);
    s.rotate(-0.5 + Math.sin(p - 1.2) * 0.25 * run + Math.sin((f.t / 2) * TAU) * 0.1 - sit * 0.5);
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
        s.arc(30 + q * 10 * (j % 2 ? 1 : -0.4), -2 - q * 10, (1.6 + q * 3.4), 0, TAU);
        s.fill();
      }
      s.globalAlpha = 1;
    }
  }

  // ---- Passes.
  function back(g, f) {
    prepare(f.cam);
    drawRidgeGroup(g, f);
    drawLandscape(g, f);
    drawClouds(g, f, 0, 0.6);
    drawTwinkles(g, f);
    drawSun(g, f);
    drawDust(g, f);
    drawVeil(g, f);
  }

  function objects(g, f) {
    sunNow = sunPos(f);
    tick(f);
    drawDragon(g, f);
    drawFlock(g, f);
    drawGlider(g, f);
    drawGiantBubble(g, f);
    drawArmillary(g, f);
    drawMoon(g, f);
    drawTeapot(g, f);
    drawSakura(g, f);
    drawBubbleBelt(g, f);
    drawDragonfly(g, f);
    drawWheel(g, f);
    drawTurtle(g, f);
    drawLadybird(g, f);
    drawKite(g, f);
    drawTerrarium(g, f);
    drawBalloons(g, f);
    drawTelescope(g, f);
    drawLion(g, f);
    drawSunflower(g, f);
    drawKoi(g, f);
    drawPrism(g, f);
    drawPost(g, f);
    drawTrumpet(g, f);
    drawPaperPlane(g, f);
    drawPuffer(g, f);
    drawSeeds(g, f);
  }

  function front(g, f) {
    drawClouds(g, f, 0.6, 2);
    drawPigeon(g, f);
  }

  // 44 A tap on empty sky sends a ring of light out from the point (0.55 s),
  // then startles six birds, gone within 1.4 s; at most three at once.
  const scatters = [];
  function tap(x, y, now) {
    const birds = [];
    for (let i = 0; i < 6; i++)
      birds.push({
        a: -Math.PI / 2 + (i - 2.5) * 0.45 + (i % 2 ? 0.1 : -0.1),
        sp: 150 + ((i * 37) % 90),
        ph: i * 1.7,
        w: 7 + (i % 3),
      });
    scatters.push({ x, y, at: now, birds });
    if (scatters.length > 3) scatters.shift();
    return 2;
  }

  function taps(g, f) {
    const s = v.desk ? 1 : 0.75;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 1.7 * s;
    for (let i = scatters.length - 1; i >= 0; i--) {
      const sc = scatters[i];
      const k0 = f.real - sc.at;
      if (k0 > 1.95) {
        scatters.splice(i, 1);
        continue;
      }
      if (k0 < 0.75) {
        // The light ripple.
        const q = clamp(k0 / 0.55);
        const fade = 1 - smooth(0.4, 0.75, k0);
        g.globalAlpha = f.enter * fade * (1 - q * 0.6);
        drawAt(g, haloWarm, sc.x, sc.y, (30 + 50 * q) * s);
        g.strokeStyle = "rgba(255,226,170,0.9)";
        g.lineWidth = 1.6 * s;
        g.globalAlpha = f.enter * fade * (1 - q);
        g.beginPath();
        g.arc(sc.x, sc.y, (6 + 44 * easeOut(q)) * s, 0, TAU);
        g.stroke();
        g.strokeStyle = INK;
        g.lineWidth = 1.7 * s;
      }
      const k = k0 - 0.55;
      if (k < 0) continue;
      g.globalAlpha = f.enter * smooth(0, 0.1, k) * (1 - smooth(0.8, 1.4, k));
      const travel = (1 - Math.exp(-k * 1.8)) / 1.8;
      sc.birds.forEach((b) => {
        const x = sc.x + Math.cos(b.a) * b.sp * travel * s;
        const y = sc.y + Math.sin(b.a) * b.sp * travel * s - k * k * 10;
        const flap = Math.sin(k * 15 + b.ph);
        const w = b.w * s;
        g.beginPath();
        g.moveTo(x - w, y - flap * 5 * s);
        g.quadraticCurveTo(x - w * 0.45, y - 3.5 * s - flap * 3 * s, x, y);
        g.quadraticCurveTo(x + w * 0.45, y - 3.5 * s - flap * 3 * s, x + w, y - flap * 5 * s);
        g.stroke();
      });
    }
    g.globalAlpha = 1;
  }

  resize(view);
  return { resize, objects, front, back, tap, taps };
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

function paintBubble([r, gg, b], size) {
  return sprite(size, size, (g) => {
    const c = size / 2;
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, "rgba(255,255,255,0.05)");
    grad.addColorStop(0.7, `rgba(${r},${gg},${b},0.12)`);
    grad.addColorStop(0.9, `rgba(${r},${gg},${b},0.35)`);
    grad.addColorStop(0.97, "rgba(255,255,255,0.75)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(c, c, c, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(110,135,150,0.35)";
    g.lineWidth = size * 0.012 + 0.6;
    g.beginPath();
    g.arc(c, c, c * 0.96, 0, TAU);
    g.stroke();
    g.lineWidth = size * 0.035;
    g.lineCap = "round";
    g.strokeStyle = "rgba(255,160,196,0.55)";
    g.beginPath();
    g.arc(c, c, c * 0.88, 0.2, 1.5);
    g.stroke();
    g.strokeStyle = "rgba(140,206,226,0.5)";
    g.beginPath();
    g.arc(c, c, c * 0.88, 1.7, 2.7);
    g.stroke();
    g.fillStyle = "rgba(255,255,255,0.85)";
    g.beginPath();
    g.ellipse(c * 0.62, c * 0.55, c * 0.22, c * 0.11, -0.6, 0, TAU);
    g.fill();
  });
}

function paintBrassBall() {
  return sprite(32, 32, (g) => {
    const grad = g.createRadialGradient(11, 10, 1, 16, 16, 16);
    grad.addColorStop(0, "#fff0c8");
    grad.addColorStop(0.5, "#d9a95c");
    grad.addColorStop(1, "#8a5f2c");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(16, 16, 15, 0, TAU);
    g.fill();
  });
}

function paintMoon() {
  return sprite(80, 80, (g) => {
    g.save();
    g.beginPath();
    g.arc(40, 40, 36, 0, TAU);
    g.clip();
    const grad = g.createLinearGradient(0, 4, 0, 76);
    grad.addColorStop(0, "#fffdf6");
    grad.addColorStop(1, "#f1e6d2");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(40, 40, 36, 0, TAU);
    g.arc(56, 32, 32, 0, TAU, true);
    g.fill("evenodd");
    g.restore();
    g.fillStyle = "rgba(200,186,160,0.35)";
    [[16, 44, 4], [24, 60, 3], [14, 30, 2.4]].forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    });
    g.strokeStyle = "rgba(180,160,130,0.45)";
    g.lineWidth = 1;
    g.beginPath();
    g.arc(40, 40, 36, 0.9, 4.4);
    g.stroke();
  });
}

function paintTeapot() {
  return sprite(180, 130, (g) => {
    g.fillStyle = "#f4f7fa";
    g.strokeStyle = "rgba(95,134,168,0.6)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(48, 72);
    g.quadraticCurveTo(26, 74, 12, 50);
    g.lineTo(19, 45);
    g.quadraticCurveTo(30, 62, 50, 94);
    g.closePath();
    g.fill();
    g.stroke();
    g.lineWidth = 8;
    g.strokeStyle = "#eef2f6";
    g.beginPath();
    g.arc(140, 78, 22, -1.4, 1.4);
    g.stroke();
    g.lineWidth = 1.2;
    g.strokeStyle = "rgba(95,134,168,0.6)";
    g.beginPath();
    g.arc(140, 78, 26, -1.3, 1.3);
    g.arc(140, 78, 18, 1.3, -1.3, true);
    g.stroke();
    const body = g.createRadialGradient(72, 60, 6, 90, 78, 60);
    body.addColorStop(0, "#ffffff");
    body.addColorStop(1, "#dfe7ee");
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(90, 78, 52, 42, 0, 0, TAU);
    g.fill();
    g.stroke();
    g.strokeStyle = "rgba(95,134,168,0.75)";
    g.lineWidth = 1.6;
    g.beginPath();
    g.ellipse(90, 78, 52, 12, 0, 0.1, Math.PI - 0.1);
    g.stroke();
    [[70, 70], [104, 64], [88, 96]].forEach(([x, y]) => {
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * TAU;
        g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.cos(a + 0.5) * 7, y + Math.sin(a + 0.5) * 7, x + Math.cos(a) * 8, y + Math.sin(a) * 8);
      }
      g.stroke();
    });
    g.fillStyle = "#e9eef2";
    g.beginPath();
    g.ellipse(90, 40, 26, 6, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#c9d6e0";
    g.beginPath();
    g.ellipse(90, 118, 30, 5, 0, 0, TAU);
    g.fill();
  });
}

function paintWheel() {
  return sprite(240, 240, (g) => {
    g.translate(120, 120);
    g.strokeStyle = "rgba(201,143,106,0.75)";
    g.lineWidth = 1.3;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      g.beginPath();
      g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      g.lineTo(Math.cos(a) * 112, Math.sin(a) * 112);
      g.stroke();
    }
    g.strokeStyle = "rgba(229,143,106,0.6)";
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 0; i <= 32; i++) {
      const a = (i / 32) * TAU;
      const r = i % 2 ? 104 : 113;
      g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    g.stroke();
    g.strokeStyle = CORAL;
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(0, 0, 113, 0, TAU);
    g.stroke();
    g.strokeStyle = "#fbe6cf";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, 104, 0, TAU);
    g.stroke();
    g.fillStyle = GOLD;
    g.beginPath();
    g.arc(0, 0, 11, 0, TAU);
    g.fill();
    g.fillStyle = "#fff3d6";
    g.beginPath();
    g.arc(0, 0, 5, 0, TAU);
    g.fill();
  });
}

function paintShell() {
  return sprite(200, 84, (g) => {
    g.save();
    g.beginPath();
    g.ellipse(100, 84, 98, 78, 0, Math.PI, TAU);
    g.closePath();
    g.clip();
    const grad = g.createRadialGradient(80, 30, 10, 100, 84, 110);
    grad.addColorStop(0, "#d8b47a");
    grad.addColorStop(0.6, "#a37a48");
    grad.addColorStop(1, "#7f5c36");
    g.fillStyle = grad;
    g.fillRect(0, 0, 200, 84);
    g.strokeStyle = "rgba(80,55,30,0.45)";
    g.lineWidth = 2;
    g.fillStyle = "rgba(255,240,200,0.12)";
    [[100, 44, 24, 16], [60, 54, 18, 14], [140, 54, 18, 14], [30, 72, 14, 11], [170, 72, 14, 11], [100, 74, 20, 9]].forEach(([x, y, rx, ry]) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, TAU);
      g.fill();
      g.stroke();
    });
    g.restore();
    g.strokeStyle = "#e6cf9a";
    g.lineWidth = 4;
    g.beginPath();
    g.ellipse(100, 84, 97, 77, 0, Math.PI, TAU);
    g.stroke();
  });
}

function paintSunflower() {
  return sprite(128, 128, (g) => {
    g.translate(64, 64);
    [[22, 40, 20, 7, "#f6c445", "#e0a52b", 0], [22, 36, 16, 6, "#f9d66a", "#e8b23a", 0.14]].forEach(([n, d, rx, ry, fill, line, off]) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + off;
        g.save();
        g.rotate(a);
        g.fillStyle = fill;
        g.strokeStyle = line;
        g.lineWidth = 0.8;
        g.beginPath();
        g.ellipse(d, 0, rx, ry, 0, 0, TAU);
        g.fill();
        g.stroke();
        g.restore();
      }
    });
    const disc = g.createRadialGradient(-6, -6, 2, 0, 0, 26);
    disc.addColorStop(0, "#8a5a30");
    disc.addColorStop(1, "#4a2c16");
    g.fillStyle = disc;
    g.beginPath();
    g.arc(0, 0, 26, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(214,160,80,0.75)";
    for (let n = 0; n < 150; n++) {
      const a = n * 2.39996;
      const r = 1.9 * Math.sqrt(n);
      if (r > 24) break;
      g.beginPath();
      g.arc(Math.cos(a) * r, Math.sin(a) * r, 0.9, 0, TAU);
      g.fill();
    }
  });
}

function paintMushroom() {
  return sprite(120, 110, (g) => {
    g.fillStyle = "#9cc98a";
    g.beginPath();
    g.ellipse(60, 106, 42, 5, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#b9876a";
    g.fillRect(86, 6, 9, 18);
    g.fillStyle = "#9a6c52";
    g.fillRect(84, 4, 13, 4);
    const stem = g.createLinearGradient(38, 0, 84, 0);
    stem.addColorStop(0, "#fbf3e4");
    stem.addColorStop(1, "#ead8ba");
    g.fillStyle = stem;
    g.strokeStyle = "rgba(154,115,80,0.4)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(36, 106);
    g.bezierCurveTo(34, 84, 38, 66, 42, 56);
    g.lineTo(78, 56);
    g.bezierCurveTo(82, 66, 86, 84, 84, 106);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = "#9a7350";
    g.beginPath();
    g.moveTo(54, 106);
    g.lineTo(54, 94);
    g.arc(60, 94, 6, Math.PI, 0);
    g.lineTo(66, 106);
    g.fill();
    g.strokeStyle = "#9a7350";
    g.lineWidth = 1.4;
    [[46, 72], [66, 72]].forEach(([x, y]) => {
      g.fillStyle = "#f3e3c2";
      g.fillRect(x, y, 10, 10);
      g.strokeRect(x, y, 10, 10);
    });
    const cap = g.createRadialGradient(44, 18, 4, 60, 36, 70);
    cap.addColorStop(0, "#f39a82");
    cap.addColorStop(1, "#d9533f");
    g.fillStyle = cap;
    g.beginPath();
    g.moveTo(6, 60);
    g.bezierCurveTo(8, 20, 40, 6, 60, 6);
    g.bezierCurveTo(80, 6, 112, 20, 114, 60);
    g.quadraticCurveTo(60, 70, 6, 60);
    g.fill();
    g.fillStyle = "#f3dcc4";
    g.beginPath();
    g.ellipse(60, 61, 52, 5, 0, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.95)";
    [[30, 32, 7], [58, 20, 6], [86, 30, 8], [102, 48, 5], [20, 50, 5], [68, 42, 6], [44, 48, 4]].forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    });
  });
}

function paintPuff() {
  return sprite(64, 56, (g) => {
    [[22, 30, 17], [38, 24, 19], [48, 34, 14], [30, 40, 13]].forEach(([x, y, r]) => {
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

// Hot-air balloons with character envelopes (100 × 140, basket at the foot).
function paintShapedBalloon(kind) {
  return sprite(100, 140, (g) => {
    const neck = (col) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(40, 84);
      g.lineTo(60, 84);
      g.lineTo(56, 98);
      g.lineTo(44, 98);
      g.closePath();
      g.fill();
    };
    if (kind === "fish") {
      neck("#6fa8c4");
      g.fillStyle = CORAL;
      g.beginPath();
      g.moveTo(74, 50);
      g.lineTo(98, 28);
      g.quadraticCurveTo(90, 50, 98, 74);
      g.closePath();
      g.fill();
      g.fillStyle = "#8ec3dc";
      g.beginPath();
      g.ellipse(46, 50, 38, 34, 0, 0, TAU);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.7)";
      g.lineWidth = 3;
      [34, 52, 68].forEach((x) => {
        g.beginPath();
        g.arc(x, 50, 18, -1, 1);
        g.stroke();
      });
      g.fillStyle = "#f6d58c";
      g.beginPath();
      g.moveTo(40, 18);
      g.quadraticCurveTo(52, 2, 62, 20);
      g.fill();
      g.fillStyle = "#fff";
      g.beginPath();
      g.arc(24, 44, 7, 0, TAU);
      g.fill();
      g.fillStyle = "#2b3340";
      g.beginPath();
      g.arc(22, 44, 3.4, 0, TAU);
      g.fill();
    } else if (kind === "fox") {
      neck("#d97a3e");
      g.fillStyle = "#ec9150";
      g.beginPath();
      g.moveTo(12, 40);
      g.lineTo(20, 6);
      g.lineTo(38, 24);
      g.quadraticCurveTo(50, 20, 62, 24);
      g.lineTo(80, 6);
      g.lineTo(88, 40);
      g.quadraticCurveTo(86, 74, 50, 92);
      g.quadraticCurveTo(14, 74, 12, 40);
      g.closePath();
      g.fill();
      g.fillStyle = "#5a3524";
      [[22, 14, 26, 26, 32, 22], [78, 14, 74, 26, 68, 22]].forEach(([a, b, c, d, e, f]) => {
        g.beginPath();
        g.moveTo(a, b);
        g.lineTo(c, d);
        g.lineTo(e, f);
        g.fill();
      });
      g.fillStyle = "#fff6ec";
      g.beginPath();
      g.moveTo(18, 50);
      g.quadraticCurveTo(36, 54, 50, 72);
      g.quadraticCurveTo(64, 54, 82, 50);
      g.quadraticCurveTo(78, 76, 50, 90);
      g.quadraticCurveTo(22, 76, 18, 50);
      g.fill();
      g.fillStyle = "#2b3340";
      [[36, 46], [64, 46]].forEach(([x, y]) => {
        g.beginPath();
        g.arc(x, y, 3.4, 0, TAU);
        g.fill();
      });
      g.beginPath();
      g.ellipse(50, 70, 4.5, 3.4, 0, 0, TAU);
      g.fill();
    } else if (kind === "moon") {
      neck("#e2b45a");
      g.save();
      g.beginPath();
      g.arc(50, 50, 44, 0, TAU);
      g.clip();
      g.fillStyle = "#f6d58c";
      g.beginPath();
      g.arc(50, 50, 44, 0, TAU);
      g.arc(70, 38, 38, 0, TAU, true);
      g.fill("evenodd");
      g.restore();
      g.strokeStyle = "#8a6748";
      g.lineWidth = 2;
      g.beginPath();
      g.arc(24, 50, 5, 0.2, Math.PI - 0.2);
      g.stroke();
      g.fillStyle = "rgba(242,140,150,0.6)";
      g.beginPath();
      g.arc(22, 62, 4, 0, TAU);
      g.fill();
      g.fillStyle = "#fff";
      [[40, 74, 2], [30, 30, 1.6]].forEach(([x, y, r]) => {
        g.beginPath();
        g.arc(x, y, r, 0, TAU);
        g.fill();
      });
    } else if (kind === "star") {
      neck("#e58ca0");
      g.fillStyle = PINK;
      g.strokeStyle = "#e58ca0";
      g.lineWidth = 2;
      g.lineJoin = "round";
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 22 : 46;
        g.lineTo(50 + Math.cos(a) * r, 52 + Math.sin(a) * r);
      }
      g.closePath();
      g.fill();
      g.stroke();
      g.fillStyle = "#2b3340";
      [[42, 50], [58, 50]].forEach(([x, y]) => {
        g.beginPath();
        g.arc(x, y, 2.8, 0, TAU);
        g.fill();
      });
      g.strokeStyle = "#8a4a5a";
      g.beginPath();
      g.arc(50, 56, 5, 0.3, Math.PI - 0.3);
      g.stroke();
    }
    g.globalCompositeOperation = "source-atop";
    const light = g.createRadialGradient(32, 28, 4, 50, 50, 60);
    light.addColorStop(0, "rgba(255,255,255,0.45)");
    light.addColorStop(0.5, "rgba(255,255,255,0)");
    light.addColorStop(1, "rgba(60,50,70,0.25)");
    g.fillStyle = light;
    g.fillRect(0, 0, 100, 100);
    g.globalCompositeOperation = "source-over";
    g.strokeStyle = "#7a6a5a";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(44, 98);
    g.lineTo(44, 112);
    g.moveTo(56, 98);
    g.lineTo(56, 112);
    g.stroke();
    g.fillStyle = "#9a7350";
    g.beginPath();
    g.roundRect(41, 112, 18, 14, 2);
    g.fill();
    g.fillStyle = "#7c5a3d";
    g.fillRect(41, 112, 18, 3);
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

function paintBalloon(main, pale, mid) {
  return sprite(72, 100, (g) => {
    const shape = () => {
      g.beginPath();
      g.moveTo(29, 74);
      g.bezierCurveTo(22, 62, 4, 52, 4, 34);
      g.bezierCurveTo(4, 14, 18, 3, 36, 3);
      g.bezierCurveTo(54, 3, 68, 14, 68, 34);
      g.bezierCurveTo(68, 52, 50, 62, 43, 74);
      g.closePath();
    };
    g.save();
    shape();
    g.clip();
    g.fillStyle = main;
    g.fillRect(0, 0, 72, 80);
    [
      [25, pale],
      [17, mid],
      [7, pale],
    ].forEach(([rx, color]) => {
      g.fillStyle = color;
      g.beginPath();
      g.ellipse(36, 38, rx, 46, 0, 0, TAU);
      g.fill();
    });
    g.fillStyle = main;
    g.beginPath();
    g.ellipse(36, 38, 2.6, 46, 0, 0, TAU);
    g.fill();
    const light = g.createRadialGradient(24, 22, 4, 36, 34, 42);
    light.addColorStop(0, "rgba(255,255,255,0.5)");
    light.addColorStop(0.5, "rgba(255,255,255,0)");
    light.addColorStop(1, "rgba(60,50,70,0.3)");
    g.fillStyle = light;
    g.fillRect(0, 0, 72, 80);
    g.restore();
    g.strokeStyle = "#7a6a5a";
    g.lineWidth = 0.7;
    g.beginPath();
    g.moveTo(30, 74);
    g.lineTo(32, 87);
    g.moveTo(42, 74);
    g.lineTo(40, 87);
    g.stroke();
    g.fillStyle = "#9a7350";
    g.beginPath();
    g.roundRect(30.5, 86, 11, 9, 2);
    g.fill();
    g.fillStyle = "#7c5a3d";
    g.fillRect(30.5, 86, 11, 2);
  });
}
