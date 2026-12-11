/* Panel · Configuración de agenda (horarios, duración, cancelación, recordatorios). Profesional e Integral.
   @min:2 */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, F = window.CL_PLAN.f;
  var DAYS = [[1, "Lun"], [2, "Mar"], [3, "Mié"], [4, "Jue"], [5, "Vie"], [6, "Sáb"]];

  function render(el, c) {
    var cfg = c.s.config;
    el.innerHTML = '<div class="view-intro"><p>Reglas de la agenda automática. Los valores son <strong>de ejemplo</strong>: los horarios reales los define el doctor.</p><span class="demo-badge">Configuración de demo</span></div>' +
      '<form class="card" data-cfg style="display:grid;gap:18px">' +
      '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label">Días de consulta</legend><div class="chips">' + DAYS.map(function (d) { return '<label class="chip"><input type="checkbox" name="wd" value="' + d[0] + '"' + (cfg.weekdays.indexOf(d[0]) > -1 ? " checked" : "") + "> " + d[1] + "</label>"; }).join("") + "</div></fieldset>" +
      '<div class="grid-2"><label class="field"><span>Presencial: desde</span><input class="input" type="time" name="ps" value="' + cfg.hours.presencial.start + '" step="1800"></label><label class="field"><span>Presencial: hasta</span><input class="input" type="time" name="pe" value="' + cfg.hours.presencial.end + '" step="1800"></label>' +
      '<label class="field"><span>Online: desde</span><input class="input" type="time" name="os" value="' + cfg.hours.online.start + '" step="1800"></label><label class="field"><span>Online: hasta</span><input class="input" type="time" name="oe" value="' + cfg.hours.online.end + '" step="1800"></label></div>' +
      '<div class="grid-2"><label class="field"><span>Duración de cada cita</span><select class="select" name="dur">' + [20, 30, 40, 45, 60].map(function (m) { return '<option value="' + m + '"' + (m === cfg.durationMin ? " selected" : "") + ">" + m + " minutos</option>"; }).join("") + '</select></label>' +
      '<label class="field"><span>El paciente puede cancelar en línea hasta</span><select class="select" name="ch">' + [2, 6, 12, 24, 48].map(function (h) { return '<option value="' + h + '"' + (h === cfg.cancelHours ? " selected" : "") + ">" + h + " horas antes</option>"; }).join("") + "</select></label></div>" +
      '<fieldset class="field" style="border:0;padding:0;margin:0"><legend class="label">Recordatorios automáticos</legend><div class="chips">' + [[48, "48 horas antes"], [24, "24 horas antes"], [2, "2 horas antes"]].map(function (r) { return '<label class="chip"><input type="checkbox" name="rem" value="' + r[0] + '"' + (cfg.reminders.some(function (x) { return x.h === r[0]; }) ? " checked" : "") + "> " + r[1] + "</label>"; }).join("") + "</div></fieldset>" +
      '<p class="hint">Zona horaria fija: America/Caracas (UTC−4). Los cambios aplican a las nuevas reservas.</p>' +
      '<div class="row-actions"><span></span><button class="btn" type="submit">Guardar configuración</button></div></form>';
    u.$("[data-cfg]", el).addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, wd = u.$$("[name=wd]:checked", f).map(function (i) { return +i.value; });
      if (!wd.length) { u.toast("Elige al menos un día.", { sim: false }); return; }
      if (f.ps.value >= f.pe.value || f.os.value >= f.oe.value) { u.toast("La hora de inicio debe ser anterior a la de fin.", { sim: false }); return; }
      CL.store.update(function (s) {
        s.config.weekdays = wd; s.config.durationMin = +f.dur.value; s.config.cancelHours = +f.ch.value;
        s.config.hours = { presencial: { start: f.ps.value, end: f.pe.value }, online: { start: f.os.value, end: f.oe.value } };
        s.config.reminders = u.$$("[name=rem]:checked", f).map(function (i) { return { h: +i.value, label: i.value + " horas antes" }; });
      }, "Configuración de agenda actualizada");
      u.toast("La agenda pública ya muestra los nuevos horarios.", { title: "Configuración guardada", sim: false });
    });
  }

  CL.panel.register({ id: "configuracion", title: "Configuración", icon: "settings", group: "Gestión", order: 90, render: render, roles: ["secretaria", "gerente"] });
})();
