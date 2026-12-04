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
      // Windmills stand on the middle hill, in front of it and behind the
      // nearest one (this pass paints nearest first, underneath).
      if (l.depth === 0.7) drawWindmills(g, f, l, y, h);
      if (l.depth === 0.7) drawTrain(g, f, l, y, h);
      if (l.depth === 1) drawShore(g, f, l, y, h);
      if (l.depth === 0.5) drawObservatory(g, f, l, y, h);
      g.globalAlpha = f.enter;
      g.drawImage(l.img, -30 - f.px * 10 * l.depth, y, v.W + 60, h + 2);
    });
    g.globalAlpha = 1;
  }

  function drawWindmills(g, f, hill, top, h) {
    const wm = art.use("windmill", f);
    if (!wm) return;
    const [tower, blades] = wm.a;
    const shift = -30 - f.px * 10 * hill.depth;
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
    spots.forEach(([x, size], i) => {
      const local = x - shift;
      const ground =
        top + h - v.H * (hill.base + (fbm(local / 260 + hill.seed, hill.seed, 0, 4) - 0.5) * 0.2);
      const s = (v.desk ? 0.62 : 0.46) * size;
      g.globalAlpha = f.enter * wm.k;
      drawAt(g, blades, x, ground + (26 - 124) * s, 140 * s, 140 * s, f.t * 1.1 + i * 0.8);
      g.drawImage(tower, x - 35 * s, ground - 124 * s, 70 * s, 130 * s);
    });
  }

  // Zeppelin: the morning echo of the ring station.
  function drawZeppelin(g, f) {
    const z = art.use("zeppelin", f);
    const s = v.desk ? 0.85 : 0.55;
    const y = sy(1.75, f) + Math.sin(f.t * 0.3) * 10 - f.py * 12;
    if (!z || !seen(y, 120 * s)) return;
    const x = (v.desk ? v.gapX : v.W * 0.6) + Math.sin(f.t * 0.07) * 30 - f.px * 12;
    g.save();
    g.globalAlpha = f.enter * z.k;
    g.translate(x, y);
    g.rotate(Math.sin(f.t * 0.25) * 0.03);
    g.scale(s, s);
    g.drawImage(z.a, -130, -55, 260, 110);
    // The propeller behind the gondola, a spinning blur.
    const spin = Math.abs(Math.cos(f.t * 20));
    g.fillStyle = "rgba(122,106,90,0.55)";
    g.beginPath();
    g.ellipse(-22, 39, 1.6, 9 * spin + 1, 0, 0, TAU);
    g.fill();
    g.restore();
  }

  function drawWhaleAt(g, f, it, x, y, s, facing) {
    const [body, tail] = it.a;
    g.save();
    g.translate(x, y);
    g.scale(s * facing, s);
    g.translate(-160, -70);
    g.save();
    g.translate(40, 70);
    g.rotate(Math.sin(f.t * 0.9) * 0.18);
    g.drawImage(tail, -86, -50, 90, 100);
    g.restore();
    g.drawImage(body, 0, 0, 320, 140);
    g.restore();
  }

  // Floating island at the right edge (the sun owns the middle gap), with
  // a cloud whale swimming back and forth beside it, far and hazy.
  function drawIsland(g, f) {
    const isl = art.use("island", f);
    const s = v.desk ? 0.62 : 0.44;
    const y = sy(2.7, f) + Math.sin(f.t * 0.4) * 8 - f.py * 6;
    if (!isl || !seen(y, 300 * s)) return;
    const x = (v.desk ? Math.max(v.right + 70 * s, v.W - 72 * s) : v.W * 0.8) - f.px * 6;
    g.globalAlpha = f.enter * isl.k * 0.92;
    g.drawImage(isl.a, x - 110 * s, y - 100 * s, 220 * s, 200 * s);
    const wh = art.use("whale", f);
    if (wh) {
      const a = f.t * 0.05 + 0.6;
      g.globalAlpha = f.enter * wh.k * 0.9;
      drawWhaleAt(
        g,
        f,
        wh,
        x - (150 + (0.5 + 0.5 * Math.sin(a)) * 220) * s,
        y - 120 * s + Math.sin(a * 2) * 18 * s,
        s * 0.7,
        Math.cos(a) >= 0 ? -1 : 1,
      );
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

  // Ground height of a hill at screen x (the same profile paintHill draws).
  const groundAt = (hill, top, h, x, f) => {
    const local = x + 30 + f.px * 10 * hill.depth;
    return top + h - v.H * (hill.base + (fbm(local / 260 + hill.seed, hill.seed, 0, 4) - 0.5) * 0.2);
  };
  const shownTop = (top) => top < v.H * 0.98;

  // These sit in the back pass, which paints nearest first: each object's
  // front parts are drawn before what lies behind them.

  // Observatory on the far hill: the dome turns a little, then rests.
  function drawObservatory(g, f, hill, top, h) {
    const ob = art.use("observatory", f);
    const age = since("observatory", f, !!ob && shownTop(top));
    if (age < 0) return;
    const s = v.desk ? 0.6 : 0.45;
    const x = v.desk ? Math.max(v.left / 2, 60) : v.W * 0.42;
    const y = groundAt(hill, top, h, x, f) + 4 * s;
    const turn = mix(-7, 8, smooth(0.3, 2.6, age));
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    g.translate(-45, -78);
    g.globalAlpha = f.enter * ob.k;
    // Telescope peeking out of the slit.
    g.strokeStyle = "#8aa0ae";
    g.lineWidth = 5;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(45 + turn, 24);
    g.lineTo(45 + turn + 14, 6);
    g.stroke();
    g.save();
    g.beginPath();
    g.arc(45, 42, 34, Math.PI, TAU);
    g.clip();
    g.fillStyle = "#9fb2c0";
    g.fillRect(40 + turn, 4, 10, 40);
    g.restore();
    g.drawImage(ob.a, 0, 0, 90, 80);
    g.restore();
    g.globalAlpha = 1;
  }

  // Small train on the middle hill: runs for a few seconds, then stops.
  function drawTrain(g, f, hill, top, h) {
    const tr = art.use("train", f);
    const age = since("train", f, !!tr && shownTop(top));
    if (age < 0) return;
    const [loco, car] = tr.a;
    const s = v.desk ? 0.5 : 0.38;
    const from = v.desk ? v.gapX + 40 : v.W * 0.62;
    const to = v.desk ? v.gapX - 130 : v.W * 0.3;
    const run = smooth(0.3, 5.3, age);
    const head = mix(from, to, run);
    const moving = 1 - smooth(4.6, 5.3, age);
    const ground = (x) => groundAt(hill, top, h, x, f);
    const place = (x, w, ht, img) => {
      const ang = Math.atan2(ground(x + 6) - ground(x - 6), 12);
      g.save();
      g.translate(x, ground(x) - 1);
      g.rotate(ang);
      g.drawImage(img, (-w / 2) * s, -ht * s, w * s, ht * s);
      g.restore();
    };
    g.globalAlpha = f.enter * tr.k;
    // Steam puffs over everything.
    for (let i = 0; i < 5; i++) {
      const k = (age * 1.2 + i / 5) % 1;
      const a = moving * (1 - k) * 0.7;
      if (a < 0.02) continue;
      g.globalAlpha = f.enter * tr.k * a;
      drawAt(g, haloSoft, head - 22 * s + k * 40 * s, ground(head) - 44 * s - k * 30 * s, (10 + k * 26) * s * 2);
    }
    g.globalAlpha = f.enter * tr.k;
    place(head, 80, 44, loco);
    for (let i = 0; i < 3; i++) place(head + (70 + i * 62) * s, 60, 40, car);
    // The track.
    g.strokeStyle = "rgba(154,115,80,0.45)";
    g.lineWidth = 1.4;
    g.beginPath();
    for (let x = to - 40; x <= from + 240 * s; x += 8) g.lineTo(x, ground(x) - 0.5);
    g.stroke();
    g.globalAlpha = 1;
  }

  // On the near hill: a cottage whose windows glow warm for a moment, and
  // a small lake with a sailing boat that drifts a little, then rests.
  function drawShore(g, f, hill, top, h) {
    const shown = shownTop(top);
    const ground = (x) => groundAt(hill, top, h, x, f);
    const co = art.use("cottage", f);
    const cAge = since("cottage", f, !!co && shown);
    if (cAge >= 0) {
      const s = v.desk ? 0.55 : 0.4;
      const x = v.desk ? v.W - 60 : v.W * 0.84;
      const y = ground(x) + 6 * s;
      const warm = smooth(0.3, 0.9, cAge) * (1 - smooth(2.4, 3.6, cAge));
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      g.translate(-70, -86);
      if (warm > 0.01) {
        g.globalAlpha = f.enter * co.k * warm * 0.7;
        drawAt(g, haloWarm, 51.5, 61.5, 40);
        drawAt(g, haloWarm, 84.5, 61.5, 40);
        g.globalAlpha = f.enter * co.k * warm;
        g.fillStyle = "#ffd59a";
        g.fillRect(46, 56, 11, 11);
        g.fillRect(79, 56, 11, 11);
      }
      g.globalAlpha = f.enter * co.k;
      g.drawImage(co.a, 0, 0, 140, 90);
      g.restore();
    }
    const bt = art.use("boat", f);
    const bAge = since("boat", f, !!bt && shown);
    if (bAge >= 0) {
      const s = v.desk ? 0.55 : 0.42;
      const lx = v.desk ? v.gapX - 10 : v.W * 0.3;
      const rx = 64 * s;
      const ry = 8 * s;
      const ly = Math.max(ground(lx - rx), ground(lx), ground(lx + rx)) + ry * 1.8;
      const bx = lx + mix(-24, 12, smooth(0.3, 3.5, bAge)) * s;
      g.globalAlpha = f.enter * bt.k;
      g.drawImage(bt.a, bx - 25 * s, ly - 50 * s, 50 * s, 54 * s);
      g.globalAlpha = f.enter * bt.k * 0.6;
      g.fillStyle = "#f3f8f8";
      g.beginPath();
      g.ellipse(lx - rx * 0.25, ly - ry * 0.3, rx * 0.5, ry * 0.25, 0, 0, TAU);
      g.fill();
      g.globalAlpha = f.enter * bt.k;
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

  // Radio tower near Contact: the top light blinks a few times while the
  // "Send an email" button is on screen.
  let sendBtn;
  function drawTower(g, f) {
    const tw = art.use("tower", f);
    const s = v.desk ? 0.7 : 0.5;
    const base = sy(5.94, f) - f.py * 8;
    const top = base - 220 * s;
    if (!tw || !seen(top, 220 * s)) return;
    const x = (v.desk ? v.W - 56 : v.W * 0.9) - f.px * 8;
    sendBtn ??= document.querySelector(".btn--send");
    const b = sendBtn?.getBoundingClientRect();
    const age = since("tower", f, !!b && b.width > 0 && b.bottom > 0 && b.top < v.H);
    g.globalAlpha = f.enter * tw.k;
    g.drawImage(tw.a, x - 30 * s, top, 60 * s, 220 * s);
    if (age >= 0) {
      const n = (age - 0.3) / 0.7;
      const on = n > 0 && n < 4 ? Math.pow(Math.sin(Math.PI * (n % 1)), 2) : 0;
      if (on > 0.01) {
        g.globalAlpha = f.enter * tw.k * on;
        drawAt(g, beacon, x, top + 3 * s, 40 * s);
      }
    }
    g.globalAlpha = 1;
  }

  // Weather balloon, biplane and paraglider: occasional SVG visitors.
  function drawFlyers(g, f) {
    const wb = visit("weather", f, [26, 48]);
    const wbArt = art.use("weather", f);
    if (wb && wbArt) {
      const s = v.desk ? 0.55 : 0.42;
      const x = mix(v.W * 0.08, v.W * 0.92, wb.seed) + Math.sin(f.t * 0.7) * 10 - f.px * 10;
      const y = mix(v.H + 90, -110, wb.k) - f.py * 10;
      g.globalAlpha = f.enter * wbArt.k;
      drawAt(g, wbArt.a, x, y, 70 * s, 150 * s, Math.sin(f.t * 1.1) * 0.06);
    }

    const bp = visit("biplane", f, [30, 56]);
    const bpArt = art.use("biplane", f);
    if (bp && bpArt) {
      const s = v.desk ? 0.62 : 0.44;
      const dir = bp.seed < 0.5 ? 1 : -1;
      const x = mix(dir > 0 ? -120 : v.W + 120, dir > 0 ? v.W + 120 : -120, bp.k) - f.px * 12;
      const y = v.H * (0.15 + bp.seed * 0.35) + Math.sin(bp.k * TAU * 2) * 20 - f.py * 12;
      g.save();
      g.globalAlpha = f.enter * bpArt.k;
      g.translate(x, y);
      g.rotate(Math.cos(bp.k * TAU * 2) * 0.08 * dir);
      g.scale(s * dir, s);
      g.drawImage(bpArt.a, -90, -45, 180, 90);
      const spin = Math.abs(Math.cos(f.t * 24));
      g.fillStyle = "rgba(90,80,70,0.45)";
      g.beginPath();
      g.ellipse(76, 2, 1.8, 16 * spin + 2, 0, 0, TAU);
      g.fill();
      g.restore();
    }

    const pg = visit("glider", f, [34, 64]);
    const pgArt = art.use("glider", f);
    if (pg && pgArt) {
      const s = v.desk ? 0.5 : 0.38;
      const dir = pg.seed < 0.5 ? 1 : -1;
      // Drifts across, with one lazy turn in the middle.
      const turn = smooth(0.4, 0.68, pg.k) * TAU;
      const x =
        mix(dir > 0 ? -90 : v.W + 90, dir > 0 ? v.W + 90 : -90, pg.k) +
        Math.sin(turn) * 70 * dir -
        f.px * 10;
      const y =
        mix(v.H * 0.12, v.H * 0.42, pg.k) * (0.7 + pg.seed * 0.5) -
        (1 - Math.cos(turn)) * 34 -
        f.py * 10;
      g.globalAlpha = f.enter * pgArt.k;
      drawAt(g, pgArt.a, x, y, 140 * s, 150 * s, Math.cos(turn) * 0.1 * dir - 0.04 * dir);
    }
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
    weather: { next: 10, start: -1, len: 24 },
    biplane: { next: 16, start: -1, len: 14 },
    glider: { next: 23, start: -1, len: 28 },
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
    drawIsland(g, f);
    drawZeppelin(g, f);
    drawBalloons(g, f);
    drawKite(g, f);
    drawTower(g, f);
    const b = visit("birds", f, [8, 20]);
    if (b) drawBirds(g, f, b.k, b.seed);
    const p = visit("plane", f, [14, 28]);
    if (p) drawPlane(g, p.k, p.seed);
    drawFlyers(g, f);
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
    g.strokeStyle = "#4a5f62";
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
