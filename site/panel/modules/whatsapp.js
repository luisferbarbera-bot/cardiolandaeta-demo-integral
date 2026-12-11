/* Panel · WhatsApp Business (todos los planes, con alcance por nivel)
   Esencial: respuestas rápidas, bienvenida, ausencia, etiquetas, enlace wa.me.
   Profesional: + flujo del menú automatizado, estadísticas y conversaciones.
   Integral: + conversaciones del asistente y derivaciones pendientes. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui, PLAN = window.CL_PLAN, L = PLAN.level;
  var WA = "https://wa.me/584147726514";

  // Mismos valores por defecto que whatsapp/whatsapp.js (el simulador lee s.ui si se editan aquí)
  var DEFAULT_REPLIES = [
    { key: "/ubicacion", label: "Ubicación", text: "Estamos en la Clínica Tierra Santa, piso 4, consultorio 413, Av. Fuerzas Armadas, Maturín. (Dirección por confirmar)", link: { href: "https://maps.app.goo.gl/UeBiqmecWUQ52g147", label: "Abrir en Google Maps", external: true } },
    { key: "/horario", label: "Horario", text: "El horario de atención está por confirmar. Escríbenos y te indicamos los días disponibles para tu consulta." },
    { key: "/modalidades", label: "Modalidades", text: "Atendemos consulta presencial en Maturín y consulta online por videollamada (Consulta de Cardiología). Los estudios y procedimientos son presenciales." },
    { key: "/requisitos", label: "Requisitos", text: "Para tu consulta trae tu documento de identidad, informes o estudios previos si los tienes y la lista de medicamentos que tomas. (Lista por confirmar)" },
    { key: "/cita", label: "Pedir cita", text: "Puedes solicitar tu cita en línea: eliges modalidad, fecha y hora preferida, y te confirmamos por este medio.", link: { href: "citas/index.html", label: "Solicitar cita" } },
    { key: "/secretaria", label: "Atención personal", text: "Gracias por escribirnos. Te atiende la secretaria del consultorio; en un momento revisamos tu solicitud." }
  ];
  var DEFAULT_WELCOME = "¡Hola! Gracias por escribir al consultorio del Dr. César Landaeta, cardiólogo electrofisiólogo. Cuéntanos en qué podemos ayudarte: citas, ubicación o modalidades de consulta.\n\nEste chat no atiende emergencias.";
  var DEFAULT_AWAY = "Gracias por escribirnos. En este momento estamos fuera del horario de atención y te responderemos apenas abramos. Si es una emergencia, acude a la emergencia más cercana.";
  var LABELS = [["Nueva solicitud", "#C9A227"], ["Cita confirmada", "#0F7B4F"], ["Pendiente de respuesta", "#BE1829"], ["Teleconsulta", "#586A9F"], ["Seguimiento", "#302968"]];
  var OUT = { cita: "Cita", derivada: "Derivada", informativa: "Informativa", urgencia: "Urgencia" };

  function replies(s) { return (s.ui && s.ui.quickReplies && s.ui.quickReplies.length) ? s.ui.quickReplies : DEFAULT_REPLIES; }

  function quickCard(s, c) {
    var list = replies(s), edit = !c.isDoctor;
    return '<section class="card"><div class="card__head"><h3>' + u.icon("chat") + "Respuestas rápidas</h3>" + (edit ? '<button class="btn btn--tiny btn--ghost" data-qr-add>' + u.icon("plus") + "Añadir</button>" : "") + "</div>" +
      '<p class="hint">Atajos que la secretaria escribe en WhatsApp Business (por ejemplo <span class="code">/ubicacion</span>) para responder en segundos.</p>' +
      '<div class="table-wrap" style="margin-top:12px"><table class="table"><thead><tr><th>Atajo</th><th>Mensaje</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' +
      list.map(function (r, i) {
        return '<tr><td><label class="sr-only" for="qrk' + i + '">Atajo</label><input class="input" id="qrk' + i + '" data-qr-key="' + i + '" value="' + u.esc(r.key) + '"' + (edit ? "" : " readonly") + ' style="min-width:120px"></td>' +
          '<td><label class="sr-only" for="qrt' + i + '">Mensaje</label><textarea class="textarea" id="qrt' + i + '" data-qr-text="' + i + '" rows="2"' + (edit ? "" : " readonly") + ">" + u.esc(r.text) + "</textarea></td>" +
          '<td class="actions">' + (edit ? '<button class="icon-btn" data-qr-del="' + i + '" aria-label="Eliminar ' + u.esc(r.key) + '">' + u.icon("x") + "</button>" : "") + "</td></tr>";
      }).join("") + "</tbody></table></div>" +
      (edit ? '<div class="pill-row" style="margin-top:12px"><button class="btn btn--small" data-qr-save>Guardar respuestas</button><button class="btn btn--small btn--ghost" data-qr-reset>Restaurar ejemplo</button></div>' : "") + "</section>";
  }

  function autoMsgsCard(s, c) {
    var edit = !c.isDoctor, w = (s.ui && s.ui.waWelcome) || DEFAULT_WELCOME, a = (s.ui && s.ui.waAway) || DEFAULT_AWAY;
    return '<section class="card"><div class="card__head"><h3>' + u.icon("bell") + "Mensajes automáticos de WhatsApp Business</h3></div>" +
      '<label class="field"><span>Mensaje de bienvenida</span><textarea class="textarea" data-wa-welcome' + (edit ? "" : " readonly") + ">" + u.esc(w) + "</textarea><small>Se envía solo cuando un paciente escribe por primera vez.</small></label>" +
      '<label class="field" style="margin-top:12px"><span>Mensaje de ausencia</span><textarea class="textarea" data-wa-away' + (edit ? "" : " readonly") + ">" + u.esc(a) + "</textarea><small>Fuera del horario de atención (horario por confirmar).</small></label>" +
      (edit ? '<div class="pill-row" style="margin-top:12px"><button class="btn btn--small" data-wa-msgs-save>Guardar mensajes</button></div>' : "") + "</section>";
  }

  function linkCard() {
    return '<section class="card"><div class="card__head"><h3>' + u.icon("link") + "Enlace directo y etiquetas</h3></div>" +
      '<p>Enlace para la web, Instagram y Google: <a href="' + WA + '" target="_blank" rel="noopener" class="code">wa.me/584147726514</a></p>' +
      '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;margin-top:12px">' + u.qrSvg(WA, 120) + '<p class="hint" style="max-width:32ch">Código QR del enlace de WhatsApp, para la sala de espera o material impreso.</p></div>' +
      '<p class="label" style="margin-top:14px">Etiquetas de conversación</p><div class="legend" style="margin-top:6px">' + LABELS.map(function (l) { return '<span><i style="background:' + l[1] + '"></i>' + l[0] + "</span>"; }).join("") + "</div></section>";
  }

  function flowCard() {
    var steps = ["Paciente escribe", "Menú automático", "1 Servicios · 2 Ubicación · 3 Horarios · 4 Presencial · 5 Online", "6 Agendar cita", "Reserva confirmada", "Recordatorio 24 h y 2 h", "7 Secretaria"];
    return '<section class="card"><div class="card__head"><h3>' + u.icon("settings") + 'Flujo automatizado del menú</h3><span class="st st--info">Reglas · no es IA</span></div>' +
      '<div class="flowline">' + steps.map(function (x, i) { return "<span>" + u.esc(x) + "</span>" + (i < steps.length - 1 ? u.icon("chevron") : ""); }).join("") + "</div>" +
      '<p class="hint" style="margin-top:10px">Responde sólo lo que el consultorio deja configurado. Cualquier opción fuera del menú vuelve al menú o pasa a la secretaria.</p></section>';
  }

  function statsCard(s) {
    var since = new Date(Date.now() - 30 * 864e5).toISOString();
    var wa = s.comms.filter(function (m) { return m.channel === "whatsapp" && m.at >= since; });
    var conf = wa.filter(function (m) { return /Confirmaci/.test(m.kind); }).length, rem = wa.filter(function (m) { return /Recordatorio/.test(m.kind); }).length;
    var booked = s.appts.filter(function (a) { return a.channel === "whatsapp" && a.createdAt >= since; }).length;
    var chats = (s.chats || []).filter(function (c) { return c.channel === "whatsapp"; });
    return '<div class="kpis">' +
      ui.kpi("Mensajes automáticos (30 días)", String(wa.length), "simulados", { icon: "send", accent: true }) +
      ui.kpi("Confirmaciones enviadas", String(conf), "al reservar o confirmar", { icon: "check" }) +
      ui.kpi("Recordatorios enviados", String(rem), "24 h y 2 h antes", { icon: "bell" }) +
      ui.kpi("Citas desde WhatsApp", String(booked), chats.filter(function (c) { return c.handoff; }).length + " derivaciones a la secretaria", { icon: "calendar" }) + "</div>";
  }

  function convCard(s, c) {
    var list = (s.chats || []).filter(function (x) { return x.channel === "whatsapp"; }).slice(0, 8);
    var rows = list.length ? list.map(function (x) {
      var last = x.messages && x.messages[x.messages.length - 1];
      return "<tr><td>" + ui.who({ name: x.patientName || "Paciente (demo)" }, u.ago(x.startedAt)) + "</td><td>" + ui.status(x.outcome === "urgencia" ? "inasistencia" : x.outcome === "cita" ? "confirmada" : x.outcome === "derivada" ? "pendiente" : "completada", OUT[x.outcome] || "Informativa") + "</td>" +
        "<td>" + (c.isMgr ? '<span class="hint">Contenido oculto para gerencia</span>' : u.esc(last ? last.text.slice(0, 90) : "")) + '</td><td class="actions">' + (x.messages && !c.isMgr ? '<button class="btn btn--tiny btn--ghost" data-chat="' + x.id + '">Ver</button>' : "") +
        (L >= 3 && x.handoff && !x.takenBy && !c.isMgr ? '<button class="btn btn--tiny btn--ok" data-take="' + x.id + '">Tomar conversación</button>' : "") + (x.takenBy ? '<span class="st st--ok">Atiende ' + u.esc(x.takenBy) + "</span>" : "") + "</td></tr>";
    }).join("") : '<tr><td colspan="4" class="empty">Aún no hay conversaciones registradas en esta demo. Abre el simulador y escribe como paciente.</td></tr>';
    return '<section class="card"><div class="card__head"><h3>' + u.icon("inbox") + 'Conversaciones recientes</h3><span class="demo-badge">Ficticias</span></div><div class="table-wrap"><table class="table"><thead><tr><th>Contacto</th><th>Resultado</th><th>Último mensaje</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' + rows + "</tbody></table></div></section>";
  }

  function chatDialog(id) {
    var x = (CL.store.get().chats || []).filter(function (c) { return c.id === id; })[0]; if (!x) return;
    u.modal({ title: "Conversación · " + (x.patientName || "Paciente (demo)"), actions: '<button class="btn btn--small" value="cancel">Cerrar</button>',
      body: '<div class="chat">' + (x.messages || []).map(function (m) { return '<div class="bubble bubble--' + (m.from === "user" ? "in" : "out") + '">' + u.esc(m.text) + "<time>" + u.fmt("time", m.at) + "</time></div>"; }).join("") + '</div><p class="hint">Conversación simulada con datos ficticios.</p>' });
  }

  function take(id) {
    CL.store.update(function (s) {
      var x = (s.chats || []).filter(function (c) { return c.id === id; })[0]; if (!x) return;
      x.takenBy = { secretaria: "Secretaria", doctor: "Doctor", gerente: "Gerente" }[CL.store.role()] || "Secretaria";
      x.messages = (x.messages || []).concat([{ from: "bot", text: "Hola, soy la secretaria del consultorio. Ya revisé tu mensaje y te ayudo por aquí. (Simulado)", at: new Date().toISOString() }]);
    }, "Conversación tomada por la secretaria");
    u.toast("La conversación pasa a atención personal; el asistente deja de responder en ese chat.", { title: "Conversación tomada", icon: "handoff", kind: "ok" });
  }

  function render(el, c) {
    var s = c.s;
    var html = '<div class="view-intro"><p>' + (L === 1 ? "WhatsApp Business configurado para que la secretaria responda rápido y ordenado." : L === 2 ? "Menú automático que responde preguntas frecuentes y lleva a la agenda." : "WhatsApp atendido por el asistente administrativo, con paso a la secretaria cuando hace falta.") +
      ' <span class="demo-badge">Simulación</span></p><a class="btn btn--small" href="../whatsapp/index.html">' + u.icon("phone") + "Abrir simulador</a></div>";
    if (L >= 2) html += statsCard(s) + flowCard();
    html += '<div class="cols-2">' + quickCard(s, c) + '<div class="view">' + autoMsgsCard(s, c) + linkCard() + "</div></div>";
    if (L >= 2) html += convCard(s, c);
    el.innerHTML = html;

    u.on(el, "click", "[data-chat]", function (e, b) { chatDialog(b.getAttribute("data-chat")); });
    u.on(el, "click", "[data-take]", function (e, b) { take(b.getAttribute("data-take")); });
    function collect() {
      return u.$$("[data-qr-key]", el).map(function (inp) {
        var i = +inp.getAttribute("data-qr-key"), base = replies(CL.store.get())[i] || {};
        var key = inp.value.trim(); if (key && key[0] !== "/") key = "/" + key;
        return { key: key.replace(/\s+/g, ""), label: base.label || key.slice(1), text: u.$("[data-qr-text='" + i + "']", el).value.trim(), link: base.link };
      }).filter(function (r) { return r.key.length > 1 && r.text; });
    }
    u.on(el, "click", "[data-qr-save]", function () {
      var list = collect();
      CL.store.update(function (st) { st.ui = st.ui || {}; st.ui.quickReplies = list; }, "Respuestas rápidas de WhatsApp actualizadas");
      u.toast(list.length + " respuestas rápidas guardadas. El simulador ya las usa.", { title: "Guardado", icon: "check", kind: "ok", sim: false });
    });
    u.on(el, "click", "[data-qr-add]", function () {
      var list = collect(); list.push({ key: "/nueva", label: "Nueva", text: "Escribe aquí el mensaje." });
      CL.store.update(function (st) { st.ui = st.ui || {}; st.ui.quickReplies = list; });
    });
    u.on(el, "click", "[data-qr-del]", function (e, b) {
      var list = collect(), i = +b.getAttribute("data-qr-del"); list.splice(i, 1);
      CL.store.update(function (st) { st.ui = st.ui || {}; st.ui.quickReplies = list; }, "Respuesta rápida eliminada");
    });
    u.on(el, "click", "[data-qr-reset]", function () { CL.store.update(function (st) { st.ui = st.ui || {}; st.ui.quickReplies = null; }); });
    u.on(el, "click", "[data-wa-msgs-save]", function () {
      var w = u.$("[data-wa-welcome]", el).value.trim(), a = u.$("[data-wa-away]", el).value.trim();
      CL.store.update(function (st) { st.ui = st.ui || {}; st.ui.waWelcome = w || null; st.ui.waAway = a || null; }, "Mensajes automáticos de WhatsApp actualizados");
      u.toast("Bienvenida y ausencia actualizadas.", { title: "Guardado", icon: "check", kind: "ok", sim: false });
    });
  }

  CL.panel.register({ id: "whatsapp", title: "WhatsApp", icon: "chat", group: "Comunicación", order: 40, roles: ["secretaria", "gerente"], render: render,
    restrictedText: "WhatsApp lo gestionan la secretaria y la gerencia.",
    count: function (s) { return L >= 3 ? (s.chats || []).filter(function (c) { return c.channel === "whatsapp" && c.handoff && !c.takenBy; }).length : 0; } });
})();
