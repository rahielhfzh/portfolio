// Reduced motion: the loop halts within 5 s of an interaction (WCAG 2.2.2).
import { createInput } from "./input.js";
import { clamp, easeOut, smooth } from "./math.js";
import { createPace } from "./pace.js";

const LOAD = {
  midnight: () => import("./midnight.js"),
  sunrise: () => import("./sunrise.js"),
};

// How far the camera travels over a whole page, in viewport heights.
const TRAVEL = 5;
const FADE = 1.3;

// Full speed for RUN ms after a wake, then eases to a stop by STOP ms.
const RUN = 3000;
const STOP = 4800;

// A scroll counts as over this long after its last event (pace.js, hold).
const SCROLL_END = 140;

// The outgoing scene sets before a theme reveal.
const LEAVE = 0.32;
const LEAVE_TO = 0.45;

// Toggle hover: the fade eases to PREVIEW in PREVIEW_S seconds.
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
      late: wrap.querySelector(".sky-late"),
      lateAt: -1,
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
  let nap = 0;
  let lastDraw = 0;
  let real = 0;
  let maxScroll = 1;
  let cam = null;
  let scrolledAt = -1e9;
  let moving = false;
  let paused = false;

  // The canvases were cleared by a resize: the next frame must draw.
  let stale = false;
  let awakeAt = performance.now();
  let fadeUntil = 0;
  let previewing = false;
  let returning = false;
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const input = createInput(() => wake(false));
  const pace = createPace(desktop.matches);

  // Measured with the layout: a read inside the loop would force a reflow.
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

  function readButton(dt, y) {
    const on = !!(btnBox && btnBox.bottom - y > 0 && btnBox.top - y < view.H);
    if (on) btn = btnBox;
    live += ((on ? 1 : 0) - live) * (1 - Math.exp(-dt * 1.6));
    if (live < 0.001) live = 0;
  }

  const density = () => Math.min(window.devicePixelRatio || 1, pace.now.dpr);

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

    const column = split
      ? main
      : full && desk
        ? full
        : { left: 0, right: W };

    const next = {
      W,
      H,
      desk,
      gapX: split ? (aside.right + main.left) / 2 : W / 2,
      right: column.right,
      dpr: density(),
    };

    readScroll();
    measureButton();

    // A phone's address bar sliding away fires resize, but the sky (100lvh)
    // keeps its size: nothing to repaint.
    if (view && Object.keys(next).every((k) => next[k] === view[k])) return;

    view = next;
    all.forEach((l) => {
      if (l.scene && (l === active || l.enter > 0)) fit(l);
    });
  }

  function fit(l) {
    stale = true;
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

  const progress = (y = window.scrollY) =>
    maxScroll > 40 ? clamp(y / maxScroll) : 0;

  function draw(l, dt) {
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

    // Reduced motion: respond in light, not in motion.
    f.calm = calm.matches;

    // Handed over before drawing, so the scene answers in this very frame.
    if (l === active && l.scene.input) {
      for (let i = 0; i < input.count; i++) l.scene.input(input.events[i], f);
    }

    l.scene.draw(ctx, f);

    // Set on the layer itself: a variable on the parent restyled both skies.
    const late = Math.round(smooth(0.08, 0.92, cam) * 400) / 400;
    if (late !== l.lateAt) {
      l.late.style.opacity = late;
      l.lateAt = late;
    }
  }

  function frame(now) {
    raf = 0;

    // Held: the last picture stays until the scroll is over.
    const held = pace.now.hold && now - scrolledAt < SCROLL_END;
    if (!stale && (held || !pace.due(now))) {
      if (held) {
        lastDraw = now - 1000 / 60;
        pace.skip();
      }
      raf = requestAnimationFrame(frame);
      return;
    }

    // A new density repaints the textures: never in the middle of a scroll,
    // and always right before a drawing, so no empty canvas is shown.
    if (!moving && density() !== view.dpr) measure();
    stale = false;
    const started = performance.now();

    // The camera follows real time; the scene clock is capped to avoid jumps.
    const span = Math.min((now - lastDraw) / 1000, 0.25);
    const dt = Math.min(span, 0.05);
    lastDraw = now;
    real += dt;

    // Read once, before anything is written.
    const y = window.scrollY;
    const target = progress(y);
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
    readButton(dt, y);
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
      if (l === active || l.enter > 0) draw(l, dt);
      else if (was > 0) release(l);
    }

    input.clear();
    moving = scrolling || fading;
    pace.drew(now, performance.now() - started);
    if (fading) pace.skip();

    if (paused && !fading) return;

    const busy =
      input.busy() ||
      !!(active && active.scene && active.scene.busy && active.scene.busy());

    if (scrolling || pointing || fading || busy || speed > 0 || now < fadeUntil)
      later(pace.rest() - (performance.now() - now));
  }

  // A frame now, or after a nap of `ms`.
  function later(ms) {
    if (ms > 1)
      nap = setTimeout(() => {
        nap = 0;
        raf = requestAnimationFrame(frame);
      }, ms);
    else raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    clearTimeout(nap);
    raf = nap = 0;
  }

  // Starts the loop if it is stopped. `ambient` also restarts the scene clock;
  // `force` draws even behind an open dialog.
  function wake(ambient, force) {
    if (ambient) awakeAt = performance.now();
    if (raf || nap || document.hidden || !view || (paused && !force)) return;

    // Far enough back for the very next frame to be drawn.
    lastDraw = performance.now() - 34;
    raf = requestAnimationFrame(frame);
  }

  // The hidden theme gives its screen-sized canvases and textures back.
  function release(l) {
    l.canvas.width = l.canvas.height = 1;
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
            pace.skip();
            if (l === active) wake(false, true);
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
    wake(true, true);
  }

  // `instant`: the old picture is already a snapshot, so it is dropped at once.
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

    stop();
  });

  // A page restored from the back/forward cache picks up where it was.
  window.addEventListener("pagehide", stop);

  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) {
      measure();
      wake(false);
    }
  });

  calm.addEventListener?.("change", () => wake(true));

  window.addEventListener(
    "scroll",
    () => {
      scrolledAt = performance.now();
      wake(true);
    },
    { passive: true },
  );

  // Behind an open dialog the sky is blurred or covered: it waits, so the
  // blur is not worked out again on every frame.
  const dialogs = document.querySelectorAll("dialog");
  if (dialogs.length) {
    const watch = new MutationObserver(() => {
      paused = !!document.querySelector("dialog[open]");
      if (!paused) wake(true);
    });
    dialogs.forEach((d) =>
      watch.observe(d, { attributes: true, attributeFilter: ["open"] }),
    );
  }

  let resizing = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => {
      measure();
      wake(false, true);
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
