// Sunrise: a clear morning. At the top of the page the sun is just leaving
// the horizon; scrolling lets it climb through clouds, balloons, a kite,
// birds and paper planes until the sky is fully awake. Below, three hills
// carry windmills, a little train, an observatory, a cottage and a lake.
//
// Every motion is a pure function of the scene clock (see the helpers in
// math.js), so each loop runs on without a reset or a visible jump. Screen
// visitors keep to their own height bands and share timetables where their
// paths would cross, so they never collide.
import {
  TAU,
  bell,
  breathe,
  clamp,
  cycle,
  drawAt,
  edges,
  fbm,
  glow,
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
// Objects are hand-drawn SVG files, rasterised once when first needed.
import biplaneUrl from "../../assets/sky/biplane.svg?url";
import boatUrl from "../../assets/sky/boat.svg?url";
import cottageUrl from "../../assets/sky/cottage.svg?url";
import observatoryUrl from "../../assets/sky/observatory.svg?url";
import towerUrl from "../../assets/sky/radio-tower.svg?url";
import trainCarUrl from "../../assets/sky/train-car.svg?url";
import trainLocoUrl from "../../assets/sky/train-loco.svg?url";
import islandUrl from "../../assets/sky/island.svg?url";
import gliderUrl from "../../assets/sky/paraglider.svg?url";
import weatherUrl from "../../assets/sky/weather-balloon.svg?url";
import whaleTailUrl from "../../assets/sky/whale-cloud-tail.svg?url";
import whaleUrl from "../../assets/sky/whale-cloud.svg?url";
import bladesUrl from "../../assets/sky/windmill-blades.svg?url";
import windmillUrl from "../../assets/sky/windmill.svg?url";
import zeppelinUrl from "../../assets/sky/zeppelin.svg?url";

const INK = "#4a5f62";

export function createScene(view, onAsset) {
  const haloWarm = glow("255,206,150", [[0, 0.95], [0.2, 0.6], [0.5, 0.2], [1, 0]]);
  const haloSoft = glow("255,247,228", [[0, 1], [0.3, 0.65], [1, 0]]);
  const mote = glow("255,222,160", [[0, 1], [0.25, 0.55], [1, 0]]);
  const smoke = glow("214,206,198", [[0, 0.9], [0.4, 0.45], [1, 0]]);
  const flare = glow("255,170,90", [[0, 1], [0.3, 0.55], [1, 0]]);
  const spark = glow("255,255,250", [[0, 1], [0.15, 0.8], [0.4, 0.2], [1, 0]]);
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
  const balloons = [
    paintBalloon("#2b6a5b", "#f4ead8", "#8ec3b5"),
    paintBalloon("#e58f6a", "#fbe6cf", "#f3b98f"),
    paintBalloon("#5f86a8", "#f3efe6", "#a9c4d6"),
  ];
  // Cloud shapes are prebuilt textures (textures.js).
  const clouds = [];
  [0, 1, 2].forEach((i) =>
    texture(`cloud-${i}`).then((img) => {
      clouds[i] = { img, born: null };
      onAsset();
    }, () => {}),
  );

  const art = store(onAsset);
  art.load("zeppelin", () => svgSprite(zeppelinUrl, 260, 110));
  art.load("windmill", () =>
    Promise.all([svgSprite(windmillUrl, 70, 130), svgSprite(bladesUrl, 140, 140)]),
  );
  art.load("island", () => svgSprite(islandUrl, 220, 200));
  art.load("whale", () =>
    Promise.all([svgSprite(whaleUrl, 320, 140), svgSprite(whaleTailUrl, 90, 100)]),
  );
  art.load("weather", () => svgSprite(weatherUrl, 70, 150));
  art.load("biplane", () => svgSprite(biplaneUrl, 180, 90));
  art.load("glider", () => svgSprite(gliderUrl, 140, 150));
  art.load("observatory", () => svgSprite(observatoryUrl, 90, 80));
  art.load("train", () =>
    Promise.all([svgSprite(trainLocoUrl, 80, 44), svgSprite(trainCarUrl, 60, 40)]),
  );
  art.load("cottage", () => svgSprite(cottageUrl, 140, 90));
  art.load("boat", () => svgSprite(boatUrl, 50, 54));
  art.load("tower", () => svgSprite(towerUrl, 60, 220));
  const beacon = glow("255,140,110", [[0, 1], [0.25, 0.5], [1, 0]]);

  let v = view;
  let field = [];
  let hills = [];
  let motes = [];
  let seeds = [];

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
      base,
      seed,
      img: paintHill(color, base, seed),
    }));
    // Morning light motes: the sunrise answer to the twinkling stars.
    motes = Array.from({ length: v.desk ? 44 : 22 }, () => ({
      x: r(),
      y: r(),
      size: 4 + r() * 7,
      period: 2.6 + r() * 3,
      phase: r() * 10,
      rise: 3 + r() * 6,
      depth: 0.2 + r() * 0.5,
    }));
    // Dandelion seeds riding the breeze.
    seeds = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
      x: (i + r() * 0.6) / (v.desk ? 9 : 5),
      y: 0.35 + r() * 0.5,
      speed: 14 + r() * 12,
      size: 14 + r() * 8,
      phase: r() * TAU,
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
  const wrap = (a, n) => ((a % n) + n) % n;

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
      const grow = 1 + Math.sin(f.t * 0.35 - i * 0.9) * 0.02;
      g.globalAlpha = f.enter * (0.75 - i * 0.2);
      g.strokeStyle = "#e9ab7c";
      g.beginPath();
      g.arc(x, y, R * k * grow, 0, TAU);
      g.stroke();
      const a = f.t * (0.12 - i * 0.03) + i * 2.2;
      g.fillStyle = i === 1 ? "#2b6a5b" : "#e08e5e";
      g.beginPath();
      g.arc(x + Math.cos(a) * R * k * grow, y + Math.sin(a) * R * k * grow, 2.4, 0, TAU);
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

  // Light motes drift slowly upward and twinkle in turn; they wrap round the
  // screen, so the field never runs out. Back pass: behind clouds and hills.
  function drawMotes(g, f) {
    motes.forEach((m) => {
      const y = wrap(m.y * v.H - f.t * m.rise - f.cam * v.H * 0.3 * m.depth, v.H + 40) - 20;
      const x = m.x * v.W + Math.sin(f.t * 0.25 + m.phase) * 12 - f.px * 8 * m.depth;
      const tw = Math.pow(breathe(f.t, m.period, m.phase), 2);
      if (tw < 0.03) return;
      g.globalAlpha = f.enter * 0.55 * tw;
      drawAt(g, mote, x, y, m.size * (0.7 + 0.5 * tw));
    });
    g.globalAlpha = 1;
  }

  function drawClouds(g, f, from, to) {
    field.forEach((c) => {
      if (c.depth < from || c.depth >= to) return;
      const it = clouds[c.kind];
      if (!it) return;
      if (it.born === null) it.born = f.real;
      const h = c.w * 0.46;
      const y = (c.y - f.cam * c.depth) * v.H - f.py * 14 * c.depth;
      if (!seen(y, h)) return;
      const span = v.W + c.w * 2;
      const x = ((c.x * span + f.t * c.speed) % span) - c.w - f.px * 14 * c.depth;
      g.globalAlpha =
        f.enter * (0.55 + 0.4 * c.depth) * clamp((f.real - it.born) / 1.5);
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
      // This pass paints nearest first, underneath: the objects on a hill
      // go first, then the mist lying on it, then the hill itself.
      if (l.depth === 0.7) drawWindmills(g, f, l, y, h);
      if (l.depth === 0.7) drawTrain(g, f, l, y, h);
      if (l.depth === 1) drawShore(g, f, l, y, h);
      if (l.depth === 0.5) drawObservatory(g, f, l, y, h);
      if (l.depth < 1) drawMist(g, f, l, y, h);
      g.globalAlpha = f.enter;
      g.drawImage(l.img, -30 - f.px * 10 * l.depth, y, v.W + 60, h + 2);
    });
    g.globalAlpha = 1;
  }

  // Morning mist: soft bands drifting along the foot of the far hills,
  // thickening and thinning slowly. Each band wraps off one edge and back
  // in at the other, so the drift never ends.
  function drawMist(g, f, hill, top, h) {
    const w = v.W * (v.desk ? 0.42 : 0.7);
    const span = v.W + w;
    const line = top + h - v.H * hill.base;
    for (let i = 0; i < 3; i++) {
      const x = wrap(i * (span / 3) + f.t * (5 + i * 2) * (hill.depth + 0.3), span) - w / 2;
      const y = line + (i - 1) * 9 + Math.sin(f.t * 0.2 + i * 2 + hill.seed) * 4;
      g.globalAlpha = f.enter * (0.3 + 0.3 * breathe(f.t, 12, i * 4 + hill.seed));
      drawAt(g, haloSoft, x, y, w, 34 + i * 6);
    }
  }

  // S2 Windmills on the middle hill: all turn the same way at the same
  // constant rate (a turn every 5.7 s), each a little out of step.
  function drawWindmills(g, f, hill, top, h) {
    const wm = art.use("windmill", f);
    if (!wm) return;
    const [tower, blades] = wm.a;
    const spots = v.desk
      ? [
          [v.gapX - 46, 0.95],
          [v.gapX + 44, 0.75],
          [v.W - 64, 0.85],
        ]
      : [
          [v.W * 0.14, 0.7],
          [v.W * 0.86, 0.6],
        ];
    const turn = (f.t / 5.7) * TAU;
    spots.forEach(([x, size], i) => {
      const ground = groundAt(hill, top, h, x, f);
      const s = (v.desk ? 0.62 : 0.46) * size;
      g.globalAlpha = f.enter * wm.k;
      drawAt(g, blades, x, ground + (26 - 124) * s, 140 * s, 140 * s, turn + [0, 0.55, 1.2][i]);
      g.drawImage(tower, x - 35 * s, ground - 124 * s, 70 * s, 130 * s);
    });
  }

  // S1 Zeppelin, the morning echo of the ring station: it cruises left to
  // right along its height, bobbing gently and pitching with the bob as if
  // riding the breeze; the propeller turns constantly. 30 s across, then a
  // 6 s pause off screen.
  function drawZeppelin(g, f) {
    const z = art.use("zeppelin", f);
    const pass = cycle(f.t, 36, 0, 30);
    const s = v.desk ? 0.85 : 0.55;
    const bob = (f.t / 6) * TAU;
    const y = sy(1.75, f) + Math.sin(bob) * 8 - f.py * 12;
    if (!z || !pass || !seen(y, 120 * s)) return;
    const x = mix(-150 * s, v.W + 150 * s, pass.k) - f.px * 12;
    g.save();
    g.globalAlpha = f.enter * z.k;
    g.translate(x, y);
    g.rotate(Math.cos(bob) * 0.028 + Math.sin((f.t / 13) * TAU) * 0.012);
    g.scale(s, s);
    g.drawImage(z.a, -130, -55, 260, 110);
    // The propeller behind the gondola, a spinning blur.
    const spin = Math.abs(Math.cos((f.t * TAU) * 5));
    g.fillStyle = "rgba(122,106,90,0.55)";
    g.beginPath();
    g.ellipse(-22, 39, 1.6, 9 * spin + 1, 0, 0, TAU);
    g.fill();
    g.restore();
    g.globalAlpha = 1;
  }

  // Gull silhouette, shared by the island gulls; `flap` runs -1..1.
  function gull(g, x, y, w, flap) {
    g.beginPath();
    g.moveTo(x - w, y - flap * w * 0.55);
    g.quadraticCurveTo(x - w * 0.45, y - w * 0.38 - flap * w * 0.33, x, y);
    g.quadraticCurveTo(x + w * 0.45, y - w * 0.38 - flap * w * 0.33, x + w, y - flap * w * 0.55);
    g.stroke();
  }

  // S9 Floating island at the right edge, rising and sinking very slowly.
  // A thin waterfall spills off its lip, gulls circle it (passing behind
  // and in front), and a cloud whale swims back and forth beside it with a
  // soft undulation, its tail beating against the body's phase. The whale
  // turns round in place at each end instead of flipping.
  function drawIsland(g, f) {
    const isl = art.use("island", f);
    const s = v.desk ? 0.62 : 0.44;
    const y = sy(2.7, f) + Math.sin((f.t / 10) * TAU) * 5 - f.py * 6;
    if (!isl || !seen(y, 300 * s)) return;
    const x = (v.desk ? Math.max(v.right + 70 * s, v.W - 72 * s) : v.W * 0.8) - f.px * 6;
    const a = f.enter * isl.k;
    const birds = [0, 1, 2].map((i) => {
      const ang = (f.t / 16) * TAU + (i * TAU) / 3;
      return {
        x: x + Math.cos(ang) * 175 * s,
        y: y - 60 * s + Math.sin(ang) * 30 * s + Math.sin(f.t * 0.8 + i) * 4,
        z: Math.sin(ang),
        flap: Math.sin(f.t * 7 + i * 2) * (0.4 + 0.6 * breathe(f.t, 4, i * 1.3)),
      };
    });
    g.strokeStyle = "#6f8587";
    g.lineCap = "round";
    g.lineWidth = 1.4;
    const drawGulls = (front) =>
      birds.forEach((b) => {
        if (b.z >= 0 !== front) return;
        g.globalAlpha = a * (front ? 0.85 : 0.5);
        gull(g, b.x, b.y, (7 + b.z * 1.5) * (v.desk ? 1 : 0.8), b.flap);
      });
    drawGulls(false);

    const wh = art.use("whale", f);
    if (wh) {
      const ph = (f.t / 38) * TAU;
      const swim = (f.t / 6) * TAU;
      g.globalAlpha = f.enter * wh.k * 0.9;
      drawWhaleAt(
        g,
        wh,
        x - (150 + (0.5 + 0.5 * Math.sin(ph)) * 220) * s,
        y - 120 * s + Math.sin(ph * 2) * 14 * s + Math.sin(swim) * 5 * s,
        s * 0.7,
        clamp(-Math.cos(ph) * 4, -1, 1),
        swim,
      );
    }

    g.globalAlpha = a * 0.92;
    g.drawImage(isl.a, x - 110 * s, y - 100 * s, 220 * s, 200 * s);
    // Waterfall off the left lip: dashes stream down, fading as they fall.
    const lx = x - 94 * s;
    const ly = y - 27 * s;
    const fall = 96 * s;
    const water = g.createLinearGradient(0, ly, 0, ly + fall);
    water.addColorStop(0, "rgba(150,198,214,0.95)");
    water.addColorStop(1, "rgba(150,198,214,0)");
    g.strokeStyle = water;
    g.setLineDash([5 * s + 2, 4 * s + 2]);
    [0, 1].forEach((i) => {
      g.lineWidth = (2.2 - i * 0.8) * (v.desk ? 1 : 0.8);
      g.lineDashOffset = -f.t * (34 + i * 9);
      g.globalAlpha = a * (0.8 - i * 0.3);
      g.beginPath();
      g.moveTo(lx + i * 2.5, ly);
      g.quadraticCurveTo(lx - 6 * s + i * 2, ly + fall * 0.4, lx - 8 * s + i * 3, ly + fall);
      g.stroke();
    });
    g.setLineDash([]);
    g.globalAlpha = a * (0.35 + 0.25 * breathe(f.t, 2.4));
    drawAt(g, haloSoft, lx - 7 * s, ly + fall * 0.85, 34 * s, 18 * s);
    drawGulls(true);
    g.globalAlpha = 1;
  }

  function drawWhaleAt(g, it, x, y, s, facing, swim) {
    const [body, tail] = it.a;
    g.save();
    g.translate(x, y);
    g.rotate(Math.cos(swim) * 0.04);
    g.scale(s * facing, s);
    g.translate(-160, -70);
    g.save();
    g.translate(40, 70);
    g.rotate(-Math.sin(swim + 0.6) * 0.2);
    g.drawImage(tail, -86, -50, 90, 100);
    g.restore();
    g.drawImage(body, 0, 0, 320, 140);
    g.restore();
  }

  // Ground height of a hill at screen x (the same profile paintHill draws).
  const groundAt = (hill, top, h, x, f) => {
    const local = x + 30 + f.px * 10 * hill.depth;
    return top + h - v.H * (hill.base + (fbm(local / 260 + hill.seed, hill.seed, 0, 4) - 0.5) * 0.2);
  };
  const shownTop = (top) => top < v.H * 0.98;

  // These sit in the back pass, which paints nearest first: each object's
  // front parts are drawn before what lies behind them.

  // S3 Observatory on the far hill: the dome turns round its axis without
  // stopping (one turn every 22 s). The slit and the telescope peeking from
  // it travel with the dome, narrowing toward the edges and passing round
  // the back, so the telescope seems to scan the sky.
  function drawObservatory(g, f, hill, top, h) {
    const ob = art.use("observatory", f);
    if (!ob || !shownTop(top)) return;
    const s = v.desk ? 0.6 : 0.45;
    const x = v.desk ? Math.max(v.left / 2, 60) : v.W * 0.42;
    const y = groundAt(hill, top, h, x, f) + 4 * s;
    const th = (f.t / 22) * TAU;
    const facing = Math.cos(th);
    const sx = 45 + Math.sin(th) * 27;
    const show = smooth(0, 0.3, facing);
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.translate(-45, -78);
    if (show > 0.01) {
      g.globalAlpha = f.enter * ob.k * show;
      g.strokeStyle = "#8aa0ae";
      g.lineWidth = 5 * (0.5 + 0.5 * facing);
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(sx, 24);
      g.lineTo(sx + 6 + Math.sin(th) * 10, 6);
      g.stroke();
      g.save();
      g.beginPath();
      g.arc(45, 42, 34, Math.PI, TAU);
      g.clip();
      g.fillStyle = "#9fb2c0";
      g.fillRect(sx - 5 * facing, 4, 10 * facing, 40);
      g.restore();
    }
    g.globalAlpha = f.enter * ob.k;
    g.drawImage(ob.a, 0, 0, 90, 80);
    g.restore();
    g.globalAlpha = 1;
  }

  // S10 Small train on the middle hill: it runs at a steady speed along a
  // fixed stretch of track and reverses at each end. Its position is a
  // rounded triangle wave, so the speed is constant between the ends and it
  // eases into and out of every reversal. The wheels turn by the distance
  // covered; the chimney chuffs while moving and the steam stays behind,
  // spreading and fading.
  const TRAIN_LAP = 32;
  function drawTrain(g, f, hill, top, h) {
    const tr = art.use("train", f);
    if (!tr || !shownTop(top)) return;
    const [loco, car] = tr.a;
    const s = v.desk ? 0.5 : 0.38;
    const from = v.desk ? v.gapX + 40 : v.W * 0.62;
    const to = v.desk ? v.gapX - 130 : v.W * 0.3;
    const cars = v.desk ? 4 : 3;
    const K = 0.985;
    const headAt = (t) => {
      const tri = Math.asin(K * Math.sin((t / TRAIN_LAP) * TAU)) / Math.asin(K);
      return mix(to, from, 0.5 + 0.5 * tri);
    };
    const moving = (t) => {
      const p = (t / TRAIN_LAP) * TAU;
      return clamp(Math.abs(Math.cos(p)) / Math.sqrt(1 - K * K * Math.sin(p) ** 2));
    };
    const head = headAt(f.t);
    const ground = (x) => groundAt(hill, top, h, x, f);
    const place = (x, w, ht, img, wheels) => {
      const ang = Math.atan2(ground(x + 6) - ground(x - 6), 12);
      g.save();
      g.translate(x, ground(x) - 1);
      g.rotate(ang);
      // Spokes first: this pass paints the top layer first.
      g.strokeStyle = "rgba(243,239,230,0.9)";
      g.lineWidth = 0.9;
      wheels.forEach(([cx, cy, r]) => {
        const turn = x / (r * s);
        const wx = (cx - w / 2) * s;
        const wy = (cy - ht) * s;
        g.beginPath();
        for (let k = 0; k < 2; k++) {
          const a = turn + (k * Math.PI) / 2;
          g.moveTo(wx - Math.cos(a) * r * s * 0.8, wy - Math.sin(a) * r * s * 0.8);
          g.lineTo(wx + Math.cos(a) * r * s * 0.8, wy + Math.sin(a) * r * s * 0.8);
        }
        g.stroke();
      });
      g.drawImage(img, (-w / 2) * s, -ht * s, w * s, ht * s);
      g.restore();
    };
    // Steam: one puff every 0.36 s, left where it was blown, rising,
    // spreading and fading over 2.5 s.
    const LIFE = 2.5;
    const N = 7;
    for (let i = 0; i < N; i++) {
      const age = wrap(f.t / LIFE + i / N, 1);
      const at = f.t - age * LIFE;
      const strength = moving(at);
      const alpha = strength * (1 - age) * smooth(0, 0.08, age) * 0.7;
      if (alpha < 0.02) continue;
      const px = headAt(at) - 22 * s + Math.sin(age * 4 + i) * 4 * s;
      g.globalAlpha = f.enter * tr.k * alpha;
      drawAt(g, haloSoft, px, ground(px) - 44 * s - age * 34 * s, (12 + age * 30) * s * 2);
    }
    g.globalAlpha = f.enter * tr.k;
    place(head, 80, 44, loco, [[16, 38, 5], [32, 38, 5], [56, 38, 5], [68, 38, 4]]);
    for (let i = 0; i < cars; i++)
      place(head + (70 + i * 62) * s, 60, 40, car, [[14, 35, 4.4], [46, 35, 4.4]]);
    // The track.
    g.strokeStyle = "rgba(154,115,80,0.45)";
    g.lineWidth = 1.4;
    g.beginPath();
    for (let x = to - 40; x <= from + (70 + cars * 62) * s; x += 8) g.lineTo(x, ground(x) - 0.5);
    g.stroke();
    g.globalAlpha = 1;
  }

  // On the near hill: S5 a cottage whose windows glow with a slow warm pulse,
  // whose tree sways in a light wind, with smoke curling from the chimney
  // and two butterflies in the garden; and S11 a small lake whose boat rocks
  // on the ripples, the sail following the hull a beat later.
  function drawShore(g, f, hill, top, h) {
    if (!shownTop(top)) return;
    const ground = (x) => groundAt(hill, top, h, x, f);
    const co = art.use("cottage", f);
    if (co) {
      const s = v.desk ? 0.55 : 0.4;
      const x = v.desk ? v.W - 60 : v.W * 0.84;
      const y = ground(x) + 6 * s;
      const a = f.enter * co.k;
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.translate(-70, -86);
      // Smoke from the chimney (sprite 84,22): one puff every 0.9 s.
      for (let i = 0; i < 5; i++) {
        const k = wrap(f.t / 4.5 + i / 5, 1);
        g.globalAlpha = a * 0.5 * (1 - k) * smooth(0, 0.12, k);
        drawAt(g, smoke, 84 + k * 22 + Math.sin(k * 5 + i) * 4, 18 - k * 40, 10 + k * 26);
      }
      // Butterflies criss-crossing over the fence.
      [["#e58f6a", 0], ["#5f86a8", 2.6]].forEach(([color, p]) => {
        const bx = 20 + Math.sin(f.t * 0.6 + p) * 22 + Math.sin(f.t * 1.7 + p) * 5;
        const by = 56 + Math.sin(f.t * 1.1 + p * 1.3) * 10;
        const open = 0.25 + 0.75 * Math.abs(Math.sin(f.t * 11 + p));
        g.globalAlpha = a * 0.9;
        g.fillStyle = color;
        g.beginPath();
        g.ellipse(bx - 2.2 * open, by, 2.6 * open, 2.2, -0.4, 0, TAU);
        g.ellipse(bx + 2.2 * open, by, 2.6 * open, 2.2, 0.4, 0, TAU);
        g.fill();
      });
      const warm = 0.55 + 0.35 * breathe(f.t, 4.8);
      g.globalAlpha = a * warm * 0.7;
      drawAt(g, haloWarm, 51.5, 61.5, 34 + 10 * warm);
      drawAt(g, haloWarm, 84.5, 61.5, 34 + 10 * warm);
      g.globalAlpha = a * warm;
      g.fillStyle = "#ffd59a";
      g.fillRect(46, 56, 11, 11);
      g.fillRect(79, 56, 11, 11);
      g.globalAlpha = a;
      // The tree's crown, swaying from its trunk (sprite 112,62).
      const sway = Math.sin((f.t / 3.4) * TAU) * 0.03 + Math.sin((f.t / 1.6) * TAU + 1) * 0.008;
      g.save();
      g.beginPath();
      g.rect(98, 0, 42, 62);
      g.clip();
      g.translate(112, 62);
      g.transform(1, 0, sway, 1, 0, 0);
      g.translate(-112, -62);
      g.drawImage(co.a, 0, 0, 140, 90);
      g.restore();
      g.save();
      g.beginPath();
      g.rect(0, 0, 140, 90);
      g.rect(98, 0, 42, 62);
      g.clip("evenodd");
      g.drawImage(co.a, 0, 0, 140, 90);
      g.restore();
      g.restore();
    }
    const bt = art.use("boat", f);
    if (bt) {
      const s = v.desk ? 0.55 : 0.42;
      const lx = v.desk ? v.gapX - 10 : v.W * 0.3;
      const rx = 64 * s;
      const ry = 8 * s;
      const ly = Math.max(ground(lx - rx), ground(lx), ground(lx + rx)) + ry * 1.8;
      const bx = lx + Math.sin((f.t / 14) * TAU) * 12 * s;
      const rock = (f.t / 3.6) * TAU;
      const hull = Math.sin(rock) * 0.06;
      const sail = Math.sin(rock - 0.9) * 0.07;
      const a = f.enter * bt.k;
      g.globalAlpha = a;
      // Hull (sprite y ≥ 42), pivoting on the waterline (sprite 25,46).
      g.save();
      g.translate(bx, ly - 4 * s);
      g.rotate(hull);
      g.beginPath();
      g.rect(-25 * s, -4 * s, 50 * s, 12 * s);
      g.clip();
      g.drawImage(bt.a, -25 * s, -46 * s, 50 * s, 54 * s);
      g.restore();
      // Mast and sails, leaning from the mast foot (sprite 25,42).
      g.save();
      g.translate(bx, ly - 4 * s);
      g.rotate(hull);
      g.translate(0, -4 * s);
      g.rotate(sail);
      g.beginPath();
      g.rect(-25 * s, -42 * s, 50 * s, 42 * s);
      g.clip();
      g.drawImage(bt.a, -25 * s, -42 * s, 50 * s, 54 * s);
      g.restore();
      // Ripples spreading from the hull, and sparkles on the water.
      g.strokeStyle = "#ffffff";
      g.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        const k = wrap(f.t / 3.2 + i / 3, 1);
        const r = (16 + k * 34) * s;
        g.globalAlpha = a * 0.55 * (1 - k) * smooth(0, 0.1, k);
        g.beginPath();
        g.ellipse(bx, ly, r, r * 0.17, 0, 0, TAU);
        g.stroke();
      }
      [-0.7, -0.25, 0.35, 0.75].forEach((o, i) => {
        const tw = Math.pow(breathe(f.t, 2.3 + i * 0.4, i * 0.9), 6);
        if (tw < 0.03) return;
        g.globalAlpha = a * tw;
        drawAt(g, spark, lx + o * rx, ly + Math.sin(i * 2) * ry * 0.4, 9 * tw + 3);
      });
      g.globalAlpha = a * 0.6;
      g.fillStyle = "#f3f8f8";
      g.beginPath();
      g.ellipse(lx - rx * 0.25, ly - ry * 0.3, rx * 0.5, ry * 0.25, 0, 0, TAU);
      g.fill();
      g.globalAlpha = a;
      g.fillStyle = "#bcd9e0";
      g.beginPath();
      g.ellipse(lx, ly, rx, ry, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#cfe0d6";
      g.beginPath();
      g.ellipse(lx, ly + 1.5, rx + 5, ry + 3, 0, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
  }

  // S4 Radio tower near Contact. While the "Send an email" button is on
  // screen the top light breathes in and out every 1.6 s like an active
  // transmitter; away from it the light eases down to a dim standby glow.
  let sendBtn;
  let towerLive = 0;
  function drawTower(g, f) {
    const tw = art.use("tower", f);
    const s = v.desk ? 0.7 : 0.5;
    const base = sy(5.94, f) - f.py * 8;
    const top = base - 220 * s;
    if (!tw || !seen(top, 220 * s)) return;
    const x = (v.desk ? v.W - 56 : v.W * 0.9) - f.px * 8;
    sendBtn ??= document.querySelector(".btn--send");
    const b = sendBtn?.getBoundingClientRect();
    const live = !!(b && b.width > 0 && b.bottom > 0 && b.top < v.H);
    towerLive += ((live ? 1 : 0) - towerLive) * (1 - Math.exp(-f.dt * 1.8));
    const pulse = Math.pow(breathe(f.t, 1.6), 1.5);
    const on = mix(0.18, 0.2 + 0.8 * pulse, towerLive);
    g.globalAlpha = f.enter * tw.k;
    g.drawImage(tw.a, x - 30 * s, top, 60 * s, 220 * s);
    g.globalAlpha = f.enter * tw.k * on;
    drawAt(g, beacon, x, top + 3 * s, (30 + 22 * pulse * towerLive) * s);
    // A faint ring going out with each pulse.
    if (towerLive > 0.05) {
      const k = wrap(f.t / 1.6 + 0.5, 1);
      g.globalAlpha = f.enter * tw.k * towerLive * 0.35 * (1 - k);
      g.strokeStyle = "#e58f6a";
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x, top + 3 * s, (8 + k * 40) * s, 0, TAU);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // Screen visitors. Height bands, top to bottom: jet, birds, biplane and
  // paraglider (one timetable), paper plane. The weather balloon owns the
  // left margin.
  function drawFlyers(g, f) {
    // S6 Weather balloon: climbs slowly up the left margin and sinks back,
    // a 30 s ease-in-out cycle, its payload swinging like a pendulum under
    // a balloon that turns a hair; a soft glint crosses its skin.
    const wbArt = art.use("weather", f);
    if (wbArt) {
      const s = v.desk ? 0.55 : 0.42;
      const x = (v.desk ? Math.max(v.left / 2, 36) : v.W * 0.1) - f.px * 10;
      const y = mix(v.H * 0.76, v.H * 0.2, breathe(f.t, 30)) - f.py * 10;
      const swing = Math.sin((f.t / 4.2) * TAU) * 0.07 + Math.sin((f.t / 9) * TAU) * 0.02;
      g.save();
      g.globalAlpha = f.enter * wbArt.k;
      g.translate(x, y);
      g.rotate(swing);
      g.scale(s, s);
      g.drawImage(wbArt.a, -35, -34, 70, 150);
      // A faint rim so the white skin reads against the pale sky.
      g.strokeStyle = "rgba(122,140,146,0.55)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.arc(0, 0, 30, 0, TAU);
      g.stroke();
      const glint = Math.pow(breathe(f.t, 5.5, 1), 8);
      if (glint > 0.02) {
        g.globalAlpha = f.enter * wbArt.k * glint;
        drawAt(g, spark, -11, -14, 26);
      }
      g.restore();
    }

    // S7 Biplane: crosses left to right through the air with a light rise
    // and fall, nose following the slope, a small wing rock on top; the
    // propeller turns fast and steadily.
    const BAND = 46;
    const bp = cycle(f.t, BAND, 0, 13);
    const bpArt = art.use("biplane", f);
    if (bp && bpArt) {
      const s = v.desk ? 0.62 : 0.44;
      const bob = (f.t / 3.2) * TAU;
      const x = mix(-120, v.W + 120, bp.k) - f.px * 12;
      const y = v.H * (0.33 + hash(bp.n) * 0.05) + Math.sin(bob) * 12 - f.py * 12;
      g.save();
      g.globalAlpha = f.enter * bpArt.k;
      g.translate(x, y);
      g.rotate(-Math.cos(bob) * 0.07 + Math.sin((f.t / 1.3) * TAU) * 0.02);
      g.scale(s, s);
      g.drawImage(bpArt.a, -90, -45, 180, 90);
      const spin = Math.abs(Math.cos(f.t * TAU * 9));
      g.fillStyle = "rgba(90,80,70,0.45)";
      g.beginPath();
      g.ellipse(76, 2, 1.8, 16 * spin + 2, 0, 0, TAU);
      g.fill();
      g.fillStyle = "rgba(90,80,70,0.1)";
      g.beginPath();
      g.ellipse(76, 2, 1.4, 17, 0, 0, TAU);
      g.fill();
      g.restore();
    }

    // S8 Paraglider: drifts right to left with a lazy banking weave. The
    // pilot swings under the wing as a pendulum, a beat behind the wing's
    // own tilt.
    const pg = cycle(f.t, BAND, 16, 28);
    const pgArt = art.use("glider", f);
    if (pg && pgArt) {
      const s = v.desk ? 0.5 : 0.38;
      const weave = pg.k * TAU * 1.5;
      const x = mix(v.W + 90, -90, pg.k) + Math.sin(weave) * 30 - f.px * 10;
      const y = v.H * 0.42 + Math.sin(pg.k * TAU) * v.H * 0.04 - (1 - Math.cos(weave)) * 10 - f.py * 10;
      const sw = (f.t / 3.8) * TAU;
      const wing = Math.cos(weave) * 0.08 + Math.sin(sw) * 0.05;
      const pilot = Math.sin(sw - 0.9) * 0.14;
      g.save();
      g.globalAlpha = f.enter * pgArt.k * edges(pg.k, 0.04);
      g.translate(x, y);
      g.scale(s, s);
      g.rotate(wing);
      // Lines and pilot (sprite y ≥ 44), hung from the wing (sprite 70,40).
      g.save();
      g.translate(0, 10);
      g.rotate(pilot);
      g.translate(0, -10);
      g.beginPath();
      g.rect(-70, 14, 140, 110);
      g.clip();
      g.drawImage(pgArt.a, -70, -30, 140, 150);
      g.restore();
      g.beginPath();
      g.rect(-70, -30, 140, 44);
      g.clip();
      g.drawImage(pgArt.a, -70, -30, 140, 150);
      g.restore();
    }

    // High jet: a tiny glint far up, drawing a contrail that spreads and
    // fades behind it, right to left.
    const jt = cycle(f.t, 38, 8, 15);
    if (jt) {
      const s = v.desk ? 1 : 0.7;
      const x = mix(v.W + 40, -v.W * 0.6, jt.k);
      const y = v.H * (0.07 + hash(jt.n) * 0.04) + jt.k * v.H * 0.03;
      const len = v.W * 0.6;
      const trail = g.createLinearGradient(x, y, x + len, y - v.H * 0.03 * 0.6);
      trail.addColorStop(0, "rgba(255,255,255,0.85)");
      trail.addColorStop(0.5, "rgba(255,255,255,0.3)");
      trail.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = f.enter;
      g.fillStyle = trail;
      g.beginPath();
      g.moveTo(x + 6 * s, y - 1);
      g.lineTo(x + len, y - v.H * 0.018 - 6 * s);
      g.lineTo(x + len, y - v.H * 0.018 + 6 * s);
      g.lineTo(x + 6 * s, y + 1);
      g.fill();
      g.fillStyle = "#8a9a9c";
      g.beginPath();
      g.moveTo(x - 5 * s, y);
      g.lineTo(x + 5 * s, y - 1.6 * s);
      g.lineTo(x + 5 * s, y + 1.6 * s);
      g.fill();
      g.globalAlpha = f.enter * (0.4 + 0.6 * breathe(f.t, 1.2));
      drawAt(g, spark, x, y, 10 * s);
    }
    g.globalAlpha = 1;
  }

  // Hot-air balloons, fixed along the flight. Each burner fires on its own
  // 6 s rhythm: a warm flare under the envelope and a small lift.
  function drawBalloons(g, f) {
    const edge = v.right + Math.max((v.W - v.right) / 2, 30);
    const x = v.desk ? [edge, v.gapX, edge, edge, v.gapX] : [v.W - 46, 40, v.W - 60, 44, v.W - 50];
    [
      [0.3, 1, 0],
      [1.35, 0.9, 1],
      [2.15, 0.75, 2],
      [3.1, 1.05, 1],
      [5.45, 0.9, 0],
    ].forEach(([wy, size, kind], i) => {
      const s = (v.desk ? 118 : 74) * size;
      const burn = bell(wrap(f.t / 6 + i * 0.37, 1) / 0.18);
      const lift = smooth(0, 1, breathe(f.t, 6, i * 2.22 + 1.2)) * 6;
      const y = sy(wy, f) + Math.sin(f.t * 0.32 + i * 2) * 12 - lift - f.py * 14 * size;
      if (!seen(y, s)) return;
      const bx = x[i] + Math.sin(f.t * 0.17 + i) * 12 - f.px * 14 * size;
      const tilt = Math.sin(f.t * 0.4 + i) * 0.035;
      g.globalAlpha = f.enter;
      drawAt(g, balloons[kind], bx, y, s * 0.72, s, tilt);
      if (burn > 0.02) {
        g.globalAlpha = f.enter * burn * 0.85;
        drawAt(g, flare, bx - tilt * s * 0.3, y + s * 0.27, s * 0.3);
      }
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

  // Dandelion seeds float left to right, rising a little as they go and
  // turning slowly; each wraps from the right edge back to the left.
  function drawSeeds(g, f) {
    const span = v.W + 80;
    seeds.forEach((d) => {
      const u = wrap(d.x * span + f.t * d.speed, span);
      const x = u - 40 - f.px * 16;
      const y = v.H * d.y - (u / span) * v.H * 0.18 + Math.sin(f.t * 0.9 + d.phase) * 10 - f.py * 16;
      g.globalAlpha = f.enter * 0.85 * smooth(0, 60, u) * (1 - smooth(span - 60, span, u));
      drawAt(g, seedArt, x, y, d.size, d.size, Math.sin(f.t * 0.7 + d.phase) * 0.5);
    });
    g.globalAlpha = 1;
  }

  function drawBirds(g, f, k, seed) {
    const s = v.desk ? 1 : 0.75;
    const x0 = mix(-160, v.W + 160, k);
    const y0 = v.H * (0.16 + seed * 0.1) + Math.sin(k * 7) * 20;
    g.strokeStyle = INK;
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
      v.H * (0.56 - seed * 0.06) -
        Math.sin(k * 5) * v.H * 0.05 -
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
    drawMotes(g, f);
    drawSun(g, f);
  }

  const front = (g, f) => drawClouds(g, f, 0.6, 2);

  function objects(g, f) {
    drawIsland(g, f);
    drawZeppelin(g, f);
    drawBalloons(g, f);
    drawKite(g, f);
    drawTower(g, f);
    // Birds and the paper plane share a 28 s timetable.
    const b = cycle(f.t, 28, 2, 16);
    if (b) drawBirds(g, f, b.k, hash(b.n));
    const p = cycle(f.t, 28, 17, 11);
    if (p) drawPlane(g, p.k, hash(p.n + 5));
    drawFlyers(g, f);
    drawSeeds(g, f);
  }

  const scatters = [];

  function tap(x, y, now) {
    const birds = [];
    for (let i = 0; i < 6; i++)
      birds.push({
        a: -Math.PI / 2 + (i - 2.5) * 0.45 + (Math.random() - 0.5) * 0.3,
        sp: mix(150, 240, Math.random()),
        ph: Math.random() * TAU,
        w: mix(7, 9.5, Math.random()),
      });
    scatters.push({ x, y, at: now, birds });
    if (scatters.length > 3) scatters.shift();
    return 2.4;
  }

  function taps(g, f) {
    const s = v.desk ? 1 : 0.75;
    g.strokeStyle = INK;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.lineWidth = 1.7 * s;
    for (let i = scatters.length - 1; i >= 0; i--) {
      const sc = scatters[i];
      const k = f.real - sc.at;
      if (k > 2.3) {
        scatters.splice(i, 1);
        continue;
      }
      g.globalAlpha = f.enter * smooth(0, 0.1, k) * (1 - smooth(1.3, 2.3, k));
      const travel = (1 - Math.exp(-k * 1.4)) / 1.4;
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
