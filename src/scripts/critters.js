// The page's little residents: at Midnight, friendly aliens and monsters;
// at Sunrise, quick woodland animals (each one the other's counterpart, on
// the same control, answering the same way). Each one has a hover response (only where
// the device can hover, or on keyboard focus) and a click response, which a
// left click, a right click, a tap and Enter/Space all give alike.
//
// Rules they keep:
// - They are decoration on top of a working control: aria-hidden, no
//   pointer events, absolutely placed (no layout shift), and they never
//   call preventDefault or hold up a link: a click's own action happens at
//   once, the monster plays alongside it.
// - Only transform and opacity are animated (CSS transitions for hover, the
//   Web Animations API for clicks). One response at a time per monster: a
//   click during one is ignored, so quick clicks never stack.
// - Reduced motion: they appear and fade in place, nothing travels.
// - main.js starts them for the theme on show; a change of theme stops
//   them (every listener and every monster removed) and starts the other
//   cast.
import "../styles/critters/index.css";

// ---- Colours: Midnight's own (violet, teal, ice) and ink for the eyes.
const V = "#a79be6";
const VD = "#6f61c0";
const VL = "#cbc2f5";
const T = "#8ec3b5";
const TD = "#4f8f80";
const I = "#cfe0ff";
const ID = "#8fa6d6";
const K = "#16132b";
const W = "#f6f4ff";
const VOID = "#0b0918";

const MAC = /Mac/.test(navigator.platform || navigator.userAgent);

// An eye: white, pupil, glint. Its group blinks (CSS) when the monster shows.
const eye = (x, y, r, c = "") =>
  `<g class="c-eye ${c}"><circle cx="${x}" cy="${y}" r="${r}" fill="${W}" stroke="${K}" stroke-width=".9"/>` +
  `<circle class="c-pupil" cx="${x + r * 0.15}" cy="${y + r * 0.12}" r="${(r * 0.5).toFixed(2)}" fill="${K}"/>` +
  `<circle cx="${x - r * 0.28}" cy="${y - r * 0.3}" r="${(r * 0.2).toFixed(2)}" fill="${W}"/></g>`;

const svg = (w, h, body) =>
  `<span class="c-art"><svg viewBox="0 0 ${w} ${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">${body}</svg></span>`;

// A furry outline: a circle of little bumps.
function fuzz(cx, cy, r, n) {
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const x = (cx + Math.cos(a) * r).toFixed(1);
    const y = (cy + Math.sin(a) * r).toFixed(1);
    if (i === 0) d += `M${x} ${y}`;
    else {
      const m = a - Math.PI / n;
      const qx = (cx + Math.cos(m) * (r + 1.8)).toFixed(1);
      const qy = (cy + Math.sin(m) * (r + 1.8)).toFixed(1);
      d += `Q${qx} ${qy} ${x} ${y}`;
    }
  }

  return d + "Z";
}

// ---- The monsters.

// Pip, the alien postman: a violet drop with three eyes, a glowing antenna
// and a mailbag too big for it. Its saucer shows when it flies off.
const PIP = svg(
  40,
  48,
  `<path d="M20 13V5.5" stroke="${VD}" stroke-width="1.5"/>
  <circle class="c-glow" cx="20" cy="4" r="3.4" fill="${I}" opacity=".4"/>
  <circle cx="20" cy="4" r="1.6" fill="${W}"/>
  <path d="M20 10C26 15 33 21 33 29a13 13 0 0 1-26 0C7 21 14 15 20 10Z" fill="${V}" stroke="${VD}" stroke-width="1.3"/>
  <ellipse cx="14.5" cy="28" rx="2.6" ry="4.6" fill="${VL}" opacity=".5"/>
  ${eye(14.5, 25, 2.9, "c-e1")}${eye(20, 20.5, 3.4, "c-e2")}${eye(25.5, 25, 2.9, "c-e3")}
  <path d="M17 32.5q3 2.2 6 0" stroke="${K}" stroke-width="1.1"/>
  <path d="M10 29.5 27 36" stroke="${TD}" stroke-width="1.4"/>
  <rect x="26" y="30" width="7" height="5" fill="${W}" stroke="${ID}" stroke-width=".7"/>
  <path d="m26 30 3.5 2.6L33 30" stroke="${ID}" stroke-width=".7"/>
  <rect x="24" y="33" width="11" height="8" rx="2" fill="${T}" stroke="${TD}" stroke-width="1.1"/>
  <path d="M24 35.6h11" stroke="${TD}" stroke-width=".8"/>
  <ellipse cx="15" cy="41.6" rx="3" ry="1.5" fill="${VD}"/><ellipse cx="25" cy="41.6" rx="3" ry="1.5" fill="${VD}"/>
  <g class="c-saucer"><ellipse cx="20" cy="44.4" rx="9" ry="1.8" fill="${I}" opacity=".5"/>
  <ellipse cx="20" cy="42.6" rx="16" ry="3.4" fill="${ID}" stroke="${I}" stroke-width=".8"/>
  <circle cx="10" cy="42.6" r=".9" fill="${W}"/><circle cx="20" cy="43.4" r=".9" fill="${W}"/><circle cx="30" cy="42.6" r=".9" fill="${W}"/></g>`,
);

// Glorp: a teal jelly with a bubble on its head, leaving a glowing trail.
const GLORP =
  `<span class="c-trail"></span>` +
  svg(
    20,
    18,
    `<g class="c-jelly"><path d="M3 15.5C2 9 5 4.5 10 4.5S18 9 17 15.5Z" fill="${T}" fill-opacity=".9" stroke="${TD}"/>
    <path d="M5 15.5q0 2 1.2 2M14.5 15.5q0 1.6 1 1.6" stroke="${TD}" stroke-width=".9"/>
    ${eye(8, 10, 1.9)}${eye(12.4, 10, 1.9)}
    <ellipse cx="10.2" cy="13.4" rx=".9" ry=".7" fill="${K}"/>
    <circle cx="13.6" cy="3" r="2" stroke="${I}" stroke-width=".8"/></g>`,
  );

// The monster in the closet: two eyes in a dark slit; it climbs out to push
// the extra points out, and pulls them back in.
const CLOSET = svg(
  36,
  30,
  `<g class="c-slit"><ellipse cx="18" cy="21" rx="15" ry="7.5" fill="${VOID}" stroke="${VD}" stroke-width="1.2"/>
  <g class="c-peek">${eye(13.5, 21, 2.4, "c-e1")}${eye(22.5, 21, 2.4, "c-e2")}</g></g>
  <g class="c-fur"><path d="${fuzz(18, 15, 8, 14)}" fill="${V}" stroke="${VD}" stroke-width="1"/>
  ${eye(14.8, 13.6, 2.3, "c-e1")}${eye(21.2, 13.6, 2.3, "c-e2")}
  <path d="M15.6 18.4q2.4 1.6 4.8 0" stroke="${K}" stroke-width="1"/>
  <circle cx="7.5" cy="19" r="2.1" fill="${V}" stroke="${VD}" stroke-width=".9"/>
  <circle cx="28.5" cy="19" r="2.1" fill="${V}" stroke="${VD}" stroke-width=".9"/></g>`,
);

// Zib, the office alien: icy oval head, a tie and a tiny briefcase. It holds
// out a card with where the link goes, and leaves in a bubble.
const ZIB = (host) =>
  `<span class="c-card">${cardText(host)}</span>` +
  svg(
    28,
    34,
    `<circle class="c-bubble" cx="14" cy="17" r="16" fill="${I}" fill-opacity=".08" stroke="${I}" stroke-opacity=".7"/>
    <path d="M10 3.5 11 6M18 3.5 17 6" stroke="${ID}" stroke-width="1.1"/>
    <circle cx="9.6" cy="2.6" r="1.4" fill="${T}"/><circle cx="18.4" cy="2.6" r="1.4" fill="${T}"/>
    <path d="M8 31q0-9 6-9t6 9Z" fill="${ID}"/>
    <path d="m11.6 22 2.4 2 2.4-2" fill="${W}"/>
    <path d="m14 23.6-1.5 1.8 1.5 5.4 1.5-5.4Z" fill="${T}"/>
    <path d="M19 24.5 22.5 26.5" stroke="${ID}" stroke-width="1.4"/>
    <path d="M23.2 25.5v-1.3h3.1v1.3" stroke="${VD}" stroke-width=".9"/>
    <rect x="21.5" y="25.5" width="6.4" height="5.2" rx="1" fill="${VD}"/>
    <ellipse cx="14" cy="12" rx="9" ry="10" fill="${I}" stroke="${ID}" stroke-width="1.1"/>
    <g class="c-eye c-e1"><ellipse cx="10.6" cy="12" rx="2.3" ry="3.3" fill="${K}"/><circle cx="10" cy="10.6" r=".8" fill="${W}"/></g>
    <g class="c-eye c-e2"><ellipse cx="17.4" cy="12" rx="2.3" ry="3.3" fill="${K}"/><circle cx="16.8" cy="10.6" r=".8" fill="${W}"/></g>
    <path d="M12.6 17.6h2.8" stroke="${K}" stroke-width=".9"/>`,
  );

// A six-armed tinkerer in goggles, putting together a </> out of blocks.
const TINKER = svg(
  50,
  32,
  `<g class="c-arms c-arms-l"><path d="M3.5 17 -0.5 13M3 19.5-2 19.5M3.5 22-0.5 26" stroke="${TD}" stroke-width="1.7"/></g>
  <g class="c-arms c-arms-r"><path d="M20.5 17 24.5 13M21 19.5h5M20.5 22l4 4" stroke="${TD}" stroke-width="1.7"/></g>
  <path d="${fuzz(12, 19, 9, 12)}" fill="${T}" stroke="${TD}" stroke-width="1.1"/>
  <path d="M2.6 15.2h18.8" stroke="${K}" stroke-width="1.6"/>
  <g class="c-eye c-e1"><circle cx="8.6" cy="15.2" r="3.4" fill="${I}" stroke="${ID}" stroke-width="1.2"/><circle class="c-pupil" cx="9" cy="15.5" r="1.4" fill="${K}"/></g>
  <g class="c-eye c-e2"><circle cx="15.4" cy="15.2" r="3.4" fill="${I}" stroke="${ID}" stroke-width="1.2"/><circle class="c-pupil" cx="15.8" cy="15.5" r="1.4" fill="${K}"/></g>
  <path d="M9 23q3 2 6 0" stroke="${K}" stroke-width="1"/>
  <g class="c-code"><path class="c-b c-b1" d="M33 10 29 16l4 6" stroke="${I}" stroke-width="2.2"/>
  <path class="c-b c-b2" d="M40 9 36 23" stroke="${I}" stroke-width="2.2"/>
  <path class="c-b c-b3" d="m43 10 4 6-4 6" stroke="${I}" stroke-width="2.2"/></g>`,
);

// Bloop, the night monster: round, furry, small horns and a nightcap. It
// dozes, opens one eye when someone comes near, yawns and pulls up its
// blanket when the night ends, and stretches awake when it comes back.
const BLOOP = svg(
  34,
  30,
  `<path d="${fuzz(17, 18.5, 9.6, 16)}" fill="${V}" stroke="${VD}" stroke-width="1.1"/>
  <path d="m10 11.5 1.2-4.4 2.6 3.2ZM24 11.5l-1.2-4.4-2.6 3.2Z" fill="${I}" stroke="${ID}" stroke-width=".7"/>
  <path d="M12 10.5Q18 1.5 25.5 9l4-1.6-2.5 3.4Z" fill="${T}" stroke="${TD}" stroke-width=".9"/>
  <circle cx="30.2" cy="7.3" r="2" fill="${I}"/>
  <path class="c-shut c-shut-l" d="M11.6 18.2q2 1.6 4 0" stroke="${K}" stroke-width="1.2"/>
  <path class="c-shut c-shut-r" d="M18.4 18.2q2 1.6 4 0" stroke="${K}" stroke-width="1.2"/>
  <g class="c-open c-open-l">${eye(13.6, 17.8, 2.7)}</g>
  <g class="c-open c-open-r">${eye(20.4, 17.8, 2.7)}</g>
  <path class="c-mouth" d="M15.6 23q1.4.9 2.8 0" stroke="${K}" stroke-width="1"/>
  <ellipse class="c-yawn" cx="17" cy="23.6" rx="2.4" ry="2.8" fill="${K}"/>
  <g class="c-blanket"><path d="M2.5 30Q4 19.5 17 21t14.5 9Z" fill="#3b3570" stroke="${VD}" stroke-width=".9"/>
  <circle cx="9" cy="26" r=".8" fill="${W}"/><circle cx="17" cy="25" r=".8" fill="${W}"/><circle cx="24.5" cy="26.6" r=".8" fill="${W}"/></g>`,
);

// Wisp: a little propeller alien whose eyes are torches.
const WISP =
  `<span class="c-beam"></span>` +
  svg(
    26,
    26,
    `<g class="c-prop"><ellipse cx="13" cy="3" rx="6" ry="1.3" fill="${ID}"/></g>
    <path d="M13 4.2v3" stroke="${ID}" stroke-width="1.2"/>
    <circle cx="13" cy="14" r="7" fill="${I}" stroke="${ID}"/>
    <circle cx="9.6" cy="13.4" r="1.9" fill="${T}"/><circle cx="14.4" cy="13.4" r="1.9" fill="${T}"/>
    <circle cx="9.1" cy="12.8" r=".6" fill="${W}"/><circle cx="13.9" cy="12.8" r=".6" fill="${W}"/>
    <path d="M10.8 17.6q1.4.9 2.8 0" stroke="${K}" stroke-width=".9"/>
    <path d="M10 21 9 23.6M16 21l1 2.6" stroke="${ID}" stroke-width="1.2"/>`,
  );

// A saucer with a small alien waving from its dome.
const UFO = svg(
  40,
  34,
  `<path class="c-ray" d="M15 19 9 34h22l-6-15Z" fill="${T}"/>
  <g class="c-ship"><path d="M12 15.5a8 8 0 0 1 16 0Z" fill="${I}" fill-opacity=".3" stroke="${I}" stroke-width=".9"/>
  <circle cx="20" cy="11.6" r="3.3" fill="${V}"/>
  <circle cx="18.8" cy="11" r=".8" fill="${W}"/><circle cx="21.2" cy="11" r=".8" fill="${W}"/>
  <g class="c-wave"><path d="m22.6 12.6 3-3.4" stroke="${V}" stroke-width="1.3"/></g>
  <ellipse cx="20" cy="16.8" rx="14" ry="4" fill="${ID}" stroke="${I}" stroke-width=".8"/>
  <circle class="c-lights" cx="11" cy="17.2" r="1" fill="${T}"/><circle class="c-lights" cx="20" cy="18.6" r="1" fill="${T}"/><circle class="c-lights" cx="29" cy="17.2" r="1" fill="${T}"/></g>`,
);

// Two eyes on stalks, peering over a tag.
const STALK = svg(
  18,
  22,
  `<path d="M6 23Q5 15 6 8.5M12 23q1-8 0-14" stroke="${VD}" stroke-width="1.6"/>
  ${eye(6, 6.4, 3.2, "c-e1")}${eye(12, 6.8, 3, "c-e2")}`,
);

// The archivist: one big eye behind a monocle and a big stamp.
const ARCHIVIST =
  `<span class="c-mark">✓ VERIFIED</span>` +
  svg(
    30,
    36,
    `<path d="M5 35q-1-14 10-16 11 2 10 16Z" fill="${V}" stroke="${VD}" stroke-width="1.1"/>
    <path d="m20.5 24 4-9" stroke="${VD}" stroke-width="1.8"/>
    <circle cx="15" cy="13" r="8" fill="${V}" stroke="${VD}" stroke-width="1.1"/>
    ${eye(15, 12.6, 4.1, "c-e1")}
    <circle cx="15" cy="12.6" r="5.5" stroke="${I}" stroke-width=".9"/>
    <path d="M20.4 14.4 22 22" stroke="${I}" stroke-width=".6"/>
    <g class="c-stamp"><rect x="23" y="3" width="3" height="8" rx="1" fill="${ID}"/>
    <rect x="20.5" y="10.6" width="8" height="3.6" rx="1" fill="${T}" stroke="${TD}" stroke-width=".8"/></g>`,
  );

// A guide with one long bendy arm, pointing the way.
const GUIDE = svg(
  26,
  42,
  `<g class="c-arm"><path d="M13 16q-3 6 0 10t0 9" stroke="${TD}" stroke-width="2.3"/>
  <circle cx="13" cy="36.4" r="2.2" fill="${T}" stroke="${TD}" stroke-width=".8"/>
  <path d="M13 38.4v2.6" stroke="${TD}" stroke-width="1.4"/></g>
  <path d="${fuzz(13, 10, 7.6, 12)}" fill="${T}" stroke="${TD}" stroke-width="1"/>
  ${eye(10.2, 8.6, 2.4, "c-e1")}${eye(15.8, 8.6, 2.4, "c-e2")}
  <path d="M11 13.4q2 1.4 4 0" stroke="${K}" stroke-width=".9"/>`,
);

// A baby monster in its glass incubator.
const INCUBATOR = svg(
  24,
  26,
  `<path d="M8 21q0-7 4-7t4 7Z" fill="${V}" stroke="${VD}" stroke-width=".8"/>
  <circle cx="10.7" cy="17.2" r="1.1" fill="${W}"/><circle cx="13.3" cy="17.2" r="1.1" fill="${W}"/>
  <circle cx="10.9" cy="17.4" r=".5" fill="${K}"/><circle cx="13.5" cy="17.4" r=".5" fill="${K}"/>
  <g class="c-wave"><path d="m15.6 17.6 2.6-2.6" stroke="${V}" stroke-width="1.3"/></g>
  <path d="M4 21v-9a8 8 0 0 1 16 0v9Z" fill="${I}" fill-opacity=".14" stroke="${I}" stroke-width=".9"/>
  <path d="M7 11.5a5 5 0 0 1 3-4" stroke="${W}" stroke-width=".8" opacity=".7"/>
  <rect x="3" y="21" width="18" height="4" rx="1.5" fill="${ID}"/>
  <circle cx="7" cy="23" r=".7" fill="${T}"/><circle cx="12" cy="23" r=".7" fill="${T}"/><circle cx="17" cy="23" r=".7" fill="${T}"/>`,
);

// A lost alien with its map upside down.
const LOST = svg(
  34,
  38,
  `<text class="c-q" x="27" y="9" fill="${I}" font-size="9" font-family="sans-serif" font-weight="700">?</text>
  <path d="M12.5 8 9.5 2.6M19.5 8l3-5.4" stroke="${TD}" stroke-width="1.1"/>
  <circle cx="9.4" cy="2.4" r="1.4" fill="${I}"/><circle cx="22.6" cy="2.4" r="1.4" fill="${I}"/>
  <g class="c-legs"><path d="m13 30-1 6M19 30l1 6" stroke="${TD}" stroke-width="1.7"/></g>
  <path d="M10 31q0-10 6-10t6 10Z" fill="${T}" stroke="${TD}"/>
  <circle cx="16" cy="13" r="7" fill="${T}" stroke="${TD}"/>
  ${eye(13.2, 12.4, 2.3, "c-e1")}${eye(18.8, 12.4, 2.3, "c-e2")}
  <path d="M14.4 17.2q1.6-.9 3.2 0" stroke="${K}" stroke-width=".9"/>
  <g class="c-map"><rect x="18" y="20" width="13" height="10" rx="1" fill="${I}" stroke="${ID}" stroke-width=".8"/>
  <path d="M22.3 20v10M26.6 20v10" stroke="${ID}" stroke-width=".6"/>
  <path d="M20 28q3-5 6-3t3-3" stroke="${TD}" stroke-width=".8" stroke-dasharray="1.2 1"/>
  <path d="m29 21.6-1.4 2.2h2.8Z" fill="${K}"/></g>`,
);

// ---- Sunrise: warm and quick. Orange, gold, cream, leaf, sky, and a
// brown ink that reads on the light page. Parts share the night cast's class
// names (c-saucer: its ride or its dust; c-bubble: its speed lines; ...),
// so one set of motions serves both.
const O = "#f08a3c";
const OD = "#b85f1f";
const G = "#f6c453";
const GD = "#c9962a";
const C = "#fff3dd";
const L = "#6fae4f";
const LD = "#3f7a2e";
const B = "#8a5a3b";
const BD = "#5c3a24";
const R = "#e05a4a";
const S = "#7cc4e4";
const SD = "#3f8db3";
const N = "#2b1d14";

// Speed lines and a puff of dust, left behind on a dash.
const dust = (x, y) =>
  `<g class="c-saucer"><path d="M${x - 4} ${y - 14}h-12M${x - 2} ${y - 8}h-16M${x - 6} ${y - 2}h-9" stroke="${GD}" stroke-width="1.4"/>` +
  `<circle cx="${x - 2}" cy="${y + 2}" r="3" fill="${C}" stroke="${GD}" stroke-width=".7"/><circle cx="${x - 7}" cy="${y + 1}" r="2.2" fill="${C}" stroke="${GD}" stroke-width=".7"/></g>`;

// Chip, the chipmunk courier: striped head, stuffed cheeks, a leaf-green
// satchel and running shoes.
const CHIP = svg(
  40,
  48,
  `${dust(8, 40)}
  <path d="M29 38q10-6 7-18-2-7-8-6 4 6 1 12" fill="${OD}" stroke="${BD}" stroke-width="1"/>
  <circle cx="13" cy="11.5" r="3.2" fill="${O}" stroke="${OD}"/><circle cx="27" cy="11.5" r="3.2" fill="${O}" stroke="${OD}"/>
  <ellipse cx="20" cy="33" rx="8.5" ry="8.5" fill="${O}" stroke="${OD}" stroke-width="1.1"/>
  <ellipse cx="20" cy="35" rx="5" ry="5.6" fill="${C}"/>
  <circle cx="20" cy="20" r="9.2" fill="${O}" stroke="${OD}" stroke-width="1.1"/>
  <path d="M20 11v5M17 11.6l.6 4M23 11.6l-.6 4" stroke="${BD}" stroke-width="1.1"/>
  <ellipse cx="14.4" cy="23.4" rx="3.4" ry="2.6" fill="${C}"/><ellipse cx="25.6" cy="23.4" rx="3.4" ry="2.6" fill="${C}"/>
  ${eye(16.6, 19, 2.6, "c-e1")}${eye(23.4, 19, 2.6, "c-e2")}
  <ellipse cx="20" cy="23" rx="1.3" ry="1" fill="${N}"/>
  <path d="M18.4 25q1.6 1.2 3.2 0" stroke="${N}" stroke-width=".9"/>
  <path d="M11 29.5 28 36" stroke="${LD}" stroke-width="1.4"/>
  <rect x="26" y="30" width="7" height="5" fill="${C}" stroke="${GD}" stroke-width=".7"/>
  <path d="m26 30 3.5 2.6L33 30" stroke="${GD}" stroke-width=".7"/>
  <rect x="24" y="33" width="11" height="8" rx="2" fill="${L}" stroke="${LD}" stroke-width="1.1"/>
  <path d="M24 35.6h11" stroke="${LD}" stroke-width=".8"/>
  <path d="M10.5 42.6q0-2.6 4.5-2.6t4.4 2.6ZM20.6 42.6q0-2.6 4.5-2.6t4.4 2.6Z" fill="${L}" stroke="${LD}" stroke-width=".9"/>
  <path d="M10.8 42.6h8.4M20.9 42.6h8.4" stroke="${C}" stroke-width="1"/>`,
);

// Buzz, a bee in flying goggles, leaving a trail of pollen.
const BUZZ =
  `<span class="c-trail"></span>` +
  svg(
    20,
    18,
    `<g class="c-jelly"><ellipse class="c-wing" cx="8" cy="4.6" rx="3" ry="4" fill="${C}" fill-opacity=".85" stroke="${GD}" stroke-width=".6"/>
    <ellipse class="c-wing" cx="12.4" cy="4.4" rx="2.6" ry="3.6" fill="${C}" fill-opacity=".85" stroke="${GD}" stroke-width=".6"/>
    <path d="M3.2 12.4 1 13.2" stroke="${N}" stroke-width="1.1"/>
    <ellipse cx="9.6" cy="11.4" rx="6.6" ry="4.8" fill="${G}" stroke="${N}" stroke-width=".9"/>
    <path d="M7 7.2v8.4M10.4 6.8v9.2" stroke="${N}" stroke-width="1.4"/>
    <circle cx="15.2" cy="10.6" r="3.2" fill="${G}" stroke="${N}" stroke-width=".9"/>
    <circle cx="16.2" cy="9.8" r="1.6" fill="${S}" stroke="${N}" stroke-width=".7"/>
    <path d="M14 8.6l3.6-.4" stroke="${N}" stroke-width=".7"/>
    <path d="M15.4 13q1 .6 2 0" stroke="${N}" stroke-width=".7"/></g>`,
  );

// Digger, the mole: two eyes in a molehill; it climbs out with a sprout on
// its head to push the extra points out, and digs back in.
const DIGGER = svg(
  36,
  30,
  `<g class="c-slit"><ellipse cx="18" cy="23" rx="15.5" ry="6.5" fill="${B}" stroke="${BD}" stroke-width="1.1"/>
  <ellipse cx="18" cy="22" rx="9.5" ry="3.6" fill="#3b2416"/>
  <circle cx="7" cy="25" r="1" fill="${BD}"/><circle cx="29" cy="25.6" r=".9" fill="${BD}"/>
  <g class="c-peek">${eye(14.5, 21.6, 2, "c-e1")}${eye(21.5, 21.6, 2, "c-e2")}</g></g>
  <g class="c-fur"><path d="M18 5.5q-1-3 1.6-4.4M18 5.5q2.6-2.8 5-1.4-1.4 3-5 1.4Z" fill="${L}" stroke="${LD}" stroke-width=".8"/>
  <path d="${fuzz(18, 15, 8, 14)}" fill="#7a6a5e" stroke="#4a3d33" stroke-width="1"/>
  ${eye(15, 13.4, 1.9, "c-e1")}${eye(21, 13.4, 1.9, "c-e2")}
  <ellipse cx="18" cy="17.2" rx="2.2" ry="1.6" fill="#f29aa0" stroke="${BD}" stroke-width=".6"/>
  <path d="M5.5 20.5l2-3 1 3 1-3 1 3" fill="#f29aa0" stroke="${BD}" stroke-width=".6"/>
  <path d="M25.5 20.5l1-3 1 3 1-3 2 3" fill="#f29aa0" stroke="${BD}" stroke-width=".6"/></g>`,
);

// Zoom, the hare courier: goggles up, a scarf flying, holding out a card;
// it leaves at a sprint.
const ZOOM = (host) =>
  `<span class="c-card">${cardText(host)}</span>` +
  svg(
    28,
    34,
    `<g class="c-bubble"><path d="M-2 14h-9M-1 20h-12M-3 26h-7" stroke="${GD}" stroke-width="1.4"/></g>
    <path d="M9.6 9C7 4 7.4-1.4 9.4-1.6s3.2 5 2.8 9.6ZM18.4 9c2.6-5 2.2-10.4.2-10.6s-3.2 5-2.8 9.6Z" fill="#d9b48a" stroke="${B}" stroke-width=".9"/>
    <path d="M9.8 6.4C8.8 3 9.2.4 9.8.4M18.2 6.4c1-3.4.6-6 0-6" stroke="#f2a7a0" stroke-width="1.1"/>
    <path d="M8.5 31q0-9 5.5-9t5.5 9Z" fill="#d9b48a" stroke="${B}" stroke-width=".9"/>
    <path d="M9 22.4q5 2.4 10 0l7 2.6-2.4 1.6Z" fill="${R}" stroke="#a83a2d" stroke-width=".7"/>
    <path d="M19.5 24.5 23 26.5" stroke="${B}" stroke-width="1.3"/>
    <ellipse cx="14" cy="14" rx="8" ry="8.4" fill="#d9b48a" stroke="${B}" stroke-width="1"/>
    <path d="M6.6 9.6h14.8" stroke="${BD}" stroke-width="1.3"/>
    <circle cx="10.6" cy="9.6" r="2.4" fill="${S}" stroke="${SD}" stroke-width=".9"/><circle cx="17.4" cy="9.6" r="2.4" fill="${S}" stroke="${SD}" stroke-width=".9"/>
    ${eye(11, 14.6, 2, "c-e1")}${eye(17, 14.6, 2, "c-e2")}
    <ellipse cx="14" cy="18.2" rx="1.1" ry=".8" fill="#e0727a"/>
    <path d="M12.6 19.8q1.4 1 2.8 0" stroke="${N}" stroke-width=".8"/>`,
  );

// Chomp, the beaver builder: hard hat, big teeth, stacking a </> of wood.
const CHOMP = svg(
  50,
  32,
  `<g class="c-arms c-arms-l"><path d="M3.5 18-0.5 14M3.5 22-0.5 26" stroke="${BD}" stroke-width="1.9"/></g>
  <g class="c-arms c-arms-r"><path d="M20.5 18 24.5 14M20.5 22l4 4" stroke="${BD}" stroke-width="1.9"/></g>
  <ellipse cx="4" cy="29.5" rx="5" ry="2.2" fill="#6b4a33" stroke="${BD}" stroke-width=".8"/>
  <path d="${fuzz(12, 19.5, 8.8, 12)}" fill="${B}" stroke="${BD}" stroke-width="1.1"/>
  <path d="M4.4 12.6a7.6 6 0 0 1 15.2 0Z" fill="${G}" stroke="${GD}" stroke-width="1"/>
  <path d="M3 12.8h18" stroke="${GD}" stroke-width="1.6"/>
  ${eye(9, 16.4, 2.2, "c-e1")}${eye(15, 16.4, 2.2, "c-e2")}
  <ellipse cx="12" cy="20.2" rx="1.6" ry="1.1" fill="${N}"/>
  <path d="M10.6 22h2.8v2.8h-2.8Z" fill="${C}" stroke="${N}" stroke-width=".6"/><path d="M12 22v2.8" stroke="${N}" stroke-width=".5"/>
  <g class="c-code"><path class="c-b c-b1" d="M33 10 29 16l4 6" stroke="#a0612e" stroke-width="2.6"/>
  <path class="c-b c-b2" d="M40 9 36 23" stroke="#a0612e" stroke-width="2.6"/>
  <path class="c-b c-b3" d="m43 10 4 6-4 6" stroke="#a0612e" stroke-width="2.6"/></g>`,
);

// Sunny, the chick with a comb like a rising sun: napping between crows. It
// opens one eye when someone comes near, yawns and pulls a leaf over itself
// when the night comes, and crows awake when the morning returns.
const SUNNY = svg(
  34,
  30,
  `<path d="M12 10.6q1-4.6 3.4-4.4 1-3 3.2-2.2 2.4-1.6 3.6 1.4 2.6 0 2.4 3.6Z" fill="${R}" stroke="#a83a2d" stroke-width=".8"/>
  <path d="${fuzz(17, 18.5, 9.6, 16)}" fill="${G}" stroke="${GD}" stroke-width="1.1"/>
  <path d="M6.4 20q-3.4 1-3.6 4.6 3-.2 4.6-2.2M27.6 20q3.4 1 3.6 4.6-3-.2-4.6-2.2" fill="${G}" stroke="${GD}" stroke-width=".9"/>
  <path class="c-shut c-shut-l" d="M11.6 17.4q2 1.6 4 0" stroke="${N}" stroke-width="1.2"/>
  <path class="c-shut c-shut-r" d="M18.4 17.4q2 1.6 4 0" stroke="${N}" stroke-width="1.2"/>
  <g class="c-open c-open-l">${eye(13.6, 17, 2.5)}</g>
  <g class="c-open c-open-r">${eye(20.4, 17, 2.5)}</g>
  <path class="c-mouth" d="m15.4 21.4 1.6 1.8 1.6-1.8Z" fill="${O}" stroke="${OD}" stroke-width=".6"/>
  <path class="c-yawn" d="m14.6 21 2.4-.8 2.4.8-2.4 3.6Z" fill="${O}" stroke="${OD}" stroke-width=".6"/>
  <ellipse cx="10.4" cy="21.6" rx="1.8" ry="1.1" fill="#f7a08a" opacity=".7"/><ellipse cx="23.6" cy="21.6" rx="1.8" ry="1.1" fill="#f7a08a" opacity=".7"/>
  <g class="c-blanket"><path d="M2 30q2-12 15-10.5 13-1.5 15 10.5Z" fill="${L}" stroke="${LD}" stroke-width=".9"/>
  <path d="M17 20v10M17 24l-5 3M17 24l5 3" stroke="${LD}" stroke-width=".7"/></g>
  <text class="c-notes" x="27" y="7" fill="${OD}" font-size="8" font-family="sans-serif">♪</text>`,
);

// Zip, the hummingbird: wings a blur, its glint pointing at the link.
const ZIP =
  `<span class="c-beam"></span>` +
  svg(
    26,
    26,
    `<g class="c-prop"><path d="M14 13Q16 2 23 3.4 20 9 14 13Z" fill="${C}" fill-opacity=".85" stroke="${GD}" stroke-width=".7"/></g>
    <path d="M17 17q5 2 7.6 5.4-4 .6-8.2-2.6" fill="${LD}"/>
    <ellipse cx="14" cy="15" rx="6" ry="4.8" fill="${L}" stroke="${LD}" stroke-width=".9"/>
    <path d="M9.4 16.6q2.4 1.6 4.8.4" fill="${R}" stroke="${R}" stroke-width="1.6"/>
    <circle cx="10.4" cy="12.6" r="3.6" fill="${L}" stroke="${LD}" stroke-width=".9"/>
    ${eye(9.6, 12.2, 1.5, "c-e1")}
    <path d="M7 12.8-0.6 13.6" stroke="${N}" stroke-width="1.1"/>`,
  );

// Glide, a flying squirrel in goggles, skin spread, riding the wind.
const GLIDE = svg(
  40,
  34,
  `<path class="c-ray" d="M2 14q5-3 10 0M0 20q6-3 11 0M3 26q5-3 9 0" stroke="${S}" stroke-width="1.4"/>
  <g class="c-ship"><path d="M30 20q8 1 9-6-5 3-9 2" fill="${OD}" stroke="${BD}" stroke-width=".9"/>
  <path d="M8 18q6-9 12-9t12 9q-6 4-12 4T8 18Z" fill="${O}" stroke="${OD}" stroke-width="1.1"/>
  <path d="M13 18q7 3 14 0" stroke="${C}" stroke-width="1.6"/>
  <circle cx="20" cy="11" r="5" fill="${O}" stroke="${OD}"/>
  <path d="M16.4 7.2l-1-3 3 1.6M23.6 7.2l1-3-3 1.6" fill="${O}" stroke="${OD}" stroke-width=".8"/>
  <path d="M15 9.4h10" stroke="${BD}" stroke-width="1.1"/>
  <circle cx="18" cy="9.6" r="1.8" fill="${S}" stroke="${SD}" stroke-width=".7"/><circle cx="22" cy="9.6" r="1.8" fill="${S}" stroke="${SD}" stroke-width=".7"/>
  <ellipse cx="20" cy="13.6" rx=".9" ry=".7" fill="${N}"/>
  <g class="c-wave"><path d="m26.4 15.4 3-3.6" stroke="${OD}" stroke-width="1.4"/></g>
  <circle class="c-lights" cx="10" cy="24" r="1" fill="${G}"/><circle class="c-lights" cx="20" cy="25.4" r="1" fill="${G}"/><circle class="c-lights" cx="30" cy="24" r="1" fill="${G}"/></g>`,
);

// A ladybird peeking over a tag, eyes wide.
const LADYBIRD = svg(
  18,
  22,
  `<path d="M6 6Q4.4 1.4 2.4 2M12 6q1.6-4.6 3.6-4" stroke="${N}" stroke-width=".9"/>
  <path d="M1 22a8 9 0 0 1 16 0Z" fill="${R}" stroke="#a83a2d" stroke-width=".9"/>
  <path d="M9 13v9" stroke="${N}" stroke-width=".9"/>
  <circle cx="5" cy="18" r="1.4" fill="${N}"/><circle cx="13" cy="18" r="1.4" fill="${N}"/>
  <path d="M3.6 12a5.4 5 0 0 1 10.8 0Z" fill="${N}"/>
  ${eye(6.6, 8.6, 2.8, "c-e1")}${eye(11.4, 8.8, 2.6, "c-e2")}`,
);

// Badger, the postmaster: striped face, sky-blue cap and a wooden stamp.
const BADGER =
  `<span class="c-mark">✓ VERIFIED</span>` +
  svg(
    30,
    36,
    `<path d="M5 35q-1-14 10-16 11 2 10 16Z" fill="#8c8a86" stroke="#4d4a46" stroke-width="1.1"/>
    <path d="m20.5 24 4-9" stroke="#4d4a46" stroke-width="1.8"/>
    <circle cx="15" cy="13.4" r="8" fill="#8c8a86" stroke="#4d4a46" stroke-width="1.1"/>
    <path d="M15 5.6v15.6" stroke="${C}" stroke-width="3.4"/>
    <path d="M8.2 9.4a7 4 0 0 1 13.6 0Z" fill="${S}" stroke="${SD}" stroke-width=".9"/>
    <path d="M7 9.6h16" stroke="${SD}" stroke-width="1.2"/>
    ${eye(11.6, 13.4, 2.1, "c-e1")}${eye(18.4, 13.4, 2.1, "c-e2")}
    <ellipse cx="15" cy="17.4" rx="1.4" ry="1" fill="${N}"/>
    <g class="c-stamp"><rect x="23" y="3" width="3" height="8" rx="1" fill="#a0612e"/>
    <rect x="20.5" y="10.6" width="8" height="3.6" rx="1" fill="${G}" stroke="${GD}" stroke-width=".8"/></g>`,
  );

// A meerkat on lookout, pointing the way with one long arm.
const MEERKAT = svg(
  26,
  42,
  `<g class="c-arm"><path d="M13 16q-3 6 0 10t0 9" stroke="#b08a5f" stroke-width="2.4"/>
  <circle cx="13" cy="36.4" r="2.2" fill="#d6b48a" stroke="#8a6a45" stroke-width=".8"/>
  <path d="M13 38.4v2.6" stroke="#8a6a45" stroke-width="1.4"/></g>
  <ellipse cx="13" cy="10.4" rx="7" ry="8" fill="#d6b48a" stroke="#8a6a45" stroke-width="1"/>
  <circle cx="6.4" cy="6.4" r="1.8" fill="#d6b48a" stroke="#8a6a45" stroke-width=".8"/><circle cx="19.6" cy="6.4" r="1.8" fill="#d6b48a" stroke="#8a6a45" stroke-width=".8"/>
  <ellipse cx="10.2" cy="9" rx="2.8" ry="2.4" fill="#6b4a33"/><ellipse cx="15.8" cy="9" rx="2.8" ry="2.4" fill="#6b4a33"/>
  ${eye(10.2, 9, 1.8, "c-e1")}${eye(15.8, 9, 1.8, "c-e2")}
  <ellipse cx="13" cy="13.4" rx="1.2" ry=".9" fill="${N}"/>
  <path d="M11.6 15.2q1.4 1 2.8 0" stroke="${N}" stroke-width=".8"/>`,
);

// A chick hatching in its nest.
const NEST = svg(
  24,
  26,
  `<path d="M7 20q-1-6 3-8.4 3-1.6 5 .6 2.4 2.4 1.4 7.8Z" fill="${C}" stroke="${GD}" stroke-width=".8"/>
  <circle cx="12" cy="11.6" r="4" fill="${G}" stroke="${GD}" stroke-width=".8"/>
  <circle cx="10.6" cy="11" r=".9" fill="${N}"/><circle cx="13.4" cy="11" r=".9" fill="${N}"/>
  <path d="m11 13 1 1.4 1-1.4Z" fill="${O}"/>
  <g class="c-wave"><path d="m15.6 14 2.6-2.6" stroke="${G}" stroke-width="1.6"/></g>
  <path d="M7.4 15.4l1.6-1.4 1.2 1.6 1.6-1.4 1.4 1.6 1.4-1.4 1.6 1.6" stroke="${GD}" stroke-width=".8"/>
  <path d="M2 18q10 6 20 0-1 7-10 7T2 18Z" fill="${B}" stroke="${BD}" stroke-width=".9"/>
  <path d="M3.4 19.6 9 22M21 19.4 14 22.6M6 23.4l6-1" stroke="${BD}" stroke-width=".7"/>`,
);

// A lost raccoon, its map upside down.
const RACCOON = svg(
  34,
  38,
  `<text class="c-q" x="27" y="9" fill="${OD}" font-size="9" font-family="sans-serif" font-weight="700">?</text>
  <path d="M10.4 7.6 8.4 3l4 2.6M21.6 7.6l2-4.6-4 2.6" fill="#9a9590" stroke="#55504b" stroke-width=".8"/>
  <g class="c-legs"><path d="m13 30-1 6M19 30l1 6" stroke="#55504b" stroke-width="1.8"/></g>
  <path d="M10 31q0-10 6-10t6 10Z" fill="#9a9590" stroke="#55504b"/>
  <circle cx="16" cy="13" r="7" fill="#9a9590" stroke="#55504b"/>
  <path d="M9.4 12.4q3.4-2.6 6.6 0 3.2-2.6 6.6 0-3.2 3-6.6 1-3.4 2-6.6-1Z" fill="#3b3733"/>
  ${eye(13.2, 12.4, 2.1, "c-e1")}${eye(18.8, 12.4, 2.1, "c-e2")}
  <ellipse cx="16" cy="16.4" rx="1.2" ry=".9" fill="${N}"/>
  <g class="c-map"><rect x="18" y="20" width="13" height="10" rx="1" fill="${C}" stroke="${GD}" stroke-width=".8"/>
  <path d="M22.3 20v10M26.6 20v10" stroke="${GD}" stroke-width=".6"/>
  <path d="M20 28q3-5 6-3t3-3" stroke="${R}" stroke-width=".8" stroke-dasharray="1.2 1"/>
  <path d="m29 21.6-1.4 2.2h2.8Z" fill="${N}"/></g>`,
);

// Who lives where, by theme.
const NIGHT = {
  pip: PIP,
  pipmini: PIP,
  glorp: GLORP,
  closet: CLOSET,
  zib: ZIB,
  tinker: TINKER,
  bloop: BLOOP,
  wisp: WISP,
  ufo: UFO,
  stalk: STALK,
  archivist: ARCHIVIST,
  guide: GUIDE,
  incubator: INCUBATOR,
  lost: LOST,
};

const DAY = {
  pip: CHIP,
  pipmini: CHIP,
  glorp: BUZZ,
  closet: DIGGER,
  zib: ZOOM,
  tinker: CHOMP,
  bloop: SUNNY,
  wisp: ZIP,
  ufo: GLIDE,
  stalk: LADYBIRD,
  archivist: BADGER,
  guide: MEERKAT,
  incubator: NEST,
  lost: RACCOON,
};

let day = false;

function art(name, host) {
  const a = (day ? DAY : NIGHT)[name];
  return typeof a === "function" ? a(host) : a;
}

// The card Zib holds out: where the link goes, and that it opens a tab.
function cardText(host) {
  let to = "";
  try {
    to = new URL(host.href).host.replace(/^www\./, "");
  } catch (e) {
    to = "";
  }

  return to + (host.target === "_blank" ? " · new tab" : "");
}

let calm = () => false;

function play(rec, el, frames, opts) {
  if (!el || !el.animate) return Promise.resolve();

  const a = el.animate(frames, opts);
  rec.anims.push(a);
  return a.finished.catch(() => {});
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Text end of an element, relative to `to`'s box (for placing beside words).
function textEnd(el, to) {
  const r = document.createRange();
  r.selectNodeContents(el);
  const rects = r.getClientRects();
  const b = to.getBoundingClientRect();
  let best = null;
  for (let i = 0; i < rects.length; i++)
    if (rects[i].width > 0 && (!best || rects[i].right > best.right))
      best = rects[i];

  if (!best) best = el.getBoundingClientRect();

  return { x: best.right - b.left, y: best.top - b.top + best.height / 2 };
}

// ---- What each monster does. `hover`: the elements it shows for; `press`
// (default: hover): what a click answers on; `act`: its click response; `anchor`: where it lives;
// `key`: which monster serves a host (one per anchor by default).
const KINDS = [
  {
    name: "pip",
    hover: "a.btn--send",
    html: (host) => art("pip", host),
    flies: true,

    act(rec) {
      rec.el.classList.add("is-flying");
      const art = rec.art;
      const s = rec.el.querySelector(".c-saucer");
      play(
        rec,
        s,
        [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }],
        { duration: 700, fill: "forwards" },
      );

      // Sunrise: Chip crouches and dashes off along the button, dust behind.
      if (day) {
        return play(
          rec,
          art,
          [
            { transform: `translateY(${rec.on ? 16 : 44}px)`, opacity: 1 },
            { transform: "translateY(0)", opacity: 1, offset: 0.25 },
            {
              transform: "translateY(2px) scale(1.06, 0.9)",
              opacity: 1,
              offset: 0.4,
            },
            { transform: "translate(180px, -2px) skewX(-14deg)", opacity: 0 },
          ],
          {
            duration: 680,
            easing: "cubic-bezier(0.6, 0, 0.8, 0.4)",
            fill: "forwards",
          },
        );
      }

      return play(
        rec,
        art,
        [
          { transform: `translateY(${rec.on ? 16 : 44}px)`, opacity: 1 },
          { transform: "translateY(0)", opacity: 1, offset: 0.25 },
          {
            transform: "translate(4px, -6px) rotate(-6deg)",
            opacity: 1,
            offset: 0.4,
          },
          {
            transform: "translate(120px, -90px) rotate(-16deg) scale(0.55)",
            opacity: 0,
          },
        ],
        {
          duration: 760,
          easing: "cubic-bezier(0.5, 0, 0.6, 1)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "pipmini",
    hover: '.social a[href^="mailto:"]',
    html: (host) => art("pipmini", host),
    flies: true,

    act(rec) {
      return play(
        rec,
        rec.art,
        [
          { transform: "translateY(58%)", opacity: 1 },
          { transform: "translateY(48%)", opacity: 1, offset: 0.3 },
          { transform: "translateY(100%)", opacity: 1 },
        ],
        {
          duration: 300,
          easing: "cubic-bezier(0.5, 0, 0.75, 0)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "glorp",
    hover: ".copy[data-copy]",
    anchor: (host) =>
      host.parentElement.querySelector(":scope > span") || host.parentElement,
    html: (host) => art("glorp", host),
    flies: true,

    place(rec) {
      rec.el.style.setProperty("--w", rec.el.parentElement.offsetWidth + "px");
    },

    act(rec) {
      // The copy button sends a shooting star off (main.js); Glorp hops
      // after it and is gone.
      const span = rec.el.parentElement;
      const sb = span.getBoundingClientRect();
      const bb = rec.host.getBoundingClientRect();
      const w = span.offsetWidth;
      const x0 = rec.on ? w : 0;
      const x1 = bb.left + bb.width / 2 - sb.left;
      return play(
        rec,
        rec.art,
        [
          { transform: `translate(${x0}px, 0)`, opacity: 1 },
          {
            transform: `translate(${(x0 + x1) / 2}px, -16px)`,
            opacity: 1,
            offset: 0.2,
          },
          { transform: `translate(${x1}px, 0)`, opacity: 1, offset: 0.4 },
          {
            transform: `translate(${x1 + 30}px, -28px)`,
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: `translate(${x1 + 140}px, -130px) scale(0.6)`,
            opacity: 0,
          },
        ],
        {
          duration: 1300,
          easing: "cubic-bezier(0.4, 0, 0.6, 1)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "closet",
    hover: ".more-toggle",
    html: (host) => art("closet", host),

    act(rec) {
      const open = rec.host.getAttribute("aria-expanded") === "true";
      const fur = rec.el.querySelector(".c-fur");
      const peek = rec.el.querySelector(".c-peek");
      const slit = rec.el.querySelector(".c-slit");

      rec.el.classList.add("is-on");

      if (open) {
        // It climbs out and pushes the new points out one by one.
        const list = document.getElementById(
          rec.host.getAttribute("aria-controls"),
        );
        if (list) {
          const items = list.children;
          for (let i = 0; i < items.length && i < 12; i++) {
            play(
              rec,
              items[i],
              [
                { opacity: 0, transform: "translateY(8px)" },
                { opacity: 1, transform: "none" },
              ],
              {
                duration: 300,
                delay: 160 + i * 60,
                easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
                fill: "backwards",
              },
            );
          }
        }

        play(
          rec,
          peek,
          [
            { opacity: 1 },
            { opacity: 0, offset: 0.2 },
            { opacity: 0, offset: 0.8 },
            { opacity: 1 },
          ],
          { duration: 1100 },
        );

        play(
          rec,
          slit,
          [
            { transform: "scale(1)" },
            { transform: "scale(1.3, 1.25)", offset: 0.2 },
            { transform: "scale(1.3, 1.25)", offset: 0.8 },
            { transform: "scale(1)" },
          ],
          { duration: 1100 },
        );

        return play(
          rec,
          fur,
          [
            { transform: "translateY(10px)", opacity: 0 },
            { transform: "translateY(-3px)", opacity: 1, offset: 0.25 },
            {
              transform: "translateY(-1px) rotate(-6deg)",
              opacity: 1,
              offset: 0.45,
            },
            {
              transform: "translateY(-1px) rotate(6deg)",
              opacity: 1,
              offset: 0.65,
            },
            { transform: "translateY(10px)", opacity: 0 },
          ],
          { duration: 1100, easing: "ease-in-out" },
        );
      }

      // Closed: it pulls everything back in and the slit closes behind it,
      // leaving its eyes blinking a moment.
      play(
        rec,
        fur,
        [
          { transform: "translateY(-2px)", opacity: 1 },
          { transform: "translateY(10px)", opacity: 0 },
        ],
        { duration: 260, easing: "cubic-bezier(0.5, 0, 0.75, 0)" },
      );

      return play(
        rec,
        slit,
        [
          { transform: "scale(1.2)" },
          { transform: "scale(1, 0.5)", offset: 0.4 },
          { transform: "scale(1, 1)", offset: 0.7 },
          { transform: "scale(1)" },
        ],
        { duration: 700, easing: "ease-in-out" },
      );
    },
  },
  {
    name: "zib",
    hover: 'a.link[href*="linkedin.com"]',
    html: (host) => art("zib", host),
    flies: true,

    act(rec) {
      rec.el.classList.add("is-on");

      play(
        rec,
        rec.el.querySelector(".c-bubble"),
        [
          { opacity: 0, transform: "scale(0.6)" },
          { opacity: 1, transform: "scale(1)", offset: 0.35 },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: 800, fill: "forwards" },
      );

      play(
        rec,
        rec.el.querySelector(".c-card"),
        [{ opacity: rec.on ? 1 : 0 }, { opacity: 0 }],
        { duration: 200, fill: "forwards" },
      );

      // Sunrise: Zoom crouches and sprints off to the new tab.
      if (day) {
        return play(
          rec,
          rec.art,
          [
            {
              transform: rec.on ? "none" : "translateY(8px) scale(0.5)",
              opacity: 1,
            },
            {
              transform: "translateY(1px) scale(1.06, 0.9)",
              opacity: 1,
              offset: 0.3,
            },
            { transform: "translate(90px, -8px) skewX(-14deg)", opacity: 0 },
          ],
          {
            duration: 640,
            easing: "cubic-bezier(0.6, 0, 0.8, 0.4)",
            fill: "forwards",
          },
        );
      }

      return play(
        rec,
        rec.art,
        [
          {
            transform: rec.on ? "none" : "translateY(8px) scale(0.5)",
            opacity: 1,
          },
          { transform: "rotate(14deg)", opacity: 1, offset: 0.2 },
          { transform: "rotate(0deg)", opacity: 1, offset: 0.35 },
          { transform: "translate(46px, -56px) scale(0.7)", opacity: 0 },
        ],
        {
          duration: 800,
          easing: "cubic-bezier(0.45, 0, 0.55, 1)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "tinker",
    hover: 'a.link[href*="github.com"]',
    html: (host) => art("tinker", host),
    flies: true,

    act(rec) {
      rec.el.classList.add("is-on");

      play(
        rec,
        rec.el.querySelector(".c-code"),
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 1, transform: "scale(1.3)", offset: 0.3 },
          { opacity: 0, transform: "scale(1.1)" },
        ],
        { duration: 560, fill: "forwards" },
      );

      return play(
        rec,
        rec.art,
        [
          { transform: rec.on ? "none" : "translateY(10px)", opacity: 1 },
          { transform: "translateY(-6px)", opacity: 1, offset: 0.35 },
          { transform: "translateY(20px)", opacity: 0 },
        ],
        {
          duration: 620,
          easing: "cubic-bezier(0.4, 0, 0.6, 1)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "bloop",
    hover: "[data-theme-toggle]",
    html: (host) => art("bloop", host),
    flies: true,

    // Its theme is ending: a yawn, the blanket (or leaf) up, before the sky
    // turns (main.js waits 320 ms before the theme's transition).
    act(rec) {
      rec.el.classList.add("is-on");
      const yawn = rec.el.querySelector(".c-yawn");
      const blanket = rec.el.querySelector(".c-blanket");
      play(
        rec,
        yawn,
        [
          { transform: "scale(0)" },
          { transform: "scale(1)", offset: 0.5 },
          { transform: "scale(0.2)" },
        ],
        { duration: 260, fill: "forwards" },
      );

      return play(
        rec,
        blanket,
        [
          { transform: "translateY(12px)", opacity: 0 },
          { transform: "translateY(0)", opacity: 1 },
        ],
        {
          duration: 220,
          delay: 120,
          easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
          fill: "forwards",
        },
      ).then(() => wait(250));
    },
  },
  {
    name: "wisp",
    hover: ".nav a",
    anchor: (host) => host.closest(".nav"),
    key: (host) => host.closest(".nav"),
    html: (host) => art("wisp", host),
    flies: true,

    place(rec) {
      const nav = rec.el.parentElement;
      const p = textEnd(rec.host, nav);
      const x = Math.round(p.x + 8);
      const y = Math.round(p.y - 13);
      if (!rec.on) {
        // From the current section's link, so it is seen flying across.
        const cur = nav.querySelector('a[aria-current="true"]');
        if (cur && cur !== rec.host) {
          const q = textEnd(cur, nav);
          rec.el.classList.add("c-snap");
          rec.el.style.transform = `translate(${Math.round(q.x + 8)}px, ${Math.round(q.y - 13)}px)`;
          void rec.el.offsetWidth;
          rec.el.classList.remove("c-snap");
        }
      }

      rec.x = x;
      rec.y = y;
      rec.el.style.transform = `translate(${x}px, ${y}px)`;
    },

    act(rec) {
      rec.el.classList.add("is-on");
      const id = (rec.host.getAttribute("href") || "").slice(1);
      const section = id && document.getElementById(id);
      const h2 = section && section.querySelector(".h2");
      if (h2) arrive(h2);

      return play(
        rec,
        rec.el,
        [
          { transform: `translate(${rec.x}px, ${rec.y}px)`, opacity: 1 },
          {
            transform: `translate(${rec.x + 160}px, ${rec.y - 10}px)`,
            opacity: 0,
          },
        ],
        {
          duration: 420,
          easing: "cubic-bezier(0.5, 0, 0.75, 0)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "ufo",
    hover: ".entry--link",
    press: ".entry--link .ttl a",
    html: (host) => art("ufo", host),
    flies: true,

    place(rec) {
      const when = rec.host.querySelector(".when");
      if (!when) return;

      const b = rec.host.getBoundingClientRect();
      const w = when.getBoundingClientRect();
      rec.el.style.left = Math.round(w.right - b.left + 10) + "px";
      rec.el.style.top = Math.round(w.top - b.top - 16) + "px";
    },

    act(rec) {
      rec.el.classList.add("is-on");
      const icon = rec.host.querySelector(".ttl .icon");
      play(
        rec,
        rec.el.querySelector(".c-ray"),
        [{ opacity: 0.22 }, { opacity: 0.7, offset: 0.3 }, { opacity: 0 }],
        { duration: 700, fill: "forwards" },
      );

      play(
        rec,
        icon,
        [
          { transform: "none" },
          { transform: "translateY(-6px)", offset: 0.4 },
          { transform: "none" },
        ],
        { duration: 520, easing: "ease-in-out" },
      );

      return play(
        rec,
        rec.art,
        [
          {
            transform: rec.on ? "none" : "translateX(-14px)",
            opacity: rec.on ? 1 : 0,
          },
          { transform: "none", opacity: 1, offset: 0.4 },
          { transform: "translate(220px, -30px) scale(0.7)", opacity: 0 },
        ],
        {
          duration: 760,
          easing: "cubic-bezier(0.5, 0, 0.75, 0)",
          fill: "forwards",
        },
      );
    },
  },
  {
    name: "stalk",
    hover: ".tag",
    html: (host) => art("stalk", host),

    act(rec) {
      rec.el.classList.add("is-on");
      const on = rec.host.getAttribute("aria-pressed") === "true";
      if (!on) {
        return play(
          rec,
          rec.art,
          [{ transform: "translateY(35%)" }, { transform: "translateY(100%)" }],
          {
            duration: 300,
            easing: "cubic-bezier(0.5, 0, 0.75, 0)",
            fill: "forwards",
          },
        ).then(() => {
          rec.gone = true;
        });
      }

      motes(rec);

      return play(
        rec,
        rec.art,
        [
          { transform: "translateY(35%)" },
          { transform: "translateY(0) scaleY(1.15)", offset: 0.3 },
          { transform: "translateY(0) scaleY(1.15)", offset: 0.7 },
          { transform: "translateY(35%)" },
        ],
        { duration: 900, easing: "ease-in-out" },
      );
    },
  },
  {
    name: "archivist",
    hover: ".cert-teaser",
    anchor: (host) => host.querySelector(".cert-stack") || host,
    html: (host) => art("archivist", host),

    act(rec) {
      const was = rec.on;
      rec.el.classList.add("is-on");
      if (!was) return wait(700);

      const mark = rec.el.querySelector(".c-mark");
      play(
        rec,
        rec.el.querySelector(".c-stamp"),
        [
          { transform: "none" },
          { transform: "translateY(-6px) rotate(-12deg)", offset: 0.4 },
          { transform: "translateY(2px)", offset: 0.7 },
          { transform: "none" },
        ],
        { duration: 460 },
      );

      return play(
        rec,
        mark,
        [
          { transform: "translate(-50%, -50%) rotate(-12deg) scale(1)" },
          {
            transform: "translate(-50%, -50%) rotate(-12deg) scale(1.35)",
            offset: 0.6,
          },
          { transform: "translate(-50%, -50%) rotate(-12deg) scale(1)" },
        ],
        { duration: 460, easing: "ease-out" },
      );
    },
  },
  {
    name: "guide",
    hover: ".palette-open",
    html: (host) => art("guide", host),

    onShow(rec) {
      const kbd = rec.host.querySelector("kbd");
      if (kbd && !calm()) {
        play(
          rec,
          kbd,
          [
            { transform: "none" },
            { transform: "translateY(-3px)", offset: 0.25 },
            { transform: "none", offset: 0.5 },
            { transform: "translateY(-2px)", offset: 0.75 },
            { transform: "none" },
          ],
          { duration: 600, delay: 320 },
        );
      }
    },

    act(rec) {
      rec.el.classList.add("is-on");
      return play(
        rec,
        rec.el.querySelector(".c-arm"),
        [{ transform: "rotate(0deg)" }, { transform: "rotate(720deg)" }],
        { duration: 560, easing: "cubic-bezier(0.4, 0, 0.2, 1)" },
      );
    },
  },
  {
    name: "incubator",
    hover: ".status",
    anchor: (host) => host.querySelector("i") || host,
    html: (host) => art("incubator", host),

    act(rec) {
      rec.el.classList.add("is-on");
      return wait(1500);
    },
  },
  {
    name: "lost",
    hover: "a.btn[href]:not(.btn--send)",
    html: (host) => art("lost", host),
    flies: true,

    act(rec) {
      rec.el.classList.add("is-on", "is-found");

      play(
        rec,
        rec.el.querySelector(".c-map"),
        [{ transform: "rotate(180deg)" }, { transform: "rotate(360deg)" }],
        { duration: 260, fill: "forwards" },
      );

      return play(
        rec,
        rec.art,
        [
          {
            transform: rec.on ? "none" : "translateY(8px) scale(0.6)",
            opacity: 1,
          },
          { transform: "none", opacity: 1, offset: 0.4 },
          { transform: "translateX(-150px)", opacity: 0 },
        ],
        {
          duration: 760,
          easing: "cubic-bezier(0.5, 0, 0.75, 0)",
          fill: "forwards",
        },
      );
    },
  },
];

// Wisp at the heading it led to: it shines on it a moment, once the page has
// scrolled there.
let visit = null;

function arrive(h2) {
  const go = () => {
    window.removeEventListener("scrollend", go);
    clearTimeout(t);
    if (!started) return;

    if (visit) visit.remove();
    const el = document.createElement("span");
    el.className =
      "critter critter--wisp is-on is-visit" + (day ? " is-day" : "");
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = art("wisp");

    const p = textEnd(h2, h2);
    el.style.transform = `translate(${Math.round(p.x + 10)}px, ${Math.round(p.y - 13)}px)`;
    h2.appendChild(el);
    visit = el;

    const done = () => {
      el.remove();
      if (visit === el) visit = null;
    };

    if (calm()) {
      setTimeout(done, 1200);
      return;
    }

    el.animate(
      [
        { opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { opacity: 1, offset: 0.8 },
        { opacity: 0 },
      ],
      { duration: 1500, easing: "ease-in-out" },
    ).finished.then(done, done);
  };

  const t = setTimeout(go, "onscrollend" in window ? 1600 : 900);
  window.addEventListener("scrollend", go, { once: true });
}

// Light motes from a tag to the cards it picked out (at most 6, on screen).
function motes(rec) {
  const tb = rec.host.getBoundingClientRect();
  const x0 = tb.left + tb.width / 2;
  const y0 = tb.top;
  const hits = document.querySelectorAll(".is-match");
  let n = 0;
  for (let i = 0; i < hits.length && n < 6; i++) {
    const b = hits[i].getBoundingClientRect();
    if (
      b.bottom < 0 ||
      b.top > window.innerHeight ||
      hits[i].contains(rec.host)
    )
      continue;

    const dx = b.left + 24 - x0;
    const dy = b.top + 18 - y0;
    const m = document.createElement("span");
    m.className = day ? "critter-mote is-day" : "critter-mote";
    m.setAttribute("aria-hidden", "true");
    m.style.left = x0 + "px";
    m.style.top = y0 + "px";
    document.body.appendChild(m);

    const a = m.animate(
      [
        { transform: "translate(-50%, -50%) scale(0.4)", opacity: 0 },
        {
          transform: `translate(calc(${dx * 0.5}px - 50%), calc(${dy * 0.5 - 40}px - 50%)) scale(1)`,
          opacity: 1,
          offset: 0.5,
        },
        {
          transform: `translate(calc(${dx}px - 50%), calc(${dy}px - 50%)) scale(0.6)`,
          opacity: 0,
        },
      ],
      {
        duration: 800,
        delay: 200 + n * 70,
        easing: "cubic-bezier(0.4, 0, 0.3, 1)",
        fill: "backwards",
      },
    );
    a.finished.then(
      () => m.remove(),
      () => m.remove(),
    );
    n++;
  }
}

// ---- Monsters on hosts.
const recs = new Set();
let byKey = new WeakMap();

function ensure(k, host) {
  const key = k.key ? k.key(host) : host;
  let rec = byKey.get(key);
  if (rec && rec.k === k) {
    rec.host = host;
    return rec;
  }

  const anchor = k.anchor ? k.anchor(host) : host;
  if (!anchor) return null;

  const el = document.createElement("span");
  el.className = "critter critter--" + k.name + (day ? " is-day" : "");
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = k.html(host);
  anchor.appendChild(el);

  rec = {
    k,
    host,
    el,
    art: el.querySelector(".c-art"),
    on: false,
    hovered: false,
    busy: false,
    anims: [],
    t: 0,
  };

  byKey.set(key, rec);
  recs.add(rec);

  return rec;
}

function show(rec) {
  clearTimeout(rec.t);
  if (rec.k.place) rec.k.place(rec);
  rec.el.classList.add("is-on");
  rec.on = true;
  if (rec.k.onShow) rec.k.onShow(rec);
}

function hide(rec) {
  clearTimeout(rec.t);
  rec.el.classList.remove("is-on", "is-flying", "is-found");
  rec.on = false;
}

// After a response: put everything back as CSS has it, without a flash (the
// animations that ended invisible are dropped with transitions off).
function settle(rec) {
  rec.busy = false;
  const gone = rec.k.flies || rec.gone;
  rec.gone = false;
  if (gone) {
    rec.el.classList.add("c-snap");
    hide(rec);
    for (const a of rec.anims) a.cancel();
    rec.anims.length = 0;
    void rec.el.offsetWidth;
    rec.el.classList.remove("c-snap");

    // Still pointed at: it comes back after a moment.
    if (rec.hovered)
      rec.t = setTimeout(() => rec.hovered && !rec.busy && show(rec), 650);

    return;
  }

  rec.anims.length = 0;
  if (!rec.hovered) hide(rec);
}

function act(k, host) {
  const rec = ensure(k, host);
  if (!rec || rec.busy) return;

  rec.busy = true;
  clearTimeout(rec.t);
  if (k.place) k.place(rec);

  if (calm()) {
    // Reduced motion: the monster shows where it is, nothing travels.
    rec.el.classList.add("is-on");
    rec.on = true;
    setTimeout(() => {
      rec.busy = false;
      if (!rec.hovered) hide(rec);
    }, 900);
    return;
  }

  const p = k.act(rec);
  rec.on = true;

  // Never stuck: a response is over in 2 s at most.
  Promise.race([p, wait(2000)]).then(() => settle(rec));
}

// ---- Events, on the document while Midnight shows.
const hoverMQ = window.matchMedia("(hover: hover)");

function find(t, which) {
  if (!t || !t.closest) return null;

  for (const k of KINDS) {
    const sel = which === "act" && k.press ? k.press : k.hover;
    const el = t.closest(sel);
    if (!el) continue;

    const host = which === "act" && k.press ? el.closest(k.hover) : el;
    if (host) return { k, host, target: el };
  }

  return null;
}

// Links (and the status line, which is not a control) answer on press, so
// the monster starts before the page moves on; buttons answer on click,
// after their own action. Keyboard clicks (detail 0) always answer.
const onPress = (m) => m.target.tagName === "A" || m.k.name === "incubator";

function over(ev) {
  if (ev.pointerType === "touch" || !hoverMQ.matches) return;

  const m = find(ev.target, "hover");
  if (!m || m.host.contains(ev.relatedTarget)) return;

  const rec = ensure(m.k, m.host);
  if (!rec) return;

  rec.hovered = true;
  if (!rec.busy) show(rec);
}

function out(ev) {
  const m = find(ev.target, "hover");
  if (!m || m.host.contains(ev.relatedTarget)) return;

  const key = m.k.key ? m.k.key(m.host) : m.host;
  const rec = byKey.get(key);
  if (!rec) return;

  rec.hovered = false;
  if (!rec.busy) hide(rec);
}

function focusIn(ev) {
  const t = ev.target;
  if (!t.matches || !t.matches(":focus-visible")) return;

  const m = find(t, "hover");
  if (!m) return;

  const rec = ensure(m.k, m.host);
  if (!rec) return;

  rec.hovered = true;
  if (!rec.busy) show(rec);
}

function focusOut(ev) {
  const m = find(ev.target, "hover");
  if (!m) return;

  const key = m.k.key ? m.k.key(m.host) : m.host;
  const rec = byKey.get(key);
  if (!rec) return;

  rec.hovered = false;
  if (!rec.busy) hide(rec);
}

function down(ev) {
  if (!ev.isPrimary) return;

  const right = ev.button === 2 || (MAC && ev.button === 0 && ev.ctrlKey);
  if (ev.button !== 0 && !right) return;
  if (right && ev.pointerType === "touch") return;

  const m = find(ev.target, "act");
  if (!m) return;

  // A right click never clicks: it answers here, and its menu still opens.
  if (right || onPress(m)) act(m.k, m.host);
}

function click(ev) {
  const m = find(ev.target, "act");
  if (!m) return;
  if (onPress(m) && ev.detail !== 0) return;

  act(m.k, m.host);
}

let started = false;

export function start(opts) {
  if (opts && opts.calm) calm = opts.calm;
  const want = !!(opts && opts.day);

  // The other cast is out: clear it before this one moves in.
  if (started && want !== day) stop();
  day = want;

  if (!started) {
    started = true;
    document.addEventListener("pointerover", over, { passive: true });
    document.addEventListener("pointerout", out, { passive: true });
    document.addEventListener("focusin", focusIn);
    document.addEventListener("focusout", focusOut);
    document.addEventListener("pointerdown", down, { passive: true });
    document.addEventListener("click", click);
  }

  if (opts && opts.wake) wake(opts.wake);
}

// The toggle's resident, woken by its theme coming back (Bloop at night,
// Sunny in the morning): the blanket drops, it stretches, both eyes open
// (Sunny crows), and it settles down again.
function wake(toggle) {
  const k = KINDS.find((x) => x.name === "bloop");
  const rec = ensure(k, toggle);
  if (!rec || rec.busy) return;

  rec.busy = true;
  rec.el.classList.add("is-on", "is-awake");
  rec.on = true;

  const done = () => {
    rec.el.classList.remove("is-awake");
    rec.busy = false;
    if (!rec.hovered) hide(rec);
  };

  if (calm()) {
    setTimeout(done, 1200);
    return;
  }

  play(
    rec,
    rec.el.querySelector(".c-blanket"),
    [
      { transform: "translateY(0)", opacity: 1 },
      { transform: "translateY(12px)", opacity: 0 },
    ],
    { duration: 320, delay: 300, easing: "ease-in", fill: "backwards" },
  );

  play(
    rec,
    rec.art,
    [
      { transform: "none" },
      { transform: "scale(0.9, 1.18)", offset: 0.5 },
      { transform: "none" },
    ],
    { duration: 420, delay: 600, easing: "ease-in-out" },
  );

  const notes = rec.el.querySelector(".c-notes");
  if (notes)
    play(
      rec,
      notes,
      [
        { opacity: 0, transform: "none" },
        { opacity: 1, transform: "translateY(-4px)", offset: 0.3 },
        { opacity: 0, transform: "translate(4px, -12px)" },
      ],
      { duration: 900, delay: 650, easing: "ease-out", fill: "backwards" },
    );

  wait(1800).then(() => {
    rec.anims.length = 0;
    done();
  });
}

export function stop() {
  if (!started) return;

  started = false;
  document.removeEventListener("pointerover", over, { passive: true });
  document.removeEventListener("pointerout", out, { passive: true });
  document.removeEventListener("focusin", focusIn);
  document.removeEventListener("focusout", focusOut);
  document.removeEventListener("pointerdown", down, { passive: true });
  document.removeEventListener("click", click);

  for (const rec of recs) {
    clearTimeout(rec.t);
    for (const a of rec.anims) a.cancel();
    rec.el.remove();
  }

  recs.clear();
  byKey = new WeakMap();
  if (visit) visit.remove();
  visit = null;
  document.querySelectorAll(".critter-mote").forEach((m) => m.remove());
}
