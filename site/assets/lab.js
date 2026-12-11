/* Piezas del LAB de ULARION portadas a vanilla (ver lab.css para el índice).
   Sin dependencias. Todo respeta prefers-reduced-motion y deja el contenido
   visible si el script no carga. */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* 23a · TimelineContent: revela en orden (data-reveal="n" → retraso n×0.15s) */
  function reveal() {
    var els = document.querySelectorAll("[data-reveal]");
    els.forEach(function (el) { el.style.setProperty("--i", el.getAttribute("data-reveal") || 0); });
    if (reduce || !("IntersectionObserver" in window)) { els.forEach(function (el) { el.classList.add("is-in"); }); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    els.forEach(function (el) { io.observe(el); });
  }

  /* 66 · NumberTicker: dígitos en columnas 0-9 que ruedan hasta el valor */
  function tickers() {
    document.querySelectorAll("[data-ticker]").forEach(function (el) {
      var text = el.textContent.trim();
      el.setAttribute("aria-label", text);
      var frag = document.createElement("span");
      frag.className = "ticker"; frag.setAttribute("aria-hidden", "true");
      var strips = [];
      text.split("").forEach(function (ch) {
        if (!/\d/.test(ch)) { var s = document.createElement("span"); s.textContent = ch; frag.appendChild(s); return; }
        var col = document.createElement("span"); col.className = "ticker__col";
        var strip = document.createElement("span"); strip.className = "ticker__strip";
        for (var d = 0; d <= 9; d++) { var n = document.createElement("span"); n.textContent = d; strip.appendChild(n); }
        col.appendChild(strip); frag.appendChild(col);
        strips.push({ strip: strip, digit: +ch });
      });
      el.textContent = ""; el.appendChild(frag);
      var go = function () { strips.forEach(function (s) { s.strip.style.transform = "translateY(" + (-s.digit) + "em)"; }); };
      if (reduce || !("IntersectionObserver" in window)) { go(); return; }
      var io = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { go(); io.disconnect(); } }, { threshold: .6 });
      io.observe(el);
    });
  }

  /* 73 · Sticky services stack: --k (0→1) cuando la siguiente tarjeta cubre a la actual */
  function stacks() {
    document.querySelectorAll(".stack").forEach(function (stack) {
      var cards = Array.prototype.slice.call(stack.querySelectorAll(".stack__card"));
      var bar = stack.querySelector(".stack__progress i");
      cards.forEach(function (c, i) { c.style.setProperty("--n", i); });
      var mq = window.matchMedia("(min-width: 761px) and (prefers-reduced-motion: no-preference)");
      var ticking = false, visible = false;
      function update() {
        ticking = false;
        if (!mq.matches) { cards.forEach(function (c) { c.style.setProperty("--k", 0); }); return; }
        cards.forEach(function (c, i) {
          var next = cards[i + 1];
          var k = 0;
          if (next) {
            var a = c.getBoundingClientRect(), b = next.getBoundingClientRect();
            k = Math.min(1, Math.max(0, 1 - (b.top - a.top) / Math.max(1, a.height)));
          }
          c.style.setProperty("--k", k.toFixed(3));
        });
        if (bar) {
          var r = stack.getBoundingClientRect(), h = r.height - window.innerHeight * .6;
          bar.parentNode.style.setProperty("--p", Math.min(1, Math.max(0, -r.top / Math.max(1, h))).toFixed(3));
        }
      }
      function onScroll() { if (visible && !ticking) { ticking = true; requestAnimationFrame(update); } }
      // Sólo trabaja mientras la sección está en pantalla
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) onScroll(); }).observe(stack);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("resize", onScroll);
      if (mq.addEventListener) mq.addEventListener("change", function () { visible = true; onScroll(); });
    });
  }

  /* Video de procedimiento: sin audio, se carga y reproduce sólo cuando está en
   pantalla; con movimiento reducido queda el póster. Botón para pausar (WCAG 2.2.2). */
function videos() {
  document.querySelectorAll("video[data-autoloop]").forEach(function (v) {
    var btn = v.parentNode.querySelector("[data-vid-toggle]");
    var paused = reduce;
    function label() {
      if (!btn) return;
      btn.textContent = paused ? "Reproducir video" : "Pausar video";
      btn.setAttribute("aria-pressed", String(paused));
    }
    function play() { var p = v.play(); if (p && p.catch) p.catch(function () { paused = true; label(); }); }
    label();
    if (btn) btn.addEventListener("click", function () {
      paused = !paused; label();
      if (paused) v.pause(); else play();
    });
    if (!("IntersectionObserver" in window)) return;
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !paused) play(); else v.pause();
    }, { threshold: .35 }).observe(v);
  });
}
document.addEventListener("DOMContentLoaded", function () { reveal(); tickers(); stacks(); videos(); });
})();
