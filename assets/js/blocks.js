/* Nuova home: blocchi in dissolvenza, oggetti dell'hero, card apribili. */
(function () {
  "use strict";

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Blocchi fermi che si alternano in dissolvenza ----------
     "pos" è il blocco mostrato: 1 = secondo blocco pieno, 1.5 = a metà fra il
     secondo e il terzo. Segue lo scroll con un po' di morbidezza e, quando lo
     scroll si ferma a metà, si posa sul blocco più vicino. */
  var FADE = 0.6; // tratto di dissolvenza, in altezze di schermo
  var onHeroVisible = null, onSection = null, section = 0;

  (function () {
    var blocks = Array.prototype.map.call(document.querySelectorAll(".block"), function (el) {
      return { el: el, content: el.querySelector(".block-content"), top: 0, extra: 0, o: -1, y: 0 };
    });
    var pos = null, idle = true, idleTimer = 0, raf = 0, last = 0, heroOn = null;
    var vh = 0, release = Infinity;
    document.body.classList.add("is-stage");

    // altezza dello schermo con le barre del browser aperte: non cambia
    // mentre si scorre
    var ruler = document.createElement("div");
    ruler.style.cssText = "position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(ruler);

    function clamp(v) { return Math.max(0, Math.min(1, v)); }

    function measure() {
      vh = ruler.offsetHeight;
      blocks.forEach(function (b, i) {
        var extra = i ? Math.max(0, b.content.offsetHeight - vh) : 0;
        if (extra !== b.extra) {
          b.extra = extra;
          b.el.style.setProperty("--extra", extra + "px");
        }
      });
      blocks.forEach(function (b) { b.top = b.el.offsetTop; });
      // da qui in poi il footer è nello schermo: l'ultimo blocco lo segue
      var end = blocks[blocks.length - 1];
      release = end.top + end.el.offsetHeight - end.content.offsetHeight + end.extra;
      wake();
    }

    function scrollPos() {
      var y = window.scrollY, p = 0;
      for (var i = 1; i < blocks.length; i++) p += clamp((y - blocks[i].top) / (FADE * vh) + 1);
      return p;
    }

    function draw() {
      var active = Math.round(pos);
      blocks.forEach(function (b, i) {
        var d = Math.abs(pos - i);
        // i due blocchi si incrociano nella parte centrale della dissolvenza
        var o = Math.round(clamp((0.75 - d) / 0.75) * 1000) / 1000;
        if (o !== b.o) b.content.style.opacity = b.o = o;
        b.content.classList.toggle("is-active", i === active);
        // entrata a cascata (blocks.css): parte quando il blocco diventa
        // quello attivo e si riarma quando è sparito del tutto
        if (i === active) b.content.classList.add("is-in");
        else if (!o) b.content.classList.remove("is-in");
        var free = i === blocks.length - 1 && window.scrollY >= release;
        b.content.classList.toggle("is-released", free);
        if (b.extra || b.y) {
          // contenuto più alto dello schermo: scorre quanto basta a vederlo tutto
          var y = free ? 0 : Math.max(0, Math.min(b.extra, window.scrollY - b.top));
          if (y !== b.y) b.content.style.transform = y ? "translateY(" + -y + "px)" : "";
          b.y = y;
        }
      });
      if (active !== section) { section = active; if (onSection) onSection(blocks[active].el.id); }
      var on = blocks[0].o > 0;
      if (on !== heroOn) { heroOn = on; if (onHeroVisible) onHeroVisible(on); }
    }

    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      var goal = scrollPos();
      if (idle || still) goal = Math.round(goal);
      if (pos === null || still) pos = goal;
      else pos += (goal - pos) * (1 - Math.exp(-dt * (idle ? 7 : 14)));
      if (Math.abs(goal - pos) < 0.002) pos = goal;
      draw();
      if (pos !== goal || !idle) raf = requestAnimationFrame(frame);
      else last = 0;
    }

    function wake() { if (!raf) raf = requestAnimationFrame(frame); }

    window.addEventListener("scroll", function () {
      idle = false;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { idle = true; wake(); }, 160);
      wake();
    }, { passive: true });

    // con il tasto Tab si arriva anche ai blocchi non visibili: ci si sposta
    blocks.forEach(function (b, i) {
      b.content.addEventListener("focusin", function () {
        if (Math.round(scrollPos()) !== i) window.scrollTo({ top: b.top, behavior: "instant" });
      });
    });

    window.addEventListener("resize", measure);
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(measure);
      blocks.forEach(function (b) { ro.observe(b.content); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();
  })();

  /* ---------- Hero: oggetti in uno spazio 3D ----------
     Come in una vera prospettiva, tutto dipende dalla vicinanza k: un oggetto
     con k doppio è grande il doppio e si muove al doppio della velocità, sia
     mentre scorre da destra a sinistra sia quando il mouse sposta il punto di
     vista. Ogni oggetto ha il suo piano (dal più lontano al più vicino, con un
     po' di caso), così la scena è sempre profonda. Il titolo sta a TITLE: chi è
     più lontano gli passa dietro, chi è più vicino davanti. */
  (function () {
    var box = document.querySelector("[data-hero-objects]");
    var label = document.querySelector("[data-cursor-label]");
    if (!box || !label) return;

    var hero = box.closest(".block-content");
    var title = hero.querySelector("h1");
    var nav = document.querySelector(".navbar");
    var models = Array.prototype.slice.call(box.querySelectorAll(".hero-object"));
    var FAR = 0.3, NEAR = 1.65, TITLE = 0.8;
    var SPEED = 0.4;  // scorrimento a k = 1, in lati di un oggetto al secondo
    var CAMERA = 0.2; // spostamento massimo dato dal mouse a k = 1, in lati
    var cam = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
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
      var side = base * o.k;
      var k = Math.sqrt(o.ratio);
      o.w = side * k;
      o.h = side / k;
      o.r = Math.sqrt(o.w * o.w + o.h * o.h) / 2;
      o.speed = base * SPEED * o.k; // px al secondo
      o.el.style.width = o.w.toFixed(1) + "px";
      var z = Math.round(o.k * 20);
      o.el.style.zIndex = o.k > TITLE ? 51 + z : z;
    }

    // vicinanza e rotazione nuove, restando nel proprio piano
    function shuffleDepth(o) {
      o.k = FAR * Math.pow(NEAR / FAR, (o.plane + rand(0.05, 0.95)) / items.length);
      o.rot = rand(-40, 40);
      size(o);
    }

    // posizione sullo schermo: il mouse sposta di più gli oggetti vicini
    function sx(o) { return o.x - cam.x * base * CAMERA * o.k; }
    function sy(o) { return o.y - cam.y * base * CAMERA * o.k * 0.6; }

    // altezza: fra alcune casuali, la più lontana dagli oggetti vicini
    function pickY(o, avoidTitle) {
      var best = -Infinity;
      var top = nav.getBoundingClientRect().bottom;
      for (var i = 0; i < 14; i++) {
        var y = rand(top + o.h * 0.55, H - o.h * 0.4);
        var score = Infinity;
        items.forEach(function (p) {
          if (p === o || p.x === undefined) return;
          score = Math.min(score, Math.sqrt(Math.pow(p.x - o.x, 2) + Math.pow(p.y - y, 2)) - p.r - o.r);
        });
        if (avoidTitle && o.k > TITLE && Math.abs(y - H / 2) < o.r + title.offsetHeight / 2 && Math.abs(o.x - W / 2) < o.r + title.offsetWidth / 2) score -= 5000;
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
      var dx = px - sx(o), dy = py - sy(o);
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
          if (hits(o, pointer.x - r.left, pointer.y - r.top) && (!found || o.k > found.k)) found = o;
        });
      }
      setHot(found);
      if (found) {
        var x = Math.max(8, Math.min(pointer.x + 11, W - label.offsetWidth - 8));
        label.style.transform = "translate(" + x + "px, " + Math.max(8, pointer.y - 31) + "px)";
      }
    }

    function draw(o) {
      o.el.style.transform = "translate(" + (sx(o) - o.w / 2).toFixed(2) + "px, " + (sy(o) - o.h / 2).toFixed(2) + "px) rotate(" + o.rot.toFixed(2) + "deg)";
    }

    function frame(t) {
      raf = 0;
      var dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      var ease = 1 - Math.exp(-dt * 4);
      cam.x += (aim.x - cam.x) * ease;
      cam.y += (aim.y - cam.y) * ease;
      items.forEach(function (o) {
        // sotto il cursore rallenta, così si riesce a cliccarlo
        o.pace += ((o === hot ? 0.15 : 1) - o.pace) * Math.min(1, dt * 6);
        o.x -= o.speed * o.pace * dt;
        if (o.x < -o.r - base * CAMERA * o.k) {
          shuffleDepth(o);
          o.x = W + o.r + base * CAMERA * o.k + rand(0, W * 0.25);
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
      var count = Math.max(models.length, W > 1000 ? 10 : 6);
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
      var planes = slots.slice().sort(function () { return Math.random() - 0.5; });
      items.forEach(function (o, i) {
        o.plane = planes[i];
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
      aim.x = e.clientX / W * 2 - 1;
      aim.y = e.clientY / H * 2 - 1;
      if (still) updateHot();
    });
    hero.addEventListener("pointerleave", function () {
      pointer = null;
      aim.x = aim.y = 0;
      updateHot();
    });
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
    onHeroVisible = function (on) {
      visible = on;
      last = 0;
      if (!on) { pointer = null; setHot(null); }
      play();
    };
  })();

  /* ---------- Navbar: la pill grigia scivola sulla voce della sezione ----------
     Una sezione senza voce propria appartiene a Home. Nei contatti la pill
     svanisce: lì la voce è il pulsante nero. */
  (function () {
    var nav = document.querySelector(".nav-links");
    if (!nav) return;
    var links = Array.prototype.slice.call(nav.querySelectorAll("a"));
    var pill = document.createElement("span");
    var current = links[0];
    pill.className = "nav-pill";
    nav.insertBefore(pill, nav.firstChild);
    nav.classList.add("has-pill");

    function place(jump) {
      if (jump) pill.style.transition = "none";
      pill.style.opacity = current ? 1 : 0;
      if (current) {
        pill.style.width = current.offsetWidth + "px";
        pill.style.transform = "translateX(" + current.offsetLeft + "px)";
      }
      if (jump) { pill.offsetWidth; pill.style.transition = ""; }
    }

    function set(id) {
      var hash = "#" + id;
      var was = current;
      current = links.filter(function (a) { return a.getAttribute("href") === hash; })[0] ||
        (document.querySelector('.nav-cta a[href="' + hash + '"]') ? null : links[0]);
      links.forEach(function (a) {
        a.classList.toggle("active", a === current);
        if (a === current) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
      place(!was); // se era nascosta ricompare già al suo posto
    }

    onSection = set;
    set(document.querySelectorAll(".block")[section].id);
    place(true);
    window.addEventListener("resize", function () { place(true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { place(true); });
  })();

  /* ---------- Processo: card che si girano ---------- */
  document.querySelectorAll("[data-flip]").forEach(function (card) {
    var faces = card.querySelectorAll(".step-face");
    card.addEventListener("click", function () {
      var back = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", back);
      faces[0].setAttribute("aria-hidden", back);
      faces[1].setAttribute("aria-hidden", !back);
    });
  });

  /* ---------- Tecnologie e progetti: una card aperta per fila ---------- */
  document.querySelectorAll("[data-folds]").forEach(function (row) {
    var folds = Array.prototype.slice.call(row.querySelectorAll(".fold"));

    function set(f, open) {
      f.classList.toggle("is-open", open);
      f.querySelector(".fold-toggle").setAttribute("aria-expanded", open);
    }

    folds.forEach(function (f) {
      f.querySelector(".fold-toggle").addEventListener("click", function () {
        var open = !f.classList.contains("is-open");
        folds.forEach(function (o) { set(o, o === f && open); });
      });
    });
  });
})();
