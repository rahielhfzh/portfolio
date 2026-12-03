// The background sky: one loop, two scenes (midnight for dark, sunrise for
// light). Only the scene of the active theme is loaded and drawn; both run
// together just for the crossfade.
import { clamp, easeOut, makeCanvas } from "./kit.js";

const LOAD = {
  midnight: () => import("./midnight.js"),
  sunrise: () => import("./sunrise.js"),
};
// How much of each object is dissolved behind text columns. Layers as wide as
// the screen are never veiled (that would show the columns as pillars); they
// are painted dim enough for text instead.
const VEIL = { midnight: 0.84, sunrise: 0.76 };
// How far the camera travels over a whole page, in viewport heights.
export const TRAVEL = 5;
const FADE = 1.3;

export function initSky(el, isDark) {
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = window.matchMedia("(min-width: 1024px)");
  const saveData = !!(navigator.connection && navigator.connection.saveData);
  const isStill = () => motion.matches || saveData;

  const layers = {};
  el.querySelectorAll("[data-sky]").forEach((wrap) => {
    const canvas = wrap.querySelector("canvas");
    layers[wrap.dataset.sky] = {
      name: wrap.dataset.sky,
      wrap,
      canvas,
      ctx: canvas.getContext("2d"),
      scene: null,
      loading: false,
      enter: 0,
      t: 0,
    };
  });
  const all = Object.values(layers);
  if (!all.length || !all[0].ctx) return;

  let view;
  // 0 is full quality; each step up saves more work on slow devices.
  let level = 0;
  let active;
  let raf = 0;
  let timer = 0;
  let busy = false;
  let last = 0;
  let lastDraw = 0;
  let slow = 0;
  let maxScroll = 1;
  let cam = null;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };

  function measure() {
    const W = el.clientWidth;
    const H = el.clientHeight;
    const box = (sel) => {
      const n = document.querySelector(sel);
      return n && n.getBoundingClientRect();
    };
    const aside = box(".aside");
    const main = box(".main");
    const full = box(".certs") || box(".notfound");
    const desk = desktop.matches;
    const split = desk && aside && main;
    const columns = split
      ? [
          [aside.left, aside.right],
          [main.left, main.right],
        ]
      : [full && desk ? [full.left, full.right] : [0, W]];

    view = {
      W,
      H,
      desk,
      columns,
      // The empty column between sidebar and content.
      gapX: split ? (aside.right + main.left) / 2 : W / 2,
      right: split ? main.right : columns[0][1],
      left: columns[0][0],
      dpr: Math.min(window.devicePixelRatio || 1, 1.5) * (level ? 0.75 : 1),
    };
    view.veil = makeVeil(view);
    readScroll();
    all.forEach((l) => {
      if (l.scene) fit(l);
    });
  }

  function makeVeil({ W, columns }) {
    const n = 256;
    const c = makeCanvas(n, 1);
    const g = c.getContext("2d");
    const img = g.createImageData(n, 1);
    const soft = 44;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n) * W;
      let a = 0;
      columns.forEach(([l, r]) => {
        a = Math.max(
          a,
          Math.min(clamp((x - l) / soft + 1), clamp((r - x) / soft + 1)),
        );
      });
      img.data[i * 4 + 3] = 255 * a * a * (3 - 2 * a);
    }
    g.putImageData(img, 0, 0);
    return c;
  }

  function fit(l) {
    const w = Math.round(view.W * view.dpr);
    const h = Math.round(view.H * view.dpr);
    if (l.canvas.width !== w || l.canvas.height !== h) {
      l.canvas.width = w;
      l.canvas.height = h;
    }
    l.scene.resize(view);
  }

  function readScroll() {
    maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      0,
    );
  }

  const progress = () =>
    maxScroll > 40 ? clamp(window.scrollY / maxScroll) : 0;

  function draw(l, dt) {
    const { ctx } = l;
    const { W, H, dpr } = view;
    l.t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    const f = {
      t: l.t,
      dt,
      s: cam,
      cam: cam * TRAVEL,
      px: ptr.x,
      py: ptr.y,
      enter: easeOut(l.enter),
      still: isStill(),
      // Planet surfaces pause while a phone scrolls, or on slow devices.
      hold: level > 1 || (busy && lite()),
    };
    l.scene.objects(ctx, f);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = VEIL[l.name];
    ctx.drawImage(view.veil, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (l.scene.front) l.scene.front(ctx, f);
    // The backdrop slides in underneath, so it is painted nearest layer first.
    ctx.globalCompositeOperation = "destination-over";
    l.scene.back(ctx, f);
  }

  function drawStill() {
    if (cam === null || isStill()) cam = 0;
    all.forEach((l) => {
      if (!l.scene || l !== active) return;
      l.enter = 1;
      // A fixed moment, so every repaint shows the same picture.
      l.t = 20;
      draw(l, 0);
    });
  }

  // At rest the loop sleeps between frames (about 30 fps on desktop, 24 on
  // phones). While the camera moves or the theme changes it runs at full rate
  // on desktop and at half rate on phones, where scrolling must stay smooth.
  const rest = () => (level > 2 ? 66 : view.desk ? 33 : 42);
  const lite = () => !view.desk || level > 1;

  function frame(now) {
    const gap = now - last;
    last = now;

    if (busy && lite() && now - lastDraw < 29) {
      raf = requestAnimationFrame(frame);
      return;
    }

    const target = progress();
    const scrolling = Math.abs(target - cam) > 0.0004;
    const fading = all.some(
      (l) => l.scene && (l === active ? l.enter < 1 : l.enter > 0),
    );
    // The camera follows real time, so it never trails behind on slow devices;
    // the scene clock is capped to avoid jumps.
    const real = (now - lastDraw) / 1000;
    const dt = Math.min(real, 0.05);
    lastDraw = now;

    cam += (target - cam) * (1 - Math.exp(-real * 7));
    if (Math.abs(target - cam) < 0.0004) cam = target;
    ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 2.5));
    ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 2.5));

    const started = performance.now();
    all.forEach((l) => {
      if (!l.scene) return;
      const was = l.enter;
      l.enter = clamp(l.enter + (l === active ? dt : -dt) / FADE);
      if (l === active || l.enter > 0) draw(l, dt);
      else if (was > 0) release(l);
    });
    adapt(performance.now() - started, gap - (busy ? 0 : rest() - 8));

    busy = scrolling || fading;
    if (busy) raf = requestAnimationFrame(frame);
    else
      timer = setTimeout(() => {
        timer = 0;
        raf = requestAnimationFrame(frame);
      }, rest() - 12);
  }

  function wake() {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    raf = requestAnimationFrame(frame);
  }

  // The hidden theme keeps its sprites but gives its canvas memory back.
  function release(l) {
    l.canvas.width = l.canvas.height = 1;
  }

  // If frames keep coming in late, step down: resolution first, then rate.
  function adapt(cost, gap) {
    if (gap > 250) return;
    slow = clamp(slow + (cost > 12 || gap > 30 ? 1 : -0.5), 0, 60);
    if (slow < 60 || level > 2) return;
    slow = 0;
    level++;
    if (level === 1) measure();
  }

  function run() {
    cancelAnimationFrame(raf);
    clearTimeout(timer);
    raf = timer = 0;
    if (cam === null) cam = progress();
    if (isStill()) drawStill();
    else if (!document.hidden) {
      last = lastDraw = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function activate(dark) {
    active = layers[dark ? "midnight" : "sunrise"];
    const l = active;
    if (l.scene) {
      fit(l);
      run();
      return;
    }
    run();
    if (l.loading) return;
    l.loading = true;
    LOAD[l.name]().then(
      (m) => {
        l.scene = m.createScene(view, () => {
          if (isStill()) drawStill();
        });
        fit(l);
        l.wrap.classList.add("is-ready");
        run();
      },
      () => {
        // Offline or blocked: the CSS gradient stays; retry on next switch.
        l.loading = false;
      },
    );
  }

  measure();
  activate(isDark());

  document.addEventListener("themechange", (ev) => activate(ev.detail.dark));
  document.addEventListener("visibilitychange", run);
  motion.addEventListener("change", () => {
    cam = null;
    run();
  });

  window.addEventListener("scroll", wake, { passive: true });

  let resizing = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      measure();
      if (isStill()) drawStill();
    }, 150);
  });
  if ("ResizeObserver" in window)
    new ResizeObserver(readScroll).observe(document.body);

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.addEventListener(
      "pointermove",
      (ev) => {
        ptr.tx = (ev.clientX / view.W - 0.5) * 2;
        ptr.ty = (ev.clientY / view.H - 0.5) * 2;
      },
      { passive: true },
    );
  }
}
