/* Panel · Citas y solicitudes: lista con búsqueda, filtros y acciones (confirmar, reprogramar, cancelar). */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, F = window.CL_PLAN.f;
  var view = { q: "", st: F.booking === "manual" ? "pendiente" : "proximas", mod: "" };

  function filtered(s) {
    var today = u.today(), q = u.norm(view.q);
    return s.appts.filter(function (a) {
      if (view.st === "proximas" && !(a.start.slice(0, 10) >= today && CL.agenda.isActive(a))) return false;
      if (view.st && view.st !== "proximas" && view.st !== "todas" && a.status !== view.st) return false;
      if (view.mod && a.modality !== view.mod) return false;
      if (q) { var p = CL.store.patient(a.patientId); if (u.norm([p.name, p.phone, a.code].join(" ")).indexOf(q) === -1) return false; }
      return true;
    }).sort(function (a, b) {
      if (view.st === "pendiente") return a.createdAt < b.createdAt ? 1 : -1;
      if (view.st === "proximas") return a.start < b.start ? -1 : 1;
      return a.start < b.start ? 1 : -1;
    });
  }

  function render(el, c) {
    var s = c.s, counts = {};
    s.appts.forEach(function (a) { counts[a.status] = (counts[a.status] || 0) + 1; });
    var today = u.today(); counts.proximas = s.appts.filter(function (a) { return a.start.slice(0, 10) >= today && CL.agenda.isActive(a); }).length; counts.todas = s.appts.length;
    var tabs = [["pendiente", "Pendientes"], ["proximas", "Próximas"], ["confirmada", "Confirmadas"], ["cancelada", "Canceladas"], ["completada", "Atendidas"], ["inasistencia", "Inasistencias"], ["todas", "Todas"]];
    if (F.booking !== "manual") tabs = tabs.filter(function (t) { return t[0] !== "pendiente" || counts.pendiente; });
    var list = filtered(s);
    var canAct = !c.isMgr;
    el.innerHTML =
      '<div class="view-intro"><p>' + (F.booking === "manual"
        ? "Las solicitudes llegan desde la web y WhatsApp como <strong>pendientes</strong>. Confírmalas, reprográmalas o cancélalas: el paciente recibe el mensaje preparado."
        : "Las reservas se confirman <strong>automáticamente</strong> y no admiten horarios duplicados. Aquí gestionas cambios, cancelaciones y asistencia.") + '</p><span class="demo-badge">Datos ficticios</span></div>' +
      '<div class="toolbar"><div class="search">' + u.icon("search") + '<input class="input" type="search" placeholder="Buscar por nombre, teléfono o código" value="' + u.esc(view.q) + '" data-q aria-label="Buscar citas"></div>' +
      '<div class="seg" role="group" aria-label="Modalidad">' + [["", "Todas"], ["presencial", "Presencial"], ["online", "Online"]].map(function (m) { return '<button type="button" data-mod="' + m[0] + '" aria-pressed="' + (view.mod === m[0]) + '">' + m[1] + "</button>"; }).join("") + "</div>" +
      (canAct ? '<a class="btn btn--small" href="../citas/index.html">' + u.icon("plus") + (F.booking === "manual" ? "Nueva solicitud" : "Nueva reserva") + "</a>" : "") + "</div>" +
      '<div class="chips" role="group" aria-label="Estado">' + tabs.map(function (t) { return '<button type="button" class="chip" data-st="' + t[0] + '" aria-pressed="' + (view.st === t[0]) + '">' + t[1] + ' <span class="n">' + (counts[t[0]] || 0) + "</span></button>"; }).join("") + "</div>" +
      '<div class="table-wrap"><table class="table"><caption class="sr-only">Citas</caption><thead><tr><th>Paciente</th><th>Fecha y hora</th><th>Modalidad</th><th>Servicio</th><th>Canal</th><th>Estado</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' +
      (list.length ? list.slice(0, 60).map(function (a) {
        var p = CL.store.patient(a.patientId);
        var acts = '<button class="btn btn--tiny btn--ghost" data-open="' + a.id + '">Ver</button>';
        if (canAct && a.status === "pendiente") acts = '<button class="btn btn--tiny btn--ok" data-do="confirm" data-id="' + a.id + '">Confirmar</button>' + acts;
        if (canAct && CL.agenda.isActive(a)) acts += '<button class="btn btn--tiny btn--ghost" data-do="move" data-id="' + a.id + '">Reprogramar</button>';
        return '<tr class="' + (a.fresh ? "is-fresh" : "") + '"><td>' + ui.who(p, c.isMgr ? "Contacto ficticio" : u.esc(p.phone) + " · " + a.code) + "</td><td><strong>" + u.relDay(a.start.slice(0, 10)) + "</strong><br><small class=\"meta\">" + u.fmt("time", a.start) + (a.status === "pendiente" ? " · recibida " + u.ago(a.createdAt) : "") + "</small></td><td>" + ui.modality(a.modality) + "</td><td>" + u.esc(CL.agenda.service(a.service).short) + "</td><td>" + (ui.CHANNEL[a.channel] || a.channel) + "</td><td>" + ui.status(a.status) + '</td><td><div class="actions">' + acts + "</div></td></tr>";
      }).join("") : '<tr><td colspan="7" class="empty">No hay citas con estos filtros.</td></tr>') + "</tbody></table></div>" +
      (list.length > 60 ? '<p class="hint">Mostrando 60 de ' + list.length + ". Usa la búsqueda para encontrar más.</p>" : "") +
      (F.booking === "manual" ? '<p class="sim-note">' + u.icon("calendar") + "<span>Integración futura: al confirmar, la cita se crearía en el Google Calendar del consultorio. En la demo queda en este panel.</span></p>" : "");

    var qi = u.$("[data-q]", el);
    qi.addEventListener("input", function () { view.q = qi.value; var pos = qi.selectionStart; c.rerender(); var n = u.$("[data-q]"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } });
    u.on(el, "click", "[data-st]", function (e, b) { view.st = b.getAttribute("data-st"); c.rerender(); });
    u.on(el, "click", "[data-mod]", function (e, b) { view.mod = b.getAttribute("data-mod"); c.rerender(); });
    u.on(el, "click", "[data-open]", function (e, b) { ui.apptDialog(b.getAttribute("data-open")); });
    u.on(el, "click", "[data-do]", function (e, b) {
      var a = CL.store.appt(b.getAttribute("data-id")), act = b.getAttribute("data-do");
      ui.act(act === "confirm" ? "confirm" : "move", a);
    });
  }

  CL.panel.register({ id: "citas", title: F.booking === "manual" ? "Solicitudes y citas" : "Citas", icon: "inbox", group: "Agenda", order: 10, render: render, roles: ["secretaria", "doctor", "gerente"],
    count: function (s, r) { return r !== "gerente" && F.booking === "manual" ? s.appts.filter(function (a) { return a.status === "pendiente"; }).length : 0; } });
})();
