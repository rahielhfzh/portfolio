// Galaxy formations for the sections above Contact. Same visual language
// as the Contact spiral (spiral.js): tilted disk, two colours in eight alpha
// levels, square particles, differential rotation, ~30 fps, drawn only while
// visible. Each formation sits near the top of its section (desktop: the
// empty middle column) and cross-fades in when that section becomes active.

var KINDS = {
  about: nebula,
  experience: barred,
  projects: ring,
  skills: cluster,
  education: flocculent,
};

var TILT = 0.42,
  KT = Math.sqrt(1 - TILT * TILT),
  ROT = (-20 * Math.PI) / 180,
  cosR = Math.cos(ROT),
  sinR = Math.sin(ROT),
  LEVELS = 8,
  MAX_A = 0.54;

function gauss() {
  var u = Math.max(Math.random(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
}

// Every generator works in a unit radius and calls add(r, th, w, a, teal, inc).
// r: orbit radius (0..1), th: phase, w: angular speed (rad/s),
// a: alpha (0..MAX_A), teal: verdigris instead of ink, inc: orbit inclination.

// About: a young nebula, loose clumps swirling slowly.
function nebula(add, n) {
  var clumps = [];
  for (var c = 0; c < 6; c++)
    clumps.push([gauss() * 0.36, gauss() * 0.36, 0.14 + Math.random() * 0.16]);

  for (var i = 0; i < n; i++) {
    var k = clumps[i % clumps.length];
    var x = k[0] + gauss() * k[2],
      y = k[1] + gauss() * k[2];
    var r = Math.min(Math.hypot(x, y), 1);
    add(
      r,
      Math.atan2(y, x),
      0.012 + 0.02 * (1 - r),
      (0.1 + Math.random() * 0.34) * (1 - 0.5 * r),
      Math.random() < 0.4,
      (Math.random() - 0.5) * 0.5,
    );
  }
}

// Experience: a barred spiral, the bar turning as one piece.
function barred(add, n) {
  var RB = 0.3,
    W = 0.045;

  for (var i = 0; i < n; i++) {
    var u = Math.random();
    if (i % 10 < 2) {
      var x = (Math.random() * 2 - 1) * RB,
        y = gauss() * 0.035;
      add(
        Math.hypot(x, y),
        Math.atan2(y, x),
        W,
        0.22 + Math.random() * 0.3,
        false,
        0,
      );
    } else if (i % 10 < 3) {
      add(
        Math.abs(gauss()) * 0.07,
        Math.random() * 2 * Math.PI,
        W * 1.6,
        0.3 + Math.random() * 0.24,
        false,
        Math.random() * 0.6,
      );
    } else {
      var r = RB + (1 - RB) * Math.pow(u, 1.1);
      add(
        r,
        (i % 2) * Math.PI +
          Math.log(r / RB) / 0.38 +
          (Math.random() - 0.5) * (0.22 + 0.38 * u),
        W * Math.sqrt(RB / r),
        (0.14 + Math.random() * 0.36) * (1 - 0.55 * u),
        r > 0.45 && Math.random() < 0.5,
        (Math.random() - 0.5) * 0.08,
      );
    }
  }
}

// Projects: a ring galaxy, a bright core inside a knotted ring.
function ring(add, n) {
  for (var i = 0; i < n; i++) {
    var th = Math.random() * 2 * Math.PI;
    var m = i % 20;
    if (m < 4) {
      add(
        Math.abs(gauss()) * 0.07,
        th,
        0.08,
        0.28 + Math.random() * 0.26,
        false,
        Math.random() * 0.8,
      );
    } else if (m < 5) {
      add(
        0.14 + Math.random() * 0.45,
        th,
        0.05,
        0.06 + Math.random() * 0.12,
        false,
        0,
      );
    } else {
      var knot = 0.65 + 0.35 * Math.sin(th * 5 + 1.3);
      add(
        Math.min(0.74 + gauss() * 0.05, 1),
        th,
        0.035,
        (0.12 + Math.random() * 0.38) * knot,
        Math.random() < 0.55,
        (Math.random() - 0.5) * 0.06,
      );
    }
  }
}

// Skills: a globular cluster, stars on orbits in every plane.
function cluster(add, n) {
  var A = 0.17;

  for (var i = 0; i < n; i++) {
    var u = Math.max(Math.random(), 0.01);
    var r = Math.min(A / Math.sqrt(Math.pow(u, -2 / 3) - 1), 1);
    add(
      r,
      Math.random() * 2 * Math.PI,
      0.1 * Math.sqrt(0.2 / (r + 0.05)),
      (0.16 + Math.random() * 0.38) * (1 - 0.55 * r),
      Math.random() < 0.15,
      Math.acos(1 - 2 * Math.random()),
    );
  }
}

// Education: a four-armed spiral around a bright core.
function flocculent(add, n) {
  var R0 = 0.08;

  for (var i = 0; i < n; i++) {
    var u = Math.random();
    if (i % 8 === 0) {
      add(
        Math.abs(gauss()) * 0.08,
        Math.random() * 2 * Math.PI,
        0.09,
        0.3 + Math.random() * 0.24,
        false,
        Math.random() * 0.6,
      );
      continue;
    }
    var r = R0 + (1 - R0) * Math.pow(u, 0.9);
    add(
      r,
      (i % 4) * (Math.PI / 2) +
        Math.log(r / R0) / 0.42 +
        (Math.random() - 0.5) * (0.18 + 0.32 * u),
      0.05 * Math.sqrt(1 / (r + 0.1)),
      (0.16 + Math.random() * 0.38) * (1 - 0.5 * u),
      i % 3 === 0,
      (Math.random() - 0.5) * 0.1,
    );
  }
}

function build(kind, n) {
  var groups = [];
  for (var c = 0; c < 2; c++)
    for (var l = 0; l < LEVELS; l++)
      groups.push({
        style:
          (c ? "rgba(176, 214, 204, " : "rgba(236, 233, 226, ") +
          (((l + 0.5) / LEVELS) * MAX_A).toFixed(3) +
          ")",
        a: ((l + 0.5) / LEVELS) * MAX_A,
        r: [],
        th: [],
        w: [],
        ci: [],
        si: [],
        co: [],
        so: [],
        s: [],
      });

  KINDS[kind](function (r, th, w, a, teal, inc) {
    var level = Math.min(LEVELS - 1, Math.floor((a / MAX_A) * LEVELS));
    var g = groups[(teal ? LEVELS : 0) + level];
    // A random orbit node would also rotate the phase, so only puffy,
    // structureless parts (cluster, cores) get one; disks keep their shape.
    var node = Math.abs(inc) > 0.3 ? Math.random() * 2 * Math.PI : 0;
    g.r.push(r);
    g.th.push(th);
    g.w.push(w);
    g.ci.push(Math.cos(inc));
    g.si.push(Math.sin(inc));
    g.co.push(Math.cos(node));
    g.so.push(Math.sin(node));
    g.s.push(0.5 + Math.random() * 0.9);
  }, n);

  return groups.filter(function (g) {
    return g.r.length;
  });
}

export function initFormations(canvas, opts) {
  var ctx = canvas.getContext("2d");
  var desktopMQ = opts.desktopMQ,
    getLayout = opts.getLayout,
    isDark = opts.isDark,
    getDepth = opts.getDepth;
  var root = document.documentElement;

  var forms = Object.keys(KINDS)
    .map(function (id) {
      var sec = document.getElementById(id);
      return sec && { id: id, sec: sec, alpha: 0, groups: null, n: 0 };
    })
    .filter(Boolean);

  var vw = 0,
    vh = 0,
    desk = false,
    raf = 0,
    last = 0,
    prev = 0,
    t0 = performance.now(),
    dirty = null;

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
    var cx = desk && layout.ar && layout.ml ? (layout.ar + layout.ml) / 2 : vw / 2;

    forms.forEach(function (f) {
      var top = f.sec.getBoundingClientRect().top + window.scrollY;
      var h = f.sec.offsetHeight;
      f.R = desk
        ? Math.min(300, vw * 0.21, h * 0.42)
        : Math.min(vw * 0.4, h * 0.36);
      f.x = cx;
      f.y = top + Math.min(h * 0.5, f.R + 240);

      var n = desk ? 1300 : 560;
      if (f.n !== n) {
        f.n = n;
        f.groups = build(f.id, n);
      }
    });

    start();
  }

  function visible(f) {
    var y = f.y - window.scrollY;
    return y + f.R > -40 && y - f.R < vh + 40;
  }

  function frame(now) {
    raf = 0;
    if (document.hidden || !isDark()) {
      clear();
      return;
    }

    var dt = Math.min(now - (prev || now), 100);
    prev = now;
    var active = root.dataset.section;
    var busy = false;

    forms.forEach(function (f) {
      var target = f.id === active ? 1 : 0;
      f.alpha += (target - f.alpha) * Math.min(1, dt / 420);
      if (Math.abs(target - f.alpha) < 0.005) f.alpha = target;
      if ((f.alpha > 0 || target) && visible(f)) busy = true;
    });

    if (now - last >= 33) {
      last = now;
      draw((now - t0) / 1000);
    }

    if (busy) raf = window.requestAnimationFrame(frame);
    else {
      prev = 0;
      clear();
    }
  }

  function clear() {
    if (!dirty) return;
    ctx.clearRect(dirty[0], dirty[1], dirty[2], dirty[3]);
    dirty = null;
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
    var fade = 1;

    forms.forEach(function (f) {
      if (f.alpha <= 0.01 || !visible(f)) return;

      var cx = f.x + ox,
        cy = f.y - sy + oy,
        R = f.R;

      x0 = Math.min(x0, cx - R - 4);
      y0 = Math.min(y0, cy - R - 4);
      x1 = Math.max(x1, cx + R + 4);
      y1 = Math.max(y1, cy + R + 4);

      ctx.globalAlpha = f.alpha * fade;

      if (desk) {
        var grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.22);
        grad.addColorStop(0, "rgba(236, 233, 226, 0.035)");
        grad.addColorStop(1, "rgba(236, 233, 226, 0)");
        ctx.fillStyle = grad;
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
      }

      for (var gi = 0; gi < f.groups.length; gi++) {
        var g = f.groups[gi];
        ctx.fillStyle = g.style;

        for (var i = 0; i < g.r.length; i++) {
          var ang = g.th[i] + t * g.w[i];
          var r = g.r[i] * R;
          var px = r * Math.cos(ang),
            q = r * Math.sin(ang);
          var py = q * g.ci[i],
            pz = q * g.si[i];
          var x = px * g.co[i] - py * g.so[i],
            y = (px * g.so[i] + py * g.co[i]) * TILT + pz * KT;

          ctx.fillRect(
            cx + x * cosR - y * sinR,
            cy + x * sinR + y * cosR,
            g.s[i],
            g.s[i],
          );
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
  if ("ResizeObserver" in window) new ResizeObserver(onResize).observe(document.body);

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
