/* Dissolvenza dei blocchi per i browser senza animazioni legate allo scroll
   (gli altri la fanno in CSS, vedi blocks.css). */
(function () {
  "use strict";
  if (window.CSS && CSS.supports && CSS.supports("animation-timeline: view()")) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var blocks = Array.prototype.map.call(document.querySelectorAll(".block"), function (el) {
    var cs = getComputedStyle(el);
    var pct = function (name) { return parseFloat(cs.getPropertyValue(name)) / 100; };
    return {
      el: el,
      content: el.querySelector(".block-content"),
      inA: pct("--fade-in-start"), inB: pct("--fade-in-end"),
      outA: pct("--fade-out-start"), outB: pct("--fade-out-end"),
      last: null
    };
  });
  var ticking = false;

  function clamp(v) { return Math.max(0, Math.min(1, v)); }

  function update() {
    ticking = false;
    var vh = window.innerHeight;
    blocks.forEach(function (b) {
      var r = b.el.getBoundingClientRect();
      var len = Math.min(vh, r.height);
      var entry = (vh - r.top) / len;
      var exit = (len - r.bottom) / len;
      var o = exit > b.outA
        ? 1 - clamp((exit - b.outA) / (b.outB - b.outA))
        : clamp((entry - b.inA) / (b.inB - b.inA));
      o = Math.round(o * 1000) / 1000;
      if (o !== b.last) b.content.style.opacity = b.last = o;
    });
  }

  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();
