// The background sky: one loop, two scenes (midnight for dark, sunrise for
// light). By default the sky animates continuously; every object loops
// seamlessly on the scene clock. The loop only pauses while the tab is hidden.
// Visitors who ask for reduced motion get the calm behaviour instead: the sky
// moves only after something happens (page load, scroll, theme change,
// pointer), its clock slows to a halt within five seconds, and then the loop
// stops entirely until the next interaction (WCAG 2.2.2).
import { clamp, easeOut, gust, makeCanvas, smooth } from "./kit.js";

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
// The scene clock runs at full speed for RUN ms after a wake, then eases to a
// stop by STOP ms.
const RUN = 3000;
const STOP = 4800;
// The outgoing scene sets (sun sinks, stars dim) before a theme reveal.
const LEAVE = 0.32;
const LEAVE_TO = 0.45;

export function initSky(el, isDark) {
  const desktop = window.matchMedia("(min-width: 1024px)");
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  const layers = {};
  el.querySelectorAll("[data-sky]").forEach((wrap) => {
    const canvas = wrap.querySelector("canvas");
    layers[wrap.dataset.sky] = {
      name: wrap.dataset.sky,
      wrap,
      canvas,
      ctx: canvas.getContext("2d"),
      scene: null,
      loading: null,
      enter: 0,
      t: 0,
    };
  });
  const all = Object.values(layers);
  if (!all.length || !all[0].ctx) return;

  let view;
  let active;
  let leaving = false;
  let raf = 0;
  let lastDraw = 0;
  let real = 0;
  let maxScroll = 1;
  let cam = null;
  let awakeAt = performance.now();
  let fadeUntil = 0;
  let tapUntil = 0;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0, cx: -1e4, cy: -1e4 };
  // General 17: whether the "Send an email" button is on screen, eased, and
  // where it is, shared by every object that reacts to it.
  let sendBtn = null;
  let live = 0;
  let btn = null;
  function readButton(dt) {
    if (!sendBtn || !sendBtn.isConnected) sendBtn = document.querySelector(".btn--send");
    const b = sendBtn && sendBtn.getBoundingClientRect();
    const on = !!(b && b.width > 0 && b.bottom > 0 && b.top < view.H);
    btn = on ? b : btn;
    live += ((on ? 1 : 0) - live) * (1 - Math.exp(-dt * 1.6));
    if (live < 0.001) live = 0;
  }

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
      dpr: Math.min(window.devicePixelRatio || 1, 1.5),
    };
    view.veil = makeVeil(view);
    readScroll();
    all.forEach((l) => {
      if (l.scene && (l === active || l.enter > 0)) fit(l);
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

  function draw(l, dt, scrolling) {
    const { ctx } = l;
    const { W, H, dpr } = view;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    const f = {
      t: l.t,
      // Real seconds, for fades that must finish even after the clock stops.
      real,
      dt,
      s: cam,
      cam: cam * TRAVEL,
      px: ptr.x,
      py: ptr.y,
      enter: easeOut(l.enter),
      // Planet surfaces pause while a phone scrolls, to keep scrolling smooth.
      hold: scrolling && !view.desk,
      // General 16: the shared periodic breeze (0..1).
      gust: gust(l.t),
      live,
      btn,
      // General 18: the pointer in CSS pixels (far away when there is none).
      mx: ptr.cx,
      my: ptr.cy,
    };
    l.scene.objects(ctx, f);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = VEIL[l.name];
    ctx.drawImage(view.veil, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (l.scene.front) l.scene.front(ctx, f);
    if (l.scene.taps) l.scene.taps(ctx, f);
    // The backdrop slides in underneath, so it is painted nearest layer first.
    ctx.globalCompositeOperation = "destination-over";
    l.scene.back(ctx, f);
  }

  function frame(now) {
    raf = 0;
    // Phones draw at most ~30 fps, so scrolling keeps its frame budget.
    if (!view.desk && now - lastDraw < 29) {
      raf = requestAnimationFrame(frame);
      return;
    }
    // The camera follows real time, so it never trails behind on slow
    // devices; the scene clock is capped to avoid jumps.
    const span = Math.min((now - lastDraw) / 1000, 0.25);
    const dt = Math.min(span, 0.05);
    lastDraw = now;
    real += dt;

    const target = progress();
    cam += (target - cam) * (1 - Math.exp(-span * 7));
    const scrolling = Math.abs(target - cam) > 0.0004;
    if (!scrolling) cam = target;
    ptr.x += (ptr.tx - ptr.x) * (1 - Math.exp(-dt * 2.5));
    ptr.y += (ptr.ty - ptr.y) * (1 - Math.exp(-dt * 2.5));
    const pointing =
      Math.abs(ptr.tx - ptr.x) + Math.abs(ptr.ty - ptr.y) > 0.002;
    if (!pointing) {
      ptr.x = ptr.tx;
      ptr.y = ptr.ty;
    }
    const speed = calm.matches ? 1 - smooth(RUN, STOP, now - awakeAt) : 1;
    readButton(dt);

    let fading = false;
    all.forEach((l) => {
      if (!l.scene) return;
      const was = l.enter;
      const goal = l !== active ? 0 : leaving ? LEAVE_TO : 1;
      const rate = leaving && l === active ? (1 - LEAVE_TO) / LEAVE : 1 / FADE;
      l.enter =
        l.enter < goal
          ? Math.min(goal, l.enter + dt * rate)
          : Math.max(goal, l.enter - dt * rate);
      if (l.enter !== goal) fading = true;
      l.t += dt * speed;
      if (l === active || l.enter > 0) draw(l, dt, scrolling);
      else if (was > 0) release(l);
    });

    if (
      scrolling ||
      pointing ||
      fading ||
      speed > 0 ||
      now < fadeUntil ||
      now < tapUntil
    )
      raf = requestAnimationFrame(frame);
  }

  // Starts the loop if it is stopped. `ambient` also restarts the scene clock.
  function wake(ambient) {
    if (ambient) awakeAt = performance.now();
    if (raf || document.hidden || !view) return;
    lastDraw = performance.now() - 17;
    raf = requestAnimationFrame(frame);
  }

  // The hidden theme keeps its sprites but gives its canvas memory back.
  function release(l) {
    l.canvas.width = l.canvas.height = 1;
  }

  function load(l) {
    if (l.scene) return Promise.resolve(l);
    if (!l.loading)
      l.loading = LOAD[l.name]().then(
        (m) => {
          l.scene = m.createScene(view, () => {
            // A finished texture fades in over ~1.2 s of real time.
            fadeUntil = performance.now() + 1700;
            if (l === active) wake(false);
          });
          return l;
        },
        (err) => {
          // Offline or blocked: the CSS gradient stays; retry next time.
          l.loading = null;
          throw err;
        },
      );
    return l.loading;
  }

  function show(l) {
    if (l !== active) return;
    fit(l);
    l.wrap.classList.add("is-ready");
    wake(true);
  }

  // `instant` comes from the circular reveal: the old picture is already a
  // snapshot, so the outgoing scene is dropped at once.
  function activate(dark, instant) {
    active = layers[dark ? "midnight" : "sunrise"];
    leaving = false;
    if (instant)
      all.forEach((l) => {
        if (l !== active && l.enter > 0) {
          l.enter = 0;
          release(l);
        }
      });
    if (cam === null) cam = progress();
    const l = active;
    if (l.scene) show(l);
    else load(l).then(show, () => {});
  }

  measure();
  activate(isDark());

  document.addEventListener("themechange", (ev) =>
    activate(ev.detail.dark, ev.detail.instant),
  );
  document.addEventListener("themeleave", () => {
    if (!active || !active.scene) return;
    leaving = true;
    wake(false);
  });
  document.addEventListener("themepreload", (ev) => {
    load(layers[ev.detail.dark ? "midnight" : "sunrise"]).catch(() => {});
  });
  // A tap on empty sky: a meteor at midnight, a startled flock at sunrise.
  document.addEventListener("skytap", (ev) => {
    const l = active;
    if (!l || !l.scene || !l.scene.tap || l.enter < 0.5) return;
    const secs = l.scene.tap(ev.detail.x, ev.detail.y, real);
    tapUntil = performance.now() + secs * 1000;
    wake(false);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      wake(false);
      return;
    }
    cancelAnimationFrame(raf);
    raf = 0;
  });
  calm.addEventListener?.("change", () => wake(true));

  window.addEventListener("scroll", () => wake(true), { passive: true });

  let resizing = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      measure();
      wake(false);
    }, 150);
  });
  if ("ResizeObserver" in window)
    new ResizeObserver(() => {
      readScroll();
      wake(false);
    }).observe(document.body);

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.addEventListener(
      "pointermove",
      (ev) => {
        ptr.tx = (ev.clientX / view.W - 0.5) * 2;
        ptr.ty = (ev.clientY / view.H - 0.5) * 2;
        ptr.cx = ev.clientX;
        ptr.cy = ev.clientY;
        wake(false);
      },
      { passive: true },
    );
    document.documentElement.addEventListener("pointerleave", () => {
      ptr.cx = ptr.cy = -1e4;
    });
  }
}
