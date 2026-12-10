(function () {
  "use strict";

  var root = document.documentElement;

  var $$ = function (sel, ctx) {
    return Array.prototype.slice.call((ctx || document).querySelectorAll(sel));
  };

  // Visitors who ask for reduced motion get jumps instead of glides, no
  // flights or count-ups, and an instant theme switch (the CSS side lives in
  // global.css). Read when used, so a change in the settings applies at once.
  var calmMQ = window.matchMedia("(prefers-reduced-motion: reduce)");

  var calm = function () {
    return calmMQ.matches;
  };

  var scrollBehavior = calm() ? "auto" : "smooth";
  if (calmMQ.addEventListener)
    calmMQ.addEventListener("change", function () {
      scrollBehavior = calm() ? "auto" : "smooth";
    });

  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach(function (el) {
      el.classList.add("is-in");
    });
    $$(".tally").forEach(function (el) {
      el.classList.add("is-done");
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

  {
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

  // Impact figures count up once, the first time they come into view.
  var countUp = function (el) {
    var run = el.querySelector(".tally-run");
    var m = /^(\D*)([\d.,]*\d)(.*)$/.exec(el.dataset.count || "");
    if (!m || !run) {
      el.classList.add("is-done");
      return;
    }

    var digits = m[2];
    var target = parseFloat(digits.replace(/,/g, ""));
    var decimals = (digits.split(".")[1] || "").length;

    var format = new Intl.NumberFormat("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
      useGrouping: digits.indexOf(",") > -1,
    });

    if (calm()) {
      el.classList.add("is-done");
      return;
    }

    var start = performance.now();

    var step = function (now) {
      var k = Math.min((now - start) / 1400, 1);
      var eased = 1 - Math.pow(1 - k, 3);
      run.textContent = m[1] + format.format(target * eased) + m[3];
      if (k < 1) window.requestAnimationFrame(step);
      else el.classList.add("is-done");
    };

    window.requestAnimationFrame(step);
  };

  var counters = $$(".tally[data-count]");
  if (counters.length) {
    var countObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;

          countObserver.unobserve(e.target);
          countUp(e.target);
        });
      },
      { threshold: 0.6 },
    );
    counters.forEach(function (el) {
      countObserver.observe(el);
    });
  }

  var sideLinks = $$(".nav a[data-section]");
  var barEl = document.querySelector(".bar");
  var ticking = false;

  // Section geometry is read once per layout change, not per scrolled frame:
  // reading offsetTop between style writes forced a reflow for every link on
  // every frame of a scroll.
  var geo = null;
  var lastP = [];
  var lastPage = "";

  function measureProgress() {
    var doc = document.documentElement;
    geo = {
      max: doc.scrollHeight - window.innerHeight,
      height: doc.scrollHeight,
      secs: sideLinks.map(function (a) {
        var sec = document.getElementById(a.dataset.section);
        return sec
          ? { top: sec.offsetTop, h: Math.max(sec.offsetHeight, 1) }
          : null;
      }),
    };
  }

  function updateProgress() {
    ticking = false;
    if (!geo) measureProgress();

    var y = window.scrollY;
    var reading = y + window.innerHeight * 0.45;

    // Reads above, writes below; unchanged values are not written again.
    sideLinks.forEach(function (a, i) {
      var sec = geo.secs[i];
      if (!sec) return;

      var p = Math.min(Math.max((reading - sec.top) / sec.h, 0), 1).toFixed(3);
      if (p !== lastP[i]) {
        lastP[i] = p;
        a.style.setProperty("--p", p);
      }
    });

    var page = (geo.max > 0 ? Math.min(y / geo.max, 1) : 0).toFixed(3);
    if (barEl && page !== lastPage) {
      lastPage = page;
      barEl.style.setProperty("--page", page);
    }

    if (sections.length && window.innerHeight + y >= geo.height - 2)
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

  var remeasure = function () {
    measureProgress();
    updateProgress();
  };

  if ("ResizeObserver" in window)
    new ResizeObserver(remeasure).observe(document.body);
  window.addEventListener("resize", remeasure);
  remeasure();

  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var frame = 0;
    var last = null;

    var spot = function (target, ev) {
      var r = target.getBoundingClientRect();
      target.style.setProperty("--mx", ev.clientX - r.left + "px");
      target.style.setProperty("--my", ev.clientY - r.top + "px");
    };

    document.addEventListener(
      "pointermove",
      function (ev) {
        var target =
          ev.target.closest &&
          ev.target.closest(".entry, .skill, .cert-teaser, .cert-frame");
        if (!target) {
          last = null;
          return;
        }

        // Entering a card: place the light under the cursor at once, so it
        // fades in where the cursor is instead of sliding over from the last spot.
        if (target !== last) {
          last = target;
          spot(target, ev);
          return;
        }

        if (frame) return;

        frame = window.requestAnimationFrame(function () {
          frame = 0;
          spot(target, ev);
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

  function copyText(text, button) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () {
          announce("Email address copied");
          if (button) {
            button.classList.add("is-copied");
            clearTimeout(button.copiedT);
            button.copiedT = setTimeout(function () {
              button.classList.remove("is-copied");
            }, 1600);
          }
        },
        function () {
          announce(text);
        },
      );
    } else {
      announce(text);
    }
  }

  // At sunrise, copying the address sends a paper plane off the button.
  var PLANE =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">' +
    '<path d="M2.5 11 21.5 3l-6 18-3.6-7.2Z" fill="currentColor" fill-opacity=".18"/>' +
    '<path d="M11.9 13.8 21.5 3"/></svg>';

  // At midnight a shooting star leaves the button on a curve and bursts into
  // three sparks where it fades.
  var launchStar = function (button) {
    var box = button.getBoundingClientRect();
    var x0 = box.right - 8;
    var y0 = box.top - 4;
    var star = document.createElement("span");
    star.className = "star-fly";
    star.setAttribute("aria-hidden", "true");
    star.style.left = x0 + "px";
    star.style.top = y0 + "px";
    document.body.appendChild(star);

    var done = function () {
      star.remove();
    };

    star
      .animate(
        [
          {
            transform: "translate(0, 0) rotate(-20deg) scale(0.5)",
            opacity: 0,
          },
          {
            transform: "translate(50px, -40px) rotate(-30deg) scale(1)",
            opacity: 1,
            offset: 0.2,
          },
          {
            transform: "translate(170px, -80px) rotate(-12deg) scale(1)",
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: "translate(270px, -140px) rotate(-34deg) scale(0.9)",
            opacity: 1,
          },
        ],
        { duration: 1500, easing: "cubic-bezier(0.3, 0.6, 0.4, 1)" },
      )
      .finished.then(function () {
        done();
        [-40, 30, 110].forEach(function (deg) {
          var spark = document.createElement("span");
          spark.className = "star-spark";
          spark.setAttribute("aria-hidden", "true");
          spark.style.left = x0 + 270 + "px";
          spark.style.top = y0 - 140 + "px";
          document.body.appendChild(spark);

          var a = (deg * Math.PI) / 180;
          spark
            .animate(
              [
                { transform: "translate(0, 0) scale(1)", opacity: 1 },
                {
                  transform:
                    "translate(" +
                    Math.cos(a) * 26 +
                    "px, " +
                    Math.sin(a) * 26 +
                    "px) scale(0.3)",
                  opacity: 0,
                },
              ],
              { duration: 520, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
            )
            .finished.then(
              function () {
                spark.remove();
              },
              function () {
                spark.remove();
              },
            );
        });
      }, done);
  };

  var launchPlane = function (button) {
    if (!document.body.animate || calm()) return;

    if (isDark()) {
      launchStar(button);
      return;
    }

    var box = button.getBoundingClientRect();
    var plane = document.createElement("span");
    plane.className = "plane-fly";
    plane.setAttribute("aria-hidden", "true");
    plane.innerHTML = PLANE;
    plane.style.left = box.right - 10 + "px";
    plane.style.top = box.top - 6 + "px";
    document.body.appendChild(plane);

    plane
      .animate(
        [
          { transform: "translate(0, 0) rotate(0deg) scale(0.6)", opacity: 0 },
          {
            transform: "translate(40px, -36px) rotate(-8deg) scale(1)",
            opacity: 1,
            offset: 0.2,
          },
          {
            transform: "translate(150px, -70px) rotate(10deg) scale(1)",
            opacity: 1,
            offset: 0.6,
          },
          {
            transform: "translate(260px, -150px) rotate(-14deg) scale(0.8)",
            opacity: 0.9,
          },
        ],
        { duration: 1500, easing: "cubic-bezier(0.3, 0.6, 0.4, 1)" },
      )
      .finished.then(
        function () {
          plane.remove();
          // The plane unravels into three petals that drift apart (520 ms),
          // the twin of the shooting star's sparks.
          [-50, 20, 100].forEach(function (deg, i) {
            var petal = document.createElement("span");
            petal.className = "plane-petal";
            petal.setAttribute("aria-hidden", "true");
            petal.style.left = box.right - 10 + 260 + 11 + "px";
            petal.style.top = box.top - 6 - 150 + 11 + "px";
            document.body.appendChild(petal);

            var a = (deg * Math.PI) / 180;
            var spin = (i - 1) * 120 + 60;
            petal
              .animate(
                [
                  {
                    transform: "translate(0, 0) rotate(0deg) scale(1)",
                    opacity: 1,
                  },
                  {
                    transform:
                      "translate(" +
                      Math.cos(a) * 26 +
                      "px, " +
                      (Math.sin(a) * 26 + 8) +
                      "px) rotate(" +
                      spin +
                      "deg) scale(0.5)",
                    opacity: 0,
                  },
                ],
                { duration: 520, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
              )
              .finished.then(
                function () {
                  petal.remove();
                },
                function () {
                  petal.remove();
                },
              );
          });
        },
        function () {
          plane.remove();
        },
      );
  };

  $$(".copy[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      copyText(b.dataset.copy, b);
      launchPlane(b);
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
    ".tag, .btn, .link, .copy, .more-toggle, .palette-open, .tech-bar-clear, .ttl a, .entry, .skill, [data-theme-toggle]";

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
      // A pressed button glows from where it was pressed (any pointer).
      var btn = ev.target.closest && ev.target.closest(".btn");
      if (btn) {
        var r = btn.getBoundingClientRect();
        btn.style.setProperty("--px", ev.clientX - r.left + "px");
        btn.style.setProperty("--py", ev.clientY - r.top + "px");
      }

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

  if (pulseDot) {
    [200, 2600].forEach(function (at) {
      setTimeout(function () {
        pulseDot.classList.remove("is-pulsing");
        void pulseDot.offsetWidth;
        pulseDot.classList.add("is-pulsing");
      }, at);
    });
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

  var setTheme = function (next, instant) {
    if (!instant) {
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
    } catch (e) {}

    if (next === system) delete root.dataset.theme;
    else root.dataset.theme = next;

    applyThemeMeta();
    document.dispatchEvent(
      new CustomEvent("themechange", {
        detail: { dark: next === "dark", instant: !!instant },
      }),
    );
  };

  var switching = false;
  var wakeToggle = null;

  var switchTheme = function (button) {
    if (switching) return;

    var next = isDark() ? "light" : "dark";
    if (!document.startViewTransition || document.hidden || calm()) {
      setTheme(next);
      return;
    }

    switching = true;

    var icon = button.querySelector(".icon") || button;
    var box = icon.getBoundingClientRect();
    var x = box.left + box.width / 2;
    var y = box.top + box.height / 2;

    var radius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    );

    document.dispatchEvent(new CustomEvent("themeleave"));

    setTimeout(function () {
      root.classList.add("theme-instant");

      var done = function () {
        root.classList.remove("theme-instant");
        switching = false;
      };

      var vt;
      try {
        vt = document.startViewTransition(function () {
          setTheme(next, true);
        });
      } catch (e) {
        setTheme(next, true);
        done();
        return;
      }

      vt.ready
        .then(function () {
          root.animate(
            {
              clipPath: [
                "circle(0px at " + x + "px " + y + "px)",
                "circle(" + radius + "px at " + x + "px " + y + "px)",
              ],
            },
            {
              duration: 850,
              easing: "cubic-bezier(0.65, 0, 0.35, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(function () {});

      vt.finished.then(done, done);
    }, 320);
  };

  $$("[data-theme-toggle]").forEach(function (b) {
    var preload = function () {
      document.dispatchEvent(
        new CustomEvent("themepreload", { detail: { dark: !isDark() } }),
      );
    };

    // Hovering or focusing the toggle lets the sky start to set (a hint of
    // what the button does); leaving or blurring it brings the sky back.
    var preview = function (on) {
      document.dispatchEvent(
        new CustomEvent("themepreview", { detail: { on: on } }),
      );
    };

    b.addEventListener("pointerenter", function (ev) {
      preload();
      if (ev.pointerType !== "touch") preview(true);
    });
    b.addEventListener("pointerleave", function (ev) {
      if (ev.pointerType !== "touch") preview(false);
    });
    b.addEventListener("focus", function () {
      preload();
      if (b.matches(":focus-visible")) preview(true);
    });
    b.addEventListener("blur", function () {
      preview(false);
    });

    b.addEventListener("click", function () {
      // The other theme coming in: its resident on this toggle wakes up
      // (critters.js).
      wakeToggle = b;
      switchTheme(b);
    });
  });

  // The page's residents (critters.js): Midnight's monsters or Sunrise's
  // animals, loaded after the page and swapped, listeners and all, when the
  // theme changes.
  var critters = null;

  var syncCritters = function () {
    if (!critters) critters = import("./critters.js");
    var w = wakeToggle;
    var dark = isDark();
    wakeToggle = null;
    critters.then(function (m) {
      if (isDark() === dark) m.start({ calm: calm, wake: w, day: !dark });
    });
  };

  document.addEventListener("themechange", syncCritters);

  if (document.readyState === "complete") setTimeout(syncCritters, 600);
  else
    window.addEventListener("load", function () {
      setTimeout(syncCritters, 600);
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
