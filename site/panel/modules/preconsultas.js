/* @min:2 · Panel · Preconsultas.
   Doctor: ve el contenido y marca "Revisada" (Integral: crea el informe).
   Secretaria: sólo estado y datos administrativos; nunca motivo ni antecedentes. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, F = window.CL_PLAN.f;
  var filt = { when: "hoy", st: "todas" };
  var LABEL = { pendiente: "Pendiente", enviada: "Completada", revisada: "Revisada" };

  function rows(s) {
    var today = u.today();
    return (s.preconsultas || []).map(function (p) { return { p: p, a: CL.store.appt(p.apptId) }; })
      .filter(function (x) { return x.a && x.a.status !== "cancelada"; })
      .filter(function (x) { var d = x.a.start.slice(0, 10); return filt.when === "hoy" ? d === today : filt.when === "proximos" ? d > today : d < today; })
      .filter(function (x) { return filt.st === "todas" || x.p.status === filt.st; })
      .sort(function (x, y) { return x.a.start < y.a.start ? -1 : 1; });
  }

  function linkFor(a) {
    var base = location.href.split("/panel/")[0];
    return base + "/preconsulta/index.html?cita=" + encodeURIComponent(a.code);
  }

  function render(el, c) {
    var s = c.s, list = rows(s), all = (s.preconsultas || []);
    var cnt = function (st) { return all.filter(function (p) { return p.status === st; }).length; };
    el.innerHTML =
      '<div class="view-intro"><p>Autoencuesta que el paciente completa desde su celular, por enlace o con el QR de la sala de espera. <span class="demo-badge">Datos ficticios</span></p></div>' +
      '<div class="kpis">' + ui.kpi("Pendientes", String(cnt("pendiente")), "esperan al paciente", { icon: "clock" }) + ui.kpi("Completadas", String(cnt("enviada")), c.isDoctor ? "por revisar" : "listas para el doctor", { icon: "clipboard", accent: true }) + ui.kpi("Revisadas", String(cnt("revisada")), "por el doctor", { icon: "check" }) + "</div>" +
      (c.isSec ? '<p class="restricted">' + u.icon("lock") + "<span>Como secretaria ves el estado y los datos de contacto. El motivo y los antecedentes sólo los ve el doctor.</span></p>" : "") +
      '<section class="card"><div class="toolbar"><div class="seg" role="group" aria-label="Período">' + [["hoy", "Hoy"], ["proximos", "Próximos días"], ["anteriores", "Anteriores"]].map(function (x) { return '<button type="button" data-when="' + x[0] + '" aria-pressed="' + (filt.when === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div>" +
      '<div class="chips" role="group" aria-label="Estado">' + [["todas", "Todas"], ["pendiente", "Pendientes"], ["enviada", "Completadas"], ["revisada", "Revisadas"]].map(function (x) { return '<button type="button" class="chip" data-st="' + x[0] + '" aria-pressed="' + (filt.st === x[0]) + '">' + x[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="table-wrap" style="margin-top:14px"><table class="table"><thead><tr><th>Paciente</th><th>Cita</th><th>Estado</th><th>Vía</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' +
      (list.length ? list.map(function (x) {
        var p = CL.store.patient(x.a.patientId);
        var acts = '<button class="btn btn--tiny btn--ghost" data-open="' + x.p.id + '">' + (c.isDoctor && x.p.status !== "pendiente" ? "Ver respuestas" : "Detalle") + "</button>";
        if (x.p.status === "pendiente") acts += '<button class="btn btn--tiny btn--ghost" data-resend="' + x.p.id + '">' + u.icon("send") + "Reenviar enlace</button>";
        if (c.isDoctor && x.p.status === "enviada") acts += '<button class="btn btn--tiny btn--ok" data-review="' + x.p.id + '">Marcar revisada</button>';
        if (c.isDoctor && F.reports && x.p.status !== "pendiente") acts += '<a class="btn btn--tiny" href="#/informes?cita=' + x.a.id + '">' + u.icon("file") + "Crear informe</a>";
        return "<tr" + (x.a.fresh ? ' class="is-fresh"' : "") + "><td>" + ui.who(p) + "</td><td>" + u.relDay(x.a.start.slice(0, 10)) + " " + u.fmt("time", x.a.start) + "<br>" + ui.modality(x.a.modality) + "</td><td>" + ui.status(x.p.status === "pendiente" ? "pendiente" : x.p.status, LABEL[x.p.status]) + (x.p.submittedAt ? '<br><small class="meta">' + u.ago(x.p.submittedAt) + "</small>" : "") + "</td><td><small>" + u.esc(x.p.via || "") + '</small></td><td><div class="actions">' + acts + "</div></td></tr>";
      }).join("") : '<tr><td colspan="5" class="empty">No hay preconsultas con este filtro.</td></tr>') + "</tbody></table></div></section>";

    u.on(el, "click", "[data-when]", function (e, b) { filt.when = b.getAttribute("data-when"); c.rerender(); });
    u.on(el, "click", "[data-st]", function (e, b) { filt.st = b.getAttribute("data-st"); c.rerender(); });
    u.on(el, "click", "[data-open]", function (e, b) { detail(b.getAttribute("data-open"), c); });
    u.on(el, "click", "[data-resend]", function (e, b) { resend(b.getAttribute("data-resend")); });
    u.on(el, "click", "[data-review]", function (e, b) { review(b.getAttribute("data-review")); });
  }

  function resend(id) {
    var pre = CL.store.pre(id), a = CL.store.appt(pre.apptId), p = CL.store.patient(a.patientId);
    u.modal({ title: "Reenviar preconsulta · " + a.code, ok: "Enviar por WhatsApp (simulado)",
      body: '<div class="qr-wrap" style="display:grid;justify-items:center;gap:8px">' + u.qrSvg(linkFor(a), 168) + '<p class="hint">El paciente puede escanearlo en sala de espera.</p></div><label class="field"><span>Enlace directo</span><input class="input" readonly value="' + u.esc(linkFor(a)) + '"></label><p class="sim-note">' + u.icon("chat") + "<span>Se enviará a " + u.esc(p.name) + " (" + u.esc(p.phone) + "). Simulación: no sale ningún mensaje.</span></p>",
      onOk: function () {
        CL.notify.custom(a, "Enlace de preconsulta", "Hola " + p.name.split(" ")[0] + ", completa tu preconsulta antes de tu cita " + a.code + ": " + linkFor(a));
        u.toast("Enlace de preconsulta enviado a " + p.name + ".", { title: "Mensaje enviado", icon: "send", kind: "ok" });
      } });
  }

  function review(id) {
    CL.store.update(function (s) {
      var pre = s.preconsultas.filter(function (p) { return p.id === id; })[0];
      pre.status = "revisada"; pre.reviewedAt = new Date().toISOString();
    }, "Preconsulta revisada", "doctor");
    u.toast("Marcada como revisada.", { title: "Preconsulta", icon: "check", kind: "ok", sim: false });
  }

  function detail(id, c) {
    var pre = CL.store.pre(id), a = CL.store.appt(pre.apptId), p = CL.store.patient(a.patientId), d = pre.data || {};
    var admin = '<dl class="kv"><dt>Paciente</dt><dd>' + u.esc(p.name) + ' <span class="demo-badge">ficticio</span></dd><dt>Teléfono</dt><dd>' + u.esc(p.phone) + "</dd><dt>Cita</dt><dd>" + a.code + " · " + u.fmt("full", a.start) + " " + u.fmt("time", a.start) + "</dd><dt>Estado</dt><dd>" + ui.status(pre.status, LABEL[pre.status]) + "</dd><dt>Vía</dt><dd>" + u.esc(pre.via || "—") + "</dd>" + (pre.submittedAt ? "<dt>Enviada</dt><dd>" + u.fmt("short", pre.submittedAt) + " " + u.fmt("time", pre.submittedAt) + "</dd>" : "") + (pre.draft ? "<dt>Borrador</dt><dd>El paciente empezó y guardó un borrador</dd>" : "") + "</dl>";
    var clinical;
    if (!c.isDoctor) clinical = '<p class="restricted">' + u.icon("lock") + "<span>Contenido clínico visible sólo para el doctor.</span></p>";
    else if (pre.status === "pendiente") clinical = '<p class="empty">El paciente aún no completa la preconsulta.</p>';
    else {
      var r = [["Primera consulta", d.firstVisit], ["Motivo", d.reason], ["Estudios previos", d.previousStudies], ["Año de nacimiento", d.birthYear], ["Cómo nos conoció", d.referral], ["Contacto de emergencia", d.emergencyContact]];
      if (d.history) r.push(["Antecedentes", d.history.join(", ")], ["Dispositivo", d.device], ["Medicamentos", d.meds], ["Alergias", d.allergies]);
      clinical = '<p class="label">Respuestas del paciente</p><dl class="kv">' + r.map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + u.esc(x[1] || "—") + "</dd>"; }).join("") + '</dl><p class="hint">Información referida por el paciente, sin validar. Datos ficticios de demostración.</p>';
    }
    var acts = "";
    if (c.isDoctor && pre.status === "enviada") acts += '<button class="btn btn--small btn--ok" value="review">Marcar revisada</button>';
    if (c.isDoctor && F.reports && pre.status !== "pendiente") acts += '<button class="btn btn--small" value="report">Crear informe</button>';
    u.modal({ title: "Preconsulta · " + a.code, body: admin + clinical, actions: acts + '<button class="btn btn--small btn--ghost" value="close">Cerrar</button>',
      onClose: function (v) { if (v === "review") review(id); if (v === "report") location.hash = "#/informes?cita=" + a.id; } });
  }

  CL.panel.register({ id: "preconsultas", title: "Preconsultas", icon: "clipboard", group: "Pacientes", order: 30, roles: ["doctor", "secretaria"], render: render,
    restrictedText: "Las preconsultas contienen información clínica: sólo las ven el doctor (contenido) y la secretaria (estado).",
    count: function (s, r) { return r === "doctor" ? (s.preconsultas || []).filter(function (p) { return p.status === "enviada"; }).length : 0; } });
})();
