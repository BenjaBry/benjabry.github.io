/* CYLO Guatemala — comportamiento del sitio (vanilla, sin dependencias) */
(function () {
  'use strict';

  document.documentElement.classList.add('js-ready');

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------- 1. Navegación móvil ---------- */
  function initNav() {
    var btn = $('#navToggle');
    var menu = $('#cyloMenu');
    if (!btn || !menu) return;
    btn.addEventListener('click', function () {
      var open = menu.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.classList.toggle('nav-open', open);
    });
    menu.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        menu.classList.remove('is-open');
        btn.setAttribute('aria-expanded', 'false');
        document.body.classList.remove('nav-open');
      }
    });
  }

  /* ---------- 2. Header al hacer scroll ---------- */
  function initHeaderScroll() {
    var header = $('.cylo-header');
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 3. Reveal ---------- */
  function initReveal() {
    var items = $$('.reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 4. FAQ ---------- */
  function initFaq() {
    $$('.faq-question').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var item = btn.closest('.faq-item');
        var isOpen = item.classList.contains('open');
        $$('.faq-item.open').forEach(function (i) {
          i.classList.remove('open');
          var q = $('.faq-question', i);
          if (q) q.setAttribute('aria-expanded', 'false');
        });
        if (!isOpen) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  /* ---------- 5. Carrusel de categorías ---------- */
  function initCarousel() {
    var carousel = $('#categoryCarousel');
    if (!carousel) return;
    var prev = $('#catPrev');
    var next = $('#catNext');
    var step = function () { return Math.max(240, Math.floor(carousel.clientWidth * 0.7)); };
    if (prev) prev.addEventListener('click', function () { carousel.scrollBy({ left: -step(), behavior: 'smooth' }); });
    if (next) next.addEventListener('click', function () { carousel.scrollBy({ left: step(), behavior: 'smooth' }); });
    var select = $('#categorySelect');
    if (select) select.addEventListener('change', function () { if (select.value) window.location.href = select.value; });
  }

  /* ---------- 6. Catálogo: búsqueda, filtro y orden ---------- */
  function initCatalog() {
    var root = $('#catalogRoot');
    if (!root) return;

    var cards = $$('.product-card', root);
    var sections = $$('.cat-section', root);
    var countEl = $('#catalogCount');
    var empty = $('#catalogEmpty');
    var input = $('#catalogSearch');
    var chips = $$('[data-filter]');
    var sort = $('#catalogSort');
    var params = new URLSearchParams(window.location.search);

    var state = { q: (params.get('q') || '').trim().toLowerCase(), cat: 'all' };

    function normalize(s) {
      return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }

    function apply() {
      var visible = 0;
      var q = normalize(state.q);

      sections.forEach(function (section) {
        var localVisible = 0;
        $$('.product-card', section).forEach(function (card) {
          var hay = normalize(card.getAttribute('data-search') || card.textContent);
          var matchesQ = !q || hay.indexOf(q) !== -1;
          var matchesCat = state.cat === 'all' || section.id === state.cat;
          var show = matchesQ && matchesCat;
          card.style.display = show ? '' : 'none';
          if (show) { visible++; localVisible++; }
        });
        section.style.display = localVisible ? '' : 'none';
      });

      if (countEl) countEl.textContent = visible + (visible === 1 ? ' producto' : ' productos');
      if (empty) empty.hidden = visible !== 0;
    }

    if (input) {
      var t;
      input.addEventListener('input', function () {
        state.q = input.value;
        clearTimeout(t);
        t = setTimeout(apply, 140);
      });
      var form = input.closest('form');
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          state.q = input.value;
          apply();
          var url = new URL(window.location.href);
          if (input.value.trim()) url.searchParams.set('q', input.value.trim());
          else url.searchParams.delete('q');
          history.replaceState(null, '', url);
        });
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener('click', function () {
        chips.forEach(function (c) { c.classList.remove('is-active'); c.setAttribute('aria-pressed', 'false'); });
        chip.classList.add('is-active');
        chip.setAttribute('aria-pressed', 'true');
        state.cat = chip.getAttribute('data-filter');
        apply();
      });
    });

    if (sort) {
      sort.addEventListener('change', function () {
        var mode = sort.value;
        sections.forEach(function (section) {
          var grid = $('.products-grid', section);
          if (!grid) return;
          var list = $$('.product-card', grid);
          list.sort(function (a, b) {
            if (mode === 'price-asc' || mode === 'price-desc') {
              var pa = parseFloat((a.getAttribute('data-price') || '0'));
              var pb = parseFloat((b.getAttribute('data-price') || '0'));
              return mode === 'price-asc' ? pa - pb : pb - pa;
            }
            return (a.getAttribute('data-name') || '').localeCompare(b.getAttribute('data-name') || '', 'es');
          });
          list.forEach(function (card) { grid.appendChild(card); });
        });
      });
    }

    /* Si llega ?q= desde el header */
    if (state.q && input) {
      input.value = params.get('q');
      apply();
    }
  }

  /* ---------- 7. Cantidad / subtotal en ficha ---------- */
  function initPurchase() {
    var box = $('.purchase-box');
    if (!box) return;
    var qty = 1;
    var price = parseFloat(box.getAttribute('data-price') || '0');
    var units = parseInt(box.getAttribute('data-units') || '1', 10) || 1;
    var qtyLabel = $('#qtyValue', box);
    var unitsEl = $('#unitsValue', box);
    var totalEl = $('#subtotalValue', box);
    var fmt = function (n) {
      return 'Q' + n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    function render() {
      if (qtyLabel) qtyLabel.textContent = qty;
      var qty2 = document.getElementById('qtyValue2');
      if (qty2) qty2.textContent = qty;
      if (unitsEl) unitsEl.textContent = (qty * units).toLocaleString('es-GT');
      if (totalEl) totalEl.textContent = fmt(qty * price);
    }
    var dec = $('#qtyMinus', box);
    var inc = $('#qtyPlus', box);
    if (dec) dec.addEventListener('click', function () { if (qty > 1) { qty--; render(); } });
    if (inc) inc.addEventListener('click', function () { if (qty < 999) { qty++; render(); } });
    render();
  }

  /* ---------- 8. Cookies + analítica diferida ---------- */
  function loadAnalytics() {
    if (window.__cyloAnalyticsLoaded) return;
    window.__cyloAnalyticsLoaded = true;
    var id = document.documentElement.getAttribute('data-ga4');
    if (!id) return;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true });
  }

  function initCookies() {
    var banner = $('#cookie-banner');
    var accepted = false;
    try { accepted = localStorage.getItem('cyloCookies') === 'accepted'; } catch (e) {}
    if (accepted) { loadAnalytics(); return; }
    if (!banner) return;
    banner.style.display = 'flex';
    var accept = $('#cookieAccept');
    var reject = $('#cookieReject');
    if (accept) accept.addEventListener('click', function () {
      try { localStorage.setItem('cyloCookies', 'accepted'); } catch (e) {}
      banner.style.display = 'none';
      loadAnalytics();
    });
    if (reject) reject.addEventListener('click', function () {
      try { localStorage.setItem('cyloCookies', 'rejected'); } catch (e) {}
      banner.style.display = 'none';
    });
  }

  /* ---------- 9. Año dinámico ---------- */
  function initYear() {
    $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- init ---------- */
  function init() {
    initNav();
    initHeaderScroll();
    initReveal();
    initFaq();
    initCarousel();
    initCatalog();
    initPurchase();
    initCookies();
    initYear();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
