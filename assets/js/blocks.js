/* Nuova home: blocchi in dissolvenza, oggetti dell'hero, card apribili. */
(function () {
  "use strict";

  // testi scritti da qui: italiano, o inglese nelle pagine in /en/
  var en = document.documentElement.lang === "en";

  var still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Blocchi fermi che si alternano in dissolvenza ----------
     "pos" è il blocco mostrato: 1 = secondo blocco pieno, 1.5 = a metà fra il
     secondo e il terzo. Segue lo scroll con un po' di morbidezza e, quando lo
     scroll si ferma a metà, si posa sul blocco più vicino. */
  var FADE = 0.4; // tratto di dissolvenza, in altezze di schermo
  var wide = window.matchMedia("(min-width: 1001px)");

  // form: su desktop c'è spazio per ricordare gli allegati (il form apre la mail)
  var idea = document.querySelector(".contact-form textarea"), hint = idea && idea.placeholder;
  function setHint() {
    idea.placeholder = hint + (!wide.matches ? "" : en ? " (attach any files to the email)" : " (allega eventuali file nella mail)");
  }
  if (idea) {
    setHint();
    window.addEventListener("resize", setHint);
  }

  /* ---------- Telefono e tablet: caroselli ----------
     Scorrono da soli (scroll-snap, vedi blocks.css). Qui: i pallini sotto, le foto
     caricate un passo prima e lo spazio per il testo più lungo. */
  var carousels = Array.prototype.map.call(document.querySelectorAll(".folds, .projects"), function (row) {
    var slides = Array.prototype.slice.call(row.children);
    var dots = document.createElement("div"), now = -1, idle, fresh = true;
    dots.className = "dots";
    dots.style.setProperty("--n", slides.length);
    slides.forEach(function (slide, i) {
      var dot = document.createElement("button");
      dot.type = "button";
      dot.style.setProperty("--k", i);
      dot.setAttribute("aria-label", (en ? "Show " : "Mostra ") + slide.querySelector("h3, h2").textContent);
      dot.addEventListener("click", function () {
        row.scrollTo({ left: i * row.clientWidth, behavior: still ? "instant" : "smooth" });
      });
      dots.appendChild(dot);
    });
    row.parentNode.appendChild(dots);

    function sync() {
      if (wide.matches) return;
      var i = Math.max(0, Math.min(slides.length - 1, Math.round(row.scrollLeft / (row.clientWidth || 1))));
      if (i === now) return;
      now = i;
      dots.style.setProperty("--i", i);
      Array.prototype.forEach.call(dots.children, function (d, k) {
        if (k === i) d.setAttribute("aria-current", "true"); else d.removeAttribute("aria-current");
      });
      slides.slice(i, i + 2).forEach(function (slide) {
        var img = slide.querySelector("img");
        if (img) img.loading = "eager";
      });
    }
    row.addEventListener("scroll", function () {
      sync();
      // i pallini si vedono sempre fino al primo swipe, poi mentre si scorre
      // e per altri 3 secondi
      if (wide.matches || (fresh && row.scrollLeft < 1)) return;
      fresh = false;
      dots.classList.remove("is-idle");
      clearTimeout(idle);
      idle = setTimeout(function () { dots.classList.add("is-idle"); }, 3000);
    }, { passive: true });
    sync();

    // di nuovo come all'inizio: prima card e pallini visibili
    function reset() {
      if (wide.matches || fresh) return;
      fresh = true;
      clearTimeout(idle);
      row.scrollTo({ left: 0, behavior: "instant" });
      dots.classList.remove("is-idle");
      sync();
    }
    return { row: row, texts: row.querySelectorAll(".fold-text, .project-info"), sync: sync, reset: reset };
  });

  function measureCards() {
    if (wide.matches) return;
    document.body.classList.add("is-measuring");
    carousels.forEach(function (c) {
      var need = 0;
      c.texts.forEach(function (t) { need = Math.max(need, t.offsetHeight); });
      c.row.style.setProperty("--need", need + "px");
      c.sync();
    });
    document.body.classList.remove("is-measuring");
  }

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

  var onHeroVisible = null;

  (function () {
    var blocks = Array.prototype.map.call(document.querySelectorAll(".block"), function (el) {
      return { el: el, content: el.querySelector(".block-content"), top: 0, extra: 0, o: -1, y: 0 };
    });
    if (blocks.length < 2) {
      // niente da alternare: servizi e progetti
      var width = 0;
      var again = function () { if (width !== window.innerWidth) { width = window.innerWidth; measureCards(); } };
      again();
      window.addEventListener("resize", again);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureCards);
      return;
    }
    var servicePage = document.body.classList.contains("service-page");
    var serviceLandscape = window.matchMedia("(max-width: 1000px) and (orientation: landscape)");
    var pos = null, idle = true, idleTimer = 0, raf = 0, last = 0, heroOn = null;
    var vh = 0, release = Infinity;
    // blocco del processo: q è la fase raggiunta, da 0 a 4 (la prima appare
    // con il blocco, le altre scorrendo). Solo desktop; altrove tutto visibile.
    var phases = makePhases(document.querySelector("[data-phases]"));
    var host = phases && blocks.filter(function (b) { return b.el.contains(phases.el); })[0];
    // Tre modi, uno alla volta, come classe del body:
    // "stage" (desktop): blocchi fermi, la dissolvenza segue lo scroll;
    // "snap" (telefono e tablet): blocchi fermi, ma niente insegue il dito.
    //   Una strisciata è solo un comando, "blocco dopo" o "blocco prima", e la
    //   pagina non scorre: su iPhone ciò che cambia durante lo scorrimento non
    //   si vede, e la dissolvenza andava persa. La posizione della pagina si
    //   allinea dopo, a dissolvenza finita. Rotella, tastiera e VoiceOver
    //   scorrono davvero, un blocco per volta (scroll-snap). Le dissolvenze
    //   sono transizioni CSS: qui si cambia solo il blocco attivo;
    // "flow": un blocco sotto l'altro, se a schermo intero non ci stanno.
    var mode = null, shown = 0, heroTimer = 0;
    // processo su desktop: q è la fase raggiunta, da 0 a 4
    var q = 0, scrub = false, range = 1;
    var root = document.documentElement;
    // altezza dello schermo con le barre del browser aperte: non cambia
    // mentre si scorre
    var ruler = document.createElement("div");
    ruler.style.cssText = "position:absolute;top:0;width:0;height:100vh;height:var(--sh);visibility:hidden;pointer-events:none";
    document.body.appendChild(ruler);

    function clamp(v) { return Math.max(0, Math.min(1, v)); }

    function setMode(next) {
      if (mode === next) return;
      mode = next;
      ["stage", "snap", "flow"].forEach(function (m) {
        document.body.classList.toggle("is-" + m, m === mode);
      });
      root.classList.toggle("has-snap", mode === "snap");
      cancelAnimationFrame(raf);
      clearTimeout(idleTimer);
      raf = last = 0;
      idle = true;
      pos = heroOn = null;
      setFree(false);
      blocks.forEach(function (b) {
        b.o = -1;
        b.y = b.extra = 0;
        b.el.style.removeProperty("--extra");
        b.content.style.opacity = b.content.style.transform = "";
        b.content.classList.remove("is-active", "is-in", "is-released");
      });
      if (mode === "snap") show(shown);
    }

    /* ---- telefono e tablet: blocchi fermi ---- */

    // punto di scroll in cui il blocco è fermo (l'ultimo comincia sotto il
    // precedente, vedi blocks.css)
    function stop(b) {
      return b.el.offsetTop - (parseFloat(getComputedStyle(b.el).scrollMarginTop) || 0);
    }

    // il carosello di un blocco riparte dalla prima card
    function rewind(b) {
      carousels.forEach(function (c) { if (b.el.contains(c.row)) c.reset(); });
    }

    function show(i) {
      if (i !== shown && blocks[shown]) {
        // quando il blocco che si lascia è svanito del tutto
        setTimeout(function (k) { if (shown !== k) rewind(blocks[k]); }, 450, shown);
      }
      shown = i;
      blocks.forEach(function (b, k) { b.content.classList.toggle("is-active", k === i); });
      clearTimeout(heroTimer);
      if (!onHeroVisible) return;
      if (!i) onHeroVisible(true);
      else heroTimer = setTimeout(function () { onHeroVisible(false); }, 400);
    }

    // Superato un terzo della strada verso un altro blocco, si passa a quello,
    // ma solo nel verso in cui si sta scorrendo: a metà strada si è oltre un
    // terzo da tutti e due i blocchi, e senza il verso si cambierebbe avanti e
    // indietro a ogni movimento del dito, interrompendo la dissolvenza. Il
    // verso cambia solo se si torna indietro di almeno un decimo.
    var way = 0, tip = 0;
    function pick() {
      if (settling) return;
      if (free && follow()) return;
      var p = Math.max(0, Math.min(blocks.length - 1, window.scrollY / step));
      if ((p - tip) * way > 0) tip = p;
      else if (Math.abs(p - tip) > 0.1) { way = p > tip ? 1 : -1; tip = p; }
      if ((p - shown) * way > 0.33) show(Math.round(p + 0.17 * way));
    }

    function goTo(b) { window.scrollTo({ top: mode === "stage" ? b.top : stop(b), behavior: "instant" }); }

    /* Footer: arrivati all'ultimo blocco la pagina torna a scorrere davvero
       (niente scroll-snap, il dito non è più un comando). Il blocco è sticky:
       resta fermo mentre il footer sale, e quando il footer è a --space dal
       testo scorrono insieme (blocks.css). Risalendo ci si ferma sull'ultimo
       blocco; da lì una nuova strisciata torna al precedente. */
    var free = false, under = false, touching = false, calmTimer = 0;
    var end = blocks[blocks.length - 1];

    function setFree(on) {
      if (free === on) return;
      free = on;
      under = false;
      root.classList.toggle("is-free", on);
    }

    function isTyping() { return root.classList.contains("is-typing"); }

    // false: si sta risalendo ai blocchi prima (rotella, tastiera)
    function follow() {
      if (isTyping()) return true;
      var over = stop(end) - window.scrollY;
      if (over < -2) under = true;
      else if (over > 1) {
        if (!under) { setFree(false); return false; }
        // si è tornati su dal footer: il blocco è fermo per tutta questa
        // strada, quindi riportare la pagina al suo posto non si vede
        if (!touching || over > step / 2) goTo(end);
      }
      return true;
    }

    // la pagina si è fermata
    function calm() {
      if (mode !== "snap" || settling || touching || isTyping() || blocks[shown] !== end) return;
      var over = stop(end) - window.scrollY;
      if (over > 1) goTo(end);
      setFree(true);
      if (over > -2) under = false;
    }

    function calmSoon() {
      clearTimeout(calmTimer);
      calmTimer = setTimeout(calm, 160);
    }

    // Mostra un blocco senza scorrere la pagina, che si allinea quando la
    // dissolvenza è finita (settle)
    var settling = 0;
    function turnTo(i) {
      if (free && window.scrollY > stop(end)) goTo(end);
      setFree(false);
      clearTimeout(settling);
      settling = setTimeout(settle, 1400);
      // l'ultimo è al suo posto solo da quando comincia il penultimo
      if (i === blocks.length - 1 && window.scrollY < stop(blocks[i - 1]) - 1) goTo(blocks[i]);
      if (i !== shown) show(i);
    }

    function settle() {
      if (!settling) return;
      clearTimeout(settling);
      settling = way = 0;
      tip = shown;
      if (mode !== "snap") return;
      goTo(blocks[shown]);
      setFree(blocks[shown] === end);
    }

    // una strisciata, breve o lunga, cambia un blocco solo
    function turn(dir) { if (blocks[shown + dir]) turnTo(shown + dir); }

    var finger = null;
    document.addEventListener("touchstart", function (e) {
      var t = e.touches[0];
      touching = true;
      finger = mode === "snap" && e.touches.length === 1 && !isTyping() &&
        !e.target.closest(".mobile-menu, .cookie-banner")
        ? { x: t.clientX, y: t.clientY, on: false, done: document.body.classList.contains("menu-open") } : null;
    }, { passive: true });
    document.addEventListener("touchmove", function (e) {
      if (!finger || (servicePage && (mode !== "snap" || serviceLandscape.matches))) return;
      var dx = e.touches[0].clientX - finger.x, dy = e.touches[0].clientY - finger.y;
      if (!finger.on) {
        if (!dx && !dy) return;
        // di lato scorrono i caroselli; in giù dal primo blocco si ricarica la pagina
        if (Math.abs(dx) > Math.abs(dy) || (dy > 0 && !shown && !settling)) { finger = null; return; }
        // dall'ultimo blocco in giù, e sul footer, scorre la pagina
        if (!finger.done && blocks[shown] === end && (dy < 0 || window.scrollY > stop(end) + 2)) {
          settle();
          setFree(true);
          finger = null;
          return;
        }
        finger.on = true;
      }
      if (e.cancelable) e.preventDefault();
      if (finger.done || Math.abs(dy) < 24) return;
      finger.done = true;
      turn(dy < 0 ? 1 : -1);
    }, { passive: false });
    ["touchend", "touchcancel"].forEach(function (name) {
      document.addEventListener(name, function (e) {
        touching = e.touches.length > 0;
        calmSoon();
      }, { passive: true });
    });

    // i link a un blocco ci arrivano subito, senza sfogliare gli altri
    document.addEventListener("click", function (e) {
      var a = mode === "snap" && e.target.closest && e.target.closest('a[href^="#"]');
      var b = a && blocks.filter(function (x) { return "#" + x.el.id === a.getAttribute("href"); })[0];
      if (!b) return;
      e.preventDefault();
      turnTo(blocks.indexOf(b));
    });

    // con la tastiera aperta lo scroll torna libero
    document.addEventListener("focusin", function (e) {
      if (e.target.matches("input:not([type=checkbox]), textarea, select")) { settle(); root.classList.add("is-typing"); }
    });
    document.addEventListener("focusout", function (e) {
      root.classList.remove("is-typing");
      // la tastiera può aver spostato la pagina: il form torna al suo posto
      if (free && end.el.contains(e.target)) setTimeout(function () {
        if (free && !isTyping()) goTo(end);
      }, 160);
    });

    /* ---- blocchi uno sotto l'altro ---- */

    // scorrimento nativo: ogni parte compare quando entra nello schermo
    if ("IntersectionObserver" in window) {
      // pagina che scorre normalmente: riparte quando il blocco esce dallo schermo
      if (blocks.length > 1) {
        var gone = new IntersectionObserver(function (list) {
          list.forEach(function (e) {
            if (mode !== "flow" || e.isIntersecting) return;
            blocks.forEach(function (b) { if (b.el === e.target) rewind(b); });
          });
        });
        blocks.forEach(function (b) { gone.observe(b.el); });
      }
      var parts = document.querySelectorAll(".block:not(.block--hero) .block-content > *");
      var seen = new IntersectionObserver(function (list) {
        list.forEach(function (e) {
          if (e.target === blocks[0].content) {
            if (mode === "flow" && onHeroVisible) onHeroVisible(e.isIntersecting);
          } else e.target.classList.toggle("is-seen", e.isIntersecting);
        });
      });
      parts.forEach(function (p) { seen.observe(p); });
      seen.observe(blocks[0].content);
    } else document.body.classList.add("no-fade");

    // Una rotazione non deve lasciare una strisciata o una dissolvenza
    // pendente nella nuova modalità. Solo le pagine dei singoli servizi.
    function resetServiceGesture() {
      clearTimeout(settling);
      clearTimeout(calmTimer);
      settling = calmTimer = 0;
      finger = null;
      touching = false;
      way = 0;
      tip = shown;
    }

    // In orizzontale si scorre liberamente: ricorda quale sezione si sta
    // leggendo per ritrovarla tornando in verticale.
    function rememberServiceBlock() {
      var mark = window.innerHeight * 0.4;
      for (var i = blocks.length - 1; i >= 0; i--) {
        if (blocks[i].el.getBoundingClientRect().top <= mark) {
          shown = i;
          return;
        }
      }
      shown = 0;
    }

    var size = "", step = 1;
    function measure() {
      vh = ruler.offsetHeight;
      if (!wide.matches) {
        // solo se cambia davvero lo schermo, non con le barre del browser
        var landscape = servicePage && serviceLandscape.matches;
        var now = window.innerWidth + "x" + vh + (landscape ? "-landscape" : "");
        if (now !== size) {
          var previousMode = mode, anchor = shown;
          if (servicePage) resetServiceGesture();
          measureCards();
          // misure senza transizioni, altrimenti si leggono altezze a metà
          document.body.classList.add("is-measuring");
          if (landscape) {
            // Sul telefono ruotato non fissare blocchi più alti dello schermo.
            setMode("flow");
          } else {
            setMode("snap");
            // lo spazio sotto il testo (quello dal footer) può restare fuori
            if (blocks.some(function (b) {
              // Nelle pagine dei servizi la prima card deve stare per intero
              // nel viewport; altrimenti lo scroll resta naturale.
              var padding = b.el.classList.contains("service-intro") ? 0 : parseFloat(getComputedStyle(b.content).paddingBottom);
              return b.content.offsetHeight - padding > vh + 1;
            })) setMode("flow");
          }
          document.body.offsetWidth;
          document.body.classList.remove("is-measuring");
          if (size && mode === "snap") {
            goTo(blocks[shown]);
            if (servicePage) setFree(blocks[shown] === end);
          } else if (size && landscape && previousMode === "snap") {
            // Mantieni visibile il blocco che era attivo prima della rotazione.
            window.scrollTo({ top: blocks[anchor].el.offsetTop, behavior: "instant" });
          }
          size = now;
        }
        // Anche nelle pagine con due soli blocchi: l'ultimo inizia sotto il
        // primo (margin-top negativo), quindi offsetTop può essere zero.
        step = stop(blocks[1]) - stop(blocks[0]) || 1;
        if (mode === "snap") pick();
      } else {
        size = "";
        // Su desktop molto basso non tagliare una scheda servizio più alta del viewport.
        setMode(document.body.classList.contains("service-page") && blocks[0].content.offsetHeight > vh + 1 ? "flow" : "stage");
      }
      if (phases) {
        scrub = wide.matches && !still;
        host.el.classList.toggle("has-phases", scrub);
        phases.measure();
        if (mode !== "stage") phases.draw(4);
      }
      if (mode !== "stage") return;
      blocks.forEach(function (b, i) {
        var extra = i ? Math.max(0, b.content.offsetHeight - vh) : 0;
        if (extra !== b.extra) {
          b.extra = extra;
          b.el.style.setProperty("--extra", extra + "px");
        }
      });
      blocks.forEach(function (b) { b.top = b.el.offsetTop; });
      // da qui in poi il footer è nello schermo: l'ultimo blocco lo segue
      if (scrub) range = host.el.offsetHeight - host.extra - (FADE + 0.15) * vh;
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
      if (servicePage && mode === "flow" && serviceLandscape.matches) rememberServiceBlock();
      if (mode === "snap") { pick(); calmSoon(); }
      if (mode !== "stage") return;
      idle = false;
      clearTimeout(idleTimer);
      idleTimer = setTimeout(function () { idle = true; wake(); }, 160);
      wake();
    }, { passive: true });

    // con il tasto Tab si arriva anche ai blocchi non visibili: ci si sposta
    blocks.forEach(function (b, i) {
      b.content.addEventListener("focusin", function (e) {
        if (mode === "snap" && i !== shown) { setFree(false); goTo(b); pick(); }
        if (mode !== "stage") return;
        var y = b.top, step = -1;
        // una card del processo non ancora apparsa: si va alla sua fase
        if (b === host && scrub) step = phases.indexOf(e.target);
        if (step > 0) y += range * step / 3;
        if (Math.round(scrollPos()) !== i || (step >= 0 && q < step + 0.9)) window.scrollTo({ top: y, behavior: "instant" });
      });
    });

    window.addEventListener("resize", measure);
    if (servicePage && serviceLandscape.addEventListener) serviceLandscape.addEventListener("change", measure);
    if ("ResizeObserver" in window) {
      var ro = new ResizeObserver(measure);
      blocks.forEach(function (b) { ro.observe(b.content); });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { size = ""; measure(); });
    measure();

    // arrivo da un'altra pagina con #contatti: i tratti hanno ora la loro
    // altezza definitiva, si va al punto giusto senza attraversarli
    var nav = document.querySelector(".navbar");
    function toHash() {
      var b = blocks.filter(function (x) { return "#" + x.el.id === location.hash; })[0];
      if (!b) return;
      setFree(false);
      if (mode === "flow") window.scrollTo({ top: b.el.offsetTop - nav.offsetHeight, behavior: "instant" });
      else goTo(b);
      if (mode === "snap") pick();
    }
    if (performance.getEntriesByType("navigation").every(function (n) { return n.type === "navigate"; })) {
      toHash();
      window.addEventListener("load", function () { measure(); toHash(); });
    }
  })();

  /* ---------- Hero: oggetti in uno spazio 3D ----------
     La vicinanza k determina dimensione e velocità (parallasse). Gli ingressi
     rispettano l'ingombro delle sagome e la velocità di chi precede; se una
     distanza si riduce, il prodotto dietro rallenta dolcemente. */
  (function () {
    var box = document.querySelector("[data-hero-objects]");
    var label = document.querySelector("[data-cursor-label]");
    if (!box || !label) return;

    var hero = box.closest(".block-content");
    var title = hero.querySelector("h1");
    var nav = document.querySelector(".navbar");
    var models = Array.prototype.slice.call(box.querySelectorAll(".hero-object")).map(function (el) {
      var img = el.querySelector("img");
      return { el: el, img: img, px: +img.getAttribute("width"), ratio: (+img.getAttribute("width") || img.naturalWidth || 1) / (+img.getAttribute("height") || img.naturalHeight || 1), name: el.getAttribute("data-name"), tilt: +el.getAttribute("data-tilt") || 40 };
    });
    var TITLE = 0.8;
    // Due fasce con due posti ciascuna, anche sul telefono.
    // Ogni nuovo ingresso cambia piano: più vicino = più grande e più veloce.
    var DEPTHS = [1.18, 0.45, 0.95, 0.65];
    var depthCursor = [0, 2];
    var W = 0, H = 0, C = 0, base = 0, speed = 0, spacing = 12;
    var items = [], bench = [], lanes = [[], []], pointer = null, hot = null;
    var titleGap = 0, navBottom = 0, labelWidth = 0;
    var visible = true, raf = 0, last = 0, touchTimer = 0, entered = false;
    // Safari desktop può far scattare le trasformazioni scritte via JS.
    // Lì lasciamo al motore nativo il movimento, con fallback ai RAF.
    var nativeSafari = typeof navigator !== "undefined" &&
      /Version\/[\d.]+.*Safari\//.test(navigator.userAgent) &&
      !/Chrome|Chromium|CriOS|FxiOS|Edg|Android/.test(navigator.userAgent) &&
      !(navigator.maxTouchPoints > 1) &&
      models.every(function (m) { return typeof m.el.animate === "function"; });
    var nativeFailed = false;
    function useNative() { return nativeSafari && !nativeFailed && wide.matches && !still; }

    function lerp(a, b, t) { return a + (b - a) * t; }
    function rand(a, b) { return lerp(a, b, Math.random()); }

    function measure() {
      var oldW = W;
      items.forEach(stopMotion);
      W = hero.clientWidth;
      H = hero.clientHeight;
      // Misure del layout fuori dal ciclo di animazione (in particolare WebKit).
      titleGap = title.offsetHeight / 2;
      navBottom = nav.getBoundingClientRect().bottom;
      labelWidth = 0;
      // centro del titolo: su telefono è più in basso di metà schermo
      C = W > 1000 ? H / 2 : title.offsetTop + titleGap;
      // nel design 1480 x 925 un oggetto a k = 1 ha lato medio 340px
      base = W > 1000 ? 340 * Math.max(0.62, Math.min(W / 1480, H / 925)) : Math.min(220, 66 + W * 0.187);
      speed = base * (W > 1000 ? 0.19 : 0.20);
      spacing = Math.max(12, base * 0.09);
      items.forEach(function (o) {
        if (oldW && W !== oldW) o.x *= W / oldW;
        size(o);
      });
      [true, false].forEach(function (above) {
        var list = lane(above);
        while (!still && list.length > capacity(above)) {
          var excess = list[list.length - 1];
          release(excess);
          items.splice(items.indexOf(excess), 1);
        }
        // Anche dopo un ridimensionamento le sagome conservano il margine.
        for (var i = 1; i < list.length; i++) {
          list[i].x = Math.max(list[i].x, list[i - 1].x + list[i - 1].halfW + list[i].halfW + spacing);
        }
      });
    }

    // Sul telefono aumenta soprattutto il piano lontano: resta riconoscibile
    // senza affollare la fascia del titolo con gli oggetti in primo piano.
    function visualSide(o) {
      var scale = W > 1000 ? 1 : lerp(1.35, 1.08, (o.k - 0.45) / (1.18 - 0.45));
      return base * o.k * scale;
    }

    function capacity(above) {
      return still ? Math.min(3, Math.ceil(models.length / 2)) : 2;
    }

    function lane(above) {
      // Ogni ingresso avviene a destra, ogni uscita a sinistra: l'ordine
      // è permanente, non occorre ricreare e ordinare liste a ogni frame.
      return lanes[above ? 0 : 1];
    }

    function depth(above) {
      var k = DEPTHS[depthCursor[above ? 0 : 1] % DEPTHS.length];
      // Il piano lontano su telefono resta leggibile.
      return wide.matches ? k : Math.max(0.60, k);
    }

    function velocity(o) {
      return o.v == null ? speed * o.k : o.v;
    }

    function size(o) {
      var side = visualSide(o);
      var k = Math.sqrt(o.ratio);
      o.w = side * k;
      o.h = side / k;
      o.el.style.width = o.w.toFixed(1) + "px";
      o.el.style.zIndex = Math.round(o.k * 20) + (o.k > TITLE ? 51 : 0);
      // Rettangolo esterno della sagoma ruotata: distanza conservativa.
      var a = o.rot * Math.PI / 180;
      o.halfW = (Math.abs(o.w * Math.cos(a)) + Math.abs(o.h * Math.sin(a))) / 2;
      placeY(o);
    }

    // altezza: dentro la propria fascia, fra navbar e titolo o fra titolo e
    // fondo. o.f (0-1) dice dove; se l'oggetto è più alto della fascia, sopra
    // si infila un po' dietro la navbar e sotto esce dal bordo
    function placeY(o) {
      var a = o.rot * Math.PI / 180;
      var half = (Math.abs(o.h * Math.cos(a)) + Math.abs(o.w * Math.sin(a))) / 2;
      var gap = wide.matches ? titleGap : title.offsetHeight / 2;
      var bar = wide.matches ? navBottom : nav.getBoundingClientRect().bottom;
      var lo, hi;
      if (o.above) {
        hi = C - gap - half;
        lo = Math.max(bar + half - 60, Math.min(bar + half + 12, hi));
        // Non invade la fascia del titolo, anche con una sagoma alta.
        lo = Math.min(lo, hi);
        hi = Math.max(lo, hi);
      } else {
        lo = C + gap + half;
        hi = Math.max(lo, H - half - 12);
      }
      o.y = lerp(lo, hi, o.f);
    }

    // nuovo passaggio: altra altezza e altra inclinazione
    function vary(o) {
      o.f = (o.f + 0.618) % 1;
      o.rot = rand(-o.tilt, o.tilt);
      size(o);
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
        labelWidth = 0;
      }
      label.classList.toggle("is-on", !!o);
    }

    function updateHot() {
      var found = null;
      if (pointer) {
        // La Hero desktop è fissa: durante il moto degli oggetti si usano
        // le coordinate del puntatore già calcolate dal relativo evento.
        var px = pointer.localX, py = pointer.localY;
        if (!wide.matches || px == null) {
          var r = hero.getBoundingClientRect();
          px = pointer.x - r.left;
          py = pointer.y - r.top;
        }
        items.forEach(function (o) {
          if (hits(o, px, py) && (!found || o.k > found.k)) found = o;
        });
      }
      setHot(found);
      positionLabel();
    }

    // Il cursore deve essere indipendente dal tick lento dei prodotti.
    // La larghezza si misura solo quando cambia il testo della pill.
    function positionLabel() {
      if (!hot || !pointer) return;
      if (!labelWidth) labelWidth = label.offsetWidth;
      var x = Math.max(8, Math.min(pointer.x + 11, W - labelWidth - 8));
      var y = Math.max(8, pointer.y - 31);
      var transform = wide.matches
        ? "translate3d(" + x + "px, " + y + "px, 0)"
        : "translate(" + x + "px, " + y + "px)";
      if (label.style.transform !== transform) label.style.transform = transform;
    }

    /* Telefono e tablet: un cursore finto passa da un prodotto all'altro e,
       come quello vero su desktop, si porta dietro la pill col nome (5 secondi
       per prodotto). Si muove come una mano: va verso il prodotto con un gesto
       ad arco, veloce al centro e frenato alla fine, lo supera di poco e si
       corregge; poi lo insegue con un filo di ritardo, cambiando ogni tanto
       punto, e tra un prodotto e l'altro si ferma. */
    var TAG = 5;
    var tag = document.createElement("span");
    tag.className = "hero-tag";
    tag.setAttribute("aria-hidden", "true");
    tag.innerHTML = '<svg viewBox="0 0 18 25" width="18" height="25"><path d="M1.5 1.6v17.6l4.1-3.9 2.7 6.4 3.3-1.4-2.7-6.2h5.7z" fill="#000" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg><span></span>';
    box.appendChild(tag);
    var tagName = tag.lastChild;
    var cookies = document.querySelector("[data-cookie-banner]");
    var hand = { x: -1, y: 0, vx: 0, vy: 0, t: rand(0, 9) }; // il cursore
    var move = null;    // gesto in corso verso un prodotto
    var tagged = null;  // prodotto inseguito
    var spot = null;    // punto del prodotto su cui sta, dal suo centro
    var aim = null;     // dove si sta spostando: spot ci arriva con calma
    var wait = 1, left = 0, hop = 0, sway = 0, turn = 0;
    var stroll = null;  // passeggiata verso il prossimo prodotto leggibile

    function hideTag(pause) {
      tagged = move = stroll = null;
      wait = pause;
      tag.classList.remove("is-on");
    }

    // quanto è larga la pill di un prodotto. Il nome che si sta leggendo torna
    // subito al suo posto
    function pillOf(o) {
      if (!o.thing.pill) {
        var shown = tagName.textContent;
        tagName.textContent = o.name;
        o.thing.pill = tagName.offsetWidth;
        tagName.textContent = shown;
      }
      return o.thing.pill;
    }

    // px di pill fuori dallo schermo con il cursore in x (la pill comincia 11px
    // più a destra), oltre al decimo che si può perdere senza danni
    function cut(o, x) {
      var w = pillOf(o);
      return Math.max(0, x + 11 + w - W, -x - 11) - w * 0.1;
    }

    // il prodotto mostrato da più tempo, fra quelli su cui la pill si legge
    // appena il cursore arriva e resta leggibile per almeno STAY secondi
    var STAY = 3, REACH = 0.8; // REACH: durata media del gesto
    function pickTag() {
      var best = null;
      // il banner dei cookie copre i prodotti in basso
      var covered = cookies && cookies.offsetHeight > 0 && getComputedStyle(cookies).visibility !== "hidden";
      // Sugli schermi molto stretti il nome ha meno spazio: è meglio mostrarlo
      // per un tempo un po' più breve che escludere sempre certi prodotti.
      var minStay = W <= 360 ? 1.8 : STAY;
      items.forEach(function (o) {
        var end = o.x - (still ? 0 : velocity(o) * (minStay + REACH));
        if (covered && !o.above) return;
        if (!o.el.classList.contains("is-on") || end < -o.w * 0.3) return;
        if (o.thing.turn && o.thing.turn >= turn - 1) return; // escludi gli ultimi due prodotti
        if (o.x > W / 2 && cut(o, o.x - (still ? 0 : velocity(o) * REACH)) > 0) return;
        if (!best || (o.thing.turn || 0) < (best.thing.turn || 0)) best = o;
      });
      return best;
    }

    // Nessun nome leggibile: la mano non resta ferma, si avvia con calma verso
    // il punto in cui lo sarà il prossimo prodotto che entra
    function startStroll() {
      var best = null, soon = Infinity;
      items.forEach(function (o) {
        if (o.thing.turn && o.thing.turn >= turn - 1) return;
        var at = W - 11 - pillOf(o) * 0.9 + velocity(o) * REACH; // leggibile da qui in poi
        var time = (o.x - at) / (velocity(o));
        if (time > 0 && time < soon) { soon = time; best = { x: at, y: o.y }; }
      });
      var x = best ? best.x + rand(-30, 20) : W * rand(0.35, 0.65);
      var y = best ? best.y + rand(-25, 25) : hand.y + rand(-60, 60);
      // già lì vicino: un giro largo, altrimenti sembrerebbe ferma
      if (Math.hypot(x - hand.x, y - hand.y) < 60) x = hand.x > W / 2 ? hand.x - rand(60, 110) : hand.x + rand(60, 110);
      var dx = x - hand.x, dy = y - hand.y, d = Math.hypot(dx, dy) || 1;
      var bow = d * rand(0.1, 0.2) * (Math.random() < 0.5 ? -1 : 1);
      // non più veloce di una mano tranquilla; dopo ne parte un'altra
      stroll = { x: hand.x, y: hand.y, dx: dx, dy: dy, nx: -dy / d * bow, ny: dx / d * bow, p: 0, time: Math.max(1.1, Math.min(2.6, d / 110)) };
    }

    // un punto pieno del PNG, verso destra così la pill copre poco il prodotto,
    // e con la pill dentro lo schermo e lontana da navbar e titolo. near: vicino
    // al punto di prima
    function findSpot(o, near) {
      var a = o.rot * Math.PI / 180, best = { x: 0, y: 0 }, cost = Infinity;
      var top = o.above ? nav.getBoundingClientRect().bottom + 42 : C + title.offsetHeight / 2 + 40;
      var bottom = o.above ? C - title.offsetHeight / 2 - 14 : H - 30;
      for (var i = 0; i < 40; i++) {
        var u = rand(-0.12, 0.34) * o.w, v = rand(-0.42, 0.36) * o.h;
        var p = { x: u * Math.cos(a) - v * Math.sin(a), y: u * Math.sin(a) + v * Math.cos(a) };
        var c = Math.max(0, top - o.y - p.y) + Math.max(0, o.y + p.y - bottom);
        if (!hits(o, o.x + p.x, o.y + p.y)) c += 60;
        c += 3 * Math.max(0, cut(o, o.x + p.x - (near || still ? 0 : velocity(o) * REACH)));
        if (near) c += Math.max(0, Math.hypot(p.x - near.x, p.y - near.y) - o.w * 0.2);
        if (c < cost) { cost = c; best = p; }
        if (!c) break;
      }
      return best;
    }

    function startMove(o) {
      if (hand.x === -1) { hand.x = W + 30; hand.y = H * 0.62; } // entra da destra
      spot = aim = findSpot(o);
      var dx = o.x + spot.x - hand.x, dy = o.y + spot.y - hand.y, d = Math.hypot(dx, dy) || 1;
      var over = Math.min(14, d * rand(0.02, 0.07));
      move = {
        x: hand.x, y: hand.y, p: 0,
        // più lontano e più piccolo è il bersaglio, più dura il gesto
        time: 0.34 + 0.17 * Math.log(1 + 2 * d / Math.min(o.w, o.h)) / Math.LN2 + rand(0, 0.12),
        bend: d * rand(0.07, 0.17) * (Math.random() < 0.5 ? -1 : 1),
        nx: -dy / d, ny: dx / d,
        ox: dx / d * over, oy: dy / d * over
      };
    }

    function runTag(dt) {
      if (wide.matches) return;
      hand.t += dt;
      if (hot && tagged) hideTag(0.7); // un tocco vero ha la precedenza
      if (!tagged) {
        // la mano si ferma e aspetta
        wait -= dt;
        var next = wait <= 0 && !hot && pickTag();
        if (!next && wait <= 0 && !hot && hand.x !== -1 && !still && !stroll) startStroll();
        if (stroll) {
          stroll.p = Math.min(1, stroll.p + dt / stroll.time);
          var g = stroll.p * stroll.p * (3 - 2 * stroll.p), arc = Math.sin(Math.PI * g);
          var wx = stroll.x + stroll.dx * g + stroll.nx * arc, wy = stroll.y + stroll.dy * g + stroll.ny * arc;
          if (dt) { hand.vx = (wx - hand.x) / dt; hand.vy = (wy - hand.y) / dt; }
          hand.x = wx;
          hand.y = wy;
          if (stroll.p === 1) stroll = null;
        } else {
          hand.vx *= Math.exp(-7 * dt);
          hand.vy *= Math.exp(-7 * dt);
          hand.x += hand.vx * dt;
          hand.y += hand.vy * dt;
        }
        if (next) {
          tagged = next;
          stroll = null;
          next.thing.turn = ++turn;
          left = TAG;
          startMove(next);
        }
      }
      if (tagged) {
        var o = tagged;
        if (still && move) move.p = 1;
        if (move) {
          move.p = Math.min(1, move.p + dt / move.time);
          // curva di un gesto della mano: accelera in fretta, frena a lungo
          var q = Math.pow(move.p, 0.86), e = q * q * q * (10 + q * (6 * q - 15));
          var bow = Math.sin(Math.PI * e) * move.bend;
          var x = lerp(move.x, o.x + spot.x + move.ox, e) + move.nx * bow;
          var y = lerp(move.y, o.y + spot.y + move.oy, e) + move.ny * bow;
          if (dt) { hand.vx = (x - hand.x) / dt; hand.vy = (y - hand.y) / dt; }
          hand.x = x;
          hand.y = y;
          if (move.p === 1) { move = null; sway = 0; hop = rand(0.9, 1.7); }
        } else {
          hop -= dt;
          if (hop <= 0) { aim = findSpot(o, aim); hop = rand(0.8, 2.1); }
          var ease = 1 - Math.exp(-6 * dt);
          spot = { x: lerp(spot.x, aim.x, ease), y: lerp(spot.y, aim.y, ease) };
          // la mano non tiene un passo costante: resta indietro e recupera
          sway = Math.min(1, sway + dt);
          var side = Math.min(o.w, o.h) * sway;
          var ax = o.x + spot.x + side * (0.07 * Math.sin(hand.t * 1.9) + 0.04 * Math.sin(hand.t * 4.3 + 1));
          var ay = o.y + spot.y + side * (0.05 * Math.sin(hand.t * 1.4 + 2) + 0.03 * Math.sin(hand.t * 3.7));
          // molla smorzata: raggiunge il punto senza scatti, un po' in ritardo
          var f = 7.5, n = Math.max(1, Math.ceil(dt / 0.017));
          for (var i = 0; i < n; i++) {
            hand.vx += (f * f * (ax - hand.x) - 2 * f * hand.vx) * dt / n;
            hand.vy += (f * f * (ay - hand.y) - 2 * f * hand.vy) * dt / n;
            hand.x += hand.vx * dt / n;
            hand.y += hand.vy * dt / n;
          }
        }
        // la pill si accende quando il cursore tocca il prodotto e lei si legge
        if (left === TAG && (!move || (hits(o, hand.x, hand.y) && cut(o, hand.x) <= 0))) {
          tagName.textContent = o.name;
          tag.classList.add("is-on");
          left -= 0.001;
        } else if (left < TAG) left -= dt;
        // finito il tempo (se c'è già un altro nome leggibile, altrimenti resta
        // qui), o la pill sta uscendo a sinistra con il prodotto
        if ((left <= 0 && (still || pickTag())) || (left < TAG && !move && hand.x < W / 2 && cut(o, hand.x) > 0)) hideTag(rand(0.25, 0.7));
      }
      // la mano non è mai del tutto ferma
      var sx = Math.sin(hand.t * 1.3) * 1.1 + Math.sin(hand.t * 3.1 + 1) * 0.5;
      var sy = Math.sin(hand.t * 1.7 + 2) * 1.1 + Math.sin(hand.t * 3.7) * 0.4;
      if (hand.x !== -1) tag.style.transform = "translate(" + (hand.x + sx).toFixed(2) + "px, " + (hand.y + sy).toFixed(2) + "px)";
    }

    // con le animazioni ridotte niente cursore: prodotti fermi, nomi a turno
    if (still) tag.classList.add("is-still");
    if (still) setInterval(function () { if (visible && !document.hidden) runTag(0.25); }, 250);

    function transformAt(o, x) {
      var xy = (x - o.w / 2).toFixed(2) + "px, " + (o.y - o.h / 2).toFixed(2) + "px";
      return (wide.matches ? "translate3d(" + xy + ", 0)" : "translate(" + xy + ")") + " rotate(" + o.rot.toFixed(2) + "deg)";
    }

    function syncMotion(o) {
      var m = o.motion;
      if (!m || m.animation.currentTime == null) return;
      var t = Math.max(0, Math.min(m.duration, Number(m.animation.currentTime)));
      if (!isFinite(t)) return;
      o.x = lerp(m.from, m.to, t / m.duration);
      o.v = m.nominal * m.rate;
    }

    function stopMotion(o) {
      if (!o.motion) return;
      syncMotion(o);
      o.el.style.transform = transformAt(o, o.x);
      o.motion.animation.cancel();
      o.motion = null;
    }

    function setRate(o, rate) {
      var m = o.motion;
      if (!m || Math.abs(rate - m.rate) < 0.008) return;
      // updatePlaybackRate sincronizza la posizione del compositor.
      if (typeof m.animation.updatePlaybackRate === "function") m.animation.updatePlaybackRate(rate);
      else m.animation.playbackRate = rate;
      m.rate = rate;
    }

    function draw(o) {
      if (useNative() && entered && visible && !document.hidden) {
        if (o.motion) return;
        var from = o.x, to = -o.halfW - 1, nominal = speed * o.k;
        if (from > to && nominal > 0) {
          try {
            var duration = (from - to) * 1000 / nominal;
            var animation = o.el.animate([
              { transform: transformAt(o, from) }, { transform: transformAt(o, to) }
            ], { duration: duration, easing: "linear", fill: "forwards" });
            o.motion = { animation: animation, from: from, to: to, duration: duration, nominal: nominal, rate: 1 };
            setRate(o, Math.max(0.01, Math.min(1, velocity(o) / nominal)));
            return;
          } catch (e) {
            nativeFailed = true;
            items.forEach(stopMotion);
          }
        }
      }
      o.el.style.transform = transformAt(o, o.x);
    }

    // Un nuovo oggetto più veloce entra solo quando può arrivare a sinistra
    // senza raggiungere la sagoma davanti. La verifica vale per tutta la
    // fascia, non soltanto per l'oggetto più vicino all'ingresso.
    function canSpawn(above, k) {
      var list = lane(above);
      if (!bench.length || (wide.matches && items.length >= 5)) return false;
      // Desktop: anticipa il ricambio quando la prima sagoma sta uscendo.
      // Massimo un ingresso extra per volta; su mobile resta il limite di 4.
      var early = wide.matches && list.length === 2 && list[0].x + list[0].halfW <= W * 0.24;
      if (list.length >= capacity(above) && !early) return false;
      var v = speed * k;
      return list.every(function (o) {
        var right = o.x + o.halfW;
        var aheadSpeed = Math.max(speed * o.k * 0.5, velocity(o));
        var remaining = Math.max(0, (right + spacing) / aheadSpeed);
        return W - right >= spacing + Math.max(0, v - aheadSpeed) * remaining;
      });
    }

    function spawn(above, initialX) {
      if (!bench.length) return null;
      var k = depth(above);
      if (initialX == null && !canSpawn(above, k)) return null;
      depthCursor[above ? 0 : 1]++;
      var o = { k: k, above: above, f: Math.random(), x: 0, pace: 1, v: speed * k };
      swap(o);
      vary(o);
      o.x = initialX == null ? W + o.halfW : initialX;
      items.push(o);
      lane(above).push(o);
      if (entered && o.ready) o.ready(false);
      draw(o);
      return o;
    }

    function release(o) {
      if (!o.thing) return;
      if (hot === o) setHot(null);
      if (tagged === o) hideTag(0.4);
      stopMotion(o);
      o.thing.el.style.transition = "none";
      o.thing.el.classList.remove("is-on");
      bench.push(o.thing);
      var list = lane(o.above), i = list.indexOf(o);
      if (i !== -1) list.splice(i, 1);
      o.thing = null;
      o.ready = null;
    }

    function frame(t) {
      raf = 0;
      var dt = Math.min(0.05, (t - (last || t)) / 1000);
      last = t;
      [true, false].forEach(function (above) {
        var ahead = null;
        lane(above).forEach(function (o) {
          var target = o === hot ? 0.65 : 1;
          o.pace += (target - o.pace) * Math.min(1, dt * 6);
          var v = speed * o.k * o.pace, minX = -Infinity;
          if (ahead) {
            minX = ahead.x + ahead.halfW + spacing + o.halfW;
            // Decelerazione anticipata: resta il parallasse, senza sorpassi.
            v = Math.min(v, ahead.v + Math.max(0, o.x - minX) / 0.9);
          }
          var oldX = o.x;
          o.x = Math.max(minX, oldX - v * dt);
          o.v = dt ? Math.max(0, (oldX - o.x) / dt) : v;
          ahead = o;
        });
      });
      for (var i = items.length - 1; i >= 0; i--) {
        var o = items[i];
        if (o.x + o.halfW <= 0) {
          release(o);
          items.splice(i, 1);
        }
      }
      [true, false].forEach(function (above) { spawn(above); });
      items.forEach(draw);
      updateHot();
      runTag(dt);
      play();
    }

    // Tick di controllo a circa 25 Hz. I fotogrammi intermedi sono prodotti
    // dal browser: niente scritture di transform a ogni RAF su Safari.
    function nativeFrame(t) {
      raf = 0;
      if (!visible || document.hidden) { items.forEach(stopMotion); return; }
      if (!entered) { play(); return; }
      // Anche tra un tick di controllo e l'altro, la pill segue il mouse
      // ad ogni fotogramma, senza toccare le animazioni native degli oggetti.
      if (last && t - last < 40) { positionLabel(); play(); return; }
      var dt = last ? Math.min(0.2, (t - last) / 1000) : 0.04;
      last = t;
      items.forEach(draw);
      if (!useNative()) { last = 0; play(); return; }
      items.forEach(syncMotion);
      updateHot();
      [true, false].forEach(function (above) {
        var ahead = null;
        lane(above).forEach(function (o) {
          var nominal = speed * o.k;
          o.pace += ((o === hot ? 0.65 : 1) - o.pace) * Math.min(1, dt * 6);
          var v = nominal * o.pace;
          if (ahead) {
            var minX = ahead.x + ahead.halfW + spacing + o.halfW;
            if (o.x < minX) {
              stopMotion(o);
              o.x = Math.max(o.x, minX);
              draw(o);
            }
            // Stima conservativa fino all'uscita di chi precede: niente
            // sorpassi nemmeno se JavaScript resta occupato per qualche frame.
            var time = Math.max(0.1, (ahead.x + ahead.halfW + 1) / Math.max(1, ahead.v));
            v = Math.min(v, ahead.v + Math.max(0, o.x - minX) / time);
          }
          setRate(o, Math.max(0.01, v / nominal));
          o.v = o.motion ? nominal * o.motion.rate : v;
          ahead = o;
        });
      });
      for (var i = items.length - 1; i >= 0; i--) {
        var o = items[i];
        if (o.x + o.halfW <= 0) { release(o); items.splice(i, 1); }
      }
      [true, false].forEach(function (above) { spawn(above); });
      play();
    }

    function play() {
      if (!raf && visible && !still && !document.hidden) raf = requestAnimationFrame(useNative() ? nativeFrame : frame);
    }

    // Prepariamo proporzioni e maschera alpha anche per i prodotti in attesa,
    // al caricamento dell'immagine, non quando entrano nel fotogramma.
    function prepareModel(m) {
      if (m.maskReady || !m.img.naturalWidth) return;
      m.ratio = m.img.naturalWidth / m.img.naturalHeight || m.ratio;
      readMask(m);
      m.maskReady = true;
    }

    function build() {
      models.forEach(function (m) {
        if (m.img.complete && m.img.naturalWidth) prepareModel(m);
        else m.img.addEventListener("load", function () { prepareModel(m); }, { once: true });
        bench.push(m);
      });
      bench.sort(function () { return Math.random() - 0.5; });
      var count = Math.max(capacity(true), capacity(false));
      for (var i = 0; i < count; i++) {
        [true, false].forEach(function (above) {
          var n = capacity(above);
          if (!bench.length || i >= n) return;
          var fraction = n === 1 ? (above ? 0.7 : 0.28) : (i + (above ? 0.55 : 0.28)) / n;
          var list = lane(above);
          var ahead = list[list.length - 1];
          var o = spawn(above, W * fraction);
          if (ahead) {
            o.x = Math.max(o.x, ahead.x + ahead.halfW + o.halfW + spacing);
            draw(o);
          }
        });
      }
    }

    // entrata: i prodotti compaiono uno alla volta, in ordine sparso
    function enter() {
      items.slice().sort(function () { return Math.random() - 0.5; }).forEach(function (o, i) {
        o.el.style.transition = "none";
        o.el.classList.remove("is-on");
        o.el.offsetWidth; // applica subito la trasparenza
        o.el.style.transition = wide.matches
          ? "opacity 0.9s ease " + (0.2 + i * 0.28 + rand(0, 0.12)).toFixed(2) + "s"
          : "opacity 0.6s ease " + (i * 0.14).toFixed(2) + "s";
      });
      // due fotogrammi: la pagina è già disegnata quando parte la dissolvenza
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          entered = true;
          items.forEach(function (o) { if (o.ready) o.ready(); });
        });
      });
    }

    // Preferisce i prodotti in attesa compatibili con la dimensione del
    // piano, ma dopo due rinvii il primo entra comunque: nessuno resta escluso.
    function next(o) {
      var best = 0;
      if ((bench[0].skips || 0) < 2) {
        var eligible = bench.findIndex(function (m) {
          return m.px * 1.2 >= visualSide(o) * Math.sqrt(m.ratio || 1);
        });
        if (eligible >= 0) best = eligible;
      }
      bench.slice(0, best).forEach(function (m) { m.skips = (m.skips || 0) + 1; });
      var m = bench.splice(best, 1)[0];
      m.skips = 0;
      return m;
    }

    // il posto o passa al primo oggetto in panchina
    function swap(o) {
      if (o.thing) release(o);
      var m = o.thing = next(o);
      o.el = m.el;
      o.img = m.img;
      o.name = m.name;
      o.tilt = m.tilt;
      o.mask = m.mask;
      o.ratio = m.ratio || 1;
      function ready(drawNow) {
        if (o.thing !== m) return;
        prepareModel(m);
        o.mask = m.mask;
        if (o.ratio !== m.ratio) {
          stopMotion(o);
          o.ratio = m.ratio;
          size(o);
        }
        if (drawNow !== false) draw(o);
        m.el.classList.add("is-on");
      }
      if (m.img.complete && m.img.naturalWidth) o.ready = ready;
      else {
        o.ready = null;
        m.img.addEventListener("load", function () {
          if (o.thing !== m) return;
          o.ready = ready;
          if (entered) ready();
        }, { once: true });
      }
    }

    measure();
    build();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () {
      items.concat(bench).forEach(function (o) { (o.thing || o).pill = 0; });
      measure();
      items.forEach(draw);
    });
    enter();
    play();
    // tornando indietro da un'altra pagina il browser la ripresenta com'era
    window.addEventListener("pageshow", function (e) { if (e.persisted) { items.forEach(stopMotion); last = 0; enter(); play(); } });

    hero.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      pointer = { x: e.clientX, y: e.clientY };
      if (wide.matches) {
        var r = hero.getBoundingClientRect();
        pointer.localX = e.clientX - r.left;
        pointer.localY = e.clientY - r.top;
      }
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
      if (pointer && wide.matches) {
        var r = hero.getBoundingClientRect();
        pointer.localX = pointer.x - r.left;
        pointer.localY = pointer.y - r.top;
      }
      items.forEach(draw);
    });
    document.addEventListener("visibilitychange", function () {
      if (document.hidden) items.forEach(stopMotion);
      last = 0;
      play();
    });
    onHeroVisible = function (on) {
      visible = on;
      last = 0;
      if (!on) { items.forEach(stopMotion); pointer = null; setHot(null); hideTag(0.8); }
      play();
    };
  })();

  /* ---------- Archivio: le card compaiono e spariscono in dissolvenza ----------
     Ogni volta che una card entra nello schermo compare, quando ne esce (in
     basso o dietro la navbar) svanisce, pronta a ricomparire. */
  (function () {
    var cards = document.querySelectorAll(".projects li");
    if (!cards.length) return;
    if (!("IntersectionObserver" in window)) {
      cards.forEach(function (li) { li.classList.add("is-in"); });
      return;
    }
    var bar = Math.round(document.querySelector(".navbar").getBoundingClientRect().bottom);
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (e) { e.target.classList.toggle("is-in", e.intersectionRatio >= 0.15); });
    }, { threshold: [0, 0.15], rootMargin: -bar + "px 0px 0px 0px" });
    cards.forEach(function (li) { seen.observe(li); });
  })();

  /* ---------- Pagina di un progetto: foto e miniature ----------
     Desktop: la miniatura cambia la foto in dissolvenza. Telefono: le foto si
     scorrono col dito e le miniature seguono. */
  document.querySelectorAll("[data-shots]").forEach(function (sheet) {
    var row = sheet.querySelector(".shots");
    var shots = Array.prototype.slice.call(row.children);
    var thumbs = Array.prototype.slice.call(sheet.querySelectorAll(".shot-thumbs button"));
    function show(i) {
      shots.forEach(function (s, k) { s.classList.toggle("is-on", k === i); });
      thumbs.forEach(function (t, k) {
        if (k === i) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
      });
      now = shots[i];
      shots.forEach(function (s) { s.tabIndex = s === now && canZoom(s) ? 0 : -1; });
      row.classList.toggle("can-zoom", canZoom(now));
    }

    // clic sulla foto: a tutto schermo, nelle sue proporzioni originali
    var byKey = false, now = shots[0], viewer = document.createElement("dialog");
    function canZoom(s) { return !!viewer.showModal && !s.classList.contains("is-empty"); }
    function zoom(e) {
      if (!canZoom(now)) return;
      byKey = !!e && e.type === "keydown";
      var big = document.createElement("img");
      big.src = now.currentSrc || now.src;
      big.alt = now.alt;
      big.className = now.classList.contains("is-cut") ? "is-cut" : "";
      big.style.setProperty("--w", now.getAttribute("width"));
      big.style.setProperty("--h", now.getAttribute("height"));
      viewer.replaceChildren(close, big);
      viewer.showModal();
      // il browser selezionerebbe la X, disegnandole attorno un contorno
      viewer.focus();
    }
    var close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", (en ? "Close photo" : "Chiudi la foto"));
    close.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
    viewer.className = "viewer";
    viewer.tabIndex = -1;
    // chi usa la tastiera torna sulla foto; col mouse o col dito niente contorno
    viewer.addEventListener("close", function () {
      if (!byKey && document.activeElement) document.activeElement.blur();
    });
    viewer.setAttribute("aria-label", (en ? "Full screen photo" : "Foto a tutto schermo"));
    viewer.addEventListener("click", function () { viewer.close(); });
    document.body.appendChild(viewer);
    shots.forEach(function (s) {
      if (canZoom(s)) { s.setAttribute("role", "button"); s.setAttribute("aria-label", (en ? "Enlarge: " : "Ingrandisci: ") + s.alt); }
    });
    row.addEventListener("click", zoom);
    row.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); zoom(e); }
    });
    show(0);

    // pronte prima che servano
    if (shots.length > 1) window.addEventListener("load", function () { shots.forEach(function (s) { s.loading = "eager"; }); });
    thumbs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        if (wide.matches) show(i);
        else row.scrollTo({ left: i * row.clientWidth, behavior: still ? "instant" : "smooth" });
      });
    });
    row.addEventListener("scroll", function () {
      if (!wide.matches) show(Math.max(0, Math.min(shots.length - 1, Math.round(row.scrollLeft / (row.clientWidth || 1)))));
    }, { passive: true });
  });

  /* ---------- Card che si girano (processo) ---------- */
  document.querySelectorAll("[data-flip]").forEach(function (card) {
    var faces = card.querySelectorAll(".flip-face"), turning = 0;
    card.addEventListener("click", function () {
      // su telefono la card è in 3D solo mentre gira (vedi blocks.css)
      if (!card.classList.contains("is-turning")) {
        card.classList.add("is-turning", "is-ready");
        card.offsetWidth; // posizione di partenza, senza animarla
        card.classList.remove("is-ready");
      }
      clearTimeout(turning);
      turning = setTimeout(function () { card.classList.remove("is-turning"); }, 800);
      var back = card.classList.toggle("is-flipped");
      card.setAttribute("aria-pressed", back);
      faces[0].setAttribute("aria-hidden", back);
      faces[1].setAttribute("aria-hidden", !back);
    });
  });

  /* ---------- Tecnologie, progetti e servizi: una card aperta per fila ---------- */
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
