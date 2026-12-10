// Runs inline in <head> (BaseLayout, through ?raw), before the first paint,
// so it stays small and plain:
// - marks that scripts run (html.js), which the reveal styles key on;
// - applies a saved theme choice, so the page never flashes the other one;
// - loads the Inter stylesheet without blocking the render (its URL comes
//   from this script's data-font; <noscript> in the layout covers no-JS).
(function () {
  var root = document.documentElement;
  root.classList.add("js");

  try {
    var t = localStorage.getItem("theme");
    if (t === "light" || t === "dark") {
      root.dataset.theme = t;
      document
        .querySelectorAll('meta[name="theme-color"]')
        .forEach(function (m) {
          m.content = t === "dark" ? "#0f1314" : "#f7f7f4";
        });
    }
  } catch (e) {}

  var me = document.currentScript;
  var href = me && me.dataset.font;
  if (href) {
    var link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    link.media = "print";
    link.onload = function () {
      link.media = "all";
    };
    me.after(link);
  }
})();
