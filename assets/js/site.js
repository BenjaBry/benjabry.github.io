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
      if (state.q) input.value = params.get('q') || '';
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
    var ivaEl = $('#ivaValue', box);
    var grandEl = $('#totalValue', box);
    var IVA = 0.05;
    var fmt = function (n) {
      return 'Q' + n.toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };
    function render() {
      if (qtyLabel) qtyLabel.textContent = qty;
      var qty2 = document.getElementById('qtyValue2');
      if (qty2) qty2.textContent = qty;
      if (unitsEl) unitsEl.textContent = (qty * units).toLocaleString('es-GT');
      var sub = qty * price;
      var iva = Math.round(sub * 5) / 100;
      if (totalEl) totalEl.textContent = fmt(sub);
      if (ivaEl) ivaEl.textContent = fmt(iva);
      if (grandEl) grandEl.textContent = fmt(sub + iva);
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

    // Importante: primero definimos dataLayer/gtag y luego insertamos el script.
    // Esto evita condiciones de carrera donde el script de gtag ejecuta antes de que exista la cola.
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };

    // Consent Mode v2: por defecto DENEGADO. GA4 igual recibe pings sin cookies
    // (medicion agregada) y los eventos aparecen en Realtime e Informes.
    // Si el usuario acepta, se actualiza a "granted" y se usan cookies.
    window.gtag('consent', 'default', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied'
    });

    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.appendChild(s);

    // Para depurar en GA4 -> Admin -> DebugView: abrir la pagina con ?ga_debug=1
    var debugMode = /[?&]ga_debug=1/.test(window.location.search);
    window.gtag('js', new Date());
    window.gtag('config', id, { anonymize_ip: true, debug_mode: debugMode });

    // Probe: si esto no aparece en GA4, entonces los eventos custom no están llegando.
    try {
      window.gtag('event', 'cylo_probe_event', {
        page_path: window.location.pathname,
        transport_type: 'beacon'
      });
    } catch (e) {}
  }

  // Eleva el consentimiento a "granted" cuando el usuario acepta.
  function grantAnalytics() {
    try {
      if (typeof window.gtag !== 'function') return;
      window.gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
        analytics_storage: 'granted'
      });
    } catch (e) {}
  }

  function initCookies() {
    var banner = $('#cookie-banner');
    var state = null;
    try { state = localStorage.getItem('cyloCookies'); } catch (e) {}

    // GA4 se inicializa SIEMPRE (consent mode). Antes, sin consentimiento
    // no se enviaba nada y en GA4 no aparecia ningun evento.
    loadAnalytics();

    if (state === 'accepted') { grantAnalytics(); return; }
    if (state === 'rejected') { return; }
    if (!banner) return;
    banner.style.display = 'flex';
    var accept = $('#cookieAccept');
    var reject = $('#cookieReject');
    if (accept) accept.addEventListener('click', function () {
      try { localStorage.setItem('cyloCookies', 'accepted'); } catch (e) {}
      banner.style.display = 'none';
      grantAnalytics();
    });
    if (reject) reject.addEventListener('click', function () {
      try { localStorage.setItem('cyloCookies', 'rejected'); } catch (e) {}
      banner.style.display = 'none';
    });
  }

  /* ---------- 8. Carrito de cotización ---------- */
  var QUOTE_KEY = 'cylo_quote_cart_v1';
  var QUOTE_WA = '50240545591';

  // Precio de caja de las ofertas (OF-xx). Los carritos viejos guardaron el
  // precio por unidad; se corrige al leer para no cobrar de menos.
  var OFFER_BOX = {
    'OF-01': 987.00, 'OF-02': 498.00, 'OF-03': 1350.00, 'OF-04': 690.00, 'OF-05': 640.00,
    'OF-06': 855.00, 'OF-07': 831.60, 'OF-08': 1458.00, 'OF-09': 831.00, 'OF-10': 663.00
  };

  function normalizeOfferPrice(item) {
    var p = Math.max(0, Number(item && item.price) || 0);
    var sku = String((item && item.sku) || '');
    if (/^OF-/.test(sku) && p > 0 && p < 100) return OFFER_BOX[sku] || p;
    return p;
  }

  function b64uEncode(str) {
    return btoa(unescape(encodeURIComponent(str)))
      .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function b64uDecode(str) {
    var s = String(str || '').replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    return decodeURIComponent(escape(atob(s)));
  }

  function copyText(text, done) {
    var fallback = function () {
      try { window.prompt('Copia este enlace:', text); } catch (e) {}
      if (typeof done === 'function') done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        if (typeof done === 'function') done();
      }).catch(fallback);
    } else {
      fallback();
    }
  }

  function buildOrderLink(cart) {
    var items = cart.slice(0, 30).map(function (item) {
      return [
        String(item.sku || '').slice(0, 60),
        String(item.name || '').slice(0, 160),
        Number(item.price) || 0,
        Math.min(999, Math.max(1, parseInt(item.qty, 10) || 1)),
        String(item.units || '').slice(0, 90),
        String(item.url || '').slice(0, 160)
      ];
    });
    var payload = { v: 1, t: Date.now(), items: items };
    return location.origin + '/tu-orden.html?o=' + b64uEncode(JSON.stringify(payload));
  }

  function moneyGTQ(n) {
    return 'Q' + (Number(n) || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function escOrder(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function readQuoteCart() {
    try {
      var raw = localStorage.getItem(QUOTE_KEY);
      var list = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(list)) return [];
      return list.filter(function (item) {
        return item && item.sku && item.name;
      }).map(function (item) {
        return {
          sku: String(item.sku).slice(0, 60),
          name: String(item.name).slice(0, 220),
          price: normalizeOfferPrice(item),
          units: String(item.units || '').slice(0, 80),
          url: String(item.url || '').slice(0, 300),
          image: String(item.image || '').slice(0, 500),
          qty: Math.min(999, Math.max(1, parseInt(item.qty, 10) || 1))
        };
      });
    } catch (e) { return []; }
  }

    function initQuoteCart() {
      var toggle = $('#quoteCartToggle');
      var root = $('#quoteCart');
      if (!toggle || !root) return;

    var listEl = $('#quoteCartItems');
    var emptyEl = $('#quoteCartEmpty');
    var footEl = $('#quoteCartFoot');
    var totalEl = $('#quoteCartTotal');
    var headCount = $('#quoteCartHeadCount');
    var badge = $('#quoteCartCount');
      var waLink = $('#quoteCartWhatsApp');
      var floatBtn = $('#quoteCartFloat');
      var floatCount = $('#quoteCartFloatCount');
      var toast = $('#cartToast');
      var toastText = $('#cartToastText');
      var toastOpen = $('#cartToastOpen');
      var cart = readQuoteCart();
      var lastFocus = null;
      var toastTimer = null;

      if (waLink) {
        waLink.addEventListener('click', function () {
          try {
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'whatsapp_order_click', {
                cart_items: count(),
                cart_subtotal: subtotal()
              });
            }
          } catch (e) {}
        });
      }

      var payBtn = document.getElementById('quoteCartPay');
      if (payBtn) {
        payBtn.addEventListener('click', function () {
          try {
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'card_payment_click', {
                currency: 'GTQ',
                value: grandTotal()
              });
            }
          } catch (e) {}
        });
      }

      var shareBtn = document.getElementById('quoteCartShare');
      if (shareBtn) {
        shareBtn.addEventListener('click', function () {
          if (!cart.length) { showToast('Agrega productos antes de compartir.'); return; }
          var link = buildOrderLink(cart);
          var open = document.getElementById('quoteCartShareOpen');
          if (open) open.href = link;
          copyText(link, function () { showToast('Enlace copiado. Compártelo para aprobación.'); });
          try {
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'order_share_click', { cart_items: count(), cart_subtotal: subtotal() });
            }
          } catch (e) {}
        });
      }

    function money(n) {
      return 'Q' + (Number(n) || 0).toLocaleString('es-GT', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }

    function escapeHtml(value) {
      return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
      });
    }

    function save() {
      try { localStorage.setItem(QUOTE_KEY, JSON.stringify(cart)); } catch (e) {}
    }

    function count() {
      return cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
    }

    function subtotal() {
      return cart.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
    }

    // IVA 5% calculado en centavos para evitar errores de redondeo flotante.
    function ivaAmount() {
      return Math.round(subtotal() * 5) / 100;
    }

    function grandTotal() {
      return subtotal() + ivaAmount();
    }

    // Comision de Recurrente (cuenta personal): 5.25% + Q2 sobre el total con IVA.
    function payFee() {
      return Math.round(grandTotal() * 0.0525 * 100) / 100 + 2;
    }

    function cardTotal() {
      return grandTotal() + payFee();
    }

    function waMessage() {
      var lines = ['Hola CYLO, quiero cotizar esta orden:', ''];
      cart.forEach(function (item) {
        var line = '• ' + item.qty + ' × ' + item.name + ' (SKU ' + item.sku + ')';
        if (item.units) line += ' — ' + item.units;
        if (item.price > 0) {
          line += ' — ' + money(item.price) + ' por caja — Subtotal ' + money(item.price * item.qty);
        }
        lines.push(line);
      });
      lines.push('', 'Subtotal (sin IVA): ' + money(subtotal()),
        'IVA (5%): ' + money(ivaAmount()),
        'Envío: gratis (incluido en todos los pedidos).',
        'Si pagas con tarjeta se agrega la comisión de Recurrente (5.25% + Q2): ' + money(payFee()) +
          ', total tarjeta: ' + money(cardTotal()) + '.',
        '', 'Envía tu comprobante por este chat para confirmar tu pedido.');
      return lines.join('\n');
    }

    function render() {
      var totalQty = count();
      if (badge) { badge.textContent = totalQty; badge.hidden = totalQty === 0; }
      if (floatCount) floatCount.textContent = totalQty;
      if (floatBtn) {
        floatBtn.hidden = totalQty === 0;
        floatBtn.setAttribute('aria-expanded', root.classList.contains('is-open') ? 'true' : 'false');
      }
      toggle.setAttribute('aria-label', totalQty
        ? 'Abrir carrito de cotización, ' + totalQty + (totalQty === 1 ? ' caja' : ' cajas')
        : 'Abrir carrito de cotización');
      if (headCount) headCount.textContent = totalQty + (totalQty === 1 ? ' caja' : ' cajas');
      var subEl = document.getElementById('quoteCartSubtotal');
      var ivaEl = document.getElementById('quoteCartIva');
      var feeEl = document.getElementById('quoteCartFee');
      if (subEl) subEl.textContent = money(subtotal());
      if (ivaEl) ivaEl.textContent = money(ivaAmount());
      if (feeEl) feeEl.textContent = money(payFee());
      if (totalEl) totalEl.textContent = money(cardTotal());
      if (emptyEl) emptyEl.hidden = cart.length !== 0;
      if (footEl) footEl.hidden = cart.length === 0;
      if (waLink) waLink.href = 'https://wa.me/' + QUOTE_WA + '?text=' + encodeURIComponent(waMessage());
      var payLink = document.getElementById('quoteCartPay');
      if (payLink) {
        payLink.href = 'https://app.recurrente.com/s/ac_x4al09jr/pagar/' + cardTotal().toFixed(2) + '/GTQ';
      }
      var zigiAmount = document.getElementById('zigiAmount');
      if (zigiAmount) zigiAmount.textContent = money(grandTotal());
      if (!listEl) return;
      listEl.innerHTML = cart.map(function (item) {
        var image = item.image && /^(https?:\/\/|\/)/.test(item.image)
          ? '<img src="' + escapeHtml(item.image) + '" alt="" loading="lazy" decoding="async">'
          : '<span class="quote-cart-noimg" aria-hidden="true">CY</span>';
        var href = item.url && (/^\//.test(item.url) || /^https?:\/\//.test(item.url)) ? escapeHtml(item.url) : '';
        var name = href
          ? '<a class="quote-cart-name" href="' + href + '">' + escapeHtml(item.name) + '</a>'
          : '<span class="quote-cart-name">' + escapeHtml(item.name) + '</span>';
        return '<div class="quote-cart-item" data-key="' + escapeHtml((item.url || '') + '|' + item.sku) + '" data-sku="' + escapeHtml(item.sku) + '">' +
          '<div class="quote-cart-thumb">' + image + '</div>' +
          '<div class="quote-cart-info">' +
            '<span class="quote-cart-sku">' + escapeHtml(item.sku) + '</span>' +
            name +
            (item.units ? '<span class="quote-cart-units">' + escapeHtml(item.units) + '</span>' : '') +
            '<div class="quote-cart-line">' +
              '<span class="quote-cart-price">' + (item.price > 0 ? money(item.price) + ' <small>caja</small>' : 'Precio a confirmar') + '</span>' +
              '<div class="quote-cart-qty">' +
                '<button type="button" data-cart-dec aria-label="Quitar una caja de ' + escapeHtml(item.name) + '">−</button>' +
                '<input class="quote-cart-qty-input" type="number" min="1" max="999" step="1" inputmode="numeric" value="' + item.qty + '" data-cart-qty aria-label="Cajas de ' + escapeHtml(item.name) + '">' +
                '<button type="button" data-cart-inc aria-label="Agregar una caja de ' + escapeHtml(item.name) + '">+</button>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<button type="button" class="quote-cart-remove" data-cart-remove aria-label="Quitar ' + escapeHtml(item.name) + ' del carrito">×</button>' +
        '</div>';
      }).join('');
    }

    function showToast(message) {
      if (!toast || !toastText) return;
      toastText.textContent = message;
      toast.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { toast.classList.remove('is-visible'); }, 4200);
    }

    function openCart() {
      lastFocus = document.activeElement;
      root.classList.add('is-open');
      root.setAttribute('aria-hidden', 'false');
      toggle.setAttribute('aria-expanded', 'true');
      if (floatBtn) floatBtn.setAttribute('aria-expanded', 'true');
      document.body.classList.add('cart-open');
      var close = root.querySelector('.quote-cart-close');
      if (close) close.focus();
    }

    function closeCart() {
      root.classList.remove('is-open');
      root.setAttribute('aria-hidden', 'true');
      toggle.setAttribute('aria-expanded', 'false');
      if (floatBtn) floatBtn.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('cart-open');
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    }

    function add(data, qty) {
      var sku = String(data.sku || '').trim();
      if (!sku) return;
      var quantity = Math.min(999, Math.max(1, parseInt(qty, 10) || 1));
      var name = String(data.name || data.product || 'Producto CYLO').trim();
      var url = String(data.url || '').trim();
      var key = url + '|' + sku;
      var found = cart.filter(function (item) { return (String(item.url || '') + '|' + item.sku) === key; })[0];
      if (found) {
        found.qty = Math.min(999, found.qty + quantity);
      } else {
        cart.push({
          sku: sku,
          name: name,
          price: Math.max(0, parseFloat(data.price) || 0),
          units: String(data.units || data.unitsLabel || '').trim(),
          url: url,
          image: String(data.image || '').trim(),
          qty: quantity
        });
      }
      save();
      render();
      showToast('Añadido: ' + name);
    }

    function printQuote() {
      if (!cart.length) return;
      var win = window.open('', '_blank', 'width=880,height=1000');
      if (!win) {
        showToast('Activa las ventanas emergentes para imprimir.');
        return;
      }
      var now = new Date();
      var num = 'CYLO-' + String(Math.floor(100000 + Math.random() * 900000));
      var date = now.toLocaleDateString('es-GT', { day: '2-digit', month: '2-digit', year: 'numeric' });
      var rows = cart.map(function (item) {
        return '<tr><td>' + item.qty + '</td><td><strong>' + escapeHtml(item.name) + '</strong><br><small>' + escapeHtml(item.sku) + (item.units ? ' | ' + escapeHtml(item.units) : '') + '</small></td><td>' + (item.price > 0 ? money(item.price) : 'A confirmar') + '</td><td>' + (item.price > 0 ? money(item.price * item.qty) : '—') + '</td></tr>';
      }).join('');
      var doc = '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Cotización ' + num + ' | CYLO Guatemala</title><style>' +
        '@page{size:A4;margin:16mm}body{font-family:Georgia,serif;color:#1d2942;margin:0;font-size:12px}h1{font-size:30px;margin:0;color:#2A3D74;letter-spacing:-.02em}.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #2A3D74;padding-bottom:18px;margin-bottom:26px}.brand small{display:block;font-family:Arial,sans-serif;font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:#b26748;margin-top:6px}.meta{text-align:right;font-family:Arial,sans-serif;font-size:10px;color:#526078;line-height:1.7}.meta strong{display:block;color:#2A3D74;font-size:12px}h2{font-size:18px;color:#2A3D74;margin:0 0 4px}.intro{font-family:Arial,sans-serif;font-size:11px;color:#526078;line-height:1.6;margin-bottom:18px}table{width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:10px}th{text-align:left;text-transform:uppercase;letter-spacing:.1em;font-size:8px;color:#fff;background:#2A3D74;padding:9px 8px}td{padding:10px 8px;border-bottom:1px solid #ddd8cf;vertical-align:top}td:nth-child(1){width:38px}td:nth-child(3),td:nth-child(4){width:92px;text-align:right}small{color:#667386}.lines{margin-top:16px;font-family:Arial,sans-serif;font-size:10px;color:#526078}.lines div{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid #eee}.lines strong{color:#1d2942;font-family:Arial,sans-serif}.total{display:flex;justify-content:space-between;align-items:baseline;margin-top:18px;padding:14px 0;border-top:1px solid #2A3D74;border-bottom:1px solid #ddd8cf}.total span{font-family:Arial,sans-serif;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:#526078}.total strong{font-size:22px;color:#2A3D74}.note{font-family:Arial,sans-serif;font-size:9px;line-height:1.6;color:#667386;margin-top:18px}.foot{position:fixed;bottom:0;left:0;right:0;border-top:1px solid #ddd8cf;padding-top:8px;font-family:Arial,sans-serif;font-size:9px;color:#526078;display:flex;justify-content:space-between}</style></head><body>' +
        '<div class="top"><div class="brand"><h1>CYLO GUATEMALA</h1><small>UNA SOLUCIÓN ESTRATÉGICA</small></div><div class="meta"><strong>COTIZACIÓN COMERCIAL</strong>Folio: ' + num + '<br>Fecha: ' + date + '</div></div>' +
        '<p class="intro">Cotización generada desde el catálogo en línea. Los precios son de referencia por caja y están sujetos a confirmación de disponibilidad, impuestos y entrega.</p>' +
        '<table><thead><tr><th>Cant.</th><th>Descripción</th><th>Precio caja</th><th>Subtotal</th></tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="lines"><div><span>Subtotal (sin IVA):</span><strong>' + money(subtotal()) + '</strong></div>' +
        '<div><span>IVA (5%):</span><strong>' + money(subtotal() * 0.05) + '</strong></div>' +
        '<div><span>Envío:</span><strong>Gratis — incluido</strong></div></div>' +
        '<div class="total"><span>Total Estimado:</span><strong>' + money(subtotal() * 1.05) + '</strong></div>' +
        '<p class="note">Documento generado para validación de inventario en PDF. Precios sin IVA; se agrega 5% de IVA y se emite factura. Envío gratis incluido en todos los pedidos. Sujeto a confirmación de disponibilidad y precio. Para confirmar tu orden, envíala por WhatsApp al +502 4054-5591.</p>' +
        '<div class="foot"><span>cyloguatemala.me</span><span>+502 4054-5591</span></div>' +
        '</body></html>';
      win.document.open();
      win.document.write(doc);
      win.document.close();
      setTimeout(function () {
        try { win.focus(); win.print(); } catch (e) {}
      }, 350);
    }

    toggle.addEventListener('click', openCart);
    if (floatBtn) floatBtn.addEventListener('click', openCart);
    root.querySelectorAll('[data-cart-close]').forEach(function (el) {
      el.addEventListener('click', closeCart);
    });
    if (toastOpen) {
      toastOpen.addEventListener('click', function () {
        if (toast) toast.classList.remove('is-visible');
        openCart();
      });
    }
    var clearBtn = $('#quoteCartClear');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        if (!cart.length) return;
        if (!window.confirm('¿Vaciar tu carrito de cotización?')) return;
        cart = [];
        save();
        render();
        showToast('Carrito vacío');
      });
    }
      var printBtn = $('#quoteCartPrint');
      if (printBtn) {
        printBtn.addEventListener('click', function () {
          try {
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'quote_pdf_click', {
                cart_items: count(),
                cart_subtotal: subtotal()
              });
            }
          } catch (e) {}
          printQuote();
        });
      }

    if (listEl) {
      listEl.addEventListener('click', function (e) {
        var btn = e.target.closest('button');
        if (!btn) return;
        var row = btn.closest('.quote-cart-item');
        if (!row) return;
        var key = row.getAttribute('data-key');
        var index = -1;
        cart.forEach(function (item, i) { if ((String(item.url || '') + '|' + item.sku) === key) index = i; });
        if (index < 0) return;
        if (btn.hasAttribute('data-cart-inc')) {
          cart[index].qty = Math.min(999, cart[index].qty + 1);
        } else if (btn.hasAttribute('data-cart-dec')) {
          cart[index].qty -= 1;
          if (cart[index].qty <= 0) cart.splice(index, 1);
        } else if (btn.hasAttribute('data-cart-remove')) {
          cart.splice(index, 1);
        } else {
          return;
        }
        save();
        render();
      });

      listEl.addEventListener('change', function (e) {
        var input = e.target.closest('input[data-cart-qty]');
        if (!input) return;
        var row = input.closest('.quote-cart-item');
        if (!row) return;
        var key = row.getAttribute('data-key');
        var index = -1;
        cart.forEach(function (item, i) { if ((String(item.url || '') + '|' + item.sku) === key) index = i; });
        if (index < 0) return;
        var qty = parseInt(input.value, 10);
        if (isNaN(qty) || qty < 1) qty = 1;
        if (qty > 999) qty = 999;
        cart[index].qty = qty;
        save();
        render();
      });


      var payLink = document.getElementById('quoteCartPay');
      var zigiBtn = document.getElementById('quoteCartZigiBtn');
      if (payLink) {
        payLink.addEventListener('click', function (e) {
          if (!cart.length) { e.preventDefault(); return; }
          e.preventDefault();
          var win = window.open('', '_blank');
          payLink.textContent = 'Preparando pago...';
          fetch('https://cylo-pay.ochbenji.workers.dev/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: cart.map(function (item) {
              return { name: item.name, price: item.price, qty: item.qty };
            }) })
          }).then(function (r) { return r.json(); }).then(function (data) {
            var url = (data && data.checkout_url) ? data.checkout_url : payLink.href;
            if (win) { win.location = url; } else { window.location.href = url; }
          }).catch(function () {
            if (win) { win.location = payLink.href; } else { window.location.href = payLink.href; }
          }).finally(function () {
            payLink.textContent = 'Pagar con tarjeta';
          });
        });
      }
      if (zigiBtn) {
        zigiBtn.addEventListener('click', function () {
          openZigiModal(grandTotal());
        });
      }
    }

    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-quote-add]');
      if (!btn) return;
      e.preventDefault();
      var box = btn.closest('.purchase-box');
      var data;
      if (box) {
        data = {
          sku: box.getAttribute('data-sku'),
          name: box.getAttribute('data-product'),
          price: box.getAttribute('data-price'),
          units: box.getAttribute('data-units-label'),
          url: box.getAttribute('data-url'),
          image: box.getAttribute('data-image')
        };
      } else {
        data = btn.dataset;
      }
      var qtyFrom = btn.getAttribute('data-qty-from');
      var qtyEl = box ? box.querySelector('#qtyValue') : (qtyFrom ? document.querySelector(qtyFrom) : null);
      var qty = qtyEl ? (parseInt(qtyEl.textContent, 10) || 1) : Math.max(1, parseInt(btn.getAttribute('data-qty'), 10) || 1);
      add(data, qty);
      if (!btn.getAttribute('data-label')) btn.setAttribute('data-label', btn.innerHTML);
      btn.classList.add('is-added');
      btn.innerHTML = '<span aria-hidden="true">✓</span> Añadido';
      clearTimeout(btn._quoteTimer);
      btn._quoteTimer = setTimeout(function () {
        btn.classList.remove('is-added');
        btn.innerHTML = btn.getAttribute('data-label');
      }, 1600);
    });

    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { closeCart(); return; }
      if (e.key !== 'Tab') return;
      var nodes = root.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])');
      var visible = Array.prototype.filter.call(nodes, function (el) { return el.offsetParent !== null; });
      if (!visible.length) return;
      var first = visible[0];
      var last = visible[visible.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });

    render();
  }

    function initQuoteFormBridge() {
      var form = $('#quoteForm');
      var items = $('#f-items');
      if (!form || !items) return;
      var cart = readQuoteCart();
      if (!cart.length || items.value.trim()) return;
      items.value = cart.map(function (item) {
        return item.qty + ' × ' + item.name + ' (SKU ' + item.sku + ')';
      }).join('\n');
    }

    /* ---------- Solicitar por WhatsApp (PDP) ---------- */
    function initWhatsAppRequestTracking() {
      // Botón “Solicitar por WhatsApp” en fichas de producto
      $$('[data-wa-request]').forEach(function (a) {
        a.addEventListener('click', function () {
          try {
            if (typeof window.gtag === 'function') {
              window.gtag('event', 'whatsapp_request_click', { cta: a.getAttribute('data-wa-cta') || 'pdp' });
            }
          } catch (e) {}
        });
      });
    }

    /* ---------- 9. Año dinámico ---------- */
    function initYear() {
      $$('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
    }

  /* ---------- Checkout rápido (ofertas y top de rotación) ---------- */
  function initBuyNow() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-buy-now]');
      if (!btn) return;
      e.preventDefault();
      var price = parseFloat(btn.getAttribute('data-price') || '0') || 0;
      if (price <= 0) return;
      var qtyFrom = btn.getAttribute('data-qty-from');
      var qtyEl = qtyFrom ? document.querySelector(qtyFrom) : null;
      var qty = qtyEl ? (parseInt(qtyEl.textContent, 10) || 1) : Math.min(999, Math.max(1, parseInt(btn.getAttribute('data-qty'), 10) || 1));
      var name = btn.getAttribute('data-product') || 'Producto CYLO';
      var subtotal = price * qty;
      var iva = Math.round(subtotal * 5) / 100;
      var fee = Math.round((subtotal + iva) * 0.0525 * 100) / 100 + 2;
      var cardTotal = subtotal + iva + fee;
      var win = window.open('', '_blank');
      var original = btn.innerHTML;
      btn.innerHTML = 'Preparando pago...';
      try {
        if (typeof window.gtag === 'function') {
          window.gtag('event', 'buy_now_click', {
            currency: 'GTQ', value: cardTotal, sku: btn.getAttribute('data-sku') || ''
          });
        }
      } catch (err) {}
      fetch('https://cylo-pay.ochbenji.workers.dev/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [{ name: name, price: price, qty: qty }] })
      }).then(function (r) { return r.json(); }).then(function (data) {
        var url = (data && data.checkout_url) ? data.checkout_url
          : 'https://app.recurrente.com/s/ac_x4al09jr/pagar/' + cardTotal.toFixed(2) + '/GTQ';
        if (win) { win.location = url; } else { window.location.href = url; }
      }).catch(function () {
        var fallback = 'https://app.recurrente.com/s/ac_x4al09jr/pagar/' + cardTotal.toFixed(2) + '/GTQ';
        if (win) { win.location = fallback; } else { window.location.href = fallback; }
      }).finally(function () {
        btn.innerHTML = original;
      });
    });
  }

  /* ---------- Tu Orden compartible ---------- */
  function initSharedOrder() {
    var root = document.getElementById('sharedOrder');
    if (!root) return;
    var empty = document.getElementById('orderEmpty');
    var raw = new URLSearchParams(window.location.search).get('o');
    if (!raw) return;

    var data;
    try { data = JSON.parse(b64uDecode(raw)); } catch (err) { return; }
    var rows = (data && Array.isArray(data.items)) ? data.items : [];
    var items = rows.map(function (row) {
      if (!Array.isArray(row)) return null;
      var sku = String(row[0] || '').slice(0, 60);
      var name = String(row[1] || '').slice(0, 220);
      var price = Math.max(0, Number(row[2]) || 0);
      var qty = Math.min(999, Math.max(1, parseInt(row[3], 10) || 1));
      if (!sku || !name || price <= 0) return null;
      return {
        sku: sku, name: name, price: price, qty: qty,
        units: String(row[4] || '').slice(0, 100),
        url: String(row[5] || '').slice(0, 200)
      };
    }).filter(Boolean);
    if (!items.length) return;

    if (empty) empty.hidden = true;
    root.hidden = false;

    var subtotal = items.reduce(function (sum, item) { return sum + item.price * item.qty; }, 0);
    var iva = Math.round(subtotal * 5) / 100;
    var total = subtotal + iva;
    var fee = Math.round(total * 0.0525 * 100) / 100 + 2;
    var cardTotal = total + fee;

    var when = Number(data.t) || Date.now();
    var date = new Date(when);
    var set = function (id, value) {
      var el = document.getElementById(id);
      if (el) el.textContent = value;
    };
    set('orderDate', date.toLocaleDateString('es-GT', { day: '2-digit', month: 'short', year: 'numeric' }));
    set('orderFolio', 'CYLO-' + Math.abs(when).toString(36).slice(-6).toUpperCase());
    set('orderCount', items.length + (items.length === 1 ? ' línea' : ' líneas'));
    set('orderSubtotal', moneyGTQ(subtotal));
    set('orderIva', moneyGTQ(iva));
    set('orderTotal', moneyGTQ(total));
    set('orderCardTotal', moneyGTQ(cardTotal));

    var tbody = document.getElementById('orderItems');
    if (tbody) {
      tbody.innerHTML = '';
      items.forEach(function (item) {
        var tr = document.createElement('tr');
        var tdQty = document.createElement('td');
        tdQty.textContent = item.qty;

        var tdName = document.createElement('td');
        var label = document.createElement('span');
        label.textContent = item.name;
        if (/^\//.test(item.url) || /^https?:\/\//.test(item.url)) {
          var a = document.createElement('a');
          a.href = item.url;
          a.textContent = item.name;
          tdName.appendChild(a);
        } else {
          tdName.appendChild(label);
        }
        var small = document.createElement('small');
        small.textContent = item.sku + (item.units ? ' · ' + item.units : '');
        tdName.appendChild(small);

        var tdPrice = document.createElement('td');
        tdPrice.textContent = moneyGTQ(item.price);
        var tdLine = document.createElement('td');
        tdLine.textContent = moneyGTQ(item.price * item.qty);

        tr.appendChild(tdQty);
        tr.appendChild(tdName);
        tr.appendChild(tdPrice);
        tr.appendChild(tdLine);
        tbody.appendChild(tr);
      });
    }

    var lines = ['Hola CYLO, quiero aprobar esta orden:', ''];
    items.forEach(function (item) {
      lines.push('• ' + item.qty + ' × ' + item.name + ' (SKU ' + item.sku + ')' +
        (item.units ? ' — ' + item.units : '') + ' — ' + moneyGTQ(item.price * item.qty));
    });
    lines.push('', 'Subtotal: ' + moneyGTQ(subtotal), 'IVA 5%: ' + moneyGTQ(iva),
      'Total: ' + moneyGTQ(total), '', 'Enlace: ' + window.location.href);
    var wa = document.getElementById('orderWa');
    if (wa) wa.href = 'https://wa.me/' + QUOTE_WA + '?text=' + encodeURIComponent(lines.join('\n'));

    var pdf = document.getElementById('orderPdf');
    if (pdf) {
      pdf.addEventListener('click', function () {
        var win = window.open('', '_blank', 'width=880,height=1000');
        if (!win) return;
        var rowsHtml = items.map(function (item) {
          return '<tr><td>' + item.qty + '</td><td><strong>' + escOrder(item.name) +
            '</strong><br><small>' + escOrder(item.sku) + (item.units ? ' | ' + escOrder(item.units) : '') +
            '</small></td><td>' + moneyGTQ(item.price) + '</td><td>' + moneyGTQ(item.price * item.qty) + '</td></tr>';
        }).join('');
        var doc = '<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Orden ' +
          escOrder(document.getElementById('orderFolio').textContent) + ' | CYLO Guatemala</title><style>' +
          '@page{size:A4;margin:16mm}body{font-family:Georgia,serif;color:#1d2942;margin:0;font-size:12px}h1{font-size:30px;margin:0;color:#2A3D74}.top{display:flex;justify-content:space-between;border-bottom:2px solid #2A3D74;padding-bottom:18px;margin-bottom:24px}.brand small{display:block;font-family:Arial,sans-serif;font-size:9px;letter-spacing:.18em;text-transform:uppercase;color:#b26748;margin-top:6px}.meta{text-align:right;font-family:Arial,sans-serif;font-size:10px;color:#526078;line-height:1.7}.meta strong{display:block;color:#2A3D74;font-size:12px}table{width:100%;border-collapse:collapse;font-family:Arial,sans-serif;font-size:10px}th{text-align:left;text-transform:uppercase;letter-spacing:.1em;font-size:8px;color:#fff;background:#2A3D74;padding:9px 8px}td{padding:10px 8px;border-bottom:1px solid #ddd8cf;vertical-align:top}td:nth-child(1){width:38px}td:nth-child(3),td:nth-child(4){width:92px;text-align:right}small{color:#667386}.lines{margin-top:16px;font-family:Arial,sans-serif;font-size:10px;color:#526078}.lines div{display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid #eee}.total{display:flex;justify-content:space-between;margin-top:16px;padding:12px 0;border-top:1px solid #2A3D74}.total strong{font-size:22px;color:#2A3D74}.note{font-family:Arial,sans-serif;font-size:9px;line-height:1.6;color:#667386;margin-top:18px}</style></head><body>' +
          '<div class="top"><div class="brand"><h1>CYLO GUATEMALA</h1><small>TU ORDEN · APROBACIÓN</small></div><div class="meta"><strong>' +
          escOrder(document.getElementById('orderFolio').textContent) + '</strong>' +
          escOrder(document.getElementById('orderDate').textContent) + '</div></div>' +
          '<table><thead><tr><th>Cant.</th><th>Producto</th><th>Precio caja</th><th>Subtotal</th></tr></thead><tbody>' + rowsHtml + '</tbody></table>' +
          '<div class="lines"><div><span>Subtotal (sin IVA)</span><strong>' + moneyGTQ(subtotal) + '</strong></div>' +
          '<div><span>IVA 5%</span><strong>' + moneyGTQ(iva) + '</strong></div>' +
          '<div><span>Envío</span><strong>Gratis — incluido</strong></div></div>' +
          '<div class="total"><span>Total por depósito o transferencia</span><strong>' + moneyGTQ(total) + '</strong></div>' +
          '<p class="note">Precios de referencia por caja, sin IVA. Sujeto a confirmación de disponibilidad y precio. Envío gratis incluido. Para aprobar, responde por WhatsApp al +502 4054-5591.</p>' +
          '</body></html>';
        win.document.open();
        win.document.write(doc);
        win.document.close();
        setTimeout(function () { try { win.focus(); win.print(); } catch (e) {} }, 350);
      });
    }

    var load = document.getElementById('orderLoad');
    if (load) {
      load.addEventListener('click', function () {
        var payload = items.map(function (item) {
          return {
            sku: item.sku, name: item.name, price: item.price, units: item.units,
            url: item.url, image: '', qty: item.qty
          };
        });
        try { localStorage.setItem(QUOTE_KEY, JSON.stringify(payload)); } catch (e) {}
        load.textContent = 'Orden cargada ✓';
        load.disabled = true;
        try { window.alert('Orden cargada en tu carrito. Abre el catálogo o vuelve a esta página para pagar.'); } catch (e) {}
      });
    }

    var copy = document.getElementById('orderCopy');
    if (copy) {
      copy.addEventListener('click', function () {
        copyText(window.location.href, function () {
          copy.textContent = 'Enlace copiado ✓';
          setTimeout(function () { copy.textContent = 'Copiar enlace'; }, 1800);
        });
      });
    }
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
      initQuoteCart();
      initQuoteFormBridge();
      initZigiModal();
      initWhatsAppRequestTracking();
      initBuyNow();
      initSharedOrder();
      initCookies();
      initYear();
    }

  /* ---------- Modal de pago con Zigi ---------- */
  function openZigiModal(amount) {
    var m = document.getElementById('zigiModal');
    if (!m) return;
    var a = Math.max(0, Number(amount) || 0);
    var fmt = 'Q' + a.toFixed(2);
    var e1 = document.getElementById('zigiModalAmount');
    var e2 = document.getElementById('zigiModalAmount2');
    if (e1) e1.textContent = fmt;
    if (e2) e2.textContent = fmt;
    var copy = document.getElementById('zigiCopyAmount');
    if (copy) copy.textContent = 'Copiar monto';
    m.hidden = false;
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'zigi_payment_click', { currency: 'GTQ', value: a });
      }
    } catch (err) {}
  }

  function closeZigiModal() {
    var m = document.getElementById('zigiModal');
    if (m) m.hidden = true;
  }

  function initZigiModal() {
    var m = document.getElementById('zigiModal');
    if (!m) return;
    m.addEventListener('click', function (e) {
      if (e.target.closest('[data-zigi-close]')) closeZigiModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeZigiModal();
    });
    var copy = document.getElementById('zigiCopyAmount');
    if (copy) {
      copy.addEventListener('click', function () {
        var v = (document.getElementById('zigiModalAmount') || {}).textContent || '';
        try {
          navigator.clipboard.writeText(v.replace('Q', ''));
          copy.textContent = '¡Monto copiado!';
          setTimeout(function () { copy.textContent = 'Copiar monto'; }, 1600);
        } catch (err) {}
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
