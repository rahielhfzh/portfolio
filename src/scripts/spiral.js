/*
 * Galaksi spiral di sekitar Contact (GSM v1.6). Dimuat terpisah oleh main.js hanya saat pembaca
 * mendekati Contact, sehingga tidak membebani pemuatan awal.
 *
 * Efisiensi gambar: partikel dikelompokkan per warna × 8 tingkat opasitas, sehingga setiap frame
 * hanya mengganti fillStyle 16 kali (bukan sekali per partikel), tanpa membuat string baru per frame.
 * Digambar ±30 fps, hanya saat terlihat dan tab aktif.
 */
export function initSpiral(zone, contactSec, opts) {
  var spiral = zone.querySelector('.contact-spiral');
  var sctx = spiral.getContext('2d');
  var desktopMQ = opts.desktopMQ, getLayout = opts.getLayout, isDark = opts.isDark;
  var groups = [], sw = 0, sh = 0, scx = 0, scy = 0, sR = 0, sDesk = false;
  var sVisible = false, sRaf = 0, sLast = 0, sStart = performance.now();
  var TILT = 0.42, ROT = -20 * Math.PI / 180, cosR = Math.cos(ROT), sinR = Math.sin(ROT);
  var HALF = Math.abs(sinR) + TILT * Math.abs(cosR); // setengah tinggi spiral ≈ 0.74 × radius
  var LEVELS = 8;
  var lastKey = '';

  function setup() {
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
    var layout = getLayout();
    scx = sDesk && layout.ar && layout.ml ? (layout.ar + layout.ml) / 2 : sw / 2;

    var n = sDesk ? 1300 : 560;
    var r0 = sR * 0.06;
    var maxA = 0.54;
    groups = [];
    for (var c = 0; c < 2; c++) for (var l = 0; l < LEVELS; l++) {
      groups.push({
        style: (c ? 'rgba(176, 214, 204, ' : 'rgba(236, 233, 226, ') + (((l + 0.5) / LEVELS) * maxA).toFixed(3) + ')',
        r: [], th: [], w: [], s: [],
      });
    }
    for (var i = 0; i < n; i++) {
      var u = Math.random();
      var r = r0 + (sR - r0) * Math.pow(u, 0.8);
      var th = (i % 2) * Math.PI + Math.log(r / r0) / 0.32 + (Math.random() - 0.5) * (0.35 + 0.5 * u);
      var a = (0.16 + Math.random() * 0.38) * (1 - 0.55 * u);
      var level = Math.min(LEVELS - 1, Math.floor((a / maxA) * LEVELS));
      var g = groups[(r < sR * 0.22 ? LEVELS : 0) + level];
      g.r.push(r); g.th.push(th);
      g.w.push(0.05 * Math.sqrt(sR / (r + sR * 0.1))); // rotasi diferensial: dalam lebih cepat
      g.s.push(0.5 + Math.random() * 0.9);
    }
  }

  function draw(now) {
    sRaf = 0;
    if (!sVisible || document.hidden) return;
    if (now - sLast >= 33) {
      sLast = now;
      var t = (now - sStart) / 1000;
      sctx.clearRect(0, 0, sw, sh);
      if (sDesk) { // inti bercahaya hanya di desktop (berada di kolom kosong tengah)
        var grad = sctx.createRadialGradient(scx, scy, 0, scx, scy, sR * 0.22);
        grad.addColorStop(0, 'rgba(236, 233, 226, 0.035)');
        grad.addColorStop(1, 'rgba(236, 233, 226, 0)');
        sctx.fillStyle = grad;
        sctx.fillRect(scx - sR, scy - sR, sR * 2, sR * 2);
      }
      for (var gi = 0; gi < groups.length; gi++) {
        var g = groups[gi];
        if (!g.r.length) continue;
        sctx.fillStyle = g.style;
        for (var i = 0; i < g.r.length; i++) {
          var ang = g.th[i] + t * g.w[i];
          var x = g.r[i] * Math.cos(ang), y = g.r[i] * Math.sin(ang) * TILT;
          sctx.fillRect(scx + x * cosR - y * sinR, scy + x * sinR + y * cosR, g.s[i], g.s[i]);
        }
      }
    }
    sRaf = window.requestAnimationFrame(draw);
  }
  function start() { if (sVisible && !sRaf) sRaf = window.requestAnimationFrame(draw); }

  setup();
  // Ukur ulang setiap kali tinggi halaman atau lebar layar berubah (resize, Show more, arsip)
  if ('ResizeObserver' in window) new ResizeObserver(function () { setup(); }).observe(document.body);
  window.addEventListener('resize', setup);
  var inView = false;
  var refresh = function () {
    sVisible = inView && isDark();
    if (!sVisible) sctx.clearRect(0, 0, sw, sh);
    start();
  };
  new IntersectionObserver(function (entries) {
    inView = entries[0].isIntersecting;
    refresh();
  }).observe(zone);
  document.addEventListener('themechange', refresh);
  document.addEventListener('visibilitychange', start);
}
