/* Panel · Calendario semanal. Esencial: vista básica. Profesional/Integral: + bloqueo de horarios desde el calendario. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, F = window.CL_PLAN.f;
  var view = { week: null };

  function render(el, c) {
    var s = c.s, cfg = s.config;
    if (!view.week) view.week = u.weekStart(u.today());
    var days = [0, 1, 2, 3, 4, 5].map(function (i) { return u.addDays(view.week, i); }).filter(function (d) { return cfg.weekdays.indexOf(u.dow(d)) > -1; });
    var start = Math.min(u.toMin(cfg.hours.presencial.start), u.toMin(cfg.hours.online.start)), end = Math.max(u.toMin(cfg.hours.presencial.end), u.toMin(cfg.hours.online.end));
    var rows = [];
    for (var t = start; t < end; t += cfg.durationMin) rows.push(u.pad(Math.floor(t / 60)) + ":" + u.pad(t % 60));
    var today = u.today(), canBlock = F.booking === "auto" && !c.isMgr;
    var grid = '<div class="cal" style="--days:' + days.length + '" role="grid" aria-label="Agenda semanal"><div class="cal__h" aria-hidden="true"></div>' +
      days.map(function (d) { return '<div class="cal__h' + (d === today ? " is-today" : "") + '" role="columnheader">' + u.fmt("short", d) + "</div>"; }).join("");
    rows.forEach(function (hm) {
      grid += '<div class="cal__t" role="rowheader">' + u.fmt("time", u.iso(today, hm)).replace(":00", "") + "</div>";
      days.forEach(function (d) {
        var isoS = u.iso(d, hm), isoE = u.iso(d, u.addMin(hm, cfg.durationMin));
        var evs = s.appts.filter(function (a) { return a.start >= isoS && a.start < isoE; });
        var blk = (cfg.blocks || []).filter(function (b) { return b.date === d && u.toMin(b.start) <= u.toMin(hm) && u.toMin(b.end) > u.toMin(hm); })[0];
        var inP = u.toMin(hm) >= u.toMin(cfg.hours.presencial.start) && u.toMin(hm) < u.toMin(cfg.hours.presencial.end);
        var inO = u.toMin(hm) >= u.toMin(cfg.hours.online.start) && u.toMin(hm) < u.toMin(cfg.hours.online.end);
        var cls = blk ? " is-block" : (!inP && !inO ? " is-off" : "");
        grid += '<div class="cal__c' + cls + '" role="gridcell"' + (blk ? ' title="' + u.esc(blk.reason) + '"' : "") + ">" +
          evs.map(function (a) {
            var p = CL.store.patient(a.patientId);
            return '<button type="button" class="ev ev--' + (a.status === "confirmada" && a.modality === "online" ? "online" : a.status) + (a.fresh ? " is-fresh" : "") + '" data-open="' + a.id + '"><strong>' + u.esc(c.isMgr ? "Cita " + a.code : p.name.split(" ").slice(0, 2).join(" ")) + "</strong>" + u.fmt("time", a.start) + " · " + (a.modality === "online" ? "Online" : "Presencial") + "</button>";
          }).join("") +
          (blk && blk.start === hm ? '<small class="meta">' + u.icon("lock") + " " + u.esc(blk.reason) + (canBlock ? ' <button class="link-btn" data-unblock="' + blk.id + '">Quitar</button>' : "") + "</small>" : "") +
          (!evs.length && !blk && canBlock && (inP || inO) && isoS > new Date().toISOString() ? '<button class="link-btn cal__blk" data-block="' + d + "|" + hm + '" aria-label="Bloquear ' + u.esc(u.fmt("short", d)) + " " + hm + '">Bloquear</button>' : "") + "</div>";
      });
    });
    grid += "</div>";
    var wk = s.appts.filter(function (a) { var d = a.start.slice(0, 10); return d >= view.week && d <= u.addDays(view.week, 6); });
    el.innerHTML = '<div class="toolbar"><div class="week-nav"><button class="icon-btn" data-wk="-1" aria-label="Semana anterior">' + u.icon("chevron-left") + "</button><strong>Semana del " + u.fmt("dm", view.week) + '</strong><button class="icon-btn" data-wk="1" aria-label="Semana siguiente">' + u.icon("chevron") + '</button><button class="btn btn--tiny btn--ghost" data-wk="0">Hoy</button></div>' +
      '<div class="legend"><span><i style="background:#302968"></i>Confirmada</span><span><i style="background:#C9A227"></i>Pendiente</span><span><i style="background:#586A9F"></i>Online</span><span><i style="background:#2F4A99"></i>Atendida</span><span><i style="background:#A3A8BF"></i>Cancelada</span>' + (F.booking === "auto" ? '<span><i style="background:repeating-linear-gradient(135deg,#F4F5F9 0 4px,#ECEEF4 4px 8px)"></i>Bloqueado</span>' : "") + "</div>" +
      '<span class="demo-badge">' + wk.filter(function (a) { return CL.agenda.isActive(a); }).length + " citas activas · ficticias</span></div>" + grid +
      '<p class="hint">Horarios de ejemplo: presencial ' + cfg.hours.presencial.start + "–" + cfg.hours.presencial.end + ", online " + cfg.hours.online.start + "–" + cfg.hours.online.end + ", citas de " + cfg.durationMin + " min, zona America/Caracas. " + (F.booking === "auto" ? "Pulsa «Bloquear» para reservar un espacio (procedimiento, congreso…)." : "") + "</p>" +
      '<p class="sim-note">' + u.icon("link") + "<span>Preparado para Google Calendar: cada cita confirmada se reflejaría en el calendario del consultorio. En la demo no se conecta ninguna cuenta.</span></p>";

    u.on(el, "click", "[data-wk]", function (e, b) { var n = +b.getAttribute("data-wk"); view.week = n ? u.addDays(view.week, 7 * n) : u.weekStart(u.today()); c.rerender(); });
    u.on(el, "click", "[data-open]", function (e, b) { ui.apptDialog(b.getAttribute("data-open")); });
    u.on(el, "click", "[data-block]", function (e, b) {
      var p = b.getAttribute("data-block").split("|");
      u.modal({ title: "Bloquear horario", body: '<p>' + u.fmt("full", p[0]) + " desde las " + p[1] + '.</p><label class="field"><span>Hasta</span><select class="select" name="end">' + [1, 2, 3, 4].map(function (n) { return '<option value="' + u.addMin(p[1], n * cfg.durationMin) + '">' + u.addMin(p[1], n * cfg.durationMin) + "</option>"; }).join("") + '</select></label><label class="field"><span>Motivo (interno)</span><input class="input" name="reason" value="Procedimiento programado"></label>',
        ok: "Bloquear", onOk: function (fd) {
          CL.store.update(function (st) { st.config.blocks.push({ id: u.uid("blk"), date: p[0], start: p[1], end: fd.get("end"), reason: String(fd.get("reason") || "Bloqueado") }); }, "Horario bloqueado " + p[0] + " " + p[1]);
          u.toast("Ese espacio ya no aparece disponible para reservas.", { title: "Horario bloqueado", sim: false });
        } });
    });
    u.on(el, "click", "[data-unblock]", function (e, b) { var id = b.getAttribute("data-unblock"); CL.store.update(function (st) { st.config.blocks = st.config.blocks.filter(function (x) { return x.id !== id; }); }, "Bloqueo eliminado"); });
  }

  CL.panel.register({ id: "calendario", title: "Calendario", icon: "calendar", group: "Agenda", order: 11, render: render, roles: ["secretaria", "doctor", "gerente"] });
})();
