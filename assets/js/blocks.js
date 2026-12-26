/* Nuova home: blocchi in dissolvenza, oggetti dell'hero, card apribili. */
(function () {
  "use strict";

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Blocchi fermi che si alternano in dissolvenza ----------
     "pos" è il blocco mostrato: 1 = secondo blocco pieno, 1.5 = a metà fra il
     secondo e il terzo. Segue lo scroll con un po' di morbidezza e, quando lo
     scroll si ferma a metà, si posa sul blocco più vicino. */
  var FADE = 0.6; // tratto di dissolvenza, in altezze di schermo
  /* ---------- Processo: le card e la linea delle fasi ----------
     La linea è un solo tracciato: quattro pill unite da un collo. Ogni pill
     nasce come una goccia dalla precedente e si allunga verso destra. */
  function makePhases(el) {
    if (!el) return null;
    var cards = Array.prototype.slice.call(el.querySelectorAll(".steps li"));
    var line = el.querySelector(".phases");
    var tags = Array.prototype.slice.call(line.querySelectorAll("span"));
    var path = line.querySelector("path");
    var R = 0, box = [], drawn = -1;
    line.classList.add("is-drawn");

    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function n(v) { return v.toFixed(2); }

    function pill(l, r, h) {
      var arc = "A" + n(h) + " " + n(h) + " 0 0 1 ";
      return "M" + n(l + h) + " " + n(R - h) + "H" + n(r - h) + arc + n(r - h) + " " + n(R + h) +
        "H" + n(l + h) + arc + n(l + h) + " " + n(R - h) + "Z";
    }

    // collo fra due estremità tonde: due archi tangenti a entrambe
    function neck(x1, r1, x2, r2) {
      var D = x2 - x1, min = R * 0.21;
      if (D <= Math.abs(r1 - r2) + 0.5) return "";
      function solve(f) {
        var x = (D * D + (r1 + f) * (r1 + f) - (r2 + f) * (r2 + f)) / (2 * D);
        return { x: x, y: Math.sqrt(Math.max(0, (r1 + f) * (r1 + f) - x * x)) };
      }
      min = Math.min(min, r2 * 0.6);
      var f = R * 0.556, c = solve(f);
      if (c.y - f < min) {
        // troppo lontane per quel raggio: se ne cerca uno che lasci il collo
        for (var a = f, b = R * 60, i = 0; i < 26; i++) {
          f = (a + b) / 2;
          c = solve(f);
          if (c.y - f < min) a = f; else b = f;
        }
      }
      var ax = x1 + c.x * r1 / (r1 + f), ay = c.y * r1 / (r1 + f);
      var bx = x2 - (D - c.x) * r2 / (r2 + f), by = c.y * r2 / (r2 + f);
      var arc = "A" + n(f) + " " + n(f) + " 0 0 0 ";
      return "M" + n(ax) + " " + n(R - ay) + arc + n(bx) + " " + n(R - by) +
        "V" + n(R + by) + arc + n(ax) + " " + n(R + ay) + "Z";
    }

    return {
      el: el,
      indexOf: function (node) {
        return cards.indexOf(node.closest ? node.closest("li") : null);
      },
      measure: function () {
        R = line.clientHeight / 2;
        box = tags.map(function (t) { return { l: t.offsetLeft, r: t.offsetLeft + t.offsetWidth }; });
        drawn = -1;
      },
      draw: function (q) {
        if (q === drawn) return;
        drawn = q;
        var d = "";
        cards.forEach(function (card, i) {
          var t = clamp(q - i), o = clamp((t - 0.25) / 0.6);
          card.style.opacity = o === 1 ? "" : o;
          // non "hidden": con il tasto Tab ci si deve poter arrivare
          card.style.pointerEvents = o > 0.5 ? "" : "none";
          card.style.transform = o === 1 ? "" : "translateX(" + n((o - 1) * R) + "px)";
          tags[i].style.opacity = clamp((t - 0.6) / 0.4);
          if (!t || !R) return;
          var start = i ? box[i - 1].r : box[0].l;
          var end = start + (box[i].r - start) * t;
          // la goccia si gonfia fino all'altezza della linea, poi si allunga
          var h = i ? R * (0.5 + 0.5 * clamp((end - start) / (box[i].l - start + 2 * R))) : Math.min(R, (end - start) / 2);
          var left = Math.min(box[i].l, end - 2 * h);
          d += pill(left, end, h);
          if (i) d += neck(box[i - 1].r - R, R, left + h, h);
        });
        path.setAttribute("d", d);
      }
    };
  }

  var onHeroVisible = null, onSection = null, section = 0;

  (function () {
    var blocks = Array.prototype.map.call(document.querySelectorAll(".block"), function (el) {
      return { el: el, content: el.querySelector(".block-content"), top: 0, extra: 0, o: -1, y: 0 };
    });
    if (!blocks.length) return; // pagine senza blocchi (archivio progetti)
    var pos = null, idle = true, idleTimer = 0, raf = 0, last = 0, heroOn = null;
    var vh = 0, release = Infinity;
    // blocco del processo: q è la fase raggiunta, da 0 a 4 (la prima appare
    // con il blocco, le altre scorrendo). Solo desktop; altrove tutto visibile.
    var phases = makePhases(document.querySelector("[data-phases]"));
    var host = phases && blocks.filter(function (b) { return b.el.contains(phases.el); })[0];
    var wide = window.matchMedia("(min-width: 1001px)");
    var q = 0, scrub = false, range = 1;
    document.body.classList.add("is-stage");

    // altezza dello schermo con le barre del browser aperte: non cambia
    // mentre si scorre
    var ruler = document.createElement("div");
    ruler.style.cssText = "position:absolute;top:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
    document.body.appendChild(ruler);

    function clamp(v) { return Math.max(0, Math.min(1, v)); }

    function measure() {
      vh = ruler.offsetHeight;
      if (phases) {
        scrub = wide.matches && !still;
        host.el.classList.toggle("has-phases", scrub);
        phases.measure();
      }
      blocks.forEach(function (b, i) {
        var extra = i ? Math.max(0, b.content.offsetHeight - vh) : 0;
        if (extra !== b.extra) {
          b.extra = extra;
          b.el.style.setProperty("--extra", extra + "px");
        }
      });
      blocks.forEach(function (b) { b.top = b.el.offsetTop; });
      // da qui in poi il footer è nello schermo: l'ultimo blocco lo segue
      if (scrub) range = host.el.offsetHeight - host.extra - (FADE + 0.35) * vh;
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

    // fa avanzare le fasi; restituisce true quando sono arrivate
    function advance(dt) {
      if (!phases) return true;
      var from = window.scrollY - host.top;
      var goal = !scrub ? 4 :
        blocks[Math.round(pos)] === host ? 1 + 3 * clamp(from / range) :
        from < 0 ? 0 : 4;
      if (idle) goal = Math.round(goal);
      if (!scrub || !host.o) q = goal;
      else q += (goal - q) * (1 - Math.exp(-dt * (idle ? 6 : 12)));
      if (Math.abs(goal - q) < 0.002) q = goal;
      phases.draw(q);
      return q === goal;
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
      var settled = advance(dt);
      if (pos !== goal || !idle || !settled) raf = requestAnimationFrame(frame);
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
      b.content.addEventListener("focusin", function (e) {
        var y = b.top, step = -1;
        // una card del processo non ancora apparsa: si va alla sua fase
        if (b === host && scrub) step = phases.indexOf(e.target);
        if (step > 0) y += range * step / 3;
        if (Math.round(scrollPos()) !== i || (step >= 0 && q < step + 0.9)) window.scrollTo({ top: y, behavior: "instant" });
      });
    });

    window.addEventListener("resize", measure);
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(measure);
      blocks.forEach(function (b) { ro.observe(b.content); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    measure();

    // arrivo da un'altra pagina con #contatti: i tratti hanno ora la loro
    // altezza definitiva, si va al punto giusto senza attraversarli
    function toHash() {
      var b = blocks.filter(function (x) { return "#" + x.el.id === location.hash; })[0];
      if (b) window.scrollTo({ top: b.top, behavior: "instant" });
    }
    if (performance.getEntriesByType("navigation").every(function (n) { return n.type === "navigate"; })) {
      toHash();
      window.addEventListener("load", function () { measure(); toHash(); });
    }
  })();

  /* ---------- Hero: oggetti in uno spazio 3D ----------
     Come in una vera prospettiva, tutto dipende dalla vicinanza k: un oggetto
     con k doppio è grande il doppio e scorre da destra a sinistra al doppio
     della velocità. Ogni oggetto ha il suo piano (dal più lontano al più vicino, con un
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
    var SPEED = 0.28; // scorrimento a k = 1, in lati di un oggetto al secondo
    var W = 0, H = 0, base = 0;
    var items = [], bench = [], pointer = null, hot = null;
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
      o.rot = rand(-o.tilt, o.tilt);
      size(o);
    }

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
          swap(o);
          shuffleDepth(o);
          o.x = W + o.r + rand(0, W * 0.25);
          pickY(o);
          if (o.ready) o.ready();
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
      // in scena ce n'è un numero fisso; gli altri aspettano in panchina e
      // danno il cambio a chi esce. Con pochi progetti si aggiungono copie.
      var count = W > 1000 ? 6 : 4;
      var total = Math.max(models.length, Math.ceil((count + 2) / models.length) * models.length);
      for (var i = 0; i < total; i++) {
        var el = models[i % models.length];
        if (i >= models.length) {
          el = el.cloneNode(true);
          el.setAttribute("aria-hidden", "true");
          el.tabIndex = -1;
          box.appendChild(el);
        }
        bench.push({ el: el, img: el.querySelector("img"), name: el.getAttribute("data-name"), tilt: +el.getAttribute("data-tilt") || 40 });
      }
      function shuffled() {
        return items.map(function (_, i) { return i; }).sort(function () { return Math.random() - 0.5; });
      }
      for (i = 0; i < count; i++) items.push({ pace: 1 });
      var slots = shuffled(), planes = shuffled();
      items.forEach(function (o, i) {
        o.plane = planes[i];
        swap(o);
        shuffleDepth(o);
        o.x = (slots[i] + rand(0.3, 0.7)) / items.length * (W + base) - base / 2;
        pickY(o, true);
        if (o.ready) o.ready();
      });
    }

    // il posto o passa al primo oggetto in panchina
    function swap(o) {
      if (o.thing) {
        if (hot === o) setHot(null);
        o.thing.el.classList.remove("is-on");
        bench.push(o.thing);
      }
      var m = o.thing = bench.shift();
      o.el = m.el;
      o.img = m.img;
      o.name = m.name;
      o.tilt = m.tilt;
      o.mask = m.mask;
      o.ratio = m.img.width / m.img.height || 1;
      function ready() {
        if (o.thing !== m) return;
        o.ratio = m.img.naturalWidth / m.img.naturalHeight || o.ratio;
        if (!m.mask) { readMask(o); m.mask = o.mask; }
        size(o);
        draw(o);
        m.el.classList.add("is-on");
      }
      if (m.img.complete && m.img.naturalWidth) o.ready = ready;
      else { o.ready = null; m.img.addEventListener("load", ready, { once: true }); }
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
    if (!nav || !document.querySelector(".block")) return;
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
      current = links.filter(function (a) { return a.getAttribute("data-section") === id || a.getAttribute("href") === hash; })[0] ||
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

  /* ---------- Archivio progetti: una riga che scorre in orizzontale ----------
     Un pixel di scroll in giù sposta la riga di un pixel a sinistra. Funziona
     anche con lo scroll orizzontale del trackpad. Solo desktop: altrove le
     card restano una sotto l'altra. */
  (function () {
    var box = document.querySelector("[data-row]");
    if (!box) return;
    var row = box.querySelector(".projects");
    var wide = window.matchMedia("(min-width: 1001px)");
    var on = false, travel = 0, x = null, raf = 0, last = 0;

    function measure() {
      on = wide.matches;
      box.classList.toggle("is-row", on);
      row.style.transform = "";
      travel = 0;
      if (on) {
        // la riga finisce con lo stesso margine che ha all'inizio
        travel = Math.max(0, row.offsetWidth + 2 * row.offsetLeft - document.documentElement.clientWidth);
        row.querySelectorAll("img").forEach(function (img) { img.loading = "eager"; });
      }
      box.style.setProperty("--travel", travel + "px");
      x = null;
      wake();
    }

    function frame(t) {
      raf = 0;
      if (!on) return;
      var dt = last ? Math.min(0.05, (t - last) / 1000) : 1 / 60;
      last = t;
      var goal = Math.max(0, Math.min(travel, window.scrollY - box.offsetTop));
      if (x === null || still) x = goal;
      else x += (goal - x) * (1 - Math.exp(-dt * 14));
      if (Math.abs(goal - x) < 0.3) x = goal;
      row.style.transform = "translate3d(" + (-x).toFixed(2) + "px, 0, 0)";
      if (x !== goal) raf = requestAnimationFrame(frame);
      else last = 0;
    }

    function wake() { if (!raf) raf = requestAnimationFrame(frame); }

    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", measure);
    box.addEventListener("wheel", function (e) {
      if (!on || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      window.scrollBy({ top: e.deltaX, behavior: "instant" });
    }, { passive: false });
    // con il tasto Tab la riga va fino alla card selezionata
    row.addEventListener("focusin", function (e) {
      var li = e.target.closest("li");
      if (!on || !li) return;
      box.querySelector(".archive-pin").scrollLeft = 0;
      window.scrollTo({ top: box.offsetTop + Math.min(travel, li.offsetLeft - row.offsetLeft), behavior: "instant" });
    });
    measure();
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
