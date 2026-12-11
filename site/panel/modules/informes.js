/* @min:3 · Panel · Informes médicos (sólo Plan Integral)
   Recorrido: cita + preconsulta → informe con datos precargados → edición → revisión
   → validación explícita del doctor → impresión / PDF.
   El sistema NO genera diagnósticos, hallazgos ni recomendaciones: sólo precarga datos
   administrativos y de preconsulta. Plantilla provisional hasta tener el formato real. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui;
  var DOCTOR = "Dr. César D. Landaeta T.";
  var NOTE = "El sistema no genera diagnósticos ni recomendaciones: sólo precarga datos administrativos y de preconsulta. La validación clínica es del doctor.";
  var FOOT = "PLANTILLA PROVISIONAL DE EJEMPLO · Demostración con datos ficticios · no válido como documento médico";

  var FIELDS = {
    patientName: { label: "Paciente", group: "adm" },
    birthYear: { label: "Año de nacimiento", group: "adm" },
    phone: { label: "Teléfono", group: "adm" },
    date: { label: "Fecha de la consulta", group: "adm", type: "date" },
    modality: { label: "Modalidad", group: "adm", type: "modality" },
    service: { label: "Servicio", group: "adm", type: "service" },
    reason: { label: "Motivo de consulta (referido por el paciente)", group: "pre", type: "area" },
    history: { label: "Antecedentes referidos", group: "pre", type: "area" },
    meds: { label: "Medicamentos referidos", group: "pre" },
    allergies: { label: "Alergias referidas", group: "pre" },
    device: { label: "Dispositivo cardíaco", group: "pre" },
    findings: { label: "Hallazgos de la consulta", group: "doc", type: "area", req: true, ph: "Escriba aquí sus hallazgos (campo del médico; el sistema no lo rellena)." },
    studies: { label: "Estudios revisados o realizados", group: "doc", type: "area", ph: "Estudios revisados o realizados (opcional)." },
    impression: { label: "Impresión del especialista", group: "doc", type: "area", req: true, ph: "Impresión del especialista (campo del médico)." },
    plan: { label: "Indicaciones y próximo control", group: "doc", type: "area", req: true, ph: "Indicaciones y próximo control (campo del médico)." }
  };
  var GROUPS = [
    { id: "adm", title: "Datos del paciente y de la cita", hint: "Precargados desde la cita y el perfil de prueba." },
    { id: "pre", title: "Información referida en la preconsulta", hint: "Lo que escribió el paciente desde su celular. Revísalo antes de validar." },
    { id: "doc", title: "Evaluación del médico", hint: "Sólo el doctor completa esta parte." }
  ];
  var KEYS = Object.keys(FIELDS);
  var REQ = KEYS.filter(function (k) { return FIELDS[k].req; });
  var ST_LABEL = { borrador: "Borrador", revision: "En revisión", validado: "Validado" };
  var PRE_LABEL = { firstVisit: "Primera consulta", reason: "Motivo", previousStudies: "Estudios previos", birthYear: "Año de nacimiento", referral: "Cómo nos conoció", emergencyContact: "Contacto de emergencia", history: "Antecedentes", device: "Dispositivo", meds: "Medicamentos", allergies: "Alergias" };

  var listQuery = "", listFilter = "todos", saveTimer = null;

  /* ---------- Utilidades de datos ---------- */
  function S() { return CL.store.get(); }
  function rep(apptId) { return (S().reports || []).filter(function (r) { return r.apptId === apptId; })[0] || null; }
  function isPrefilled(r, k) {
    if (FIELDS[k].group === "doc") return false;
    if (r.prefill) return Object.prototype.hasOwnProperty.call(r.prefill, k) && r.prefill[k] !== "";
    return !!r.fields[k];
  }
  function prefilledCount(r) { return KEYS.filter(function (k) { return isPrefilled(r, k); }).length; }
  function missing(r) { return REQ.filter(function (k) { return !String(r.fields[k] || "").trim(); }); }
  function display(r, k) {
    var v = r.fields[k] || "";
    if (k === "date" && v) return u.fmt("full", v);
    if (k === "modality" && v) return v === "online" ? "Online" : "Presencial";
    if (k === "service" && v) return CL.agenda.service(v).name;
    return v;
  }
  function stamp(iso) { return iso ? u.fmt("dmy", iso) + " " + u.fmt("time", iso) : "—"; }
  function log(fn, text) { return CL.store.update(fn || function () {}, text, "doctor"); }
  /* Autoguardado silencioso: muta el estado vivo y lo persiste sin redibujar el panel
     (así no se pierde el foco al escribir). */
  function silentPersist() { try { localStorage.setItem(CL.store.KEY, JSON.stringify(S())); } catch (e) { /* sin almacenamiento */ } }

  /* ---------- Documento (vista de impresión) ---------- */
  function docHtml(r, opts) {
    opts = opts || {};
    var final = r.status === "validado", a = CL.store.appt(r.apptId);
    function row(k) { return "<tr><th scope=\"row\">" + u.esc(FIELDS[k].label) + "</th><td>" + (u.esc(display(r, k)) || "—") + "</td></tr>"; }
    function sec(k) {
      var v = String(r.fields[k] || "").trim(), miss = opts.highlight && FIELDS[k].req && !v;
      return '<section class="inf-doc__sec' + (miss ? " inf-missing" : "") + '"><h3>' + u.esc(FIELDS[k].label) + (miss ? ' <span class="st st--bad">Falta completar</span>' : "") + "</h3><p>" + (v ? u.esc(v) : "—") + "</p></section>";
    }
    return '<article class="inf-doc' + (final ? "" : " is-draft") + '" aria-label="Informe médico ' + u.esc(a ? a.code : "") + '">' +
      (final ? "" : '<div class="inf-doc__wm" aria-hidden="true">BORRADOR</div>') +
      '<header class="inf-doc__head"><img src="' + u.url("assets/media/logo-cl.png") + '" alt="" width="64" height="66">' +
      "<div><strong>" + DOCTOR + "</strong><span>Cardiólogo electrofisiólogo</span><span>Unidad Médica de Corazón y Vasos C.A.</span>" +
      "<small>Clínica Tierra Santa, piso 4, consultorio 413, Maturín, Monagas (dirección por confirmar)</small></div></header>" +
      '<div class="inf-doc__title"><h2>Informe médico</h2><p>' + u.esc(a ? a.code : "") + " · Versión " + (r.version || 1) + " · " + (ST_LABEL[r.status] || r.status) + "</p></div>" +
      '<table class="inf-doc__table"><tbody>' + ["patientName", "birthYear", "phone", "date", "modality", "service"].map(row).join("") + "</tbody></table>" +
      ["reason", "history", "meds", "allergies", "device"].map(function (k) { return '<section class="inf-doc__sec"><h3>' + u.esc(FIELDS[k].label) + "</h3><p>" + (u.esc(r.fields[k] || "") || "—") + "</p></section>"; }).join("") +
      ["findings", "studies", "impression", "plan"].map(sec).join("") +
      '<footer class="inf-doc__sign"><div class="inf-doc__line"></div><strong>' + DOCTOR + "</strong><span>Cardiólogo electrofisiólogo</span>" +
      (final ? "<span>Validado el " + stamp(r.validatedAt) + " por " + u.esc(r.validatedBy || DOCTOR) + "</span>" : "<span>Pendiente de validación del médico</span>") + "</footer>" +
      '<p class="inf-doc__foot">' + FOOT + "</p></article>";
  }

  function closePrint() {
    var o = u.$(".inf-print"); if (o) o.remove();
    document.documentElement.classList.remove("inf-printing");
  }
  function openPrint(r) {
    closePrint();
    var final = r.status === "validado", a = CL.store.appt(r.apptId);
    var o = document.createElement("div");
    o.className = "inf-print"; o.setAttribute("role", "dialog"); o.setAttribute("aria-modal", "true"); o.setAttribute("aria-label", "Vista de impresión del informe");
    o.innerHTML = '<div class="inf-print__bar"><p><strong>Vista de impresión</strong> · ' + (final ? "Informe validado" : "Borrador: se imprime con la marca BORRADOR") + " · " + u.esc(a ? a.code : "") + "</p>" +
      '<div class="pill-row"><button type="button" class="btn btn--small" data-pr="print">' + u.icon("print") + "Imprimir</button>" +
      '<button type="button" class="btn btn--small btn--ghost" data-pr="pdf">' + u.icon("download") + "Exportar PDF</button>" +
      '<button type="button" class="btn btn--small btn--ghost" data-pr="close">' + u.icon("x") + "Cerrar</button></div></div>" +
      '<div class="inf-print__page">' + docHtml(r) + "</div>";
    document.body.appendChild(o);
    document.documentElement.classList.add("inf-printing");
    o.addEventListener("click", function (e) {
      var b = e.target.closest("[data-pr]"); if (!b) return;
      var k = b.getAttribute("data-pr");
      if (k === "close") closePrint();
      if (k === "print") { window.print(); log(null, "Informe impreso" + (final ? "" : " (borrador)") + " · " + (a ? a.code : "")); }
      if (k === "pdf") exportPdf(r);
    });
    o.addEventListener("keydown", function (e) { if (e.key === "Escape") closePrint(); });
    o.querySelector("[data-pr='close']").focus();
  }

  /* ---------- PDF (jsPDF, texto vectorial) ---------- */
  function rgb(hex) { return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]; }
  function buildPdf(r, logo) {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J) return null;
    var doc = new J({ unit: "mm", format: "a4" });
    var W = 210, M = 18, maxY = 272, y = 0, final = r.status === "validado", a = CL.store.appt(r.apptId);
    var INK = rgb("#141239"), NAVY = rgb("#302968"), RED = rgb("#BE1829"), MUT = rgb("#4A5A8C"), LINE = rgb("#DCDFEC");
    function col(c) { doc.setTextColor(c[0], c[1], c[2]); }
    function head() {
      var x = M;
      if (logo) { try { doc.addImage(logo, "PNG", M, 12, 15, 15.5); x = M + 19; } catch (e) { x = M; } }
      doc.setFont("helvetica", "bold"); doc.setFontSize(14); col(INK); doc.text(DOCTOR, x, 17);
      doc.setFont("helvetica", "normal"); doc.setFontSize(9); col(NAVY); doc.text("Cardiólogo electrofisiólogo · Unidad Médica de Corazón y Vasos C.A.", x, 22);
      doc.setFontSize(8); col(MUT); doc.text("Clínica Tierra Santa, piso 4, consultorio 413, Maturín, Monagas (dirección por confirmar)", x, 26.5);
      doc.setDrawColor(RED[0], RED[1], RED[2]); doc.setLineWidth(0.8); doc.line(M, 31, W - M, 31);
      y = 39;
    }
    function ensure(h) { if (y + h > maxY) { doc.addPage(); head(); } }
    head();
    doc.setFont("helvetica", "bold"); doc.setFontSize(16); col(INK); doc.text("INFORME MÉDICO", M, y);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); col(MUT);
    doc.text((a ? a.code : "") + " · Versión " + (r.version || 1) + " · " + (ST_LABEL[r.status] || r.status), W - M, y, { align: "right" });
    y += 7;
    ["patientName", "birthYear", "phone", "date", "modality", "service"].forEach(function (k, i) {
      if (i % 2 === 0) { doc.setFillColor(247, 247, 250); doc.rect(M, y - 4.2, W - 2 * M, 6.4, "F"); }
      doc.setFont("helvetica", "bold"); doc.setFontSize(9); col(MUT); doc.text(FIELDS[k].label, M + 2, y);
      doc.setFont("helvetica", "normal"); col(INK); doc.text(doc.splitTextToSize(String(display(r, k) || "—"), W - 2 * M - 52)[0], M + 50, y);
      y += 6.4;
    });
    y += 4;
    ["reason", "history", "meds", "allergies", "device", "findings", "studies", "impression", "plan"].forEach(function (k) {
      var lines = doc.splitTextToSize(String(r.fields[k] || "").trim() || "—", W - 2 * M);
      ensure(12);
      doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); col(NAVY); doc.text(FIELDS[k].label, M, y); y += 5.5;
      doc.setFont("helvetica", "normal"); doc.setFontSize(10); col(INK);
      lines.forEach(function (ln) { ensure(5); doc.text(ln, M, y); y += 5; });
      y += 3;
    });
    ensure(30);
    y += 10;
    doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.3); doc.line(M, y, M + 70, y); y += 5;
    doc.setFont("helvetica", "bold"); doc.setFontSize(10); col(INK); doc.text(DOCTOR, M, y); y += 4.5;
    doc.setFont("helvetica", "normal"); doc.setFontSize(9); col(MUT); doc.text("Cardiólogo electrofisiólogo", M, y); y += 4.5;
    doc.text(final ? "Validado el " + stamp(r.validatedAt) + " por " + (r.validatedBy || DOCTOR) : "Pendiente de validación del médico", M, y);
    var n = doc.getNumberOfPages();
    for (var i = 1; i <= n; i++) {
      doc.setPage(i);
      if (!final) {
        try { doc.setGState(new doc.GState({ opacity: 0.12 })); } catch (e) { /* sin transparencia */ }
        doc.setFont("helvetica", "bold"); doc.setFontSize(72); col(final ? INK : RED);
        doc.text("BORRADOR", W / 2, 170, { align: "center", angle: 35 });
        try { doc.setGState(new doc.GState({ opacity: 1 })); } catch (e) { /* nada */ }
      }
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.5); col(MUT);
      doc.text(FOOT, M, 287);
      doc.text("Página " + i + " de " + n, W - M, 287, { align: "right" });
    }
    return doc;
  }
  function loadLogo(cb) {
    // Logo incrustado (shared/js/vendor-pdf/logo-data.js): evita el canvas "contaminado" con file://
    if (window.CL_LOGO_PNG) { setTimeout(function () { cb(window.CL_LOGO_PNG); }, 0); return; }
    var done = false;
    function fin(v) { if (!done) { done = true; cb(v); } }
    try {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement("canvas"); c.width = img.naturalWidth; c.height = img.naturalHeight;
          var x = c.getContext && c.getContext("2d"); if (!x) return fin(null);
          x.drawImage(img, 0, 0); fin(c.toDataURL("image/png"));
        } catch (e) { fin(null); } // file:// marca el canvas como "contaminado": PDF sólo con texto
      };
      img.onerror = function () { fin(null); };
      img.src = u.url("assets/media/logo-cl.png");
    } catch (e) { fin(null); }
    setTimeout(function () { fin(null); }, 1200);
  }
  function exportPdf(r) {
    var a = CL.store.appt(r.apptId);
    if (!(window.jspdf && window.jspdf.jsPDF)) {
      openPrint(r);
      u.toast("No se pudo cargar el generador de PDF. Usa «Imprimir» y elige «Guardar como PDF».", { title: "PDF no disponible", sim: false });
      return;
    }
    loadLogo(function (logo) {
      var doc = buildPdf(r, logo);
      var name = "informe-demo-" + (a ? a.code : r.id) + ".pdf";
      try { doc.save(name); } catch (e) { /* entorno sin descargas */ }
      log(null, "PDF exportado" + (r.status === "validado" ? "" : " (borrador)") + " · " + name);
      u.toast(name + (r.status === "validado" ? "" : " · con marca BORRADOR"), { title: "PDF de demostración generado", icon: "download", kind: "ok", sim: false });
    });
  }

  /* ---------- Vista: lista ---------- */
  function candidates() {
    var today = u.today(), from = u.addDays(today, -45);
    return S().appts.filter(function (a) {
      var d = a.start.slice(0, 10);
      return (a.status === "completada" && d >= from && d <= today) || (d === today && CL.agenda.isActive(a));
    }).sort(function (x, y) {
      var tx = x.start.slice(0, 10) === today, ty = y.start.slice(0, 10) === today;
      if (tx !== ty) return tx ? -1 : 1;
      return x.start < y.start ? (tx ? -1 : 1) : (tx ? 1 : -1);
    });
  }
  function candRows() {
    var q = u.norm(listQuery);
    var list = candidates().filter(function (a) {
      if (!q) return true;
      var p = CL.store.patient(a.patientId);
      return u.norm(p ? p.name : "").indexOf(q) > -1 || u.norm(a.code).indexOf(q) > -1;
    }).slice(0, 25);
    if (!list.length) return '<tr><td colspan="5" class="empty">Sin citas que coincidan.</td></tr>';
    return list.map(function (a) {
      var p = CL.store.patient(a.patientId), pre = CL.store.preFor(a.id), r = rep(a.id);
      var preB = !pre ? '<span class="st st--omitido">Sin preconsulta</span>' : pre.status === "pendiente" ? '<span class="st st--pendiente">Preconsulta pendiente</span>' : '<span class="st st--ok">Preconsulta lista</span>';
      return "<tr><td>" + ui.who(p, u.esc(a.code)) + "</td><td>" + u.relDay(a.start.slice(0, 10)) + " · " + u.fmt("time", a.start) + "</td><td>" + preB + "</td><td>" +
        (r ? ui.status(r.status, ST_LABEL[r.status]) : '<span class="meta">Sin informe</span>') + '</td><td class="actions"><a class="btn btn--tiny' + (r ? " btn--ghost" : "") + '" href="#/informes?cita=' + a.id + '">' + (r ? "Abrir informe" : u.icon("plus") + "Crear informe") + "</a></td></tr>";
    }).join("");
  }
  function renderList(el) {
    var reports = (S().reports || []).slice().sort(function (a, b) { return a.updatedAt < b.updatedAt ? 1 : -1; });
    var by = function (st) { return reports.filter(function (r) { return r.status === st; }).length; };
    var pref = reports.reduce(function (n, r) { return n + prefilledCount(r); }, 0);
    var shown = reports.filter(function (r) { return listFilter === "todos" || r.status === listFilter; });
    el.innerHTML =
      '<div class="view-intro"><p>Prepara informes con los datos de la cita y la preconsulta ya cargados. Tú completas la evaluación, revisas y validas.</p><span class="demo-badge">Datos ficticios</span></div>' +
      '<p class="sim-note">' + u.icon("shield") + "<span>" + NOTE + "</span></p>" +
      '<div class="kpis">' + ui.kpi("Informes", String(reports.length), "en esta demo", { icon: "file", accent: true }) +
      ui.kpi("Borradores", String(by("borrador")), "en edición", { icon: "edit" }) + ui.kpi("En revisión", String(by("revision")), "esperan tu validación", { icon: "eye" }) +
      ui.kpi("Validados", String(by("validado")), "listos para imprimir o exportar", { icon: "check" }) +
      ui.kpi("Campos precargados", String(pref), "datos que no hubo que volver a escribir", { icon: "sparkle" }) + "</div>" +
      '<section class="card"><div class="card__head"><h2>' + u.icon("calendar") + 'Crear desde una cita</h2><div class="toolbar"><label class="search"><span class="sr-only">Buscar paciente o código</span>' + u.icon("search") +
      '<input class="input" type="search" data-q placeholder="Buscar paciente o código" value="' + u.esc(listQuery) + '"></label></div></div>' +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Paciente</th><th>Cita</th><th>Preconsulta</th><th>Informe</th><th><span class="sr-only">Acción</span></th></tr></thead><tbody data-cands>' + candRows() + "</tbody></table></div>" +
      '<p class="hint" style="margin-top:10px">Citas atendidas en los últimos 45 días y consultas de hoy.</p></section>' +
      '<section class="card"><div class="card__head"><h2>' + u.icon("file") + 'Informes</h2><div class="chips" role="group" aria-label="Filtrar por estado">' +
      [["todos", "Todos", reports.length], ["borrador", "Borradores", by("borrador")], ["revision", "En revisión", by("revision")], ["validado", "Validados", by("validado")]].map(function (c) {
        return '<button type="button" class="chip" data-filter="' + c[0] + '" aria-pressed="' + (listFilter === c[0]) + '">' + c[1] + ' <span class="n">' + c[2] + "</span></button>";
      }).join("") + "</div></div>" +
      (shown.length ? '<div class="table-wrap"><table class="table"><thead><tr><th>Paciente</th><th>Consulta</th><th>Estado</th><th>Actualizado</th><th><span class="sr-only">Acción</span></th></tr></thead><tbody>' + shown.map(function (r) {
        var a = CL.store.appt(r.apptId), p = CL.store.patient(r.patientId);
        return "<tr><td>" + ui.who(p, u.esc(a ? a.code : "")) + "</td><td>" + (a ? u.fmt("short", a.start) : "—") + "</td><td>" + ui.status(r.status, ST_LABEL[r.status]) + " <small class=\"meta\">v" + (r.version || 1) + "</small></td><td>" + u.ago(r.updatedAt) + '</td><td class="actions"><a class="btn btn--tiny btn--ghost" href="#/informes?cita=' + r.apptId + '">Abrir</a></td></tr>';
      }).join("") + "</tbody></table></div>" : '<p class="empty">No hay informes con ese estado.</p>') + "</section>";
    el.querySelector("[data-q]").addEventListener("input", function (e) { listQuery = e.target.value; el.querySelector("[data-cands]").innerHTML = candRows(); });
    u.on(el, "click", "[data-filter]", function (e, b) { listFilter = b.getAttribute("data-filter"); renderList(el); });
  }

  /* ---------- Vista: informe de una cita ---------- */
  function side(a, r) {
    var p = CL.store.patient(a.patientId), pre = CL.store.preFor(a.id);
    var preHtml;
    if (!pre) preHtml = '<p class="empty">Esta cita no tiene preconsulta.</p>';
    else if (pre.status === "pendiente" || !pre.data) preHtml = '<p class="hint">' + ui.status("pendiente", "Pendiente") + " El paciente aún no la completa (enviada por " + u.esc(pre.via) + ").</p>";
    else preHtml = '<p class="meta">Completada ' + stamp(pre.submittedAt) + " · vía " + u.esc(pre.via) + '</p><dl class="kv inf-kv">' + Object.keys(pre.data).map(function (k) {
      var v = pre.data[k]; return "<dt>" + u.esc(PRE_LABEL[k] || k) + "</dt><dd>" + u.esc(Array.isArray(v) ? v.join(", ") : v) + "</dd>";
    }).join("") + "</dl>";
    return '<aside class="inf-side">' +
      '<section class="card"><div class="card__head"><h3>' + u.icon("calendar") + "Cita</h3>" + ui.status(a.status) + "</div>" + ui.who(p, '<span class="demo-badge">Paciente ficticio</span>') +
      '<dl class="kv inf-kv" style="margin-top:12px"><dt>Código</dt><dd><span class="code">' + a.code + "</span></dd><dt>Fecha</dt><dd>" + u.fmt("full", a.start) + "</dd><dt>Hora</dt><dd>" + u.fmt("time", a.start) + "</dd><dt>Modalidad</dt><dd>" + ui.modality(a.modality) + "</dd><dt>Servicio</dt><dd>" + u.esc(CL.agenda.service(a.service).name) + "</dd></dl></section>" +
      '<section class="card"><div class="card__head"><h3>' + u.icon("clipboard") + "Preconsulta</h3></div>" + preHtml + "</section>" +
      (r ? '<section class="card"><div class="card__head"><h3>' + u.icon("layers") + 'Historial del informe</h3></div><ol class="timeline-s">' + (r.versions || []).slice().reverse().map(function (v) {
        return "<li>" + u.esc(v.note) + "<small>" + u.esc(v.by) + " · " + stamp(v.at) + "</small></li>";
      }).join("") + "</ol></section>" : "") + "</aside>";
  }

  function control(r, k, locked) {
    var d = FIELDS[k], v = r.fields[k] || "", id = "inf-" + k, dis = locked ? " readonly" : "";
    if (d.type === "area") return '<textarea class="textarea" id="' + id + '" data-f="' + k + '"' + dis + (d.ph ? ' placeholder="' + u.esc(d.ph) + '"' : "") + (d.req ? ' aria-describedby="' + id + '-tag"' : "") + ">" + u.esc(v) + "</textarea>";
    if (d.type === "date") return '<input class="input" type="date" id="' + id + '" data-f="' + k + '" value="' + u.esc(v) + '"' + dis + ">";
    if (d.type === "modality" || d.type === "service") {
      var opts = d.type === "modality" ? [["presencial", "Presencial"], ["online", "Online"]] : CL.agenda.services().map(function (s) { return [s.id, s.name]; });
      return '<select class="select" id="' + id + '" data-f="' + k + '"' + (locked ? " disabled" : "") + ">" + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + u.esc(o[1]) + "</option>"; }).join("") + "</select>";
    }
    return '<input class="input" type="text" id="' + id + '" data-f="' + k + '" value="' + u.esc(v) + '"' + dis + ">";
  }
  function tag(r, k) {
    var d = FIELDS[k];
    if (isPrefilled(r, k)) {
      var edited = r.prefill && r.prefill[k] !== undefined && r.prefill[k] !== (r.fields[k] || "");
      return '<span class="inf-tag' + (edited ? " inf-tag--edited" : "") + '" data-tag="' + k + '">' + u.icon("sparkle") + (edited ? "Precargado · editado" : "Precargado") + "</span>";
    }
    if (d.req) return '<span class="inf-tag inf-tag--req" id="inf-' + k + '-tag">Obligatorio para validar</span>';
    return "";
  }
  function form(r) {
    return GROUPS.map(function (g) {
      return '<fieldset class="inf-group inf-group--' + g.id + '"><legend>' + u.esc(g.title) + '</legend><p class="hint">' + u.esc(g.hint) + "</p>" +
        '<div class="inf-fields">' + KEYS.filter(function (k) { return FIELDS[k].group === g.id; }).map(function (k) {
          return '<div class="field inf-field' + (FIELDS[k].type === "area" ? " inf-field--wide" : "") + '"><div class="inf-field__top"><label for="inf-' + k + '">' + u.esc(FIELDS[k].label) + "</label>" + tag(r, k) + "</div>" + control(r, k, false) + "</div>";
        }).join("") + "</div></fieldset>";
    }).join("");
  }

  function renderReport(el, c, apptId) {
    var a = CL.store.appt(apptId);
    if (!a) { el.innerHTML = '<div class="card"><p class="err">No se encontró la cita.</p><p><a class="link-btn" href="#/informes">Volver a informes</a></p></div>'; return; }
    var r = rep(a.id), p = CL.store.patient(a.patientId);
    var top = '<div class="view-intro"><p><a class="link-btn" href="#/informes">' + "Informes</a> / " + u.esc(p ? p.name : "") + " · " + a.code + "</p>" +
      (r ? '<div class="pill-row">' + ui.status(r.status, ST_LABEL[r.status]) + '<span class="meta">Versión ' + (r.version || 1) + "</span></div>" : "") + "</div>";
    var main;
    if (!r) {
      var pre = CL.store.preFor(a.id), n = ["patientName", "phone", "date", "modality", "service"].length + (pre && pre.data ? ["reason", "history", "meds", "allergies", "device", "birthYear"].filter(function (k) { var v = pre.data[k]; return v && (!Array.isArray(v) || v.length); }).length : 0);
      main = '<section class="card inf-create"><div class="card__head"><h2>' + u.icon("file") + "Nuevo informe</h2></div>" +
        "<p>Se creará un borrador con <strong>" + n + " campos precargados</strong> desde la cita" + (pre && pre.data ? " y la preconsulta" : "") + ". Los campos de evaluación médica quedan vacíos para que los completes tú.</p>" +
        (pre && pre.data ? "" : '<p class="hint">Esta cita no tiene preconsulta completada: sólo se precargan los datos administrativos.</p>') +
        '<p class="sim-note">' + u.icon("shield") + "<span>" + NOTE + "</span></p>" +
        '<div class="row-actions"><span></span><button type="button" class="btn" data-act="create">' + u.icon("plus") + "Crear informe con datos precargados</button></div></section>";
    } else if (r.status === "borrador") {
      main = '<section class="card"><div class="card__head"><h2>' + u.icon("edit") + 'Editar informe</h2><span class="inf-save" aria-live="polite" data-save>Guardado ' + u.fmt("time", r.updatedAt) + "</span></div>" +
        '<p class="sim-note">' + u.icon("shield") + "<span>" + NOTE + "</span></p>" +
        '<form class="inf-form" data-form onsubmit="return false">' + form(r) + "</form>" +
        '<div class="row-actions inf-actions"><div class="pill-row"><button type="button" class="btn btn--small btn--ghost" data-act="print">' + u.icon("print") + 'Vista de impresión</button><button type="button" class="btn btn--small btn--ghost" data-act="pdf">' + u.icon("download") + "PDF (borrador)</button></div>" +
        '<div class="pill-row"><button type="button" class="btn btn--small btn--ghost" data-act="save">Guardar borrador</button><button type="button" class="btn btn--small" data-act="review">' + u.icon("eye") + "Enviar a revisión</button></div></div></section>";
    } else {
      var miss = missing(r), val = r.status === "validado";
      main = '<section class="card">' +
        (val ? '<div class="inf-banner inf-banner--ok">' + u.icon("check") + "<div><strong>Informe validado</strong><br>Por " + u.esc(r.validatedBy || DOCTOR) + " el " + stamp(r.validatedAt) + ". Bloqueado para edición: para corregir, crea una nueva versión.</div></div>"
          : '<div class="inf-banner">' + u.icon("eye") + "<div><strong>Revisión del doctor</strong><br>" + (miss.length ? "Faltan " + miss.length + " campo(s) obligatorio(s), resaltados abajo. Vuelve a editar para completarlos." : "Revisa el documento. Si todo está correcto, valídalo.") + "</div></div>") +
        '<div class="inf-preview">' + docHtml(r, { highlight: !val }) + "</div>" +
        '<div class="row-actions inf-actions"><div class="pill-row"><button type="button" class="btn btn--small btn--ghost" data-act="print">' + u.icon("print") + 'Vista de impresión</button><button type="button" class="btn btn--small' + (val ? "" : " btn--ghost") + '" data-act="pdf">' + u.icon("download") + (val ? "Exportar PDF" : "PDF (borrador)") + "</button></div>" +
        '<div class="pill-row">' + (val ? '<button type="button" class="btn btn--small btn--ghost" data-act="newver">' + u.icon("refresh") + "Crear nueva versión</button>"
          : '<button type="button" class="btn btn--small btn--ghost" data-act="edit">' + u.icon("edit") + 'Volver a editar</button><button type="button" class="btn btn--small btn--ok" data-act="validate"' + (miss.length ? ' disabled aria-describedby="inf-miss"' : "") + ">" + u.icon("signature") + "Validar informe</button>") + "</div></div>" +
        (miss.length && !val ? '<p class="hint" id="inf-miss">Para validar completa: ' + miss.map(function (k) { return FIELDS[k].label; }).join(", ") + ".</p>" : "") + "</section>";
    }
    el.innerHTML = top + '<div class="inf-layout"><div class="inf-main">' + main + "</div>" + side(a, r) + "</div>";
    bindReport(el, a);
  }

  function bindReport(el, a) {
    var f = el.querySelector("[data-form]");
    if (f) {
      var onEdit = function (e) {
        var t = e.target, k = t.getAttribute && t.getAttribute("data-f"); if (!k) return;
        var r = rep(a.id); if (!r || r.status !== "borrador") return;
        r.fields[k] = t.value; r.updatedAt = new Date().toISOString(); // estado vivo: un redibujado no pierde texto
        var tg = el.querySelector("[data-tag='" + k + "']");
        if (tg && r.prefill && r.prefill[k] !== undefined) {
          var ed = r.prefill[k] !== t.value;
          tg.classList.toggle("inf-tag--edited", ed);
          tg.innerHTML = u.icon("sparkle") + (ed ? "Precargado · editado" : "Precargado");
        }
        var ind = el.querySelector("[data-save]"); if (ind) ind.textContent = "Guardando…";
        clearTimeout(saveTimer);
        saveTimer = setTimeout(function () { silentPersist(); var i2 = el.querySelector("[data-save]"); if (i2) i2.textContent = "Guardado " + u.fmt("time", new Date().toISOString()); }, 600);
      };
      f.addEventListener("input", onEdit);
      f.addEventListener("change", onEdit);
    }
    u.on(el, "click", "[data-act]", function (e, b) {
      var act = b.getAttribute("data-act"), r = rep(a.id);
      if (act === "create") {
        log(function (s) {
          if ((s.reports || []).some(function (x) { return x.apptId === a.id; })) return;
          var nr = CL.seed.newReport(s, s.appts.filter(function (x) { return x.id === a.id; })[0], "borrador");
          nr.version = 1; nr.prefill = {};
          KEYS.forEach(function (k) { if (FIELDS[k].group !== "doc" && nr.fields[k]) nr.prefill[k] = nr.fields[k]; });
          s.reports = s.reports || []; s.reports.unshift(nr);
        }, "Informe creado (borrador) · " + a.code);
        u.toast("Datos de la cita y la preconsulta cargados. Completa tu evaluación.", { title: "Borrador creado", icon: "file", kind: "ok", sim: false });
        return;
      }
      if (!r) return;
      if (act === "save" || act === "review") {
        clearTimeout(saveTimer);
        log(function () {
          var rr = rep(a.id); rr.updatedAt = new Date().toISOString();
          if (act === "review") { rr.status = "revision"; rr.versions.push({ at: rr.updatedAt, by: DOCTOR, note: "Enviado a revisión (versión " + (rr.version || 1) + ")" }); }
          else rr.versions.push({ at: rr.updatedAt, by: DOCTOR, note: "Borrador guardado" });
        }, (act === "review" ? "Informe enviado a revisión · " : "Borrador de informe guardado · ") + a.code);
        u.toast(act === "review" ? "Revisa el documento completo antes de validarlo." : "Los cambios quedaron guardados en el borrador.", { title: act === "review" ? "Listo para revisión" : "Borrador guardado", icon: "check", kind: "ok", sim: false });
      }
      if (act === "edit") log(function () { var rr = rep(a.id); rr.status = "borrador"; rr.versions.push({ at: new Date().toISOString(), by: DOCTOR, note: "Vuelto a edición" }); }, "Informe vuelto a edición · " + a.code);
      if (act === "print") openPrint(r);
      if (act === "pdf") exportPdf(r);
      if (act === "validate") validate(a);
      if (act === "newver") u.confirm("Crear nueva versión", "El informe validado queda guardado en el historial y se abre un nuevo borrador para corregirlo. Tendrás que validarlo otra vez.", "Crear nueva versión", function () {
        log(function () {
          var rr = rep(a.id), now = new Date().toISOString();
          rr.version = (rr.version || 1) + 1; rr.status = "borrador"; rr.validatedAt = null; rr.validatedBy = null; rr.updatedAt = now;
          rr.versions.push({ at: now, by: DOCTOR, note: "Nueva versión " + rr.version + " creada para corregir; la anterior queda en el historial" });
        }, "Nueva versión de informe · " + a.code);
      });
    });
  }

  function validate(a) {
    var r = rep(a.id), miss = missing(r);
    if (miss.length) { u.toast("Completa: " + miss.map(function (k) { return FIELDS[k].label; }).join(", ") + ".", { title: "No se puede validar todavía", sim: false }); return; }
    u.modal({
      title: "Validar informe " + a.code,
      body: "<p>Al validar, el informe queda bloqueado con fecha y hora. Podrás imprimirlo y exportarlo como versión final.</p>" +
        '<label class="field"><span>Médico que valida</span><input class="input" name="doctor" value="' + DOCTOR + '" required></label>' +
        '<label class="check"><input type="checkbox" name="ok" value="1"><span>Confirmo que revisé y valido este informe.</span></label>' +
        '<p class="hint">Demostración: en producción la validación exige el usuario y la contraseña del doctor.</p>',
      ok: "Validar informe",
      onOk: function (fd) {
        var name = String(fd.get("doctor") || "").trim();
        if (!fd.get("ok") || !name) { u.toast("Marca la casilla de confirmación y escribe el nombre del médico.", { title: "Falta confirmar", sim: false }); return false; }
        log(function () {
          var rr = rep(a.id), now = new Date().toISOString();
          rr.status = "validado"; rr.validatedAt = now; rr.validatedBy = name; rr.updatedAt = now;
          rr.versions.push({ at: now, by: name, note: "Validado (versión " + (rr.version || 1) + ")", snapshot: JSON.parse(JSON.stringify(rr.fields)) });
        }, "Informe validado · " + a.code);
        u.toast("Ya puedes imprimirlo o exportarlo en PDF.", { title: "Informe validado", icon: "check", kind: "ok", sim: false });
      }
    });
  }

  window.addEventListener("hashchange", closePrint);
  function render(el, c) {
    if (c.params.cita) renderReport(el, c, c.params.cita); else renderList(el);
  }

  CL.reports = { buildPdf: buildPdf, docHtml: docHtml, openPrint: openPrint, exportPdf: exportPdf, FIELDS: FIELDS };

  CL.panel.register({
    id: "informes", title: "Informes médicos", icon: "file", group: "Pacientes", order: 40, roles: ["doctor"], render: render,
    restrictedText: "Los informes médicos contienen información clínica: sólo el doctor puede verlos, editarlos y validarlos. La secretaria y el gerente no tienen acceso.",
    count: function (s, r) { return r === "doctor" ? (s.reports || []).filter(function (x) { return x.status !== "validado"; }).length : 0; }
  });
})();
