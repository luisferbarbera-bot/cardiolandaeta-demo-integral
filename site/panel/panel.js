/* ==========================================================================
   CL.panel · shell del panel administrativo (DEMO)
   - Cada módulo vive en panel/modules/<id>.js y se registra con CL.panel.register().
   - El build sólo copia los módulos del plan; además cada módulo declara roles.
   - ROLES SIMULADOS: el selector "Ver como" sólo cambia la vista. En producción
     cada persona tendría su usuario y los permisos se aplicarían en el servidor.
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL, u = CL.u, PLAN = root.CL_PLAN, F = PLAN.f;
  var mods = [];
  var current = null;
  var pendingRender = false;

  var ROLE_INFO = {
    doctor: { name: "Doctor", note: "Agenda, pacientes del día" + (F.preconsulta ? ", preconsultas" : "") + (F.reports ? " e informes médicos" : "") + "." },
    secretaria: { name: "Secretaria", note: "Solicitudes, agenda, confirmaciones y comunicación con pacientes" + (F.preconsulta ? "; ve el estado de las preconsultas, no su contenido clínico" : "") + "." },
    gerente: { name: "Gerente", note: "Indicadores agregados, canales, contenido y configuración. Sin acceso a datos clínicos." }
  };

  function register(m) { mods.push(m); mods.sort(function (a, b) { return (a.order || 50) - (b.order || 50); }); }
  function allowed(m, role) { return !m.roles || m.roles.indexOf(role) > -1; }
  function role() { return CL.store.role(); }
  function ctx() {
    var r = role();
    return {
      role: r, plan: PLAN, f: F, s: CL.store.get(), u: u,
      go: function (id) { location.hash = "#/" + id; },
      rerender: function () { draw(); },
      isDoctor: r === "doctor", isSec: r === "secretaria", isMgr: r === "gerente",
      params: params()
    };
  }
  function params() {
    var h = location.hash.replace(/^#\/?/, ""), q = h.split("?")[1] || "", o = {};
    q.split("&").forEach(function (kv) { if (kv) { var p = kv.split("="); o[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || ""); } });
    return o;
  }
  function routeId() { return (location.hash.replace(/^#\/?/, "").split("?")[0] || "inicio"); }

  function nav() {
    var r = role(), groups = {}, order = [];
    mods.filter(function (m) { return allowed(m, r) && !m.hidden; }).forEach(function (m) {
      var g = m.group || "General"; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(m);
    });
    var s = CL.store.get();
    u.$(".app__nav").innerHTML = order.map(function (g) {
      return '<p class="app__nav-title">' + u.esc(g) + "</p>" + groups[g].map(function (m) {
        var n = m.count ? m.count(s, r) : 0;
        return '<a href="#/' + m.id + '"' + (current && current.id === m.id ? ' aria-current="page"' : "") + ">" + u.icon(m.icon || "grid") + "<span>" + u.esc(m.title) + "</span>" + (n ? '<span class="count" aria-label="' + n + ' pendientes">' + n + "</span>" : "") + "</a>";
      }).join("");
    }).join("");
    u.$$(".role-switch [data-role]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-role") === r)); });
    u.$(".app__role-note").textContent = "Viendo como " + ROLE_INFO[r].name + ": " + ROLE_INFO[r].note + " Rol simulado" + (F.roles === 1 ? " (acceso básico)." : ".");
    var unread = s.notifs.filter(function (n) { return !n.read && (n.role === r || n.role === "all"); }).length;
    var bell = u.$("[data-notifs]");
    bell.innerHTML = u.icon("bell") + (unread ? '<span class="dot">' + unread + "</span>" : "");
    bell.setAttribute("aria-label", "Notificaciones" + (unread ? " (" + unread + " sin leer)" : ""));
  }

  function draw() {
    var id = routeId(), r = role();
    var m = mods.filter(function (x) { return x.id === id; })[0];
    var main = u.$("#contenido");
    if (!m) { m = mods.filter(function (x) { return x.id === "inicio"; })[0]; }
    current = m;
    nav();
    u.$("#view-title").innerHTML = u.icon(m.icon || "grid") + u.esc(typeof m.titleFor === "function" ? m.titleFor(r) : m.title);
    document.title = m.title + " · Panel Cardiolandaeta · Demo " + PLAN.name;
    if (!allowed(m, r)) {
      main.innerHTML = '<div class="card"><div class="restricted">' + u.icon("lock") + "<div><strong>Esta sección no está disponible para el rol " + ROLE_INFO[r].name + ".</strong><br>" +
        u.esc(m.restrictedText || "Cada perfil ve sólo lo que necesita para su trabajo.") + "</div></div></div>";
      return;
    }
    // Contenedor nuevo en cada render: los listeners del render anterior desaparecen con él.
    var view = document.createElement("div"); view.className = "view view--" + m.id;
    main.innerHTML = ""; main.appendChild(view);
    try { m.render(view, ctx()); }
    catch (e) { console.error(e); main.innerHTML = '<div class="card"><p class="err">No se pudo mostrar esta sección de la demo.</p></div>'; }
  }

  function typing() {
    var a = document.activeElement;
    return a && u.$("#contenido").contains(a) && /input|textarea|select/i.test(a.tagName) && a.type !== "checkbox" && a.type !== "radio";
  }

  function notifsDrawer(open) {
    var d = u.$("#notifs"), r = role(), s = CL.store.get();
    if (!open) { d.classList.remove("is-open"); setTimeout(function () { d.hidden = true; }, 300); return; }
    var list = s.notifs.filter(function (n) { return n.role === r || n.role === "all"; });
    d.querySelector(".drawer__body").innerHTML = (list.length ? list.map(function (n) {
      return '<div class="notif' + (n.read ? "" : " is-unread") + '"><strong>' + u.esc(n.text) + "</strong><small>" + u.ago(n.at) + (n.link ? ' · <a href="#/' + u.esc(n.link) + '" data-close-notifs>Ver</a>' : "") + "</small></div>";
    }).join("") : '<p class="empty">Sin notificaciones para este rol.</p>') + '<p class="sim-note" style="margin-top:14px">' + u.icon("bell") + "<span>Avisos simulados del sistema. En producción también pueden llegar por correo o WhatsApp al equipo.</span></p>";
    d.hidden = false; requestAnimationFrame(function () { d.classList.add("is-open"); });
    d.querySelector(".drawer__head button").focus();
    CL.store.update(function (st) { st.notifs.forEach(function (n) { if (n.role === r || n.role === "all") n.read = true; }); });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var qr = u.qs("rol");
    if (qr && ROLE_INFO[qr]) CL.store.setRole(qr);
    if (qr) { try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) { /* file:// en algunos navegadores */ } }
    draw();
    root.addEventListener("hashchange", function () { draw(); u.$("#contenido").focus({ preventScroll: true }); root.scrollTo(0, 0); });
    u.on(document, "click", "[data-role]", function (e, b) { CL.store.setRole(b.getAttribute("data-role")); draw(); });
    u.on(document, "click", "[data-notifs]", function () { notifsDrawer(true); });
    u.on(document, "click", "[data-close-notifs]", function () { notifsDrawer(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !u.$("#notifs").hidden) notifsDrawer(false); });
    CL.store.on(function (s, ev) {
      if (typing()) { if (!pendingRender) { pendingRender = true; document.activeElement.addEventListener("blur", function once() { pendingRender = false; draw(); }, { once: true }); } return; }
      if (u.$("dialog[open]")) { nav(); return; }
      draw();
    });
    // Recordatorios automáticos: se procesan los que vencen mientras la demo está abierta
    if (F.reminders === "auto") setInterval(function () { CL.agenda.runReminders(Date.now()); }, 30000);
  });

  /* ---------- Piezas reutilizables por los módulos ---------- */
  var STATUS = { pendiente: "Pendiente", confirmada: "Confirmada", cancelada: "Cancelada", completada: "Atendida", inasistencia: "Inasistencia" };
  var CHANNEL = { web: "Web", whatsapp: "WhatsApp", instagram: "Instagram", google: "Google", telefono: "Teléfono", referido: "Referido", asistente: "Asistente IA" };
  function status(st, label) { return '<span class="st st--' + st + '">' + u.esc(label || STATUS[st] || u.cap(st)) + "</span>"; }
  function modality(m) { return '<span class="mod' + (m === "online" ? " mod--online" : "") + '">' + u.icon(m === "online" ? "video" : "pin") + (m === "online" ? "Online" : "Presencial") + "</span>"; }
  function who(p, sub) { return '<div class="who"><span class="avatar" aria-hidden="true">' + u.initials(p && p.name) + "</span><div><strong>" + u.esc(p ? p.name : "—") + "</strong><small>" + (sub != null ? sub : u.esc(p ? p.phone : "")) + "</small></div></div>"; }
  function kpi(label, value, sub, opts) {
    opts = opts || {};
    return '<div class="kpi' + (opts.accent ? " kpi--accent" : "") + '"><p class="kpi__label">' + (opts.icon ? u.icon(opts.icon) : "") + u.esc(label) + '</p><p class="kpi__value">' + u.esc(value) + "</p>" + (sub ? '<p class="kpi__sub">' + sub + "</p>" : "") +
      (opts.bars ? '<div class="bars" aria-hidden="true">' + opts.bars.map(function (v, i) { var mx = Math.max.apply(null, opts.bars) || 1; return '<i style="height:' + Math.max(8, v / mx * 100) + '%"' + (i === opts.bars.length - 1 ? ' class="is-hi"' : "") + "></i>"; }).join("") + "</div>" : "") + "</div>";
  }

  /** Selector de nuevo horario (reprogramar). cb(slotId) */
  function pickSlot(appt, cb) {
    var day = u.today(), mod = appt ? appt.modality : "presencial";
    var body = '<div class="field"><span>Modalidad</span><div class="seg" role="group">' +
      ["presencial", "online"].map(function (m) { return '<button type="button" data-pm="' + m + '" aria-pressed="' + (m === mod) + '">' + u.cap(m) + "</button>"; }).join("") + '</div></div><div class="days" data-days></div><div class="slots" data-slots role="radiogroup" aria-label="Horarios"></div><p class="hint">Horarios de ejemplo. Los ocupados, bloqueados o ya pasados no se pueden elegir.</p>';
    var chosen = null;
    u.modal({ title: appt ? "Reprogramar " + appt.code : "Elegir horario", body: body, ok: "Guardar nuevo horario", cls: "modal--wide",
      onOpen: function (d) {
        function days() {
          d.querySelector("[data-days]").innerHTML = CL.agenda.nextDays(10, mod).map(function (x) {
            return '<button type="button" class="day-btn" data-pd="' + x.date + '" aria-pressed="' + (x.date === day) + '"' + (x.free ? "" : " disabled") + "><small>" + u.fmt("wd", x.date).replace(".", "") + "</small><strong>" + u.asDate(x.date).getUTCDate() + "</strong><em>" + x.free + " libres</em></button>";
          }).join("");
        }
        function slots() {
          var list = CL.agenda.slots(day, mod);
          d.querySelector("[data-slots]").innerHTML = list.length ? list.map(function (s) {
            return '<button type="button" class="slot" role="radio" aria-checked="' + (s.id === chosen) + '" data-ps="' + s.id + '"' + (s.available ? "" : " disabled") + ">" + u.fmt("time", s.start) + (s.available ? "" : "<small>" + s.reason + "</small>") + "</button>";
          }).join("") : '<p class="empty">Sin horarios ese día.</p>';
        }
        var first = CL.agenda.nextDays(10, mod).filter(function (x) { return x.free; })[0]; if (first) day = first.date;
        days(); slots();
        d.addEventListener("click", function (e) {
          var t = e.target.closest("button"); if (!t) return;
          if (t.hasAttribute("data-pm")) { mod = t.getAttribute("data-pm"); chosen = null; u.$$("[data-pm]", d).forEach(function (b) { b.setAttribute("aria-pressed", String(b === t)); }); var f = CL.agenda.nextDays(10, mod).filter(function (x) { return x.free; })[0]; if (f) day = f.date; days(); slots(); }
          if (t.hasAttribute("data-pd")) { day = t.getAttribute("data-pd"); chosen = null; days(); slots(); }
          if (t.hasAttribute("data-ps")) { chosen = t.getAttribute("data-ps"); slots(); }
        });
      },
      onOk: function () {
        if (!chosen) { u.toast("Elige un horario disponible.", { title: "Falta el horario", sim: false }); return false; }
        try { cb(chosen); } catch (e) { u.toast(CL.agenda.errorText(e), { title: "No se pudo reprogramar", sim: false }); return false; }
      }
    });
  }

  /** Ficha de una cita con acciones según plan y rol. */
  function apptDialog(id) {
    var a = CL.store.appt(id); if (!a) return;
    var p = CL.store.patient(a.patientId), r = role(), svc = CL.agenda.service(a.service);
    var pre = F.preconsulta ? CL.store.preFor(a.id) : null;
    var body = '<div class="pill-row">' + status(a.status) + modality(a.modality) + '<span class="code">' + a.code + "</span>" + '<span class="mod">' + u.icon("chat") + (CHANNEL[a.channel] || a.channel) + "</span></div>" +
      '<dl class="kv"><dt>Paciente</dt><dd>' + u.esc(p.name) + " <span class=\"demo-badge\">ficticio</span></dd><dt>Teléfono</dt><dd>" + u.esc(p.phone) + "</dd>" +
      "<dt>Fecha</dt><dd>" + u.fmt("full", a.start) + "</dd><dt>Hora</dt><dd>" + u.fmt("time", a.start) + " – " + u.fmt("time", a.end) + " (hora de Venezuela)</dd>" +
      "<dt>Servicio</dt><dd>" + u.esc(svc.name) + "</dd>" + (a.reason ? "<dt>Motivo general</dt><dd>" + u.esc(a.reason) + "</dd>" : "") +
      (pre ? "<dt>Preconsulta</dt><dd>" + status(pre.status === "pendiente" ? "pendiente" : "enviada", pre.status === "pendiente" ? "Pendiente" : pre.status === "revisada" ? "Revisada" : "Completada") + "</dd>" : "") +
      (a.tele ? "<dt>Videollamada</dt><dd><span class=\"code\">" + u.esc(a.tele.link) + "</span> <small class=\"hint\">(enlace ficticio)</small></dd>" : "") +
      "</dl>" +
      (a.reminders && a.reminders.length ? "<div><p class=\"label\">Recordatorios automáticos</p><div class=\"pill-row\">" + a.reminders.map(function (rm) { return status(rm.status, rm.label + " · " + (rm.status === "enviado" ? "enviado" : rm.status === "omitido" ? "omitido" : "programado")); }).join("") + "</div></div>" : "") +
      '<div><p class="label">Historial</p><ol class="timeline-s">' + a.history.slice().reverse().map(function (h) { return "<li>" + u.esc(h.action) + "<small>" + u.esc(h.by) + " · " + u.fmt("short", h.at) + " " + u.fmt("time", h.at) + "</small></li>"; }).join("") + "</ol></div>";
    var acts = [];
    if (r !== "gerente") {
      if (a.status === "pendiente") acts.push('<button class="btn btn--small btn--ok" value="confirm">Confirmar</button>');
      if (CL.agenda.isActive(a)) acts.push('<button class="btn btn--small btn--ghost" value="move">Reprogramar</button>', '<button class="btn btn--small btn--ghost" value="cancel-appt">Cancelar cita</button>');
      if (a.status === "confirmada" && F.reminders !== "auto") acts.push('<button class="btn btn--small btn--ghost" value="remind">Enviar recordatorio</button>');
      if (a.status === "confirmada" && new Date(a.start).getTime() < Date.now() + 36e5) acts.push('<button class="btn btn--small btn--ghost" value="done">Marcar atendida</button>', '<button class="btn btn--small btn--ghost" value="noshow">Inasistencia</button>');
    }
    u.modal({ title: "Cita " + a.code, body: body, actions: acts.join("") + '<button class="btn btn--small" value="cancel-dialog">Cerrar</button>',
      onClose: function (v) { act(v, a); } });
  }
  function act(v, a) {
    var by = { secretaria: "Secretaria", doctor: "Doctor", gerente: "Gerente" }[role()];
    try {
      if (v === "confirm") CL.agenda.confirm(a.id, by);
      if (v === "move") pickSlot(a, function (sid) { CL.agenda.reschedule(a.id, sid, by); });
      if (v === "cancel-appt") u.confirm("Cancelar la cita " + a.code, "El horario quedará libre y el paciente recibirá un aviso (simulado).", "Cancelar cita", function () { CL.agenda.cancel(a.id, by); });
      if (v === "remind") CL.agenda.manualReminder(a.id, by);
      if (v === "done") CL.agenda.attendance(a.id, "completada", by);
      if (v === "noshow") CL.agenda.attendance(a.id, "inasistencia", by);
    } catch (e) { u.toast(CL.agenda.errorText(e), { title: "No se pudo completar", sim: false }); }
  }

  CL.panel = {
    register: register, route: draw, role: role, mods: function () { return mods; },
    ui: { status: status, modality: modality, who: who, kpi: kpi, pickSlot: pickSlot, apptDialog: apptDialog, act: act, STATUS: STATUS, CHANNEL: CHANNEL }
  };
})(window);
