/* @min:3 · Panel · Teleconsultas: estado de instrucciones, pago (simulado), preconsulta y enlace. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui;

  function list(s) {
    var from = u.addDays(u.today(), -1);
    return s.appts.filter(function (a) { return a.modality === "online" && CL.agenda.isActive(a) && a.start.slice(0, 10) >= from && a.end > new Date().toISOString(); })
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }
  function yes(ok, a, b) { return '<span class="st st--' + (ok ? "ok" : "pendiente") + '">' + (ok ? a : b) + "</span>"; }

  function render(el, c) {
    var items = list(c.s);
    var paid = items.filter(function (a) { return a.tele && a.tele.paid; }).length, verified = items.filter(function (a) { return a.tele && a.tele.verified; }).length;
    el.innerHTML = '<div class="view-intro"><p>Consultas online próximas. Pagos y videollamadas son simulados. <span class="demo-badge">Datos ficticios</span></p><a class="btn btn--small btn--ghost" href="../teleconsulta/index.html">' + u.icon("out") + "Ver portal del paciente</a></div>" +
      '<div class="kpis">' + ui.kpi("Teleconsultas próximas", String(items.length), "confirmadas o por confirmar", { icon: "video", accent: true }) + ui.kpi("Pagos registrados", paid + "/" + items.length, verified + " verificados por la secretaria", { icon: "cash" }) + ui.kpi("Instrucciones leídas", items.filter(function (a) { return a.tele && a.tele.instructionsRead; }).length + "/" + items.length, "pacientes preparados", { icon: "check" }) + "</div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Paciente</th><th>Fecha</th><th>Instrucciones</th><th>Pago</th><th>Preconsulta</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' +
      (items.length ? items.map(function (a) {
        var t = a.tele || {}, pre = CL.store.preFor(a.id), p = CL.store.patient(a.patientId);
        var acts = '<button class="btn btn--tiny btn--ghost" data-resend="' + a.id + '">' + u.icon("send") + "Reenviar enlace</button>";
        if (c.isSec && t.paid && !t.verified) acts += '<button class="btn btn--tiny btn--ok" data-verify="' + a.id + '">Verificar pago</button>';
        if (c.isDoctor) acts += '<button class="btn btn--tiny" data-room="' + a.id + '">' + u.icon("video") + "Entrar a la sala</button>";
        return "<tr><td>" + ui.who(p, a.code) + "</td><td>" + u.relDay(a.start.slice(0, 10)) + "<br><strong>" + u.fmt("time", a.start) + "</strong></td><td>" + yes(t.instructionsRead, "Leídas", "Pendiente") + "</td><td>" + (t.verified ? yes(true, "Verificado") : t.paid ? '<span class="st st--info">Registrado</span><br><small class="meta">' + u.esc(t.payRef) + "</small>" : yes(false, "", "Pendiente")) + "</td><td>" + (pre ? yes(pre.status !== "pendiente", pre.status === "revisada" ? "Revisada" : "Completada", "Pendiente") : "—") + '</td><td><div class="actions">' + acts + "</div></td></tr>";
      }).join("") : '<tr><td colspan="6" class="empty">No hay teleconsultas próximas.</td></tr>') + "</tbody></table></div>" +
      '<p class="sim-note">' + u.icon("link") + "<span>En producción el enlace lo generaría Google Meet u otra plataforma desde la cuenta del consultorio, y el pago se conciliaría manualmente o con la pasarela elegida.</span></p>";

    u.on(el, "click", "[data-resend]", function (e, b) {
      var a = CL.store.appt(b.getAttribute("data-resend")), p = CL.store.patient(a.patientId);
      CL.notify.custom(a, "Enlace de videollamada", "Hola " + p.name.split(" ")[0] + ", este es el enlace de tu teleconsulta del " + u.fmt("long", a.start) + " a las " + u.fmt("time", a.start) + ": " + a.tele.link);
      u.toast("Enlace enviado a " + p.name + ".", { title: "Mensaje enviado", icon: "send", kind: "ok" });
    });
    u.on(el, "click", "[data-verify]", function (e, b) {
      var id = b.getAttribute("data-verify");
      CL.store.update(function (s) { var a = s.appts.filter(function (x) { return x.id === id; })[0]; a.tele.verified = true; a.history.push({ at: new Date().toISOString(), by: "Secretaria", action: "Pago verificado (simulado)" }); }, "Pago de teleconsulta verificado");
      u.toast("Pago marcado como verificado.", { title: "Teleconsulta", icon: "check", kind: "ok", sim: false });
    });
    u.on(el, "click", "[data-room]", function (e, b) {
      var a = CL.store.appt(b.getAttribute("data-room")), p = CL.store.patient(a.patientId);
      u.modal({ title: "Sala de videollamada (simulada)", actions: '<button class="btn btn--small btn--red" value="close">Salir</button>',
        body: '<div style="aspect-ratio:16/9;border-radius:14px;background:radial-gradient(circle at 50% 40%,#2B2766,#141239 70%);display:grid;place-items:center;color:#C9CCEA;text-align:center;padding:16px"><p><strong style="color:#fff">' + u.esc(p.name) + "</strong><br>" + u.fmt("time", a.start) + " · " + a.code + '<br><small>Demostración: no hay conexión real.</small></p></div><p class="hint">En la consulta real, desde aquí el doctor abre la preconsulta y, al terminar, el informe.</p>' });
    });
  }

  CL.panel.register({ id: "teleconsultas", title: "Teleconsultas", icon: "video", group: "Operación", order: 22, roles: ["secretaria", "doctor"], render: render,
    count: function (s, r) { return r === "secretaria" ? s.appts.filter(function (a) { return a.modality === "online" && a.tele && a.tele.paid && !a.tele.verified && CL.agenda.isActive(a); }).length : 0; } });
})();
