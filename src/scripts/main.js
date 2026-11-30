/*
 * Interaksi halaman (GSM v1.4). Vanilla JS, tanpa dependency.
 * 1. Section aktif: navigasi samping, bar section, dan <html data-section> (cahaya Atmosphere).
 * 2. Reveal: entri, baris skill, dan arsip muncul saat pertama kali masuk layar.
 * 3. Progres membaca: garis di navigasi samping (per section) dan bar section (seluruh halaman).
 * 4. Konstelasi karier: bintang entri yang sedang dibaca menyala; klik bintang untuk lompat.
 * 5. Sorotan kursor di entri dan baris skill (desktop).
 * 6. Sorotan teknologi: tekan tag untuk menyorot semua entri dan skill yang memakainya.
 * 7. Salin email dan notifikasi singkat.
 * 8. Palet perintah: "/" atau Ctrl/⌘+K.
 * 9. Animasi berulang berhenti saat tab tidak terlihat.
 * 10. Padanan sentuh: sorotan entri yang sedang dibaca, umpan balik saat ditekan,
 *     dan konstelasi versi ponsel di garis progres bar section.
 * 11. Observatory+ (GSM v1.6): peredam galaksi per kolom, senter kursor, bintang jatuh,
 *     intro konstelasi nama, peta keahlian, dan galaksi spiral di sekitar Contact.
 */
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };
  var scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  if (!('IntersectionObserver' in window)) {
    // Browser sangat lama: tampilkan semua konten tanpa efek
    $$('.reveal').forEach(function (el) { el.classList.add('is-in'); });
    return;
  }

  /* ---------- 1. Section aktif ---------- */
  var links = $$('[data-section]');
  var bar = document.querySelector('.bar nav');
  var ids = [];
  links.forEach(function (a) {
    if (ids.indexOf(a.dataset.section) < 0) ids.push(a.dataset.section);
  });
  var sections = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var activeId = null;

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    root.dataset.section = id;
    links.forEach(function (a) {
      var on = a.dataset.section === id;
      a.setAttribute('aria-current', on ? 'true' : 'false');
      if (on && bar && a.parentElement === bar && bar.scrollWidth > bar.clientWidth) {
        bar.scrollTo({ left: a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2, behavior: scrollBehavior });
      }
    });
  }

  if (sections.length) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (s) { sectionObserver.observe(s); });
    setActive(sections[0].id);
  }

  /* ---------- 2. Reveal saat scroll ---------- */
  // Elemen .reveal (diberi di markup) tersembunyi sejak frame pertama selama html.js aktif.
  // Jika script ini tidak jalan sampai sini (tanpa .reveal-ready), CSS menampilkannya otomatis setelah 3 detik.
  var items = $$('.reveal');
  root.classList.add('reveal-ready');
  if (reduceMotion) {
    items.forEach(function (el) { el.classList.add('is-in'); });
  } else {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
        e.target.style.setProperty('--d', Math.min(i * 40, 240) + 'ms');
        e.target.classList.add('is-in');
        revealObserver.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { revealObserver.observe(el); });
  }

  /* ---------- 3. Progres membaca ---------- */
  var sideLinks = $$('.nav a[data-section]');
  var barEl = document.querySelector('.bar');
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
      a.style.setProperty('--p', Math.min(Math.max(p, 0), 1).toFixed(3));
    });
    var max = doc.scrollHeight - window.innerHeight;
    if (barEl) barEl.style.setProperty('--page', (max > 0 ? Math.min(y / max, 1) : 0).toFixed(3));
    // Contact pendek: di dasar halaman, tandai section terakhir
    if (sections.length && window.innerHeight + y >= doc.scrollHeight - 2) setActive(sections[sections.length - 1].id);
  }
  window.addEventListener('scroll', function () {
    if (!ticking) { ticking = true; window.requestAnimationFrame(updateProgress); }
  }, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  /* ---------- 4. Konstelasi karier ---------- */
  var nodes = $$('.constellation-node[data-target]');
  if (nodes.length) {
    var byTarget = {};
    nodes.forEach(function (n) {
      byTarget[n.dataset.target] = n;
      n.addEventListener('click', function () {
        var el = document.getElementById(n.dataset.target);
        if (el) el.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
      });
    });
    // Versi ponsel: titik di sepanjang garis progres bar section (lihat placeDots)
    var barNode = document.querySelector('.bar');
    var strip = null;
    if (barNode) {
      strip = document.createElement('div');
      strip.className = 'bar-stars';
      strip.setAttribute('aria-hidden', 'true');
      nodes.forEach(function (n) {
        var d = document.createElement('i');
        d.dataset.target = n.dataset.target;
        if (n.classList.contains('is-current')) d.className = 'is-current';
        n._dot = d;
        strip.appendChild(d);
      });
      barNode.appendChild(strip);
    }
    // Titik diletakkan pada posisi progres halaman saat entrinya mencapai garis baca (45% layar),
    // sehingga garis progres tepat menyentuh titik ketika entri itu mulai dibaca.
    var placeDots = function () {
      if (!strip) return;
      var max = document.documentElement.scrollHeight - window.innerHeight;
      nodes.forEach(function (n) {
        var el = document.getElementById(n.dataset.target);
        if (!el || !n._dot) return;
        var at = el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.45;
        n._dot.style.setProperty('--x', (max > 0 ? Math.min(Math.max(at / max, 0), 1) : 0).toFixed(4));
      });
    };
    placeDots();
    window.addEventListener('resize', placeDots);
    window.addEventListener('load', placeDots);
    document.addEventListener('click', function (ev) {
      if (ev.target.closest && ev.target.closest('.more-toggle, .archive summary')) window.requestAnimationFrame(placeDots);
    });

    var nodeObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var n = byTarget[e.target.id];
        if (!n) return;
        n.classList.toggle('is-active', e.isIntersecting);
        if (n._dot) n._dot.classList.toggle('is-active', e.isIntersecting);
      });
    }, { rootMargin: '-45% 0px -54% 0px' }); // pita tipis: satu entri pada satu waktu
    Object.keys(byTarget).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) nodeObserver.observe(el);
    });
  }

  /* ---------- 5. Sorotan kursor (desktop) ---------- */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !reduceMotion) {
    var frame = 0;
    document.addEventListener('pointermove', function (ev) {
      var target = ev.target.closest && ev.target.closest('.entry, .skill');
      if (!target || frame) return;
      frame = window.requestAnimationFrame(function () {
        frame = 0;
        var r = target.getBoundingClientRect();
        target.style.setProperty('--mx', (ev.clientX - r.left) + 'px');
        target.style.setProperty('--my', (ev.clientY - r.top) + 'px');
      });
    }, { passive: true });
  }

  /* ---------- 6. Sorotan teknologi ---------- */
  var techBar = document.querySelector('.tech-bar');
  var techText = techBar && techBar.querySelector('.tech-bar-text');
  var toast = document.querySelector('.toast');
  var activeTech = null;

  function announce(msg) {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('is-on');
    clearTimeout(announce.t);
    announce.t = setTimeout(function () { toast.classList.remove('is-on'); }, 2200);
  }

  function clearTech() {
    activeTech = null;
    delete root.dataset.tech;
    $$('.is-match').forEach(function (el) { el.classList.remove('is-match'); });
    $$('.is-hit').forEach(function (el) { el.classList.remove('is-hit'); });
    $$('.tag[aria-pressed="true"]').forEach(function (t) { t.setAttribute('aria-pressed', 'false'); });
    if (techBar) techBar.hidden = true;
    removeSkillMap();
  }

  function setTech(key, label) {
    clearTech();
    activeTech = key;
    root.dataset.tech = key;
    $$('[data-tech="' + key + '"]').forEach(function (el) {
      el.classList.add('is-hit');
      if (el.classList.contains('tag')) el.setAttribute('aria-pressed', 'true');
      var box = el.closest('.entry, .skill');
      if (box) box.classList.add('is-match');
    });
    var count = $$('.entry.is-match').length;
    if (techBar) techBar.hidden = false; // tampilkan dulu agar perubahan teks diumumkan pembaca layar
    if (techText) {
      techText.textContent = count + (count === 1 ? ' entry' : ' entries') + ' using ';
      var b = document.createElement('b');
      b.textContent = label;
      techText.appendChild(b);
    }
    drawSkillMap();
  }

  document.addEventListener('click', function (ev) {
    var tag = ev.target.closest && ev.target.closest('.tag');
    if (!tag) return;
    if (activeTech === tag.dataset.tech) clearTech();
    else setTech(tag.dataset.tech, tag.textContent.trim());
  });
  if (techBar) techBar.querySelector('.tech-bar-clear').addEventListener('click', clearTech);

  /* ---------- 7. Salin email ---------- */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { announce('Email address copied'); },
        function () { announce(text); }
      );
    } else {
      announce(text);
    }
  }
  $$('.copy[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () { copyText(b.dataset.copy); });
  });

  /* ---------- 8. Palet perintah ---------- */
  var palette = document.querySelector('.palette');
  if (palette && typeof palette.showModal === 'function') {
    var input = palette.querySelector('.palette-input');
    var options = $$('.palette-item', palette);
    var empty = palette.querySelector('.palette-empty');
    var opener = null;
    var current = 0;

    var visible = function () { return options.filter(function (o) { return !o.hidden; }); };
    var select = function (i) {
      var list = visible();
      options.forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
      if (!list.length) { input.removeAttribute('aria-activedescendant'); return; }
      current = (i + list.length) % list.length;
      var o = list[current];
      o.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', o.id);
      o.scrollIntoView({ block: 'nearest' });
    };
    var filter = function () {
      var q = input.value.trim().toLowerCase();
      options.forEach(function (o) { o.hidden = q !== '' && o.textContent.toLowerCase().indexOf(q) < 0; });
      empty.hidden = visible().length > 0;
      select(0);
    };
    var open = function () {
      if (palette.open) return;
      opener = document.activeElement;
      input.value = '';
      filter();
      palette.showModal();
      input.focus();
    };
    var close = function () { if (palette.open) palette.close(); };
    var run = function (o) {
      if (!o) return;
      var action = o.dataset.action;
      var value = o.dataset.value;
      opener = null; // fokus tidak dikembalikan: pengguna berpindah tempat
      close();
      if (action === 'goto') {
        var el = document.querySelector(value);
        if (el) el.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
        if (history.replaceState) history.replaceState(null, '', value);
      } else if (action === 'open') {
        window.open(value, '_blank', 'noopener');
      } else if (action === 'mail') {
        window.location.href = value;
      } else if (action === 'copy') {
        copyText(value);
      }
    };

    palette.addEventListener('close', function () { if (opener && opener.focus) opener.focus(); });
    palette.addEventListener('click', function (ev) {
      if (ev.target === palette) { close(); return; } // klik di luar kotak
      var o = ev.target.closest('.palette-item');
      if (o) run(o);
    });
    palette.addEventListener('mousemove', function (ev) {
      var o = ev.target.closest('.palette-item');
      if (o) select(visible().indexOf(o));
    });
    input.addEventListener('input', filter);
    input.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowDown') { ev.preventDefault(); select(current + 1); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); select(current - 1); }
      else if (ev.key === 'Enter') { ev.preventDefault(); run(visible()[current]); }
    });
    $$('.palette-open').forEach(function (b) { b.addEventListener('click', open); });

    document.addEventListener('keydown', function (ev) {
      var t = ev.target;
      var typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
      if ((ev.key === 'k' || ev.key === 'K') && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); open(); }
      else if (ev.key === '/' && !typing && !ev.metaKey && !ev.ctrlKey && !ev.altKey) { ev.preventDefault(); open(); }
      else if (ev.key === 'Escape' && activeTech && !palette.open) clearTech();
    });
  } else {
    // Browser tanpa <dialog>: sembunyikan tombol pembuka palet
    $$('.palette-open').forEach(function (b) { b.hidden = true; });
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && activeTech) clearTech(); });
  }

  /* ---------- 9b. Show more: poin tambahan entri panjang ---------- */
  $$('.more-toggle').forEach(function (btn) {
    var list = document.getElementById(btn.getAttribute('aria-controls'));
    var label = btn.querySelector('.more-label');
    if (!list) return;
    var set = function (open) {
      list.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      label.textContent = open ? 'Show less' : 'Show ' + btn.dataset.count + ' more';
    };
    set(false);
    btn.hidden = false;
    btn.addEventListener('click', function () { set(list.hidden); });
  });

  /* ---------- 10. Padanan sentuh ---------- */
  // Sorotan entri yang sedang dibaca. CSS hanya menampilkannya di luar desktop-dengan-hover.
  var readObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { e.target.classList.toggle('is-reading', e.isIntersecting); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  $$('.entry, .skill').forEach(function (el) { readObserver.observe(el); });

  // Umpan balik saat disentuh (bukan mouse): menyala selama jari menekan
  var pressed = null;
  var pressables = '.tag, .btn, .link, .copy, .more-toggle, .palette-open, .tech-bar-clear, .ttl a, .entry, .skill';
  var release = function () {
    if (!pressed) return;
    var el = pressed;
    pressed = null;
    setTimeout(function () { el.classList.remove('is-pressed'); }, 120);
  };
  document.addEventListener('pointerdown', function (ev) {
    if (ev.pointerType === 'mouse') return;
    var el = ev.target.closest && ev.target.closest(pressables);
    if (!el) return;
    release();
    pressed = el;
    el.classList.add('is-pressed');
  }, { passive: true });
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true }); // terpicu saat jari mulai scroll

  /* ---------- 11. Observatory+ ---------- */
  var desktopMQ = window.matchMedia('(min-width: 1024px)');
  var isDark = function () {
    var probe = document.querySelector('.atmos-sky svg');
    return !!probe && getComputedStyle(probe).fill !== 'rgba(0, 0, 0, 0)';
  };
  var asideEl = document.querySelector('.aside');
  var mainEl = document.querySelector('.main');
  var layout = { al: 0, ar: 0, ml: 0, mr: 0 };

  // 11a. Batas kolom untuk peredam galaksi (CSS --al/--ar/--ml/--mr) dan pusat galaksi spiral
  function measureLayout() {
    if (!asideEl || !mainEl) return;
    var a = asideEl.getBoundingClientRect();
    var m = mainEl.getBoundingClientRect();
    layout = { al: a.left, ar: a.right, ml: m.left, mr: m.right };
    root.style.setProperty('--al', Math.round(a.left) + 'px');
    root.style.setProperty('--ar', Math.round(a.right) + 'px');
    root.style.setProperty('--ml', Math.round(m.left) + 'px');
    root.style.setProperty('--mr', Math.round(m.right) + 'px');
  }
  measureLayout();
  window.addEventListener('resize', measureLayout);

  // 11b. Senter: lingkaran bintang redup mengikuti kursor (desktop, pointer presisi)
  var lantern = document.querySelector('.atmos-lantern');
  if (lantern && !reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var lx = 0, ly = 0, lframe = 0;
    document.addEventListener('pointermove', function (ev) {
      if (ev.pointerType !== 'mouse') return;
      lx = ev.clientX; ly = ev.clientY;
      if (lframe) return;
      lframe = window.requestAnimationFrame(function () {
        lframe = 0;
        lantern.style.setProperty('--cx', lx + 'px');
        lantern.style.setProperty('--cy', ly + 'px');
        root.classList.add('lantern-on');
      });
    }, { passive: true });
    document.addEventListener('pointerout', function (ev) {
      if (!ev.relatedTarget) root.classList.remove('lantern-on'); // kursor keluar jendela
    });
  }

  // 11c. Bintang jatuh: sesekali, arah selalu ke kiri-bawah
  var meteor = document.querySelector('.atmos-meteor');
  if (meteor && !reduceMotion) {
    var scheduleMeteor = function () {
      var wait = desktopMQ.matches ? 15000 + Math.random() * 25000 : 25000 + Math.random() * 35000;
      setTimeout(flyMeteor, wait);
    };
    var flyMeteor = function () {
      if (!document.hidden && isDark()) {
        meteor.style.setProperty('--mx', (45 + Math.random() * 50).toFixed(1) + '%');
        meteor.style.setProperty('--my', (4 + Math.random() * 30).toFixed(1) + '%');
        meteor.classList.remove('is-flying');
        void meteor.offsetWidth; // mulai ulang animasi
        meteor.classList.add('is-flying');
      }
      scheduleMeteor();
    };
    setTimeout(flyMeteor, 6000);
  }

  // 11d. Intro: bintang berkumpul membentuk monogram "RH", lalu menyebar kembali (sekali per sesi)
  (function playIntro() {
    var atmos = document.querySelector('.atmos');
    var seen = false;
    try { seen = sessionStorage.getItem('rh-intro') === '1'; sessionStorage.setItem('rh-intro', '1'); } catch (e) { /* mode privat */ }
    if (!atmos || reduceMotion || seen || !isDark()) return;
    var cv = document.createElement('canvas');
    cv.className = 'atmos-intro';
    atmos.appendChild(cv);
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    var ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);

    // Monogram pada grid 76 × 60
    var P = { a: [0, 60], b: [0, 0], c: [22, 0], d: [30, 8], e: [30, 22], f: [22, 30], g: [0, 30], h: [14, 30], i: [32, 60],
              j: [44, 0], k: [44, 60], l: [44, 30], m: [76, 30], n: [76, 0], o: [76, 60] };
    var segs = [['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', 'g'], ['h', 'i'], ['j', 'k'], ['l', 'm'], ['n', 'o']];
    var desktop = desktopMQ.matches;
    var size = desktop ? 300 : Math.min(W * 0.6, 240);
    var sc = size / 76;
    var cx = desktop && layout.ar && layout.ml ? (layout.ar + layout.ml) / 2 : W / 2;
    var cy = H * (desktop ? 0.42 : 0.36);
    var keys = Object.keys(P);
    var nodes = {};
    keys.forEach(function (k, i) {
      nodes[k] = {
        tx: cx + (P[k][0] - 38) * sc, ty: cy + (P[k][1] - 30) * sc,
        sx: Math.random() * W, sy: Math.random() * H,
        dx: (Math.random() - 0.5) * 80, dy: (Math.random() - 0.5) * 80, d: i * 40,
      };
    });
    var ease = function (t) { return 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3); };
    var t0 = performance.now();
    var END = 3600;
    function frame(now) {
      var t = now - t0;
      ctx.clearRect(0, 0, W, H);
      var fade = t < 2500 ? 1 : 1 - ease((t - 2500) / 1000);
      var lineP = ease((t - 1100) / 800);
      // Garis
      ctx.strokeStyle = 'rgba(236, 233, 226, ' + (0.38 * fade).toFixed(3) + ')';
      ctx.lineWidth = 1;
      segs.forEach(function (sg) {
        var A = nodes[sg[0]], B = nodes[sg[1]];
        if (lineP <= 0) return;
        ctx.beginPath();
        ctx.moveTo(A.tx, A.ty);
        ctx.lineTo(A.tx + (B.tx - A.tx) * lineP, A.ty + (B.ty - A.ty) * lineP);
        ctx.stroke();
      });
      // Bintang
      keys.forEach(function (k) {
        var n = nodes[k];
        var p = ease((t - n.d) / 1300);
        var drift = t > 2500 ? ease((t - 2500) / 1000) : 0;
        var x = n.sx + (n.tx - n.sx) * p + n.dx * drift;
        var y = n.sy + (n.ty - n.sy) * p + n.dy * drift;
        var a = Math.min(1, t / 300) * fade;
        ctx.fillStyle = 'rgba(236, 233, 226, ' + (0.12 * a).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(236, 233, 226, ' + (0.9 * a).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill();
      });
      if (t < END && !document.hidden) window.requestAnimationFrame(frame);
      else cv.remove();
    }
    window.requestAnimationFrame(frame);
  })();

  // 11e. Peta keahlian: garis menghubungkan semua entri/skill yang cocok dengan sorotan teknologi
  var skillMap = null;
  function removeSkillMap() {
    if (skillMap) { skillMap.remove(); skillMap = null; }
  }
  function drawSkillMap() {
    removeSkillMap();
    if (!activeTech) return;
    var boxes = $$('.entry.is-match, .skill.is-match');
    if (boxes.length < 2) return;
    var NS = 'http://www.w3.org/2000/svg';
    var desktop = desktopMQ.matches;
    var x = desktop && mainEl ? Math.round(mainEl.getBoundingClientRect().left - 20) : 8;
    var tick = desktop ? 14 : 8;
    var ys = boxes.map(function (b) {
      var t = b.querySelector('.ttl, dt') || b;
      var r = t.getBoundingClientRect();
      return Math.round(r.top + window.scrollY + Math.min(r.height, 24) / 2);
    }).sort(function (p, q) { return p - q; });
    var svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'skill-map');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.height = document.documentElement.scrollHeight + 'px';
    var spine = document.createElementNS(NS, 'path');
    spine.setAttribute('class', 'skill-map-spine');
    spine.setAttribute('pathLength', '1');
    spine.setAttribute('d', 'M' + x + ' ' + ys[0] + ' V' + ys[ys.length - 1]);
    svg.appendChild(spine);
    ys.forEach(function (y, i) {
      var tk = document.createElementNS(NS, 'path');
      tk.setAttribute('class', 'skill-map-tick');
      tk.setAttribute('d', 'M' + x + ' ' + y + ' H' + (x + tick));
      tk.style.setProperty('--i', i);
      svg.appendChild(tk);
      var c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', 'skill-map-node');
      c.setAttribute('cx', x); c.setAttribute('cy', y); c.setAttribute('r', '3');
      c.style.setProperty('--i', i);
      svg.appendChild(c);
    });
    document.body.appendChild(svg);
    skillMap = svg;
  }
  var redrawMap = function () { if (activeTech) window.requestAnimationFrame(drawSkillMap); };
  window.addEventListener('resize', redrawMap);
  document.addEventListener('click', function (ev) {
    if (ev.target.closest && ev.target.closest('.more-toggle, .archive summary')) redrawMap();
  });

  // 11f. Galaksi spiral: berpusat di sekitar Contact, boleh meluas ke section di atasnya (memudar landai)
  var contactSec = document.getElementById('contact');
  var zone = document.querySelector('.contact-sky');
  var spiral = zone && zone.querySelector('.contact-spiral');
  if (spiral && contactSec && !reduceMotion) {
    var sctx = spiral.getContext('2d');
    var parts = [], sw = 0, sh = 0, scx = 0, scy = 0, sR = 0, sDesk = false;
    var sVisible = false, sRaf = 0, sLast = 0, sStart = performance.now();
    var TILT = 0.42, ROT = -20 * Math.PI / 180, cosR = Math.cos(ROT), sinR = Math.sin(ROT);
    // Setengah tinggi spiral setelah dimiringkan 20° ≈ 0.74 × radius
    var HALF = Math.abs(sinR) + TILT * Math.abs(cosR);
    var lastKey = '';
    var setupSpiral = function () {
      // Wadah: ±700px di atas section Contact → dasar halaman, selebar halaman
      var secTop = Math.round(contactSec.getBoundingClientRect().top + window.scrollY);
      var secH = contactSec.offsetHeight;
      var top = Math.max(secTop - 700, 0);
      var height = Math.max(document.documentElement.scrollHeight - top, 0);
      var width = document.documentElement.clientWidth;
      var key = top + 'x' + height + 'x' + width;
      if (key === lastKey) return;
      lastKey = key;
      zone.style.top = top + 'px';
      zone.style.height = height + 'px';
      zone.hidden = false;

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      sw = width; sh = height;
      spiral.width = Math.round(sw * dpr); spiral.height = Math.round(sh * dpr);
      sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sDesk = desktopMQ.matches;
      // Pusat di tengah section Contact; radius hanya dibatasi dasar halaman (bagian bawah tidak terpotong)
      scy = secTop - top + secH / 2;
      var fit = Math.max((sh - scy - 24) / HALF, 0);
      sR = Math.min(sDesk ? Math.min(330, sw * 0.24) : sw * 0.42, fit);
      scx = sDesk && layout.ar && layout.ml ? (layout.ar + layout.ml) / 2 : sw / 2;
      var n = sDesk ? 1300 : 560;
      var r0 = sR * 0.06;
      parts = [];
      for (var i = 0; i < n; i++) {
        var u = Math.random();
        var r = r0 + (sR - r0) * Math.pow(u, 0.8);
        var arm = i % 2;
        var th = arm * Math.PI + Math.log(r / r0) / 0.32 + (Math.random() - 0.5) * (0.35 + 0.5 * u);
        parts.push({
          r: r, th: th,
          w: 0.05 * Math.sqrt(sR / (r + sR * 0.1)), // rotasi diferensial: dalam lebih cepat
          s: 0.5 + Math.random() * 0.9,
          a: (0.16 + Math.random() * 0.38) * (1 - 0.55 * u),
          core: r < sR * 0.22,
        });
      }
    };
    var drawSpiral = function (now) {
      sRaf = 0;
      if (!sVisible || document.hidden) return;
      if (now - sLast >= 33) { // ±30 fps: geraknya sangat lambat
        sLast = now;
        var t = (now - sStart) / 1000;
        sctx.clearRect(0, 0, sw, sh);
        if (sDesk) { // inti bercahaya hanya di desktop (berada di kolom kosong tengah)
          var g = sctx.createRadialGradient(scx, scy, 0, scx, scy, sR * 0.22);
          g.addColorStop(0, 'rgba(236, 233, 226, 0.035)');
          g.addColorStop(1, 'rgba(236, 233, 226, 0)');
          sctx.fillStyle = g;
          sctx.fillRect(scx - sR, scy - sR, sR * 2, sR * 2);
        }
        for (var i = 0; i < parts.length; i++) {
          var p = parts[i];
          var ang = p.th + t * p.w;
          var x = p.r * Math.cos(ang), y = p.r * Math.sin(ang) * TILT;
          var px = scx + x * cosR - y * sinR, py = scy + x * sinR + y * cosR;
          sctx.fillStyle = p.core ? 'rgba(176, 214, 204, ' + p.a.toFixed(3) + ')' : 'rgba(236, 233, 226, ' + p.a.toFixed(3) + ')';
          sctx.fillRect(px, py, p.s, p.s);
        }
      }
      sRaf = window.requestAnimationFrame(drawSpiral);
    };
    var startSpiral = function () { if (sVisible && !sRaf) sRaf = window.requestAnimationFrame(drawSpiral); };
    setupSpiral();
    // Ukur ulang setiap kali tinggi halaman atau lebar layar berubah (resize, Show more, arsip)
    if ('ResizeObserver' in window) new ResizeObserver(function () { setupSpiral(); }).observe(document.body);
    window.addEventListener('resize', setupSpiral);
    window.addEventListener('load', setupSpiral);
    new IntersectionObserver(function (entries) {
      sVisible = entries[0].isIntersecting && isDark();
      if (!sVisible) sctx.clearRect(0, 0, sw, sh);
      startSpiral();
    }).observe(zone);
    document.addEventListener('visibilitychange', startSpiral);
  }

  /* ---------- 9. Jeda animasi saat tab tidak terlihat ---------- */
  document.addEventListener('visibilitychange', function () {
    root.classList.toggle('is-hidden', document.hidden);
  });
})();
