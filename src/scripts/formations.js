// Zodiac formations for the sections above Contact, in the same visual
// language as the Contact spiral (spiral.js): square particles in two colours
// and eight alpha levels, slow differential motion, ~30 fps, drawn only while
// visible. Each zodiac is made of particles, not lines:
//   - every star is a small knot of particles turning around a bright core
//     that twinkles,
//   - every constellation line is a stream of particles flowing between stars,
//   - a figure (the lion, the bull, the archer, the twins, the maiden) is
//     traced in fainter verdigris particles around the real star pattern,
//   - a faint two-armed dust disk turns behind it all.
// When a section becomes active its zodiac assembles in stages: the stars
// ignite one after another along the pattern, each line draws itself from
// a lit star to the next, then the figure gathers out of the dust along its
// outline. Once formed, a soft glow travels along the figure and a few parts
// move in character (the lion's mane breathes, the archer's arrow flies).
// Stays light: no trigonometry per particle (shared transforms per star,
// line, figure part and dust band), typed arrays, lazy build, adaptive
// particle count, smaller budget on low-end or data-saving devices. With
// prefers-reduced-motion the finished figure is drawn still, without
// assembly, twinkle or motion.

// Stars: [x, y, magnitude] in a unit box (y down); magnitude 2 = brightest,
// -1 = faint cluster member. Lines join star indices.
// Figure parts are polylines in the same box (c: [x, y, r] is a circle,
// ring: a spiked arc, see partPoints) with
// an optional motion: sway (turns around pivot), breathe (scales around
// pivot), pulse (particles swell); amp, period in seconds, phase in radians.
// spark: a bright streak that travels from -> to every period seconds.
var ZODIAC = {
  // About: Leo, the lion's sickle and body.
  about: {
    stars: [
      [-0.3, 0.3, 2],
      [-0.34, 0.02, 0],
      [-0.22, -0.22, 1],
      [-0.32, -0.4, 0],
      [-0.5, -0.48, 0],
      [-0.62, -0.32, 0],
      [0.32, -0.14, 1],
      [0.68, 0.06, 1],
      [0.3, 0.2, 0],
    ],
    lines: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [2, 6],
      [6, 7],
      [7, 8],
      [8, 0],
      [6, 8],
    ],
    figure: [
      // Mane around the sickle, breathing.
      { ring: [-0.44, -0.3, 0.33, 0.25, 40, -160, 9], breathe: [-0.44, -0.3, 0.035, 6] },
      { ring: [-0.44, -0.3, 0.21, 0.17, 30, -150, 6], breathe: [-0.44, -0.3, 0.035, 6] },
      // Muzzle and jaw.
      { pts: [[-0.76, -0.4], [-0.84, -0.3], [-0.8, -0.2], [-0.68, -0.16], [-0.6, -0.08]] },
      // Chest and front leg.
      { pts: [[-0.6, -0.08], [-0.5, 0.06], [-0.44, 0.24], [-0.42, 0.42], [-0.44, 0.6], [-0.32, 0.6], [-0.3, 0.42]] },
      // Back to the haunch at Denebola.
      { pts: [[-0.14, -0.3], [0.06, -0.24], [0.32, -0.2], [0.54, -0.1], [0.68, 0.04]] },
      // Tail, swaying.
      { pts: [[0.68, 0.04], [0.8, 0.02], [0.88, -0.08], [0.9, -0.2], [0.96, -0.26]], sway: [0.68, 0.04, 0.12, 5] },
      // Hind leg, belly, far front leg.
      {
        pts: [[0.66, 0.12], [0.62, 0.32], [0.64, 0.58], [0.52, 0.6], [0.5, 0.4], [0.42, 0.3], [0.2, 0.32], [0, 0.32], [-0.16, 0.36], [-0.2, 0.6], [-0.3, 0.6]],
      },
    ],
  },
  // Experience: Taurus, the bull's Hyades and horns, with the Pleiades.
  experience: {
    stars: [
      [0.02, 0.08, 2],
      [-0.2, 0.22, 0],
      [-0.1, 0.02, 0],
      [-0.02, -0.1, 0],
      [-0.48, 0.36, 0],
      [0.62, -0.58, 1],
      [0.66, 0.06, 1],
      [-0.7, 0.5, 0],
      [-0.6, -0.34, -1],
      [-0.66, -0.3, -1],
      [-0.57, -0.27, -1],
      [-0.63, -0.25, -1],
      [-0.69, -0.37, -1],
      [-0.55, -0.33, -1],
    ],
    lines: [
      [1, 0],
      [1, 2],
      [2, 3],
      [1, 4],
      [4, 7],
      [0, 6],
      [3, 5],
    ],
    figure: [
      // Horns, tapered crescents ending at Elnath and zeta Tauri; their
      // glow swells in turn.
      {
        pts: [[-0.06, -0.14], [0.12, -0.34], [0.36, -0.52], [0.62, -0.62], [0.74, -0.56], [0.62, -0.56], [0.4, -0.46], [0.18, -0.28], [0.04, -0.08]],
        pulse: [0.4, 4, 0],
      },
      {
        pts: [[0.06, 0.02], [0.3, 0.02], [0.52, 0], [0.68, 0.02], [0.76, 0.1], [0.66, 0.1], [0.48, 0.1], [0.26, 0.12], [0.06, 0.12]],
        pulse: [0.4, 4, Math.PI],
      },
      // Lowered head around the Hyades, Aldebaran as the eye, muzzle at
      // gamma Tauri.
      {
        pts: [[-0.06, -0.16], [-0.18, -0.24], [-0.26, -0.18], [-0.34, -0.04], [-0.4, 0.14], [-0.38, 0.3], [-0.3, 0.42], [-0.16, 0.42], [-0.06, 0.32], [0.04, 0.2], [0.08, 0.12]],
      },
      { c: [-0.3, 0.34, 0.025] },
      { c: [-0.18, 0.36, 0.025] },
      { pts: [[-0.18, -0.24], [-0.3, -0.34], [-0.4, -0.3], [-0.3, -0.2]], sway: [-0.18, -0.24, 0.08, 4.5] },
      // Neck and the hump that carries the Pleiades; the bull is drawn as
      // its front half, as on the old star charts.
      { pts: [[-0.3, -0.26], [-0.44, -0.4], [-0.6, -0.48], [-0.78, -0.46], [-0.96, -0.36]] },
      { pts: [[-0.4, 0.26], [-0.5, 0.26], [-0.62, 0.22], [-0.8, 0.2], [-0.96, 0.14]] },
      // Forelegs, the near one folded through lambda Tauri, stepping.
      { pts: [[-0.42, 0.28], [-0.48, 0.36], [-0.58, 0.44], [-0.7, 0.5], [-0.76, 0.6], [-0.84, 0.62]], sway: [-0.42, 0.28, 0.05, 7] },
      { pts: [[-0.66, 0.22], [-0.72, 0.36], [-0.8, 0.44], [-0.92, 0.48]] },
    ],
  },
  // Projects: Sagittarius, the archer's teapot.
  projects: {
    stars: [
      [-0.18, 0.3, 2],
      [-0.16, 0.02, 0],
      [0.02, -0.3, 1],
      [-0.48, 0.06, 1],
      [0.14, -0.04, 0],
      [0.4, -0.1, 2],
      [0.46, 0.22, 0],
      [0.2, 0.3, 1],
    ],
    lines: [
      [3, 1],
      [3, 0],
      [1, 0],
      [0, 7],
      [7, 4],
      [4, 1],
      [1, 2],
      [2, 4],
      [4, 5],
      [5, 6],
      [6, 7],
    ],
    figure: [
      // The bow through the three Kaus stars, its string drawn to the hand.
      { pts: [[0.2, -0.6], [0.16, -0.54], [0.02, -0.32], [-0.14, -0.12], [-0.24, 0.06], [-0.26, 0.24], [-0.18, 0.44], [-0.04, 0.6], [0.02, 0.62]] },
      { pts: [[0.16, -0.54], [0.18, -0.04], [-0.04, 0.6]], pulse: [0.35, 3.2, 0] },
      // The arrow, tipped at Alnasl.
      { pts: [[0.24, -0.05], [-0.5, 0.06]] },
      { pts: [[-0.42, 0], [-0.54, 0.064], [-0.43, 0.13]] },
      { pts: [[0.28, -0.1], [0.24, -0.05], [0.29, 0]] },
      // The archer: head, torso, arms.
      { c: [0.38, -0.45, 0.07] },
      { pts: [[0.32, -0.36], [0.28, -0.2], [0.36, 0.02]] },
      { pts: [[0.44, -0.36], [0.5, -0.2], [0.48, 0]] },
      { pts: [[0.32, -0.32], [0.1, -0.2], [-0.12, -0.1]] },
      { pts: [[0.44, -0.3], [0.34, -0.12], [0.2, -0.05]] },
      // The horse body, legs and swishing tail.
      { pts: [[0.48, 0], [0.66, 0.04], [0.82, 0.1]] },
      { pts: [[0.36, 0.02], [0.34, 0.2], [0.46, 0.3], [0.66, 0.32], [0.82, 0.24], [0.82, 0.1]] },
      { pts: [[0.38, 0.24], [0.32, 0.44], [0.3, 0.62]] },
      { pts: [[0.48, 0.3], [0.5, 0.46], [0.44, 0.62]] },
      { pts: [[0.72, 0.3], [0.78, 0.46], [0.74, 0.62]] },
      { pts: [[0.82, 0.22], [0.9, 0.44], [0.88, 0.62]] },
      { pts: [[0.82, 0.1], [0.92, 0.16], [0.96, 0.3], [0.94, 0.42]], sway: [0.82, 0.1, 0.1, 4.5] },
    ],
    // The arrow is loosed along its shaft, past Alnasl.
    spark: [0.24, -0.05, -0.86, 0.14, 7],
  },
  // Skills: Gemini, the twins.
  skills: {
    stars: [
      [-0.22, -0.62, 1],
      [0.12, -0.58, 2],
      [-0.3, -0.22, 0],
      [-0.38, 0.18, 0],
      [-0.54, 0.52, 0],
      [-0.28, 0.58, 0],
      [0.06, -0.16, 0],
      [0.14, 0.2, 0],
      [0.26, 0.58, 1],
      [0.48, 0.44, 0],
    ],
    lines: [
      [0, 2],
      [2, 3],
      [3, 4],
      [3, 5],
      [1, 6],
      [6, 7],
      [7, 8],
      [7, 9],
      [2, 6],
    ],
    // Castor and Pollux as the heads, arms around each other; the twins
    // glow in turn.
    figure: [
      { c: [-0.22, -0.62, 0.085], pulse: [0.3, 5, 0] },
      { pts: [[-0.3, -0.52], [-0.44, -0.46], [-0.5, -0.28], [-0.54, -0.06]], pulse: [0.3, 5, 0] },
      { pts: [[-0.14, -0.5], [-0.14, -0.34], [-0.02, -0.22], [0.06, -0.16]], pulse: [0.3, 5, 0] },
      { pts: [[-0.42, -0.42], [-0.4, -0.1], [-0.48, 0.16], [-0.22, 0.16], [-0.2, -0.1], [-0.16, -0.46]], pulse: [0.3, 5, 0] },
      { pts: [[-0.42, 0.16], [-0.52, 0.36], [-0.56, 0.6]], pulse: [0.3, 5, 0] },
      { pts: [[-0.28, 0.16], [-0.32, 0.38], [-0.26, 0.62]], pulse: [0.3, 5, 0] },
      { c: [0.12, -0.58, 0.085], pulse: [0.3, 5, Math.PI] },
      { pts: [[0.2, -0.48], [0.34, -0.42], [0.42, -0.24], [0.46, -0.02]], pulse: [0.3, 5, Math.PI] },
      { pts: [[0.04, -0.48], [-0.02, -0.34], [-0.14, -0.24], [-0.3, -0.22]], pulse: [0.3, 5, Math.PI] },
      { pts: [[0.32, -0.38], [0.32, -0.06], [0.38, 0.22], [0.06, 0.22], [0.08, -0.06], [0.06, -0.44]], pulse: [0.3, 5, Math.PI] },
      { pts: [[0.12, 0.22], [0.18, 0.4], [0.26, 0.6]], pulse: [0.3, 5, Math.PI] },
      { pts: [[0.3, 0.22], [0.4, 0.34], [0.5, 0.46]], pulse: [0.3, 5, Math.PI] },
    ],
  },
  // Education: Virgo, with Spica at her hand.
  education: {
    stars: [
      [0.14, 0.58, 2],
      [-0.06, 0.02, 1],
      [-0.4, -0.42, 1],
      [0.02, -0.22, 0],
      [-0.34, 0.1, 0],
      [-0.62, 0.16, 0],
      [0.24, 0.22, 0],
      [0.56, 0.1, 0],
      [0.66, 0.36, 0],
    ],
    lines: [
      [5, 4],
      [4, 1],
      [1, 3],
      [3, 2],
      [1, 6],
      [6, 0],
      [6, 7],
      [7, 8],
    ],
    // Reclining as on the old star charts: head to the right, a wing
    // raised through Vindemiatrix, the gown trailing left along the 1-4-5
    // line, and the ear of wheat that is Spica held low in her hand.
    figure: [
      { c: [0.68, 0.02, 0.075] },
      { pts: [[0.64, -0.06], [0.52, -0.08], [0.42, -0.02], [0.36, 0.06]] },
      {
        pts: [[0.36, 0.06], [0.26, -0.1], [0.1, -0.26], [-0.1, -0.4], [-0.4, -0.5], [-0.68, -0.54], [-0.56, -0.42], [-0.62, -0.32], [-0.44, -0.28], [-0.46, -0.16], [-0.28, -0.14], [-0.26, -0.04], [-0.08, -0.04], [0.06, 0.04], [0.22, 0.1]],
        sway: [0.36, 0.08, 0.06, 6],
      },
      { pts: [[-0.5, -0.44], [-0.1, -0.3], [0.2, -0.04]], sway: [0.36, 0.08, 0.06, 6] },
      // Gown.
      { pts: [[0.6, 0.12], [0.4, 0.16], [0.2, 0.12], [-0.04, 0.08], [-0.3, 0.08], [-0.56, 0.12], [-0.76, 0.14], [-0.92, 0.2]] },
      { pts: [[0.56, 0.22], [0.4, 0.3], [0.16, 0.34], [-0.12, 0.3], [-0.4, 0.26], [-0.66, 0.28], [-0.92, 0.2]] },
      { pts: [[-0.92, 0.2], [-0.98, 0.14]] },
      // Arm lowered to Spica, the wheat ear swaying with light.
      { pts: [[0.46, 0.2], [0.38, 0.4], [0.22, 0.54]] },
      { pts: [[0.18, 0.56], [0.08, 0.64], [-0.02, 0.7]], pulse: [0.5, 2.6, 0] },
      { pts: [[0.18, 0.56], [0.1, 0.7], [0.06, 0.82]], pulse: [0.5, 2.6, 1] },
      { pts: [[0.18, 0.56], [0.2, 0.72], [0.22, 0.84]], pulse: [0.5, 2.6, 2] },
      // The other arm reaching out past the robe to a palm frond.
      { pts: [[0.6, 0.16], [0.66, 0.28], [0.7, 0.4]] },
      { pts: [[0.7, 0.4], [0.8, 0.5], [0.92, 0.54]], sway: [0.7, 0.4, 0.08, 5] },
      { pts: [[0.76, 0.46], [0.84, 0.38]], sway: [0.7, 0.4, 0.08, 5] },
      { pts: [[0.82, 0.52], [0.88, 0.64]], sway: [0.7, 0.4, 0.08, 5] },
    ],
  },
};

var LEVELS = 8,
  MAX_A = 0.54,
  KNOT_TILT = 0.55,
  DUST_TILT = 0.42,
  DUST_ROT = (-20 * Math.PI) / 180,
  BANDS = 8,
  KNOT = 0,
  STREAM = 1,
  DUST = 2,
  FIGURE = 3,
  // Assembly timing, in seconds after the section becomes active.
  IGNITE = 0.15, // first star
  HOP = 0.42, // from one star to the next along a line
  FLARE = 0.45, // a star's ignition flare
  FIG_DUR = 2.4, // the figure gathering along its outline
  // Drawing reaches this far from the centre (in R), incl. gathering dust.
  PAD = 1.4,
  INK = "rgba(236, 233, 226, ",
  TEAL = "rgba(176, 214, 204, ";

function gauss() {
  var u = Math.max(Math.random(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

function style(teal, level) {
  return (
    (teal ? TEAL : INK) + (((level + 0.5) / LEVELS) * MAX_A).toFixed(3) + ")"
  );
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOut(u) {
  return 1 - (1 - u) * (1 - u) * (1 - u);
}

// A figure part as a polyline: circles become 28-sided loops, rings
// [cx, cy, outer r, inner r, from deg, to deg, spikes] become spiked arcs.
function partPoints(p) {
  if (p.ring) {
    var g = p.ring,
      out = [],
      steps = g[6] * 2;
    for (var k = 0; k <= steps; k++) {
      var ang = ((g[4] + ((g[5] - g[4]) * k) / steps) * Math.PI) / 180,
        rr = k % 2 ? g[3] : g[2];
      out.push([g[0] + Math.cos(ang) * rr, g[1] + Math.sin(ang) * rr]);
    }
    return out;
  }
  if (!p.c) return p.pts;
  var pts = [];
  for (var i = 0; i <= 28; i++) {
    var a = (i / 28) * 2 * Math.PI - Math.PI / 2;
    pts.push([p.c[0] + Math.cos(a) * p.c[2], p.c[1] + Math.sin(a) * p.c[2]]);
  }
  return pts;
}

// Ignition order: breadth-first along the lines from the brightest star, so
// the pattern lights up the way it is traced on a star chart. Unlinked
// cluster stars (the Pleiades) light together at the end.
function ignition(z) {
  var n = z.stars.length,
    depth = new Array(n).fill(-1),
    first = 0;
  z.stars.forEach(function (s, i) {
    if (s[2] > z.stars[first][2]) first = i;
  });
  depth[first] = 0;
  var queue = [first],
    max = 0;
  while (queue.length) {
    var a = queue.shift();
    z.lines.forEach(function (l) {
      var b = l[0] === a ? l[1] : l[1] === a ? l[0] : -1;
      if (b >= 0 && depth[b] < 0) {
        depth[b] = depth[a] + 1;
        max = Math.max(max, depth[b]);
        queue.push(b);
      }
    });
  }
  var ig = depth.map(function (d) {
    return d < 0
      ? IGNITE + (max + 1) * HOP + Math.random() * 0.3
      : IGNITE + d * HOP;
  });
  // A line starts at its earlier star and reaches the later one as it lights
  // (lines closing a loop start once both ends are lit).
  var lines = z.lines.map(function (l) {
    var a = ig[l[0]],
      b = ig[l[1]];
    var tree = Math.abs(depth[l[0]] - depth[l[1]]) === 1;
    return {
      start: (tree ? Math.min(a, b) : Math.max(a, b)) + 0.05,
      fromA: a <= b ? 1 : 0,
    };
  });
  var figStart = IGNITE + max * HOP * 0.55;
  return {
    ig: ig,
    lines: lines,
    figStart: figStart,
    figEnd: figStart + FIG_DUR,
  };
}

// Builds one zodiac as groups of particles sharing kind, colour and alpha
// level, so each group is one fillStyle. Group order is shuffled so that
// drawing only a prefix (adaptive quality) still keeps the whole figure.
function build(z, n) {
  var buckets = {};
  var put = function (kind, teal, a, rec) {
    var level = Math.min(LEVELS - 1, Math.floor((a / MAX_A) * LEVELS));
    var key = kind * 16 + (teal ? 8 : 0) + level;
    (buckets[key] = buckets[key] || {
      kind: kind,
      style: style(teal, level),
      items: [],
    }).items.push(rec);
  };

  var weight = function (m) {
    return m === 2 ? 3.2 : m === 1 ? 2 : m === 0 ? 1 : 0.35;
  };
  var wsum = z.stars.reduce(function (s, st) {
    return s + weight(st[2]);
  }, 0);
  var lens = z.lines.map(function (l) {
    var a = z.stars[l[0]],
      b = z.stars[l[1]];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  });
  var lsum = lens.reduce(function (s, v) {
    return s + v;
  }, 0);

  // Knots: 30% of the budget, by star brightness. Cores are drawn apart so
  // they can twinkle.
  z.stars.forEach(function (st, si) {
    var m = st[2];
    var count = Math.max(4, Math.round((n * 0.3 * weight(m)) / wsum));
    var spread = m === 2 ? 0.026 : m === 1 ? 0.02 : m === 0 ? 0.015 : 0.008;

    for (var i = 0; i < count; i++) {
      var r = Math.abs(gauss()) * spread + 0.003;
      var th = Math.random() * 2 * Math.PI;
      var a = (0.2 + Math.random() * 0.34) * Math.max(0.25, 1 - r / (spread * 3));
      put(KNOT, m === 2 && Math.random() < 0.3, a, [
        si,
        r * Math.cos(th),
        r * Math.sin(th),
        0.5 + Math.random() * 0.9,
      ]);
    }
  });

  // Streams: 26% of the budget, by line length.
  z.lines.forEach(function (l, li) {
    var count = Math.round((n * 0.26 * lens[li]) / lsum);
    for (var i = 0; i < count; i++) {
      put(STREAM, Math.random() < 0.4, 0.14 + Math.random() * 0.28, [
        li,
        Math.random(),
        (0.018 + Math.random() * 0.016) / lens[li],
        gauss() * 0.007,
        0.5 + Math.random() * 0.8,
      ]);
    }
  });

  // Figure: 32% of the budget, spread evenly along the outline, mostly
  // verdigris and fainter than the stars so the constellation stays on top.
  // Each particle knows how far along the drawing it sits (s), and where in
  // the dust it gathers from.
  var parts = z.figure.map(partPoints);
  var segs = [],
    flen = 0;
  parts.forEach(function (pts, pi) {
    for (var i = 1; i < pts.length; i++) {
      var L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      segs.push([pi, pts[i - 1], pts[i], flen, L]);
      flen += L;
    }
  });
  var fcount = Math.round(n * 0.32);
  for (var f = 0, si2 = 0; f < fcount; f++) {
    var at = ((f + Math.random()) / fcount) * flen;
    while (si2 < segs.length - 1 && segs[si2][3] + segs[si2][4] < at) si2++;
    var sg = segs[si2],
      u = clamp01((at - sg[3]) / (sg[4] || 1)),
      jit = gauss() * 0.006;
    var tx = sg[1][0] + (sg[2][0] - sg[1][0]) * u,
      ty = sg[1][1] + (sg[2][1] - sg[1][1]) * u;
    var nx = -(sg[2][1] - sg[1][1]) / (sg[4] || 1),
      ny = (sg[2][0] - sg[1][0]) / (sg[4] || 1);
    tx += nx * jit;
    ty += ny * jit;
    // Gathers from the dust: outward of the point, a little scattered.
    var gx = tx * 0.35 + gauss() * 0.16,
      gy = ty * 0.35 + gauss() * 0.16;
    gx = Math.max(-PAD + 0.05 - tx, Math.min(PAD - 0.05 - tx, gx));
    gy = Math.max(-PAD + 0.05 - ty, Math.min(PAD - 0.05 - ty, gy));
    put(FIGURE, Math.random() < 0.6, 0.16 + Math.random() * 0.26, [
      sg[0],
      tx,
      ty,
      at / flen,
      gx,
      gy,
      0.8 + Math.random() * 0.9,
    ]);
  }

  // Dust: 12% of the budget, two faint arms behind the figure.
  var dust = Math.round(n * 0.12);
  for (var d = 0; d < dust; d++) {
    var ud = Math.random();
    var r = 0.12 + 0.86 * Math.pow(ud, 0.75);
    var th =
      (d % 2) * Math.PI +
      Math.log(r / 0.12) / 0.5 +
      (Math.random() - 0.5) * (0.6 + 0.8 * ud);
    put(DUST, Math.random() < 0.3, (0.05 + Math.random() * 0.17) * (1 - 0.5 * ud), [
      Math.min(BANDS - 1, Math.floor(r * BANDS)),
      r * Math.cos(th),
      r * Math.sin(th),
      0.5 + Math.random() * 0.7,
    ]);
  }

  // Pack into typed arrays; fields per kind:
  //   knot [star, ox, oy, size], stream [line, s0, speed, offset, size],
  //   dust [band, ox, oy, size], figure [part, x, y, s, gx, gy, size].
  var groups = Object.keys(buckets).map(function (k) {
    var b = buckets[k];
    var items = b.items;
    for (var i = items.length - 1; i > 0; i--) {
      var j = (Math.random() * (i + 1)) | 0;
      var t = items[i];
      items[i] = items[j];
      items[j] = t;
    }
    var w = items[0].length;
    var data = new Float32Array(items.length * w);
    items.forEach(function (it, i) {
      for (var f = 0; f < w; f++) data[i * w + f] = it[f];
    });
    return { kind: b.kind, style: b.style, w: w, len: items.length, data: data };
  });

  var order = ignition(z);

  // Knot spin speed and phase, twinkle rate per star; dust speed per band.
  return {
    groups: groups,
    ig: order.ig,
    lines: order.lines,
    figStart: order.figStart,
    figEnd: order.figEnd,
    spin: z.stars.map(function () {
      return 0.35 + Math.random() * 0.3;
    }),
    phase: z.stars.map(function () {
      return Math.random() * 2 * Math.PI;
    }),
    twinkle: z.stars.map(function (s) {
      return (s[2] < 0 ? 2.2 : 0.8) + Math.random() * 0.7;
    }),
    band: Array.from({ length: BANDS }, function (_, b) {
      return 0.045 * Math.sqrt(1 / ((b + 0.5) / BANDS + 0.1));
    }),
  };
}

// Particle budget per formation, lowered on low-end or data-saving devices.
function budget(desk) {
  var n = desk ? 1400 : 600;
  var nav = navigator;
  if ((nav.hardwareConcurrency || 8) <= 4 || (nav.deviceMemory || 8) <= 4)
    n *= 0.7;
  if (nav.connection && nav.connection.saveData) n *= 0.6;
  return Math.round(n);
}

// Spark trail, brightest first.
var SPARK = [0.8, 0.5, 0.32, 0.2, 0.12, 0.07].map(function (a) {
  return INK + a + ")";
});

export function initFormations(canvas, opts) {
  var ctx = canvas.getContext("2d");
  var desktopMQ = opts.desktopMQ,
    getLayout = opts.getLayout,
    isDark = opts.isDark,
    getDepth = opts.getDepth,
    reduced = !!opts.reduced;
  var root = document.documentElement;

  var forms = Object.keys(ZODIAC)
    .map(function (id) {
      var sec = document.getElementById(id);
      return (
        sec && { id: id, sec: sec, alpha: 0, built: null, n: 0, live: false, born: 0 }
      );
    })
    .filter(Boolean);

  var vw = 0,
    vh = 0,
    desk = false,
    raf = 0,
    last = 0,
    prev = 0,
    t0 = performance.now(),
    dirty = null,
    quality = 1,
    cost = 0,
    frames = 0;

  // Reused per frame, sized for the largest figure.
  var SX = new Float32Array(16),
    SY = new Float32Array(16),
    KC = new Float32Array(16),
    KS = new Float32Array(16),
    KR = new Float32Array(16),
    TW = new Float32Array(16),
    LA = new Float32Array(16 * 4),
    LP = new Float32Array(16),
    PM = new Float32Array(32 * 6),
    PZ = new Float32Array(32),
    BC = new Float32Array(BANDS),
    BS = new Float32Array(BANDS);

  function setup() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = document.documentElement.clientWidth;
    vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dirty = null;
    desk = desktopMQ.matches;

    var layout = getLayout();
    var cx =
      desk && layout.ar && layout.ml ? (layout.ar + layout.ml) / 2 : vw / 2;
    var n = budget(desk);

    forms.forEach(function (f) {
      var top = f.sec.getBoundingClientRect().top + window.scrollY;
      var h = f.sec.offsetHeight;
      f.R = desk
        ? Math.min(300, vw * 0.21, h * 0.42)
        : Math.min(vw * 0.46, h * 0.36);
      f.x = cx;
      f.y = top + Math.min(h * 0.5, f.R + 240);
      if (f.n !== n) {
        f.n = n;
        f.built = null; // rebuilt lazily when first needed
      }
    });

    start();
  }

  function visible(f) {
    var y = f.y - window.scrollY,
      r = f.R * PAD;
    return y + r > -40 && y - r < vh + 40;
  }

  function frame(now) {
    raf = 0;
    if (document.hidden || !isDark()) {
      clear();
      return;
    }

    var t = (now - t0) / 1000;
    var dt = Math.min(now - (prev || now), 100);
    prev = now;
    var active = root.dataset.section;
    var busy = false;

    forms.forEach(function (f) {
      var target = f.id === active ? 1 : 0;
      // Assembles again only after it has fully faded out, so quick
      // back-and-forth between sections never restarts it.
      if (target && !f.live) {
        f.live = true;
        f.born = t;
      }
      if (reduced) f.alpha = target;
      else {
        f.alpha += (target - f.alpha) * Math.min(1, dt / 420);
        if (Math.abs(target - f.alpha) < 0.005) f.alpha = target;
      }
      if (!f.alpha && !target) f.live = false;
      if ((f.alpha > 0 || target) && visible(f)) busy = true;
    });

    if (reduced || now - last >= 33) {
      last = now;
      var s = performance.now();
      draw(t);
      adapt(performance.now() - s);
    }

    // Reduced motion: one still frame per change (section, scroll, resize).
    if (busy && !reduced) raf = window.requestAnimationFrame(frame);
    else {
      prev = 0;
      if (!busy) clear();
    }
  }

  // Keeps drawing under ~6 ms per frame: fewer particles when slow, back up
  // when there is headroom. Shuffled groups keep every star and line drawn.
  function adapt(ms) {
    cost = cost ? cost * 0.9 + ms * 0.1 : ms;
    if (++frames % 30) return;
    if (cost > 6 && quality > 0.4) quality = Math.max(0.4, quality - 0.15);
    else if (cost < 3 && quality < 1) quality = Math.min(1, quality + 0.05);
  }

  function clear() {
    if (!dirty) return;
    ctx.clearRect(dirty[0], dirty[1], dirty[2], dirty[3]);
    dirty = null;
  }

  function glow(x, y, r, a) {
    var gr = ctx.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, INK + a.toFixed(3) + ")");
    gr.addColorStop(1, INK + "0)");
    ctx.fillStyle = gr;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function draw(t) {
    clear();

    var dp = getDepth ? getDepth() : null;
    var ox = dp ? -dp.x * 8 : 0,
      oy = dp ? -dp.y * 8 : 0;
    var sy = window.scrollY;
    var x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;

    forms.forEach(function (f) {
      if (f.alpha <= 0.01 || !visible(f)) return;
      if (!f.built) f.built = build(ZODIAC[f.id], f.n);

      var z = ZODIAC[f.id],
        b = f.built,
        R = f.R,
        cx = f.x + ox,
        cy = f.y - sy + oy,
        pad = R * PAD + 4;

      x0 = Math.min(x0, cx - pad);
      y0 = Math.min(y0, cy - pad);
      x1 = Math.max(x1, cx + pad);
      y1 = Math.max(y1, cy + pad);

      // Seconds since this zodiac began assembling (finished when still).
      var age = reduced ? Infinity : t - f.born;
      var tm = reduced ? 0 : t;

      // The whole figure sways a few degrees, like the turning sky.
      var sway = reduced ? 0 : 0.05 * Math.sin((t * 2 * Math.PI) / 70);
      var fc = Math.cos(sway),
        fs = Math.sin(sway);
      var hc = Math.cos(DUST_ROT + sway),
        hs = Math.sin(DUST_ROT + sway);

      var i, k;
      for (i = 0; i < z.stars.length; i++) {
        var px = z.stars[i][0],
          py = z.stars[i][1];
        SX[i] = cx + (px * fc - py * fs) * R;
        SY[i] = cy + (px * fs + py * fc) * R;
        var ka = b.phase[i] + tm * b.spin[i];
        KC[i] = Math.cos(ka) * R;
        KS[i] = Math.sin(ka) * R;
        KR[i] = easeOut(clamp01((age - b.ig[i]) / FLARE));
        TW[i] = 1 + 0.2 * Math.sin(tm * b.twinkle[i] + b.phase[i] * 3);
      }
      for (i = 0; i < z.lines.length; i++) {
        var A = z.lines[i][0],
          B = z.lines[i][1];
        var dx = SX[B] - SX[A],
          dy = SY[B] - SY[A],
          len = Math.hypot(dx, dy) || 1;
        LA[i * 4] = dx;
        LA[i * 4 + 1] = dy;
        LA[i * 4 + 2] = (-dy / len) * R;
        LA[i * 4 + 3] = (dx / len) * R;
        LP[i] = clamp01((age - b.lines[i].start) / (HOP - 0.05));
      }
      // Each figure part: its own motion around a pivot, then the figure's
      // sway, scale and position, as one affine transform.
      for (i = 0; i < z.figure.length; i++) {
        var part = z.figure[i],
          mv = part.sway || part.breathe,
          pa = 0,
          pk = 1,
          pvx = 0,
          pvy = 0;
        if (mv && !reduced) {
          var w = Math.sin((t * 2 * Math.PI) / mv[3]);
          pvx = mv[0];
          pvy = mv[1];
          if (part.sway) pa = mv[2] * w;
          else pk = 1 + mv[2] * w;
        }
        var c = Math.cos(pa) * pk,
          sn = Math.sin(pa) * pk;
        var a1 = c,
          b1 = -sn,
          c1 = pvx - c * pvx + sn * pvy,
          d1 = sn,
          e1 = c,
          f1 = pvy - sn * pvx - c * pvy;
        var m = i * 6;
        PM[m] = R * (fc * a1 - fs * d1);
        PM[m + 1] = R * (fc * b1 - fs * e1);
        PM[m + 2] = cx + R * (fc * c1 - fs * f1);
        PM[m + 3] = R * (fs * a1 + fc * d1);
        PM[m + 4] = R * (fs * b1 + fc * e1);
        PM[m + 5] = cy + R * (fs * c1 + fc * f1);
        PZ[i] =
          part.pulse && !reduced
            ? 1 +
              part.pulse[0] *
                (0.5 + 0.5 * Math.sin((t * 2 * Math.PI) / part.pulse[1] + part.pulse[2]))
            : 1;
      }
      for (i = 0; i < BANDS; i++) {
        var ba = tm * b.band[i];
        BC[i] = Math.cos(ba) * R;
        BS[i] = Math.sin(ba) * R;
      }

      // Figure gathering progress, the glow travelling along it once formed,
      // and the dust filling in under the whole assembly.
      var FP = clamp01((age - b.figStart) / FIG_DUR);
      var wave =
        !reduced && age > b.figEnd ? (((age - b.figEnd) * 0.11) % 1.6) - 0.3 : -9;
      var DR = easeOut(clamp01(age / b.figEnd));

      ctx.globalAlpha = f.alpha;

      // Halos: a flare as each star ignites; afterwards the brightest keep a
      // soft breathing halo on desktop.
      for (i = 0; i < z.stars.length; i++) {
        var mag = z.stars[i][2],
          kr = KR[i];
        if (kr <= 0) continue;
        var fl = kr < 1 ? Math.sin(kr * Math.PI) : 0;
        var base = desk ? (mag === 2 ? 0.06 : mag === 1 ? 0.035 : 0) * TW[i] : 0;
        if (fl > 0.02 && mag >= 0)
          glow(SX[i], SY[i], R * (0.05 + 0.05 * fl + (mag === 2 ? 0.04 : 0)), base + 0.22 * fl);
        else if (base > 0) glow(SX[i], SY[i], R * (mag === 2 ? 0.12 : 0.07), base);
      }

      for (var gi = 0; gi < b.groups.length; gi++) {
        var g = b.groups[gi],
          d = g.data,
          gw = g.w,
          end = Math.ceil(g.len * quality) * gw,
          x,
          y,
          sz;
        ctx.fillStyle = g.style;

        if (g.kind === KNOT) {
          for (k = 0; k < end; k += gw) {
            var si = d[k];
            sz = d[k + 3] * KR[si];
            if (sz < 0.1) continue;
            x = SX[si] + d[k + 1] * KC[si] - d[k + 2] * KS[si];
            y = SY[si] + (d[k + 1] * KS[si] + d[k + 2] * KC[si]) * KNOT_TILT;
            ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          }
        } else if (g.kind === STREAM) {
          for (k = 0; k < end; k += gw) {
            var li = d[k],
              lp = LP[li],
              s = d[k + 1] + tm * d[k + 2];
            s -= Math.floor(s);
            if (lp < 1 && (b.lines[li].fromA ? s > lp : s < 1 - lp)) continue;
            var a0 = z.lines[li][0],
              l4 = li * 4;
            x = SX[a0] + LA[l4] * s + LA[l4 + 2] * d[k + 3];
            y = SY[a0] + LA[l4 + 1] * s + LA[l4 + 3] * d[k + 3];
            ctx.fillRect(x, y, d[k + 4], d[k + 4]);
          }
        } else if (g.kind === FIGURE) {
          if (FP <= 0) continue;
          for (k = 0; k < end; k += gw) {
            var fs4 = d[k + 3],
              u = (FP - fs4 * 0.75) * 4;
            if (u <= 0) continue;
            var e = u >= 1 ? 1 : easeOut(u),
              pm = d[k] * 6,
              fx = d[k + 1],
              fy = d[k + 2],
              gather = (1 - e) * R;
            x = PM[pm] * fx + PM[pm + 1] * fy + PM[pm + 2] + d[k + 4] * gather;
            y = PM[pm + 3] * fx + PM[pm + 4] * fy + PM[pm + 5] + d[k + 5] * gather;
            sz = d[k + 6] * e * PZ[d[k]];
            var ws = fs4 - wave;
            if (ws > -0.05 && ws < 0.05) sz *= 1 + 1.3 * (1 - Math.abs(ws) * 20);
            ctx.fillRect(x - sz / 2, y - sz / 2, sz, sz);
          }
        } else {
          if (DR <= 0) continue;
          for (k = 0; k < end; k += gw) {
            var bi = d[k];
            var lx = d[k + 1] * BC[bi] - d[k + 2] * BS[bi],
              ly = (d[k + 1] * BS[bi] + d[k + 2] * BC[bi]) * DUST_TILT;
            sz = d[k + 3] * DR;
            ctx.fillRect(cx + lx * hc - ly * hs, cy + lx * hs + ly * hc, sz, sz);
          }
        }
      }

      // Star cores, twinkling; cluster stars smaller and quicker.
      ctx.fillStyle = INK + "0.62)";
      for (i = 0; i < z.stars.length; i++) {
        if (KR[i] <= 0) continue;
        var mg = z.stars[i][2];
        sz = (mg === 2 ? 2.6 : mg === 1 ? 2.1 : mg === 0 ? 1.6 : 1.2) * TW[i] * KR[i];
        ctx.fillRect(SX[i] - sz / 2, SY[i] - sz / 2, sz, sz);
      }

      // The tip of each line while it is being drawn.
      ctx.fillStyle = INK + "0.7)";
      for (i = 0; i < z.lines.length; i++) {
        var p = LP[i];
        if (p <= 0 || p >= 1) continue;
        var from = b.lines[i].fromA ? z.lines[i][0] : z.lines[i][1],
          sgn = b.lines[i].fromA ? 1 : -1;
        x = SX[from] + LA[i * 4] * p * sgn;
        y = SY[from] + LA[i * 4 + 1] * p * sgn;
        ctx.fillRect(x - 1, y - 1, 2, 2);
      }

      // Spark (the archer's arrow), only once the figure is formed.
      if (z.spark && !reduced && age > b.figEnd) {
        var sp = z.spark,
          cyc = (age - b.figEnd) % sp[4],
          h = cyc / 1.1;
        if (h < 1) {
          h = easeOut(h);
          var fade = h > 0.8 ? (1 - h) / 0.2 : 1;
          for (k = 0; k < SPARK.length; k++) {
            var q = h - k * 0.03;
            if (q < 0) break;
            var qx = sp[0] + (sp[2] - sp[0]) * q,
              qy = sp[1] + (sp[3] - sp[1]) * q;
            ctx.fillStyle = SPARK[k];
            sz = (k ? 1.6 : 2.4) * fade;
            ctx.fillRect(
              cx + (qx * fc - qy * fs) * R - sz / 2,
              cy + (qx * fs + qy * fc) * R - sz / 2,
              sz,
              sz,
            );
          }
        }
      }
    });

    ctx.globalAlpha = 1;
    if (x1 > x0) dirty = [x0, y0, x1 - x0, y1 - y0];
  }

  function start() {
    if (!raf && !document.hidden && isDark())
      raf = window.requestAnimationFrame(frame);
  }

  canvas.hidden = false;
  setup();

  var resizeT = 0;
  var onResize = function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(setup, 120);
  };

  window.addEventListener("resize", onResize);
  if ("ResizeObserver" in window)
    new ResizeObserver(onResize).observe(document.body);

  new MutationObserver(start).observe(root, {
    attributes: true,
    attributeFilter: ["data-section", "data-theme"],
  });
  window.addEventListener("scroll", start, { passive: true });
  document.addEventListener("themechange", function () {
    clear();
    start();
  });
  document.addEventListener("visibilitychange", start);
}
