/* ==========================================================================
   Preconsulta móvil (DEMO) · Plan Profesional (nivel 1) e Integral (nivel 2)
   - Acceso por ?cita=CL-xxx (enlace de confirmación) o código + teléfono.
   - Guarda borrador por pasos en el registro de preconsulta (pre.draft).
   - Al enviar: status "enviada", submittedAt y data con las mismas claves
     que CL.seed.demoPre, y avisa al doctor y a la secretaria (simulado).
   - Campos de ejemplo: el formulario definitivo lo valida el Dr. Landaeta.
   ========================================================================== */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, PLAN = window.CL_PLAN, LEVEL = PLAN.f.preconsulta || 1;
  var HISTORY = ["Hipertensión arterial", "Diabetes", "Colesterol alto", "Tabaquismo", "Antecedentes familiares cardíacos", "Ninguno"];
  var REFERRAL = ["Instagram", "Facebook", "Google", "Recomendación de un familiar", "Otro médico", "WhatsApp", "Otro"];
  var STUDIES = ["No", "Sí, traeré el informe", "Sí, lo envié por WhatsApp"];
  var state = { apptId: null, step: 1, draft: {} };
  var app;

  function steps() {
    var s = [{ id: "datos", label: "Tus datos" }, { id: "consulta", label: "Tu consulta" }];
    if (LEVEL >= 2) s.push({ id: "antecedentes", label: "Antecedentes" });
    s.push({ id: "enviar", label: "Revisar y enviar" });
    return s;
  }

  function findByCodePhone(code, phone) {
    var a = CL.store.appt(String(code || "").trim().toUpperCase());
    if (!a) return { err: "No encontramos una cita con ese código." };
    var p = CL.store.patient(a.patientId), d1 = String(phone || "").replace(/\D/g, "").slice(-7), d2 = String(p.phone).replace(/\D/g, "").slice(-7);
    if (d1.length < 7 || d1 !== d2) return { err: "El teléfono no coincide con el de la cita." };
    return { a: a };
  }

  /* Garantiza un registro de preconsulta para la cita (las antiguas pueden no tenerlo). */
  function ensurePre(a) {
    var pre = CL.store.preFor(a.id);
    if (pre) return pre;
    CL.store.update(function (s) {
      var x = s.appts.filter(function (y) { return y.id === a.id; })[0];
      pre = { id: "pre-" + a.id, apptId: a.id, patientId: a.patientId, status: "pendiente", sentAt: new Date().toISOString(), submittedAt: null, via: "enlace directo", data: null, demo: true };
      s.preconsultas.unshift(pre); x.preId = pre.id;
    });
    return CL.store.preFor(a.id);
  }

  /* ---------- Acceso ---------- */
  function renderAccess(msg) {
    var s = CL.store.get();
    var pend = (s.preconsultas || []).filter(function (p) { return p.status === "pendiente"; })
      .map(function (p) { return CL.store.appt(p.apptId); })
      .filter(function (a) { return a && CL.agenda.isActive(a); })
      .sort(function (a, b) { return a.start < b.start ? -1 : 1; }).slice(0, 4);
    var here = location.href.split("?")[0].split("#")[0];
    app.innerHTML =
      '<div class="pre-access">' +
        '<form class="panel-card" id="access" novalidate><h2>Ingresa con tu cita</h2>' +
          '<p class="hint">Encontrarás el código en el mensaje de confirmación (por ejemplo, CL-123).</p>' +
          '<label class="field"><span>Código de la cita</span><input class="input" name="code" autocomplete="off" required placeholder="CL-000"></label>' +
          '<label class="field"><span>Teléfono con el que agendaste</span><input class="input" name="phone" type="tel" inputmode="tel" required placeholder="+58 414 555 0000"></label>' +
          (msg ? '<p class="err" role="alert">' + u.esc(msg) + "</p>" : "") +
          '<button class="btn" type="submit">' + u.icon("arrow") + "Continuar</button>" +
          (pend.length ? '<div><p class="label">Atajo de la demostración</p><p class="hint">Citas ficticias con preconsulta pendiente:</p><ul class="pre-shortcuts">' + pend.map(function (a) {
            return '<li><a href="?cita=' + encodeURIComponent(a.code) + '"><span>' + u.esc(CL.store.patient(a.patientId).name) + '</span><span class="code">' + a.code + "</span></a></li>";
          }).join("") + "</ul></div>" : "") +
        "</form>" +
        '<aside class="panel-card qr-card"><h2>En sala de espera</h2>' + u.qrSvg(here, 168) +
          "<p>Este código QR estaría impreso en la sala de espera. El paciente lo escanea y completa su preconsulta mientras espera.</p><span class=\"demo-badge\">QR de ejemplo</span></aside>" +
      "</div>";
    u.$("#access").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = new FormData(e.target), r = findByCodePhone(f.get("code"), f.get("phone"));
      if (r.err) { renderAccess(r.err); u.$("#access [name=code]").value = f.get("code"); return; }
      open(r.a);
    });
  }

  function open(a) {
    if (!CL.agenda.isActive(a) && a.status !== "completada") { renderInactive(a); return; }
    var pre = ensurePre(a);
    state.apptId = a.id;
    CL.store.update(function (s) { s.ui = s.ui || {}; s.ui.lastCode = a.code; });
    if (pre.status !== "pendiente") { renderDone(a, pre); return; }
    var p = CL.store.patient(a.patientId);
    state.draft = pre.draft ? JSON.parse(JSON.stringify(pre.draft)) : { name: p.name, phone: p.phone, email: p.email, history: [] };
    state.step = pre.draftStep || 1;
    renderForm();
  }

  function renderInactive(a) {
    app.innerHTML = '<div class="panel-card"><h2>Esta cita ya no está activa</h2><p>La cita <span class="code">' + a.code + "</span> figura como «" + u.esc(a.status) + "»" + '. Si necesitas una nueva fecha, agenda otra cita.</p><div class="row-actions"><a class="btn" href="../citas/index.html">Agendar cita</a><a class="btn btn--ghost" href="./">Volver</a></div></div>';
  }

  function apptBox(a) {
    return '<div class="pre-appt">' + u.icon(a.modality === "online" ? "video" : "calendar") + "<div><strong>" + u.fmt("long", a.start) + " · " + u.fmt("time", a.start) + "</strong><br><small class=\"hint\">" + u.esc(CL.agenda.service(a.service).name) + " · " + (a.modality === "online" ? "Online" : "Presencial") + ' · <span class="code">' + a.code + "</span></small></div></div>";
  }

  /* ---------- Formulario por pasos ---------- */
  function opt(list, val) { return list.map(function (o) { return "<option" + (o === val ? " selected" : "") + ">" + u.esc(o) + "</option>"; }).join(""); }
  function radio(name, list, val) {
    return '<div class="radios">' + list.map(function (o) { return '<label class="check"><input type="radio" name="' + name + '" value="' + u.esc(o) + '"' + (o === val ? " checked" : "") + "> " + u.esc(o) + "</label>"; }).join("") + "</div>";
  }

  function stepHtml(id) {
    var d = state.draft;
    if (id === "datos") return "<h2>Tus datos de contacto</h2>" +
      '<p class="hint">Revisa y actualiza si algo cambió. Datos ficticios.</p>' +
      '<label class="field"><span>Nombre y apellido</span><input class="input" name="name" value="' + u.esc(d.name || "") + '" required autocomplete="off"></label>' +
      '<div class="grid-2"><label class="field"><span>Teléfono</span><input class="input" name="phone" type="tel" value="' + u.esc(d.phone || "") + '" required></label>' +
      '<label class="field"><span>Correo (opcional)</span><input class="input" name="email" type="email" value="' + u.esc(d.email || "") + '"></label></div>' +
      '<div class="grid-2"><label class="field"><span>Año de nacimiento</span><input class="input" name="birthYear" inputmode="numeric" maxlength="4" value="' + u.esc(d.birthYear || "") + '" required placeholder="1970"></label>' +
      '<label class="field"><span>Contacto de emergencia</span><input class="input" name="emergencyContact" value="' + u.esc(d.emergencyContact || "") + '" placeholder="Nombre y teléfono (ficticios)"></label></div>';
    if (id === "consulta") return "<h2>Sobre tu consulta</h2>" +
      '<fieldset class="field"><legend>¿Es tu primera consulta con el Dr. Landaeta?</legend>' + radio("firstVisit", ["Sí", "No"], d.firstVisit) + "</fieldset>" +
      '<label class="field"><span>Motivo de consulta, en pocas palabras</span><textarea class="textarea" name="reason" maxlength="140" required placeholder="Ej.: control periódico">' + u.esc(d.reason || "") + "</textarea><small>Máximo 140 caracteres. No hace falta detallar síntomas: el doctor lo conversará contigo.</small></label>" +
      '<label class="field"><span>¿Traes estudios previos?</span><select class="select" name="previousStudies"><option value="">Elige una opción</option>' + opt(STUDIES, d.previousStudies) + "</select></label>" +
      '<label class="field"><span>¿Cómo nos conociste?</span><select class="select" name="referral"><option value="">Elige una opción</option>' + opt(REFERRAL, d.referral) + "</select></label>";
    if (id === "antecedentes") return "<h2>Antecedentes básicos</h2>" +
      '<p class="hint">Información orientativa para el doctor. Si no estás seguro, déjalo en blanco y lo revisan en consulta.</p>' +
      '<fieldset class="field"><legend>Marca lo que aplique</legend><div class="checks">' + HISTORY.map(function (h) {
        return '<label class="check"><input type="checkbox" name="history" value="' + u.esc(h) + '"' + ((d.history || []).indexOf(h) > -1 ? " checked" : "") + "> " + u.esc(h) + "</label>";
      }).join("") + "</div></fieldset>" +
      '<fieldset class="field"><legend>¿Tienes un dispositivo cardíaco?</legend>' + radio("device", ["No", "Sí, marcapasos", "Sí, desfibrilador", "Sí, resincronizador", "No lo sé"], d.device) + "</fieldset>" +
      '<label class="field"><span>Medicamentos que tomas</span><textarea class="textarea" name="meds" maxlength="200" placeholder="Nombre de cada medicamento (o «ninguno»)">' + u.esc(d.meds || "") + "</textarea></label>" +
      '<label class="field"><span>Alergias</span><input class="input" name="allergies" maxlength="120" value="' + u.esc(d.allergies || "") + '" placeholder="Ej.: ninguna conocida"></label>';
    // enviar
    var rows = [["Nombre", d.name], ["Teléfono", d.phone], ["Correo", d.email], ["Año de nacimiento", d.birthYear], ["Contacto de emergencia", d.emergencyContact],
      ["Primera consulta", d.firstVisit], ["Motivo", d.reason], ["Estudios previos", d.previousStudies], ["Cómo nos conociste", d.referral]];
    if (LEVEL >= 2) rows.push(["Antecedentes", (d.history || []).join(", ")], ["Dispositivo cardíaco", d.device], ["Medicamentos", d.meds], ["Alergias", d.allergies]);
    return "<h2>Revisa y envía</h2><dl class=\"summary pre-summary\">" + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + (r[1] ? u.esc(r[1]) : '<span class="hint">—</span>') + "</dd></div>"; }).join("") + "</dl>" +
      '<label class="check"><input type="checkbox" name="consent" required' + (d.consent ? " checked" : "") + "> <span>Autorizo que el consultorio use estos datos para preparar mi consulta. Sólo el doctor ve la información clínica; el equipo administrativo ve el estado.</span></label>" +
      '<label class="check"><input type="checkbox" name="marketing"' + (d.marketing ? " checked" : "") + "> <span>Quiero recibir contenidos educativos y novedades del consultorio (opcional).</span></label>";
  }

  function renderForm(err, saved) {
    var a = CL.store.appt(state.apptId), st = steps(), cur = st[state.step - 1];
    app.innerHTML = apptBox(a) +
      '<ol class="stepper" aria-label="Progreso">' + st.map(function (x, i) { return "<li" + (i + 1 < state.step ? ' class="is-done"' : "") + (i + 1 === state.step ? ' aria-current="step"' : "") + "><span>" + (i + 1) + ". " + x.label + "</span></li>"; }).join("") + "</ol>" +
      '<form class="panel-card" id="pre-form" novalidate>' + stepHtml(cur.id) +
        (err ? '<p class="err" role="alert">' + u.esc(err) + "</p>" : "") +
        '<div class="row-actions"><div>' + (state.step > 1 ? '<button class="btn btn--ghost" type="button" data-prev>' + u.icon("chevron-left") + "Atrás</button>" : "") + "</div>" +
        '<div class="pill-row">' + (saved ? '<span class="saved">' + u.icon("check") + "Borrador guardado</span>" : "") +
        '<button class="btn btn--ghost" type="button" data-save>Guardar borrador</button>' +
        (cur.id === "enviar" ? '<button class="btn" type="submit">' + u.icon("send") + "Enviar preconsulta</button>" : '<button class="btn" type="submit">Siguiente' + u.icon("chevron") + "</button>") +
        "</div></div></form>";
    var form = u.$("#pre-form");
    form.addEventListener("submit", function (e) { e.preventDefault(); collect(form); var v = validate(cur.id); if (v) { renderForm(v); return; } if (cur.id === "enviar") submit(); else { state.step++; persist(); renderForm(); focusTop(); } });
    form.querySelector("[data-save]").addEventListener("click", function () { collect(form); persist(); renderForm(null, true); });
    var prev = form.querySelector("[data-prev]");
    if (prev) prev.addEventListener("click", function () { collect(form); state.step--; persist(); renderForm(); focusTop(); });
  }
  function focusTop() { var h = u.$("#pre-form h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus(); } }

  function collect(form) {
    var d = state.draft;
    u.$$("input, select, textarea", form).forEach(function (el) {
      if (!el.name) return;
      if (el.type === "checkbox" && el.name === "history") return;
      if (el.type === "checkbox") d[el.name] = el.checked;
      else if (el.type === "radio") { if (el.checked) d[el.name] = el.value; }
      else d[el.name] = el.value.trim();
    });
    if (form.querySelector("[name=history]")) d.history = u.$$("[name=history]:checked", form).map(function (x) { return x.value; });
  }

  function validate(id) {
    var d = state.draft, y = +d.birthYear, now = +u.today().slice(0, 4);
    if (id === "datos") {
      if (!d.name) return "Escribe tu nombre.";
      if (String(d.phone || "").replace(/\D/g, "").length < 7) return "Escribe un teléfono válido.";
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) return "Revisa el correo.";
      if (!(y >= 1900 && y <= now)) return "Escribe un año de nacimiento válido (cuatro cifras).";
    }
    if (id === "consulta") {
      if (!d.firstVisit) return "Indica si es tu primera consulta.";
      if (!d.reason) return "Escribe el motivo de consulta en pocas palabras.";
    }
    if (id === "enviar" && !d.consent) return "Para enviar, marca la autorización de uso de datos.";
    return null;
  }

  function persist() {
    CL.store.update(function (s) {
      var pre = s.preconsultas.filter(function (p) { return p.apptId === state.apptId; })[0];
      pre.draft = JSON.parse(JSON.stringify(state.draft)); pre.draftStep = state.step; pre.draftAt = new Date().toISOString();
    });
  }

  function submit() {
    var d = state.draft, a = CL.store.appt(state.apptId), now = new Date().toISOString();
    var data = { firstVisit: d.firstVisit, reason: d.reason, previousStudies: d.previousStudies || "No indicado", birthYear: d.birthYear, referral: d.referral || "No indicado", emergencyContact: d.emergencyContact || "" };
    if (LEVEL >= 2) { data.history = (d.history && d.history.length) ? d.history : ["Ninguno"]; data.device = d.device || "No indicado"; data.meds = d.meds || ""; data.allergies = d.allergies || ""; }
    CL.store.update(function (s) {
      var pre = s.preconsultas.filter(function (p) { return p.apptId === a.id; })[0];
      var p = s.patients.filter(function (x) { return x.id === a.patientId; })[0];
      pre.status = "enviada"; pre.submittedAt = now; pre.data = data; delete pre.draft; delete pre.draftStep;
      if (pre.via === "enlace directo" && CL.u.qs("qr")) pre.via = "código QR en sala de espera";
      // Datos de contacto (administrativos) actualizados en la ficha
      p.name = d.name; p.phone = d.phone; if (d.email) p.email = d.email;
      p.consent.marketing = !!d.marketing; p.consent.date = now; p.consent.source = "Preconsulta (demo)";
      var x = s.appts.filter(function (y) { return y.id === a.id; })[0];
      x.history.push({ at: now, by: "Paciente", action: "Preconsulta completada" });
      CL.store.notify({ role: "doctor", kind: "pre", link: "preconsultas", text: "Preconsulta recibida: " + p.name + " · " + u.relDay(a.start.slice(0, 10)) + " " + u.fmt("time", a.start) });
      CL.store.notify({ role: "secretaria", kind: "pre", link: "preconsultas", text: "Preconsulta completada por " + p.name + " (" + a.code + ")" });
    }, "Preconsulta enviada (" + a.code + ")", "paciente");
    u.toast("El doctor la verá en su panel antes de la consulta.", { title: "Preconsulta enviada", icon: "check", kind: "ok" });
    renderDone(CL.store.appt(a.id), CL.store.preFor(a.id), true);
  }

  /* ---------- Estado: enviada / revisada ---------- */
  function renderDone(a, pre, justSent) {
    var d = pre.data || {};
    var rows = [["Primera consulta", d.firstVisit], ["Motivo", d.reason], ["Estudios previos", d.previousStudies], ["Año de nacimiento", d.birthYear], ["Cómo nos conociste", d.referral], ["Contacto de emergencia", d.emergencyContact]];
    if (d.history) rows.push(["Antecedentes", d.history.join(", ")], ["Dispositivo cardíaco", d.device], ["Medicamentos", d.meds], ["Alergias", d.allergies]);
    app.innerHTML = apptBox(a) +
      '<section class="panel-card"><div class="success"><span class="success__icon">' + u.icon("check") + "</span><h2>" + (justSent ? "¡Listo! Recibimos tu preconsulta" : "Tu preconsulta ya fue enviada") + "</h2>" +
      "<p>Estado: " + (pre.status === "revisada" ? '<span class="st st--revisada">Revisada por el doctor</span>' : '<span class="st st--enviada">Enviada · pendiente de revisión</span>') + "</p>" +
      '<p class="hint">Enviada el ' + u.fmt("short", pre.submittedAt) + " a las " + u.fmt("time", pre.submittedAt) + ". Si necesitas corregir algo, avísale a la secretaria por WhatsApp.</p></div>" +
      "<details><summary class=\"link-btn\">Ver lo que enviaste</summary><dl class=\"summary pre-summary\" style=\"margin-top:12px\">" + rows.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + (r[1] ? u.esc(r[1]) : "—") + "</dd></div>"; }).join("") + "</dl></details>" +
      '<div class="row-actions"><a class="btn btn--ghost" href="../index.html">Volver a la web</a>' +
      (a.modality === "online" && PLAN.level >= 3 ? '<a class="btn" href="../teleconsulta/index.html?cita=' + encodeURIComponent(a.code) + '">' + u.icon("video") + "Ir a mi teleconsulta</a>" : "") + "</div></section>";
  }

  document.addEventListener("DOMContentLoaded", function () {
    app = u.$("#pre-app");
    var code = u.qs("cita");
    if (code) {
      var a = CL.store.appt(code.toUpperCase());
      if (a) { open(a); return; }
      renderAccess("No encontramos la cita " + code + ". Escribe el código y tu teléfono.");
      return;
    }
    renderAccess();
    CL.store.on(function (s, ev) { if (ev.type === "reset") location.reload(); });
  });
})();
