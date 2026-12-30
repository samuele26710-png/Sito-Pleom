/* ============================================================
   Pleom — menu del telefono, lingua, cookie, form contatti
   ============================================================ */

(function () {
  "use strict";

  // testi scritti da qui: italiano, o inglese nelle pagine in /en/
  var en = document.documentElement.lang === "en";

  /* ---------- Mobile nav ---------- */

  var toggle = document.querySelector(".nav-toggle");
  var mobileMenu = document.querySelector(".mobile-menu");
  // Phones: the menu panel sits behind the navbar at the navbar's height and
  // grows to its content height when open (CSS animates "height"), so its
  // shadow travels with the bottom edge.
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (mobileMenu) mobileMenu.style.height = open ? mobileMenu.scrollHeight + "px" : "";
  }
  if (toggle) {
    toggle.addEventListener("click", function () {
      setMenu(!document.body.classList.contains("menu-open"));
    });
    document.querySelectorAll(".mobile-menu a").forEach(function (a) {
      a.addEventListener("click", function () {
        setMenu(false);
      });
    });
  }

  // iPhone ingrandisce la pagina quando si tocca un campo con testo sotto i
  // 16px: qui si evita (lo zoom con due dita resta)
  if (/iP(hone|ad|od)/.test(navigator.userAgent)) {
    var view = document.querySelector('meta[name="viewport"]');
    view.content += ", maximum-scale=1";
  }

  /* ---------- Fondo della pagina grigio come il footer (blocks.css) ---------- */

  var foot = document.querySelector("footer");
  if (foot && "IntersectionObserver" in window) {
    new IntersectionObserver(function (list) {
      document.documentElement.classList.toggle("at-foot", list[list.length - 1].isIntersecting);
    }, { threshold: 0.2 }).observe(foot);
  }

  /* ---------- Lingua (menu a tendina nel footer) ---------- */

  document.querySelectorAll("[data-lang]").forEach(function (menu) {
    var here = menu.value;
    menu.addEventListener("change", function () {
      if (menu.value) window.location.href = menu.value;
    });
    // tornando indietro col browser il menu mostra di nuovo questa lingua
    window.addEventListener("pageshow", function () { menu.value = here; });
  });

  /* ---------- Cookie consent ---------- */

  var CONSENT_KEY = "pleom-cookie-consent";

  function getConsent() {
    try {
      return window.localStorage.getItem(CONSENT_KEY);
    } catch (err) {
      return null;
    }
  }

  function setConsent(value) {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch (err) {
      /* localStorage unavailable (private mode, etc.) — banner will just reappear next visit */
    }
    document.dispatchEvent(new CustomEvent("pleom:consent", { detail: { value: value } }));
  }

  /* Google Analytics 4: loaded only after the visitor accepts the cookies
     (banner below). Until then nothing is requested from Google; consent
     mode starts "denied" and no advertising features are used. */
  var GA_ID = "G-EYBZFYE5ZJ";
  var gaLoaded = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  gtag("consent", "default", {
    analytics_storage: "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied"
  });

  function startAnalytics() {
    gtag("consent", "update", { analytics_storage: "granted" });
    if (gaLoaded) return;
    gaLoaded = true;
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(script);
    gtag("js", new Date());
    gtag("config", GA_ID, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
  }

  // consent withdrawn: stop and remove the Analytics cookies (_ga, _ga_*)
  function stopAnalytics() {
    gtag("consent", "update", { analytics_storage: "denied" });
    var host = location.hostname.replace(/^www\./, "");
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name.indexOf("_ga") !== 0) return;
      ["", "; domain=" + host, "; domain=." + host].forEach(function (d) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + d;
      });
    });
  }

  if (getConsent() === "accepted") startAnalytics();

  var banner = document.querySelector("[data-cookie-banner]");
  if (banner) {
    if (!getConsent()) {
      banner.hidden = false;
    }
    var acceptBtn = banner.querySelector("[data-cookie-accept]");
    var rejectBtn = banner.querySelector("[data-cookie-reject]");
    if (acceptBtn) {
      acceptBtn.addEventListener("click", function () {
        setConsent("accepted");
        banner.hidden = true;
        startAnalytics();
      });
    }
    if (rejectBtn) {
      rejectBtn.addEventListener("click", function () {
        var wasAccepted = getConsent() === "accepted";
        setConsent("rejected");
        banner.hidden = true;
        if (wasAccepted) stopAnalytics();
      });
    }
    // "Preferenze cookie" in the footer: show the choice again
    document.querySelectorAll("[data-cookie-settings]").forEach(function (link) {
      link.addEventListener("click", function (e) {
        e.preventDefault();
        banner.hidden = false;
      });
    });
  }

  /* ---------- Inquiry form ---------- */

  // Sends to data-endpoint (e.g. a Formspree/Web3Forms URL) when it is set;
  // otherwise opens the visitor's mail client with the request prefilled.
  document.querySelectorAll("[data-inquiry-form]").forEach(function (form) {
    var status = form.querySelector(".form-status");
    var mailto = form.getAttribute("data-mailto");

    function say(text, isError) {
      status.textContent = text;
      status.classList.toggle("is-error", !!isError);
    }

    function openMail(data) {
      var body = [
        (en ? "Name: " : "Nome: ") + data.nome,
        "Email: " + data.email,
        (en ? "Company: " : "Azienda: ") + (data.azienda || "-"),
        (en ? "Type of request: " : "Tipo di richiesta: ") + data.tipo,
        "",
        data.messaggio
      ].join("\n");
      window.location.href =
        "mailto:" + mailto +
        "?subject=" + encodeURIComponent((en ? "Request from the website - " : "Richiesta dal sito - ") + data.tipo) +
        "&body=" + encodeURIComponent(body);
      say((en ? "Your mail app is opening: press send to submit your request." : "Si apre la tua app di posta: premi invio per mandarci la richiesta."));
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }
      var fd = new FormData(form);
      if (fd.get("_gotcha")) return;
      var data = {
        nome: fd.get("nome"),
        email: fd.get("email"),
        azienda: fd.get("azienda"),
        tipo: fd.get("tipo"),
        messaggio: fd.get("messaggio")
      };

      var endpoint = form.getAttribute("data-endpoint");
      if (!endpoint) {
        openMail(data);
        return;
      }

      form.classList.add("is-sending");
      say((en ? "Sending…" : "Invio in corso…"));
      fetch(endpoint, { method: "POST", body: fd, headers: { Accept: "application/json" } })
        .then(function (res) {
          if (!res.ok) throw new Error("bad response");
          form.reset();
          say((en ? "Thank you! We have received your request and will get back to you shortly." : "Grazie! Abbiamo ricevuto la tua richiesta e ti risponderemo a breve."));
        })
        .catch(function () {
          say((en ? "Sending failed. We are opening your mail app so you can send it directly." : "Invio non riuscito. Ti apriamo la mail per mandarcela direttamente."), true);
          openMail(data);
        })
        .then(function () {
          form.classList.remove("is-sending");
        });
    });
  });
})();
