/*
 * Palet perintah (GSM v1.4). Dimuat terpisah oleh main.js hanya saat pertama kali dibutuhkan
 * ("/", Ctrl/⌘+K, atau tombol "Jump to a section"), sehingga tidak membebani pemuatan awal.
 */
export function initPalette(palette, opts) {
  var scrollBehavior = opts.scrollBehavior;
  var copyText = opts.copyText;
  var input = palette.querySelector('.palette-input');
  var options = Array.prototype.slice.call(palette.querySelectorAll('.palette-item'));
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

  return { open: open };
}
