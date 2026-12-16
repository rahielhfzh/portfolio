// Picks how hard the sky may work from how the page is really running, so a
// slow phone gets a steady picture instead of a stuttering one.

// Best first. `dpr` caps the canvas density; `hold` freezes the sky while the
// page is scrolling and lets it glide to its new place afterwards.
const STEPS = [
  { fps: 60, dpr: 1.5, hold: false },
  { fps: 30, dpr: 1.5, hold: false },
  { fps: 30, dpr: 1, hold: false },
  { fps: 30, dpr: 1, hold: true },
];

// Drawings per check.
const WINDOW = 30;

// Too slow: this share of frames late, or this much of the frame budget spent
// drawing. Going up again needs far more room than staying.
const LATE = 0.15;
const FULL = 0.5;
const ROOM_LATE = 0.04;
const ROOM = 0.22;

// Checks in a row before going down or up. Each step down doubles the wait to
// go up, so the sky settles instead of swinging between two steps.
const DOWN = 2;
const UP = 2;
const UP_MAX = 64;

export function createPace(desk) {
  const memory = navigator.deviceMemory || 8;
  const weak =
    memory <= 2 || (memory <= 4 && navigator.hardwareConcurrency <= 4);

  // Phones stay at half rate: an even 30 with room to spare scrolls better,
  // and runs cooler, than a 60 that comes and goes.
  const top = desk ? 0 : 1;
  let step = !desk && weak ? 2 : top;
  let frames = 0;
  let late = 0;
  let cost = 0;
  let last = 0;
  let bad = 0;
  let good = 0;
  let need = UP;

  function reset() {
    frames = late = cost = 0;
  }

  function judge() {
    const now = STEPS[step];
    const each = cost / frames;
    const lates = late / frames;

    if (lates > LATE || each > (1000 / now.fps) * FULL) {
      good = 0;
      if (++bad >= DOWN && step < STEPS.length - 1) {
        step++;
        bad = 0;
        need = Math.min(need * 2, UP_MAX);
      }
      return;
    }

    bad = 0;
    const next = step > top ? STEPS[step - 1] : null;
    if (next && lates < ROOM_LATE && each < (1000 / next.fps) * ROOM) {
      if (++good >= need) {
        step--;
        good = 0;
      }
    } else good = 0;
  }

  return {
    get now() {
      return STEPS[step];
    },

    // Is this display frame one to draw on? The slack absorbs timer jitter.
    due(now) {
      return now - last > 1000 / STEPS[step].fps - 4;
    },

    // How long the page can sleep before the next drawing: at half rate the
    // frames in between are not asked for at all, so the browser does not
    // run a whole empty update for each.
    rest() {
      return STEPS[step].fps > 30 ? 0 : 1000 / STEPS[step].fps - 13;
    },

    // Once per drawing: its frame time, and its work on the main thread.
    drew(now, ms) {
      const gap = now - last;
      last = now;

      // A pause, not a slow frame.
      if (gap > 400) {
        reset();
        return;
      }

      frames++;
      cost += ms;

      // Late by a display frame or more.
      if (gap > 1000 / STEPS[step].fps + 12) late++;
      if (frames >= WINDOW) {
        judge();
        reset();
      }
    },

    // Loading and theme changes are slow for reasons of their own.
    skip: reset,
  };
}
