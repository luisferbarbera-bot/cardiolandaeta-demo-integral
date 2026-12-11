/* @min:2 · Panel · Pacientes (CRM).
   Profesional: CRM ligero. Integral: + seguimiento, recordatorios de control,
   campañas educativas con consentimiento e indicadores.
   El CRM NUNCA muestra datos clínicos (preconsulta/informes): sólo indica que
   existen y, para el doctor, enlaza al módulo clínico.
   Gerente: sólo cifras agregadas, sin nombres ni teléfonos. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, F = window.CL_PLAN.f, ADV = F.crm >= 2;
  var filt = { q: "", seg: "todos", consent: "todos", channel: "todos", follow: "todos" };
  var SEG = { presencial: "Presencial", online: "Online", control: "Controles periódicos", dispositivo: "Portador de dispositivo" };
  var FOLLOW = ["Nuevo contacto", "Cita agendada", "Control pendiente", "Recordatorio enviado", "Sin respuesta", "Control al día", "Inactivo"];
  var TOPICS = ["¿Qué es un Holter y cómo prepararse? (ejemplo)", "Cómo tomarte la tensión en casa (ejemplo)", "Qué llevar a tu primera consulta (ejemplo)", "Cuidados con tu marcapasos en el día a día (ejemplo)"];

  function stats(p) {
    var ap = CL.store.apptsOf(p.id), now = new Date().toISOString();
    var past = ap.filter(function (a) { return a.start < now && a.status === "completada"; });
    var next = ap.filter(function (a) { return a.start >= now && CL.agenda.isActive(a); }).sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0];
    return { total: ap.length, visits: past.length, last: past[0] ? past[0].start : null, next: next || null, noshow: ap.filter(function (a) { return a.status === "inasistencia"; }).length };
  }

  function match(p) {
    if (filt.q) { var q = u.norm(filt.q); if (u.norm(p.name + " " + p.phone + " " + p.email + " " + p.city).indexOf(q) === -1) return false; }
    if (filt.seg !== "todos" && p.segment.indexOf(filt.seg) === -1) return false;
    if (filt.consent === "si" && !p.consent.marketing) return false;
    if (filt.consent === "no" && p.consent.marketing) return false;
    if (filt.channel !== "todos" && p.channel !== filt.channel) return false;
    if (filt.follow !== "todos" && (!p.followUp || p.followUp.status !== filt.follow)) return false;
    return true;
  }

  function segPills(p) { return p.segment.map(function (s) { return '<span class="mod">' + u.esc(SEG[s] || s) + "</span>"; }).join(" "); }
  function consentPill(p) { return p.consent.marketing ? '<span class="st st--ok">Acepta contenidos</span>' : '<span class="st st--cancelada">Sólo citas</span>'; }

  /* ---------- Vista del gerente: agregados ---------- */
  function renderManager(el, c) {
    var ps = c.s.patients, by = function (fn) { var o = {}; ps.forEach(function (p) { [].concat(fn(p)).forEach(function (k) { o[k] = (o[k] || 0) + 1; }); }); return o; };
    var seg = by(function (p) { return p.segment; }), ch = by(function (p) { return p.channel; }), mk = ps.filter(function (p) { return p.consent.marketing; }).length;
    var bar = function (o, labels) { var ks = Object.keys(o).sort(function (a, b) { return o[b] - o[a]; }); return ks.map(function (k) { return '<div style="display:grid;grid-template-columns:170px 1fr 36px;gap:10px;align-items:center;margin-bottom:8px"><span>' + u.esc(labels[k] || k) + '</span><div class="progress"><i style="width:' + Math.round(o[k] / ps.length * 100) + '%"></i></div><strong>' + o[k] + "</strong></div>"; }).join(""); };
    el.innerHTML = '<p class="restricted">' + u.icon("lock") + "<span>Vista de gerente: cifras agregadas. Sin nombres, teléfonos ni información clínica.</span></p>" +
      '<div class="kpis">' + ui.kpi("Contactos", String(ps.length), "en la base de datos", { icon: "users", accent: true }) + ui.kpi("Aceptan contenidos", Math.round(mk / ps.length * 100) + "%", mk + " con consentimiento", { icon: "check" }) + ui.kpi("Nuevos este mes", String(ps.filter(function (p) { return u.daysBetween(p.createdAt.slice(0, 10), u.today()) <= 30; }).length), "contactos registrados", { icon: "plus" }) +
      (ADV ? ui.kpi("Controles pendientes", String(ps.filter(function (p) { return p.followUp && /pendiente|Sin respuesta/.test(p.followUp.status); }).length), "seguimiento administrativo", { icon: "bell" }) : "") + "</div>" +
      '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("layers") + 'Segmentos</h3><span class="demo-badge">Ficticio</span></div>' + bar(seg, SEG) + '</section><section class="card"><div class="card__head"><h3>' + u.icon("chart") + "Canal de origen</h3></div>" + bar(ch, ui.CHANNEL) + "</section></div>";
  }

  /* ---------- Directorio ---------- */
  function render(el, c) {
    if (c.isMgr) { renderManager(el, c); return; }
    var s = c.s, list = s.patients.filter(match);
    if (c.params.id) { profile(el, c, c.params.id); return; }
    var chs = {}; s.patients.forEach(function (p) { chs[p.channel] = 1; });
    var html = '<div class="view-intro"><p>Contactos organizados, con consentimiento y comunicaciones. Separado de la información clínica. <span class="demo-badge">Datos ficticios</span></p><div class="pill-row"><button class="btn btn--small btn--ghost" data-csv>' + u.icon("download") + 'Exportar CSV</button><button class="btn btn--small" data-new>' + u.icon("plus") + "Nuevo contacto</button></div></div>";
    if (ADV) {
      var due = s.patients.filter(function (p) { return p.followUp && p.followUp.next && p.followUp.next <= u.addDays(u.today(), 14) && p.followUp.status !== "Cita agendada"; });
      html += '<div class="kpis">' + ui.kpi("Pacientes", String(s.patients.length), s.patients.filter(function (p) { return p.consent.marketing; }).length + " aceptan contenidos", { icon: "users", accent: true }) +
        ui.kpi("Controles en 14 días", String(due.length), "por contactar", { icon: "bell" }) +
        ui.kpi("Comunicaciones (30 días)", String(s.comms.filter(function (m) { return u.daysBetween(m.at.slice(0, 10), u.today()) <= 30; }).length), "simuladas", { icon: "chat" }) +
        ui.kpi("Contenidos educativos", String(s.comms.filter(function (m) { return m.kind === "Contenido educativo"; }).length), "enviados con consentimiento", { icon: "megaphone" }) + "</div>";
      if (due.length && c.isSec) html += '<section class="card"><div class="card__head"><h3>' + u.icon("bell") + 'Recordatorios de control próximos</h3><button class="btn btn--tiny" data-remind-all>Enviar a todos (' + due.length + ")</button></div><ul class=\"list\">" + due.slice(0, 5).map(function (p) {
        return '<li><div class="grow">' + ui.who(p, "Control sugerido: " + u.fmt("short", p.followUp.next) + " · " + u.esc(p.followUp.status)) + '</div><button class="btn btn--tiny btn--ghost" data-remind="' + p.id + '">Enviar recordatorio</button></li>';
      }).join("") + "</ul></section>";
    }
    html += '<section class="card"><div class="toolbar"><label class="search"><span class="sr-only">Buscar</span>' + u.icon("search") + '<input class="input" type="search" data-q placeholder="Buscar por nombre, teléfono o ciudad" value="' + u.esc(filt.q) + '"></label>' +
      '<label><span class="sr-only">Segmento</span><select class="select" data-f="seg" style="min-height:42px;width:auto"><option value="todos">Todos los segmentos</option>' + Object.keys(SEG).map(function (k) { return '<option value="' + k + '"' + (filt.seg === k ? " selected" : "") + ">" + SEG[k] + "</option>"; }).join("") + "</select></label>" +
      '<label><span class="sr-only">Consentimiento</span><select class="select" data-f="consent" style="min-height:42px;width:auto"><option value="todos">Consentimiento: todos</option><option value="si"' + (filt.consent === "si" ? " selected" : "") + '>Acepta contenidos</option><option value="no"' + (filt.consent === "no" ? " selected" : "") + ">Sólo citas</option></select></label>" +
      '<label><span class="sr-only">Canal</span><select class="select" data-f="channel" style="min-height:42px;width:auto"><option value="todos">Todos los canales</option>' + Object.keys(chs).map(function (k) { return '<option value="' + k + '"' + (filt.channel === k ? " selected" : "") + ">" + (ui.CHANNEL[k] || k) + "</option>"; }).join("") + "</select></label>" +
      (ADV ? '<label><span class="sr-only">Seguimiento</span><select class="select" data-f="follow" style="min-height:42px;width:auto"><option value="todos">Seguimiento: todos</option>' + FOLLOW.map(function (k) { return "<option" + (filt.follow === k ? " selected" : "") + ">" + k + "</option>"; }).join("") + "</select></label>" : "") +
      '</div><p class="meta" style="margin-top:10px">' + list.length + " de " + s.patients.length + " contactos</p>" +
      '<div class="table-wrap" style="margin-top:8px"><table class="table"><thead><tr><th>Paciente</th><th>Segmento</th><th>Última / próxima cita</th><th>Consentimiento</th>' + (ADV ? "<th>Seguimiento</th>" : "") + '<th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' +
      (list.length ? list.slice(0, 60).map(function (p) {
        var st = stats(p);
        return "<tr><td>" + ui.who(p, u.esc(p.phone) + " · " + u.esc(p.city || "")) + "</td><td>" + (segPills(p) || '<span class="hint">—</span>') + "</td><td><small>" + (st.last ? "Última: " + u.fmt("dm", st.last) : "Sin consultas") + "<br>" + (st.next ? "Próxima: <strong>" + u.fmt("dm", st.next.start) + "</strong>" : "Sin próxima cita") + "</small></td><td>" + consentPill(p) + "</td>" +
          (ADV ? "<td>" + (p.followUp ? '<small><strong>' + u.esc(p.followUp.status) + "</strong>" + (p.followUp.next ? "<br>" + u.fmt("dm", p.followUp.next) : "") + "</small>" : "—") + "</td>" : "") +
          '<td><div class="actions"><a class="btn btn--tiny btn--ghost" href="#/pacientes?id=' + p.id + '">Ficha</a></div></td></tr>';
      }).join("") : '<tr><td colspan="6" class="empty">Ningún contacto coincide con la búsqueda.</td></tr>') + "</tbody></table></div></section>";
    if (ADV && c.isSec) html += campaignCard(s);
    el.innerHTML = html;

    var q = u.$("[data-q]", el);
    q.addEventListener("input", function () { filt.q = q.value; var pos = q.selectionStart; c.rerender(); var nq = u.$(".view [data-q]"); if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) { /* nada */ } } });
    u.$$("[data-f]", el).forEach(function (sel) { sel.addEventListener("change", function () { filt[sel.getAttribute("data-f")] = sel.value; c.rerender(); }); });
    u.on(el, "click", "[data-new]", function () { newContact(); });
    u.on(el, "click", "[data-csv]", function () { csv(list); });
    u.on(el, "click", "[data-remind]", function (e, b) { remindControl([b.getAttribute("data-remind")]); });
    u.on(el, "click", "[data-remind-all]", function () {
      var ids = c.s.patients.filter(function (p) { return p.followUp && p.followUp.next && p.followUp.next <= u.addDays(u.today(), 14) && p.followUp.status !== "Cita agendada"; }).map(function (p) { return p.id; });
      remindControl(ids);
    });
    u.on(el, "click", "[data-campaign]", function () { campaign(); });
  }

  function campaignCard(s) {
    var n = s.patients.filter(function (p) { return p.consent.marketing; }).length;
    return '<section class="card"><div class="card__head"><h3>' + u.icon("megaphone") + 'Comunicaciones educativas</h3><span class="demo-badge">Simulado</span></div><p>Envío programado de contenidos útiles sólo a quienes dieron su consentimiento (' + n + " de " + s.patients.length + ' contactos). Nunca se usa información clínica para segmentar campañas.</p><div style="margin-top:12px"><button class="btn btn--small" data-campaign>' + u.icon("send") + "Preparar envío</button></div></section>";
  }

  function remindControl(ids) {
    ids.forEach(function (id) {
      var p = CL.store.patient(id), ap = CL.store.apptsOf(id)[0];
      CL.store.update(function (s) {
        var x = s.patients.filter(function (y) { return y.id === id; })[0];
        s.comms.unshift({ id: u.uid("c"), patientId: id, apptId: ap ? ap.id : null, channel: "whatsapp", kind: "Recordatorio de control", text: "Hola " + p.name.split(" ")[0] + ", te recordamos que es momento de tu control con el Dr. Landaeta. Responde para agendar.", at: new Date().toISOString(), status: "simulado" });
        if (x.followUp) x.followUp.status = "Recordatorio enviado";
      }, "Recordatorio de control enviado");
    });
    u.toast(ids.length + (ids.length === 1 ? " recordatorio de control enviado." : " recordatorios de control enviados."), { title: "Seguimiento", icon: "bell", kind: "ok" });
  }

  function campaign() {
    var target = CL.store.get().patients.filter(function (p) { return p.consent.marketing; });
    u.modal({ title: "Enviar contenido educativo", ok: "Enviar (simulado)",
      body: '<label class="field"><span>Contenido</span><select class="select" name="topic">' + TOPICS.map(function (t) { return "<option>" + u.esc(t) + "</option>"; }).join("") + '</select></label><label class="field"><span>Canal</span><select class="select" name="ch"><option value="whatsapp">WhatsApp</option><option value="correo">Correo</option></select></label><p class="sim-note">' + u.icon("shield") + "<span>Destinatarios: " + target.length + " contactos con consentimiento vigente. Los demás quedan excluidos automáticamente.</span></p>",
      onOk: function (fd) {
        var topic = fd.get("topic"), ch = fd.get("ch");
        CL.store.update(function (s) { target.forEach(function (p) { s.comms.unshift({ id: u.uid("c"), patientId: p.id, apptId: null, channel: ch, kind: "Contenido educativo", text: "Boletín: «" + topic + "»", at: new Date().toISOString(), status: "simulado" }); }); }, "Campaña educativa enviada (" + target.length + ")");
        u.toast(target.length + " contactos con consentimiento.", { title: "Contenido enviado", icon: "megaphone", kind: "ok" });
      } });
  }

  function newContact() {
    u.modal({ title: "Nuevo contacto", ok: "Guardar contacto",
      body: '<p class="sim-note">' + u.icon("alert") + '<span>Usa datos ficticios.</span></p><label class="field"><span>Nombre y apellido</span><input class="input" name="name" required></label><div class="grid-2"><label class="field"><span>Teléfono</span><input class="input" name="phone" type="tel" placeholder="+58 414 555 0000"></label><label class="field"><span>Correo</span><input class="input" name="email" type="email"></label></div><div class="grid-2"><label class="field"><span>Ciudad</span><input class="input" name="city" value="Maturín"></label><label class="field"><span>Canal</span><select class="select" name="channel">' + Object.keys(ui.CHANNEL).map(function (k) { return '<option value="' + k + '">' + ui.CHANNEL[k] + "</option>"; }).join("") + '</select></label></div><label class="check"><input type="checkbox" name="marketing"> <span>Acepta recibir contenidos educativos</span></label>',
      onOk: function (fd) {
        var name = String(fd.get("name") || "").trim(), phone = String(fd.get("phone") || "");
        if (!name || phone.replace(/\D/g, "").length < 7) { u.toast("Escribe nombre y un teléfono válido.", { title: "Faltan datos", sim: false }); return false; }
        if (CL.store.findPatientByPhone(phone)) { u.toast("Ya existe un contacto con ese teléfono.", { title: "Contacto duplicado", sim: false }); return false; }
        var now = new Date().toISOString(), id = u.uid("pac");
        CL.store.update(function (s) {
          s.patients.unshift({ id: id, name: name, phone: phone, email: String(fd.get("email") || ""), city: String(fd.get("city") || ""), channel: fd.get("channel"), segment: [], consent: { contact: true, marketing: !!fd.get("marketing"), date: now, source: "Alta manual (demo)" }, createdAt: now, notes: "", followUp: ADV ? { status: "Nuevo contacto", next: null, note: "" } : (F.followup >= 2 ? { status: "Nuevo contacto", next: null, note: "" } : null), demo: true });
        }, "Contacto creado");
        location.hash = "#/pacientes?id=" + id;
      } });
  }

  function csv(list) {
    var rows = [["nombre", "telefono", "correo", "ciudad", "canal", "segmentos", "acepta_contenidos", "fecha_consentimiento"]].concat(list.map(function (p) {
      return [p.name, p.phone, p.email, p.city, p.channel, p.segment.join("|"), p.consent.marketing ? "si" : "no", p.consent.date.slice(0, 10)];
    }));
    var text = "﻿# DATOS FICTICIOS DE DEMOSTRACIÓN\n" + rows.map(function (r) { return r.map(function (v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = "cardiolandaeta-contactos-demo.csv";
    document.body.appendChild(a); a.click(); a.remove();
    u.toast(list.length + " contactos exportados (ficticios). Sin datos clínicos.", { title: "CSV descargado", icon: "download", sim: false });
  }

  /* ---------- Ficha del paciente (sin datos clínicos) ---------- */
  function profile(el, c, id) {
    var p = CL.store.patient(id);
    if (!p) { el.innerHTML = '<p class="empty">Contacto no encontrado. <a href="#/pacientes">Volver</a></p>'; return; }
    var st = stats(p), ap = CL.store.apptsOf(p.id), comms = CL.store.commsOf(p.id).slice(0, 15);
    var hasPre = ap.some(function (a) { var x = CL.store.preFor(a.id); return x && x.status !== "pendiente"; });
    var hasRep = F.reports && ap.some(function (a) { return CL.store.reportFor(a.id); });
    var html = '<div class="view-intro"><a class="link-btn" href="#/pacientes">' + "← Volver al directorio</a></div>" +
      '<div class="cols-2"><section class="card"><div class="card__head">' + ui.who(p, u.esc(p.city || "") + " · cliente desde " + u.fmt("dm", p.createdAt)) + '<span class="demo-badge">Ficticio</span></div>' +
      '<dl class="kv"><dt>Teléfono</dt><dd>' + u.esc(p.phone) + "</dd><dt>Correo</dt><dd>" + u.esc(p.email || "—") + "</dd><dt>Canal de origen</dt><dd>" + (ui.CHANNEL[p.channel] || p.channel) + "</dd><dt>Segmentos</dt><dd>" + (segPills(p) || "—") + "</dd><dt>Consultas</dt><dd>" + st.visits + " atendidas · " + st.noshow + " inasistencias</dd><dt>Próxima cita</dt><dd>" + (st.next ? u.fmt("full", st.next.start) + " " + u.fmt("time", st.next.start) : "Sin cita") + "</dd></dl>" +
      '<div class="pill-row" style="margin-top:14px"><a class="btn btn--small" href="../citas/index.html">' + u.icon("calendar") + 'Agendar cita</a><button class="btn btn--small btn--ghost" data-msg>' + u.icon("chat") + "Enviar mensaje</button></div></section>" +
      '<section class="card"><div class="card__head"><h3>' + u.icon("shield") + "Consentimiento</h3></div>" +
      '<p>' + consentPill(p) + '</p><p class="meta" style="margin-top:8px">Contacto para citas: autorizado. Última actualización: ' + u.fmt("dmy", p.consent.date) + " · " + u.esc(p.consent.source || "") + "</p>" +
      '<label class="check" style="margin-top:12px"><input type="checkbox" data-consent' + (p.consent.marketing ? " checked" : "") + "> <span>Acepta recibir contenidos educativos y novedades</span></label>" +
      '<h3 style="margin-top:18px;font-size:1rem">Información clínica</h3><p class="restricted" style="margin-top:8px">' + u.icon("lock") + "<span>El CRM no guarda ni muestra datos clínicos." + (hasPre ? " Este paciente tiene preconsulta" + (hasRep ? " e informes" : "") + " en el módulo clínico." : "") + "</span></p>" +
      (c.isDoctor && hasPre ? '<div class="pill-row" style="margin-top:10px"><a class="btn btn--tiny btn--ghost" href="#/preconsultas">Ir a preconsultas</a>' + (hasRep ? '<a class="btn btn--tiny btn--ghost" href="#/informes">Ir a informes</a>' : "") + "</div>" : "") + "</section></div>";
    if (p.followUp) {
      html += '<section class="card"><div class="card__head"><h3>' + u.icon("bell") + "Seguimiento administrativo</h3></div>" +
        (ADV ? '<div class="grid-2"><label class="field"><span>Estado</span><select class="select" data-fu="status">' + FOLLOW.map(function (k) { return "<option" + (p.followUp.status === k ? " selected" : "") + ">" + k + "</option>"; }).join("") + '</select></label><label class="field"><span>Próximo control (fecha sugerida)</span><input class="input" type="date" data-fu="next" value="' + u.esc(p.followUp.next || "") + '"></label></div><label class="field" style="margin-top:10px"><span>Nota administrativa</span><input class="input" data-fu="note" value="' + u.esc(p.followUp.note || "") + '" placeholder="Ej.: prefiere que lo llamen en la tarde"></label><div class="pill-row" style="margin-top:12px"><button class="btn btn--small" data-fu-save>Guardar seguimiento</button><button class="btn btn--small btn--ghost" data-remind="' + p.id + '">Enviar recordatorio de control</button></div>'
          : "<p><strong>" + u.esc(p.followUp.status) + "</strong>" + (p.followUp.next ? " · próxima fecha " + u.fmt("short", p.followUp.next) : "") + '</p><div class="pill-row" style="margin-top:10px"><button class="btn btn--small btn--ghost" data-remind="' + p.id + '">Enviar recordatorio</button></div>') + "</section>";
    }
    html += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("calendar") + "Historial de citas</h3></div>" + (ap.length ? '<ul class="list">' + ap.map(function (a) {
      return '<li><span class="time">' + u.fmt("dm", a.start) + '</span><div class="grow"><small>' + u.esc(CL.agenda.service(a.service).short) + " · " + a.code + "</small></div>" + ui.modality(a.modality) + ui.status(a.status) + '<button class="btn btn--tiny btn--ghost" data-appt="' + a.id + '">Ver</button></li>';
    }).join("") + "</ul>" : '<p class="empty">Sin citas registradas.</p>') + "</section>" +
      '<section class="card"><div class="card__head"><h3>' + u.icon("chat") + 'Comunicaciones</h3><span class="demo-badge">Simuladas</span></div>' + (comms.length ? '<ol class="timeline-s">' + comms.map(function (m) { return "<li><strong>" + u.esc(m.kind) + "</strong> · " + u.cap(m.channel) + "<small>" + u.fmt("short", m.at) + " " + u.fmt("time", m.at) + "</small></li>"; }).join("") + "</ol>" : '<p class="empty">Sin comunicaciones.</p>') + "</section></div>";
    el.innerHTML = html;

    u.on(el, "change", "[data-consent]", function (e, b) {
      CL.store.update(function (s) { var x = s.patients.filter(function (y) { return y.id === id; })[0]; x.consent.marketing = b.checked; x.consent.date = new Date().toISOString(); x.consent.source = "Actualizado por " + CL.panel.role() + " (demo)"; }, "Consentimiento actualizado");
      u.toast(b.checked ? "Ahora recibe contenidos educativos." : "Ya no recibirá contenidos educativos.", { title: "Consentimiento actualizado", icon: "shield", sim: false });
    });
    u.on(el, "click", "[data-fu-save]", function () {
      CL.store.update(function (s) { var x = s.patients.filter(function (y) { return y.id === id; })[0]; x.followUp.status = u.$("[data-fu=status]", el).value; x.followUp.next = u.$("[data-fu=next]", el).value || null; x.followUp.note = u.$("[data-fu=note]", el).value; }, "Seguimiento actualizado");
      u.toast("Seguimiento guardado.", { title: "Paciente", icon: "check", kind: "ok", sim: false });
    });
    u.on(el, "click", "[data-remind]", function () { remindControl([id]); });
    u.on(el, "click", "[data-appt]", function (e, b) { ui.apptDialog(b.getAttribute("data-appt")); });
    u.on(el, "click", "[data-msg]", function () {
      u.modal({ title: "Mensaje a " + p.name, ok: "Enviar (simulado)", body: '<label class="field"><span>Mensaje administrativo</span><textarea class="textarea" name="t">Hola ' + u.esc(p.name.split(" ")[0]) + ", te escribimos del consultorio del Dr. Landaeta.</textarea></label><p class=\"hint\">No incluyas información clínica por este canal.</p>",
        onOk: function (fd) {
          CL.store.update(function (s) { s.comms.unshift({ id: u.uid("c"), patientId: id, apptId: null, channel: "whatsapp", kind: "Mensaje administrativo", text: String(fd.get("t")), at: new Date().toISOString(), status: "simulado" }); }, "Mensaje enviado");
          u.toast("Mensaje registrado en el historial.", { title: "WhatsApp", icon: "send", kind: "ok" });
        } });
    });
  }

  CL.panel.register({ id: "pacientes", title: "Pacientes (CRM)", icon: "users", group: "Pacientes", order: 32, roles: ["secretaria", "gerente", "doctor"], render: render,
    count: function (s, r) { return ADV && r === "secretaria" ? s.patients.filter(function (p) { return p.followUp && p.followUp.next && p.followUp.next <= u.addDays(u.today(), 7) && /pendiente/i.test(p.followUp.status); }).length : 0; } });
})();
