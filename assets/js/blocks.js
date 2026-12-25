/* Nuova home: navbar, etichette degli oggetti, tecnologie, dissolvenza. */
(function () {
  "use strict";

  /* ---------- Navbar: si ritira scendendo, torna risalendo ---------- */
  var body = document.body;
  var nav = document.querySelector(".nav-wrap");
  var lastY = window.scrollY;

  function updateNav() {
    var y = Math.max(0, window.scrollY);
    if (y < window.innerHeight * 0.3 || body.classList.contains("menu-open")) body.classList.remove("nav-hidden");
    else if (y > lastY + 4) body.classList.add("nav-hidden");
    else if (y < lastY - 4) body.classList.remove("nav-hidden");
    else return;
    lastY = y;
  }

  window.addEventListener("scroll", updateNav, { passive: true });
  nav.addEventListener("focusin", function () { body.classList.remove("nav-hidden"); });
  updateNav();

  /* ---------- Hero: oggetti che scorrono da destra a sinistra ----------
     Ogni oggetto ha una profondità casuale z (0 = lontano, 1 = vicino) che ne
     decide grandezza, velocità e se passa dietro o davanti al titolo. Uscito a
     sinistra rientra da destra con profondità, altezza e rotazione nuove. */
  (function () {
    var box = document.querySelector("[data-hero-objects]");
    var label = document.querySelector("[data-cursor-label]");
    if (!box || !label) return;

    var hero = box.closest(".block");
    var title = hero.querySelector("h1");
    var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var models = Array.prototype.slice.call(box.querySelectorAll(".hero-object"));
    var FRONT = 0.62; // oltre questa profondità l'oggetto è davanti al titolo
    var W = 0, H = 0, base = 0;
    var items = [], pointer = null, hot = null;
    var visible = true, raf = 0, last = 0, touchTimer = 0;

    function lerp(a, b, t) { return a + (b - a) * t; }
    function rand(a, b) { return lerp(a, b, Math.random()); }

    function measure() {
      var oldW = W, oldH = H;
      W = hero.clientWidth;
      H = hero.clientHeight;
      // lato medio di un oggetto a grandezza 1: 230px nel design 1480 x 925
      base = W > 1000 ? 230 * Math.max(0.62, Math.min(W / 1480, H / 925)) : Math.min(200, 60 + W * 0.17);
      items.forEach(function (o) {
        if (oldW) { o.x *= W / oldW; o.y *= H / oldH; }
        size(o);
      });
    }

    function size(o) {
      var side = base * lerp(0.62, 1.42, o.z);
      var k = Math.sqrt(o.ratio);
      o.w = side * k;
      o.h = side / k;
      o.r = Math.sqrt(o.w * o.w + o.h * o.h) / 2;
      o.speed = base * lerp(0.12, 0.42, o.z); // px al secondo
      o.el.style.width = o.w.toFixed(1) + "px";
      o.el.style.zIndex = o.z > FRONT ? 51 + Math.round(o.z * 40) : Math.round(o.z * 40);
    }

    // profondità: metà circa dietro e metà davanti, mai due uguali di fila
    var side = Math.random() < 0.5;
    function shuffleDepth(o) {
      side = !side;
      o.z = side ? rand(FRONT + 0.03, 1) : rand(0, FRONT - 0.05);
      o.rot = rand(-40, 40);
      size(o);
    }

    // altezza: fra alcune casuali, la più lontana dagli oggetti vicini
    function pickY(o, avoidTitle) {
      var best = -Infinity;
      var top = Math.min(110, H * 0.12);
      for (var i = 0; i < 14; i++) {
        var y = rand(top + o.h * 0.35, H - o.h * 0.4);
        var score = Infinity;
        items.forEach(function (p) {
          if (p === o || p.x === undefined) return;
          score = Math.min(score, Math.sqrt(Math.pow(p.x - o.x, 2) + Math.pow(p.y - y, 2)) - p.r - o.r);
        });
        if (avoidTitle && o.z > FRONT && Math.abs(y - H / 2) < o.r + title.offsetHeight / 2 && Math.abs(o.x - W / 2) < o.r + title.offsetWidth / 2) score -= 5000;
        if (score > best) { best = score; o.y = y; }
      }
    }

    // sagoma del PNG, per sapere se il cursore è davvero sull'oggetto
    function readMask(o) {
      var c = document.createElement("canvas");
      c.width = 80;
      c.height = Math.max(1, Math.round(80 / o.ratio));
      var x = c.getContext("2d", { willReadFrequently: true });
      try {
        x.drawImage(o.img, 0, 0, c.width, c.height);
        o.mask = { w: c.width, h: c.height, d: x.getImageData(0, 0, c.width, c.height).data };
      } catch (e) { o.mask = null; }
    }

    function hits(o, px, py) {
      var a = -o.rot * Math.PI / 180;
      var dx = px - o.x, dy = py - o.y;
      var u = (dx * Math.cos(a) - dy * Math.sin(a)) / o.w + 0.5;
      var v = (dx * Math.sin(a) + dy * Math.cos(a)) / o.h + 0.5;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
      if (!o.mask) return true;
      return o.mask.d[(Math.floor(v * o.mask.h) * o.mask.w + Math.floor(u * o.mask.w)) * 4 + 3] > 40;
    }

    function setHot(o) {
      if (o === hot) return;
      if (hot) hot.el.classList.remove("is-hot");
      hot = o;
      if (o) {
        o.el.classList.add("is-hot");
        label.textContent = o.name;
      }
      label.classList.toggle("is-on", !!o);
    }

    function updateHot() {
      var found = null;
      if (pointer) {
        var r = hero.getBoundingClientRect();
        items.forEach(function (o) {
          if (hits(o, pointer.x - r.left, pointer.y - r.top) && (!found || o.z > found.z)) found = o;
        });
      }
      setHot(found);
      if (found) {
        var x = Math.max(8, Math.min(pointer.x + 11, W - label.offsetWidth - 8));
        label.style.transform = "translate(" + x + "px, " + Math.max(8, pointer.y - 31) + "px)";
      }
    }

    function draw(o) {
      o.el.style.transform = "translate(" + (o.x - o.w / 2).toFixed(2) + "px, " + (o.y - o.h / 2).toFixed(2) + "px) rotate(" + o.rot.toFixed(2) + "deg)";
    }

    function frame(t) {
      raf = 0;
      var dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      items.forEach(function (o) {
        // sotto il cursore rallenta, così si riesce a cliccarlo
        o.pace += ((o === hot ? 0.15 : 1) - o.pace) * Math.min(1, dt * 6);
        o.x -= o.speed * o.pace * dt;
        if (o.x < -o.r) {
          shuffleDepth(o);
          o.x = W + o.r + rand(0, W * 0.12);
          pickY(o);
        }
        draw(o);
      });
      updateHot();
      play();
    }

    function play() {
      if (!raf && visible && !still && !document.hidden) raf = requestAnimationFrame(frame);
    }

    function build() {
      // sempre abbastanza oggetti da riempire la scena, anche con pochi progetti
      var count = Math.max(models.length, W > 1000 ? 7 : 5);
      for (var i = 0; i < count; i++) {
        var el = models[i % models.length];
        if (i >= models.length) {
          el = el.cloneNode(true);
          el.setAttribute("aria-hidden", "true");
          el.tabIndex = -1;
          box.appendChild(el);
        }
        var img = el.querySelector("img");
        items.push({ el: el, img: img, name: el.getAttribute("data-name"), ratio: img.width / img.height || 1, pace: 1 });
      }
      var slots = items.map(function (_, i) { return i; }).sort(function () { return Math.random() - 0.5; });
      items.forEach(function (o, i) {
        shuffleDepth(o);
        o.x = (slots[i] + rand(0.3, 0.7)) / items.length * (W + base) - base / 2;
        pickY(o, true);
        draw(o);
        var ready = function () {
          o.ratio = o.img.naturalWidth / o.img.naturalHeight || o.ratio;
          size(o);
          readMask(o);
          draw(o);
          o.el.classList.add("is-on");
        };
        if (o.img.complete && o.img.naturalWidth) ready();
        else o.img.addEventListener("load", ready);
      });
    }

    measure();
    build();
    play();

    hero.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      if (still) updateHot();
    });
    hero.addEventListener("pointerleave", function () { pointer = null; updateHot(); });
    // touch: un tocco sull'oggetto mostra il nome per un attimo
    hero.addEventListener("click", function (e) {
      if (e.pointerType === "mouse") return;
      clearTimeout(touchTimer);
      pointer = { x: e.clientX, y: e.clientY };
      updateHot();
      touchTimer = setTimeout(function () { pointer = null; updateHot(); }, 1800);
    });

    window.addEventListener("resize", function () {
      // su telefono l'altezza cambia con le barre del browser: conta la larghezza
      if (hero.clientWidth === W && hero.clientHeight === H) return;
      measure();
      items.forEach(draw);
    });
    document.addEventListener("visibilitychange", function () { last = 0; play(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) {
        visible = en[en.length - 1].isIntersecting;
        last = 0;
        if (!visible) { pointer = null; setHot(null); }
        play();
      }).observe(hero);
    }
  })();

  /* ---------- Tecnologie: una aperta alla volta ---------- */
  var techs = Array.prototype.slice.call(document.querySelectorAll("[data-tech]"));

  function setTech(t, open) {
    t.classList.toggle("is-open", open);
    t.querySelector(".tech-toggle").setAttribute("aria-expanded", open);
  }

  techs.forEach(function (t) {
    t.querySelector(".tech-toggle").addEventListener("click", function () {
      var open = !t.classList.contains("is-open");
      techs.forEach(function (o) { setTech(o, o === t && open); });
    });
  });

  /* ---------- Dissolvenza dei blocchi ----------
     Solo per i browser senza animazioni legate allo scroll (gli altri la
     fanno in CSS, vedi blocks.css). */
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
