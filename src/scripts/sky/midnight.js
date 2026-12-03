// Midnight: a flight through space. Scrolling moves the camera past a ringed
// giant, a small solar system, an asteroid belt, a black hole, a living world
// and an ice planet, and ends above the limb of a planet before dawn.
import {
  TAU,
  clamp,
  drawAt,
  easeOut,
  fbm,
  glow,
  makeCanvas,
  makePlanet,
  mix,
  noise,
  paintPixels,
  ramp,
  rng,
  rows,
  smooth,
  sprite,
} from "./kit.js";

const IVORY = "236,233,226";
const TEAL = "142,195,181";

export function createScene(view, onAsset) {
  const rand = rng(20261203);
  const assets = {};
  const detail = view.desk ? 1 : 0.6;
  // Textures are only painted once the camera comes near their place.
  const plans = [];
  const add = (name, at, make) => plans.push({ name, at, make });
  const prepare = (cam) =>
    plans.forEach((p) => {
      if (p.started) return;
      if (p.at !== null && Math.abs(p.at - cam - 0.5) > 1.7) return;
      p.started = true;
      p.make().then((a) => {
        assets[p.name] = { a, born: null };
        onAsset();
      });
    });
  // Assets finish at different times; each one fades in when it is ready.
  const use = (name, f) => {
    const it = assets[name];
    if (!it) return null;
    if (it.born === null) it.born = f.t;
    const k = f.still ? 1 : clamp((f.t - it.born) / 1.2);
    return { a: it.a, k };
  };

  const softStar = glow(IVORY, [[0, 1], [0.12, 0.55], [0.35, 0.1], [1, 0]]);
  const sunGlow = glow("255,214,160", [[0, 1], [0.16, 0.6], [0.4, 0.14], [1, 0]]);
  const tealGlow = glow(TEAL, [[0, 0.9], [0.3, 0.3], [1, 0]]);
  const balls = [
    ["#e8c9a0", "#6b4a35"],
    ["#a9d8ca", "#24564e"],
    ["#9fb2e6", "#2d3a6b"],
    ["#e6ded0", "#5a5348"],
  ].map(([lit, dark]) =>
    sprite(24, 24, (g) => {
      const grad = g.createRadialGradient(5, 12, 1, 9, 12, 16);
      grad.addColorStop(0, lit);
      grad.addColorStop(0.55, dark);
      grad.addColorStop(1, "#0a0d14");
      g.fillStyle = grad;
      g.beginPath();
      g.arc(12, 12, 11, 0, TAU);
      g.fill();
    }),
  );
  const ufo = paintUfo();
  const rocks = Array.from({ length: 5 }, () => paintRock(rand));

  add("nebula", null, paintNebula);
  add(
    "giant",
    0.24,
    () => makePlanet({
      tw: 384 * detail,
      size: Math.round(300 * detail),
      tilt: -0.38,
      rim: [150, 190, 210],
      surface: (x, y, z) => {
        const wob = fbm(x * 2.4, y * 5, z * 2.4, 3) - 0.5;
        const band = 0.5 + 0.5 * Math.sin((y + wob * 0.16) * 19);
        const fine = fbm(x * 3, y * 22, z * 3, 3);
        return ramp(
          [
            [0, [84, 98, 128]],
            [0.4, [140, 150, 160]],
            [0.7, [206, 190, 164]],
            [1, [232, 216, 188]],
          ],
          band * 0.65 + fine * 0.4,
        );
      },
    }),
  );
  add("hole", 2.55, () => paintHole(detail));
  add(
    "world",
    3.4,
    () => makePlanet({
      tw: 384 * detail,
      size: Math.round(260 * detail),
      tilt: 0.4,
      rim: [120, 200, 235],
      surface: (x, y, z) => {
        const h = fbm(x * 1.9 + 4, y * 1.9, z * 1.9, 5);
        const cloud = smooth(0.52, 0.7, fbm(x * 2.6, y * 4.2 + 9, z * 2.6, 4));
        const ice = smooth(0.8, 0.92, Math.abs(y) + (h - 0.5) * 0.3);
        const land = ramp(
          [
            [0, [20, 58, 92]],
            [0.49, [32, 96, 124]],
            [0.52, [74, 112, 92]],
            [0.6, [104, 112, 88]],
            [0.75, [150, 140, 122]],
          ],
          h,
        );
        const white = Math.max(cloud * 0.85, ice);
        return land.map((c) => mix(c, 236, white));
      },
    }),
  );
  add(
    "ice",
    4.35,
    () => makePlanet({
      tw: 384 * detail,
      size: Math.round(160 * detail),
      tilt: 0.2,
      rim: [190, 180, 240],
      surface: (x, y, z) => {
        const n = fbm(x * 2, y * 2, z * 2, 5);
        const crack = 1 - smooth(0, 0.05, Math.abs(fbm(x * 3 + 7, y * 3, z * 3, 3) - 0.5));
        return ramp(
          [
            [0.2, [84, 80, 132]],
            [0.5, [138, 140, 186]],
            [0.8, [206, 210, 232]],
          ],
          n + crack * 0.18,
        );
      },
    }),
  );

  let v = view;
  let starLayers = [];
  let blinkers = [];
  let belt = [];
  let ring = null;
  let limb = null;

  function resize(next) {
    v = next;
    const area = v.W * v.H;
    const r = rng(41);
    starLayers = [
      { n: area / 5200, size: [0.35, 0.7], a: [0.2, 0.5], depth: 0.1, sway: 3 },
      { n: area / 13000, size: [0.6, 1], a: [0.35, 0.7], depth: 0.2, sway: 7 },
      { n: area / 60000, size: [1, 1.5], a: [0.6, 0.9], depth: 0.34, sway: 12 },
    ].map((spec) => ({ ...spec, img: paintStars(r, spec) }));
    blinkers = Array.from({ length: v.desk ? 26 : 12 }, () => ({
      x: r() * v.W,
      y: r() * v.H,
      r: 3 + r() * 5,
      p: r() * TAU,
      w: 0.5 + r() * 1.1,
    }));
    belt = Array.from({ length: v.desk ? 46 : 22 }, () => ({
      a: r() * TAU,
      d: 0.86 + r() * 0.3,
      s: 3 + r() * r() * 11,
      w: (0.02 + r() * 0.015) * 1.2,
      spin: (r() - 0.5) * 0.6,
      img: rocks[(r() * rocks.length) | 0],
    }));
    ring = paintRing();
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
    return c;
  }

  function paintRing() {
    return sprite(300, 300, (g) => {
      g.translate(150, 150);
      for (let r = 84; r < 147; r += 0.7) {
        const t = (r - 84) / 63;
        const gap = 1 - 0.85 * Math.exp(-Math.pow((t - 0.62) / 0.035, 2));
        const a = noise(t * 26, 3) * 0.75 * smooth(0, 0.12, t) * (1 - smooth(0.88, 1, t)) * gap;
        g.strokeStyle = `rgba(${mix(214, 176, t) | 0},${mix(198, 186, t) | 0},${mix(172, 196, t) | 0},${a.toFixed(3)})`;
        g.lineWidth = 0.9;
        g.beginPath();
        g.arc(0, 0, r, 0, TAU);
        g.stroke();
      }
    });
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
    // City lights on the night side.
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

  // World position (in viewport heights) to screen y.
  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.1;
  const seen = (y, r) => y > -r && y < v.H + r;

  function drawStars(g, f) {
    g.globalAlpha = f.enter;
    starLayers.forEach((l) => {
      const y = -(((f.cam * l.depth * v.H + f.t * l.depth * 1.5) % v.H) + v.H) % v.H;
      const x = -f.px * l.sway;
      const oy = -f.py * l.sway;
      g.drawImage(l.img, x, y + oy, v.W, v.H);
      g.drawImage(l.img, x, y + oy + v.H, v.W, v.H);
    });
    blinkers.forEach((b) => {
      const k = 0.5 + 0.5 * Math.sin(f.t * b.w + b.p);
      const y = (((b.y - f.cam * 0.3 * v.H) % v.H) + v.H) % v.H;
      g.globalAlpha = f.enter * (0.12 + 0.78 * k * k);
      drawAt(g, softStar, b.x - f.px * 10, y - f.py * 10, b.r * (1.6 + k));
    });
    g.globalAlpha = 1;
  }

  function drawNebula(g, f) {
    const n = use("nebula", f);
    if (!n) return;
    const w = Math.max(v.W * 1.25, v.H * 1.5);
    const h = v.H * 1.9;
    const drift = Math.sin(f.t * 0.02) * v.W * 0.03;
    g.globalAlpha = n.k * f.enter;
    g.drawImage(
      n.a,
      (v.W - w) / 2 + drift - f.px * 5,
      -v.H * 0.1 - (f.s * v.H * 0.75) - f.py * 5,
      w,
      h,
    );
    g.globalAlpha = 1;
  }

  function drawGiant(g, f) {
    const p = use("giant", f);
    const r = v.desk ? clamp(v.H * 0.15, 90, 150) : clamp(v.W * 0.17, 56, 110);
    const x = v.desk ? Math.max(v.right + r * 0.75, v.W - r * 1.15) : v.W - r * 0.75;
    const y = sy(v.desk ? 0.24 : 0.17, f);
    if (!p || !seen(y, r * 2.4)) return;
    const cx = x - f.px * 16;
    const cy = y - f.py * 16 + Math.sin(f.t * 0.2) * 4;
    if (!f.hold) p.a.turn(f.t, 90);
    g.globalAlpha = p.k * f.enter;
    const half = (front) => {
      g.save();
      g.translate(cx, cy);
      g.rotate(-0.38);
      g.beginPath();
      g.rect(-r * 3, front ? 0 : -r * 3, r * 6, r * 3);
      g.clip();
      g.scale(1, 0.27);
      g.drawImage(ring, -r * 2.3, -r * 2.3, r * 4.6, r * 4.6);
      g.restore();
    };
    half(false);
    drawAt(g, p.a.canvas, cx, cy, r * 2);
    half(true);
    // A moon that passes in front and behind.
    const a = f.t * 0.16 + 0.6;
    const mx = Math.cos(a) * r * 2.75;
    const my = Math.sin(a) * r * 0.5;
    const hidden = Math.sin(a) < 0 && Math.abs(mx) < r;
    if (!hidden) drawAt(g, balls[3], cx + mx * 0.93 + my * 0.37, cy - mx * 0.37 + my * 0.93, r * 0.17);
    g.globalAlpha = 1;
  }

  function drawOrrery(g, f) {
    const R = v.desk ? clamp(v.W * 0.16, 170, 250) : clamp(v.W * 0.46, 150, 260);
    const x = v.gapX - f.px * 11;
    const y = sy(v.desk ? 0.7 : 0.95, f) - f.py * 11;
    if (!seen(y, R)) return;
    const flat = 0.34;
    const tilt = -0.3;
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    g.globalAlpha = f.enter;
    const bodies = [0.3, 0.5, 0.74, 1].map((k, i) => {
      const rx = R * k * mix(0.5, 1, f.enter);
      const a = f.t * (0.42 / Math.pow(k * 3, 1.5)) * 2.4 + i * 2.1 + 0.8;
      g.strokeStyle = `rgba(${IVORY},0.17)`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(0, 0, rx, rx * flat, 0, 0, TAU);
      g.stroke();
      // The stretch of orbit just travelled glows.
      for (let s = 0; s < 6; s++) {
        g.strokeStyle = `rgba(${i === 1 ? TEAL : IVORY},${(0.42 * (1 - s / 6)).toFixed(3)})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(0, 0, rx, rx * flat, 0, a - (s + 1) * 0.12, a - s * 0.12);
        g.stroke();
      }
      return { x: Math.cos(a) * rx, y: Math.sin(a) * rx * flat, z: Math.sin(a), i };
    });
    const planet = (b) => {
      const size = [8, 13, 18, 11][b.i] * (1 + b.z * 0.16) * (R / 220);
      // Each planet shows its lit side to the sun.
      drawAt(g, balls[b.i], b.x, b.y, size, size, Math.atan2(-b.y, -b.x) + Math.PI);
    };
    bodies.filter((b) => b.z < 0).forEach(planet);
    const pulse = 1 + Math.sin(f.t * 0.9) * 0.04;
    drawAt(g, sunGlow, 0, 0, R * 0.78 * pulse);
    g.fillStyle = "#fff0d6";
    g.beginPath();
    g.arc(0, 0, R * 0.052, 0, TAU);
    g.fill();
    bodies.filter((b) => b.z >= 0).forEach(planet);
    g.restore();
    g.globalAlpha = 1;
  }

  function drawBelt(g, f) {
    const y = sy(1.75, f);
    const rx = Math.max(v.W * 0.62, 420);
    if (!seen(y, v.H * 0.4)) return;
    g.globalAlpha = 0.85 * f.enter;
    belt.forEach((b) => {
      const a = b.a + f.t * b.w;
      const ex = Math.cos(a) * rx * b.d;
      const ey = Math.sin(a) * rx * 0.2 * b.d;
      const near = 1 + Math.sin(a) * 0.4;
      drawAt(
        g,
        b.img,
        v.W * 0.5 + ex * 0.97 + ey * 0.25 - f.px * 10 * near,
        y - ex * 0.25 + ey * 0.97 - f.py * 10 * near,
        b.s * near,
        b.s * near,
        f.t * b.spin + b.a,
      );
    });
    g.globalAlpha = 1;
  }

  function drawHole(g, f) {
    const h = use("hole", f);
    const w = v.desk ? clamp(v.W * 0.3, 340, 520) : clamp(v.W * 0.92, 280, 480);
    const y = sy(2.55, f);
    if (!h || !seen(y, w * 0.5)) return;
    if (!f.hold) h.a.turn(f.t);
    g.globalAlpha = h.k * f.enter;
    drawAt(g, h.a.canvas, v.gapX - f.px * 13, y - f.py * 13, w, w * 0.6, -0.24);
    g.globalAlpha = 1;
  }

  function drawWorld(g, f) {
    const p = use("world", f);
    const r = v.desk ? clamp(v.H * 0.15, 90, 150) : clamp(v.W * 0.2, 64, 120);
    const x = v.desk ? Math.max(v.right + r * 0.75, v.W - r * 1.1) : v.W - r * 0.8;
    const y = sy(3.4, f);
    if (!p || !seen(y, r * 2)) return;
    const cx = x - f.px * 16;
    const cy = y - f.py * 16;
    if (!f.hold) p.a.turn(f.t, 70);
    g.globalAlpha = 0.5 * p.k;
    drawAt(g, tealGlow, cx - r * 0.12, cy - r * 0.1, r * 3.1);
    g.globalAlpha = p.k;
    drawAt(g, p.a.canvas, cx, cy, r * 2);
    // A satellite on a low orbit.
    const a = f.t * 0.35;
    if (Math.sin(a) > -0.15 || Math.abs(Math.cos(a)) > 0.8) {
      const ox = cx + Math.cos(a) * r * 1.35;
      const oy = cy + Math.sin(a) * r * 0.42 + Math.cos(a) * r * 0.3;
      g.save();
      g.translate(ox, oy);
      g.rotate(0.22);
      g.fillStyle = "#6f8fc9";
      g.fillRect(-8, -1.6, 5.5, 3.2);
      g.fillRect(2.5, -1.6, 5.5, 3.2);
      g.fillStyle = "#ece9e2";
      g.fillRect(-2, -2, 4, 4);
      g.restore();
    }
    g.globalAlpha = 1;
  }

  function drawIce(g, f) {
    const p = use("ice", f);
    const r = v.desk ? 62 : 40;
    const x = v.desk ? v.gapX : r * 1.1;
    const y = sy(4.35, f);
    if (!p || !seen(y, r * 3)) return;
    const cx = x - f.px * 12;
    const cy = y - f.py * 12;
    if (!f.hold) p.a.turn(f.t, 60);
    g.globalAlpha = p.k;
    const orbit = (from, to) => {
      g.strokeStyle = `rgba(${IVORY},0.22)`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(cx, cy, r * 2.1, r * 0.55, 0.35, from, to);
      g.stroke();
    };
    const a = f.t * 0.3;
    const c = Math.cos(a) * r * 2.1;
    const s = Math.sin(a) * r * 0.55;
    const moon = () =>
      drawAt(g, balls[1], cx + c * 0.94 - s * 0.34, cy + c * 0.34 + s * 0.94, 13);
    orbit(Math.PI, TAU);
    if (s < 0) moon();
    drawAt(g, p.a.canvas, cx, cy, r * 2);
    orbit(0, Math.PI);
    if (s >= 0) moon();
    g.globalAlpha = 1;
  }

  function drawLimb(g, f) {
    const y = sy(5.45, f);
    if (y > v.H) return;
    g.drawImage(limb, 0, y, v.W, v.H * 0.62);
  }

  // ---- Visitors: short events on their own timers.
  const visits = {
    ufo: { next: 5, start: -1, len: 15 },
    comet: { next: 14, start: -1, len: 11 },
    meteor: { next: 3, start: -1, len: 1 },
  };

  function visit(name, f, wait, begin) {
    const e = visits[name];
    if (e.start < 0 && f.t > e.next) {
      e.start = f.t;
      e.seed = Math.random();
      if (begin) begin(e);
    }
    if (e.start < 0) return null;
    const k = (f.t - e.start) / e.len;
    if (k >= 1) {
      e.start = -1;
      e.next = f.t + mix(wait[0], wait[1], Math.random());
      return null;
    }
    return { k, seed: e.seed, e };
  }

  function drawVisitors(g, f) {
    if (f.still) {
      drawUfo(g, v.gapX, v.H * 0.2, 0, 0, 12);
      return;
    }

    const m = visit("meteor", f, v.desk ? [4, 11] : [7, 15], (e) => {
      e.x = mix(0.25, 0.98, Math.random()) * v.W;
      e.y = mix(0, 0.45, Math.random()) * v.H;
      e.d = mix(220, 460, Math.random());
    });
    if (m) {
      const d = easeOut(m.k) * m.e.d;
      const tail = 130 * Math.sin(Math.PI * Math.min(m.k * 1.2, 1));
      streak(g, m.e.x - d * 0.84, m.e.y + d * 0.54, 0.84, -0.54, tail, 1.2, IVORY, Math.sin(Math.PI * m.k));
    }

    const c = visit("comet", f, [26, 48]);
    if (c) {
      const x = mix(-0.15, 1.2, c.k) * v.W;
      const y = v.H * (0.12 + c.seed * 0.3 + Math.pow(c.k - 0.4, 2) * 0.5);
      const a = smooth(0, 0.12, c.k) * (1 - smooth(0.88, 1, c.k));
      const size = v.desk ? 1 : 0.65;
      streak(g, x, y, -0.97, -0.1 - c.seed * 0.1, 260 * size, 9 * size, "255,226,186", a * 0.5);
      streak(g, x, y, -0.95, -0.26 - c.seed * 0.1, 330 * size, 5 * size, TEAL, a * 0.6);
      g.globalAlpha = a;
      drawAt(g, softStar, x, y, 38 * size);
      g.globalAlpha = 1;
    }

    const u = visit("ufo", f, [24, 46]);
    if (u) {
      // Glides in, hovers over the gap with its beam on, then darts away.
      const dir = u.seed < 0.5 ? 1 : -1;
      const from = dir > 0 ? -90 : v.W + 90;
      const to = dir > 0 ? v.W + 160 : -160;
      const inn = easeOut(u.k / 0.42);
      const out = Math.pow(clamp((u.k - 0.76) / 0.24), 3);
      const stay = v.desk ? v.gapX : v.W * 0.5;
      const x = mix(mix(from, stay, inn), to, out) + Math.sin(f.t * 1.1) * 8;
      const y = v.H * (0.2 + u.seed * 0.2) + Math.sin(f.t * 1.7) * 7 - out * v.H * 0.16;
      const lean = dir * (0.22 * (1 - inn) + out * 0.3) + Math.sin(f.t * 1.3) * 0.05;
      const beam = smooth(0.42, 0.5, u.k) * (1 - smooth(0.68, 0.75, u.k));
      drawUfo(g, x, y, lean, beam, f.t);
    }
  }

  function streak(g, x, y, dx, dy, len, width, rgb, alpha) {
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

  function drawUfo(g, x, y, lean, beam, t) {
    const s = v.desk ? 1 : 0.72;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.rotate(lean);
    if (beam > 0.01) {
      const grad = g.createLinearGradient(0, 6, 0, 150);
      grad.addColorStop(0, `rgba(${TEAL},${(0.5 * beam).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${TEAL},0)`);
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(-11, 7);
      g.lineTo(11, 7);
      g.lineTo(46, 150);
      g.lineTo(-46, 150);
      g.fill();
    }
    g.drawImage(ufo, -40, -26, 80, 44);
    for (let i = 0; i < 5; i++) {
      const on = 0.5 + 0.5 * Math.sin(t * 5 - i * 1.25);
      g.globalAlpha = 0.25 + 0.75 * on;
      drawAt(g, i % 2 ? sunGlow : tealGlow, (i - 2) * 12, 5 - Math.abs(i - 2) * 1.5, 9);
    }
    g.restore();
  }

  function back(g, f) {
    prepare(f.cam);
    g.globalAlpha = f.enter;
    drawLimb(g, f);
    drawStars(g, f);
    drawNebula(g, f);
  }

  function objects(g, f) {
    drawOrrery(g, f);
    drawGiant(g, f);
    drawBelt(g, f);
    drawHole(g, f);
    drawWorld(g, f);
    drawIce(g, f);
    drawVisitors(g, f);
  }

  resize(view);
  return { resize, objects, back };
}

function paintNebula() {
  const w = 300;
  const h = 300;
  return paintPixels(w, h, (px, py) => {
    const x = px / 70;
    const y = py / 70;
    const wx = fbm(x + 3, y + 8, 0.5, 3);
    const wy = fbm(x + 11, y + 2, 0.5, 3);
    const d = fbm(x + wx * 2.6, y + wy * 2.6, 0.5, 5);
    const tone = fbm(x * 0.6 + 20, y * 0.6 + 5, 0.5, 2);
    const edge =
      smooth(0, 0.16, px / w) *
      smooth(0, 0.16, 1 - px / w) *
      smooth(0, 0.12, py / h) *
      smooth(0, 0.12, 1 - py / h);
    const c = ramp(
      [
        [0.3, [64, 150, 142]],
        [0.48, [72, 92, 178]],
        [0.62, [142, 92, 164]],
        [0.75, [206, 130, 120]],
      ],
      tone + (d - 0.5) * 0.5,
    );
    const a = Math.pow(smooth(0.44, 0.82, d), 1.3) * 0.36 * edge;
    return [c[0], c[1], c[2], a * 255];
  });
}

// Black hole: the disk crosses in front of the shadow, and the light of its
// far side bends over and under it. Positions are solved once; each repaint
// only slides the disk texture around, faster near the centre.
async function paintHole(detail) {
  const w = Math.round(340 * detail);
  const h = Math.round(204 * detail);
  const AN = 256;
  const RN = 24;
  const tex = new Float32Array(AN * RN);
  await rows(RN, (r) => {
    for (let a = 0; a < AN; a++) {
      const t = (a / AN) * TAU;
      tex[r * AN + a] = 0.3 + 1.15 * smooth(0.25, 0.8, fbm(Math.cos(t) * 2.2 + 9, Math.sin(t) * 2.2 + 9, r * 0.75, 4));
    }
  });

  const n = w * h;
  const L = [0, 1].map(() => ({
    a: new Float32Array(n),
    r: new Uint8Array(n),
    w: new Float32Array(n),
  }));
  const solid = new Float32Array(n);
  const photon = new Float32Array(n);
  const IN = 1.6;
  const OUT = 4.1;
  const put = (l, k, ang, rad, weight) => {
    const t = clamp((rad - IN) / (OUT - IN));
    l.a[k] = (ang / TAU) * AN + AN;
    l.r[k] = t * (RN - 1);
    l.w[k] = weight * smooth(0, 0.07, t) * Math.pow(1 - t, 1.5);
  };

  await rows(h, (py) => {
    for (let px = 0; px < w; px++) {
      const k = py * w + px;
      const x = ((px + 0.5) / w - 0.5) * 8.6;
      const y = ((py + 0.5) / h - 0.5) * 5.16;
      const r = Math.hypot(x, y);
      const doppler = 1 - 0.5 * clamp(x / 2.6, -1, 1);
      const flat = y / 0.17;
      const rd = Math.hypot(x, flat);
      solid[k] = 1 - smooth(0.97, 1.03, r);
      if (y > 0 || r > 1) put(L[0], k, Math.atan2(flat, x), rd, 1.5 * doppler);
      if (y > 0 && rd > IN && rd < OUT) solid[k] *= 0.4;
      if (r > 1) {
        const side = y < 0 ? 1 : 0.42;
        put(L[1], k, Math.atan2(y, x), IN + (r - 1.1) * 2.5, 0.95 * side * doppler * smooth(0.02, 0.5, Math.abs(y) / r + 0.1));
      }
      photon[k] = Math.exp(-Math.pow((r - 1.05) / 0.035, 2)) * 0.8 * doppler;
    }
  });

  // Only the pixels that can ever show something are visited again.
  const lit = [];
  for (let k = 0; k < n; k++)
    if (solid[k] + photon[k] + L[0].w[k] + L[1].w[k] > 0.004) lit.push(k);
  const todo = Uint32Array.from(lit);

  const canvas = makeCanvas(w, h);
  const g = canvas.getContext("2d");
  const img = g.createImageData(w, h);
  const heat = Array.from({ length: RN }, (_, r) =>
    ramp(
      [
        [0, [255, 240, 214]],
        [0.25, [255, 206, 140]],
        [0.6, [226, 134, 76]],
        [1, [130, 66, 62]],
      ],
      r / (RN - 1),
    ),
  );
  const speed = Array.from({ length: RN }, (_, r) => 26 / Math.pow(1 + r / 9, 1.5));
  const shift = new Float32Array(RN);

  const render = (t) => {
    for (let r = 0; r < RN; r++) shift[r] = AN * 1000 - ((t * speed[r]) % AN);
    const px = img.data;
    for (let j = 0; j < todo.length; j++) {
      const k = todo[j];
      const p = k * 4;
      let R = photon[k] * 255;
      let G = photon[k] * 232;
      let B = photon[k] * 200;
      for (let q = 0; q < 2; q++) {
        const l = L[q];
        if (l.w[k] < 0.004) continue;
        const r = l.r[k];
        const u = l.a[k] + shift[r];
        const i = u | 0;
        const fu = u - i;
        const m =
          l.w[k] *
          (tex[r * AN + (i & 255)] * (1 - fu) + tex[r * AN + ((i + 1) & 255)] * fu);
        R += heat[r][0] * m;
        G += heat[r][1] * m;
        B += heat[r][2] * m;
      }
      const top = Math.max(R, G, B);
      const glowA = Math.min(1, top / 255);
      const a = Math.max(glowA, solid[k]);
      if (a < 0.004) {
        px[p + 3] = 0;
        continue;
      }
      px[p] = R / a;
      px[p + 1] = G / a;
      px[p + 2] = B / a;
      px[p + 3] = a * 255;
    }
    g.putImageData(img, 0, 0);
  };
  render(0);

  let last = -1;
  return {
    canvas,
    turn(t) {
      if (Math.abs(t - last) < 0.06) return;
      last = t;
      render(t);
    },
  };
}

function paintUfo() {
  return sprite(80, 44, (g) => {
    const dome = g.createRadialGradient(36, 12, 1, 40, 18, 18);
    dome.addColorStop(0, "rgba(220,250,242,0.95)");
    dome.addColorStop(1, "rgba(86,150,142,0.55)");
    g.fillStyle = dome;
    g.beginPath();
    g.ellipse(40, 20, 15, 16, 0, Math.PI, TAU);
    g.fill();
    const hull = g.createLinearGradient(0, 16, 0, 38);
    hull.addColorStop(0, "#c9d3d8");
    hull.addColorStop(0.45, "#7c8b98");
    hull.addColorStop(1, "#252d3b");
    g.fillStyle = hull;
    g.beginPath();
    g.ellipse(40, 26, 37, 9, 0, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.5)";
    g.beginPath();
    g.ellipse(34, 20.6, 22, 1.5, 0, 0, TAU);
    g.fill();
  });
}

function paintRock(rand) {
  return sprite(20, 20, (g) => {
    const grad = g.createLinearGradient(3, 3, 16, 17);
    grad.addColorStop(0, "#a9a59b");
    grad.addColorStop(0.5, "#575a60");
    grad.addColorStop(1, "#171b24");
    g.fillStyle = grad;
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const r = 6 + rand() * 3.4;
      g.lineTo(10 + Math.cos(a) * r, 10 + Math.sin(a) * r * 0.8);
    }
    g.fill();
  });
}
