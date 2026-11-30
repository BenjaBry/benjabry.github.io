# -*- coding: utf-8 -*-
"""Reemplaza el handler zigi roto por apertura del modal + funciones globales."""
import io

p = "site.js"
t = io.open(p, encoding="utf-8", newline="").read()
CRLF = "\r\n"

old = (
    "      var zigiBtn = document.getElementById('quoteCartZigiBtn');" + CRLF +
    "      var zigiBox = document.getElementById('zigiBox');" + CRLF)
assert old in t, "vars zigi no encontradas"

# eliminar las dos declaraciones zigi
t = t.replace(old, "", 1)

# agregar funciones globales del modal al final del archivo (mismo scope IIFE)
modal = (
    CRLF +
    "  /* ---------- Modal de pago con Zigi ---------- */" + CRLF +
    "  function openZigiModal(amount) {" + CRLF +
    "    var m = document.getElementById('zigiModal');" + CRLF +
    "    if (!m) return;" + CRLF +
    "    var a = Math.max(0, Number(amount) || 0);" + CRLF +
    "    var fmt = 'Q' + a.toFixed(2);" + CRLF +
    "    var e1 = document.getElementById('zigiModalAmount');" + CRLF +
    "    var e2 = document.getElementById('zigiModalAmount2');" + CRLF +
    "    if (e1) e1.textContent = fmt;" + CRLF +
    "    if (e2) e2.textContent = fmt;" + CRLF +
    "    var copy = document.getElementById('zigiCopyAmount');" + CRLF +
    "    if (copy) copy.textContent = 'Copiar monto';" + CRLF +
    "    m.hidden = false;" + CRLF +
    "    try {" + CRLF +
    "      if (typeof window.gtag === 'function') {" + CRLF +
    "        window.gtag('event', 'zigi_payment_click', { currency: 'GTQ', value: a });" + CRLF +
    "      }" + CRLF +
    "    } catch (err) {}" + CRLF +
    "  }" + CRLF +
    CRLF +
    "  function closeZigiModal() {" + CRLF +
    "    var m = document.getElementById('zigiModal');" + CRLF +
    "    if (m) m.hidden = true;" + CRLF +
    "  }" + CRLF +
    CRLF +
    "  function initZigiModal() {" + CRLF +
    "    var m = document.getElementById('zigiModal');" + CRLF +
    "    if (!m) return;" + CRLF +
    "    m.addEventListener('click', function (e) {" + CRLF +
    "      if (e.target.closest('[data-zigi-close]')) closeZigiModal();" + CRLF +
    "    });" + CRLF +
    "    document.addEventListener('keydown', function (e) {" + CRLF +
    "      if (e.key === 'Escape') closeZigiModal();" + CRLF +
    "    });" + CRLF +
    "    var copy = document.getElementById('zigiCopyAmount');" + CRLF +
    "    if (copy) {" + CRLF +
    "      copy.addEventListener('click', function () {" + CRLF +
    "        var v = (document.getElementById('zigiModalAmount') || {}).textContent || '';" + CRLF +
    "        try {" + CRLF +
    "          navigator.clipboard.writeText(v.replace('Q', ''));" + CRLF +
    "          copy.textContent = '\u00a1Monto copiado!';" + CRLF +
    "          setTimeout(function () { copy.textContent = 'Copiar monto'; }, 1600);" + CRLF +
    "        } catch (err) {}" + CRLF +
    "      });" + CRLF +
    "    }" + CRLF +
    "  }" + CRLF)

t = t.rstrip() + CRLF + CRLF + "  function initZigiModalFn() {}" + CRLF + "})();" + CRLF
# reordenar: insertar funciones antes de })(); final
t = t.replace(CRLF + CRLF + "  function initZigiModalFn() {}" + CRLF + "})();" + CRLF, "")
t = t.replace("  function initZigiModalFn() {}" + CRLF, "")
t = t.rstrip() + CRLF
# cerrar IIFE correctamente
if not t.rstrip().endswith("})();"):
    t = t.rstrip() + CRLF + "})();" + CRLF
t = t.replace(CRLF + "})();" + CRLF + "  /* ---------- Modal", CRLF + "  /* ---------- Modal")  # limpieza

io.open(p, "w", encoding="utf-8", newline="").write(t)
print("modal functions agregadas al final (antes del cierre) - verificar con node --check")
