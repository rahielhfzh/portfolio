// The background sky: one loop, two scenes (midnight for dark, sunrise for
// light). By default the sky animates continuously; every object loops
// seamlessly on the scene clock. The loop only pauses while the tab is hidden.
// Visitors who ask for reduced motion get the calm behaviour instead: the sky
// moves only after something happens (page load, scroll, theme change,
// pointer), its clock slows to a halt within five seconds, and then the loop
// stops entirely until the next interaction (WCAG 2.2.2).
import { createInput } from "./input.js";
import { clamp, easeOut, makeCanvas, smooth } from "./kit.js";

const LOAD = {
  midnight: () => import("./midnight.js"),
  sunrise: () => import("./sunrise.js"),
};

// How much of each sky object is dissolved. The veil is even across the whole
// width, so the gap between the two text columns is no brighter than the
// columns themselves. Layers as wide as the screen are not veiled; they are
// painted dim enough for text instead.
const VEIL = { midnight: 0.84, sunrise: 0.76 };

// The whale's own layer is dissolved less, so it still reads behind text.
const SOFT_VEIL = { midnight: 0.5, sunrise: 0.45 };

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

// Hovering or focusing the theme toggle lets the scene start to set, a hint
// of what the button does: its fade eases to PREVIEW in PREVIEW_S seconds.
const PREVIEW = 0.6;
const PREVIEW_S = 0.35;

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
  let lastLate = -1;
  let awakeAt = performance.now();
  let fadeUntil = 0;
  let previewing = false;
  let returning = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const input = createInput(() => wake(false));

  // Whether the "Send an email" button is on screen, eased, and where it is,
  // shared by the closing scene at the foot of the page.
  // Its box is measured with the layout (load, resize, body resize), never
  // per frame: a layout read inside the loop would force a synchronous
  // reflow on every scrolled frame.
  let live = 0;
  let btn = null;
  let btnBox = null;

  function measureButton() {
    const el = document.querySelector(".btn--send");
    const b = el && el.getBoundingClientRect();
    btnBox =
      b && b.width > 0
        ? {
            left: b.left,
            width: b.width,
            top: b.top + window.scrollY,
            bottom: b.bottom + window.scrollY,
          }
        : null;
  }

  function readButton(dt) {
    const y = window.scrollY;
    const on = !!(btnBox && btnBox.bottom - y > 0 && btnBox.top - y < view.H);
    if (on) btn = btnBox;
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

    // Objects, stars and the whale: dimmed evenly everywhere.
    view.veil = makeVeil({ W, columns: [[-Infinity, Infinity]] });
    readScroll();
    measureButton();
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

    if (!l.layer || l.layer.width !== w || l.layer.height !== h) {
      l.layer = makeCanvas(w, h);
      l.softBox = null;
    } else if (l.softBox) {
      // Same size, new view: drop whatever the whale left behind.
      l.layer.getContext("2d").clearRect(0, 0, w, h);
      l.softBox = null;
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

    // One frame record per layer, refilled each frame (no garbage).
    const f =
      l.f ||
      (l.f = {
        t: 0,
        real: 0,
        dt: 0,
        s: 0,
        cam: 0,
        px: 0,
        py: 0,
        enter: 0,
        live: 0,
        btn: null,
        inp: input.state,
        calm: false,
      });
    f.t = l.t;

    // Real seconds, for fades that must finish even after the clock stops.
    f.real = real;
    f.dt = dt;
    f.s = cam;
    f.cam = cam * TRAVEL;
    f.px = ptr.x;
    f.py = ptr.y;
    f.enter = easeOut(l.enter);
    f.live = live;
    f.btn = btn;

    // Input: the mouse (hover) and reduced motion (respond in light, not in
    // motion).
    f.calm = calm.matches;

    // Taps since the last frame go to the scene on screen, before
    // it draws, so it can answer in this very frame.
    if (l === active && l.scene.input) {
      for (let i = 0; i < input.count; i++) l.scene.input(input.events[i], f);
    }

    // The objects that roam the sky are dissolved evenly across the screen.
    l.scene.objects(ctx, f);
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha = VEIL[l.name];
    ctx.drawImage(view.veil, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    if (l.scene.soft && l.layer) {
      // The whale's layer is touched only inside the rectangle it painted
      // (last frame's, to clear; this frame's, to veil and composite), not
      // over the whole screen.
      const lg = l.layer.getContext("2d");
      lg.setTransform(dpr, 0, 0, dpr, 0, 0);
      const was = l.softBox;
      if (was) lg.clearRect(was[0], was[1], was[2] - was[0], was[3] - was[1]);
      l.softBox = null;
      const box = l.scene.soft(lg, f);
      if (box) {
        const x0 = Math.max(0, Math.floor(box[0]));
        const y0 = Math.max(0, Math.floor(box[1]));
        const x1 = Math.min(W, Math.ceil(box[2]));
        const y1 = Math.min(H, Math.ceil(box[3]));

        // Cleared next frame even when off screen: it may have painted.
        const sb = l.softKeep || (l.softKeep = [0, 0, 0, 0]);
        sb[0] = Math.floor(box[0]);
        sb[1] = Math.floor(box[1]);
        sb[2] = Math.ceil(box[2]);
        sb[3] = Math.ceil(box[3]);
        l.softBox = sb;
        if (x1 > x0 && y1 > y0) {
          const w = x1 - x0;
          const h = y1 - y0;
          const vw = view.veil.width;

          lg.globalCompositeOperation = "destination-out";
          lg.globalAlpha = SOFT_VEIL[l.name];
          lg.drawImage(
            view.veil,
            (x0 / W) * vw,
            0,
            (w / W) * vw,
            1,
            x0,
            y0,
            w,
            h,
          );

          lg.globalAlpha = 1;
          lg.globalCompositeOperation = "source-over";

          ctx.drawImage(
            l.layer,
            x0 * dpr,
            y0 * dpr,
            w * dpr,
            h * dpr,
            x0,
            y0,
            w,
            h,
          );
        }
      }
    }

    l.scene.front(ctx, f);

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

    // R1: the sky's own time of day follows the reader down the page.
    const late = Math.round(smooth(0.08, 0.92, cam) * 400) / 400;
    if (late !== lastLate) {
      el.style.setProperty("--sky-late", late);
      lastLate = late;
    }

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
    input.step(dt);

    let fading = false;
    for (let i = 0; i < all.length; i++) {
      const l = all[i];
      if (!l.scene) continue;

      const was = l.enter;
      const goal =
        l !== active ? 0 : leaving ? LEAVE_TO : previewing ? PREVIEW : 1;
      if (returning && l === active && l.enter >= 1) returning = false;
      const rate =
        leaving && l === active
          ? (1 - LEAVE_TO) / LEAVE
          : l === active && (previewing || returning)
            ? (1 - PREVIEW) / PREVIEW_S
            : 1 / FADE;
      l.enter =
        l.enter < goal
          ? Math.min(goal, l.enter + dt * rate)
          : Math.max(goal, l.enter - dt * rate);
      if (l.enter !== goal) fading = true;
      l.t += dt * speed;
      if (l === active || l.enter > 0) draw(l, dt, scrolling);
      else if (was > 0) release(l);
    }

    input.clear();
    const busy =
      input.busy() ||
      !!(active && active.scene && active.scene.busy && active.scene.busy());

    if (scrolling || pointing || fading || busy || speed > 0 || now < fadeUntil)
      raf = requestAnimationFrame(frame);
  }

  // Starts the loop if it is stopped. `ambient` also restarts the scene clock.
  function wake(ambient) {
    if (ambient) awakeAt = performance.now();
    if (raf || document.hidden || !view) return;

    lastDraw = performance.now() - 17;
    raf = requestAnimationFrame(frame);
  }

  // The hidden theme keeps its sprites but gives its canvas memory back:
  // both screen-sized canvases and the scene's screen-sized textures.
  function release(l) {
    l.canvas.width = l.canvas.height = 1;
    l.layer = null;
    l.softBox = null;
    l.scene.sleep?.();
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

  document.addEventListener("themechange", (ev) => {
    previewing = returning = false;
    activate(ev.detail.dark, ev.detail.instant);
  });

  document.addEventListener("themepreview", (ev) => {
    const on = !!ev.detail.on && !calm.matches;
    if (on === previewing) return;

    previewing = on;
    returning = !on;
    wake(false);
  });

  document.addEventListener("themeleave", () => {
    previewing = returning = false;
    if (!active || !active.scene) return;

    leaving = true;
    wake(false);
  });

  document.addEventListener("themepreload", (ev) => {
    load(layers[ev.detail.dark ? "midnight" : "sunrise"]).catch(() => {});
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      wake(false);
      return;
    }

    cancelAnimationFrame(raf);
    raf = 0;
  });

  // Leaving the page (navigation, back/forward cache) stops the loop; a page
  // restored from that cache picks up where it was.
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(raf);
    raf = 0;
  });

  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) {
      measure();
      wake(false);
    }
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
      measureButton();
      wake(false);
    }).observe(document.body);

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.addEventListener(
      "pointermove",
      (ev) => {
        ptr.tx = (ev.clientX / view.W - 0.5) * 2;
        ptr.ty = (ev.clientY / view.H - 0.5) * 2;
        wake(false);
      },
      { passive: true },
    );
  }
}
