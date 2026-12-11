/* Panel · Métricas (sólo gerente). Cifras agregadas, sin datos clínicos.
   Citas: calculadas de los datos ficticios de la demo. Alcance, visitas y clics: simulados y rotulados. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, PLAN = window.CL_PLAN, F = PLAN.f, LV = PLAN.level;
  var SIM = '<span class="demo-badge">Datos simulados</span>';
  var DEMO = '<span class="demo-badge">Citas de la demo</span>';

  function last30(s) { var a = u.addDays(u.today(), -30), b = u.today(); return s.appts.filter(function (x) { var d = x.start.slice(0, 10); return d >= a && d <= b; }); }
  function group(list, key) { var o = {}; list.forEach(function (x) { o[x[key]] = (o[x[key]] || 0) + 1; }); return o; }

  /* Barras horizontales accesibles: figura con texto alternativo + tabla de datos */
  function hbars(title, rows, labelFn) {
    var max = Math.max.apply(null, rows.map(function (r) { return r[1]; }).concat([1]));
    return '<figure class="mbars" role="img" aria-label="' + u.esc(title + ": " + rows.map(function (r) { return labelFn(r[0]) + " " + r[1]; }).join(", ")) + '">' +
      rows.map(function (r) { return '<div><span>' + u.esc(labelFn(r[0])) + '</span><div class="progress"><i style="width:' + Math.round(r[1] / max * 100) + '%"></i></div><b>' + r[1] + "</b></div>"; }).join("") + "</figure>";
  }
  function table(caption, head, rows) {
    return '<details class="mdata"><summary>Ver datos en tabla</summary><div class="table-wrap"><table class="table"><caption class="sr-only">' + u.esc(caption) + "</caption><thead><tr>" + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + r.map(function (c) { return "<td>" + u.esc(c) + "</td>"; }).join("") + "</tr>"; }).join("") + "</tbody></table></div></details>";
  }

  function data(s) {
    var L = last30(s), st = group(L, "status"), ch = group(L, "channel"), R = u.rng(9100 + LV);
    var solicitudes = L.length, confirmed = L.filter(function (a) { return a.status !== "pendiente" && a.status !== "cancelada"; }).length;
    var clicks = Math.round(solicitudes * (3 + R())), visits = Math.round(clicks * (5.5 + R() * 2));
    var reach = Math.round((4200 + R() * 1500) * LV), inter = Math.round(reach * 0.065);
    return { L: L, st: st, ch: ch, solicitudes: solicitudes, confirmed: confirmed, clicks: clicks, visits: visits, reach: reach, inter: inter };
  }

  function render(el, c) {
    var s = c.s, d = data(s), ui = CL.panel.ui, h = "";
    var stRows = Object.keys(ui.STATUS).map(function (k) { return [k, d.st[k] || 0]; });
    var chRows = Object.keys(d.ch).sort(function (a, b) { return d.ch[b] - d.ch[a]; }).map(function (k) { return [k, d.ch[k]]; });
    var chName = function (k) { return ui.CHANNEL[k] || k; };
    h += '<div class="view-intro"><p>Últimos 30 días · cifras agregadas para la gerencia. Las citas provienen de la demo; el alcance, las visitas y los clics son simulados.</p>' +
      '<button type="button" class="btn btn--small btn--ghost" data-csv>' + u.icon("download") + "Descargar reporte (CSV de demo)</button></div>";
    h += '<div class="kpis">' + ui.kpi("Citas (30 días)", String(d.L.length), "todas las modalidades", { icon: "calendar", accent: true }) +
      ui.kpi("Inasistencias", String(d.st.inasistencia || 0), "de " + ((d.st.completada || 0) + (d.st.inasistencia || 0)) + " citas pasadas", { icon: "alert" }) +
      ui.kpi("Alcance en redes", d.reach.toLocaleString("es-VE"), "simulado", { icon: "eye" }) +
      ui.kpi("Interacciones", d.inter.toLocaleString("es-VE"), "simulado", { icon: "heart" }) + "</div>";
    h += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("chart") + "Citas por estado</h3>" + DEMO + "</div>" + hbars("Citas por estado", stRows, function (k) { return ui.STATUS[k]; }) + table("Citas por estado", ["Estado", "Citas"], stRows.map(function (r) { return [ui.STATUS[r[0]], String(r[1])]; })) + "</section>" +
      '<section class="card"><div class="card__head"><h3>' + u.icon("chat") + (LV >= 2 ? "Solicitudes de cita por canal" : "Citas por canal de origen") + "</h3>" + DEMO + "</div>" + hbars("Citas por canal", chRows, chName) + table("Citas por canal", ["Canal", "Citas"], chRows.map(function (r) { return [chName(r[0]), String(r[1])]; })) + "</section></div>";

    if (LV >= 2) {
      var steps = [["Visitas a la web", d.visits, true], ["Clics a cita o WhatsApp", d.clicks, true], ["Solicitudes de cita", d.solicitudes, false], ["Citas confirmadas", d.confirmed, false]];
      var sent = 0; s.appts.forEach(function (a) { (a.reminders || []).forEach(function (r) { if (r.status === "enviado") sent++; }); });
      h += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("filter") + "Embudo de conversión</h3>" + '<span class="demo-badge">Visitas y clics simulados</span></div>' +
        '<ol class="funnel" aria-label="Embudo de conversión de 30 días">' + steps.map(function (x, i) { return '<li style="--w:' + Math.max(18, Math.round(x[1] / steps[0][1] * 100)) + '%"><span>' + x[0] + (x[2] ? " (simulado)" : "") + "</span><b>" + x[1].toLocaleString("es-VE") + "</b>" + (i ? '<small>' + Math.round(x[1] / steps[i - 1][1] * 100) + "% del paso anterior</small>" : "") + "</li>"; }).join("") + "</ol></section>" +
        '<section class="card"><div class="card__head"><h3>' + u.icon("bell") + "Recordatorios automáticos</h3>" + DEMO + "</div>" +
        '<dl class="kv"><dt>Recordatorios enviados</dt><dd>' + sent + '</dd><dt>Inasistencias (30 días)</dt><dd>' + (d.st.inasistencia || 0) + "</dd><dt>Cancelaciones (30 días)</dt><dd>" + (d.st.cancelada || 0) + "</dd></dl>" +
        '<p class="sim-note">' + u.icon("chart") + "<span>Comparación ilustrativa: el efecto real de los recordatorios en las inasistencias se medirá con los datos del consultorio. Aquí no se proyecta ni se garantiza un resultado.</span></p></section></div>";
    }

    if (LV >= 3) {
      var chats = s.chats || [], handoffs = chats.filter(function (x) { return x.handoff || x.derivado || x.status === "derivado"; }).length;
      var tele = s.appts.filter(function (a) { return a.modality === "online" && CL.agenda.isActive(a); }).length;
      var reps = s.reports || [], val = reps.filter(function (r) { return r.status === "validado"; }).length;
      var week = u.addDays(u.today(), -7), logs = s.log.filter(function (l) { return l.at.slice(0, 10) >= week; }).length;
      h += '<section class="card"><div class="card__head"><h3>' + u.icon("grid") + "Panel integral</h3>" + DEMO + '</div><div class="kpis">' +
        ui.kpi("Conversaciones del asistente", String(chats.length), "en esta demo", { icon: "bot" }) +
        ui.kpi("Derivaciones a una persona", String(handoffs), "desde el asistente", { icon: "handoff" }) +
        ui.kpi("Teleconsultas activas", String(tele), "pendientes o confirmadas", { icon: "video" }) +
        ui.kpi("Informes emitidos", val + " / " + reps.length, "validados / total (sólo conteo)", { icon: "file" }) +
        ui.kpi("Actividad administrativa", String(logs), "acciones en 7 días", { icon: "clipboard" }) +
        '</div><p class="restricted" style="margin-top:14px">' + u.icon("lock") + "<span>La gerencia ve sólo conteos: no accede al contenido de conversaciones, preconsultas ni informes médicos.</span></p></section>";
    }
    el.innerHTML = h;
    u.on(el, "click", "[data-csv]", function () { csv(s, d); });
  }

  function csv(s, d) {
    var ui = CL.panel.ui, rows = [["Reporte de demostración Cardiolandaeta (datos ficticios)", PLAN.name], ["Generado", u.today()], [], ["Métrica", "Valor", "Origen"]];
    Object.keys(ui.STATUS).forEach(function (k) { rows.push(["Citas " + ui.STATUS[k], d.st[k] || 0, "demo"]); });
    Object.keys(d.ch).forEach(function (k) { rows.push(["Citas canal " + (ui.CHANNEL[k] || k), d.ch[k], "demo"]); });
    rows.push(["Alcance en redes", d.reach, "simulado"], ["Interacciones", d.inter, "simulado"]);
    if (LV >= 2) rows.push(["Visitas web", d.visits, "simulado"], ["Clics a cita/WhatsApp", d.clicks, "simulado"], ["Solicitudes", d.solicitudes, "demo"], ["Confirmadas", d.confirmed, "demo"]);
    var text = "﻿" + rows.map(function (r) { return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(";"); }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
    a.download = "cardiolandaeta-demo-" + PLAN.id + "-metricas.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    CL.store.update(function () {}, "Reporte CSV de demostración descargado");
    u.toast("Archivo CSV con datos ficticios.", { title: "Reporte descargado", icon: "download", kind: "ok", sim: false });
  }

  CL.panel.register({ id: "metricas", title: "Métricas", icon: "chart", group: "Gestión", order: 70, roles: ["gerente"], render: render,
    restrictedText: "Las métricas agregadas son de la gerencia. Cambia a «Gerente» para verlas." });
})();
