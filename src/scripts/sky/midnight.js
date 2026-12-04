// Midnight: a flight through space. Scrolling moves the camera past a ringed
// giant, a small solar system, an eclipse, an asteroid belt with a mine, a
// black hole, a living world and an ice planet, and ends above the limb of a
// planet before dawn, where a rover is out exploring.
import {
  TAU,
  clamp,
  drawAt,
  easeOut,
  glow,
  makeCanvas,
  makePlanet,
  mix,
  noise,
  ramp,
  rng,
  rows,
  smooth,
  sprite,
  store,
  svgSprite,
  texture,
  texturePixels,
} from "./kit.js";
// Objects are hand-drawn SVG files, rasterised once when first needed.
import mineUrl from "../../assets/sky/asteroid-mine.svg?url";
import astronautUrl from "../../assets/sky/astronaut.svg?url";
import dishBusUrl from "../../assets/sky/dish-bus.svg?url";
import dishHeadUrl from "../../assets/sky/dish-head.svg?url";
import jellyUrl from "../../assets/sky/jellyfish.svg?url";
import probeUrl from "../../assets/sky/probe.svg?url";
import roverUrl from "../../assets/sky/rover.svg?url";
import sailUrl from "../../assets/sky/solar-sail.svg?url";
import telescopeUrl from "../../assets/sky/telescope.svg?url";
import rocketUrl from "../../assets/sky/rocket.svg?url";
import satelliteUrl from "../../assets/sky/satellite.svg?url";
import stationCoreUrl from "../../assets/sky/station-core.svg?url";
import stationRingUrl from "../../assets/sky/station-ring.svg?url";
import whaleTailUrl from "../../assets/sky/whale-space-tail.svg?url";
import whaleUrl from "../../assets/sky/whale-space.svg?url";

const IVORY = "236,233,226";
const TEAL = "142,195,181";

export function createScene(view, onAsset) {
  const rand = rng(20261203);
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

  // Planet surfaces and the nebula are prebuilt textures (textures.js).
  const planet = (name, size, tilt, rim) => () =>
    texturePixels(name).then((tex) =>
      makePlanet({ tex, size: Math.round(size * detail), tilt, rim }),
    );
  add("nebula", null, () => texture("nebula"));
  add("giant", 0.24, planet("giant", 300, -0.38, [150, 190, 210]));
  add("hole", 2.55, () => texturePixels("disk").then((t) => paintHole(detail, t)));
  add("world", 3.4, planet("world", 260, 0.4, [120, 200, 235]));
  add("ice", 4.35, planet("ice", 160, 0.2, [190, 180, 240]));
  add("station", 2.1, () =>
    Promise.all([svgSprite(stationRingUrl, 240, 240), svgSprite(stationCoreUrl, 360, 96)]),
  );
  add("satellite", null, () => svgSprite(satelliteUrl, 150, 70));
  add("rocket", null, () => svgSprite(rocketUrl, 44, 100));
  add("astronaut", null, () => svgSprite(astronautUrl, 120, 120));
  add("whale", null, () =>
    Promise.all([svgSprite(whaleUrl, 320, 140), svgSprite(whaleTailUrl, 90, 100)]),
  );
  add("mine", 1.55, () => svgSprite(mineUrl, 220, 150));
  add("sail", 3, () => svgSprite(sailUrl, 180, 180));
  add("telescope", 3.88, () => svgSprite(telescopeUrl, 200, 170));
  add("dish", 5.2, () =>
    Promise.all([svgSprite(dishBusUrl, 200, 90), svgSprite(dishHeadUrl, 110, 110)]),
  );
  add("rover", 5.45, () => svgSprite(roverUrl, 100, 60));
  add("probe", null, () => svgSprite(probeUrl, 150, 100));
  add("jelly", null, () => svgSprite(jellyUrl, 80, 60));
  const coronaGlow = glow("226,232,255", [[0, 1], [0.26, 0.55], [0.5, 0.16], [1, 0]]);
  const diamond = glow("255,252,240", [[0, 1], [0.08, 0.85], [0.3, 0.2], [1, 0]]);
  const lampGlow = glow("255,222,160", [[0, 1], [0.2, 0.55], [1, 0]]);
  const goldGlint = glow("255,236,190", [[0, 1], [0.3, 0.5], [1, 0]]);
  const streamers = paintStreamers();
  const redLight = glow("255,120,110", [[0, 1], [0.25, 0.5], [1, 0]]);
  const greenLight = glow("130,235,170", [[0, 1], [0.25, 0.5], [1, 0]]);
  const pulsarGlow = glow("206,222,255", [[0, 1], [0.1, 0.7], [0.35, 0.15], [1, 0]]);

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

  // Ring station between the asteroid belt and the black hole: the wheel
  // turns, the core and its solar wings stay put, rim lights blink.
  function drawStation(g, f) {
    const st = use("station", f);
    const R = v.desk ? clamp(v.W * 0.07, 84, 120) : clamp(v.W * 0.2, 60, 86);
    const y = sy(2.1, f) - f.py * 12;
    if (!st || !seen(y, R * 1.8)) return;
    const [ring, core] = st.a;
    const x = (v.desk ? v.gapX : v.W * 0.72) - f.px * 12;
    const spin = f.t * 0.14;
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
      g.drawImage(ring, -R, -R, R * 2, R * 2);
      g.restore();
    };
    half(false);
    g.drawImage(core, -R * 1.6, -R * 0.43, R * 3.2, R * 0.86);
    half(true);
    for (let i = 0; i < 4; i++) {
      const a = spin + (i * TAU) / 4 + 0.4;
      const on = smooth(0.55, 0.9, Math.sin(f.t * 2.6 + i * 1.9) * 0.5 + 0.5);
      g.globalAlpha = st.k * f.enter * (0.25 + 0.75 * on);
      drawAt(
        g,
        i % 2 ? greenLight : redLight,
        Math.cos(a) * R * 0.87,
        Math.sin(a) * R * 0.87 * flat,
        6 + on * 10,
      );
    }
    g.restore();
    g.globalAlpha = 1;
  }

  // Pulsar between the ice planet and the horizon: two beams sweep round
  // like a lighthouse and come to rest when the sky does.
  function drawPulsar(g, f) {
    const L = v.desk ? 260 : 170;
    const y = sy(4.92, f) - f.py * 9;
    if (!seen(y, L)) return;
    const x = (v.desk ? v.gapX + 30 : v.W * 0.7) - f.px * 9;
    const a = 0.5 + f.t * 0.8;
    g.save();
    g.translate(x, y);
    g.globalAlpha = f.enter;
    [0, Math.PI].forEach((side) => {
      g.save();
      g.rotate(a + side);
      const beam = g.createLinearGradient(0, 0, L, 0);
      beam.addColorStop(0, "rgba(214,228,255,0.6)");
      beam.addColorStop(0.35, "rgba(170,200,255,0.2)");
      beam.addColorStop(1, "rgba(170,200,255,0)");
      g.fillStyle = beam;
      g.beginPath();
      g.moveTo(0, -1.5);
      g.lineTo(L, -L * 0.07);
      g.lineTo(L, L * 0.07);
      g.lineTo(0, 1.5);
      g.fill();
      g.restore();
    });
    drawAt(g, pulsarGlow, 0, 0, 74);
    g.fillStyle = "#f4f8ff";
    g.beginPath();
    g.arc(0, 0, 2.4, 0, TAU);
    g.fill();
    g.restore();
    g.globalAlpha = 1;
  }

  // Space whale: the farthest visitor, faint and very slow.
  function drawWhale(g, f) {
    const art = use("whale", f);
    const w = visit("whale", f, [70, 130]);
    if (!art || !w) return;
    const [body, tail] = art.a;
    const s = (v.desk ? 1 : 0.62) * (0.9 + w.seed * 0.3);
    const span = 320 * s;
    const x = mix(-span * 0.7, v.W + span * 0.7, w.k) - f.px * 4;
    const y = v.H * (0.18 + w.seed * 0.3) + Math.sin(w.k * TAU * 1.5) * 18 - f.py * 4;
    g.save();
    g.globalAlpha = 0.42 * art.k * f.enter * smooth(0, 0.06, w.k) * (1 - smooth(0.94, 1, w.k));
    g.translate(x, y);
    g.rotate(Math.cos(w.k * TAU * 1.5) * 0.05);
    g.scale(s, s);
    g.translate(-160, -70);
    g.save();
    g.translate(40, 70);
    g.rotate(Math.sin(f.t * 0.9) * 0.18);
    g.drawImage(tail, -86, -50, 90, 100);
    g.restore();
    g.drawImage(body, 0, 0, 320, 140);
    g.restore();
    g.globalAlpha = 1;
  }

  // Satellite, rocket and astronaut: occasional visitors drawn from SVG.
  function drawCraft(g, f) {
    const sat = visit("satellite", f, [32, 60]);
    const satArt = use("satellite", f);
    if (sat && satArt) {
      const s = v.desk ? 0.6 : 0.42;
      const dir = sat.seed < 0.5 ? 1 : -1;
      const x = mix(dir > 0 ? -90 : v.W + 90, dir > 0 ? v.W + 90 : -90, sat.k) - f.px * 8;
      const y = v.H * (0.12 + sat.seed * 0.5) + sat.k * v.H * 0.1 - f.py * 8;
      const rot = f.t * 0.35 + sat.seed * 6;
      const a = f.enter * satArt.k;
      g.globalAlpha = a;
      drawAt(g, satArt.a, x, y, 150 * s, 70 * s, rot);
      // The panels catch the sun now and then.
      const glint = Math.pow(Math.max(0, Math.cos(rot * 2)), 24);
      if (glint > 0.02) {
        g.globalAlpha = a * glint;
        drawAt(g, softStar, x + Math.cos(rot) * 46 * s, y + Math.sin(rot) * 46 * s, 44);
      }
    }

    const rk = visit("rocket", f, [36, 64]);
    const rkArt = use("rocket", f);
    if (rk && rkArt) {
      const s = v.desk ? 0.62 : 0.46;
      const dir = rk.seed < 0.5 ? 1 : -1;
      const at = (k) => [
        mix(dir > 0 ? -60 : v.W + 60, dir > 0 ? v.W + 60 : -60, k) - f.px * 8,
        mix(v.H * (0.78 + rk.seed * 0.15), v.H * (0.06 + rk.seed * 0.2), k) - f.py * 8,
      ];
      const [x, y] = at(rk.k);
      const [bx, by] = at(rk.k - 0.01);
      // Smoke left along the path: older puffs wider and fainter.
      for (let i = 1; i <= 14; i++) {
        const k = rk.k - i * 0.012;
        if (k < 0) break;
        const [px, py] = at(k);
        g.globalAlpha = f.enter * rkArt.k * 0.16 * (1 - i / 15);
        drawAt(g, softStar, px, py, (16 + i * 6) * s);
      }
      g.save();
      g.globalAlpha = f.enter * rkArt.k;
      g.translate(x + Math.sin(f.t * 47) * 0.7, y);
      g.rotate(Math.atan2(y - by, x - bx) + Math.PI / 2);
      g.scale(s, s);
      const flick = 0.8 + 0.4 * (0.5 + 0.5 * Math.sin(f.t * 31));
      const flame = g.createLinearGradient(0, 46, 0, 46 + 44 * flick);
      flame.addColorStop(0, "rgba(255,240,200,0.95)");
      flame.addColorStop(0.35, "rgba(255,170,90,0.8)");
      flame.addColorStop(1, "rgba(255,120,60,0)");
      g.fillStyle = flame;
      g.beginPath();
      g.moveTo(-6, 45);
      g.quadraticCurveTo(0, 45 + 52 * flick, 6, 45);
      g.fill();
      g.drawImage(rkArt.a, -22, -50, 44, 100);
      g.restore();
    }

    const as = visit("astronaut", f, [50, 90]);
    const asArt = use("astronaut", f);
    if (as && asArt) {
      const s = v.desk ? 0.62 : 0.45;
      const dir = as.seed < 0.5 ? 1 : -1;
      const x = mix(dir > 0 ? -90 : v.W + 90, dir > 0 ? v.W + 90 : -90, as.k) - f.px * 10;
      const y = v.H * (0.2 + as.seed * 0.45) + Math.sin(as.k * 5) * 30 - f.py * 10;
      g.globalAlpha = f.enter * asArt.k;
      // A loose tether trailing behind.
      g.strokeStyle = "rgba(142,195,181,0.55)";
      g.lineWidth = 1.2;
      g.setLineDash([3, 4]);
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 1; i <= 12; i++)
        g.lineTo(x - dir * i * 11 * s, y + Math.sin(f.t * 1.4 + i * 0.7) * i * 1.2);
      g.stroke();
      g.setLineDash([]);
      drawAt(g, asArt.a, x, y, 120 * s, 120 * s, f.t * 0.22 * dir + as.seed * 4);
    }
    g.globalAlpha = 1;
  }

  // When an object first came into view, in real seconds; forgotten once it
  // leaves, so its short show plays again on the next visit.
  const firsts = {};
  function since(name, f, shown) {
    if (!shown) {
      delete firsts[name];
      return -1;
    }
    if (firsts[name] === undefined) firsts[name] = f.real;
    return f.real - firsts[name];
  }

  // Eclipse at the right edge: a dark disk in front of a far star, its
  // corona around it; the diamond ring flashes once as it comes into view.
  function drawEclipse(g, f) {
    const r = v.desk ? clamp(v.H * 0.05, 32, 48) : 24;
    const x = (v.desk ? v.W - Math.max((v.W - v.right) / 2, r * 1.4) : v.W - r * 1.6) - f.px * 14;
    const y = sy(1.2, f) - f.py * 14;
    const age = since("eclipse", f, seen(y, r * 4));
    if (age < 0) return;
    g.globalAlpha = f.enter * 0.8;
    drawAt(g, coronaGlow, x, y, r * 6.5);
    g.globalAlpha = f.enter * 0.75;
    drawAt(g, streamers, x, y, r * 7, r * 7, f.t * 0.01 + 0.3);
    g.globalAlpha = f.enter;
    g.fillStyle = "#04060a";
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
    g.strokeStyle = "rgba(255,244,226,0.7)";
    g.lineWidth = 1.2;
    g.stroke();
    const flash = smooth(0.25, 0.7, age) * (1 - smooth(0.9, 2.4, age));
    if (flash > 0.01) {
      const dx = x + Math.cos(-0.75) * r;
      const dy = y + Math.sin(-0.75) * r;
      g.globalAlpha = f.enter * flash;
      drawAt(g, diamond, dx, dy, r * 3.2);
      drawAt(g, diamond, dx, dy, r * 6 * flash, 3, 0.2);
      drawAt(g, diamond, dx, dy, r * 4 * flash, 2, 0.2 + Math.PI / 2);
    }
    g.globalAlpha = 1;
  }

  // Mining asteroid in the belt: work lights come on and the drill turns
  // for a few seconds, then the site goes quiet.
  function drawMine(g, f) {
    const m = use("mine", f);
    const s = v.desk ? 0.8 : 0.55;
    const x = (v.desk ? v.gapX : v.W * 0.25) - f.px * 11;
    const y = sy(1.55, f) + Math.sin(f.t * 0.25) * 6 - f.py * 11;
    const age = since("mine", f, !!m && seen(y, 110 * s));
    if (age < 0) return;
    const work = smooth(0.4, 1, age) * (1 - smooth(3.4, 4.2, age));
    const lamp = 0.3 + 0.7 * smooth(0.2, 0.6, age) * (1 - smooth(3.6, 4.4, age));
    g.save();
    g.translate(x, y);
    g.rotate(-0.12);
    g.scale(s, s);
    g.globalAlpha = f.enter * m.k;
    g.drawImage(m.a, -110, -75, 220, 150);
    // The drill head on top of the rig.
    g.save();
    g.translate(0, -67);
    g.rotate(26 * smooth(0.4, 4.2, age));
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
    // Dust where the drill meets the rock.
    for (let i = 0; i < 4; i++) {
      const k = (age * 1.3 + i / 4) % 1;
      g.globalAlpha = f.enter * m.k * work * (1 - k) * 0.5;
      drawAt(g, softStar, (i % 2 ? 1 : -1) * k * 18, -36 - k * 10, 8 + k * 16);
    }
    [[-36, -47], [44, -39]].forEach(([lx, ly]) => {
      g.globalAlpha = f.enter * m.k * lamp;
      drawAt(g, lampGlow, lx, ly, 16 + 30 * lamp);
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // Solar sail: the silver sheet billows once, then settles.
  function drawSail(g, f) {
    const sl = use("sail", f);
    const s = v.desk ? 0.7 : 0.5;
    const x = (v.desk ? v.gapX : v.W * 0.7) + Math.sin(f.t * 0.05) * 20 - f.px * 9;
    const y = sy(3, f) - f.py * 9;
    const age = since("sail", f, !!sl && seen(y, 130 * s));
    if (age < 0) return;
    const run = smooth(0.3, 2.6, age);
    const puff = Math.sin(Math.PI * run);
    g.save();
    g.translate(x, y);
    g.rotate(0.5 + Math.sin(f.t * 0.08) * 0.05);
    g.scale(s * (1 + 0.08 * puff), s * (1 + 0.05 * puff));
    g.globalAlpha = f.enter * sl.k;
    g.drawImage(sl.a, -90, -90, 180, 180);
    if (puff > 0.02) {
      g.globalAlpha = f.enter * sl.k * puff * 0.5;
      drawAt(g, softStar, -40 + 80 * run, -20 + 40 * run, 130);
    }
    g.restore();
    g.globalAlpha = 1;
  }

  // Space telescope: the gold mirror segments catch the light one by one.
  function drawTelescope(g, f) {
    const tl = use("telescope", f);
    const s = v.desk ? 0.72 : 0.5;
    const x = (v.desk ? v.gapX : v.W * 0.3) - f.px * 10;
    const y = sy(3.88, f) + Math.sin(f.t * 0.2) * 5 - f.py * 10;
    const age = since("telescope", f, !!tl && seen(y, 100 * s));
    if (age < 0) return;
    g.save();
    g.translate(x, y);
    g.rotate(-0.18);
    g.scale(s, s);
    g.globalAlpha = f.enter * tl.k;
    g.drawImage(tl.a, -100, -85, 200, 170);
    MIRROR.forEach(([mx, my], i) => {
      const k = age - 0.5 - i * 0.14;
      const on = smooth(0, 0.12, k) * (1 - smooth(0.12, 0.55, k));
      if (on < 0.01) return;
      g.globalAlpha = f.enter * tl.k * on;
      drawAt(g, goldGlint, mx, my - 23, 30);
    });
    g.restore();
    g.globalAlpha = 1;
  }

  // Relay dish near the end of the page: it turns a little to face the
  // "Send an email" button while the Contact section is on screen.
  let sendBtn;
  let dishAim = -0.35;
  function drawDish(g, f) {
    const d = use("dish", f);
    const s = v.desk ? 0.62 : 0.46;
    const x = (v.desk ? v.gapX - 40 : v.W * 0.78) - f.px * 9;
    const y = sy(5.2, f) + Math.sin(f.t * 0.22) * 5 - f.py * 9;
    if (!d || !seen(y, 100 * s)) return;
    const face = v.desk ? 1 : -1;
    const px = x;
    const py = y - 27 * s;
    sendBtn ??= document.querySelector(".btn--send");
    const b = sendBtn?.getBoundingClientRect();
    let want = -0.35;
    if (b && b.width > 0 && b.bottom > 0 && b.top < v.H) {
      const dx = (b.left + b.width / 2 - px) * face;
      want = clamp(Math.atan2(b.top + b.height / 2 - py, dx), -1.2, 1.2);
    }
    dishAim += (want - dishAim) * (1 - Math.exp(-f.dt * 1.6));
    const [bus, head] = d.a;
    g.save();
    g.translate(x, y);
    g.scale(s * face, s);
    g.globalAlpha = f.enter * d.k;
    g.drawImage(bus, -100, -45, 200, 90);
    g.translate(0, -27);
    g.rotate(dishAim);
    g.drawImage(head, -8, -55, 110, 110);
    g.restore();
    g.globalAlpha = 1;
  }

  // Rover on the planet below: it rolls a few metres, leaving wheel tracks,
  // then stops. Drawn in the back pass, just above the limb.
  function drawRover(g, f) {
    const rv = use("rover", f);
    const h = v.H * 0.62;
    const R = Math.max(v.W * 1.05, 900);
    const cx = v.W * 0.5;
    const top = sy(5.45, f);
    const age = since("rover", f, !!rv && top + h * 0.52 < v.H);
    if (age < 0) return;
    const s = v.desk ? 0.5 : 0.38;
    const dist = v.desk ? 64 : 44;
    const x0 = (v.desk ? v.gapX + 30 : v.W * 0.68) - dist / 2;
    const x = x0 + dist * smooth(0.4, 4.2, age);
    const ground = (px) => top + h * 0.52 + R - Math.sqrt(R * R - (px - cx) ** 2);
    const tilt = Math.atan((x - cx) / Math.sqrt(R * R - (x - cx) ** 2));
    g.globalAlpha = f.enter * rv.k;
    g.save();
    g.translate(x, ground(x));
    g.rotate(tilt);
    g.scale(s, s);
    g.globalAlpha = f.enter * rv.k * (0.6 + 0.4 * smooth(0.1, 0.5, age));
    drawAt(g, lampGlow, 36, -26, 26);
    g.globalAlpha = f.enter * rv.k;
    g.drawImage(rv.a, -50, -57, 100, 60);
    g.restore();
    // Tracks behind it (this pass paints nearest first, so after the rover).
    if (x - x0 > 4) {
      g.strokeStyle = "rgba(160,214,208,0.4)";
      g.lineWidth = 1;
      g.setLineDash([2, 3]);
      g.beginPath();
      [-1.5, 1.5].forEach((o) => {
        g.moveTo(x0 - 22 * s, ground(x0) + o);
        g.lineTo(x - 22 * s, ground(x) + o);
      });
      g.stroke();
      g.setLineDash([]);
    }
    g.globalAlpha = 1;
  }

  // Far probe: drifts very slowly toward the dark, shrinking as it goes.
  function drawProbe(g, f) {
    const p = visit("probe", f, [60, 110]);
    const pa = use("probe", f);
    if (!p || !pa) return;
    const dir = p.seed < 0.5 ? 1 : -1;
    const s = (v.desk ? 0.55 : 0.4) * (1 - 0.55 * p.k);
    const x = mix(dir > 0 ? v.W * 0.05 : v.W * 0.95, dir > 0 ? v.W * 0.6 : v.W * 0.4, p.k) - f.px * 5;
    const y = v.H * (0.15 + p.seed * 0.35) + p.k * v.H * 0.08 - f.py * 5;
    g.globalAlpha = f.enter * pa.k * smooth(0, 0.08, p.k) * (1 - smooth(0.7, 1, p.k));
    drawAt(g, pa.a, x, y, 150 * s, 100 * s, dir * (p.k * 0.3 - 0.2));
    g.globalAlpha = 1;
  }

  // Space jellyfish, the whale's companions: a few pulses upward, then they
  // hang in place.
  function drawJellies(g, f) {
    const j = visit("jelly", f, [70, 120]);
    const ja = use("jelly", f);
    if (!j || !ja) return;
    const s = v.desk ? 0.6 : 0.45;
    const T = j.k * visits.jelly.len;
    const fade = smooth(0, 0.1, j.k) * (1 - smooth(0.85, 1, j.k));
    const x0 = (v.desk ? v.gapX : v.W * 0.5) + (j.seed - 0.5) * 120 - f.px * 6;
    const y0 = v.H * (0.6 + j.seed * 0.2) - f.py * 6;
    for (let i = 0; i < (v.desk ? 3 : 2); i++) {
      const q = clamp((T / 14) * 3 - i * 0.35, 0, 3);
      const n = Math.min(Math.floor(q), 2);
      const fr = q - n;
      const rise = (n + smooth(0, 0.6, fr)) * 26 * s;
      const sq = q < 3 ? Math.sin(Math.PI * smooth(0, 0.5, fr)) : 0;
      const x = x0 + (i - 1) * 64 * s + Math.sin(f.t * 0.5 + i) * 4;
      const y = y0 + [0, -34, 20][i] * s - rise + Math.sin(f.t * 0.8 + i) * 4;
      const k = (i === 1 ? 1 : 0.8) * s;
      g.globalAlpha = f.enter * ja.k * fade * 0.35;
      drawAt(g, tealGlow, x, y, 110 * k);
      g.globalAlpha = f.enter * ja.k * fade * 0.7;
      g.strokeStyle = "rgba(170,222,208,0.55)";
      g.lineWidth = 1;
      for (let t = 0; t < 5; t++) {
        g.beginPath();
        const bx = x + (-20 + t * 10) * k * (1 - 0.15 * sq);
        g.moveTo(bx, y + 12 * k);
        for (let seg = 1; seg <= 10; seg++)
          g.lineTo(
            bx + Math.sin(f.t * 1.2 + t + seg * 0.5) * seg * 1.1 * k,
            y + 12 * k + seg * 7 * k * (1 + 0.15 * sq),
          );
        g.stroke();
      }
      g.globalAlpha = f.enter * ja.k * fade * 0.85;
      drawAt(g, ja.a, x, y, 80 * k * (1 - 0.15 * sq), 60 * k * (1 + 0.1 * sq));
    }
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
    meteor: { next: 1.2, start: -1, len: 1 },
    whale: { next: 2, start: -1, len: 70 },
    satellite: { next: 9, start: -1, len: 24 },
    rocket: { next: 19, start: -1, len: 7 },
    astronaut: { next: 26, start: -1, len: 30 },
    probe: { next: 12, start: -1, len: 50 },
    jelly: { next: 33, start: -1, len: 28 },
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
    drawRover(g, f);
    g.globalAlpha = f.enter;
    drawLimb(g, f);
    drawStars(g, f);
    drawNebula(g, f);
  }

  function objects(g, f) {
    drawWhale(g, f);
    drawJellies(g, f);
    drawProbe(g, f);
    drawEclipse(g, f);
    drawOrrery(g, f);
    drawGiant(g, f);
    drawBelt(g, f);
    drawMine(g, f);
    drawHole(g, f);
    drawSail(g, f);
    drawWorld(g, f);
    drawIce(g, f);
    drawTelescope(g, f);
    drawStation(g, f);
    drawPulsar(g, f);
    drawDish(g, f);
    drawVisitors(g, f);
    drawCraft(g, f);
  }

  const hits = [];

  function tap(x, y, now) {
    hits.push({ x, y, at: now, d: mix(200, 340, Math.random()) * (v.desk ? 1 : 0.7) });
    if (hits.length > 4) hits.shift();
    return 1.6;
  }

  function taps(g, f) {
    for (let i = hits.length - 1; i >= 0; i--) {
      const h = hits[i];
      const k = (f.real - h.at) / 0.55;
      if (k > 2.6) {
        hits.splice(i, 1);
        continue;
      }
      if (k < 1) {
        const d = (1 - easeOut(k)) * h.d;
        const tail = Math.min(160, h.d - d + 8);
        streak(g, h.x + 0.84 * d, h.y - 0.54 * d, 0.84, -0.54, tail, 1.6, IVORY, 0.95 * f.enter);
      }
      const flare = k < 1 ? smooth(0.65, 1, k) : 1 - smooth(1, 2.6, k);
      if (flare > 0) {
        g.globalAlpha = flare * f.enter;
        drawAt(g, softStar, h.x, h.y, 54 * (0.7 + 0.3 * flare));
        g.globalAlpha = 1;
      }
    }
  }

  resize(view);
  return { resize, objects, back, tap, taps };
}

// Black hole: the disk crosses in front of the shadow, and the light of its
// far side bends over and under it. Positions are solved once; each repaint
// only slides the disk texture around, faster near the centre.
async function paintHole(detail, disk) {
  const w = Math.round(340 * detail);
  const h = Math.round(204 * detail);
  const AN = disk.w;
  const RN = disk.h;
  const tex = new Float32Array(AN * RN);
  for (let k = 0; k < AN * RN; k++) tex[k] = 0.3 + (1.15 * disk.data[k * 4]) / 255;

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

// Mirror segment centres of telescope.svg, ordered round the mirror so the
// glint travels in a circle.
const MIRROR = [
  [-32.6, 0], [-24.4, 14.1], [-16.3, 28.2], [-24.4, -14.1], [-16.3, 0], [-8.1, 14.1],
  [0, 28.2], [-16.3, -28.2], [-8.1, -14.1], [8.1, 14.1], [16.3, 28.2], [0, -28.2],
  [8.1, -14.1], [16.3, 0], [24.4, 14.1], [16.3, -28.2], [24.4, -14.1], [32.6, 0],
].sort((a, b) => Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]));

// Corona streamers around the eclipsed star.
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
