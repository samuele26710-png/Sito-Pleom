/* Su telefono ruotato Safari deve disegnare anche nelle zone della tacca.
   In verticale resta il viewport originale, incluso il maximum-scale
   eventualmente aggiunto da main.js. Prima del layout, e solo a rotazione. */
(function () {
  var viewport = document.querySelector('meta[name="viewport"]');
  if (!viewport) return;
  var phone = Math.min(screen.width, screen.height) < 600 &&
    Math.max(screen.width, screen.height) <= 1000;
  if (!phone) return;
  var landscape = window.matchMedia("(orientation: landscape) and (pointer: coarse)");
  function update() {
    var base = viewport.content.replace(/,\s*viewport-fit\s*=\s*cover\b/gi, "");
    var value = base + (landscape.matches ? ", viewport-fit=cover" : "");
    if (viewport.content !== value) viewport.content = value;
    document.documentElement.classList.toggle("landscape-cover", landscape.matches);
  }
  update();
  if (landscape.addEventListener) landscape.addEventListener("change", update);
  else landscape.addListener(update);
  window.addEventListener("pageshow", update);
})();
