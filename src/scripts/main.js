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

  /* ---------- 9. Jeda animasi saat tab tidak terlihat ---------- */
  document.addEventListener('visibilitychange', function () {
    root.classList.toggle('is-hidden', document.hidden);
  });
})();
