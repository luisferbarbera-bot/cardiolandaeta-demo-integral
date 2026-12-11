/* Panel · Recordatorios. Esencial: lista para enviar manualmente por WhatsApp Business. Profesional/Integral: automáticos programados. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, F = window.CL_PLAN.f;

  function render(el, c) {
    var s = c.s, now = Date.now(), auto = F.reminders === "auto";
    var upcoming = s.appts.filter(function (a) { return a.status === "confirmada" && new Date(a.start).getTime() > now && new Date(a.start).getTime() < now + 3 * 864e5; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    var html = "";
    if (auto) {
      var all = [];
      s.appts.forEach(function (a) { (a.reminders || []).forEach(function (r) { all.push({ a: a, r: r }); }); });
      var prog = all.filter(function (x) { return x.r.status === "programado"; }).sort(function (x, y) { return x.r.at < y.r.at ? -1 : 1; });
      var sent = all.filter(function (x) { return x.r.status === "enviado"; }).sort(function (x, y) { return x.r.at < y.r.at ? 1 : -1; });
      html += '<div class="kpis">' + ui.kpi("Programados", String(prog.length), "se envían solos", { icon: "bell", accent: true }) + ui.kpi("Enviados", String(sent.length), "WhatsApp (simulado)", { icon: "send" }) +
        ui.kpi("Reglas activas", s.config.reminders.map(function (r) { return r.h + " h"; }).join(" · "), "antes de cada cita", { icon: "clock" }) + "</div>" +
        '<section class="card"><div class="card__head"><h3>' + u.icon("bell") + 'Próximos envíos automáticos</h3><button class="btn btn--small" data-run>' + u.icon("play") + "Simular el paso de 24 horas</button></div>" +
        '<div class="table-wrap"><table class="table"><thead><tr><th>Envío</th><th>Paciente</th><th>Cita</th><th>Regla</th><th>Estado</th></tr></thead><tbody>' +
        (prog.slice(0, 12).map(function (x) { var p = CL.store.patient(x.a.patientId); return "<tr><td>" + u.relDay(x.r.at.slice(0, 10)) + " " + u.fmt("time", x.r.at) + "</td><td>" + ui.who(p, x.a.code) + "</td><td>" + u.fmt("short", x.a.start) + " " + u.fmt("time", x.a.start) + "</td><td>" + u.esc(x.r.label) + "</td><td>" + ui.status("programado", "Programado") + "</td></tr>"; }).join("") || '<tr><td colspan="5" class="empty">Sin envíos programados.</td></tr>') +
        "</tbody></table></div></section>" +
        '<section class="card"><div class="card__head"><h3>' + u.icon("chat") + 'Plantilla del recordatorio</h3><span class="demo-badge">Texto de ejemplo</span></div><div class="msg-tpl bubble bubble--in" style="max-width:520px">' + u.esc(upcoming[0] ? CL.notify.templates.reminder(upcoming[0]) : "Recordatorio: tienes cita con el Dr. César Landaeta…") + "</div>" +
        '<p class="hint">Las respuestas «1» (confirmo) y «2» (reprogramar) se registrarían en la cita. En producción se envía con la API oficial de WhatsApp Business y plantillas aprobadas por Meta.</p></section>' +
        '<section class="card"><div class="card__head"><h3>' + u.icon("check") + "Últimos enviados</h3></div><ul class=\"list\">" + sent.slice(0, 8).map(function (x) { return "<li><div class=\"grow\">" + ui.who(CL.store.patient(x.a.patientId), u.esc(x.r.label) + " · cita " + u.fmt("short", x.a.start)) + '</div><small class="meta">' + u.ago(x.r.sentAt || x.r.at) + "</small></li>"; }).join("") + "</ul></section>";
    } else {
      html += '<div class="view-intro"><p>En el Plan Esencial los recordatorios son <strong>manuales</strong>: la secretaria los envía desde WhatsApp Business con un mensaje ya preparado. La automatización llega en el Plan Profesional.</p></div>' +
        '<section class="card"><div class="card__head"><h3>' + u.icon("bell") + "Citas de los próximos 3 días</h3></div>" +
        (upcoming.length ? '<ul class="list">' + upcoming.map(function (a) {
          var p = CL.store.patient(a.patientId), done = a.history.some(function (h) { return /Recordatorio manual/.test(h.action); });
          return "<li><span class=\"time\">" + u.relDay(a.start.slice(0, 10)) + "<br>" + u.fmt("time", a.start) + '</span><div class="grow">' + ui.who(p) + "</div>" + (done ? ui.status("enviado", "Enviado") : '<button class="btn btn--tiny" data-remind="' + a.id + '">' + u.icon("send") + "Enviar recordatorio</button>") + "</li>";
        }).join("") + "</ul>" : '<p class="empty">No hay citas confirmadas en los próximos 3 días.</p>') + "</section>";
    }
    el.innerHTML = html;
    u.on(el, "click", "[data-run]", function () { var n = CL.agenda.runReminders(Date.now() + 864e5); if (!n) u.toast("No hay recordatorios que venzan en las próximas 24 horas.", { sim: false }); });
    u.on(el, "click", "[data-remind]", function (e, b) { CL.agenda.manualReminder(b.getAttribute("data-remind"), "Secretaria"); });
  }

  CL.panel.register({ id: "recordatorios", title: "Recordatorios", icon: "bell", group: "Agenda", order: 12, render: render, roles: ["secretaria"],
    restrictedText: "Los recordatorios los gestiona la secretaria." });
})();
