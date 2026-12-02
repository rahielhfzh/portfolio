(function () {
  "use strict";

  var root = document.documentElement;
  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };
  var scrollBehavior = reduceMotion ? "auto" : "smooth";

  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach(function (el) {
      el.classList.add("is-in");
    });
    return;
  }

  var links = $$("[data-section]");
  var bar = document.querySelector(".bar nav");
  var ids = [];
  links.forEach(function (a) {
    if (ids.indexOf(a.dataset.section) < 0) ids.push(a.dataset.section);
  });

  var sections = ids
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  var activeId = null;

  function setActive(id) {
    if (id === activeId) return;

    activeId = id;
    root.dataset.section = id;

    links.forEach(function (a) {
      var on = a.dataset.section === id;
      a.setAttribute("aria-current", on ? "true" : "false");

      if (
        on &&
        bar &&
        a.parentElement === bar &&
        bar.scrollWidth > bar.clientWidth
      ) {
        bar.scrollTo({
          left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2,
          behavior: scrollBehavior,
        });
      }
    });
  }

  if (sections.length) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) setActive(e.target.id);
        });
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );

    sections.forEach(function (s) {
      sectionObserver.observe(s);
    });

    setActive(sections[0].id);
  }

  var items = $$(".reveal");
  root.classList.add("reveal-ready");

  if (reduceMotion) {
    items.forEach(function (el) {
      el.classList.add("is-in");
    });
  } else {
    var revealObserver = new IntersectionObserver(
      function (entries) {
        entries
          .filter(function (e) {
            return e.isIntersecting;
          })
          .forEach(function (e, i) {
            e.target.style.setProperty("--d", Math.min(i * 40, 240) + "ms");
            e.target.classList.add("is-in");
            revealObserver.unobserve(e.target);
          });
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    items.forEach(function (el) {
      revealObserver.observe(el);
    });
  }

  var sideLinks = $$(".nav a[data-section]");
  var barEl = document.querySelector(".bar");
  var ticking = false;

  function updateProgress() {
    ticking = false;

    var doc = document.documentElement;
    var y = window.scrollY;
    var reading = y + window.innerHeight * 0.45;

    sideLinks.forEach(function (a) {
      var sec = document.getElementById(a.dataset.section);
      if (!sec) return;

      var p = (reading - sec.offsetTop) / Math.max(sec.offsetHeight, 1);
      a.style.setProperty("--p", Math.min(Math.max(p, 0), 1).toFixed(3));
    });

    var max = doc.scrollHeight - window.innerHeight;

    if (barEl)
      barEl.style.setProperty(
        "--page",
        (max > 0 ? Math.min(y / max, 1) : 0).toFixed(3),
      );

    if (sections.length && window.innerHeight + y >= doc.scrollHeight - 2)
      setActive(sections[sections.length - 1].id);
  }

  window.addEventListener(
    "scroll",
    function () {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(updateProgress);
      }
    },
    { passive: true },
  );
  window.addEventListener("resize", updateProgress);
  updateProgress();

  var nodes = $$(".constellation-node[data-target]");

  if (nodes.length) {
    var byTarget = {};

    nodes.forEach(function (n) {
      byTarget[n.dataset.target] = n;

      n.addEventListener("click", function () {
        var el = document.getElementById(n.dataset.target);
        if (el) el.scrollIntoView({ behavior: scrollBehavior, block: "start" });
      });
    });

    var barNode = document.querySelector(".bar");
    var strip = null;

    if (barNode) {
      strip = document.createElement("div");
      strip.className = "bar-stars";
      strip.setAttribute("aria-hidden", "true");

      nodes.forEach(function (n) {
        var d = document.createElement("i");
        d.dataset.target = n.dataset.target;
        if (n.classList.contains("is-current")) d.className = "is-current";
        n._dot = d;
        strip.appendChild(d);
      });

      barNode.appendChild(strip);
    }

    var placeDots = function () {
      if (!strip) return;

      var max = document.documentElement.scrollHeight - window.innerHeight;

      nodes.forEach(function (n) {
        var el = document.getElementById(n.dataset.target);
        if (!el || !n._dot) return;

        var at =
          el.getBoundingClientRect().top +
          window.scrollY -
          window.innerHeight * 0.45;

        n._dot.style.setProperty(
          "--x",
          (max > 0 ? Math.min(Math.max(at / max, 0), 1) : 0).toFixed(4),
        );
      });
    };

    placeDots();
    window.addEventListener("resize", placeDots);
    window.addEventListener("load", placeDots);

    document.addEventListener("click", function (ev) {
      if (
        ev.target.closest &&
        ev.target.closest(".more-toggle, .archive summary")
      )
        window.requestAnimationFrame(placeDots);
    });

    var nodeObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          var n = byTarget[e.target.id];
          if (!n) return;

          n.classList.toggle("is-active", e.isIntersecting);
          if (n._dot) n._dot.classList.toggle("is-active", e.isIntersecting);
        });
      },
      { rootMargin: "-45% 0px -54% 0px" },
    );

    Object.keys(byTarget).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) nodeObserver.observe(el);
    });
  }

  if (
    window.matchMedia("(hover: hover) and (pointer: fine)").matches &&
    !reduceMotion
  ) {
    var frame = 0;

    document.addEventListener(
      "pointermove",
      function (ev) {
        var target = ev.target.closest && ev.target.closest(".entry, .skill");
        if (!target || frame) return;

        frame = window.requestAnimationFrame(function () {
          frame = 0;
          var r = target.getBoundingClientRect();
          target.style.setProperty("--mx", ev.clientX - r.left + "px");
          target.style.setProperty("--my", ev.clientY - r.top + "px");
        });
      },
      { passive: true },
    );
  }

  var techBar = document.querySelector(".tech-bar");
  var techText = techBar && techBar.querySelector(".tech-bar-text");
  var toast = document.querySelector(".toast");
  var activeTech = null;

  function announce(msg) {
    if (!toast) return;

    toast.textContent = msg;
    toast.classList.add("is-on");
    clearTimeout(announce.t);
    announce.t = setTimeout(function () {
      toast.classList.remove("is-on");
    }, 2200);
  }

  function clearTech() {
    activeTech = null;
    delete root.dataset.tech;

    $$(".is-match").forEach(function (el) {
      el.classList.remove("is-match");
    });
    $$(".is-hit").forEach(function (el) {
      el.classList.remove("is-hit");
    });
    $$('.tag[aria-pressed="true"]').forEach(function (t) {
      t.setAttribute("aria-pressed", "false");
    });

    if (techBar) techBar.hidden = true;
    removeSkillMap();
  }

  function setTech(key, label) {
    clearTech();
    activeTech = key;
    root.dataset.tech = key;

    $$('[data-tech="' + key + '"]').forEach(function (el) {
      el.classList.add("is-hit");
      if (el.classList.contains("tag")) el.setAttribute("aria-pressed", "true");

      var box = el.closest(".entry, .skill");
      if (box) box.classList.add("is-match");
    });

    var count = $$(".entry.is-match").length;
    if (techBar) techBar.hidden = false;

    if (techText) {
      techText.textContent =
        count + (count === 1 ? " entry" : " entries") + " using ";
      var b = document.createElement("b");
      b.textContent = label;
      techText.appendChild(b);
    }

    drawSkillMap();
  }

  document.addEventListener("click", function (ev) {
    var tag = ev.target.closest && ev.target.closest(".tag");
    if (!tag) return;

    if (activeTech === tag.dataset.tech) clearTech();
    else setTech(tag.dataset.tech, tag.textContent.trim());
  });

  if (techBar)
    techBar
      .querySelector(".tech-bar-clear")
      .addEventListener("click", clearTech);

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () {
          announce("Email address copied");
        },
        function () {
          announce(text);
        },
      );
    } else {
      announce(text);
    }
  }

  $$(".copy[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      copyText(b.dataset.copy);
    });
  });

  var palette = document.querySelector(".palette");
  var paletteReady = null;

  var openPalette = function () {
    paletteReady =
      paletteReady ||
      import("./palette.js").then(function (m) {
        return m.initPalette(palette, {
          scrollBehavior: scrollBehavior,
          copyText: copyText,
        });
      });

    paletteReady.then(function (p) {
      p.open();
    });
  };

  if (palette && typeof palette.showModal === "function") {
    $$(".palette-open").forEach(function (b) {
      b.addEventListener("click", openPalette);
    });

    document.addEventListener("keydown", function (ev) {
      var t = ev.target;
      var typing =
        t &&
        (t.tagName === "INPUT" ||
          t.tagName === "TEXTAREA" ||
          t.isContentEditable);

      if ((ev.key === "k" || ev.key === "K") && (ev.metaKey || ev.ctrlKey)) {
        ev.preventDefault();
        openPalette();
      } else if (
        ev.key === "/" &&
        !typing &&
        !ev.metaKey &&
        !ev.ctrlKey &&
        !ev.altKey
      ) {
        ev.preventDefault();
        openPalette();
      } else if (ev.key === "Escape" && activeTech && !palette.open)
        clearTech();
    });
  } else {
    $$(".palette-open").forEach(function (b) {
      b.hidden = true;
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && activeTech) clearTech();
    });
  }

  $$(".more-toggle").forEach(function (btn) {
    var list = document.getElementById(btn.getAttribute("aria-controls"));
    var label = btn.querySelector(".more-label");
    if (!list) return;

    var set = function (open) {
      list.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      label.textContent = open
        ? "Show less"
        : "Show " + btn.dataset.count + " more";
    };

    set(false);
    btn.hidden = false;

    btn.addEventListener("click", function () {
      set(list.hidden);
    });
  });

  var readObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        e.target.classList.toggle("is-reading", e.isIntersecting);
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );

  $$(".entry, .skill").forEach(function (el) {
    readObserver.observe(el);
  });

  var pressed = null;
  var pressables =
    ".tag, .btn, .link, .copy, .more-toggle, .palette-open, .tech-bar-clear, .ttl a, .entry, .skill";

  var release = function () {
    if (!pressed) return;

    var el = pressed;
    pressed = null;

    setTimeout(function () {
      el.classList.remove("is-pressed");
    }, 120);
  };

  document.addEventListener(
    "pointerdown",
    function (ev) {
      if (ev.pointerType === "mouse") return;

      var el = ev.target.closest && ev.target.closest(pressables);
      if (!el) return;

      release();
      pressed = el;
      el.classList.add("is-pressed");
    },
    { passive: true },
  );
  document.addEventListener("pointerup", release, { passive: true });
  document.addEventListener("pointercancel", release, { passive: true });

  var desktopMQ = window.matchMedia("(min-width: 1024px)");

  var isDark = function () {
    var forced = root.dataset.theme;
    if (forced) return forced === "dark";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  };

  var asideEl = document.querySelector(".aside");
  var mainEl = document.querySelector(".main");
  var layout = { al: 0, ar: 0, ml: 0, mr: 0 };

  function measureLayout() {
    if (!asideEl || !mainEl) return;

    var a = asideEl.getBoundingClientRect();
    var m = mainEl.getBoundingClientRect();
    layout = { al: a.left, ar: a.right, ml: m.left, mr: m.right };
  }

  measureLayout();
  window.addEventListener("resize", measureLayout);

  var lantern = document.querySelector(".atmos-lantern");

  if (
    lantern &&
    !reduceMotion &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  ) {
    var lx = 0,
      ly = 0,
      lframe = 0;

    document.addEventListener(
      "pointermove",
      function (ev) {
        if (ev.pointerType !== "mouse") return;

        lx = ev.clientX;
        ly = ev.clientY;
        if (lframe) return;

        lframe = window.requestAnimationFrame(function () {
          lframe = 0;
          lantern.style.setProperty("--cx", lx + "px");
          lantern.style.setProperty("--cy", ly + "px");
          root.classList.add("lantern-on");
          setDepthTarget(lx, ly);
        });
      },
      { passive: true },
    );

    document.addEventListener("pointerout", function (ev) {
      if (ev.relatedTarget) return;
      root.classList.remove("lantern-on");
      depth.tx = depth.ty = 0;
      runDepth();
    });
  }

  // Depth: each sky layer shifts with the pointer by its own amount,
  // so near stars drift further than far ones. Eased; idles when settled.
  var depth = { x: 0, y: 0, tx: 0, ty: 0, raf: 0 };
  var galaxyRotor = document.querySelector(".atmos-galaxy > .atmos-rotor");
  var skyRotor = document.querySelector(".atmos-sky > .atmos-rotor");
  var twinkleImgs = $$(".atmos-twinkle");
  var skyAngle = 0;

  function setDepthTarget(x, y) {
    depth.tx = (x / window.innerWidth - 0.5) * 2;
    depth.ty = (y / window.innerHeight - 0.5) * 2;
    runDepth();
  }

  function applyDepth() {
    var x = depth.x,
      y = depth.y;
    var px = function (v) {
      return v.toFixed(2) + "px";
    };

    if (galaxyRotor) {
      galaxyRotor.style.setProperty("--dx", px(-x * 3));
      galaxyRotor.style.setProperty("--dy", px(-y * 3));
    }
    if (skyRotor) {
      skyRotor.style.setProperty("--dx", px(-x * 6));
      skyRotor.style.setProperty("--dy", px(-y * 6));
    }
    if (twinkleImgs.length) {
      // Twinkle layers sit inside the rotor; undo its rotation so the
      // extra offset stays in screen space.
      var c = Math.cos(-skyAngle),
        s = Math.sin(-skyAngle);
      var ex = -x * 5,
        ey = -y * 5;
      var t =
        "translate3d(" +
        px(ex * c - ey * s) +
        "," +
        px(ex * s + ey * c) +
        ",0)";
      twinkleImgs.forEach(function (el) {
        el.style.transform = t;
      });
    }
  }

  function runDepth() {
    if (depth.raf || reduceMotion) return;

    depth.raf = window.requestAnimationFrame(function step() {
      depth.x += (depth.tx - depth.x) * 0.05;
      depth.y += (depth.ty - depth.y) * 0.05;

      var settled =
        Math.abs(depth.tx - depth.x) < 0.002 &&
        Math.abs(depth.ty - depth.y) < 0.002;
      if (settled) {
        depth.x = depth.tx;
        depth.y = depth.ty;
      }

      applyDepth();
      depth.raf = settled ? 0 : window.requestAnimationFrame(step);
    });
  }

  // Meteor shower: every meteor streams away from one radiant at the
  // top right, so the sky reads as a single shower. Occasional bursts.
  var meteors = $$(".atmos-meteor");

  if (meteors.length && !reduceMotion) {
    meteors.forEach(function (m) {
      m.addEventListener("animationend", function () {
        m.classList.remove("is-flying");
      });
    });

    var rand = function (a, b) {
      return a + Math.random() * (b - a);
    };

    var launch = function () {
      var m = meteors.filter(function (el) {
        return !el.classList.contains("is-flying");
      })[0];
      if (!m) return;

      var W = window.innerWidth,
        H = window.innerHeight;
      var desk = desktopMQ.matches;
      var rx = W * 1.05,
        ry = -H * 0.25;
      var x = W * rand(desk ? 0.3 : 0.1, 0.96);
      var y = H * rand(0.03, desk ? 0.48 : 0.4);
      var ang = Math.atan2(y - ry, x - rx) + rand(-0.06, 0.06);
      var bright = Math.random() < 0.12;
      // Meteors near the radiant look foreshortened: shorter, slower travel.
      var reach = Math.min(
        Math.max(Math.hypot(x - rx, y - ry) / (W * 0.7), 0.5),
        1,
      );
      var scale = (desk ? 1 : 0.7) * reach;

      m.style.setProperty("--mx", x.toFixed(0) + "px");
      m.style.setProperty("--my", y.toFixed(0) + "px");
      m.style.setProperty(
        "--ma",
        ((ang * 180) / Math.PI + 180).toFixed(1) + "deg",
      );
      m.style.setProperty(
        "--ml",
        ((bright ? rand(220, 300) : rand(90, 190)) * scale).toFixed(0) + "px",
      );
      m.style.setProperty(
        "--md",
        ((bright ? rand(520, 680) : rand(280, 480)) * scale).toFixed(0) + "px",
      );
      m.style.setProperty(
        "--mt",
        (bright ? rand(1100, 1400) : rand(650, 1050)).toFixed(0) + "ms",
      );
      m.style.setProperty("--mh", bright ? "1.5px" : "1px");
      m.style.setProperty("--mo", (bright ? 1 : rand(0.55, 0.9)).toFixed(2));
      m.classList.add("is-flying");
    };

    var shower = function () {
      if (!document.hidden && isDark()) {
        launch();
        if (Math.random() < 0.22) {
          setTimeout(launch, rand(180, 520));
          if (Math.random() < 0.4) setTimeout(launch, rand(700, 1300));
        }
      }

      var desk = desktopMQ.matches;
      setTimeout(shower, desk ? rand(4500, 11000) : rand(7000, 16000));
    };

    setTimeout(shower, 2200);
  }

  (function playIntro() {
    var atmos = document.querySelector(".atmos");
    var seen = false;

    try {
      seen = sessionStorage.getItem("rh-intro") === "1";
      sessionStorage.setItem("rh-intro", "1");
    } catch (e) { }

    if (!atmos || reduceMotion || seen || !isDark()) return;

    var cv = document.createElement("canvas");
    cv.className = "atmos-intro";
    atmos.appendChild(cv);

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth,
      H = window.innerHeight;

    cv.width = W * dpr;
    cv.height = H * dpr;

    var ctx = cv.getContext("2d");
    ctx.scale(dpr, dpr);

    var P = {
      a: [0, 60],
      b: [0, 0],
      c: [22, 0],
      d: [30, 8],
      e: [30, 22],
      f: [22, 30],
      g: [0, 30],
      h: [14, 30],
      i: [32, 60],
      j: [44, 0],
      k: [44, 60],
      l: [44, 30],
      m: [76, 30],
      n: [76, 0],
      o: [76, 60],
    };

    var segs = [
      ["a", "b"],
      ["b", "c"],
      ["c", "d"],
      ["d", "e"],
      ["e", "f"],
      ["f", "g"],
      ["h", "i"],
      ["j", "k"],
      ["l", "m"],
      ["n", "o"],
    ];

    var desktop = desktopMQ.matches;
    var size = desktop ? 300 : Math.min(W * 0.6, 240);
    var sc = size / 76;
    var cx =
      desktop && layout.ar && layout.ml ? (layout.ar + layout.ml) / 2 : W / 2;
    var cy = H * (desktop ? 0.42 : 0.36);

    var keys = Object.keys(P);
    var nodes = {};

    keys.forEach(function (k, i) {
      nodes[k] = {
        tx: cx + (P[k][0] - 38) * sc,
        ty: cy + (P[k][1] - 30) * sc,
        sx: Math.random() * W,
        sy: Math.random() * H,
        dx: (Math.random() - 0.5) * 80,
        dy: (Math.random() - 0.5) * 80,
        d: i * 40,
      };
    });

    var ease = function (t) {
      return 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);
    };

    var t0 = performance.now();
    var END = 3600;

    function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);

      var fade = t < 2500 ? 1 : 1 - ease((t - 2500) / 1000);
      var lineP = ease((t - 1100) / 800);

      ctx.strokeStyle = "rgba(236, 233, 226, " + (0.38 * fade).toFixed(3) + ")";
      ctx.lineWidth = 1;

      segs.forEach(function (sg) {
        var A = nodes[sg[0]],
          B = nodes[sg[1]];
        if (lineP <= 0) return;

        ctx.beginPath();
        ctx.moveTo(A.tx, A.ty);
        ctx.lineTo(A.tx + (B.tx - A.tx) * lineP, A.ty + (B.ty - A.ty) * lineP);
        ctx.stroke();
      });

      keys.forEach(function (k) {
        var n = nodes[k];
        var p = ease((t - n.d) / 1300);
        var drift = t > 2500 ? ease((t - 2500) / 1000) : 0;
        var x = n.sx + (n.tx - n.sx) * p + n.dx * drift;
        var y = n.sy + (n.ty - n.sy) * p + n.dy * drift;
        var a = Math.min(1, t / 300) * fade;

        ctx.fillStyle = "rgba(236, 233, 226, " + (0.12 * a).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(236, 233, 226, " + (0.9 * a).toFixed(3) + ")";
        ctx.beginPath();
        ctx.arc(x, y, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      if (t < END && !document.hidden) window.requestAnimationFrame(frame);
      else cv.remove();
    }

    window.requestAnimationFrame(frame);
  })();

  var skillMap = null;

  function removeSkillMap() {
    if (skillMap) {
      skillMap.remove();
      skillMap = null;
    }
  }

  function drawSkillMap() {
    removeSkillMap();
    if (!activeTech) return;

    var boxes = $$(".entry.is-match, .skill.is-match");
    if (boxes.length < 2) return;

    var NS = "http://www.w3.org/2000/svg";
    var desktop = desktopMQ.matches;
    var x =
      desktop && mainEl
        ? Math.round(mainEl.getBoundingClientRect().left - 20)
        : 8;
    var tick = desktop ? 14 : 8;

    var ys = boxes
      .map(function (b) {
        var t = b.querySelector(".ttl, dt") || b;
        var r = t.getBoundingClientRect();
        return Math.round(r.top + window.scrollY + Math.min(r.height, 24) / 2);
      })
      .sort(function (p, q) {
        return p - q;
      });

    var svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "skill-map");
    svg.setAttribute("aria-hidden", "true");
    svg.style.height = document.documentElement.scrollHeight + "px";

    var spine = document.createElementNS(NS, "path");
    spine.setAttribute("class", "skill-map-spine");
    spine.setAttribute("pathLength", "1");
    spine.setAttribute("d", "M" + x + " " + ys[0] + " V" + ys[ys.length - 1]);
    svg.appendChild(spine);

    ys.forEach(function (y, i) {
      var tk = document.createElementNS(NS, "path");
      tk.setAttribute("class", "skill-map-tick");
      tk.setAttribute("d", "M" + x + " " + y + " H" + (x + tick));
      tk.style.setProperty("--i", i);
      svg.appendChild(tk);

      var c = document.createElementNS(NS, "circle");
      c.setAttribute("class", "skill-map-node");
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
      c.setAttribute("r", "3");
      c.style.setProperty("--i", i);
      svg.appendChild(c);
    });

    document.body.appendChild(svg);
    skillMap = svg;
  }

  var redrawMap = function () {
    if (activeTech) window.requestAnimationFrame(drawSkillMap);
  };

  window.addEventListener("resize", redrawMap);
  document.addEventListener("click", function (ev) {
    if (
      ev.target.closest &&
      ev.target.closest(".more-toggle, .archive summary")
    )
      redrawMap();
  });

  var contactSec = document.getElementById("contact");
  var zone = document.querySelector(".contact-sky");

  if (zone && contactSec && !reduceMotion) {
    var spiralWatch = new IntersectionObserver(
      function (entries) {
        if (!entries[0].isIntersecting) return;

        spiralWatch.disconnect();
        import("./spiral.js").then(function (m) {
          m.initSpiral(zone, contactSec, {
            desktopMQ: desktopMQ,
            getLayout: function () {
              return layout;
            },
            isDark: isDark,
            getDepth: function () {
              return depth;
            },
          });
        });
      },
      { rootMargin: "1200px 0px" },
    );

    spiralWatch.observe(contactSec);
  }

  var formsCanvas = document.querySelector(".sky-forms");

  // With reduced motion the zodiacs are drawn still, fully formed.
  if (formsCanvas) {
    var loadForms = function () {
      import("./formations.js").then(function (m) {
        m.initFormations(formsCanvas, {
          reduced: reduceMotion,
          desktopMQ: desktopMQ,
          getLayout: function () {
            return layout;
          },
          isDark: isDark,
          getDepth: function () {
            return depth;
          },
        });
      });
    };

    // Loaded after the page settles, in idle time, so it never competes
    // with the first render.
    var idleForms = function () {
      if ("requestIdleCallback" in window)
        window.requestIdleCallback(loadForms, { timeout: 2500 });
      else setTimeout(loadForms, 600);
    };

    if (document.readyState === "complete") idleForms();
    else window.addEventListener("load", idleForms);
  }

  if (!reduceMotion) {
    var rotors = $$(".atmos-rotor");
    var twinkles = $$(".atmos-twinkle");
    var pulseDot = document.querySelector(".status i");
    var periods = [9, 11, 13],
      phases = [0, 4, 8];
    var t0Sky = performance.now(),
      tick = 0;

    var skyTick = function () {
      if (document.hidden) return;

      var t = (performance.now() - t0Sky) / 1000;

      if (tick % 4 === 0) {
        skyAngle = ((t / 10800) * 2 * Math.PI) % (2 * Math.PI);
        if (depth.x || depth.y) applyDepth();
        var angle = ((t / 10800) * 360).toFixed(3) + "deg";
        rotors.forEach(function (r) {
          r.style.setProperty("--sky-angle", angle);
        });
      }

      twinkles.forEach(function (el, i) {
        var k = Math.cos((2 * Math.PI * (t + phases[i % 3])) / periods[i % 3]);
        el.style.opacity = (0.675 + 0.325 * k).toFixed(3);
      });

      if (pulseDot && tick % 20 === 4) {
        pulseDot.classList.remove("is-pulsing");
        void pulseDot.offsetWidth;
        pulseDot.classList.add("is-pulsing");
      }

      tick++;
    };

    skyTick();
    setInterval(skyTick, 250);
  }

  var systemDark = window.matchMedia("(prefers-color-scheme: dark)");
  var themeMetas = $$('meta[name="theme-color"]');

  var applyThemeMeta = function () {
    var forced = root.dataset.theme;
    themeMetas.forEach(function (m) {
      var mediaDark = /dark/.test(m.media || "");
      var dark = forced ? forced === "dark" : mediaDark;
      m.content = dark ? "#0f1314" : "#f7f7f4";
    });
  };

  var setTheme = function (next) {
    if (!reduceMotion) {
      root.classList.add("theme-switching");
      clearTimeout(setTheme.t);
      setTheme.t = setTimeout(function () {
        root.classList.remove("theme-switching");
      }, 350);
    }

    var system = systemDark.matches ? "dark" : "light";

    try {
      if (next === system) localStorage.removeItem("theme");
      else localStorage.setItem("theme", next);
    } catch (e) { }

    if (next === system) delete root.dataset.theme;
    else root.dataset.theme = next;

    applyThemeMeta();
    document.dispatchEvent(
      new CustomEvent("themechange", { detail: { dark: next === "dark" } }),
    );
  };

  $$("[data-theme-toggle]").forEach(function (b) {
    b.addEventListener("click", function () {
      setTheme(isDark() ? "light" : "dark");
    });
  });

  systemDark.addEventListener("change", function () {
    if (!root.dataset.theme)
      document.dispatchEvent(
        new CustomEvent("themechange", {
          detail: { dark: systemDark.matches },
        }),
      );
  });

  document.addEventListener("visibilitychange", function () {
    root.classList.toggle("is-hidden", document.hidden);
  });
})();