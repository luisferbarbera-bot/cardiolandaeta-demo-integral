/* ==========================================================================
   Cardiolandaeta · DEMO comercial · utilidades compartidas (window.CL)
   Scripts clásicos (no módulos ES) para que todo funcione también con file://.
   Zona horaria fija: America/Caracas (UTC-4, sin horario de verano).
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL = root.CL || {};
  var TZ = "America/Caracas";

  /* ---------- Texto y HTML ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function icon(name, cls) { return '<svg class="ico ' + (cls || "") + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>'; }
  function cap(s) { s = String(s || ""); return s.charAt(0).toUpperCase() + s.slice(1); }
  function initials(name) { return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  function uid(prefix) { return (prefix || "id") + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function slug(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function norm(s) { return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

  /* ---------- Fechas (siempre en Caracas) ---------- */
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today(now) {
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now || new Date());
    var g = function (t) { return p.filter(function (x) { return x.type === t; })[0].value; };
    return g("year") + "-" + g("month") + "-" + g("day");
  }
  function nowHM(now) {
    var p = new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(now || new Date());
    var g = function (t) { return p.filter(function (x) { return x.type === t; })[0].value; };
    return g("hour").replace("24", "00") + ":" + g("minute");
  }
  function asDate(ymd) { return new Date(ymd + "T12:00:00-04:00"); }
  function addDays(ymd, n) { var d = asDate(ymd); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function dow(ymd) { return asDate(ymd).getUTCDay(); } // 0 = domingo
  function iso(ymd, hm) { return ymd + "T" + hm + ":00-04:00"; }
  function addMin(hm, m) { var p = hm.split(":"), t = (+p[0]) * 60 + (+p[1]) + m; return pad(Math.floor(t / 60)) + ":" + pad(t % 60); }
  function toMin(hm) { var p = hm.split(":"); return (+p[0]) * 60 + (+p[1]); }
  function ymdOf(isoStr) { return String(isoStr).slice(0, 10); }
  function hmOf(isoStr) { return String(isoStr).slice(11, 16); }
  function weekStart(ymd) { var d = dow(ymd); return addDays(ymd, d === 0 ? -6 : 1 - d); } // lunes
  function daysBetween(a, b) { return Math.round((asDate(b) - asDate(a)) / 864e5); }
  function hoursUntil(isoStr, now) { return (new Date(isoStr).getTime() - (now || new Date()).getTime()) / 36e5; }

  var F = {
    long: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }),
    full: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    short: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }),
    dm: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, day: "numeric", month: "short" }),
    dmy: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, day: "2-digit", month: "2-digit", year: "numeric" }),
    wd: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, weekday: "short" }),
    time: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }),
    month: new Intl.DateTimeFormat("es-VE", { timeZone: TZ, month: "long", year: "numeric" })
  };
  function fmt(kind, v) {
    var d = typeof v === "string" ? (v.length === 10 ? asDate(v) : new Date(v)) : v;
    var out = F[kind].format(d);
    if (kind === "time") out = out.replace(/\s?a\.\s?m\./, " a. m.").replace(/\s?p\.\s?m\./, " p. m.");
    return kind === "time" || kind === "dmy" ? out : cap(out);
  }
  function relDay(ymd, ref) {
    var n = daysBetween(ref || today(), ymd);
    if (n === 0) return "Hoy"; if (n === 1) return "Mañana"; if (n === -1) return "Ayer";
    return fmt("short", ymd);
  }
  function ago(isoStr) {
    var m = Math.round((Date.now() - new Date(isoStr).getTime()) / 6e4);
    if (m < 1) return "ahora"; if (m < 60) return "hace " + m + " min";
    var h = Math.round(m / 60); if (h < 24) return "hace " + h + " h";
    var d = Math.round(h / 24); return "hace " + d + (d === 1 ? " día" : " días");
  }

  /* ---------- DOM ---------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function on(el, ev, sel, fn) {
    el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); });
  }
  function qs(name) { var m = new RegExp("[?&]" + name + "=([^&#]*)").exec(location.search); return m ? decodeURIComponent(m[1].replace(/\+/g, " ")) : null; }

  /* Ruta relativa desde la página actual a la raíz del sitio (data-root en <html>) */
  function rootPath() { return document.documentElement.getAttribute("data-root") || "./"; }
  function url(p) { return rootPath() + p; }

  /* ---------- Toasts (notificaciones simuladas visibles) ---------- */
  function toastHost() {
    var h = $(".toasts");
    if (!h) { h = document.createElement("div"); h.className = "toasts"; h.setAttribute("role", "status"); h.setAttribute("aria-live", "polite"); document.body.appendChild(h); }
    return h;
  }
  function toast(text, opts) {
    opts = opts || {};
    var t = document.createElement("div");
    t.className = "toast toast--" + (opts.kind || "info");
    t.innerHTML = (opts.icon ? icon(opts.icon) : "") + '<div><strong>' + esc(opts.title || "") + '</strong>' + (opts.title ? "<br>" : "") + '<span>' + esc(text) + "</span>" + (opts.sim !== false ? '<small class="toast__sim">Simulación · no se envió nada real</small>' : "") + "</div>";
    toastHost().appendChild(t);
    requestAnimationFrame(function () { t.classList.add("is-in"); });
    setTimeout(function () { t.classList.remove("is-in"); setTimeout(function () { t.remove(); }, 400); }, opts.ms || 4800);
  }

  /* ---------- Modal accesible (dialog nativo) ---------- */
  function modal(opts) {
    var d = document.createElement("dialog");
    d.className = "modal " + (opts.cls || "");
    d.innerHTML = '<form method="dialog" class="modal__box"><header class="modal__head"><h2>' + esc(opts.title) + '</h2><button class="icon-btn" value="cancel" aria-label="Cerrar">' + icon("x") + '</button></header><div class="modal__body">' + opts.body + '</div>' + (opts.actions === false ? "" : '<footer class="modal__foot">' + (opts.actions || '<button class="btn btn--ghost btn--small" value="cancel">Cancelar</button><button class="btn btn--small" value="ok">' + esc(opts.ok || "Aceptar") + "</button>") + "</footer>") + "</form>";
    document.body.appendChild(d);
    d.addEventListener("close", function () {
      var form = d.querySelector("form");
      if (d.returnValue === "ok" && opts.onOk) {
        var r = opts.onOk(new FormData(form), d);
        if (r === false) { d.showModal(); return; }
      }
      if (opts.onClose) opts.onClose(d.returnValue);
      d.remove();
    });
    d.showModal();
    if (opts.onOpen) opts.onOpen(d);
    return d;
  }
  function confirmDialog(title, text, ok, cb) {
    modal({ title: title, body: "<p>" + esc(text) + "</p>", ok: ok || "Confirmar", onOk: function () { cb(); } });
  }

  /* ---------- PRNG determinista para datos ficticios ---------- */
  function rng(seed) {
    var s = seed >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------- QR (vendor/qrcode.js, MIT) ---------- */
  function qrSvg(text, size) {
    if (!root.qrcode) return '<div class="qr-missing">QR</div>';
    var q = root.qrcode(0, "M"); q.addData(text); q.make();
    var n = q.getModuleCount(), cell = (size || 160) / (n + 8), d = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += "M" + ((c + 4) * cell).toFixed(2) + " " + ((r + 4) * cell).toFixed(2) + "h" + cell.toFixed(2) + "v" + cell.toFixed(2) + "h-" + cell.toFixed(2) + "z";
    return '<svg class="qr" viewBox="0 0 ' + size + " " + size + '" width="' + size + '" height="' + size + '" role="img" aria-label="Código QR de demostración"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#141239"/></svg>';
  }

  CL.u = {
    TZ: TZ, esc: esc, icon: icon, cap: cap, initials: initials, uid: uid, slug: slug, norm: norm, pad: pad,
    today: today, nowHM: nowHM, asDate: asDate, addDays: addDays, dow: dow, iso: iso, addMin: addMin, toMin: toMin,
    ymdOf: ymdOf, hmOf: hmOf, weekStart: weekStart, daysBetween: daysBetween, hoursUntil: hoursUntil, fmt: fmt, relDay: relDay, ago: ago,
    $: $, $$: $$, on: on, qs: qs, url: url, rootPath: rootPath, toast: toast, modal: modal, confirm: confirmDialog, rng: rng, qrSvg: qrSvg
  };
  if (typeof module !== "undefined" && module.exports) module.exports = CL.u;
})(typeof window !== "undefined" ? window : globalThis);
