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
  whaleShape,
} from "./kit.js";

const INK = "#4a5f62";
const GOLD = "#e9b45a";
const PINK = "#f2a7b8";
const TEAL = "#2b6a5b";
const CORAL = "#e58f6a";
const SKY = "#5f86a8";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const haloWarm = glow("255,206,150", [[0, 0.95], [0.2, 0.6], [0.5, 0.2], [1, 0]]);
  const haloSoft = glow("255,247,228", [[0, 1], [0.3, 0.65], [1, 0]]);
  const mote = glow("255,222,160", [[0, 1], [0.25, 0.55], [1, 0]]);
  const spark = glow("255,255,250", [[0, 1], [0.15, 0.8], [0.4, 0.2], [1, 0]]);
  const pinkGlow = glow("246,186,196", [[0, 0.9], [0.4, 0.35], [1, 0]]);
  const goldGlow = glow("255,214,130", [[0, 1], [0.3, 0.5], [1, 0]]);
  const redLight = glow("236,104,96", [[0, 1], [0.25, 0.5], [1, 0]]);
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
          rim: [paintRim(img, "255,214,170", 1), paintRim(img, "255,214,170", -1)],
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
    seeds = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
      x: (i + r() * 0.6) / (v.desk ? 9 : 5),
      y: 0.35 + r() * 0.5,
      speed: 14 + r() * 12,
      size: (22 + r() * 8) * (v.desk ? 1 : 0.85),
      phase: r() * TAU,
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
    const base = f.t + gustTravel(f.t) * 1.2;
    const lit = v.desk ? 0.45 * (0.55 + 0.45 * (1 - smooth(0, 0.8, f.s))) : 0;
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
      // R3: the gust reaches each cloud when the travelling front gets there.
      const x0 = wrap(c.x * span + base * c.speed, span) - c.w;
      const tl = gustLag(f.t, x0, v.W);
      const x = wrap(c.x * span + (f.t + gustTravel(tl) * 1.2) * c.speed, span) - c.w - f.px * 14 * c.depth;
      const a = f.enter * (0.55 + 0.4 * c.depth) * clamp((f.real - it.born) / 1.2);
      g.globalAlpha = a;
      g.save();
      g.translate(x, y);
      g.scale(c.flip * breath * (1 + 0.04 * gust(tl)), 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);
      // R5: the side facing the sun is lit, more strongly near it.
      if (lit > 0) {
        const near = 1 - smooth(0, Math.max(v.W, v.H) * 0.75, Math.hypot(x - sunNow.x, y - sunNow.y));
        if (near > 0.02) {
          const right = sunNow.x > x;
          g.globalAlpha = a * lit * (0.35 + 0.65 * near);
          g.drawImage(it.rim[right === c.flip > 0 ? 0 : 1], -c.w / 2, -h / 2, c.w, h);
        }
      }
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

  // ---- Sky wanderers (veiled behind the text columns).

  // 31 Cloud dragon: a body of 20 cloud puffs follows the head along a
  // screen-wide figure-eight (10 s a lap), chasing a glowing pearl; a wave
  // runs down the body, whiskers and mane trail behind, scales glint in turn.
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
    const a = 0.5 * f.enter;
    const [ex, ey] = dragonAt(f.t + 0.35, cx, cy, Ax, Ay);
    const pulse = breathe(f.t, 2);
    g.globalAlpha = a * (0.6 + 0.4 * pulse);
    drawAt(g, goldGlow, ex, ey, (40 + 16 * pulse) * zk);
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * zk);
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
      g.lineWidth = lw * zk;
      g.globalAlpha = a * 0.85;
      g.beginPath();
      for (let i = 1; i < 10; i++) {
        const p = pts[i];
        const fl = Math.sin((f.t / 1.2) * TAU - i * 0.6) * 3 * zk;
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
    g.scale(zk, zk);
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
    const base = f.t + gustTravel(f.t) * 0.9;
    seeds.forEach((d) => {
      const q0 = wrap(d.x * span + base * d.speed, span);
      const tl = gustLag(f.t, q0 - 40, v.W);
      const q = wrap(d.x * span + (f.t + gustTravel(tl) * 0.9) * d.speed, span);
      const x = q - 40 - f.px * 16;
      const y = v.H * d.y - (q / span) * v.H * 0.18 + Math.sin((f.t / 7) * TAU + d.phase) * 10 - f.py * 16;
      g.globalAlpha = f.enter * 0.85 * smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
      drawAt(g, seedArt, x, y, d.size, d.size, Math.sin((f.t / 9) * TAU + d.phase) * 0.5);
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

  // ---- The closing ridge at the foot of the page.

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
          const wid = (26 + L * 12) * u * (1 + 0.6 * gust(gustLag(f.t, rx, v.W)));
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
      trees.forEach((tr) => {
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
        const sway = Math.sin((f.t / 3) * TAU - gx * 0.012) * 0.16 * (1 + 1.5 * gust(gustLag(f.t, gx, v.W)));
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

  // ---- R2 High cirrus: two thin layers drifting slower than the clouds,
  // nudged by each gust, rising slowly as the page scrolls.
  function drawCirrus(g, f) {
    if (!cirrus) return;
    if (cirrus.born === null) cirrus.born = f.real;
    const k = clamp((f.real - cirrus.born) / 1.2) * f.enter;
    [
      [0.06, 1, 0.55, 3],
      [0.42, 0.7, 0.35, 1.8],
    ].forEach(([y0, scale, alpha, speed], i) => {
      const h = v.H * 0.34 * scale;
      const w = h * (512 / 160) * 1.6;
      const y = wrap(y0 * v.H - f.cam * v.H * (0.1 + i * 0.05), v.H * 1.4) - v.H * 0.2 - f.py * 4;
      const x = -wrap((f.t + gustTravel(f.t) * 0.6) * speed * u + i * w * 0.37, w) - f.px * 4;
      g.globalAlpha = k * alpha * (0.75 + 0.25 * breathe(f.t, 10, i * 0.5));
      for (let xx = x; xx < v.W; xx += w) g.drawImage(cirrus.img, xx, y, w, h);
    });
    g.globalAlpha = 1;
  }

  // ---- R4 Rainbow: a faint arc across the whole sky once the sun is high,
  // blooming and fading over 10 s.
  const BANDS = ["255,120,120", "255,176,96", "255,222,110", "130,206,150", "110,166,230", "168,136,220"];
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
    BANDS.forEach((rgb, i) => {
      const r = R - i * lw;
      const grad = g.createLinearGradient(0, cy - r, 0, cy);
      grad.addColorStop(0, `rgba(${rgb},1)`);
      grad.addColorStop(0.55, `rgba(${rgb},0.6)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      g.strokeStyle = grad;
      g.lineWidth = lw * 1.05;
      g.globalAlpha = f.enter * high * 0.22 * bloom;
      g.beginPath();
      g.arc(cx, cy, r, Math.PI, TAU);
      g.stroke();
    });
    g.globalAlpha = 1;
  }

  // ---- P1 Silk ribbon riding the breeze: its head runs a screen-wide
  // figure-eight (10 s a lap); the cloth twists to show both faces, and each
  // gust, when its front arrives, shakes a fast wave down its length.
  function ribbonAt(t, cx, cy, Ax, Ay) {
    const th = (TAU * t) / 10;
    return [cx - Ax * Math.sin(th), cy + Ay * Math.sin(2 * th)];
  }

  function drawRibbon(g, f) {
    const y = sy(2.7, f);
    const Ay = v.H * 0.09;
    if (!seen(y, Ay + 120 * u)) return;
    const cx = v.W * 0.5 - f.px * 6;
    const cy = y - f.py * 6;
    const Ax = v.W * 0.36;
    const N = 34;
    const pts = [];
    for (let i = 0; i < N; i++) {
      const tt = f.t - i * 0.06;
      const [px, py] = ribbonAt(tt, cx, cy, Ax, Ay);
      const [qx, qy] = ribbonAt(tt - 0.02, cx, cy, Ax, Ay);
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
      pts.push({ ax: mx + nx * w * twist, ay: my + ny * w * twist, bx: mx - nx * w * twist, by: my - ny * w * twist, tw: twist });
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
    pts.forEach((p, i) => (i ? g.lineTo(p.ax, p.ay) : g.moveTo(p.ax, p.ay)));
    g.stroke();
    g.globalAlpha = 1;
  }

  // ---- P2 Cloud whale: swims across the whole sky (one crossing in about
  // half a minute, like the clouds), its body rolling in a 4 s wave; it
  // blows a cloud spout every 8 s.
  function drawWhale(g, f) {
    const zk = u * 1.5;
    const y0 = sy(3.6, f) + Math.sin((f.t / 9) * TAU) * 14 * zk - f.py * 8;
    if (!seen(y0, 150 * zk)) return;
    const len = 270 * zk;
    const span = v.W + len * 2;
    const hx = wrap(f.t * (v.W / 26) + span * 0.35, span) - len * 0.6 - f.px * 8;
    const w = whaleShape(hx, y0, len, zk, f.t);
    window.__whale = [Math.round(hx), Math.round(y0), Math.round(f.t)]; // PROBE
    const a = f.enter;
    // A warm blush under the belly, then the cloud body with a soft halo.
    w.spine.forEach((p, i) => {
      if (i % 3) return;
      g.globalAlpha = a * 0.22;
      drawAt(g, pinkGlow, p.x, p.y + p.w * 0.9, p.w * 4, p.w * 2);
    });
    const grad = g.createLinearGradient(0, y0 - 34 * zk, 0, y0 + 40 * zk);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.5, "#f3f5f7");
    grad.addColorStop(1, "#efd9d4");
    g.save();
    g.globalAlpha = a * 0.88;
    g.shadowColor = "rgba(255,248,240,0.95)";
    g.shadowBlur = 16 * zk;
    g.fillStyle = grad;
    g.fill(w.path);
    g.restore();
    // A few cloud tufts along the back keep it made of cloud.
    [0.18, 0.3, 0.42, 0.55].forEach((s, i) => {
      const p = w.spine[Math.round(28 * s)];
      g.globalAlpha = a * 0.7;
      drawAt(g, puff, p.x + p.ux * p.w * 0.55, p.y + p.uy * p.w * 0.55, p.w * 1.5, p.w * 1.1);
    });
    g.globalAlpha = a;
    g.strokeStyle = "rgba(74,95,98,0.28)";
    g.lineWidth = 1;
    g.stroke(w.path);
    // Throat grooves, mouth line, eye.
    g.strokeStyle = "rgba(190,140,140,0.35)";
    w.grooves.forEach(([p, q, r]) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.quadraticCurveTo(q[0], q[1], r[0], r[1]);
      g.stroke();
    });
    g.strokeStyle = "rgba(74,95,98,0.5)";
    g.lineWidth = 1.3 * zk;
    g.beginPath();
    g.moveTo(...w.mouth[0]);
    g.quadraticCurveTo(...w.mouth[1], ...w.mouth[2]);
    g.stroke();
    g.fillStyle = "#3b4443";
    g.beginPath();
    g.arc(w.eye[0], w.eye[1], 2.6 * zk, 0, TAU);
    g.fill();
    // The spout: five puffs rise and open out, every 8 s.
    const k = wrap(f.t, 8);
    if (k < 2.2) {
      const q = k / 2.2;
      const [bx, by] = w.blow;
      for (let j = 0; j < 5; j++) {
        const s = (j - 2) / 2;
        g.globalAlpha = a * bell(q) * 0.9;
        drawAt(g, puff, bx + s * 26 * zk * easeOut(q), by - (10 + 60 * easeOut(q)) * zk + Math.abs(s) * 14 * zk * q, (14 + 10 * q) * zk, (12 + 8 * q) * zk);
      }
    }
    g.globalAlpha = 1;
  }

  // ---- P3 A skein of six cranes flying home, right to left, in a slow V;
  // their wings beat on a 1.8 s stroke a beat apart, and the lead drops back
  // every 10 s while the next bird takes the point.
  function drawCranes(g, f) {
    const y0 = sy(4.5, f) + Math.sin((f.t / 10) * TAU) * 10 * u - f.py * 8;
    if (!seen(y0, 140 * u)) return;
    const n = 6;
    const span = v.W + 520 * u;
    const lx = v.W + 160 * u - wrap(f.t * (v.W / 22) + span * 0.6, span) - f.px * 8;
    const lap = Math.floor(f.t / 10);
    const e = smooth(0.7, 1, frac(f.t / 10));
    const slot = (k) => {
      const r = Math.ceil(k / 2);
      return [r * 44 * u, (k % 2 ? 1 : -1) * r * 22 * u];
    };
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let b = 0; b < n; b++) {
      const [ax, ay] = slot(((b - lap) % n + n) % n);
      const [bx, by] = slot(((b - lap - 1) % n + n) % n);
      const x = lx + mix(ax, bx, e);
      const y = y0 + mix(ay, by, e) + Math.sin(f.t * 0.8 + b) * 3 * u;
      const flap = Math.sin(TAU * (f.t / 1.8) - b * 0.55);
      g.globalAlpha = f.enter * 0.9;
      drawCrane(g, x, y, 1.05 * u, flap);
    }
    g.globalAlpha = 1;
  }

  // One crane facing left: long neck forward, legs trailing behind.
  function drawCrane(g, x, y, k, flap) {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.strokeStyle = "#4a5f62";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(10, 1);
    g.lineTo(34, 3);
    g.stroke();
    g.strokeStyle = "#f6f3ec";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-8, -1);
    g.lineTo(-26, -3);
    g.stroke();
    g.fillStyle = "#f6f3ec";
    g.strokeStyle = "rgba(74,95,98,0.45)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.ellipse(0, 0, 12, 4.5, -0.05, 0, TAU);
    g.fill();
    g.stroke();
    g.beginPath();
    g.arc(-27, -3.5, 2.8, 0, TAU);
    g.fill();
    g.fillStyle = "#d65a4a";
    g.beginPath();
    g.arc(-27.5, -5.2, 1.2, 0, TAU);
    g.fill();
    g.strokeStyle = "#8a7a5a";
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(-29.5, -3);
    g.lineTo(-36, -2);
    g.stroke();
    // Wings: a broad sweep that rises and falls, with dark primaries.
    const tip = -flap * 22;
    [[1, 0.9], [-1, 0.55]].forEach(([side, shade]) => {
      g.fillStyle = shade > 0.8 ? "#fbf8f2" : "#e7e2d8";
      g.beginPath();
      g.moveTo(-6, -1);
      g.quadraticCurveTo(-2, tip * 0.6 - 4 * side, 10, tip * side * (side > 0 ? 1 : 0.6) - 2);
      g.quadraticCurveTo(8, -1, 6, 1);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(74,95,98,0.45)";
      g.lineWidth = 0.8;
      g.stroke();
      g.strokeStyle = "#3b4443";
      g.lineWidth = 2.2;
      g.beginPath();
      g.moveTo(6, tip * side * (side > 0 ? 1 : 0.6) * 0.75 - 1.5);
      g.lineTo(10, tip * side * (side > 0 ? 1 : 0.6) - 2);
      g.stroke();
    });
    g.restore();
  }

  // ---- Passes. The backdrop slides in underneath, nearest layer first.
  function back(g, f) {
    sunNow = sunPos(f);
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
    drawWhale(g, f);
    drawCranes(g, f);
    drawSeeds(g, f);
  }

  function front(g, f) {
    drawClouds(g, f, 0.6, 2);
  }

  resize(view);
  return { resize, objects, front, back };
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

