/* ==========================================================================
   CL.dock · modo presentación para la reunión por Zoom
   - Botón flotante con el plan, accesos a cada vista y recorrido guiado.
   - "Reiniciar demo" devuelve los datos ficticios al estado inicial.
   - Tecla "." oculta/muestra estos controles (para capturas o para que el
     doctor vea la página limpia). No es parte del producto final.
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL, u = CL.u, PLAN = root.CL_PLAN;
  if (!PLAN) return;
  var TKEY = "cl-tour-" + PLAN.id, HKEY = "cl-dock-hidden";
  var SS = (function () { try { return root.sessionStorage; } catch (e) { var m = {}; return { getItem: function (k) { return m[k] || null; }, setItem: function (k, v) { m[k] = v; }, removeItem: function (k) { delete m[k]; } }; } })();

  function tour() { try { return JSON.parse(localStorage.getItem(TKEY)) || { active: false, i: 0 }; } catch (e) { return { active: false, i: 0 }; } }
  function setTour(t) { try { localStorage.setItem(TKEY, JSON.stringify(t)); } catch (e) { /* sin almacenamiento */ } }

  function lastCode() {
    var s = CL.store.get();
    if (s.ui && s.ui.lastCode && CL.store.appt(s.ui.lastCode)) return s.ui.lastCode;
    var pre = (s.preconsultas || []).filter(function (p) { return p.status === "pendiente"; })[0];
    var a = pre && CL.store.appt(pre.apptId);
    return a ? a.code : "";
  }
  function href(h) { return u.url(h.replace("{cita}", encodeURIComponent(lastCode()))); }

  function here(h) {
    var a = document.createElement("a"); a.href = href(h);
    var p1 = a.pathname.replace(/index\.html$/, ""), p2 = location.pathname.replace(/index\.html$/, "");
    if (p1 !== p2) return false;
    var rol = /rol=(\w+)/.exec(a.search), hash = a.hash.split("?")[0];
    if (rol && CL.store.role && CL.store.role() !== rol[1]) return false;
    if (hash && hash !== location.hash.split("?")[0]) return false;
    return true;
  }

  function render() {
    var old = u.$(".dock"); if (old) old.remove();
    var oldCard = u.$(".tour-card"); if (oldCard) oldCard.remove();
    var t = tour(), steps = PLAN.tour || [];
    var d = document.createElement("div");
    d.className = "dock";
    d.innerHTML =
      '<div class="dock__sheet" id="dock-sheet" role="dialog" aria-label="Modo presentación">' +
        '<div class="dock__plan"><strong>' + u.esc(PLAN.name) + '</strong><small>' + u.esc(PLAN.concept) + ' · demostración con datos ficticios</small></div>' +
        '<h2>Recorrido guiado</h2><ol class="dock__steps">' + steps.map(function (s, i) {
          return '<li><a href="' + u.esc(href(s.href)) + '" data-step="' + i + '" class="' + (t.active && t.i === i ? "is-current" : "") + '">' + u.esc(s.title) + "</a></li>";
        }).join("") + "</ol>" +
        '<div class="dock__row">' + (t.active ? '<button class="btn btn--tiny btn--ghost" data-dock="stop">Terminar recorrido</button>' : '<button class="btn btn--tiny" data-dock="start">' + u.icon("play") + "Iniciar recorrido</button>") + "</div>" +
        "<h2>Vistas</h2><nav class=\"dock__views\" aria-label=\"Vistas de la demo\">" + PLAN.views.map(function (v) {
          return '<a href="' + u.esc(href(v.href)) + '"' + (here(v.href) ? ' aria-current="page"' : "") + ">" + u.icon(v.icon) + u.esc(v.label) + "</a>";
        }).join("") + "</nav>" +
        '<div class="dock__row"><button class="btn btn--tiny btn--ghost" data-dock="reset">' + u.icon("refresh") + 'Reiniciar demo</button><button class="btn btn--tiny btn--ghost" data-dock="hide">Ocultar controles (tecla .)</button></div>' +
      "</div>" +
      '<button class="dock__btn" aria-expanded="false" aria-controls="dock-sheet">' + u.icon("layers") + "Demo <small>" + u.esc(PLAN.name) + "</small></button>" +
      (t.active ? '<span class="dock__tour"><button class="icon-btn" data-dock="prev" aria-label="Paso anterior"' + (t.i === 0 ? " disabled" : "") + ">" + u.icon("chevron-left") + "</button><span>" + (t.i + 1) + "/" + steps.length + " · " + u.esc(steps[t.i].title) + '</span><button class="icon-btn" data-dock="next" aria-label="Paso siguiente"' + (t.i >= steps.length - 1 ? " disabled" : "") + ">" + u.icon("chevron") + "</button></span>" : "");
    document.body.appendChild(d);

    if (t.active && steps[t.i] && !SS.getItem("cl-card-off-" + t.i)) {
      var c = document.createElement("div");
      c.className = "tour-card"; c.setAttribute("role", "note");
      c.innerHTML = "<small>Paso " + (t.i + 1) + " de " + steps.length + "</small><strong>" + u.esc(steps[t.i].title) + "</strong><p>" + u.esc(steps[t.i].text) + '</p><button class="icon-btn" data-dock="card-off" aria-label="Ocultar nota">' + u.icon("x") + "</button>";
      document.body.appendChild(c);
      c.addEventListener("click", function (e) { if (e.target.closest("[data-dock='card-off']")) { SS.setItem("cl-card-off-" + t.i, "1"); c.remove(); } });
    }

    var btn = d.querySelector(".dock__btn");
    btn.addEventListener("click", function () { var open = d.classList.toggle("is-open"); btn.setAttribute("aria-expanded", String(open)); });
    d.addEventListener("click", function (e) {
      var a = e.target.closest("[data-step]");
      if (a) { setTour({ active: true, i: +a.getAttribute("data-step") }); return; }
      var b = e.target.closest("[data-dock]"); if (!b) return;
      var act = b.getAttribute("data-dock"), tt = tour();
      if (act === "start") go(0);
      if (act === "stop") { setTour({ active: false, i: 0 }); render(); }
      if (act === "next") go(tt.i + 1);
      if (act === "prev") go(tt.i - 1);
      if (act === "hide") toggleHidden(true);
      if (act === "reset") u.confirm("Reiniciar la demostración", "Se borrarán las citas, preconsultas, informes y mensajes creados durante la demo y se restaurarán los datos ficticios iniciales.", "Reiniciar", function () {
        CL.store.reset(); setTour({ active: false, i: 0 });
        try { Object.keys(SS).forEach(function (k) { if (k.indexOf("cl-") === 0) SS.removeItem(k); }); } catch (err) { /* nada */ }
        location.href = u.url("index.html");
      });
    });
    document.addEventListener("click", function (e) { if (d.classList.contains("is-open") && !d.contains(e.target)) { d.classList.remove("is-open"); btn.setAttribute("aria-expanded", "false"); } });
  }

  function go(i) {
    var steps = PLAN.tour; i = Math.max(0, Math.min(steps.length - 1, i));
    setTour({ active: true, i: i });
    SS.removeItem("cl-card-off-" + i);
    var target = href(steps[i].href);
    var a = document.createElement("a"); a.href = target;
    if (a.pathname === location.pathname && a.search === location.search) { location.hash = a.hash; render(); if (root.CL.panel) root.CL.panel.route(); }
    else location.href = target;
  }

  function toggleHidden(force) {
    var on = force != null ? force : !document.documentElement.classList.contains("is-presenting-off");
    document.documentElement.classList.toggle("is-presenting-off", on);
    try { SS.setItem(HKEY, on ? "1" : ""); } catch (e) { /* nada */ }
    if (on) u.toast("Pulsa la tecla «.» para volver a mostrarlos.", { title: "Controles de demo ocultos", sim: false, ms: 2600 });
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "." && !/input|textarea|select/i.test(e.target.tagName) && !e.target.isContentEditable) toggleHidden();
  });
  document.addEventListener("DOMContentLoaded", function () {
    if (u.qs("presentar") === "0" || SS.getItem(HKEY)) document.documentElement.classList.add("is-presenting-off");
    render();
    CL.store.on(function () { /* refresca el enlace de la última cita en el recorrido */ if (!u.$(".dock.is-open")) render(); });
    root.addEventListener("hashchange", function () { if (!u.$(".dock.is-open")) render(); });
  });
  CL.dock = { render: render, go: go };
})(window);
