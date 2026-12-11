/* ==========================================================================
   Portal de teleconsulta (DEMO) · Plan Integral
   Estado guardado en la cita: a.tele = { link, paid, payRef, instructionsRead }.
   - Pago SIMULADO: genera una referencia DEMO; nunca procesa nada.
   - Videollamada SIMULADA: enlace ficticio (.invalid) y sala de muestra.
   - Cancelar o reprogramar respeta la regla de horas (CL.agenda, asPatient).
   ========================================================================== */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u;
  var CHECKS = ["Tengo buena conexión a internet (wifi o datos)", "Estaré en un lugar tranquilo y con buena luz", "Tengo a mano mis estudios e informes recientes", "Me conectaré 10 minutos antes de la hora"];
  var METHODS = [{ id: "pagomovil", label: "Pago móvil", icon: "phone" }, { id: "transferencia", label: "Transferencia", icon: "cash" }, { id: "zelle", label: "Zelle", icon: "send" }, { id: "consultorio", label: "En el consultorio", icon: "pin" }];
  var app, apptId = null;

  function onlineAppts() {
    return CL.store.get().appts.filter(function (a) { return a.modality === "online" && CL.agenda.isActive(a) && a.end > new Date().toISOString(); })
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; });
  }

  function renderAccess(msg) {
    var list = onlineAppts().slice(0, 4);
    app.innerHTML = '<form class="panel-card" id="access" novalidate><h2>Ingresa con tu cita</h2>' +
      '<label class="field"><span>Código de la cita</span><input class="input" name="code" autocomplete="off" placeholder="CL-000" required></label>' +
      '<label class="field"><span>Teléfono con el que agendaste</span><input class="input" name="phone" type="tel" inputmode="tel" placeholder="+58 414 555 0000" required></label>' +
      (msg ? '<p class="err" role="alert">' + u.esc(msg) + "</p>" : "") +
      '<div class="row-actions"><button class="btn" type="submit">Continuar</button><a class="btn btn--ghost" href="../citas/index.html?modalidad=online">' + u.icon("video") + "Agendar consulta online</a></div>" +
      (list.length ? '<div><p class="label">Atajo de la demostración</p><ul class="list">' + list.map(function (a) {
        return '<li><div class="grow"><strong>' + u.esc(CL.store.patient(a.patientId).name) + '</strong><br><small class="hint">' + u.fmt("short", a.start) + " · " + u.fmt("time", a.start) + '</small></div><a class="btn btn--tiny btn--ghost" href="?cita=' + encodeURIComponent(a.code) + '">' + a.code + "</a></li>";
      }).join("") + "</ul></div>" : "") + "</form>";
    u.$("#access").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = new FormData(e.target), a = CL.store.appt(String(f.get("code") || "").trim().toUpperCase());
      if (!a) { renderAccess("No encontramos una cita con ese código."); return; }
      var d1 = String(f.get("phone") || "").replace(/\D/g, "").slice(-7), d2 = String(CL.store.patient(a.patientId).phone).replace(/\D/g, "").slice(-7);
      if (d1.length < 7 || d1 !== d2) { renderAccess("El teléfono no coincide con el de la cita."); return; }
      open(a);
    });
  }

  function open(a) {
    apptId = a.id;
    CL.store.update(function (s) { s.ui = s.ui || {}; s.ui.lastCode = a.code; });
    if (a.modality !== "online") {
      app.innerHTML = '<div class="panel-card"><h2>Esta cita es presencial</h2><p>La cita <span class="code">' + a.code + "</span> es en el consultorio (" + u.fmt("long", a.start) + ", " + u.fmt("time", a.start) + '). Si prefieres una consulta online, agenda una nueva.</p><div class="row-actions"><a class="btn" href="../citas/index.html?modalidad=online">' + u.icon("video") + 'Agendar consulta online</a><a class="btn btn--ghost" href="./">Volver</a></div></div>';
      return;
    }
    if (!a.tele) CL.store.update(function (s) { var x = s.appts.filter(function (y) { return y.id === a.id; })[0]; x.tele = { link: "https://meet.ejemplo-demo.invalid/" + x.code.toLowerCase(), paid: false, payRef: "", instructionsRead: false }; });
    render();
  }

  function status(a) {
    if (a.status === "cancelada") return ["cancelada", "Cancelada"];
    if (a.status === "completada") return ["completada", "Consulta realizada"];
    if (a.status === "inasistencia") return ["inasistencia", "No se conectó"];
    if (a.status === "pendiente") return ["pendiente", "Por confirmar"];
    var t = a.tele || {}, pre = CL.store.preFor(a.id);
    if (!t.instructionsRead || !t.paid || (pre && pre.status === "pendiente")) return ["pendiente", "Confirmada · faltan pasos"];
    return ["confirmada", "Lista para la videollamada"];
  }

  function step(n, done, title, body) {
    return '<li class="tele-step' + (done ? " is-done" : "") + '"><span class="tele-step__n" aria-hidden="true">' + (done ? u.icon("check") : n) + '</span><div class="tele-step__body"><h2>' + title + (done ? ' <span class="st st--ok">Listo</span>' : "") + "</h2>" + body + "</div></li>";
  }

  function render() {
    var a = CL.store.appt(apptId), t = a.tele || {}, pre = CL.store.preFor(a.id), st = status(a), active = CL.agenda.isActive(a);
    var p = CL.store.patient(a.patientId), hrs = u.hoursUntil(a.start), canPatient = hrs >= CL.store.get().config.cancelHours;
    var html = '<section class="panel-card"><div class="row-actions"><div><p class="label">' + u.esc(p.name) + ' <span class="demo-badge">ficticio</span></p><p><strong>' + u.fmt("full", a.start) + "</strong> · " + u.fmt("time", a.start) + ' (hora de Venezuela)</p><p class="hint">' + u.esc(CL.agenda.service(a.service).name) + ' · <span class="code">' + a.code + "</span></p></div><span class=\"st st--" + st[0] + '">' + st[1] + "</span></div></section>";
    if (!active) {
      html += '<div class="panel-card"><p>Esta consulta ya no está activa.</p><div class="row-actions"><a class="btn" href="../citas/index.html?modalidad=online">Agendar otra consulta online</a></div></div>';
      app.innerHTML = html; return;
    }
    html += '<ol class="tele-steps">';
    html += step(1, a.status === "confirmada", "Cita " + (a.status === "confirmada" ? "confirmada" : "por confirmar"), "<p>" + (a.status === "confirmada" ? "Tu horario está reservado. Recibiste la confirmación por WhatsApp (simulado)." : "El consultorio confirmará tu horario.") + "</p>");
    html += step(2, !!t.instructionsRead, "Instrucciones previas", t.instructionsRead ? "<p>Confirmaste que leíste las instrucciones.</p>" :
      '<form id="inst" class="tele-checks">' + CHECKS.map(function (c, i) { return '<label class="check"><input type="checkbox" name="c' + i + '"> <span>' + c + "</span></label>"; }).join("") + '<p class="err" hidden id="inst-err">Marca las cuatro casillas para continuar.</p><div><button class="btn btn--small" type="submit">He leído las instrucciones</button></div></form>');
    html += step(3, !!t.paid, "Pago de la consulta (simulado)", t.paid ? '<p>Pago registrado. Referencia <span class="code">' + u.esc(t.payRef) + '</span>.</p><p class="hint">En producción, la secretaria verifica el pago antes de la consulta.</p>' :
      '<p>Monto: <strong>por confirmar</strong> <span class="pend">Tarifa pendiente del consultorio</span></p><form id="pay"><div class="pay-methods" role="radiogroup" aria-label="Método de pago de ejemplo">' + METHODS.map(function (m, i) {
        return '<label class="choice"><input type="radio" name="m" value="' + m.id + '"' + (i === 0 ? " checked" : "") + ">" + u.icon(m.icon) + "<span><strong>" + m.label + "</strong><small>Ejemplo</small></span></label>";
      }).join("") + '</div><p class="hint">Demostración: no se procesa ningún pago ni se piden datos bancarios.</p><div><button class="btn btn--small" type="submit">' + u.icon("cash") + "Registrar pago simulado</button></div></form>");
    if (pre) html += step(4, pre.status !== "pendiente", "Preconsulta", pre.status !== "pendiente" ? "<p>Enviada el " + u.fmt("short", pre.submittedAt) + ".</p>" : '<p>Completa tus datos antes de la consulta: el doctor los revisa con anticipación.</p><div><a class="btn btn--small" href="../preconsulta/index.html?cita=' + encodeURIComponent(a.code) + '">' + u.icon("clipboard") + "Completar preconsulta</a></div>");
    var ready = a.status === "confirmada";
    html += step(pre ? 5 : 4, false, "Videollamada", '<p>Enlace: <span class="code">' + u.esc(t.link) + '</span> <small class="hint">(ficticio)</small></p><p class="hint">La sala se habilita 10 minutos antes. En la demostración puedes entrar cuando quieras.</p><div><button class="btn btn--small" type="button" data-room' + (ready ? "" : " disabled") + ">" + u.icon("video") + "Entrar a la sala</button></div>");
    html += "</ol>";
    var rem = (a.reminders || []).length ? a.reminders.map(function (r) { return '<span class="st st--' + r.status + '">' + u.esc(r.label) + " · " + r.status + "</span>"; }).join(" ") : '<span class="hint">Sin recordatorios programados.</span>';
    html += '<section class="panel-card"><h2>Recordatorios</h2><div class="pill-row">' + rem + '</div><h2>Información administrativa</h2><dl class="summary"><div><dt>Modalidad</dt><dd>Online</dd></div><div><dt>Teléfono</dt><dd>' + u.esc(p.phone) + "</dd></div><div><dt>Política</dt><dd>Puedes cambiar o cancelar en línea hasta " + CL.store.get().config.cancelHours + " horas antes. Después, escribe por WhatsApp.</dd></div></dl>" +
      '<div class="row-actions"><div class="pill-row"><button class="btn btn--ghost btn--small" type="button" data-move' + (canPatient ? "" : " disabled") + '>Reprogramar</button><button class="btn btn--ghost btn--small" type="button" data-cancel' + (canPatient ? "" : " disabled") + ">Cancelar consulta</button></div>" + (canPatient ? "" : '<p class="hint">Faltan menos de ' + CL.store.get().config.cancelHours + " horas: escribe por WhatsApp para cambios.</p>") + "</div></section>";
    app.innerHTML = html;
    bind(a);
  }

  function setTele(fn, log) {
    CL.store.update(function (s) { var x = s.appts.filter(function (y) { return y.id === apptId; })[0]; fn(x.tele, x); }, log, "paciente");
  }

  function bind(a) {
    var inst = u.$("#inst");
    if (inst) inst.addEventListener("submit", function (e) {
      e.preventDefault();
      if (u.$$("input:checked", inst).length < CHECKS.length) { u.$("#inst-err").hidden = false; return; }
      setTele(function (t, x) { t.instructionsRead = true; x.history.push({ at: new Date().toISOString(), by: "Paciente", action: "Leyó las instrucciones de teleconsulta" }); }, "Instrucciones de teleconsulta leídas");
      render();
    });
    var pay = u.$("#pay");
    if (pay) pay.addEventListener("submit", function (e) {
      e.preventDefault();
      var m = (u.$("input[name=m]:checked", pay) || {}).value || "pagomovil";
      var ref = "DEMO-PAGO-" + a.code.slice(3) + "-" + Math.floor(Math.random() * 900 + 100);
      setTele(function (t, x) { t.paid = true; t.payRef = ref; t.payMethod = m; x.history.push({ at: new Date().toISOString(), by: "Paciente", action: "Pago simulado registrado (" + ref + ")" }); }, "Pago simulado de teleconsulta");
      CL.store.update(function () { CL.store.notify({ role: "secretaria", kind: "pago", link: "teleconsultas", text: "Pago simulado por verificar: " + a.code + " (" + ref + ")" }); });
      u.toast("Referencia " + ref + ". La secretaria lo verificará.", { title: "Pago registrado", icon: "cash", kind: "ok" });
      render();
    });
    var room = u.$("[data-room]");
    if (room) room.addEventListener("click", showRoom);
    var mv = u.$("[data-move]");
    if (mv) mv.addEventListener("click", function () { move(a); });
    var cc = u.$("[data-cancel]");
    if (cc) cc.addEventListener("click", function () {
      u.confirm("Cancelar la teleconsulta", "Tu horario quedará libre. Esta acción es simulada.", "Cancelar consulta", function () {
        try { CL.agenda.cancel(a.id, "Paciente", "desde el portal", true); render(); } catch (err) { u.toast(CL.agenda.errorText(err), { title: "No se pudo cancelar", sim: false }); }
      });
    });
  }

  function move(a) {
    var days = CL.agenda.nextDays(8, "online").filter(function (d) { return d.free; });
    var body = '<p class="hint">Horarios online de ejemplo disponibles:</p>' + days.slice(0, 5).map(function (d) {
      return '<div><p class="label">' + u.fmt("long", d.date) + '</p><div class="slots">' + CL.agenda.slots(d.date, "online").filter(function (s) { return s.available; }).map(function (s) {
        return '<label class="choice" style="padding:10px"><input type="radio" name="slot" value="' + s.id + '"><strong>' + u.fmt("time", s.start) + "</strong></label>";
      }).join("") + "</div></div>";
    }).join("");
    u.modal({ title: "Reprogramar " + a.code, body: body || '<p class="empty">No hay horarios disponibles.</p>', ok: "Cambiar horario", cls: "modal--wide",
      onOk: function (fd) {
        var sid = fd.get("slot");
        if (!sid) { u.toast("Elige un horario.", { sim: false }); return false; }
        if (u.hoursUntil(a.start) < CL.store.get().config.cancelHours) { u.toast(CL.agenda.errorText({ code: "TOO_LATE", message: "Faltan menos de " + CL.store.get().config.cancelHours + " horas. Escribe por WhatsApp." }), { sim: false }); return; }
        try { CL.agenda.reschedule(a.id, sid, "Paciente"); render(); } catch (e) { u.toast(CL.agenda.errorText(e), { title: "No se pudo reprogramar", sim: false }); return false; }
      } });
  }

  function showRoom() {
    var a = CL.store.appt(apptId);
    var old = u.$(".room"); if (old) old.remove();
    var r = document.createElement("section");
    r.className = "room"; r.setAttribute("aria-label", "Sala de videollamada simulada");
    r.innerHTML = '<div class="room__stage"><div><div class="pulse" aria-hidden="true"></div><p><strong>Sala de espera simulada</strong><br>El Dr. Landaeta te admitirá a la hora de tu cita (' + u.fmt("time", a.start) + ').</p><p style="margin-top:8px;font-size:.8rem">Demostración: no se activa la cámara ni el micrófono y no hay conexión real.</p></div><div class="room__self">Tu cámara (simulada)</div></div>' +
      '<div class="room__bar"><button class="btn btn--small" type="button" aria-pressed="false" data-tg="mic">' + u.icon("phone") + 'Micrófono</button><button class="btn btn--small" type="button" aria-pressed="false" data-tg="cam">' + u.icon("video") + 'Cámara</button><button class="btn btn--small btn--red" type="button" data-leave>Salir de la sala</button></div>';
    app.appendChild(r);
    r.scrollIntoView({ behavior: "smooth", block: "center" });
    r.addEventListener("click", function (e) {
      var tg = e.target.closest("[data-tg]");
      if (tg) tg.setAttribute("aria-pressed", String(tg.getAttribute("aria-pressed") !== "true"));
      if (e.target.closest("[data-leave]")) r.remove();
    });
    CL.store.update(function (s) { var x = s.appts.filter(function (y) { return y.id === apptId; })[0]; x.history.push({ at: new Date().toISOString(), by: "Paciente", action: "Entró a la sala de espera (simulado)" }); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    app = u.$("#tele-app");
    var code = u.qs("cita");
    if (code) { var a = CL.store.appt(code.toUpperCase()); if (a) { open(a); } else renderAccess("No encontramos la cita " + code + "."); }
    else renderAccess();
    CL.store.on(function (s, ev) { if (ev.type === "reset") location.reload(); else if (ev.type === "remote" && apptId && !u.$(".room") && !u.$("dialog[open]")) render(); });
  });
})();
