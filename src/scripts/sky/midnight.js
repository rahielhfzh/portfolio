// Midnight: a storybook night in space. At the top of the page the Dawn Star
// is just rising over a cratered moon; scrolling lets it climb past a ringed
// giant, an orrery with its comet, a mining asteroid, a ring station, a star
// whale, a living world and a crystal lotus, down to the limb of a planet where
// an astronaut fox keeps watch over the "Send an email" button.
//
// Rules (see the brief): every object always stays in its place and moves in
// closed loops that are pure functions of the scene clock, with no loop longer
// than 10 s; there are no timetables and nothing random. Each numbered object
// is the twin of the same number in the sunrise sky (sunrise.js): the same
// place, size, rhythm and reactions, in a different form. Reactions read the
// shared frame fields: f.gust (solar wind), f.live and f.btn (email button),
// f.mx/f.my (pointer).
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
  makePlanet,
  mix,
  noise,
  ramp,
  rng,
  smooth,
  sprite,
  store,
  svgSprite,
  texture,
  texturePixels,
} from "./kit.js";
import mineUrl from "../../assets/sky/asteroid-mine.svg?url";
import astronautUrl from "../../assets/sky/astronaut.svg?url";
import dishBusUrl from "../../assets/sky/dish-bus.svg?url";
import dishHeadUrl from "../../assets/sky/dish-head.svg?url";
import jellyUrl from "../../assets/sky/jellyfish.svg?url";
import telescopeUrl from "../../assets/sky/telescope.svg?url";
import satelliteUrl from "../../assets/sky/satellite.svg?url";
import stationCoreUrl from "../../assets/sky/station-core.svg?url";
import stationRingUrl from "../../assets/sky/station-ring.svg?url";

const IVORY = "236,233,226";
const TEAL = "142,195,181";
const MINT = "#8ec3b5";
const PEACH = "#f6cfa6";

const frac = (x) => x - Math.floor(x);
const wrap = (a, n) => ((a % n) + n) % n;

export function createScene(view, onAsset) {
  const detail = view.desk ? 1 : 0.6;
  // Assets are only fetched and prepared once the camera comes near their
  // place (`at`, in viewport heights; null means always).
  const art = store(onAsset);
  const plans = [];
  const add = (name, at, make) => plans.push({ name, at, make });
  const prepare = (cam) =>
    plans.forEach((p) => {
      if (p.at === null || Math.abs(p.at - cam - 0.5) < 1.7) art.load(p.name, p.make);
    });
  const use = (name, f) => art.use(name, f);

  const softStar = glow(IVORY, [[0, 1], [0.12, 0.55], [0.35, 0.1], [1, 0]]);
  const spark = glow("246,250,255", [[0, 1], [0.15, 0.8], [0.4, 0.2], [1, 0]]);
  const coldHalo = glow("170,200,255", [[0, 0.9], [0.2, 0.5], [0.5, 0.16], [1, 0]]);
  const iceHalo = glow("226,236,255", [[0, 1], [0.3, 0.6], [1, 0]]);
  const sunGlow = glow("255,214,160", [[0, 1], [0.16, 0.6], [0.4, 0.14], [1, 0]]);
  const tealGlow = glow(TEAL, [[0, 0.9], [0.3, 0.3], [1, 0]]);
  const violetGlow = glow("167,155,230", [[0, 0.9], [0.35, 0.3], [1, 0]]);
  const lampGlow = glow("255,222,160", [[0, 1], [0.2, 0.55], [1, 0]]);
  const goldGlint = glow("255,236,190", [[0, 1], [0.3, 0.5], [1, 0]]);
  const coronaGlow = glow("226,232,255", [[0, 1], [0.26, 0.55], [0.5, 0.16], [1, 0]]);
  const diamond = glow("255,252,240", [[0, 1], [0.08, 0.85], [0.3, 0.2], [1, 0]]);
  const redLight = glow("255,120,110", [[0, 1], [0.25, 0.5], [1, 0]]);
  const greenLight = glow("130,235,170", [[0, 1], [0.25, 0.5], [1, 0]]);
  const pulsarGlow = glow("206,222,255", [[0, 1], [0.1, 0.7], [0.35, 0.15], [1, 0]]);
  const flame = glow("255,170,110", [[0, 1], [0.3, 0.55], [1, 0]]);
  const PRISM = ["255,150,170", "255,206,150", "150,230,200", "160,190,255"].map((c) =>
    glow(c, [[0, 1], [0.2, 0.6], [1, 0]]),
  );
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
  const streamers = paintStreamers();
  const ufo = paintUfo();
  const rocks = Array.from({ length: 5 }, (_, i) => paintRock(rng(70 + i)));
  const sporeArt = paintSpore();
  const ring = paintRing();
  const lanterns = ["fish", "fox", "moon", "star"].map(paintLantern);
  const house = paintMushroom();
  // Nebula puffs: the cloud textures, tinted violet and teal once loaded.
  const puffs = [];
  [0, 1, 2].forEach((i) =>
    texture(`cloud-${i}`).then(
      (img) => {
        puffs[i] = { img: tintPuff(img, i), born: null };
        onAsset();
      },
      () => {},
    ),
  );

  const planet = (name, size, tilt, rim) => () =>
    texturePixels(name).then((tex) =>
      makePlanet({ tex, size: Math.round(size * detail), tilt, rim }),
    );
  add("nebula", null, () => texture("nebula"));
  add("giant", 0.24, planet("giant", 260, -0.38, [150, 190, 210]));
  add("world", 3.4, planet("world", 260, 0.4, [120, 200, 235]));
  add("station", 2.1, () =>
    Promise.all([svgSprite(stationRingUrl, 240, 240), svgSprite(stationCoreUrl, 360, 96)]),
  );
  add("satellite", 1.9, () => svgSprite(satelliteUrl, 150, 70));
  add("astronaut", 3.25, () => svgSprite(astronautUrl, 120, 120));
  add("mine", 1.55, () => svgSprite(mineUrl, 220, 150));
  add("telescope", 3.88, () => svgSprite(telescopeUrl, 200, 170));
  add("dish", 5.38, () =>
    Promise.all([svgSprite(dishBusUrl, 200, 90), svgSprite(dishHeadUrl, 110, 110)]),
  );
  add("jelly", 4.6, () => svgSprite(jellyUrl, 80, 60));

  // Ground groups are composed on their own canvas in painter's order, then
  // laid into the back pass (which paints underneath) as one image.
  const scratch = [makeCanvas(2, 2), makeCanvas(2, 2)];

  let v = view;
  let u = 1;
  let starLayers = [];
  let blinkers = [];
  let field = [];
  let hills = [];
  let spores = [];
  let belt = [];
  let sprouts = [];
  let crystals = [];
  let limb = null;
  let sunNow = { x: 0, y: 0, R: 60 };
  let giantNow = { x: 0, y: -1e4 };

  // Objects that react (the fox, the astronaut, the relay dish) keep a little
  // state; everything else is a pure function of the clock.
  let lastT = null;
  let foxT = 0;
  let floatT = 0;
  let near = 0;
  let wasNear = false;
  let waveT = 9;
  let aim = -0.35;
  let ufoPos = null;

  function resize(next) {
    v = next;
    // Tablets sit between phones and desktops (General 15).
    u = v.desk ? 1 : v.W >= 640 ? 0.82 : 0.64;
    const area = v.W * v.H;
    const r = rng(41);
    starLayers = [
      { n: area / 5200, size: [0.35, 0.7], a: [0.2, 0.5], depth: 0.1, sway: 3 },
      { n: area / 13000, size: [0.6, 1], a: [0.35, 0.7], depth: 0.2, sway: 7 },
      { n: area / 60000, size: [1, 1.5], a: [0.6, 0.9], depth: 0.34, sway: 12 },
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
    hills = [
      ["#1c2638", 0.2, 0.5, 5],
      ["#17202f", 0.14, 0.7, 19],
      ["#121a27", 0.08, 1, 33],
    ].map(([color, base, depth, seed]) => ({
      depth,
      base,
      seed,
      img: paintHill(color, base, seed),
    }));
    spores = Array.from({ length: v.desk ? 9 : 5 }, (_, i) => ({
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
      img: rocks[(r() * rocks.length) | 0],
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
    return c;
  }

  // 8 Moon ground: an fbm ridge in blue-grey, pitted with craters, with a
  // faint teal rim where the Dawn Star catches it.
  function paintHill(color, base, seed) {
    const h = v.H * 0.36;
    const W = v.W + 66;
    const c = makeCanvas(W / 1.5, h / 1.5);
    const g = c.getContext("2d");
    g.scale(1 / 1.5, 1 / 1.5);
    const line = (x) => h - v.H * (base + (fbm(x / 260 + seed, seed, 0, 4) - 0.5) * 0.2);
    const path = () => {
      g.beginPath();
      g.moveTo(0, h);
      for (let x = 0; x <= W; x += 6) g.lineTo(x, line(x));
      g.lineTo(W, h);
      g.closePath();
    };
    const grad = g.createLinearGradient(0, h * 0.35, 0, h);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "#0b1018");
    g.fillStyle = grad;
    path();
    g.fill();
    g.save();
    path();
    g.clip();
    const r = rng(seed);
    for (let i = 0; i < 18; i++) {
      const x = r() * W;
      const y = line(x) + 14 + r() * h * 0.5;
      const rx = 6 + r() * 18;
      g.fillStyle = "rgba(0,0,0,0.25)";
      g.beginPath();
      g.ellipse(x, y, rx, rx * 0.32, 0, 0, TAU);
      g.fill();
      g.strokeStyle = "rgba(170,200,230,0.12)";
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(x, y + 1, rx, rx * 0.32, 0, 0.1, Math.PI - 0.1);
      g.stroke();
    }
    g.restore();
    g.strokeStyle = "rgba(142,195,181,0.35)";
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = 0; x <= W; x += 6) g.lineTo(x, line(x) + 0.5);
    g.stroke();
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

  // ---- Layout helpers (identical to sunrise.js, General 14).
  const sy = (wy, f) => (wy - f.cam) * v.H + (1 - f.enter) * v.H * 0.12;
  const seen = (y, r) => y > -r && y < v.H + r;
  const zoneR = (w) =>
    v.desk ? Math.max(v.right + w * 0.2, v.W - w * 0.55) : v.W - w * 0.4;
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

  function tick(f) {
    const dt = lastT === null ? 0 : clamp(f.t - lastT, 0, 0.1);
    lastT = f.t;
    foxT += dt * (1 - f.live);
    floatT += dt * (1 - 0.75 * near);
    waveT += dt;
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
    const push = f.t + gustTravel(f.t) * 1.2;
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
      const x = wrap(c.x * span + push * c.speed, span) - c.w - f.px * 14 * c.depth;
      g.globalAlpha = f.enter * (0.16 + 0.14 * c.depth) * clamp((f.real - it.born) / 1.2);
      g.save();
      g.translate(x, y);
      g.scale(c.flip * breath * (1 + 0.04 * f.gust), 1);
      g.drawImage(it.img, -c.w / 2, -h / 2, c.w, h);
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

  // ---- 8–14 The moonscape at the top of the page.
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
        if (l.depth === 0.5) drawOwl(s, f, l, top, h);
        if (l.depth === 0.7) {
          drawTurbines(s, f, l, top, h);
          drawGlowworm(s, f, l, top, h);
        }
        if (l.depth === 1) {
          drawPond(s, f, l, top, h);
          drawMushroom(s, f, l, top, h);
        }
        if (l.depth < 1) drawDust(s, f, l, top, h);
      });
    });
    g.globalAlpha = 1;
  }

  // 9 Moon dust drifting in teal bands at the foot of the craters.
  function drawDust(s, f, hill, top, h) {
    const w = v.W * (v.desk ? 0.42 : 0.7);
    const span = v.W + w;
    const line = top + h - v.H * hill.base;
    for (let i = 0; i < 3; i++) {
      const x = wrap(i * (span / 3) + f.t * (5 + i * 2) * (hill.depth + 0.3), span) - w / 2;
      const y = line + (i - 1) * 9 + Math.sin((f.t / 10) * TAU + i * 2 + hill.seed) * 4;
      s.globalAlpha = 0.18 + 0.22 * breathe(f.t, 8, i * 2.5 + hill.seed);
      drawAt(s, tealGlow, x, y, w, 30 + i * 6);
    }
    s.globalAlpha = 1;
  }

  // 10 Crystal-petal turbines: blades of clear crystal turning every 5.7 s,
  // faster in the solar wind; a blade throws a prismatic glint when it faces
  // the Dawn Star.
  function drawTurbines(s, f, hill, top, h) {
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
      // A slim lattice pylon.
      s.strokeStyle = "#566377";
      s.lineWidth = 2 * k;
      s.beginPath();
      s.moveTo(x - 10 * k, gy);
      s.lineTo(x - 2 * k, gy - H0);
      s.moveTo(x + 10 * k, gy);
      s.lineTo(x + 2 * k, gy - H0);
      s.stroke();
      s.lineWidth = 1;
      s.strokeStyle = "rgba(124,139,152,0.7)";
      for (let j = 1; j < 5; j++) {
        const yy = gy - (H0 * j) / 5;
        const ww = 10 * k * (1 - j / 5) + 2 * k;
        s.beginPath();
        s.moveTo(x - ww, yy);
        s.lineTo(x + ww, yy - H0 / 5);
        s.stroke();
      }
      const blink = Math.pow(breathe(f.t, 1.8, i * 0.6), 4);
      s.globalAlpha = 0.4 + 0.6 * blink;
      drawAt(s, redLight, x, gy - H0 - 2 * k, 8 + 6 * blink);
      s.globalAlpha = 1;
      const hx = x;
      const hy = gy - H0 - 3 * k;
      const toStar = Math.atan2(sunNow.y - hy, sunNow.x - hx);
      for (let j = 0; j < 6; j++) {
        const a = turn + [0, 0.55, 1.2][i] + (j * TAU) / 6;
        s.save();
        s.translate(hx, hy);
        s.rotate(a);
        const blade = s.createLinearGradient(R * 0.1, 0, R, 0);
        blade.addColorStop(0, "rgba(207,224,255,0.75)");
        blade.addColorStop(1, "rgba(167,155,230,0.35)");
        s.fillStyle = blade;
        s.strokeStyle = "rgba(220,235,255,0.8)";
        s.lineWidth = 0.8;
        s.beginPath();
        s.moveTo(R * 0.12, 0);
        s.lineTo(R * 0.5, -R * 0.13);
        s.lineTo(R * 0.98, 0);
        s.lineTo(R * 0.5, R * 0.13);
        s.closePath();
        s.fill();
        s.stroke();
        s.beginPath();
        s.moveTo(R * 0.12, 0);
        s.lineTo(R * 0.98, 0);
        s.stroke();
        s.restore();
        const lit = Math.pow(Math.max(0, Math.cos(a - toStar)), 6);
        if (lit > 0.03) {
          s.globalAlpha = lit * 0.95;
          drawAt(s, PRISM[j % 4], hx + Math.cos(a) * R * 0.65, hy + Math.sin(a) * R * 0.65, 8 + 22 * k * lit);
          s.globalAlpha = 1;
        }
      }
      s.fillStyle = "#e9eef8";
      s.beginPath();
      s.arc(hx, hy, R * 0.12, 0, TAU);
      s.fill();
    });
  }

  // 11 Glow-worm: a caterpillar of light crawling a rounded loop over the
  // middle crater (one lap every 10 s). Its legs ripple head to tail, four
  // pulses of light run back along its body every 1.4 s and its antennae
  // flash in the turns.
  function drawGlowworm(s, f, hill, top, h) {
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
      // Four pulses of light run head to tail every 1.4 s (twin of the four
      // steam bubbles of sunrise 11).
      let pulse = 0;
      for (let j = 0; j < 4; j++) {
        const q = wrap(f.t / 1.4 + j / 4, 1) * 7 - 0.5;
        pulse = Math.max(pulse, Math.exp(-((p.i - q) ** 2) * 1.6));
      }
      s.globalAlpha = 0.35 + 0.45 * pulse;
      drawAt(s, tealGlow, p.x, p.y, r * 5);
      s.globalAlpha = 1;
      if (p.i > 0) {
        const ph = TAU * (f.t / 0.6) - p.i * 0.9;
        const lift = Math.max(0, Math.sin(ph)) * 2.5 * u;
        s.strokeStyle = "#5c8f88";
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
      body.addColorStop(0, `rgba(230,255,246,${(0.7 + 0.3 * pulse).toFixed(3)})`);
      body.addColorStop(1, p.i % 2 ? "#3f8f86" : "#4fa497");
      s.fillStyle = body;
      s.beginPath();
      s.arc(p.x, p.y, r, 0, TAU);
      s.fill();
      if (p.i > 0) return;
      const fx = Math.sign(p.dir || 1) * Math.max(0.18, Math.abs(p.dir));
      const turnK = 1 - Math.abs(p.dir);
      const flash = turnK * (0.5 + 0.5 * Math.sin((f.t / 0.3) * TAU));
      s.save();
      s.translate(p.x, p.y);
      s.scale(fx, 1);
      s.strokeStyle = "#5c8f88";
      s.lineWidth = 1.2 * u;
      [[-2, -5], [2, 1]].forEach(([bx, tx]) => {
        const ex = tx * u + Math.sin((f.t / 0.7) * TAU) * (0.6 + 2.4 * turnK) * u;
        const ey = -r - 9 * u;
        s.beginPath();
        s.moveTo(bx * u, -r * 0.8);
        s.quadraticCurveTo(bx * u, ey + 3 * u, ex, ey);
        s.stroke();
        s.globalAlpha = 0.5 + 0.5 * flash;
        drawAt(s, lampGlow, ex, ey, (6 + 10 * flash) * u);
        s.globalAlpha = 1;
      });
      s.fillStyle = "#0e1a22";
      s.beginPath();
      s.arc(3.8 * u, -2 * u, 1.6 * u, 0, TAU);
      s.fill();
      s.restore();
    });
  }

  // 12 Owl observatory: the dome is an owl's head. It turns once in 6.4 s,
  // stops facing the ringed planet, a telescope slides out of one eye and its
  // lens glints, then slides back in; a 9 s loop. The eyelids blink every 7 s.
  function drawOwl(s, f, hill, top, h) {
    const k = u * 1.05;
    const x = v.desk ? Math.max(v.left * 0.6, 84) : v.W * 0.46;
    const y = groundAt(hill, top, h, x, f) + 2;
    const c = wrap(f.t, 9);
    const th = TAU * smooth(0, 6.4, c);
    const ext = smooth(6.4, 7.2, c) * (1 - smooth(8.2, 9, c));
    const glint = bell((c - 7.1) / 1.1);
    const blink = bell(wrap(f.t, 7) / 0.25);
    s.save();
    s.translate(x, y);
    s.scale(k, k);
    // The observatory drum.
    const drum = s.createLinearGradient(-26, 0, 26, 0);
    drum.addColorStop(0, "#2a3446");
    drum.addColorStop(0.5, "#46536a");
    drum.addColorStop(1, "#232c3c");
    s.fillStyle = drum;
    s.fillRect(-24, -30, 48, 30);
    s.fillStyle = "#121a27";
    s.beginPath();
    s.moveTo(-5, 0);
    s.lineTo(-5, -12);
    s.arc(0, -12, 5, Math.PI, 0);
    s.lineTo(5, 0);
    s.fill();
    s.globalAlpha = 0.7;
    drawAt(s, lampGlow, 0, -8, 16);
    s.globalAlpha = 1;
    // The head dome with ear tufts.
    const cx = 0;
    const cy = -34;
    const r = 26;
    const face = Math.cos(th);
    const side = Math.sin(th);
    s.fillStyle = "#6d5a74";
    [-1, 1].forEach((e) => {
      const ex = cx + e * r * 0.55 * Math.max(0.3, Math.abs(face)) + side * 6;
      s.beginPath();
      s.moveTo(ex - 6, cy - r * 0.78);
      s.lineTo(ex + e * 4, cy - r * 1.22);
      s.lineTo(ex + 6, cy - r * 0.72);
      s.fill();
    });
    const head = s.createRadialGradient(cx - 8, cy - 10, 2, cx, cy, r);
    head.addColorStop(0, "#9b88a2");
    head.addColorStop(0.7, "#6d5a74");
    head.addColorStop(1, "#4b3c55");
    s.fillStyle = head;
    s.beginPath();
    s.arc(cx, cy, r, Math.PI, 0);
    s.lineTo(cx + r, cy + 4);
    s.lineTo(cx - r, cy + 4);
    s.closePath();
    s.fill();
    s.strokeStyle = "rgba(255,255,255,0.12)";
    s.lineWidth = 1;
    for (let j = 0; j < 4; j++) {
      s.beginPath();
      s.arc(cx, cy + 4, r * (0.4 + j * 0.15), Math.PI + 0.3, -0.3);
      s.stroke();
    }
    // The face (eye discs and beak) slides round as the head turns.
    if (face > 0) {
      s.save();
      s.beginPath();
      s.arc(cx, cy, r, Math.PI, 0);
      s.lineTo(cx + r, cy + 4);
      s.lineTo(cx - r, cy + 4);
      s.clip();
      s.globalAlpha = smooth(0, 0.3, face);
      const fx = cx + side * r * 0.75;
      [-1, 1].forEach((e) => {
        const ex = fx + e * 10 * face;
        s.fillStyle = "#e9dcc6";
        s.beginPath();
        s.ellipse(ex, cy - 6, 9 * face, 9, 0, 0, TAU);
        s.fill();
        s.fillStyle = "#f2c46a";
        s.beginPath();
        s.ellipse(ex, cy - 6, 5.6 * face, 5.6, 0, 0, TAU);
        s.fill();
        s.fillStyle = "#121a27";
        s.beginPath();
        s.ellipse(ex, cy - 6, 2.8 * face, 2.8, 0, 0, TAU);
        s.fill();
        if (blink > 0.02) {
          s.fillStyle = "#5b4a63";
          s.beginPath();
          s.ellipse(ex, cy - 6 - 9 * (1 - blink), 9.5 * face, 9 * blink + 0.5, 0, 0, TAU);
          s.fill();
        }
      });
      s.fillStyle = "#e0a95a";
      s.beginPath();
      s.moveTo(fx - 3 * face, cy + 1);
      s.lineTo(fx + 3 * face, cy + 1);
      s.lineTo(fx, cy + 6);
      s.fill();
      s.restore();
    }
    s.globalAlpha = 1;
    if (ext > 0.01) {
      let a = Math.atan2(giantNow.y - (y + (cy - 6) * k), giantNow.x - (x + (cx + 10) * k));
      a = clamp(a, -Math.PI + 0.35, -0.35);
      const bx = cx + 10;
      const by = cy - 6;
      const tx = bx + Math.cos(a) * 30 * ext;
      const ty = by + Math.sin(a) * 30 * ext;
      s.strokeStyle = "#b8894a";
      s.lineWidth = 5;
      s.lineCap = "butt";
      s.beginPath();
      s.moveTo(bx, by);
      s.lineTo(tx, ty);
      s.stroke();
      s.strokeStyle = "#8a5f2c";
      s.lineWidth = 6.5;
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

  // 13 Glowing mushroom house with a black cat: the cap breathes light every
  // 4.8 s, spores puff from the chimney every 0.9 s and two light moths circle
  // the cap; the cat's eyes glow, it blinks and swings a spring tail.
  function drawMushroom(s, f, hill, top, h) {
    const k = (115 * u) / 120;
    const x = v.desk ? v.W - 90 : v.W * 0.82;
    const y = groundAt(hill, top, h, x, f) + 4 * u;
    const warm = 0.55 + 0.4 * breathe(f.t, 4.8);
    s.save();
    s.translate(x - 60 * k, y - 110 * k);
    s.scale(k, k);
    const moths = (back) =>
      [[0, 7], [2.6, 9]].forEach(([p, per]) => {
        const a = (f.t / per) * TAU + p;
        if (Math.sin(a) < 0 !== back) return;
        const bx = 60 + Math.cos(a) * 70;
        const by = 34 + Math.sin(a) * 18 + Math.sin(f.t * 3 + p) * 3;
        const open = 0.25 + 0.75 * Math.abs(Math.sin(f.t * 11 + p));
        s.globalAlpha = back ? 0.5 : 0.9;
        drawAt(s, p ? violetGlow : tealGlow, bx, by, 16);
        s.fillStyle = "#e9f2ff";
        s.beginPath();
        s.ellipse(bx - 3 * open, by, 3.6 * open, 3, -0.4, 0, TAU);
        s.ellipse(bx + 3 * open, by, 3.6 * open, 3, 0.4, 0, TAU);
        s.fill();
        s.globalAlpha = 1;
      });
    moths(true);
    s.globalAlpha = 0.5 * warm;
    drawAt(s, tealGlow, 60, 40, 170, 110);
    s.globalAlpha = 1;
    for (let i = 0; i < 5; i++) {
      const q = wrap(f.t / 4.5 + i / 5, 1);
      s.globalAlpha = 0.7 * (1 - q) * smooth(0, 0.12, q);
      drawAt(s, i % 2 ? violetGlow : tealGlow, 90 + q * 18 + Math.sin(q * 5 + i) * 4, 6 - q * 40, 6 + q * 14);
    }
    s.globalAlpha = 1;
    s.drawImage(house, 0, 0, 120, 110);
    s.globalAlpha = 0.25 + 0.45 * warm;
    s.globalCompositeOperation = "lighter";
    drawAt(s, tealGlow, 60, 34, 120, 60);
    s.globalCompositeOperation = "source-over";
    s.globalAlpha = warm;
    drawAt(s, lampGlow, 51, 77, 26 + 8 * warm);
    drawAt(s, lampGlow, 71, 77, 26 + 8 * warm);
    s.fillStyle = "#ffd59a";
    s.fillRect(47, 73, 8, 8);
    s.fillRect(67, 73, 8, 8);
    s.globalAlpha = 1;
    // The black cat on the cap.
    s.save();
    s.translate(46, 10);
    s.strokeStyle = "#141821";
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
    s.fillStyle = "#141821";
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
    s.strokeStyle = "rgba(142,195,181,0.5)";
    s.lineWidth = 0.8;
    s.beginPath();
    s.arc(4, -14, 5, -2.6, -0.6);
    s.stroke();
    const lid = bell(wrap(f.t, 4) / 0.25);
    [2.2, 6].forEach((ex) => {
      s.globalAlpha = 0.8 * (1 - lid);
      drawAt(s, lampGlow, ex, -14.5, 6);
      s.globalAlpha = 1;
      s.fillStyle = "#f6e27a";
      s.beginPath();
      s.ellipse(ex, -14.5, 1, Math.max(0.15, 1.4 * (1 - lid)), 0, 0, TAU);
      s.fill();
    });
    s.restore();
    moths(false);
    s.restore();
  }

  // 14 Pool of light with a crescent-moon boat crewed by a firefly: the hull
  // rocks every 3.6 s and its lantern swings 0.9 rad later; the firefly hops
  // every 1.8 s; ripples every 3.2 s, and a star fish leaps across every 7 s
  // leaving a trail of sparks.
  function drawPond(s, f, hill, top, h) {
    const ground = (x) => groundAt(hill, top, h, x, f);
    const lx = v.desk ? v.gapX - 10 : v.W * 0.3;
    const rx = 96 * u;
    const ry = 12 * u;
    const ly = Math.max(ground(lx - rx), ground(lx), ground(lx + rx)) + ry * 1.6;
    s.globalAlpha = 0.5;
    drawAt(s, tealGlow, lx, ly, rx * 2.6, ry * 4);
    s.globalAlpha = 1;
    s.fillStyle = "#1f2e3a";
    s.beginPath();
    s.ellipse(lx, ly + 1.5, rx + 6, ry + 3, 0, 0, TAU);
    s.fill();
    const water = s.createLinearGradient(0, ly - ry, 0, ly + ry);
    water.addColorStop(0, "#3d6f78");
    water.addColorStop(1, "#1d3a48");
    s.fillStyle = water;
    s.beginPath();
    s.ellipse(lx, ly, rx, ry, 0, 0, TAU);
    s.fill();
    s.globalAlpha = 0.5;
    s.fillStyle = "#cfe0ff";
    s.beginPath();
    s.ellipse(lx - rx * 0.25, ly - ry * 0.3, rx * 0.4, ry * 0.18, 0, 0, TAU);
    s.fill();
    const bx = lx + Math.sin((f.t / 10) * TAU) * 14 * u;
    s.strokeStyle = "#bfe6dc";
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
    // The leaping star fish, with sparks behind it.
    const c = wrap(f.t, 7);
    const x0 = lx + rx * 0.2;
    const x1 = lx + rx * 0.68;
    [[x0, c / 0.6], [x1, (c - 1.1) / 0.6]].forEach(([sx, q]) => {
      if (q <= 0 || q >= 1) return;
      s.globalAlpha = 0.7 * (1 - q);
      s.strokeStyle = "#bfe6dc";
      s.beginPath();
      s.ellipse(sx, ly, (4 + q * 14) * u, (1 + q * 3) * u, 0, 0, TAU);
      s.stroke();
    });
    const fishAt = (q) => [mix(x0, x1, q), ly - Math.sin(Math.PI * q) * 28 * u];
    const jk = c / 1.1;
    if (jk < 1.6) {
      for (let j = 1; j <= 8; j++) {
        const q = jk - j * 0.05;
        if (q <= 0 || q >= 1) continue;
        const [px, py] = fishAt(q);
        s.globalAlpha = 0.7 * (1 - j / 9) * (1 - smooth(1, 1.6, jk));
        drawAt(s, spark, px, py, (8 - j * 0.6) * u);
      }
    }
    if (jk < 1) {
      const [px, py] = fishAt(jk);
      s.globalAlpha = 1;
      s.save();
      s.translate(px, py);
      s.rotate(jk * TAU);
      s.scale(u, u);
      drawAt(s, lampGlow, 0, 0, 22);
      s.fillStyle = "#ffe7a8";
      s.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 3 : 7.5;
        s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      s.closePath();
      s.fill();
      s.restore();
    }
    s.globalAlpha = 1;
    const rock = (f.t / 3.6) * TAU;
    const hull = Math.sin(rock) * 0.06;
    const swing = Math.sin(rock - 0.9) * 0.22;
    s.save();
    s.translate(bx, ly - 2 * u);
    s.rotate(hull);
    s.scale(u * 1.15, u * 1.15);
    // Crescent hull.
    s.fillStyle = "#f3e2b8";
    s.beginPath();
    s.arc(0, -14, 20, 0.25, Math.PI - 0.25);
    s.arc(0, -22, 22, Math.PI - 0.55, 0.55, true);
    s.closePath();
    s.fill();
    s.strokeStyle = "rgba(200,160,90,0.7)";
    s.lineWidth = 0.8;
    s.stroke();
    // The mast and its swinging lantern.
    s.strokeStyle = "#8a7a62";
    s.lineWidth = 1.4;
    s.beginPath();
    s.moveTo(0, -2);
    s.lineTo(0, -30);
    s.lineTo(8, -30);
    s.stroke();
    s.save();
    s.translate(8, -30);
    s.rotate(swing);
    s.lineWidth = 0.8;
    s.beginPath();
    s.moveTo(0, 0);
    s.lineTo(0, 6);
    s.stroke();
    s.globalAlpha = 0.6 + 0.3 * breathe(f.t, 1.8);
    drawAt(s, lampGlow, 0, 10, 26);
    s.globalAlpha = 1;
    s.fillStyle = "#ffd98a";
    s.fillRect(-2.6, 6, 5.2, 7);
    s.fillStyle = "#5a4a3a";
    s.fillRect(-3.2, 5, 6.4, 1.4);
    s.restore();
    // The crew: a firefly keeping the lantern, hopping every 1.8 s (twin of
    // the sunrise frog).
    const hop = Math.sin((f.t / 1.8) * TAU) * 0.8;
    const fy = -7 + hop;
    s.globalAlpha = 0.55 + 0.35 * breathe(f.t, 1.8);
    drawAt(s, lampGlow, -14, fy + 1, 18);
    s.globalAlpha = 0.7;
    s.fillStyle = "rgba(220,235,255,0.8)";
    const flutter = 0.6 + 0.4 * Math.abs(Math.sin(f.t * TAU * 6));
    s.beginPath();
    s.ellipse(-9, fy - 4, 4.2 * flutter, 2, -0.5, 0, TAU);
    s.ellipse(-6, fy - 4, 4.2 * flutter, 2, 0.4, 0, TAU);
    s.fill();
    s.globalAlpha = 1;
    s.fillStyle = "#ffe08a";
    s.beginPath();
    s.ellipse(-13, fy + 1, 3.6, 3, 0.3, 0, TAU);
    s.fill();
    s.fillStyle = "#2b3550";
    s.beginPath();
    s.ellipse(-8, fy, 4.6, 3.4, 0, 0, TAU);
    s.fill();
    s.beginPath();
    s.arc(-3.4, fy - 1.6, 2.8, 0, TAU);
    s.fill();
    s.fillStyle = "#fff";
    s.beginPath();
    s.arc(-2.6, fy - 2.2, 1.1, 0, TAU);
    s.fill();
    s.strokeStyle = "#2b3550";
    s.lineWidth = 0.8;
    s.beginPath();
    s.moveTo(-3, fy - 4);
    s.quadraticCurveTo(-2, fy - 8, 0.5, fy - 8.5);
    s.stroke();
    s.restore();
  }

  // ---- Sky objects (veiled behind the text columns).

  // 15 Ringed giant: rings in front and behind, a moon passing behind it.
  function drawGiant(g, f) {
    const r = 120 * u;
    const y = sy(0.24, f) + Math.sin((f.t / 8) * TAU) * 4 - f.py * 16;
    const x = zoneR(r * 2) - f.px * 16;
    giantNow = { x, y };
    const p = use("giant", f);
    if (!p || !seen(y, r * 2.4)) return;
    if (!f.hold) p.a.turn(f.t, 10);
    g.globalAlpha = p.k * f.enter;
    const half = (front) => {
      g.save();
      g.translate(x, y);
      g.rotate(-0.38);
      g.beginPath();
      g.rect(-r * 3, front ? 0 : -r * 3, r * 6, r * 3);
      g.clip();
      g.scale(1, 0.27);
      g.drawImage(ring, -r * 2.3, -r * 2.3, r * 4.6, r * 4.6);
      g.restore();
    };
    half(false);
    drawAt(g, p.a.canvas, x, y, r * 2);
    half(true);
    const m = (f.t / 10) * TAU + 0.6;
    const mx = Math.cos(m) * r * 2.4;
    const my = Math.sin(m) * r * 0.45;
    if (!(Math.sin(m) < 0 && Math.abs(mx) < r))
      drawAt(g, balls[3], x + mx * 0.93 + my * 0.37, y - mx * 0.37 + my * 0.93, r * 0.2);
    g.globalAlpha = 1;
  }

  // 16 Orrery with 42 its comet: four planets on Kepler-like orbits leaving
  // glowing arcs; the comet's twin tails (50–160 px) always point away from
  // the sun and grow brighter and longer as it swings close; its core blinks
  // every 0.9 s and a trail of 4–10 ice fragments grows near the sun.
  function cometAt(t, R) {
    const e = 0.45;
    const A = R * 1.6;
    const M = (TAU * t) / 10;
    const E = M + e * Math.sin(M) + 0.5 * e * e * Math.sin(2 * M);
    return { px: A * (Math.cos(E) - e), pz: A * Math.sqrt(1 - e * e) * Math.sin(E), near: (1 + Math.cos(E)) / 2 };
  }

  function drawOrrery(g, f) {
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
    const now = cometAt(f.t, R);
    const comet = () => {
      const [cx, cy] = project(now);
      const dx = cx - x;
      const dy = cy - y;
      const d = Math.hypot(dx, dy) || 1;
      const len = (50 + 110 * now.near) * u;
      const a = f.enter * (0.35 + 0.65 * now.near);
      streak(g, cx, cy, dx / d, dy / d, len, 5 * u, "255,214,170", a * 0.6);
      const bend = 0.22;
      streak(
        g,
        cx,
        cy,
        (dx / d) * Math.cos(bend) - (dy / d) * Math.sin(bend),
        (dx / d) * Math.sin(bend) + (dy / d) * Math.cos(bend),
        len * 1.25,
        3 * u,
        TEAL,
        a * 0.7,
      );
      // Ice fragments trail the head: 4 far from the sun, up to 10 close in.
      const n = Math.round(4 + 6 * now.near);
      g.fillStyle = "#e4f3ff";
      for (let i = 0; i < n; i++) {
        const q = wrap(f.t / 1.2 + i / n, 1);
        const along = (8 + q * len * 0.7) ;
        const side = (hash(i + 3) - 0.5) * 10 * u * (0.4 + q);
        const fx = cx + (dx / d) * along - (dy / d) * side;
        const fy = cy + (dy / d) * along + (dx / d) * side;
        g.globalAlpha = a * (1 - q) * 0.9;
        g.save();
        g.translate(fx, fy);
        g.rotate(f.t * 2 + i);
        const z = (1.2 + hash(i) * 1.6) * u;
        g.fillRect(-z, -z * 0.7, z * 2, z * 1.4);
        g.restore();
      }
      const blink = breathe(f.t, 0.9);
      g.globalAlpha = a;
      drawAt(g, softStar, cx, cy, (18 + 14 * now.near) * u * (0.85 + 0.3 * blink));
      g.globalAlpha = f.enter * (0.6 + 0.4 * blink);
      drawAt(g, spark, cx, cy, (8 + 4 * blink) * u);
    };
    if (now.pz < 0) comet();
    g.save();
    g.translate(x, y);
    g.rotate(TILT);
    g.globalAlpha = f.enter;
    const bodies = [0.3, 0.5, 0.74, 1].map((k, i) => {
      const rx = R * k * mix(0.5, 1, f.enter);
      const a = (TAU * f.t) / [1.6, 3.5, 6.4, 10][i] + i * 2.1 + 0.8;
      g.strokeStyle = `rgba(${IVORY},0.17)`;
      g.lineWidth = 0.8;
      g.beginPath();
      g.ellipse(0, 0, rx, rx * 0.34, 0, 0, TAU);
      g.stroke();
      for (let s = 0; s < 6; s++) {
        g.strokeStyle = `rgba(${i === 1 ? TEAL : IVORY},${(0.42 * (1 - s / 6)).toFixed(3)})`;
        g.lineWidth = 1.4;
        g.beginPath();
        g.ellipse(0, 0, rx, rx * 0.34, 0, a - (s + 1) * 0.12, a - s * 0.12);
        g.stroke();
      }
      return { x: Math.cos(a) * rx, y: Math.sin(a) * rx * 0.34, z: Math.sin(a), i };
    });
    const body = (b) => {
      const size = [9, 12, 16, 11][b.i] * (1 + b.z * 0.16) * (R / 115);
      drawAt(g, balls[b.i], b.x, b.y, size, size, Math.atan2(-b.y, -b.x) + Math.PI);
    };
    bodies.filter((b) => b.z < 0).forEach(body);
    const pulse = 1 + Math.sin((TAU * f.t) / 7) * 0.04;
    drawAt(g, sunGlow, 0, 0, R * 0.78 * pulse);
    g.fillStyle = "#fff0d6";
    g.beginPath();
    g.arc(0, 0, R * 0.07 * pulse, 0, TAU);
    g.fill();
    bodies.filter((b) => b.z >= 0).forEach(body);
    g.restore();
    if (now.pz >= 0) comet();
    g.globalAlpha = 1;
  }

  // 17 Eclipse: the corona breathes ±6 % every 4 s and a diamond ring glint
  // runs once round the rim every 8 s.
  function drawEclipse(g, f) {
    const r = 40 * u;
    const y = sy(1.2, f) - f.py * 14;
    if (!seen(y, r * 4)) return;
    const x = (v.desk ? v.W - Math.max((v.W - v.right) / 2, r * 1.4) : v.W - r * 1.6) - f.px * 14;
    const breath = 1 + 0.06 * Math.sin((f.t / 4) * TAU);
    g.globalAlpha = f.enter * 0.8;
    drawAt(g, coronaGlow, x, y, r * 6 * breath);
    g.globalAlpha = f.enter * 0.75;
    drawAt(g, streamers, x, y, r * 6.5 * breath, r * 6.5 * breath, (f.t / 10) * TAU * 0.1 + 0.3);
    g.globalAlpha = f.enter;
    g.fillStyle = "#04060a";
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(255,244,226,0.7)";
    g.lineWidth = 1.2;
    g.stroke();
    const ang = 2.2 + (f.t / 8) * TAU;
    const gl = 0.25 + 0.75 * Math.pow(breathe(f.t, 8, 2), 3);
    const dx = x + Math.cos(ang) * r;
    const dy = y + Math.sin(ang) * r;
    g.globalAlpha = f.enter * gl;
    drawAt(g, diamond, dx, dy, r * 1.6);
    drawAt(g, diamond, dx, dy, r * 2.8 * gl, 2.5, ang + Math.PI / 2);
    g.globalAlpha = 1;
  }

  // 18 Mining asteroid: floats and tilts over 8 s; the drill turns every
  // 0.8 s, the vent puffs vapour every 1.2 s, nine ore chunks flow to the
  // docked cargo craft (1.6 s each), and three lamps blink a 1.6 s pattern.
  function drawMine(g, f) {
    const m = use("mine", f);
    const w = 180 * u;
    const s = w / 220;
    const y = sy(1.55, f) + Math.sin((f.t / 8) * TAU) * 6 - f.py * 11;
    if (!m || !seen(y, 110 * s)) return;
    const x = zoneG(w, 1) - f.px * 11;
    g.save();
    g.translate(x, y);
    g.rotate(-0.12 + Math.sin((f.t / 8) * TAU) * 0.03);
    g.scale(s, s);
    g.globalAlpha = f.enter * m.k;
    g.save();
    g.beginPath();
    g.rect(-110, -75, 196, 150);
    g.clip();
    g.drawImage(m.a, -110, -75, 220, 150);
    g.restore();
    g.save();
    g.translate(76, -7);
    g.rotate(Math.sin((f.t / 4) * TAU) * 0.025);
    g.beginPath();
    g.rect(10, -68, 34, 150);
    g.clip();
    g.drawImage(m.a, -186, -68, 220, 150);
    g.restore();
    g.save();
    g.translate(0, -67);
    g.rotate(wrap(f.t / 0.8, 1) * TAU);
    g.strokeStyle = "#ece9e2";
    g.lineWidth = 2;
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * TAU) / 3;
      g.moveTo(0, 0);
      g.lineTo(Math.cos(a) * 7, Math.sin(a) * 7);
    }
    g.stroke();
    g.restore();
    for (let i = 0; i < 6; i++) {
      const k = wrap(f.t / 1.2 + i / 6, 1);
      g.globalAlpha = f.enter * m.k * bell(k) * 0.5;
      drawAt(g, softStar, (i % 2 ? 1 : -1) * k * 22, -60 - k * 18, 8 + k * 18);
    }
    // Nine ore chunks flow along an arc to the cargo ship, 1.6 s each.
    for (let i = 0; i < 9; i++) {
      const k = wrap(f.t / 1.6 + i / 9, 1);
      const ox = mix(-30, 84, k);
      const oy = 18 - Math.sin(k * Math.PI) * 26;
      g.globalAlpha = f.enter * m.k * Math.min(1, bell(k) * 2);
      g.fillStyle = i % 3 ? "#9fb6d8" : "#ffd98a";
      g.save();
      g.translate(ox, oy);
      g.rotate(k * TAU + i);
      g.fillRect(-2.4, -2, 4.8, 4);
      g.restore();
    }
    [[-36, -47, 0], [44, -39, 0.53], [4, -22, 1.07]].forEach(([lx, ly, off]) => {
      const k = wrap(f.t + off, 1.6);
      const on = Math.max(bell(k / 0.32), bell((k - 0.44) / 0.32));
      const lamp = 0.25 + 0.75 * on;
      g.globalAlpha = f.enter * m.k * lamp;
      drawAt(g, lampGlow, lx, ly, 16 + 30 * lamp);
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 19 Asteroid belt: 46 rocks on a wide ellipse, each spinning.
  function drawBelt(g, f) {
    const y = sy(1.75, f);
    const rx = Math.max(v.W * 0.62, 420 * u);
    if (!seen(y, v.H * 0.4)) return;
    g.globalAlpha = 0.9 * f.enter;
    belt.forEach((b) => {
      const a = b.a + f.t * b.w;
      const ex = Math.cos(a) * rx * b.d;
      const ey = Math.sin(a) * rx * 0.2 * b.d;
      const nearK = 1 + Math.sin(a) * 0.4;
      const s = b.s * nearK * (v.desk ? 1 : 0.8) * 0.8;
      drawAt(
        g,
        b.img,
        v.W * 0.5 + ex * 0.97 + ey * 0.25 - f.px * 10 * nearK,
        y - ex * 0.25 + ey * 0.97 - f.py * 10 * nearK,
        s,
        s,
        f.t * b.spin + b.a,
      );
    });
    g.globalAlpha = 1;
  }

  // 20 Ring station: the wheel turns every 10 s round a still core; eight
  // gimbal habitat modules swing on the rim every 2.5 s; red and green rim
  // lights breathe in turn.
  function drawStation(g, f) {
    const st = use("station", f);
    const R = 100 * u;
    const y = sy(2.1, f) - f.py * 12;
    if (!st || !seen(y, R * 2)) return;
    const [wheel, core] = st.a;
    const x = zoneG(R * 2.2, -1) - f.px * 12;
    const spin = wrap(f.t / 10, 1) * TAU;
    const flat = 0.42;
    g.save();
    g.translate(x, y);
    g.rotate(-0.22);
    g.globalAlpha = st.k * f.enter;
    const half = (front) => {
      g.save();
      g.beginPath();
      g.rect(-R * 2, front ? 0 : -R * 2, R * 4, R * 2);
      g.clip();
      g.scale(1, flat);
      g.rotate(spin);
      g.drawImage(wheel, -R, -R, R * 2, R * 2);
      g.restore();
    };
    half(false);
    g.drawImage(core, -R * 1.6, -R * 0.43, R * 3.2, R * 0.86);
    half(true);
    // Eight gimbal habitat modules hang off the rim, swinging every 2.5 s.
    for (let i = 0; i < 8; i++) {
      const a = spin + (i * TAU) / 8;
      const hx = Math.cos(a) * R * 1.02;
      const hy = Math.sin(a) * R * 1.02 * flat;
      const swing = Math.sin((f.t / 2.5) * TAU + i * 0.8) * 0.45;
      g.globalAlpha = st.k * f.enter * (Math.sin(a) > 0 ? 1 : 0.55);
      g.save();
      g.translate(hx, hy);
      g.rotate(swing);
      g.strokeStyle = "#9aa6bd";
      g.lineWidth = 1.2 * u;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, 9 * u);
      g.stroke();
      g.fillStyle = "#d9dfeb";
      g.beginPath();
      g.ellipse(0, 13 * u, 5 * u, 4 * u, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#ffe6a8";
      g.fillRect(-1.6 * u, 12 * u, 3.2 * u, 2 * u);
      g.restore();
    }
    for (let i = 0; i < 8; i++) {
      const a = spin + (i * TAU) / 8 + 0.4;
      const on = Math.pow(breathe(f.t, 1.8, i % 2 ? 0.9 : 0), 1.6);
      g.globalAlpha = st.k * f.enter * (0.2 + 0.8 * on);
      drawAt(g, i % 2 ? greenLight : redLight, Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9 * flat, (6 + on * 10) * u);
    }
    g.restore();
    g.globalAlpha = 1;
  }

  // 21 Star Whale (~300 px) carrying an observatory island: its fins stroke
  // every 6 s and its head turns over 10 s; three crystal spires sway on a
  // 3.4 s + 1.6 s pair, pushed by each gust; stardust flows up from the
  // blowhole as dashed lines and gathers in a mist that breathes every
  // 2.4 s under a small aurora.
  function drawWhale(g, f) {
    const w = 300 * u;
    const y = sy(2.55, f) + Math.sin((f.t / 6) * TAU) * 5 - f.py * 13;
    if (!seen(y, w * 0.6)) return;
    const x = zoneG(w, 1) - f.px * 13;
    const stroke = Math.sin((f.t / 6) * TAU);
    const turn = Math.sin((f.t / 10) * TAU);
    const kick = gustKick(f.t);
    g.save();
    g.translate(x, y);
    g.scale(u, u);
    g.rotate(-0.06 + turn * 0.04);
    g.globalAlpha = f.enter;
    // Blowhole stardust and the mist with its aurora.
    const bx = 62;
    const by = -30;
    const mist = breathe(f.t, 2.4);
    const mx = bx + 6;
    const my = by - 86;
    for (let i = 0; i < 4; i++) {
      const hue = i % 2 ? "167,155,230" : TEAL;
      g.globalAlpha = f.enter * (0.18 + 0.2 * mist);
      const ag = g.createLinearGradient(0, my - 40, 0, my + 6);
      ag.addColorStop(0, `rgba(${hue},0)`);
      ag.addColorStop(0.6, `rgba(${hue},0.8)`);
      ag.addColorStop(1, `rgba(${hue},0)`);
      g.strokeStyle = ag;
      g.lineWidth = 5;
      g.beginPath();
      const ax = mx - 24 + i * 16;
      g.moveTo(ax, my + 4);
      g.quadraticCurveTo(ax + Math.sin(f.t * 1.4 + i) * 8, my - 18, ax + Math.sin(f.t * 0.9 + i * 2) * 6, my - 40);
      g.stroke();
    }
    g.globalAlpha = f.enter * (0.35 + 0.3 * mist);
    drawAt(g, tealGlow, mx, my, 70 + 26 * mist);
    g.globalAlpha = f.enter * (0.5 + 0.3 * mist);
    drawAt(g, softStar, mx, my, 30 + 12 * mist);
    g.setLineDash([3, 6]);
    g.lineDashOffset = -f.t * 24;
    g.lineWidth = 1.3;
    g.strokeStyle = `rgba(${IVORY},0.75)`;
    for (let i = 0; i < 3; i++) {
      const spread = (i - 1) * 20;
      g.globalAlpha = f.enter * 0.75;
      g.beginPath();
      g.moveTo(bx, by);
      g.bezierCurveTo(bx + spread * 0.2, by - 30, mx + spread * 0.9, my + 40, mx + spread, my + 6);
      g.stroke();
    }
    g.setLineDash([]);
    g.lineDashOffset = 0;
    // Tail flukes, stroking with the fins.
    g.globalAlpha = f.enter;
    g.save();
    g.translate(-120, 4);
    g.rotate(stroke * 0.22);
    g.fillStyle = "#2a3a66";
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-14, -8, -30, -30, -42, -34);
    g.quadraticCurveTo(-32, -10, -24, 0);
    g.quadraticCurveTo(-32, 10, -42, 30);
    g.bezierCurveTo(-30, 26, -14, 8, 0, 4);
    g.fill();
    g.restore();
    // Body.
    const head = turn * 5;
    const body = g.createLinearGradient(0, -44, 0, 40);
    body.addColorStop(0, "#3b5590");
    body.addColorStop(0.55, "#243866");
    body.addColorStop(1, "#8fa9d8");
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(-124, 2);
    g.bezierCurveTo(-90, -30, -20, -44, 60, -38 + head * 0.4);
    g.bezierCurveTo(110, -34 + head, 134, -14 + head, 132, 6 + head);
    g.bezierCurveTo(128, 26 + head, 96, 38, 50, 38);
    g.bezierCurveTo(-10, 38, -80, 26, -124, 8);
    g.closePath();
    g.fill();
    // Belly grooves and constellation dots.
    g.strokeStyle = "rgba(207,224,255,0.35)";
    g.lineWidth = 0.8;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(20 + i * 2, 24 + i * 3);
      g.quadraticCurveTo(70, 30 + i * 2 + head * 0.5, 118, 14 + i * 3 + head);
      g.stroke();
    }
    [[-90, -8], [-60, -18], [-30, -22], [0, -14], [24, -22], [40, 6], [-10, 10], [-50, 6]].forEach(([sx, sy2], i) => {
      g.globalAlpha = f.enter * (0.5 + 0.5 * breathe(f.t, 3.2, i / 8));
      drawAt(g, spark, sx, sy2, 7);
    });
    g.globalAlpha = f.enter;
    // Eye.
    g.fillStyle = "#e9f1ff";
    g.beginPath();
    g.arc(104, 2 + head, 3, 0, TAU);
    g.fill();
    g.fillStyle = "#0e1630";
    g.beginPath();
    g.arc(104.8 + turn * 0.8, 2 + head, 1.6, 0, TAU);
    g.fill();
    // Pectoral fin.
    g.save();
    g.translate(56, 26);
    g.rotate(0.5 + stroke * 0.35);
    g.fillStyle = "#33508a";
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(-8, 14, -22, 30, -36, 34);
    g.bezierCurveTo(-24, 20, -12, 8, -10, 0);
    g.fill();
    g.restore();
    // Observatory island on the back: rock, dome and crystal spires.
    g.fillStyle = "#5a5f78";
    g.beginPath();
    g.moveTo(-50, -34);
    g.bezierCurveTo(-40, -56, 30, -60, 44, -38);
    g.closePath();
    g.fill();
    g.fillStyle = "#3d7a6c";
    g.beginPath();
    g.moveTo(-48, -40);
    g.bezierCurveTo(-36, -58, 28, -62, 42, -42);
    g.bezierCurveTo(20, -50, -20, -50, -48, -40);
    g.fill();
    [[-34, -46, 22, 0], [-24, -50, 30, 1], [-14, -48, 18, 2]].forEach(([cx, cy, ch, i]) => {
      const sw =
        Math.sin((f.t / 3.4) * TAU + i * 1.3) * 0.08 + Math.sin((f.t / 1.6) * TAU + i) * 0.03 + kick * 0.14;
      g.save();
      g.translate(cx, cy);
      g.rotate(sw);
      const cg = g.createLinearGradient(-4, -ch, 4, 0);
      cg.addColorStop(0, "#f2ecff");
      cg.addColorStop(1, "#8f7fd8");
      g.fillStyle = cg;
      g.beginPath();
      g.moveTo(-4, 0);
      g.lineTo(-3, -ch * 0.7);
      g.lineTo(0, -ch);
      g.lineTo(3, -ch * 0.7);
      g.lineTo(4, 0);
      g.fill();
      g.globalAlpha = f.enter * (0.4 + 0.4 * breathe(f.t, 3.4, i / 3));
      drawAt(g, violetGlow, 0, -ch * 0.6, 26);
      g.globalAlpha = f.enter;
      g.restore();
    });
    g.fillStyle = "#d9dfeb";
    g.beginPath();
    g.arc(14, -50, 12, Math.PI, TAU);
    g.fill();
    g.fillRect(2, -50, 24, 4);
    g.fillStyle = "#2b3550";
    g.save();
    g.translate(14, -50);
    g.rotate(-0.6 + turn * 0.3);
    g.fillRect(-1.6, -12, 3.2, 10);
    g.restore();
    g.globalAlpha = f.enter * (0.5 + 0.4 * breathe(f.t, 2.4));
    drawAt(g, lampGlow, 22, -48, 14);
    g.restore();
    g.globalAlpha = 1;
  }

  // 22 Butterfly solar sail: floats ±20 px (10 s) and ±14 px (7 s), tilts
  // over 8 s; silver wings breathe over 7 s, a sheen glides across them,
  // three tail light filaments wave behind, and the solar wind makes the
  // wings billow and spring back.
  function drawSail(g, f) {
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
    g.rotate(lean);
    const wing = (side, upper) => {
      g.save();
      g.scale(side * (1 + 0.1 * swell), 1 + 0.06 * swell);
      g.transform(1, 0.05 * swell * (upper ? 1 : -1), 0, 1, 0, 0);
      g.beginPath();
      if (upper) {
        g.moveTo(3, -4);
        g.bezierCurveTo(20, -60, 76, -64, 84, -30);
        g.bezierCurveTo(88, -12, 50, -2, 3, 0);
      } else {
        g.moveTo(3, 2);
        g.bezierCurveTo(40, 4, 70, 18, 60, 46);
        g.bezierCurveTo(50, 66, 14, 40, 3, 8);
      }
      g.closePath();
      const sheet = g.createLinearGradient(0, -40, 80, 40);
      sheet.addColorStop(0, "#eef2fa");
      sheet.addColorStop(0.5, "#aab6c9");
      sheet.addColorStop(1, "#d9e1ee");
      g.fillStyle = sheet;
      g.fill();
      g.strokeStyle = "rgba(207,224,255,0.9)";
      g.lineWidth = 1.2;
      g.stroke();
      g.save();
      g.clip();
      g.strokeStyle = "rgba(90,110,140,0.35)";
      g.lineWidth = 0.7;
      for (let i = 1; i < 6; i++) {
        g.beginPath();
        g.moveTo(3, upper ? -2 : 4);
        g.lineTo(i * 16, upper ? -70 + i * 6 : 60 - i * 6);
        g.stroke();
      }
      g.globalAlpha = f.enter * 0.55;
      drawAt(g, iceHalo, 10 + 66 * breathe(f.t, 7), upper ? -26 : 20, 60);
      g.restore();
      g.restore();
    };
    [-1, 1].forEach((side) => {
      wing(side, false);
      wing(side, true);
    });
    // Three tail light filaments trail and wave behind the body.
    g.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const off = (i - 1) * 4;
      g.globalAlpha = f.enter * (0.35 + 0.25 * breathe(f.t, 2.4, i / 3));
      g.strokeStyle = i === 1 ? "#cfe0ff" : "#9fe3ff";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(off, 20);
      for (let k = 1; k <= 8; k++) {
        const yy = 20 + k * 7;
        const xx = off * (1 + k * 0.25) + Math.sin(f.t * 2.2 - k * 0.6 + i) * k * 0.9;
        g.lineTo(xx, yy);
      }
      g.stroke();
    }
    g.globalAlpha = f.enter;
    g.fillStyle = "#4b5567";
    g.beginPath();
    g.ellipse(0, 2, 4.5, 20, 0, 0, TAU);
    g.fill();
    g.strokeStyle = "#cfe0ff";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(-1.5, -16);
    g.quadraticCurveTo(-8, -30, -14, -32);
    g.moveTo(1.5, -16);
    g.quadraticCurveTo(8, -30, 14, -32);
    g.stroke();
    [-14, 14].forEach((ax) => {
      g.globalAlpha = f.enter * (0.5 + 0.5 * breathe(f.t, 1.8, ax > 0 ? 0.9 : 0));
      drawAt(g, ax > 0 ? greenLight : redLight, ax, -32, 10);
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 23 Living world with a satellite on a low orbit, passing behind it.
  function drawWorld(g, f) {
    const p = use("world", f);
    const r = 120 * u;
    const y = sy(3.4, f) - f.py * 16;
    if (!p || !seen(y, r * 2)) return;
    const x = zoneR(r * 2) - f.px * 16;
    if (!f.hold) p.a.turn(f.t, 10);
    const a = (TAU * f.t) / 8;
    const sat = { x: x + Math.cos(a) * r * 1.3, y: y + r * 0.25 + Math.sin(a) * r * 0.3, z: Math.sin(a) };
    const drawSat = () => {
      g.save();
      g.translate(sat.x, sat.y);
      g.rotate(0.22);
      g.scale(u * (0.9 + 0.1 * sat.z), u * (0.9 + 0.1 * sat.z));
      g.fillStyle = "#6f8fc9";
      g.fillRect(-14, -2.4, 9, 4.8);
      g.fillRect(5, -2.4, 9, 4.8);
      g.fillStyle = "#ece9e2";
      g.fillRect(-4, -3.5, 8, 7);
      g.restore();
    };
    g.globalAlpha = 0.5 * p.k * f.enter;
    drawAt(g, tealGlow, x - r * 0.12, y - r * 0.1, r * 3.1);
    g.globalAlpha = p.k * f.enter * 0.55;
    if (sat.z < 0) drawSat();
    g.globalAlpha = p.k * f.enter;
    drawAt(g, p.a.canvas, x, y, r * 2);
    if (sat.z >= 0) drawSat();
    g.globalAlpha = 1;
  }

  // 24 Space telescope: a gold glint runs round the mirror, segment by
  // segment, one sweep every 5.4 s.
  function drawTelescope(g, f) {
    const tl = use("telescope", f);
    const s = (150 * u) / 200;
    const y = sy(3.88, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 10;
    if (!tl || !seen(y, 100 * s)) return;
    const x = zoneG(150 * u, 1) - f.px * 10;
    g.save();
    g.translate(x, y);
    g.rotate(-0.18 + Math.sin((f.t / 5) * TAU) * 0.04);
    g.scale(s, s);
    g.globalAlpha = f.enter * tl.k;
    g.drawImage(tl.a, -100, -85, 200, 170);
    MIRROR.forEach(([mx, my], i) => {
      const on = bell(wrap(f.t - i * 0.2, 5.4) / 0.7);
      if (on < 0.01) return;
      g.globalAlpha = f.enter * tl.k * on;
      drawAt(g, goldGlint, mx, my - 23, 30);
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // 25 Moon Crystal Lotus (⌀125 px): the flower head turns over 10 s and
  // its leaves sway every 4 s; a firefly orbits it every 8 s, passing behind
  // and in front, its wings beating at 15 Hz.
  function drawLotus(g, f) {
    const r = 62 * u;
    const y = sy(4.35, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 12;
    if (!seen(y, r * 3)) return;
    const x = zoneG(r * 2, -1) - f.px * 12;
    const k = r / 62;
    const a = (TAU * f.t) / 8;
    const fx = x + Math.cos(a) * r * 1.5;
    const fy = y - 8 * k + Math.sin(a) * r * 0.4 + Math.sin(f.t * 5) * 2 * k;
    const firefly = () => {
      const beat = Math.abs(Math.sin(f.t * TAU * 15));
      const z = 0.8 + 0.2 * Math.sin(a);
      g.globalAlpha = f.enter * (0.5 + 0.3 * breathe(f.t, 1.8));
      drawAt(g, lampGlow, fx, fy, 22 * k * z);
      g.globalAlpha = f.enter * 0.7;
      g.fillStyle = "rgba(220,235,255,0.85)";
      g.beginPath();
      g.ellipse(fx - 2 * k, fy - 3 * k, 3.4 * k * z * (0.3 + 0.7 * beat), 1.6 * k * z, -0.5, 0, TAU);
      g.ellipse(fx + 2 * k, fy - 3 * k, 3.4 * k * z * (0.3 + 0.7 * beat), 1.6 * k * z, 0.5, 0, TAU);
      g.fill();
      g.globalAlpha = f.enter;
      g.fillStyle = "#ffe08a";
      g.beginPath();
      g.arc(fx, fy, 2 * k * z, 0, TAU);
      g.fill();
    };
    if (Math.sin(a) < 0) firefly();
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.globalAlpha = f.enter * (0.55 + 0.2 * breathe(f.t, 4));
    drawAt(g, violetGlow, 0, -10, 190);
    g.globalAlpha = f.enter;
    // Leaves at the base, swaying every 4 s.
    [-1, 1].forEach((side, i) => {
      g.save();
      g.translate(side * 8, 26);
      g.rotate(side * (0.25 + Math.sin((f.t / 4) * TAU + i * 1.4) * 0.12));
      const lg = g.createLinearGradient(0, 0, side * 60, 0);
      lg.addColorStop(0, "#3f8a78");
      lg.addColorStop(1, "#8ec3b5");
      g.fillStyle = lg;
      g.beginPath();
      g.moveTo(0, 0);
      g.bezierCurveTo(side * 20, -16, side * 50, -14, side * 62, 2);
      g.bezierCurveTo(side * 44, 14, side * 18, 12, 0, 0);
      g.fill();
      g.strokeStyle = "rgba(220,245,236,0.45)";
      g.lineWidth = 0.8;
      g.beginPath();
      g.moveTo(0, 0);
      g.quadraticCurveTo(side * 30, -4, side * 58, 2);
      g.stroke();
      g.restore();
    });
    // The crystal head, turning over 10 s.
    g.save();
    g.translate(0, 22);
    g.rotate(Math.sin((f.t / 10) * TAU) * 0.14);
    const petal = (ang, len, wid, c0, c1) => {
      g.save();
      g.rotate(ang);
      const pg = g.createLinearGradient(0, 0, 0, -len);
      pg.addColorStop(0, c0);
      pg.addColorStop(1, c1);
      g.fillStyle = pg;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(-wid, -len * 0.55);
      g.lineTo(0, -len);
      g.lineTo(wid, -len * 0.55);
      g.closePath();
      g.fill();
      g.strokeStyle = "rgba(242,236,255,0.6)";
      g.lineWidth = 0.7;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(0, -len);
      g.stroke();
      g.restore();
    };
    [-1.1, -0.55, 0.55, 1.1].forEach((ang) => petal(ang, 46, 11, "#6f5cc4", "#cfc4ff"));
    const core = breathe(f.t, 2.4);
    g.globalAlpha = f.enter * (0.5 + 0.4 * core);
    drawAt(g, iceHalo, 0, -26, 70 + 14 * core);
    g.globalAlpha = f.enter;
    [-0.3, 0, 0.3].forEach((ang, i) => petal(ang, i === 1 ? 56 : 50, 12, "#8f7fd8", "#f2ecff"));
    g.restore();
    g.restore();
    if (Math.sin(a) >= 0) firefly();
    g.globalAlpha = 1;
  }

  // 26 Pulsar: two beams sweep round every 8 s with fading afterglows; the
  // core flares whenever a beam points at the content.
  function drawPulsar(g, f) {
    const L = 260 * u;
    const y = sy(4.92, f) - f.py * 9;
    if (!seen(y, L)) return;
    const x = (v.desk ? v.gapX + 30 : zoneG(120 * u, 1)) - f.px * 9;
    const a = 0.5 + (TAU * f.t) / 8;
    const face = Math.pow(Math.abs(Math.cos(a - 2.3)), 10);
    g.save();
    g.translate(x, y);
    [0, Math.PI].forEach((side) => {
      for (let s = 4; s >= 0; s--) {
        g.save();
        g.rotate(a + side - s * 0.07);
        const fade = s ? 0.22 * (1 - s / 5) : 1;
        const len = L * (1 - s * 0.06);
        const beam = g.createLinearGradient(0, 0, len, 0);
        beam.addColorStop(0, `rgba(214,228,255,${(0.55 * fade).toFixed(3)})`);
        beam.addColorStop(0.3, `rgba(170,200,255,${(0.18 * fade).toFixed(3)})`);
        beam.addColorStop(1, "rgba(170,200,255,0)");
        g.fillStyle = beam;
        g.globalAlpha = f.enter;
        g.beginPath();
        g.moveTo(0, -1.2);
        g.lineTo(len, -len * 0.07);
        g.lineTo(len, len * 0.07);
        g.lineTo(0, 1.2);
        g.fill();
        g.restore();
      }
    });
    g.globalAlpha = f.enter * (0.6 + 0.4 * face);
    drawAt(g, pulsarGlow, 0, 0, (62 + 30 * face) * u);
    g.globalAlpha = f.enter;
    g.fillStyle = "#f4f8ff";
    g.beginPath();
    g.arc(0, 0, (2.6 + 1.2 * face) * u, 0, TAU);
    g.fill();
    g.restore();
    g.globalAlpha = 1;
  }

  // 27 Relay antenna: turns to face the email button while it is on screen
  // and sweeps a small arc, sending signal rings and four star-glyph packets
  // that flow to the button (2.4 s each); otherwise it settles.
  function drawDish(g, f) {
    const d = use("dish", f);
    const s = (125 * u) / 200;
    const y = sy(5.38, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 9;
    if (!d || !seen(y, 100 * s)) return;
    const x = (v.desk ? v.gapX - 40 : zoneG(125 * u, -1)) - f.px * 9;
    const face = v.desk || x < v.W / 2 ? 1 : -1;
    const py = y - 27 * s;
    let want = -0.35;
    if (f.btn) {
      const b = f.btn;
      want = clamp(Math.atan2(b.top + b.height / 2 - py, (b.left + b.width / 2 - x) * face), -1.2, 1.2);
    }
    aim += (mix(-0.35, want, f.live) - aim) * (1 - Math.exp(-f.dt * 1.6));
    const ang = aim + f.live * 0.13 * Math.sin((TAU * f.t) / 4.5);
    const [bus, head] = d.a;
    g.save();
    g.translate(x, y);
    g.scale(s * face, s);
    g.globalAlpha = f.enter * d.k;
    g.drawImage(bus, -100, -45, 200, 90);
    g.translate(0, -27);
    g.rotate(ang);
    g.drawImage(head, -8, -55, 110, 110);
    g.restore();
    if (f.live > 0.02) {
      const dx = face * Math.cos(ang);
      const dy = Math.sin(ang);
      const mx = x + dx * 60 * s;
      const my = py + dy * 60 * s;
      const A = Math.atan2(dy, dx);
      g.strokeStyle = `rgb(${TEAL})`;
      g.lineWidth = 1.3;
      for (let j = 0; j < 4; j++) {
        const q = wrap(f.t / 2.4 + j / 4, 1);
        g.globalAlpha = f.enter * f.live * 0.55 * (1 - q) * smooth(0, 0.08, q);
        g.beginPath();
        g.arc(mx, my, (10 + q * 90) * u, A - 0.45, A + 0.45);
        g.stroke();
      }
      // Four star-glyph packets flow from the dish to the button, 2.4 s each.
      if (f.btn) {
        const tx = f.btn.left + f.btn.width / 2;
        const ty = f.btn.top + f.btn.height / 2;
        g.fillStyle = "#e9fbff";
        for (let j = 0; j < 4; j++) {
          const q = wrap(f.t / 2.4 + j / 4 + 0.125, 1);
          const e = smooth(0, 1, q);
          const gx = mix(mx, tx, e);
          const gy = mix(my, ty, e) - Math.sin(q * Math.PI) * 24 * u;
          const a2 = f.enter * f.live * bell(q);
          g.globalAlpha = a2 * 0.6;
          drawAt(g, softStar, gx, gy, 18 * u);
          g.globalAlpha = a2;
          g.save();
          g.translate(gx, gy);
          g.rotate(q * TAU);
          const r1 = 5 * u;
          const r2 = 1.6 * u;
          g.beginPath();
          for (let k = 0; k < 8; k++) {
            const rr = k % 2 ? r2 : r1;
            const ak = (k * Math.PI) / 4;
            g.lineTo(Math.cos(ak) * rr, Math.sin(ak) * rr);
          }
          g.closePath();
          g.fill();
          g.restore();
        }
      }
    }
    g.globalAlpha = 1;
  }

  // 30 Cosmic lanterns (fish, fox, crescent, star): their thrusters glow
  // every 6 s with a small lift and the tassels swing like pendulums.
  const LANTERNS = [[0.5, "R", 0], [1.35, "G", 1], [2.3, "R", 2], [3.65, "R", 3]];
  function drawLanterns(g, f) {
    LANTERNS.forEach(([wy, zone, kind], i) => {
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
      const inner = 0.55 + 0.3 * breathe(f.t, 3, i);
      g.save();
      g.translate(bx, y);
      g.rotate(tilt);
      g.globalAlpha = f.enter * inner * 0.6;
      drawAt(g, i % 2 ? violetGlow : tealGlow, 0, -hgt * 0.15, w * 1.6);
      g.save();
      g.translate(0, hgt * 0.3);
      g.rotate(Math.sin((f.t / 2.6) * TAU + i) * 0.3 - tilt * 4);
      g.strokeStyle = PEACH;
      g.lineWidth = 1.2;
      g.globalAlpha = f.enter;
      for (let j = -1; j <= 1; j++) {
        g.beginPath();
        g.moveTo(j * 2, 0);
        g.lineTo(j * 3, 18 * u);
        g.stroke();
      }
      g.fillStyle = "#e9c48a";
      g.beginPath();
      g.arc(0, 0, 2.4 * u, 0, TAU);
      g.fill();
      g.restore();
      g.globalAlpha = f.enter;
      g.drawImage(lanterns[kind], -w / 2, -hgt / 2, w, hgt);
      g.globalAlpha = f.enter * (0.3 + 0.7 * burn);
      drawAt(g, flame, 0, hgt * 0.24, w * (0.25 + 0.3 * burn));
      g.restore();
    });
    g.globalAlpha = 1;
  }

  // 31 Star dragon: 20 stars joined by constellation lines follow the head
  // along a screen-wide figure-eight (10 s a lap) chasing a pearl of light;
  // a wave runs down the body, a nebula ribbon mane and whiskers trail, and
  // the body stars twinkle in turn from head to tail.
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
    const a = 0.85 * f.enter;
    const [ex, ey] = dragonAt(f.t + 0.35, cx, cy, Ax, Ay);
    const pulse = breathe(f.t, 2);
    g.globalAlpha = a * (0.6 + 0.4 * pulse);
    drawAt(g, sunGlow, ex, ey, (40 + 16 * pulse) * u);
    g.globalAlpha = a;
    drawAt(g, spark, ex, ey, 16 * u);
    // Nebula ribbon mane and body haze.
    for (let i = N - 1; i >= 1; i--) {
      const p = pts[i];
      g.globalAlpha = a * 0.28;
      drawAt(g, i % 3 ? violetGlow : tealGlow, p.x, p.y, p.r * 3.2, p.r * 2);
    }
    [["167,155,230", 6, 0.9], [TEAL, 3, 0.6]].forEach(([rgb, lw, o]) => {
      g.strokeStyle = `rgba(${rgb},0.55)`;
      g.lineWidth = lw * u;
      g.lineCap = "round";
      g.globalAlpha = a;
      g.beginPath();
      for (let i = 1; i < 12; i++) {
        const p = pts[i];
        const fl = Math.sin((f.t / 1.2) * TAU - i * 0.6) * 4 * u;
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
    g.scale(u, u);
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

  // 32 Star jellyfish: three circle their anchor (10 s), pulsing on a 2.6 s
  // beat a fraction apart; a wave runs down the tentacles every 1.3 s and each beat
  // sends out a teal ring.
  function drawJellies(g, f) {
    const ja = use("jelly", f);
    const y0 = sy(4.6, f) - f.py * 10;
    if (!ja || !seen(y0, 140 * u)) return;
    const x0 = zoneR(200 * u) - f.px * 10;
    const rx = 70 * u;
    const ry = 26 * u;
    [0, 1, 2]
      .map((j) => {
        const a = TAU * (f.t / 10 + j / 3);
        return { j, x: x0 + Math.cos(a) * rx, y: y0 + Math.sin(a) * ry, z: Math.sin(a) };
      })
      .sort((p, q) => p.z - q.z)
      .forEach((p) => {
        const beat = (f.t + [0, 0.85, 1.6][p.j]) / 2.6;
        const fr = frac(beat);
        const sq = fr < 0.3 ? smooth(0, 0.3, fr) : 1 - smooth(0.3, 1, fr);
        const k = (0.85 + 0.15 * p.z) * u * 0.9;
        const x = p.x;
        const y = p.y - sq * 5 * k;
        const fade = f.enter * ja.k * (0.75 + 0.12 * (p.z + 1));
        g.globalAlpha = fade * 0.5 * (1 - fr);
        g.strokeStyle = `rgb(${TEAL})`;
        g.lineWidth = 1.2;
        g.beginPath();
        g.ellipse(x, y, (14 + fr * 40) * k, (5 + fr * 12) * k, 0, 0, TAU);
        g.stroke();
        g.globalAlpha = fade * (0.3 + 0.25 * sq);
        drawAt(g, tealGlow, x, y, 110 * k * (1 + 0.08 * sq));
        g.globalAlpha = fade * 0.75;
        g.strokeStyle = "rgba(170,222,208,0.65)";
        g.lineWidth = 1;
        for (let t = 0; t < 5; t++) {
          g.beginPath();
          const bx = x + (-20 + t * 10) * k * (1 - 0.15 * sq);
          g.moveTo(bx, y + 12 * k);
          for (let seg = 1; seg <= 10; seg++) {
            const ph = (beat - seg * 0.06) * TAU;
            g.lineTo(
              bx + (Math.sin(ph + t) * 0.8 + Math.sin((f.t / 1.3) * TAU - seg * 0.55 + t) * 0.6) * seg * k,
              y + 12 * k + seg * 7 * k * (1 + 0.1 * Math.sin(ph)),
            );
          }
          g.stroke();
        }
        g.globalAlpha = fade * (0.75 + 0.25 * sq);
        drawAt(g, ja.a, x, y, 80 * k * (1 - 0.14 * sq), 60 * k * (1 + 0.1 * sq));
      });
    g.globalAlpha = 1;
  }

  // 33 Satellite: rounds a closed ellipse (9 s) turning on its axis (9 s);
  // a panel flashes when it faces the light.
  function drawSatellite(g, f) {
    const sa = use("satellite", f);
    const y0 = sy(1.9, f) - f.py * 10;
    if (!sa || !seen(y0, 90 * u)) return;
    const x0 = zoneR(190 * u) - f.px * 10;
    const a = (TAU * f.t) / 9;
    const x = x0 + Math.cos(a) * 60 * u;
    const y = y0 + Math.sin(a) * 22 * u;
    const rot = (f.t / 9) * TAU;
    const s = (95 * u) / 150 * 1.3;
    g.globalAlpha = f.enter * sa.k;
    drawAt(g, sa.a, x, y, 150 * s, 70 * s, rot);
    [0, Math.PI].forEach((side) => {
      const gl = Math.pow(Math.max(0, Math.cos(rot + side + 2.4)), 14);
      if (gl < 0.02) return;
      g.globalAlpha = f.enter * sa.k * gl * 0.85;
      drawAt(g, softStar, x + Math.cos(rot + side) * 46 * s, y + Math.sin(rot + side) * 46 * s, 30 + 26 * gl);
    });
    g.globalAlpha = 1;
  }

  // 34 Squid rocket: loops the loop without end (7 s a lap), rolling on
  // every second lap; tentacles trail, the thruster pulses at 7 Hz and puffs
  // of star ink fade behind it.
  function squidAt(t, cx, cy, R) {
    const th = -(TAU * t) / 7 + Math.PI / 2;
    return [cx + Math.cos(th) * R * 1.35, cy + Math.sin(th) * R];
  }

  function drawSquid(g, f) {
    const R = 90 * u;
    const cy = sy(2.75, f) - f.py * 12;
    if (!seen(cy, R + 60 * u)) return;
    const cx = zoneR(R * 2.4) - f.px * 12;
    for (let j = 14; j >= 1; j--) {
      const [px, py] = squidAt(f.t - j * 0.09, cx, cy, R);
      g.globalAlpha = f.enter * (1 - j / 15) * 0.55;
      drawAt(g, j % 2 ? violetGlow : softStar, px, py, (5 + j * 1.2) * u);
    }
    const [x, y] = squidAt(f.t, cx, cy, R);
    const [qx, qy] = squidAt(f.t - 0.03, cx, cy, R);
    const lap = Math.floor(f.t / 7);
    const fr = frac(f.t / 7);
    const roll = lap % 2 ? smooth(0.15, 0.15 + 1.2 / 7, fr) * TAU : 0;
    const beat = 0.75 + 0.25 * Math.sin(f.t * TAU * 7);
    g.save();
    g.translate(x, y);
    g.rotate(Math.atan2(y - qy, x - qx));
    g.scale(1.5 * u, 1.5 * u * Math.cos(roll));
    g.globalAlpha = f.enter;
    // Tentacles, trailing with a phase delay.
    g.strokeStyle = "#b9c3d6";
    g.lineCap = "round";
    for (let t = 0; t < 4; t++) {
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(-14, (t - 1.5) * 2.4);
      for (let s = 1; s <= 6; s++)
        g.lineTo(-14 - s * 4, (t - 1.5) * (2.4 + s * 0.5) + Math.sin((f.t / 0.9) * TAU - s * 0.7 + t) * s * 0.5);
      g.stroke();
    }
    g.globalAlpha = f.enter * beat;
    drawAt(g, flame, -16, 0, 22 * beat, 14);
    g.globalAlpha = f.enter;
    const hullG = g.createLinearGradient(0, -9, 0, 9);
    hullG.addColorStop(0, "#eef2f8");
    hullG.addColorStop(0.5, "#a9b6c8");
    hullG.addColorStop(1, "#5d6a80");
    g.fillStyle = hullG;
    g.beginPath();
    g.moveTo(26, 0);
    g.quadraticCurveTo(14, -10, -12, -7);
    g.lineTo(-14, 0);
    g.lineTo(-12, 7);
    g.quadraticCurveTo(14, 10, 26, 0);
    g.fill();
    g.fillStyle = "#c95f72";
    g.beginPath();
    g.moveTo(20, -3);
    g.lineTo(30, -12);
    g.lineTo(24, 0);
    g.lineTo(30, 12);
    g.lineTo(20, 3);
    g.fill();
    g.fillStyle = "#1a2433";
    g.beginPath();
    g.arc(10, -2, 3.2, 0, TAU);
    g.fill();
    g.fillStyle = "#8ec3b5";
    g.beginPath();
    g.arc(10.6, -2.6, 1.4, 0, TAU);
    g.fill();
    g.restore();
    g.globalAlpha = 1;
  }

  // 35 Tethered astronaut: floats round a wide 10 s ellipse turning slowly,
  // its dashed tether waving behind. Near the pointer it slows and waves.
  function drawAstronaut(g, f) {
    const as = use("astronaut", f);
    const y0 = sy(3.25, f);
    if (!as || !seen(y0, 170 * u)) return;
    const s = 0.75 * u;
    const a = (TAU * floatT) / 10;
    const x = v.W * 0.5 + Math.cos(a) * v.W * 0.3 - f.px * 8;
    const y = y0 + Math.sin(a) * 40 * u - f.py * 8;
    const isNear = Math.hypot(f.mx - x, f.my - y) < 140;
    if (isNear && !wasNear) waveT = 0;
    wasNear = isNear;
    near += ((isNear ? 1 : 0) - near) * (1 - Math.exp(-f.dt * 4));
    const z = 0.9 + 0.1 * Math.sin(a);
    const rot = Math.sin(a) * 0.5 + Math.sin((f.t / 3.8) * TAU) * 0.1;
    g.globalAlpha = f.enter * as.k * 0.9;
    const hx = x - Math.sin(rot) * 24 * s;
    const hy = y + Math.cos(rot) * 24 * s;
    g.strokeStyle = "rgba(142,195,181,0.6)";
    g.lineWidth = 1.2;
    g.setLineDash([3, 4]);
    g.beginPath();
    g.moveTo(hx, hy);
    let px = hx;
    let py = hy;
    const back = -Math.sin(a) < 0 ? 0 : Math.PI;
    for (let i = 1; i <= 14; i++) {
      const ang = back + 0.4 + Math.sin(a - i * 0.3) * 0.4 * (i / 14) + Math.sin((f.t / 2) * TAU - i * 0.5) * 0.14;
      px += Math.cos(ang) * 9 * s;
      py += Math.sin(ang) * 9 * s;
      g.lineTo(px, py);
    }
    g.stroke();
    g.setLineDash([]);
    drawAt(g, as.a, x, y, 120 * s * z, 120 * s * z, rot);
    if (waveT < 1.2) {
      const arm = -1.2 + Math.sin((TAU * waveT) / 0.4) * 0.6 + rot;
      const sx = x + Math.cos(rot) * 22 * s;
      const sy2 = y - 6 * s + Math.sin(rot) * 22 * s;
      g.strokeStyle = "#ece9e2";
      g.lineWidth = 4 * s;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(sx, sy2);
      g.lineTo(sx + Math.cos(arm) * 18 * s, sy2 + Math.sin(arm) * 18 * s);
      g.stroke();
    }
    g.globalAlpha = 1;
  }

  // 36 Leo: nine stars draw a lion galloping without end round a tilted
  // track (9 s a lap), smaller and dimmer on the far side; its legs swing on
  // a 0.8 s gallop with squash and stretch, a mane of 14 star rays opens with
  // the stride and turns every 10 s, the tail springs and sparks are left
  // where paws strike.
  function drawLeo(g, f) {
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
    g.globalAlpha = f.enter * 0.5;
    g.strokeStyle = `rgba(${IVORY},0.4)`;
    g.lineWidth = 1;
    g.setLineDash([2, 6]);
    g.beginPath();
    g.ellipse(0, 12 * u, rx, ry, 0, 0, TAU);
    g.stroke();
    g.setLineDash([]);
    g.restore();
    for (let j = 0; j < 8; j++) {
      const ts = (Math.floor(f.t / 0.4) - j) * 0.4;
      const age = f.t - ts;
      const p = at(ts);
      g.globalAlpha = f.enter * Math.pow(Math.max(0, 1 - age / 3.2), 2) * 0.9;
      drawAt(g, softStar, p.x + (j % 2 ? -10 : 10) * u * Math.sign(p.dir || 1), p.y + 12 * u, 12 * u);
    }
    const p = at(f.t);
    const k = (0.8 + 0.2 * (p.z + 1) * 0.5) * u;
    const face = clamp(p.dir * 4, -1, 1);
    const fx = Math.abs(face) < 0.12 ? 0.12 * Math.sign(face || 1) : face;
    g.save();
    g.translate(p.x, p.y + 12 * u);
    g.scale(k * fx, k);
    g.globalAlpha = f.enter * (0.7 + 0.15 * (p.z + 1));
    drawLeoBody(g, f.t);
    g.restore();
    g.globalAlpha = 1;
  }

  function drawLeoBody(g, t) {
    const p = (TAU * t) / 0.8;
    const stride = Math.abs(Math.sin(p));
    const bob = -stride * 3;
    const S = (x, y) => [x, y + bob];
    const tail = [];
    let tx = -40;
    let ty = -46 + bob;
    tail.push([tx, ty]);
    for (let j = 0; j < 4; j++) {
      const a = -2.7 + Math.sin(p - j * 0.7) * 0.3 + j * 0.15;
      tx += Math.cos(a) * 9;
      ty += Math.sin(a) * 9;
      tail.push([tx, ty]);
    }
    const hip = S(-28, -46);
    const back = S(0, -52);
    const shoulder = S(26, -50);
    const chest = S(36, -40);
    const belly = S(4, -34);
    const head = S(42, -64);
    const nose = S(56, -58);
    const mane = S(30, -66);
    // Squash on the landing, stretch in the flight phase of the gallop.
    const ss = Math.cos(2 * p) * 0.07;
    g.save();
    g.scale(1 + ss, 1 - ss);
    g.lineCap = "round";
    g.strokeStyle = `rgba(${IVORY},0.6)`;
    g.lineWidth = 1.2;
    const line = (...ps) => {
      g.beginPath();
      ps.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    line(...tail.slice().reverse(), hip, back, shoulder, mane, head, nose, chest, belly, hip);
    line(shoulder, chest);
    const leg = (hx, hy, ph) => {
      const th = Math.sin(ph) * 0.6;
      const sh = th + Math.max(0, -Math.sin(ph)) * 0.9 * (hx < 0 ? -1 : 1);
      const kx = hx + Math.sin(th) * 14;
      const ky = hy + Math.cos(th) * 14;
      const px = kx + Math.sin(sh) * 14;
      const py = ky + Math.cos(sh) * 14;
      g.strokeStyle = `rgba(${IVORY},0.5)`;
      line([hx, hy], [kx, ky], [px, py]);
      drawAt(g, softStar, px, py, 7);
    };
    leg(hip[0], hip[1], p + Math.PI + 0.4);
    leg(hip[0] + 6, hip[1], p + Math.PI);
    leg(chest[0], chest[1], p + 0.4);
    leg(chest[0] - 6, chest[1], p);
    // Mane of 14 star rays: they open with the stride and turn every 10 s.
    g.strokeStyle = `rgba(${IVORY},0.45)`;
    g.lineWidth = 1;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + (t / 10) * TAU;
      const r0 = 9;
      const r = 14 + (i % 2 ? 4 : 8) * (0.4 + stride);
      const cx = head[0] - 4;
      const cy = head[1];
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      g.stroke();
      drawAt(g, spark, cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 + 4 * stride * ((i % 2) + 0.4));
    }
    [
      [chest, 20],
      [head, 14],
      [nose, 10],
      [mane, 12],
      [shoulder, 11],
      [back, 10],
      [belly, 9],
      [hip, 12],
      [tail[4], 16],
    ].forEach(([[x, y], sz]) => drawAt(g, softStar, x, y, sz));
    drawAt(g, spark, chest[0], chest[1], 12);
    drawAt(g, spark, tail[4][0], tail[4][1], 9);
    g.restore();
  }

  // 37 Star pufferfish in the left margin: rises and sinks over 10 s,
  // puffing up with ray spines on the way up; the solar wind turns it.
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
    g.globalAlpha = f.enter * 0.6;
    drawAt(g, tealGlow, 0, 0, r * 4);
    g.globalAlpha = f.enter;
    const len = (3 + 12 * pf) * u;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      const grad = g.createLinearGradient(0, 0, Math.cos(a) * (r + len), Math.sin(a) * (r + len));
      grad.addColorStop(0.6, "rgba(207,224,255,0.9)");
      grad.addColorStop(1, "rgba(207,224,255,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(Math.cos(a - 0.1) * r * 0.95, Math.sin(a - 0.1) * r * 0.95);
      g.lineTo(Math.cos(a) * (r + len), Math.sin(a) * (r + len));
      g.lineTo(Math.cos(a + 0.1) * r * 0.95, Math.sin(a + 0.1) * r * 0.95);
      g.fill();
    }
    g.fillStyle = "rgba(142,195,181,0.8)";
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
    body.addColorStop(0, "#e9fff8");
    body.addColorStop(0.6, "#7fc0b2");
    body.addColorStop(1, "#2f6f73");
    g.fillStyle = body;
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,255,255,0.9)";
    [[-0.4, -0.4], [-0.1, -0.6], [0.2, -0.45], [-0.55, -0.05], [0.05, -0.2], [-0.3, 0.3]].forEach(([sx, s2], i) => {
      const tw = 0.4 + 0.6 * Math.pow(breathe(f.t, 2, i * 0.4), 3);
      g.globalAlpha = f.enter * tw;
      g.beginPath();
      g.arc(sx * r, s2 * r, 1.6 * u, 0, TAU);
      g.fill();
    });
    g.globalAlpha = f.enter;
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(r * 0.45, -r * 0.2, 4.4 * u, 0, TAU);
    g.fill();
    g.fillStyle = "#14202c";
    g.beginPath();
    g.arc(r * 0.5, -r * 0.2, 2.3 * u, 0, TAU);
    g.fill();
    g.strokeStyle = "#1d4c52";
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(r * 0.88, r * 0.12, 2 * u, 0, TAU);
    g.stroke();
    g.fillStyle = "rgba(142,195,181,0.9)";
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
    const push = f.t + gustTravel(f.t) * 0.9;
    spores.forEach((d) => {
      const q = wrap(d.x * span + push * d.speed, span);
      const x = q - 40 - f.px * 16;
      const y = v.H * d.y - (q / span) * v.H * 0.18 + Math.sin((f.t / 7) * TAU + d.phase) * 10 - f.py * 16;
      g.globalAlpha = f.enter * 0.85 * smooth(0, 60, q) * (1 - smooth(span - 60, span, q));
      drawAt(g, sporeArt, x, y, d.size, d.size, Math.sin((f.t / 9) * TAU + d.phase) * 0.5);
    });
    g.globalAlpha = 1;
  }

  // 41 Meteor radiant: a crystal that floats and sways over 4 s (pushed by
  // each gust), its core pulsing every 2.4 s; six meteors in turn every 8 s,
  // each sliding out with an ease-out over 1.5 s while its tail grows and
  // shrinks and its head turns.
  function drawRadiant(g, f) {
    const y = sy(1.6, f) + Math.sin((f.t / 8) * TAU) * 5 - f.py * 12;
    if (!seen(y, 200 * u)) return;
    const x = zoneR(160 * u) - f.px * 12;
    const pulse = breathe(f.t, 2.4);
    g.globalAlpha = f.enter * (0.5 + 0.3 * pulse);
    drawAt(g, violetGlow, x, y, (70 + 20 * pulse) * u);
    // The radiant crystal floats and sways over 4 s, pushed by each gust;
    // its core pulses every 2.4 s.
    const cyy = y + Math.sin((f.t / 4) * TAU) * 4 * u;
    g.save();
    g.translate(x, cyy);
    g.rotate(Math.sin((f.t / 4) * TAU + 1) * 0.12 + gustKick(f.t) * 0.25);
    g.globalAlpha = f.enter * 0.9;
    const cr = g.createLinearGradient(-9 * u, -16 * u, 9 * u, 16 * u);
    cr.addColorStop(0, "#f2ecff");
    cr.addColorStop(0.5, "#b9a6f0");
    cr.addColorStop(1, "#6f5cc4");
    g.fillStyle = cr;
    g.beginPath();
    g.moveTo(0, -18 * u);
    g.lineTo(8 * u, -2 * u);
    g.lineTo(0, 16 * u);
    g.lineTo(-8 * u, -2 * u);
    g.closePath();
    g.fill();
    g.strokeStyle = "rgba(242,236,255,0.7)";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-8 * u, -2 * u);
    g.lineTo(8 * u, -2 * u);
    g.moveTo(0, -18 * u);
    g.lineTo(0, 16 * u);
    g.stroke();
    g.globalAlpha = f.enter;
    drawAt(g, softStar, 0, 0, (16 + 10 * pulse) * u);
    g.restore();
    for (let j = 0; j < 6; j++) {
      const life = wrap(f.t / 8 + j / 6, 1) * (8 / 1.5);
      if (life >= 1) continue;
      const ang = Math.PI * 0.62 + (hash(j) - 0.5) * 1.3;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const d = easeOut(life) * 170 * u + 14 * u;
      const tail = Math.sin(Math.PI * life) * 80 * u;
      const hx = x + dx * d;
      const hy = y + dy * d;
      streak(g, hx, hy, -dx, -dy, tail, 1.6 * u, j % 2 ? IVORY : "207,224,255", f.enter * (1 - life * 0.6));
      g.globalAlpha = f.enter * (1 - life);
      drawAt(g, spark, hx, hy, 10 * u, 10 * u, f.t * 3 + j);
    }
    g.globalAlpha = 1;
  }

  // 43 Messenger UFO: hovers on a small figure-eight (8 s) swaying every
  // 3 s, a thruster ring turns under it, five lights chase round its rim and
  // its tractor beam sweeps slowly. While the email
  // button is on screen a message pod flies to it and back every 6 s (drawn
  // in the front pass so the text never hides it).
  function drawUfo(g, f) {
    ufoPos = null;
    const y0 = sy(5.1, f) - f.py * 10;
    if (!seen(y0, 140 * u)) return;
    const x0 = zoneR(180 * u) - f.px * 10;
    const a = (TAU * f.t) / 8;
    const x = x0 + Math.sin(a) * 40 * u;
    const y = y0 + Math.sin(2 * a) * 14 * u;
    const s = (90 * u) / 80;
    const lean = Math.cos(a) * 0.08 + Math.sin((f.t / 3) * TAU) * 0.06;
    const sweep = Math.sin((f.t / 6) * TAU) * 0.25;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.rotate(lean);
    g.globalAlpha = f.enter;
    g.save();
    g.rotate(sweep);
    const grad = g.createLinearGradient(0, 6, 0, 110);
    grad.addColorStop(0, `rgba(${TEAL},0.45)`);
    grad.addColorStop(1, `rgba(${TEAL},0)`);
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-10, 7);
    g.lineTo(10, 7);
    g.lineTo(34, 110);
    g.lineTo(-34, 110);
    g.fill();
    g.restore();
    // Thruster ring under the hull, its glow points turning every 1.6 s.
    g.strokeStyle = `rgba(${TEAL},0.5)`;
    g.lineWidth = 1;
    g.beginPath();
    g.ellipse(0, 15, 20, 4, 0, 0, TAU);
    g.stroke();
    for (let i = 0; i < 6; i++) {
      const ra = wrap(f.t / 1.6, 1) * TAU + (i * TAU) / 6;
      const z = Math.sin(ra);
      g.globalAlpha = f.enter * (0.35 + 0.45 * (z + 1) * 0.5);
      drawAt(g, tealGlow, Math.cos(ra) * 20, 15 + z * 4, 6 + 3 * (z + 1));
    }
    g.globalAlpha = f.enter;
    g.drawImage(ufo, -40, -26, 80, 44);
    for (let i = 0; i < 5; i++) {
      const on = 0.5 + 0.5 * Math.sin(f.t * TAU * 1.2 - i * 1.25);
      g.globalAlpha = f.enter * (0.25 + 0.75 * on);
      drawAt(g, i % 2 ? sunGlow : tealGlow, (i - 2) * 12, 5 - Math.abs(i - 2) * 1.5, 9 + 4 * on);
    }
    g.restore();
    g.globalAlpha = 1;
    ufoPos = { x, y: y + 12 * s };
  }

  function drawPod(g, f) {
    if (!ufoPos || f.live < 0.02 || !f.btn) return;
    const b = f.btn;
    const T = { x: b.right - 14, y: b.top - 10 };
    const P0 = ufoPos;
    const P1 = { x: (P0.x + T.x) / 2, y: Math.min(P0.y, T.y) - 80 * u };
    const k = wrap(f.t, 6) / 6;
    const e = k < 0.45 ? smooth(0, 1, k / 0.45) : k < 0.55 ? 1 : 1 - smooth(0, 1, (k - 0.55) / 0.45);
    const [px, py] = [
      (1 - e) * (1 - e) * P0.x + 2 * (1 - e) * e * P1.x + e * e * T.x,
      (1 - e) * (1 - e) * P0.y + 2 * (1 - e) * e * P1.y + e * e * T.y,
    ];
    const hover = k >= 0.45 && k < 0.55;
    const a = f.enter * f.live * smooth(0, 0.04, k) * (1 - smooth(0.96, 1, k));
    g.globalAlpha = a * (0.6 + 0.4 * breathe(f.t, 0.6));
    drawAt(g, tealGlow, px, py, (30 + (hover ? 10 : 0)) * u);
    g.globalAlpha = a;
    g.save();
    g.translate(px, py);
    g.scale(u * 1.2, u * 1.2);
    g.rotate(Math.sin(f.t * TAU) * 0.2);
    const shell = g.createLinearGradient(0, -6, 0, 6);
    shell.addColorStop(0, "#eef2f8");
    shell.addColorStop(1, "#7c8b98");
    g.fillStyle = shell;
    g.beginPath();
    g.ellipse(0, 0, 8, 5.5, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#ffffff";
    g.fillRect(-4, -2.4, 8, 5);
    g.strokeStyle = "#8ec3b5";
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(-4, -2.4);
    g.lineTo(0, 0.6);
    g.lineTo(4, -2.4);
    g.stroke();
    g.restore();
    g.globalAlpha = 1;
  }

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
      const glowK = 0.35 + 0.65 * f.gust;
      [["142,195,181", 26, 0], ["167,155,230", 46, 1.7], ["142,195,181", 64, 3.1]].forEach(([rgb, off, ph], i) => {
        s.lineWidth = (14 - i * 3) * u;
        s.lineCap = "round";
        for (let x = 0; x < v.W; x += 12) {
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
        const gl = Math.min(1, Math.pow(breathe(f.t, 3.4, c.p), 8) + Math.max(0, gustKick(f.t)) * 0.6);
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
        const sway = Math.sin((f.t / 3) * TAU - gx * 0.012) * 0.16 * (1 + 1.5 * f.gust);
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

  // ---- Passes.
  function back(g, f) {
    prepare(f.cam);
    drawLimbGroup(g, f);
    drawLandscape(g, f);
    drawPuffs(g, f, 0, 0.6);
    drawBlinkers(g, f);
    drawStar(g, f);
    drawStars(g, f);
    drawNebula(g, f);
  }

  function objects(g, f) {
    sunNow = sunPos(f);
    tick(f);
    drawDragon(g, f);
    drawMantas(g, f);
    drawAstronaut(g, f);
    drawGiant(g, f);
    drawOrrery(g, f);
    drawEclipse(g, f);
    drawMine(g, f);
    drawRadiant(g, f);
    drawBelt(g, f);
    drawSatellite(g, f);
    drawStation(g, f);
    drawWhale(g, f);
    drawSquid(g, f);
    drawSail(g, f);
    drawWorld(g, f);
    drawLanterns(g, f);
    drawTelescope(g, f);
    drawLeo(g, f);
    drawLotus(g, f);
    drawJellies(g, f);
    drawPulsar(g, f);
    drawUfo(g, f);
    drawDish(g, f);
    drawPaperPlane(g, f);
    drawPuffer(g, f);
    drawSpores(g, f);
  }

  function front(g, f) {
    drawPuffs(g, f, 0.6, 2);
    drawPod(g, f);
  }

  // 44 A tap on empty sky: a meteor falls to the point in 0.55 s and glows
  // there for about 1.4 s; at most three at once.
  const hits = [];
  function tap(x, y, now) {
    hits.push({ x, y, at: now, d: (200 + ((hits.length * 47) % 140)) * (v.desk ? 1 : 0.7) });
    if (hits.length > 3) hits.shift();
    return 2;
  }

  function taps(g, f) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      const k = (f.real - h.at) / 0.55;
      if (k > 1 + 1.4 / 0.55) {
        hits.splice(i, 1);
        continue;
      }
      if (k < 1) {
        const d = (1 - easeOut(k)) * h.d;
        const tail = Math.min(160, h.d - d + 8);
        streak(g, h.x + 0.84 * d, h.y - 0.54 * d, 0.84, -0.54, tail, 1.6, IVORY, 0.95 * f.enter);
      }
      const flare = k < 1 ? smooth(0.65, 1, k) : 1 - smooth(1, 1 + 1.4 / 0.55, k);
      if (flare > 0) {
        g.globalAlpha = flare * f.enter;
        drawAt(g, softStar, h.x, h.y, 54 * (0.7 + 0.3 * flare));
        g.globalAlpha = 1;
      }
    }
  }

  resize(view);
  return { resize, objects, front, back, tap, taps };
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

function paintMushroom() {
  return sprite(120, 110, (g) => {
    g.fillStyle = "#2a3a3c";
    g.beginPath();
    g.ellipse(60, 106, 42, 5, 0, 0, TAU);
    g.fill();
    g.fillStyle = "#4a5260";
    g.fillRect(86, 6, 9, 18);
    g.fillStyle = "#3b4250";
    g.fillRect(84, 4, 13, 4);
    const stem = g.createLinearGradient(38, 0, 84, 0);
    stem.addColorStop(0, "#c9cfdb");
    stem.addColorStop(1, "#8a93a6");
    g.fillStyle = stem;
    g.beginPath();
    g.moveTo(36, 106);
    g.bezierCurveTo(34, 84, 38, 66, 42, 56);
    g.lineTo(78, 56);
    g.bezierCurveTo(82, 66, 86, 84, 84, 106);
    g.closePath();
    g.fill();
    g.fillStyle = "#3b4250";
    g.beginPath();
    g.moveTo(54, 106);
    g.lineTo(54, 94);
    g.arc(60, 94, 6, Math.PI, 0);
    g.lineTo(66, 106);
    g.fill();
    g.strokeStyle = "#3b4250";
    g.lineWidth = 1.4;
    [[46, 72], [66, 72]].forEach(([x, y]) => g.strokeRect(x, y, 10, 10));
    const cap = g.createRadialGradient(44, 18, 4, 60, 36, 70);
    cap.addColorStop(0, "#9fe3d4");
    cap.addColorStop(0.55, "#4f8f9a");
    cap.addColorStop(1, "#3a4d86");
    g.fillStyle = cap;
    g.beginPath();
    g.moveTo(6, 60);
    g.bezierCurveTo(8, 20, 40, 6, 60, 6);
    g.bezierCurveTo(80, 6, 112, 20, 114, 60);
    g.quadraticCurveTo(60, 70, 6, 60);
    g.fill();
    g.fillStyle = "#b9c6e6";
    g.beginPath();
    g.ellipse(60, 61, 52, 5, 0, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(230,255,246,0.9)";
    [[30, 32, 6], [58, 20, 5], [86, 30, 7], [102, 48, 4], [20, 50, 4], [68, 42, 5], [44, 48, 3.4]].forEach(([x, y, r]) => {
      g.beginPath();
      g.arc(x, y, r, 0, TAU);
      g.fill();
    });
  });
}

// 30 Glass lanterns shaped like a fish, a fox, a crescent and a star, with
// a brass cap and a thruster nozzle (100 × 140).
function paintLantern(kind) {
  return sprite(100, 140, (g) => {
    const path = () => {
      g.beginPath();
      if (kind === "fish") {
        g.ellipse(46, 56, 36, 30, 0, 0, TAU);
        g.moveTo(74, 56);
        g.lineTo(96, 36);
        g.quadraticCurveTo(88, 56, 96, 78);
        g.closePath();
      } else if (kind === "fox") {
        g.moveTo(14, 44);
        g.lineTo(22, 12);
        g.lineTo(38, 30);
        g.quadraticCurveTo(50, 26, 62, 30);
        g.lineTo(78, 12);
        g.lineTo(86, 44);
        g.quadraticCurveTo(84, 76, 50, 94);
        g.quadraticCurveTo(16, 76, 14, 44);
        g.closePath();
      } else if (kind === "moon") {
        g.arc(50, 56, 42, 0, TAU);
        g.moveTo(108, 44);
        g.arc(70, 44, 38, 0, TAU, true);
      } else {
        for (let i = 0; i < 10; i++) {
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 ? 22 : 44;
          g.lineTo(50 + Math.cos(a) * r, 58 + Math.sin(a) * r);
        }
        g.closePath();
      }
    };
    const tint = { fish: ["#bfe9ff", "#5fa7c4"], fox: ["#ffd9b0", "#d9773e"], moon: ["#fff1c2", "#c9a24f"], star: ["#ffd6e6", "#b86d9c"] }[kind];
    const glass = g.createRadialGradient(44, 50, 4, 50, 56, 48);
    glass.addColorStop(0, "rgba(255,255,255,0.95)");
    glass.addColorStop(0.35, tint[0]);
    glass.addColorStop(1, tint[1]);
    g.save();
    path();
    g.fillStyle = glass;
    g.globalAlpha = 0.85;
    g.fill("evenodd");
    g.restore();
    g.strokeStyle = "rgba(255,240,210,0.85)";
    g.lineWidth = 1.6;
    path();
    g.stroke();
    g.save();
    path();
    g.clip("evenodd");
    g.strokeStyle = "rgba(90,60,40,0.35)";
    g.lineWidth = 1;
    for (let x = 22; x < 90; x += 14) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x - 6, 110);
      g.stroke();
    }
    g.restore();
    g.fillStyle = "#2b3340";
    if (kind === "fish") {
      g.beginPath();
      g.arc(24, 50, 3.2, 0, TAU);
      g.fill();
    } else if (kind === "fox") {
      [[36, 50], [64, 50]].forEach(([x, y]) => {
        g.beginPath();
        g.arc(x, y, 3, 0, TAU);
        g.fill();
      });
      g.beginPath();
      g.ellipse(50, 72, 4, 3, 0, 0, TAU);
      g.fill();
    } else if (kind === "star") {
      [[42, 56], [58, 56]].forEach(([x, y]) => {
        g.beginPath();
        g.arc(x, y, 2.6, 0, TAU);
        g.fill();
      });
    } else {
      g.strokeStyle = "#5a4a3a";
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(24, 58, 4.4, 0.2, Math.PI - 0.2);
      g.stroke();
    }
    // Brass cap with a ring, and the thruster below.
    g.fillStyle = "#b8894a";
    g.beginPath();
    g.roundRect(40, 2, 20, 7, 3);
    g.fill();
    g.strokeStyle = "#b8894a";
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(50, 0, 3.4, Math.PI, 0);
    g.stroke();
    g.fillStyle = "#8a5f2c";
    g.beginPath();
    g.moveTo(42, 100);
    g.lineTo(58, 100);
    g.lineTo(55, 110);
    g.lineTo(45, 110);
    g.closePath();
    g.fill();
    g.fillStyle = "#4b3a2a";
    g.fillRect(44, 108, 12, 3);
  });
}

function paintStreamers() {
  const r = rng(13);
  return sprite(300, 300, (g) => {
    g.translate(150, 150);
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + r() * 0.3;
      const len = 70 + r() * 80;
      const w = 0.05 + r() * 0.08;
      const grad = g.createRadialGradient(0, 0, 40, 0, 0, len);
      grad.addColorStop(0, "rgba(232,238,255,0.55)");
      grad.addColorStop(1, "rgba(232,238,255,0)");
      g.fillStyle = grad;
      g.beginPath();
      g.moveTo(Math.cos(a - w) * 40, Math.sin(a - w) * 40);
      g.lineTo(Math.cos(a) * len, Math.sin(a) * len);
      g.lineTo(Math.cos(a + w) * 40, Math.sin(a + w) * 40);
      g.fill();
    }
  });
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

// Mirror segment centres of telescope.svg, ordered round the mirror so the
// glint travels in a circle.
const MIRROR = [
  [-32.6, 0], [-24.4, 14.1], [-16.3, 28.2], [-24.4, -14.1], [-16.3, 0], [-8.1, 14.1],
  [0, 28.2], [-16.3, -28.2], [-8.1, -14.1], [8.1, 14.1], [16.3, 28.2], [0, -28.2],
  [8.1, -14.1], [16.3, 0], [24.4, 14.1], [16.3, -28.2], [24.4, -14.1], [32.6, 0],
].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));
