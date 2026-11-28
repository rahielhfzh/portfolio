/* Portfolio interactions — vanilla JS, tanpa dependency. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Cursor spotlight (hanya perangkat dengan mouse) ---------- */
  var spotlight = document.querySelector('.spotlight');
  var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (spotlight && canHover) {
    var frame = null;
    window.addEventListener('pointermove', function (e) {
      if (frame) return;
      frame = window.requestAnimationFrame(function () {
        spotlight.style.setProperty('--x', e.clientX + 'px');
        spotlight.style.setProperty('--y', e.clientY + 'px');
        frame = null;
      });
    }, { passive: true });
  } else if (spotlight) {
    spotlight.style.display = 'none';
  }

  /* ---------- Active section indicator ---------- */
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-link'));
  var sections = links
    .map(function (link) { return document.querySelector(link.getAttribute('href')); })
    .filter(Boolean);

  var navList = document.querySelector('.nav ul');
  var activeId = null;

  function setActive(id) {
    if (id === activeId) return;
    activeId = id;
    links.forEach(function (link) {
      var isActive = link.getAttribute('href') === '#' + id;
      link.classList.toggle('active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'location');
        // Bar navigasi mobile: geser horizontal agar tautan aktif selalu terlihat
        if (navList && navList.scrollWidth > navList.clientWidth) {
          navList.scrollTo({ left: link.parentNode.offsetLeft - 16, behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  function updateActive() {
    if (!sections.length) return;
    var marker = window.innerHeight * 0.35;
    var current = sections[0].id;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= marker) current = section.id;
    });
    // Di dasar halaman, aktifkan section terakhir (Contact biasanya terlalu pendek untuk mencapai marker)
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    if (atBottom) current = sections[sections.length - 1].id;
    setActive(current);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { updateActive(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', updateActive);
  updateActive();

  /* ---------- Smooth scroll + update URL hash ---------- */
  document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
    anchor.addEventListener('click', function (e) {
      var id = anchor.getAttribute('href');
      if (id.length < 2) return;
      var target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      if (history.pushState) history.pushState(null, '', id);
      // Pindahkan fokus untuk pengguna keyboard/screen reader
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    });
  });

  /* ---------- Tahun di footer ---------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
