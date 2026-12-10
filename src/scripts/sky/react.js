// How the sky answers a click or a tap (input.js), shared by both scenes. Every
// response is an offset that settles back to rest: the sky itself stays a
// pure function of its clock, so when nothing is touched it draws exactly
// what it always drew. Nothing here allocates once created.
//
// Reduced motion (f.calm): responses keep their light (a glow, a brighter
// star) and drop their motion (no bursts, rings, pushes or speed-ups).
import { decay } from "./kit.js";
import { clamp, smooth } from "./math.js";

// ---- Drift: a small displacement any sky object can carry ({ox, oy, ovx,
// ovy}), pushed by taps, breath and the hovering mouse, pulled home by a critically
// damped spring (no overshoot), and capped so nothing is thrown off course.
export function drift(o, dt, w, lim) {
  if (o.ox === 0 && o.oy === 0 && o.ovx === 0 && o.ovy === 0) return false;

  o.ovx += (-w * w * o.ox - 2 * w * o.ovx) * dt;
  o.ovy += (-w * w * o.oy - 2 * w * o.ovy) * dt;
  o.ox = clamp(o.ox + o.ovx * dt, -lim, lim);
  o.oy = clamp(o.oy + o.ovy * dt, -lim, lim);
  if (
    Math.abs(o.ox) + Math.abs(o.oy) < 0.05 &&
    Math.abs(o.ovx) + Math.abs(o.ovy) < 0.5
  ) {
    o.ox = o.oy = o.ovx = o.ovy = 0;
    return false;
  }

  return true;
}

// A push from (x, y) on an object last seen at (px, py): away from the point
// when (dx, dy) is zero, else along that unit direction; strongest at the
// point, gone at `radius`. `kick` is the speed given, in px/s.
export function push(o, px, py, x, y, dx, dy, radius, kick) {
  const rx = px - x;
  const ry = py - y;
  const d = Math.sqrt(rx * rx + ry * ry);
  if (d >= radius) return;

  const k = (1 - d / radius) * (1 - d / radius) * kick;
  if (dx === 0 && dy === 0) {
    const n = d || 1;
    o.ovx += (rx / n) * k;
    o.ovy += (ry / n) * k;
  } else {
    o.ovx += dx * k;
    o.ovy += dy * k;
  }
}

// Hover: an object near a fast-moving cursor is carried a little along
// with it, for as long as the cursor keeps moving.
export function carry(o, px, py, inp, radius, dt) {
  if (!inp.mouse || inp.speed < 160) return;

  const rx = px - inp.mx;
  const ry = py - inp.my;
  const d2 = rx * rx + ry * ry;
  if (d2 >= radius * radius) return;

  const k = 1 - Math.sqrt(d2) / radius;
  o.ovx += inp.vx * 0.9 * k * k * dt * 6;
  o.ovy += inp.vy * 0.9 * k * k * dt * 6;
}

// ---- The dragon's mind: where it looks, how far its path has been sped
// ahead, and its breath.
//
// A click or tap on it: its pearl and stars flash (half-life 0.18 s) and it
// breathes for BREATH s, unless a breath began within BREATH_GAP (then it
// only flashes, so quick clicks never stack). The third tap within TAP_SPAN
// sends it on a sprint: its clock runs up to 2.2x and back over SPRINT s
// (a sine, never a jump), then not again for SPRINT_GAP s.
const BREATH = 0.6;
const BREATH_GAP = 1.2;
const TAP_SPAN = 4;
const SPRINT = 2.5;
const SPRINT_GAP = 6;

export function dragonMind() {
  return {
    lead: 0,
    sprint: -1,
    sprintAt: -99,
    breath: 0,
    power: 1,
    breathAt: -99,
    taps: new Float64Array([-99, -99, -99]),
    tapN: 0,
    gaze: 0,
    near: 0,
    // Whether the gaze was updated last frame (the dragon was drawn).
    looked: false,
    flash: 0,
    // Set when a breath begins (the scene adds its gust), then cleared.
    burst: false,
    // Last frame's head and mouth, for hits and the breath.
    seen: false,
    hx: 0,
    hy: 0,
    mx: 0,
    my: 0,
    dx: 1,
    dy: 0,
  };
}

export function dragonTap(m, real, calm) {
  m.flash = 1;
  if (calm) return;

  m.taps[m.tapN] = real;
  m.tapN = (m.tapN + 1) % 3;
  let recent = 0;
  for (let i = 0; i < 3; i++) if (real - m.taps[i] < TAP_SPAN) recent++;

  if (recent === 3 && real - m.sprintAt > SPRINT + SPRINT_GAP) {
    m.sprint = 0;
    m.sprintAt = real;
    m.taps.fill(-99);
  }

  if (real - m.breathAt >= BREATH_GAP) breathe(m, real, 1, BREATH);
}

function breathe(m, real, power, time) {
  m.breath = time;
  m.power = power;
  m.breathAt = real;
  m.burst = true;
}

// Once a frame, before the dragon is drawn. Returns whether anything is
// still settling (the loop keeps running for it).
export function dragonStep(m, f) {
  const dt = f.dt;
  if (m.sprint >= 0) {
    m.sprint += dt;
    // 1x -> 2.2x -> 1x: the path's own clock is sped, never jumped.
    m.lead += 1.2 * Math.sin(Math.PI * Math.min(1, m.sprint / SPRINT)) * dt;
    if (m.sprint >= SPRINT) m.sprint = -1;
  }

  m.breath = Math.max(0, m.breath - dt);
  m.flash = decay(m.flash, dt, 0.18);

  // Off screen, the head is not drawn: its gaze relaxes on its own.
  if (!m.looked) {
    m.gaze = decay(m.gaze, dt, 0.12);
    m.near = decay(m.near, dt, 0.12);
  }

  m.looked = false;

  return m.sprint >= 0 || m.breath > 0 || m.flash > 0 || m.gaze !== 0;
}

// Hover (devices that have it): the head turns toward a cursor that comes
// near (up to 15 degrees), and the pearl brightens with it; both ease back
// when it leaves.
export function dragonGaze(m, f, hx, hy, ang, reach) {
  let target = 0;
  let near = 0;
  const p = f.inp;
  if (p && p.mouse && !f.calm) {
    const dx = p.mx - hx;
    const dy = p.my - hy;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < reach) {
      near = 1 - smooth(reach * 0.5, reach, d);
      let a = Math.atan2(dy, dx) - ang;
      a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2;
      target = clamp(a, -0.26, 0.26) * near;
    }
  }

  const k = 1 - Math.exp(-f.dt * 6);
  m.looked = true;
  m.gaze += (target - m.gaze) * k;
  m.near += (near - m.near) * k;
  if (Math.abs(m.gaze) < 0.0005 && target === 0) m.gaze = 0;
  if (m.near < 0.001 && near === 0) m.near = 0;
}

// Whether (x, y) is on the dragon as last drawn: its head or any part of its
// body (samples every other spine point).
export function onDragon(m, spine, x, y, R) {
  if (!m.seen) return false;

  let dx = x - m.hx;
  let dy = y - m.hy;
  if (dx * dx + dy * dy < R * R * 6) return true;

  for (let i = 0; i < spine.length; i += 2) {
    const p = spine[i];
    const r = (p.r || R) * 1.5;
    dx = x - p.x;
    dy = y - p.y;
    if (dx * dx + dy * dy < r * r) return true;
  }

  return false;
}

// ---- The flock (mantas at midnight, birds at sunrise).
//
// Hover: the cursor coming near scares the nearest ones aside. A click or
// tap on the flock scatters it from that point and moves it on to its next
// formation.
export function flockMind(n) {
  const birds = [];
  for (let i = 0; i < n; i++)
    birds.push({ ox: 0, oy: 0, ovx: 0, ovy: 0, sx: -999, sy: -999 });
  return { birds, lead: 0, goal: 0, seen: false, cx: 0, cy: 0, r: 0 };
}

// Moves the formation clock on to the end of the current 2.5 s figure.
export function flockNext(m, t) {
  const at = (((t + m.goal) % 2.5) + 2.5) % 2.5;
  m.goal += 2.5 - at + 0.01;
}

export function flockStep(m, f) {
  const k = 1 - Math.exp(-f.dt * 4);
  m.lead += (m.goal - m.lead) * k;
  if (Math.abs(m.goal - m.lead) < 0.0005) m.lead = m.goal;
  let moving = m.lead !== m.goal;
  for (let i = 0; i < m.birds.length; i++)
    if (drift(m.birds[i], f.dt, 3, 60)) moving = true;

  return moving;
}

// Scares one bird away from the cursor, before it is drawn at (x, y).
export function flockShy(o, x, y, f, radius) {
  const p = f.inp;
  if (!p || !p.mouse || f.calm) return;

  const rx = x - p.mx;
  const ry = y - p.my;
  const d2 = rx * rx + ry * ry;
  if (d2 >= radius * radius || d2 < 0.01) return;

  const d = Math.sqrt(d2);
  const k = (1 - d / radius) * (1 - d / radius) * 1400 * f.dt;
  o.ovx += (rx / d) * k;
  o.ovy += (ry / d) * k;
}

export function onFlock(m, x, y) {
  if (!m.seen) return false;

  const dx = x - m.cx;
  const dy = y - m.cy;
  return dx * dx + dy * dy < m.r * m.r;
}
