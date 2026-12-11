/* Panel · Inicio: tablero por rol. Esencial = básico; Profesional = operativo; Integral = integral. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, F = window.CL_PLAN.f;

  function dayAppts(s, ymd) { return s.appts.filter(function (a) { return a.start.slice(0, 10) === ymd; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; }); }
  function inRange(s, from, to) { return s.appts.filter(function (a) { var d = a.start.slice(0, 10); return d >= from && d <= to; }); }
  function count(list, st) { return list.filter(function (a) { return a.status === st; }).length; }
  function weeklySeries(s, st, weeks) {
    var out = [], ws = u.weekStart(u.today());
    for (var i = weeks - 1; i >= 0; i--) { var a = u.addDays(ws, -7 * i), b = u.addDays(a, 6); out.push(inRange(s, a, b).filter(function (x) { return !st || st.indexOf(x.status) > -1; }).length); }
    return out;
  }

  function agendaList(s, list, opts) {
    opts = opts || {};
    if (!list.length) return '<p class="empty">No hay citas.</p>';
    return '<ul class="list">' + list.map(function (a) {
      var p = CL.store.patient(a.patientId), pre = F.preconsulta ? CL.store.preFor(a.id) : null, rep = F.reports ? CL.store.reportFor(a.id) : null;
      var extra = "";
      if (pre && opts.showPre) extra += pre.status === "pendiente" ? '<span class="st st--pendiente">Preconsulta pendiente</span>' : '<span class="st st--ok">Preconsulta lista</span>';
      if (rep && opts.showRep) extra += ui.status(rep.status, rep.status === "validado" ? "Informe validado" : rep.status === "revision" ? "Informe en revisión" : "Informe en borrador");
      return '<li><span class="time">' + u.fmt("time", a.start) + '</span><div class="grow">' + ui.who(p, u.esc(CL.agenda.service(a.service).short) + " · " + u.esc(a.code)) + '</div><div class="pill-row">' + ui.modality(a.modality) + ui.status(a.status) + extra + '</div><button class="btn btn--tiny btn--ghost" data-appt="' + a.id + '">Ver</button></li>';
    }).join("") + "</ul>";
  }

  function render(el, c) {
    var s = c.s, today = u.today(), todays = dayAppts(s, today), active = todays.filter(function (a) { return a.status !== "cancelada"; });
    var ws = u.weekStart(today), week = inRange(s, ws, u.addDays(ws, 6));
    var pendientes = s.appts.filter(function (a) { return a.status === "pendiente"; });
    var next7 = inRange(s, u.addDays(today, 1), u.addDays(today, 7)).filter(function (a) { return CL.agenda.isActive(a); });
    var last30 = inRange(s, u.addDays(today, -30), today);
    var html = "";
    var hello = { doctor: "Buen día, Dr. Landaeta", secretaria: "Buen día", gerente: "Resumen del consultorio" }[c.role];
    html += '<div class="view-intro"><h2 class="greet">' + hello + "<small>" + u.fmt("full", today) + ' · <span class="demo-badge">Datos ficticios</span></small></h2>' +
      (c.isSec ? '<a class="btn btn--small" href="../citas/index.html">' + u.icon("plus") + (F.booking === "auto" ? "Nueva reserva" : "Registrar solicitud") + "</a>" : "") + "</div>";

    if (c.isMgr) {
      var pres = last30.filter(function (a) { return a.modality === "presencial" && a.status !== "cancelada"; }).length, onl = last30.filter(function (a) { return a.modality === "online" && a.status !== "cancelada"; }).length;
      var done = count(last30, "completada"), noshow = count(last30, "inasistencia"), canc = count(last30, "cancelada");
      html += '<div class="kpis">' +
        ui.kpi("Citas últimos 30 días", String(last30.length), "Presenciales " + pres + " · Online " + onl, { icon: "calendar", accent: true, bars: weeklySeries(s, null, 6) }) +
        ui.kpi("Asistencia", Math.round(done / Math.max(1, done + noshow) * 100) + "%", noshow + " inasistencias", { icon: "check" }) +
        ui.kpi("Cancelaciones", String(canc), "en 30 días", { icon: "x" }) +
        (F.crm ? ui.kpi("Contactos registrados", String(s.patients.length), s.patients.filter(function (p) { return p.consent.marketing; }).length + " aceptan contenidos", { icon: "users" }) : ui.kpi("Solicitudes pendientes", String(pendientes.length), "por confirmar", { icon: "inbox" })) +
        "</div>";
      var byCh = {}; last30.forEach(function (a) { byCh[a.channel] = (byCh[a.channel] || 0) + 1; });
      var chs = Object.keys(byCh).sort(function (a, b) { return byCh[b] - byCh[a]; });
      html += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("chart") + 'Citas por canal de origen</h3><span class="demo-badge">Ficticio</span></div>' +
        chs.map(function (k) { return '<div style="display:grid;grid-template-columns:120px 1fr 40px;gap:10px;align-items:center;margin-bottom:10px"><span>' + (ui.CHANNEL[k] || k) + '</span><div class="progress"><i style="width:' + Math.round(byCh[k] / last30.length * 100) + '%"></i></div><strong>' + byCh[k] + "</strong></div>"; }).join("") +
        '<p class="hint">Sin datos clínicos: el gerente ve cifras agregadas.</p></section>' +
        '<section class="card"><div class="card__head"><h3>' + u.icon("layers") + "Accesos</h3></div><div class=\"pill-row\">" +
        '<a class="btn btn--small btn--ghost" href="#/metricas">Métricas</a><a class="btn btn--small btn--ghost" href="#/redes">Redes y contenido</a><a class="btn btn--small btn--ghost" href="#/integraciones">Integraciones</a>' + (F.crm ? '<a class="btn btn--small btn--ghost" href="#/pacientes">Segmentos</a>' : "") + "</div>" +
        '<p class="restricted" style="margin-top:14px">' + u.icon("lock") + "<span>El perfil de gerente no ve motivos de consulta, preconsultas ni informes médicos.</span></p></section></div>";
      el.innerHTML = html; bind(el); return;
    }

    // Secretaria y doctor
    var preDone = F.preconsulta ? active.filter(function (a) { var p = CL.store.preFor(a.id); return p && p.status !== "pendiente"; }).length : 0;
    html += '<div class="kpis">' +
      ui.kpi(c.isDoctor ? "Consultas hoy" : "Citas de hoy", String(active.length), active.filter(function (a) { return a.modality === "online"; }).length + " online · " + active.filter(function (a) { return a.modality === "presencial"; }).length + " presenciales", { icon: "calendar", accent: true, bars: [3, 4, 5, 4, 6, active.length] }) +
      (F.booking === "manual" ? ui.kpi("Solicitudes pendientes", String(pendientes.length), "esperan confirmación manual", { icon: "inbox" }) : ui.kpi("Próximos 7 días", String(next7.length), "reservas confirmadas", { icon: "clock" })) +
      (F.preconsulta ? ui.kpi("Preconsultas de hoy", preDone + "/" + active.length, "completadas por los pacientes", { icon: "clipboard" }) : ui.kpi("Confirmadas esta semana", String(count(week, "confirmada") + count(week, "completada")), "de " + week.length + " citas", { icon: "check" })) +
      (F.dashboard >= 2 ? ui.kpi("Cancelaciones · inasistencias", count(last30, "cancelada") + " · " + count(last30, "inasistencia"), "últimos 30 días", { icon: "alert" }) : ui.kpi("Canceladas esta semana", String(count(week, "cancelada")), "horarios liberados", { icon: "x" })) +
      (F.reports && c.isDoctor ? ui.kpi("Informes por validar", String((s.reports || []).filter(function (r) { return r.status !== "validado"; }).length), "borradores y en revisión", { icon: "file" }) : "") +
      "</div>";

    html += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("calendar") + "Agenda de hoy</h3>" + '<a class="link-btn" href="#/calendario">Ver semana</a></div>' + agendaList(s, todays, { showPre: !!F.preconsulta, showRep: c.isDoctor && F.reports }) + "</section>";
    if (c.isSec && F.booking === "manual") {
      html += '<section class="card"><div class="card__head"><h3>' + u.icon("inbox") + 'Solicitudes por confirmar</h3><a class="link-btn" href="#/citas">Ver todas</a></div>' +
        (pendientes.length ? '<ul class="list">' + pendientes.sort(function (a, b) { return a.createdAt < b.createdAt ? 1 : -1; }).slice(0, 5).map(function (a) {
          return "<li><div class=\"grow\">" + ui.who(CL.store.patient(a.patientId), u.relDay(a.start.slice(0, 10)) + " " + u.fmt("time", a.start) + " · recibida " + u.ago(a.createdAt)) + '</div><button class="btn btn--tiny btn--ok" data-confirm="' + a.id + '">Confirmar</button></li>';
        }).join("") + "</ul>" : '<p class="empty">No hay solicitudes pendientes.</p>') + "</section>";
    } else {
      html += '<section class="card"><div class="card__head"><h3>' + u.icon("clock") + "Próximas consultas</h3></div>" + agendaList(s, next7.slice(0, 6), {}) + "</section>";
    }
    html += "</div>";
    if (F.dashboard >= 2 && c.isSec) {
      var comms = s.comms.slice(0, 6);
      html += '<section class="card"><div class="card__head"><h3>' + u.icon("chat") + 'Actividad de canales</h3><span class="demo-badge">Simulado</span></div><ul class="list">' + comms.map(function (m) {
        var p = CL.store.patient(m.patientId);
        return '<li><span class="mod">' + u.icon(m.channel === "correo" ? "mail" : "chat") + u.cap(m.channel) + '</span><div class="grow"><strong>' + u.esc(m.kind) + "</strong> · " + u.esc(p ? p.name : "") + '</div><small class="meta">' + u.ago(m.at) + "</small></li>";
      }).join("") + "</ul></section>";
    }
    el.innerHTML = html; bind(el);
  }

  function bind(el) {
    u.on(el, "click", "[data-appt]", function (e, b) { ui.apptDialog(b.getAttribute("data-appt")); });
    u.on(el, "click", "[data-confirm]", function (e, b) { try { CL.agenda.confirm(b.getAttribute("data-confirm"), "Secretaria"); } catch (err) { u.toast(CL.agenda.errorText(err), { sim: false }); } });
  }

  CL.panel.register({ id: "inicio", title: "Inicio", icon: "home", group: "General", order: 1, render: render,
    count: function (s, r) { return r === "secretaria" && F.booking === "manual" ? s.appts.filter(function (a) { return a.status === "pendiente"; }).length : 0; } });
})();
