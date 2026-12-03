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

  var mainEl = document.querySelector(".main");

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

  var skyEl = document.querySelector(".atmos");

  if (skyEl) {
    var loadSky = function () {
      import("./sky/index.js").then(function (m) {
        m.initSky(skyEl, isDark);
      });
    };

    var idleSky = function () {
      if ("requestIdleCallback" in window)
        window.requestIdleCallback(loadSky, { timeout: 2000 });
      else setTimeout(loadSky, 400);
    };

    if (document.readyState === "complete") idleSky();
    else window.addEventListener("load", idleSky);
  }

  var pulseDot = document.querySelector(".status i");

  if (pulseDot && !reduceMotion) {
    setInterval(function () {
      if (document.hidden) return;

      pulseDot.classList.remove("is-pulsing");
      void pulseDot.offsetWidth;
      pulseDot.classList.add("is-pulsing");
    }, 5000);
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