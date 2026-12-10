// Never calls preventDefault: the page and the browser's gestures always win.

// A press on these belongs to the page, not to the sky.
const PAGE =
  "a, button, input, select, textarea, summary, label, dialog, [role], [tabindex], [contenteditable], " +
  ".tag, .entry, .skill, .palette, p, h1, h2, h3, h4, h5, h6, li, dt, dd, figure, img, picture, svg, " +
  "kbd, code, pre, blockquote, table";

const TAP_MOVE = 10;
const TAP_MS = 350;

// Touches this close to the side edges are left to back/forward swipes.
const EDGE = 24;
const QUEUE = 4;
const MAC = /Mac/.test(navigator.platform || navigator.userAgent);

export function createInput(wake) {
  // One object, updated in place: mouse in CSS px, eased speed in px/s.
  const state = { mouse: false, mx: 0, my: 0, vx: 0, vy: 0, speed: 0 };
  let lastX = 0;
  let lastY = 0;
  let moved = false;

  // Taps waiting for the next frame: {type: "tap", x, y, touch}.
  const events = [];
  for (let i = 0; i < QUEUE; i++)
    events.push({ type: "tap", x: 0, y: 0, touch: false });
  let count = 0;

  let id = -1;
  let sx = 0;
  let sy = 0;
  let st = 0;
  let scroll0 = 0;
  let touch = false;

  function push(x, y, isTouch) {
    // A full queue drops the oldest: only the latest few matter.
    if (count === QUEUE) {
      const first = events[0];
      for (let i = 1; i < QUEUE; i++) events[i - 1] = events[i];
      events[QUEUE - 1] = first;
      count--;
    }

    const e = events[count++];
    e.x = x;
    e.y = y;
    e.touch = isTouch;
    wake();
  }

  const drop = () => {
    id = -1;
  };

  function onPage(ev) {
    const t = ev.target;
    return !t || !t.closest || !!t.closest(PAGE);
  }

  function down(ev) {
    // A second finger is a pinch: whatever was starting is dropped.
    if (!ev.isPrimary) {
      drop();
      return;
    }

    if (onPage(ev) || document.querySelector("dialog[open]")) return;

    const isTouch = ev.pointerType === "touch";

    // Taken on pointerdown: a context menu can swallow the pointerup.
    if (
      !isTouch &&
      (ev.button === 2 || (MAC && ev.button === 0 && ev.ctrlKey))
    ) {
      push(ev.clientX, ev.clientY, false);
      return;
    }

    if (ev.button !== 0) return;
    if (isTouch && (ev.clientX < EDGE || ev.clientX > window.innerWidth - EDGE))
      return;

    touch = isTouch;
    id = ev.pointerId;
    sx = ev.clientX;
    sy = ev.clientY;
    st = performance.now();
    scroll0 = window.scrollY;
  }

  function move(ev) {
    if (ev.pointerId !== id) return;

    const dx = ev.clientX - sx;
    const dy = ev.clientY - sy;

    // Moving away from the press makes it a scroll, a drag or a selection.
    if (dx * dx + dy * dy > TAP_MOVE * TAP_MOVE) drop();
  }

  function up(ev) {
    if (ev.pointerId !== id) return;

    id = -1;
    const dx = ev.clientX - sx;
    const dy = ev.clientY - sy;
    const quick = performance.now() - st < TAP_MS;
    const still = dx * dx + dy * dy < TAP_MOVE * TAP_MOVE;
    const sel = window.getSelection && window.getSelection();
    const clean = window.scrollY === scroll0 && !(sel && !sel.isCollapsed);
    if (quick && still && clean) push(sx, sy, touch);
  }

  // A scroll during the press means the finger was scrolling the page.
  function scrolled() {
    if (id >= 0 && Math.abs(window.scrollY - scroll0) > 2) drop();
  }

  function hover(ev) {
    if (ev.pointerType === "touch" || !ev.isPrimary) return;

    state.mouse = true;
    state.mx = ev.clientX;
    state.my = ev.clientY;
    moved = true;
    wake();
  }

  function away(ev) {
    if (ev.pointerType !== "touch") state.mouse = false;
  }

  const hoverMQ = window.matchMedia("(hover: hover)");
  let hovering = false;

  function setHover() {
    const on = hoverMQ.matches && !document.hidden;
    if (on === hovering) return;

    hovering = on;
    const op = on ? "addEventListener" : "removeEventListener";
    document[op]("pointermove", hover, { passive: true });
    document.documentElement[op]("pointerleave", away);

    if (!on) {
      state.mouse = false;
      state.vx = state.vy = state.speed = 0;
    }
  }

  const hidden = () => {
    drop();
    setHover();
  };

  const opts = { passive: true };
  document.addEventListener("pointerdown", down, opts);
  document.addEventListener("pointermove", move, opts);
  document.addEventListener("pointerup", up, opts);
  document.addEventListener("pointercancel", drop, opts);
  window.addEventListener("blur", drop);
  window.addEventListener("scroll", scrolled, opts);
  document.addEventListener("visibilitychange", hidden);
  if (hoverMQ.addEventListener) hoverMQ.addEventListener("change", setHover);
  setHover();

  return {
    state,
    events,

    // The loop reads the queued taps, then calls clear().
    get count() {
      return count;
    },

    clear() {
      count = 0;
    },

    step(dt) {
      if (dt > 0) {
        const k = 1 - Math.exp(-dt * 12);
        const ix = moved ? (state.mx - lastX) / dt : 0;
        const iy = moved ? (state.my - lastY) / dt : 0;

        state.vx += (ix - state.vx) * k;
        state.vy += (iy - state.vy) * k;
        if (Math.abs(state.vx) + Math.abs(state.vy) < 1)
          state.vx = state.vy = 0;
        state.speed = Math.sqrt(state.vx * state.vx + state.vy * state.vy);
      }

      lastX = state.mx;
      lastY = state.my;
      moved = false;
    },

    // Keeps the loop running while the mouse is still slowing down.
    busy() {
      return state.speed > 0;
    },

    destroy() {
      document.removeEventListener("pointerdown", down, opts);
      document.removeEventListener("pointermove", move, opts);
      document.removeEventListener("pointerup", up, opts);
      document.removeEventListener("pointercancel", drop, opts);
      window.removeEventListener("blur", drop);
      window.removeEventListener("scroll", scrolled, opts);
      document.removeEventListener("visibilitychange", hidden);
      if (hoverMQ.removeEventListener)
        hoverMQ.removeEventListener("change", setHover);

      if (hovering) {
        document.removeEventListener("pointermove", hover, { passive: true });
        document.documentElement.removeEventListener("pointerleave", away);
      }

      hovering = false;
      state.mouse = false;
      count = 0;
    },
  };
}
