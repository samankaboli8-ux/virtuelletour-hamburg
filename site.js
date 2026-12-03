/* Globale Seitenlogik: Smooth Scroll, Mobile-Menü, aktiver Menüpunkt, Footer-Jahr */
(function () {
  /* ---- Smooth Scroll mit Lenis (lenis.min.js, lokal gehostet) ----
     Bei "Bewegung reduzieren" bleibt Lenis aus, dann scrollt alles nativ. */
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lenis = null;
  if (!reduce && typeof Lenis === 'function') {
    lenis = new Lenis({
      lerp: 0.18,              // Dämpfung: höher = straffer (Standard 0.1 war zu weich)
      autoRaf: true,           // eigene Animationsschleife
      anchors: true,           // Sprungmarken (#id) weich anfahren, scroll-padding-top wird beachtet
      allowNestedScroll: true  // scrollbare Bereiche (z. B. Mobile-Menü) scrollen weiter für sich
    });
    window.lenis = lenis;
    /* Während des Preloaders scrollt nichts */
    if (document.documentElement.classList.contains('has-intro')) {
      lenis.stop();
      setTimeout(function () { lenis.start(); }, 1600);
    }
  }

  /* Element mittig in den Viewport scrollen: per Lenis, ohne Lenis nativ */
  window.scrollToCenter = function (el) {
    if (!el) return;
    if (!lenis) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    var rect = el.getBoundingClientRect();
    lenis.scrollTo(rect.top + window.pageYOffset - Math.max(0, (window.innerHeight - rect.height) / 2));
  };

  var burger = document.querySelector('.burger');
  var links = document.getElementById('navLinks');
  if (burger && links) {
    burger.addEventListener('click', function () {
      var open = links.classList.toggle('open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    links.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        links.classList.remove('open');
        burger.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---- Branchen als Mega-Panel in der Leiste (ab 1001 px) ----
     Klick öffnet, beim Verlassen schließt es erst nach kurzer Verzögerung,
     damit der Mauszeiger in Ruhe hineinwandern kann. */
  var header = document.getElementById('siteHeader');
  var navbar = document.getElementById('navbar');
  var megaToggle = document.getElementById('megaToggle');
  var megaPanel = document.getElementById('megaPanel');

  function isDesktopNav() { return window.matchMedia('(min-width:1001px)').matches; }

  if (navbar && megaToggle && megaPanel) {
    var megaTimer = null;

    var setMega = function (open) {
      navbar.classList.toggle('is-mega', open);
      megaToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    megaToggle.addEventListener('click', function () {
      if (isDesktopNav()) setMega(!navbar.classList.contains('is-mega'));
    });
    navbar.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(megaTimer);
      megaTimer = setTimeout(function () { setMega(false); }, 260);
    });
    navbar.addEventListener('pointerenter', function () { clearTimeout(megaTimer); });
    document.addEventListener('click', function (e) {
      if (!navbar.contains(e.target)) setMega(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && navbar.classList.contains('is-mega')) { setMega(false); megaToggle.focus(); }
    });
    megaPanel.addEventListener('focusout', function (e) {
      if (!navbar.contains(e.relatedTarget)) setMega(false);
    });
    megaPanel.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { setMega(false); });
    });
  }

  /* ---- Kopfleiste: Glas wird dichter, sobald gescrollt wird; beim Abwärtsscrollen
     fährt sie weg, beim Aufwärtsscrollen kommt sie zurück. Sie bleibt stehen,
     solange ein Menü offen ist oder der Tastaturfokus in ihr liegt, und sie ist
     in den obersten 140 px immer sichtbar. ---- */
  if (header) {
    var lastY = Math.max(0, window.pageYOffset);
    var headTick = false;
    var SHOW_ABOVE = 140;
    var STEP = 6;

    var headUpdate = function () {
      headTick = false;
      var y = Math.max(0, window.pageYOffset);
      var dy = y - lastY;

      header.classList.toggle('is-scrolled', y > 8);

      if (y <= SHOW_ABOVE) { header.classList.remove('is-up'); lastY = y; return; }
      if (Math.abs(dy) < STEP) return;

      var blocked = (links && links.classList.contains('open')) ||
                    (navbar && navbar.classList.contains('is-mega')) ||
                    header.contains(document.activeElement);

      if (!blocked) header.classList.toggle('is-up', dy > 0);
      lastY = y;
    };

    window.addEventListener('scroll', function () {
      if (!headTick) { headTick = true; requestAnimationFrame(headUpdate); }
    }, { passive: true });

    headUpdate();
  }

  // Aktiven Menüpunkt anhand des Dateinamens markieren
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (page === '') page = 'index.html';
  document.querySelectorAll('#navLinks a[data-page], #megaPanel a[data-page]').forEach(function (a) {
    if (a.getAttribute('data-page') === page) a.setAttribute('aria-current', 'page');
  });
  // Liegt die Seite unter Branchen, wird auch der Menüpunkt selbst markiert
  if (megaToggle && megaPanel && megaPanel.querySelector('a[aria-current="page"]')) {
    megaToggle.classList.add('is-active');
  }


  /* ---- Google Street View: erst nach Klick laden (Datenschutz) ---- */
  document.querySelectorAll('.sv-embed[data-src]').forEach(function (box) {
    var btn = box.querySelector('.sv-embed__btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = box.getAttribute('data-src');
      f.title = box.getAttribute('data-title') || 'Google Street View';
      f.allowFullscreen = true;
      f.referrerPolicy = 'no-referrer-when-downgrade';
      box.querySelectorAll('picture, img, .sv-embed__btn').forEach(function (el) { el.remove(); });
      box.appendChild(f);
    });
  });

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  /* ---- Scroll-Reveal + Count-up (dezent) ---- */
  var reveals = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));
  var counters = Array.prototype.slice.call(document.querySelectorAll('.stat__num[data-count]'));

  function setFinal(el) {
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    el.textContent = (el.getAttribute('data-prefix') || '') + target + (el.getAttribute('data-suffix') || '');
  }
  function runCount(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';
    var target = parseFloat(el.getAttribute('data-count')) || 0;
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    var dur = 1100, start = null;
    function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3); // ease-out cubic
      el.textContent = prefix + Math.round(target * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = prefix + target + suffix;
    }
    requestAnimationFrame(step);
  }

  if (reduce || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
    counters.forEach(setFinal);
  } else {

    var io = new IntersectionObserver(function (entries, obs) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var el = entry.target;
        el.classList.add('is-visible');
        el.querySelectorAll && el.querySelectorAll('.stat__num[data-count]').forEach(runCount);
        if (el.matches('.stat__num[data-count]')) runCount(el);
        obs.unobserve(el);
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach(function (el) { io.observe(el); });
    // Zähler, die nicht selbst data-reveal sind, separat beobachten
    counters.forEach(function (el) {
      if (!el.hasAttribute('data-reveal') && !el.closest('[data-reveal]')) io.observe(el);
    });
  }

  /* ---- Vorher/Nachher-Slider (Möbel digital entfernen) ---- */
  var ba = document.getElementById('baSlider');
  if (ba) {
    var dragging = false;
    function setPos(pct) {
      pct = Math.max(0, Math.min(100, pct));
      ba.style.setProperty('--pos', pct + '%');
      ba.setAttribute('aria-valuenow', Math.round(pct));
    }
    function posFromEvent(clientX) {
      var rect = ba.getBoundingClientRect();
      setPos(((clientX - rect.left) / rect.width) * 100);
    }
    ba.addEventListener('pointerdown', function (e) {
      dragging = true;
      ba.setPointerCapture && ba.setPointerCapture(e.pointerId);
      posFromEvent(e.clientX);
    });
    ba.addEventListener('pointermove', function (e) {
      if (dragging) posFromEvent(e.clientX);
    });
    ba.addEventListener('pointerup', function () { dragging = false; });
    ba.addEventListener('pointercancel', function () { dragging = false; });
    ba.addEventListener('keydown', function (e) {
      var cur = parseFloat(ba.getAttribute('aria-valuenow')) || 50;
      if (e.key === 'ArrowLeft') { setPos(cur - 4); e.preventDefault(); }
      else if (e.key === 'ArrowRight') { setPos(cur + 4); e.preventDefault(); }
      else if (e.key === 'Home') { setPos(0); e.preventDefault(); }
      else if (e.key === 'End') { setPos(100); e.preventDefault(); }
    });
  }
  /* ---- Footer-Wordmark: fährt beim letzten Scrollen von unten hoch und bleibt angeschnitten stehen ---- */
  var fmInner = document.querySelector('.footer-mark__inner');
  var fmFooter = document.querySelector('.site-footer');
  if (fmInner && fmFooter && !reduce) {
    var fmTick = false;
    var fmUpdate = function () {
      fmTick = false;
      var r = fmFooter.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (window.innerHeight - r.top) / Math.max(1, r.height)));
      var eased = 1 - Math.pow(1 - p, 2);
      fmInner.style.setProperty('--reveal', ((1 - eased) * 100).toFixed(2) + '%');
    };
    window.addEventListener('scroll', function () { if (!fmTick) { fmTick = true; requestAnimationFrame(fmUpdate); } }, { passive: true });
    window.addEventListener('resize', fmUpdate);
    window.addEventListener('load', fmUpdate);
    fmUpdate();
  }

  /* ---- Mobiler Anfrage-Balken: sichtbar zwischen Hero und CTA-Band, nicht im Footer ---- */
  var mobileCta = document.getElementById('mobileCta');
  if (mobileCta && 'IntersectionObserver' in window) {
    var heroEl = document.querySelector('.hero');
    var ctaBand = document.querySelector('.cta-band');
    var footEl = document.querySelector('.site-footer');
    var heroGone = false, ctaNear = false, footNear = false;
    var updateCta = function () {
      var show = heroGone && !ctaNear && !footNear;
      mobileCta.classList.toggle('is-visible', show);
      mobileCta.setAttribute('aria-hidden', show ? 'false' : 'true');
    };
    if (heroEl) new IntersectionObserver(function (en) {
      heroGone = !en[0].isIntersecting && en[0].boundingClientRect.bottom < 0; updateCta();
    }, { threshold: 0 }).observe(heroEl);
    if (ctaBand) new IntersectionObserver(function (en) {
      ctaNear = en[0].isIntersecting; updateCta();
    }, { rootMargin: '0px 0px 80px 0px' }).observe(ctaBand);
    /* Im Footer weicht der Balken, damit der Schriftzug am Seitenende frei steht */
    if (footEl) new IntersectionObserver(function (en) {
      footNear = en[0].isIntersecting; updateCta();
    }, { rootMargin: '0px 0px 80px 0px' }).observe(footEl);
  }
})();
