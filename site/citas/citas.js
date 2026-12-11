/* Página de citas del paciente (DEMO).
   Esencial: solicitud con horario preferido → queda "pendiente" hasta confirmación manual.
   Profesional / Integral: reserva automática con disponibilidad, confirmación y recordatorios. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, A, PLAN = window.CL_PLAN, F = PLAN.f;
  var st = { step: 1, modality: "presencial", service: "cardio", date: null, slot: null, appt: null, busy: false };
  var $ = u.$, $$ = u.$$;

  function show(n) {
    st.step = n;
    $$("[data-step]").forEach(function (s) { s.hidden = +s.getAttribute("data-step") !== n; });
    $$("[data-dot]").forEach(function (d) {
      var k = +d.getAttribute("data-dot");
      d.classList.toggle("is-done", k < n);
      if (k === n) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current");
    });
    var h = $("[data-step='" + n + "'] h2"); if (h) h.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function fillServices() {
    var sel = $("#service");
    sel.innerHTML = A.services(st.modality).map(function (s) { return '<option value="' + s.id + '">' + u.esc(s.name) + "</option>"; }).join("");
    if (!A.services(st.modality).some(function (s) { return s.id === st.service; })) st.service = "cardio";
    sel.value = st.service;
  }

  function renderDays() {
    var days = A.nextDays(10, st.modality);
    if (!st.date || !days.some(function (d) { return d.date === st.date && d.free; })) { var f = days.filter(function (d) { return d.free; })[0]; st.date = f ? f.date : null; }
    $("[data-days]").innerHTML = days.map(function (d) {
      return '<button type="button" class="day-btn" data-date="' + d.date + '" aria-pressed="' + (d.date === st.date) + '"' + (d.free ? "" : " disabled") + ' aria-label="' + u.esc(u.fmt("long", d.date)) + ", " + d.free + ' horarios libres"><small>' + u.esc(u.relDay(d.date).length < 8 ? u.relDay(d.date) : u.fmt("wd", d.date).replace(".", "")) + "</small><strong>" + u.asDate(d.date).getUTCDate() + "</strong><em>" + (d.free ? d.free + " libres" : "Completo") + "</em></button>";
    }).join("");
    renderSlots();
  }

  function renderSlots() {
    st.slot = null; $("[data-go='3']").disabled = true;
    if (!st.date) { $("[data-slots]").innerHTML = '<p class="empty">No hay horarios de ejemplo en los próximos días.</p>'; return; }
    var list = A.slots(st.date, st.modality);
    $("[data-day-label]").textContent = u.fmt("long", st.date) + " · " + list.filter(function (s) { return s.available; }).length + " horarios libres";
    var label = { pasado: "Pasado", bloqueado: "Bloqueado", ocupado: "Ocupado", solicitado: "Solicitado" };
    $("[data-slots]").innerHTML = list.map(function (s) {
      return '<button type="button" class="slot" role="radio" aria-checked="false" data-slot="' + s.id + '"' + (s.available ? "" : ' disabled aria-label="' + u.fmt("time", s.start) + ", " + label[s.reason] + '"') + ">" + u.fmt("time", s.start) + (s.available ? "" : "<small>" + label[s.reason] + "</small>") + "</button>";
    }).join("");
  }

  function summary(el, extra) {
    var svc = A.service(st.service), s = st.slot;
    el.innerHTML = "<div><dt>Modalidad</dt><dd>" + (st.modality === "online" ? "Online (videollamada)" : "Presencial · Clínica Tierra Santa") + "</dd></div>" +
      "<div><dt>Servicio</dt><dd>" + u.esc(svc.name) + "</dd></div>" +
      "<div><dt>Fecha</dt><dd>" + u.fmt("full", s.start) + "</dd></div>" +
      "<div><dt>Hora</dt><dd>" + u.fmt("time", s.start) + " (hora de Venezuela)" + (F.booking === "manual" ? " · preferida" : "") + "</dd></div>" + (extra || "");
  }

  function submit(e) {
    e.preventDefault();
    if (st.busy) return;
    var form = e.target, err = $("[data-form-err]");
    // form.name sería el atributo "name" del <form>: se leen los campos por elements.namedItem
    var f = { name: form.elements.namedItem("name"), phone: form.elements.namedItem("phone"), email: form.elements.namedItem("email"), reason: form.elements.namedItem("reason"), marketing: form.elements.namedItem("marketing") };
    var data = { name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), reason: f.reason.value.trim(), marketing: f.marketing ? f.marketing.checked : false };
    var bad = [];
    f.name.setAttribute("aria-invalid", String(data.name.length < 3)); if (data.name.length < 3) bad.push("tu nombre");
    var okPhone = data.phone.replace(/\D/g, "").length >= 7;
    f.phone.setAttribute("aria-invalid", String(!okPhone)); if (!okPhone) bad.push("un teléfono válido");
    if (bad.length) { err.hidden = false; err.textContent = "Escribe " + bad.join(" y ") + "."; (data.name.length < 3 ? f.name : f.phone).focus(); return; }
    err.hidden = true;
    st.busy = true; var btn = $("[data-submit]"); btn.disabled = true; btn.textContent = "Enviando…";
    setTimeout(function () {
      try {
        st.appt = A.book({ slotId: st.slot.id, service: st.service, patient: data, reason: data.reason, channel: "web" });
        CL.store.update(function (s) { s.ui = s.ui || {}; s.ui.lastCode = st.appt.code; if (s.ui.events) s.ui.events.solicitud = (s.ui.events.solicitud || 0) + 1; });
        done();
      } catch (ex) {
        err.hidden = false; err.textContent = A.errorText(ex);
        if (ex.code === "SLOT_TAKEN") { show(2); renderDays(); }
      }
      st.busy = false; btn.disabled = false; btn.textContent = F.booking === "manual" ? "Enviar solicitud" : "Confirmar reserva";
    }, 450);
  }

  function done() {
    var a = st.appt, manual = F.booking === "manual";
    $("[data-success-icon]").classList.toggle("success__icon--wait", manual);
    $("[data-success-icon]").innerHTML = u.icon(manual ? "clock" : "check");
    $("[data-success-title]").textContent = manual ? "Recibimos tu solicitud" : "Tu cita está confirmada";
    $("[data-success-text]").textContent = manual ? "El consultorio revisará la disponibilidad y te confirmará por WhatsApp. Tu cita aún no está confirmada." : "Te enviamos la confirmación por WhatsApp" + (a && CL.store.patient(a.patientId).email ? " y correo" : "") + ". Guarda tu código.";
    $("[data-code]").textContent = a.code;
    summary($("[data-final]"), "<div><dt>Estado</dt><dd>" + (manual ? '<span class="st st--pendiente">Pendiente de confirmación</span>' : '<span class="st st--confirmada">Confirmada</span>') + "</dd></div>");
    $("[data-msg]").innerHTML = u.esc(CL.notify.templates[manual ? "received" : "confirmed"](a)) + "<time>" + u.fmt("time", new Date()) + "</time>";
    var pl = $("[data-pre-link]");
    if (pl) {
      var link = u.url("preconsulta/index.html?cita=" + encodeURIComponent(a.code));
      pl.href = link;
      var abs = new URL(link, location.href).href;
      $("[data-qr]").innerHTML = u.qrSvg(abs, 132) + '<p class="hint" style="text-align:center">QR de demostración</p>';
    }
    var rem = $("[data-reminders]");
    if (rem && a.reminders && a.reminders.length) {
      rem.innerHTML = '<p class="label">Recordatorios automáticos programados</p><ul class="rem-list">' + a.reminders.map(function (r) {
        return "<li><span>" + u.icon("bell") + " " + u.esc(r.label) + " · " + u.fmt("short", r.at) + " " + u.fmt("time", r.at) + '</span><span class="st st--' + r.status + '">' + (r.status === "omitido" ? "No aplica (cita muy próxima)" : "Programado") + "</span></li>";
      }).join("") + '</ul><button class="btn btn--tiny btn--ghost" type="button" data-sim-rem style="margin-top:10px">' + u.icon("play") + "Simular envío del recordatorio ahora</button>";
    }
    var tr = $("[data-tele-row]");
    if (tr) { tr.hidden = a.modality !== "online"; $("[data-tele-link]").href = u.url("teleconsulta/index.html?cita=" + encodeURIComponent(a.code)); }
    $("[data-panel-link]").href = u.url("panel/index.html?rol=secretaria#/" + (manual ? "citas" : "calendario"));
    show(4);
  }

  /* Gestionar una cita existente (Profesional e Integral): reprogramar o cancelar con reglas */
  function manage() {
    var hours = CL.store.get().config.cancelHours;
    u.modal({ title: "Gestionar mi cita", ok: "Buscar",
      body: '<p class="hint">Escribe el código que recibiste y tu teléfono. Puedes cancelar o reprogramar en línea hasta ' + hours + " horas antes; después, escríbenos por WhatsApp.</p>" +
        '<label class="field"><span>Código de la cita</span><input class="input" name="code" placeholder="CL-123" value="' + u.esc((CL.store.get().ui || {}).lastCode || "") + '"></label>' +
        '<label class="field"><span>Teléfono</span><input class="input" name="phone" inputmode="tel" placeholder="+58 414 555 0000"></label>',
      onOk: function (fd) {
        var a = CL.store.appt(String(fd.get("code") || "").trim().toUpperCase());
        var p = a && CL.store.patient(a.patientId);
        var ph = String(fd.get("phone") || "").replace(/\D/g, "").slice(-10);
        if (!a || !p || (ph && String(p.phone).replace(/\D/g, "").slice(-10) !== ph)) { u.toast("Revisa el código y el teléfono. Para la demo, usa el código de una reserva que hayas hecho.", { title: "No encontramos la cita", sim: false }); return false; }
        if (!A.isActive(a)) { u.toast("Esta cita ya está " + a.status + ".", { title: a.code, sim: false }); return; }
        setTimeout(function () { manageAppt(a); }, 0);
      } });
  }
  function manageAppt(a) {
    var late = u.hoursUntil(a.start) < CL.store.get().config.cancelHours;
    u.modal({ title: "Cita " + a.code,
      body: '<dl class="summary"><div><dt>Fecha</dt><dd>' + u.fmt("full", a.start) + "</dd></div><div><dt>Hora</dt><dd>" + u.fmt("time", a.start) + "</dd></div><div><dt>Estado</dt><dd>" + u.cap(a.status) + "</dd></div></dl>" +
        (late ? '<p class="sim-note">' + u.icon("clock") + "<span>Faltan menos de " + CL.store.get().config.cancelHours + " horas: para cambiarla escribe por WhatsApp (regla de cancelación configurable).</span></p>" : ""),
      actions: late ? '<button class="btn btn--small" value="cancel">Cerrar</button>' : '<button class="btn btn--small btn--ghost" value="x">Cancelar cita</button><button class="btn btn--small" value="move">Reprogramar</button>',
      onClose: function (v) {
        try {
          if (v === "x") { A.cancel(a.id, "Paciente", "desde la web", true); }
          if (v === "move") {
            st.modality = a.modality; st.service = a.service; st.rescheduling = a;
            $("input[name='modality'][value='" + a.modality + "']").checked = true; fillServices();
            show(2); renderDays();
            u.toast("Elige el nuevo horario y pulsa Continuar.", { title: "Reprogramar " + a.code, sim: false });
          }
        } catch (e) { u.toast(A.errorText(e), { title: "No se pudo", sim: false }); }
      } });
  }

  document.addEventListener("DOMContentLoaded", function () {
    A = CL.agenda; CL.store.get();
    var qm = u.qs("modalidad");
    if (qm === "online" || qm === "presencial") { st.modality = qm; $("input[name='modality'][value='" + qm + "']").checked = true; }
    fillServices(); show(1);
    $$("input[name='modality']").forEach(function (r) { r.addEventListener("change", function () { st.modality = r.value; fillServices(); }); });
    $("#service").addEventListener("change", function (e) { st.service = e.target.value; });
    $("#datos").addEventListener("submit", submit);
    document.addEventListener("click", function (e) {
      var t = e.target.closest("button"); if (!t) return;
      if (t.hasAttribute("data-go")) {
        var n = +t.getAttribute("data-go");
        if (n === 2) renderDays();
        if (n === 3) {
          if (!st.slot) return;
          if (st.rescheduling) {
            try { var a = A.reschedule(st.rescheduling.id, st.slot.id, "Paciente"); st.rescheduling = null; st.appt = a; done(); } catch (ex) { u.toast(A.errorText(ex), { sim: false }); renderDays(); }
            return;
          }
          summary($("[data-summary]"));
        }
        show(n);
      }
      if (t.classList.contains("day-btn")) { st.date = t.getAttribute("data-date"); $$(".day-btn").forEach(function (b) { b.setAttribute("aria-pressed", String(b === t)); }); renderSlots(); }
      if (t.hasAttribute("data-slot")) {
        var id = t.getAttribute("data-slot");
        st.slot = A.slots(st.date, st.modality).filter(function (s) { return s.id === id; })[0];
        $$("[data-slot]").forEach(function (b) { b.setAttribute("aria-checked", String(b === t)); });
        $("[data-go='3']").disabled = !st.slot;
      }
      if (t.hasAttribute("data-new")) { st.appt = null; st.slot = null; $("#datos").reset(); show(1); }
      if (t.hasAttribute("data-manage")) manage();
      if (t.hasAttribute("data-sim-rem") && st.appt) {
        var a2 = CL.store.appt(st.appt.id), r = (a2.reminders || []).filter(function (x) { return x.status === "programado"; })[0];
        if (r) { CL.agenda.runReminders(new Date(r.at).getTime()); st.appt = CL.store.appt(st.appt.id); done(); }
        else u.toast("No quedan recordatorios programados para esta cita.", { sim: false });
      }
    });
  });
})();
