// Sunrise: a clear morning. At the top of the page the sun is just leaving
// the horizon; scrolling lets it climb through clouds, balloons, a kite,
// birds and paper planes until the sky is fully awake.
import {
  TAU,
  clamp,
  drawAt,
  fbm,
  glow,
  makeCanvas,
  mix,
  paintPixels,
  rng,
  smooth,
  sprite,
} from "./kit.js";

export function createScene(view, onAsset) {
  const haloWarm = glow("255,206,150", [[0, 0.95], [0.2, 0.6], [0.5, 0.2], [1, 0]]);
  const haloSoft = glow("255,247,228", [[0, 1], [0.3, 0.65], [1, 0]]);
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
  const balloons = [
    paintBalloon("#2b6a5b", "#f4ead8", "#8ec3b5"),
    paintBalloon("#e58f6a", "#fbe6cf", "#f3b98f"),
    paintBalloon("#5f86a8", "#f3efe6", "#a9c4d6"),
  ];
  const clouds = [];
  [11, 27, 43].forEach((seed, i) =>
    paintCloud(seed).then((c) => {
      clouds[i] = { img: c, born: null };
      onAsset();
    }),
  );

  let v = view;
  let field = [];
  let hills = [];

  function resize(next) {
    v = next;
    const r = rng(77);
    const count = v.desk ? 22 : 15;
    field = Array.from({ length: count }, (_, i) => {
      const depth = 0.35 + (i / count) * 0.75;
      return {
        x: r(),
        // Spread along the whole flight, seen at each cloud's own depth.
        y: mix(0.04, 0.8 + 5 * depth, (i * 0.618) % 1),
        depth,
        w: (v.desk ? 250 : 170) * (0.6 + depth * 0.9) * (0.8 + r() * 0.5),
        speed: 2 + depth * 6,
        kind: i % 3,
        flip: r() < 0.5 ? -1 : 1,
      };
    });
    hills = [
      ["#e0eaec", 0.2, 0.5, 5],
      ["#d9e5e6", 0.14, 0.7, 19],
      ["#d2e1df", 0.08, 1, 33],
    ].map(([color, base, depth, seed]) => ({
      depth,
      img: paintHill(color, base, seed),
    }));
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

  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.12;
  const seen = (y, r) => y > -r && y < v.H + r;

  function drawSun(g, f) {
    const R = v.desk ? clamp(v.H * 0.09, 58, 92) : clamp(v.W * 0.13, 44, 76);
    const x = v.gapX - f.px * 6;
    const y =
      mix(v.H * (v.desk ? 0.72 : 0.78), v.H * 0.2, smooth(0, 1, f.s)) +
      (1 - f.enter) * v.H * 0.3 -
      f.py * 6;
    const warm = 1 - smooth(0, 0.8, f.s);
    const big = Math.max(v.W, v.H);

    g.globalAlpha = f.enter;
    drawAt(g, disc, x, y, R * 2.14);

    // Thin halo rings: the morning echo of the orbits in the midnight sky.
    g.lineWidth = 1;
    [1.75, 2.6, 3.7].forEach((k, i) => {
      const breathe = 1 + Math.sin(f.t * 0.35 - i * 0.9) * 0.02;
      g.globalAlpha = f.enter * (0.75 - i * 0.2);
      g.strokeStyle = "#e9ab7c";
      g.beginPath();
      g.arc(x, y, R * k * breathe, 0, TAU);
      g.stroke();
      const a = f.t * (0.12 - i * 0.03) + i * 2.2;
      g.fillStyle = i === 1 ? "#2b6a5b" : "#e08e5e";
      g.beginPath();
      g.arc(x + Math.cos(a) * R * k * breathe, y + Math.sin(a) * R * k * breathe, 2.4, 0, TAU);
      g.fill();
    });
    g.globalAlpha = f.enter * 0.5;
    drawAt(g, rays, x, y, big * 0.95, big * 0.95, f.t * 0.012);
    g.globalAlpha = f.enter * 0.35;
    drawAt(g, rays, x, y, big * 0.75, big * 0.75, -f.t * 0.017 + 1);
    g.globalAlpha = f.enter * 0.8;
    drawAt(g, haloSoft, x, y, R * 8);
    g.globalAlpha = f.enter * (0.35 + 0.45 * warm);
    drawAt(g, haloWarm, x, y, big * 1.25, big * 0.8);
    g.globalAlpha = 1;
  }

  function drawClouds(g, f, from, to) {
    field.forEach((c) => {
      if (c.depth < from || c.depth >= to) return;
      const it = clouds[c.kind];
      if (!it) return;
      if (it.born === null) it.born = f.t;
      const h = c.w * 0.46;
      const y = (c.y - f.cam * c.depth) * v.H - f.py * 14 * c.depth;
      if (!seen(y, h)) return;
      const span = v.W + c.w * 2;
      const x = ((c.x * span + f.t * c.speed) % span) - c.w - f.px * 14 * c.depth;
      g.globalAlpha =
        f.enter * (0.55 + 0.4 * c.depth) * (f.still ? 1 : clamp((f.t - it.born) / 1.5));
      g.save();
      g.translate(x, y);
      g.scale(c.flip, 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);
      g.restore();
    });
    g.globalAlpha = 1;
  }

  function drawHills(g, f) {
    const h = v.H * 0.36;
    [...hills].reverse().forEach((l) => {
      const y = v.H - h + f.cam * v.H * 0.35 * l.depth + (1 - f.enter) * h * 0.5;
      if (y > v.H) return;
      g.globalAlpha = f.enter;
      g.drawImage(l.img, -30 - f.px * 10 * l.depth, y, v.W + 60, h + 2);
    });
    g.globalAlpha = 1;
  }

  function drawBalloons(g, f) {
    const edge = v.right + Math.max((v.W - v.right) / 2, 30);
    const left = v.desk ? Math.max(v.left / 2, 26) : 34;
    const x = v.desk ? [edge, v.gapX, left, edge, v.gapX] : [v.W - 46, 40, v.W - 60, 44, v.W - 50];
    [
      [0.3, 1, 0],
      [1.35, 0.9, 1],
      [2.15, 0.75, 2],
      [3.1, 1.05, 1],
      [5.45, 0.9, 0],
    ].forEach(([wy, size, kind], i) => {
      const s = (v.desk ? 118 : 74) * size;
      const y = sy(wy, f) + Math.sin(f.t * 0.32 + i * 2) * 14 - f.py * 14 * size;
      if (!seen(y, s)) return;
      g.globalAlpha = f.enter;
      drawAt(
        g,
        balloons[kind],
        x[i] + Math.sin(f.t * 0.17 + i) * 12 - f.px * 14 * size,
        y,
        s * 0.72,
        s,
        Math.sin(f.t * 0.4 + i) * 0.035,
      );
    });
    g.globalAlpha = 1;
  }

  function drawKite(g, f) {
    const ay = sy(4.25, f);
    if (!seen(ay, 320)) return;
    const s = v.desk ? 1 : 0.7;
    const x = (v.desk ? v.gapX : v.W - 70) + Math.sin(f.t * 0.6) * 20 - f.px * 14;
    const y = ay + Math.sin(f.t * 0.9) * 14 - f.py * 14;
    const lean = 0.35 + Math.sin(f.t * 0.8) * 0.14;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.strokeStyle = "rgba(59,68,67,0.4)";
    g.lineWidth = 0.9;
    g.beginPath();
    g.moveTo(0, 6);
    g.quadraticCurveTo(-30 + Math.sin(f.t) * 8, 150, -110, 250);
    g.stroke();
    g.rotate(lean);
    g.strokeStyle = "#e08e5e";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(0, 36);
    for (let i = 1; i <= 16; i++)
      g.lineTo(Math.sin(f.t * 3 - i * 0.55) * i * 0.75, 36 + i * 5);
    g.stroke();
    [
      ["#2b6a5b", -24, -34],
      ["#8ec3b5", 24, -34],
      ["#f3b98f", -24, 36],
      ["#e08e5e", 24, 36],
    ].forEach(([color, kx, ky]) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, -6);
      g.lineTo(kx, -6);
      g.lineTo(0, ky);
      g.fill();
    });
    g.restore();
  }

  // ---- Visitors: short events on their own timers.
  const visits = {
    birds: { next: 1.5, start: -1, len: 30 },
    plane: { next: 6, start: -1, len: 15 },
  };

  function visit(name, f, wait) {
    const e = visits[name];
    if (e.start < 0 && f.t > e.next) {
      e.start = f.t;
      e.seed = Math.random();
    }
    if (e.start < 0) return null;
    const k = (f.t - e.start) / e.len;
    if (k < 1) return { k, seed: e.seed };
    e.start = -1;
    e.next = f.t + mix(wait[0], wait[1], Math.random());
    return null;
  }

  function drawBirds(g, f, k, seed) {
    const s = v.desk ? 1 : 0.75;
    const x0 = mix(-160, v.W + 160, k);
    const y0 = v.H * (0.14 + seed * 0.22) + Math.sin(k * 7) * 26;
    g.strokeStyle = "#4a5f62";
    g.lineCap = "round";
    g.lineJoin = "round";
    for (let i = 0; i < 9; i++) {
      const row = (i + 1) >> 1;
      const x = x0 - row * 23 * s + Math.sin(f.t * 0.7 + i) * 4;
      const y = y0 + (i % 2 ? 1 : -1) * row * 12 * s + Math.sin(f.t * 0.9 + i * 2) * 4;
      // Flaps, then glides for a moment.
      const rest = smooth(0.2, 0.8, Math.sin(f.t * 0.6 + i * 0.8) * 0.5 + 0.5);
      const flap = mix(Math.sin(f.t * 7.5 + i * 1.3), 0.35, rest * 0.8);
      const w = (9 - row * 0.5) * s;
      g.lineWidth = 1.7 * s;
      g.beginPath();
      g.moveTo(x - w, y - flap * 5 * s);
      g.quadraticCurveTo(x - w * 0.45, y - 3.5 * s - flap * 3 * s, x, y);
      g.quadraticCurveTo(x + w * 0.45, y - 3.5 * s - flap * 3 * s, x + w, y - flap * 5 * s);
      g.stroke();
    }
  }

  // One loop in the middle of a long, lazy glide.
  function planeAt(k, seed) {
    const loop = smooth(0.4, 0.62, k) * TAU;
    const r = v.desk ? 62 : 40;
    return [
      mix(-90, v.W + 90, k) + Math.sin(loop) * r,
      v.H * (0.5 - seed * 0.2) -
        Math.sin(k * 5) * v.H * 0.07 -
        (1 - Math.cos(loop)) * r,
    ];
  }

  function drawPlane(g, k, seed) {
    const [x, y] = planeAt(k, seed);
    const [bx, by] = planeAt(k - 0.004, seed);
    const s = v.desk ? 1 : 0.75;
    g.fillStyle = "#2b6a5b";
    for (let i = 2; i < 30; i++) {
      const [tx, ty] = planeAt(k - i * 0.0075, seed);
      g.globalAlpha = 0.5 * (1 - i / 30);
      g.fillRect(tx - 1, ty - 1, 2, 2);
    }
    g.globalAlpha = 1;
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - by, x - bx));
    g.scale(s, s);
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
  }

  function back(g, f) {
    drawHills(g, f);
    drawClouds(g, f, 0, 0.6);
    drawSun(g, f);
  }

  const front = (g, f) => drawClouds(g, f, 0.6, 2);

  function objects(g, f) {
    drawBalloons(g, f);
    drawKite(g, f);
    if (f.still) drawBirds(g, f, 0.52, 0.3);
    else {
      const b = visit("birds", f, [8, 20]);
      if (b) drawBirds(g, f, b.k, b.seed);
      const p = visit("plane", f, [14, 28]);
      if (p) drawPlane(g, p.k, p.seed);
    }
  }

  resize(view);
  return { resize, objects, front, back };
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

// White crowns, peach undersides lit by the low sun.
function paintCloud(seed) {
  const w = 320;
  const h = 148;
  const r = rng(seed);
  const puffs = Array.from({ length: 9 }, (_, i) => {
    const t = (i + 0.5) / 9;
    const size = (0.16 + 0.2 * Math.sin(t * Math.PI)) * (0.75 + r() * 0.5);
    return [0.14 + t * 0.72, 0.68 - size * 0.85, size];
  });
  return paintPixels(w, h, (px, py) => {
    const x = px / w;
    const y = py / h;
    let d = 0;
    puffs.forEach(([cx, cy, s]) => {
      const q = Math.hypot((x - cx) * 2.16, y - cy) / (s * 1.35);
      d = Math.max(d, 1 - q);
    });
    const n = fbm(px / 34 + seed, py / 26, 0.5, 5);
    const body = d * 1.5 + (n - 0.5) * 1.15;
    const a =
      smooth(0.08, 0.6, body) *
      (1 - smooth(0.62, 0.86, y + (n - 0.5) * 0.2)) *
      smooth(0, 0.08, x) *
      smooth(0, 0.08, 1 - x) *
      smooth(0, 0.08, y);
    const shade = smooth(0.3, 0.8, y + (0.5 - n) * 0.45);
    return [mix(255, 250, shade), mix(255, 222, shade), mix(255, 204, shade), a * 245];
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
