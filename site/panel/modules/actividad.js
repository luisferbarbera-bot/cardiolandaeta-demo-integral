/* Panel · Actividad (gerente): registro de acciones de la demo, filtrable. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u;
  var who = "", q = "";
  var LABEL = { secretaria: "Secretaria", doctor: "Doctor", gerente: "Gerente", paciente: "Paciente", sistema: "Sistema" };

  function render(el, c) {
    var log = c.s.log || [];
    var whos = {}; log.forEach(function (l) { whos[l.who] = (whos[l.who] || 0) + 1; });
    var list = log.filter(function (l) { return (!who || l.who === who) && (!q || u.norm(l.text).indexOf(u.norm(q)) > -1); });
    el.innerHTML = '<div class="view-intro"><p>Registro de acciones realizadas durante la demostración: quién, qué y cuándo.</p><span class="demo-badge">Registro de la demo</span></div>' +
      '<section class="card"><div class="toolbar"><div class="search">' + u.icon("search") + '<label class="sr-only" for="act-q">Buscar en la actividad</label><input id="act-q" class="input" type="search" placeholder="Buscar acción" value="' + u.esc(q) + '"></div>' +
      '<div class="chips" role="group" aria-label="Filtrar por perfil"><button type="button" class="chip" data-who="" aria-pressed="' + !who + '">Todos <span class="n">' + log.length + "</span></button>" +
      Object.keys(whos).map(function (k) { return '<button type="button" class="chip" data-who="' + u.esc(k) + '" aria-pressed="' + (who === k) + '">' + u.esc(LABEL[k] || u.cap(k)) + ' <span class="n">' + whos[k] + "</span></button>"; }).join("") + "</div></div>" +
      (list.length ? '<ul class="actlog">' + list.slice(0, 120).map(function (l) { return '<li><time datetime="' + l.at + '">' + u.fmt("dm", l.at) + " " + u.fmt("time", l.at) + "</time><strong>" + u.esc(LABEL[l.who] || u.cap(l.who)) + "</strong><span>" + u.esc(l.text) + "</span></li>"; }).join("") + "</ul>" : '<p class="empty">No hay acciones que coincidan.</p>') +
      '<p class="sim-note" style="margin-top:14px">' + u.icon("shield") + "<span>En producción este registro es una auditoría real en el servidor: usuario autenticado, fecha, acción y dato afectado, sin posibilidad de edición.</span></p></section>";
    var input = u.$("#act-q", el);
    input.addEventListener("input", function () { q = input.value; var pos = input.selectionStart; render(el, c); var n = u.$("#act-q", el); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* nada */ } });
    u.on(el, "click", "[data-who]", function (e, b) { who = b.getAttribute("data-who"); render(el, c); });
  }

  CL.panel.register({ id: "actividad", title: "Actividad", icon: "clipboard", group: "Gestión", order: 80, roles: ["gerente"], render: render,
    restrictedText: "El registro de actividad lo revisa la gerencia." });
})();
