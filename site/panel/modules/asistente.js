/* @min:3 — Panel · Asistente administrativo (Plan Integral)
   Conversaciones, derivaciones, base de conocimiento, guardarraíles con probador,
   métricas y nota de arquitectura. Carga el motor ../shared/js/asistente.js si
   la página del panel no lo incluyó. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, ui = CL.panel.ui;
  var OUT = { cita: "Cita", derivada: "Derivada", informativa: "Informativa", urgencia: "Urgencia" };
  var OUT_ST = { cita: "confirmada", derivada: "pendiente", informativa: "completada", urgencia: "inasistencia" };
  var filter = "todas", tester = null, testerLog = [];

  function withEngine(cb) {
    if (CL.assistant) return cb();
    var ex = document.querySelector("script[data-asst-engine]");
    if (!ex) { ex = document.createElement("script"); ex.src = u.url("shared/js/asistente.js"); ex.setAttribute("data-asst-engine", ""); document.head.appendChild(ex); }
    ex.addEventListener("load", function () { cb(); });
  }
  function ensureSeed() {
    var s = CL.store.get();
    if (s.ui && s.ui.chatsSeeded) return;
    withEngine(function () {
      if (CL.store.get().ui && CL.store.get().ui.chatsSeeded) return;
      CL.store.update(function (st) { st.ui = st.ui || {}; st.ui.chatsSeeded = true; st.chats = (st.chats || []).concat(CL.assistant.seedChats(st)); });
    });
  }
  ensureSeed();

  function render(el, c) {
    var s = c.s, chats = s.chats || [];
    if (!(s.ui && s.ui.chatsSeeded)) setTimeout(ensureSeed, 0);
    var ia = chats.filter(function (x) { return x.engine === "ia-simulada"; });
    var by = { cita: 0, derivada: 0, informativa: 0, urgencia: 0 }; ia.forEach(function (x) { by[x.outcome] = (by[x.outcome] || 0) + 1; });
    var pend = ia.filter(function (x) { return x.handoff && !x.takenBy; });
    var resolved = ia.length ? Math.round((by.cita + by.informativa) / ia.length * 100) : 0;
    var list = ia.filter(function (x) { return filter === "todas" || x.outcome === filter; });

    var html = '<div class="view-intro"><p>El asistente atiende en la web y en WhatsApp las 24 horas, sólo para temas administrativos. <span class="demo-badge">Simulación controlada</span></p>' +
      '<a class="btn btn--small" href="../index.html?asistente=1">' + u.icon("bot") + "Probar en la web</a></div>";
    html += '<div class="kpis">' +
      ui.kpi("Conversaciones", String(ia.length), "web y WhatsApp · ficticias", { icon: "chat", accent: true }) +
      ui.kpi("Resueltas sin intervención", resolved + "%", by.cita + " citas · " + by.informativa + " informativas", { icon: "check" }) +
      ui.kpi("Derivaciones pendientes", String(pend.length), "esperan a la secretaria", { icon: "handoff" }) +
      ui.kpi("Avisos de urgencia", String(by.urgencia), "con indicación de acudir a emergencia", { icon: "alert" }) + "</div>";

    if (!c.isMgr && pend.length) html += '<section class="card"><div class="card__head"><h3>' + u.icon("handoff") + "Derivaciones pendientes</h3></div><ul class=\"list\">" + pend.map(function (x) {
      return '<li><div class="grow">' + ui.who({ name: x.patientName || "Visitante (demo)" }, (x.channel === "whatsapp" ? "WhatsApp" : "Web") + " · " + u.ago(x.startedAt)) + "</div>" + ui.status(OUT_ST[x.outcome], OUT[x.outcome]) +
        '<button class="btn btn--tiny btn--ghost" data-chat="' + x.id + '">Ver</button><button class="btn btn--tiny btn--ok" data-take="' + x.id + '">Tomar conversación</button></li>';
    }).join("") + "</ul></section>";

    html += '<section class="card"><div class="card__head"><h3>' + u.icon("inbox") + 'Conversaciones registradas</h3><div class="chips" role="group" aria-label="Filtrar por resultado">' +
      ["todas", "cita", "informativa", "derivada", "urgencia"].map(function (k) { return '<button class="chip" data-f="' + k + '" aria-pressed="' + (filter === k) + '">' + (k === "todas" ? "Todas" : OUT[k]) + ' <span class="n">' + (k === "todas" ? ia.length : by[k] || 0) + "</span></button>"; }).join("") + "</div></div>" +
      '<div class="table-wrap"><table class="table"><thead><tr><th>Contacto</th><th>Canal</th><th>Resultado</th><th>Inicio</th><th><span class="sr-only">Acciones</span></th></tr></thead><tbody>' +
      (list.length ? list.map(function (x) {
        return "<tr><td>" + ui.who({ name: x.patientName || "Visitante (demo)" }, x.handoff ? (x.takenBy ? "Atendida por " + u.esc(x.takenBy) : "Requiere persona") : "Atendida por el asistente") + "</td><td>" + (x.channel === "whatsapp" ? "WhatsApp" : "Web") + "</td><td>" + ui.status(OUT_ST[x.outcome] || "completada", OUT[x.outcome] || "Informativa") + "</td><td>" + u.ago(x.startedAt) + '</td><td class="actions">' + (c.isMgr ? '<span class="hint">Sin acceso al contenido</span>' : '<button class="btn btn--tiny btn--ghost" data-chat="' + x.id + '">Ver</button>') + "</td></tr>";
      }).join("") : '<tr><td colspan="5" class="empty">No hay conversaciones con ese resultado.</td></tr>') + "</tbody></table></div>" +
      (c.isMgr ? '<p class="restricted" style="margin-top:12px">' + u.icon("lock") + "<span>Gerencia ve resultados agregados, no el contenido de las conversaciones.</span></p>" : "") + "</section>";

    var K = CL.assistant ? CL.assistant.knowledge : null;
    html += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("file") + "Base de conocimiento oficial</h3></div>" +
      (K ? '<div class="table-wrap"><table class="table"><thead><tr><th>Dato</th><th>Valor que usa el asistente</th><th>Estado</th></tr></thead><tbody>' + Object.keys(K).map(function (k) {
        var v = K[k], val = Array.isArray(v.value) ? v.value.length + " servicios autorizados" : v.value;
        return "<tr><td><strong>" + u.cap(k) + "</strong></td><td>" + u.esc(val) + "</td><td>" + ui.status(/^confirmado$/.test(v.status) ? "ok" : "pendiente", u.cap(v.status)) + "</td></tr>";
      }).join("") + "</tbody></table></div>" : '<p class="hint">Cargando…</p>') +
      '<p class="hint" style="margin-top:10px">Lo marcado «por confirmar» se valida con el doctor antes de la puesta en marcha.</p></section>';

    html += '<section class="card"><div class="card__head"><h3>' + u.icon("shield") + "Guardarraíles</h3></div><p class=\"label\">El asistente NO:</p><ul style=\"padding-left:20px;display:grid;gap:4px;margin:8px 0 14px\">" +
      ["Diagnostica enfermedades", "Interpreta síntomas, estudios ni resultados", "Recomienda tratamientos", "Indica o ajusta medicamentos", "Sustituye al doctor ni toma decisiones clínicas", "Pide antecedentes médicos por chat"].map(function (t) { return "<li>" + t + "</li>"; }).join("") +
      "</ul><p class=\"hint\">Ante síntomas de alarma indica acudir a la emergencia más cercana y avisa al equipo.</p>" +
      '<form data-tester style="display:grid;gap:8px;margin-top:14px"><label class="field"><span>Probador</span><input class="input" data-tester-in placeholder="Ej.: ¿qué pastilla me tomo para la tensión?" maxlength="200"></label>' +
      '<div class="pill-row"><button class="btn btn--small" type="submit">Probar respuesta</button>' +
      ['Tengo dolor fuerte en el pecho', '¿Cuánto cuesta la consulta?', '¿Qué significa mi resultado del holter?'].map(function (q) { return '<button type="button" class="chip" data-q="' + u.esc(q) + '">' + u.esc(q) + "</button>"; }).join("") + "</div></form>" +
      '<div class="chat" data-tester-log style="margin-top:12px" aria-live="polite">' + testerLog.map(function (m) { return '<div class="bubble bubble--' + (m.from === "user" ? "out" : "in") + '">' + u.esc(m.text) + "</div>"; }).join("") + "</div>" +
      '<p class="hint">El probador no guarda conversaciones ni crea citas en el panel.</p></section></div>';

    html += '<section class="card"><div class="card__head"><h3>' + u.icon("layers") + "Cómo funcionaría en producción</h3></div>" +
      '<div class="flowline"><span>Paciente (web o WhatsApp)</span>' + u.icon("chevron") + "<span>Modelo de IA con instrucciones de sistema</span>" + u.icon("chevron") + "<span>Herramientas: disponibilidad, reservar, reprogramar, cancelar, derivar</span>" + u.icon("chevron") + "<span>Agenda del consultorio</span>" + u.icon("chevron") + "<span>Revisión humana de derivaciones</span></div>" +
      '<ul style="padding-left:20px;display:grid;gap:4px;margin-top:12px;font-size:.9375rem"><li>Instrucciones de sistema y base de conocimiento validadas por el doctor.</li><li>Sin acceso a historias clínicas ni datos clínicos; sólo datos administrativos de la cita.</li><li>Registro de conversaciones y revisión periódica por el equipo.</li><li>Esta demo usa respuestas controladas por reglas: no se conecta a ningún proveedor de IA.</li></ul></section>';

    el.innerHTML = html;

    u.on(el, "click", "[data-f]", function (e, b) { filter = b.getAttribute("data-f"); c.rerender(); });
    u.on(el, "click", "[data-chat]", function (e, b) { open(b.getAttribute("data-chat")); });
    u.on(el, "click", "[data-take]", function (e, b) { take(b.getAttribute("data-take")); });
    u.on(el, "click", "[data-q]", function (e, b) { ask(el, b.getAttribute("data-q")); });
    var f = u.$("[data-tester]", el);
    f.addEventListener("submit", function (e) { e.preventDefault(); var i = u.$("[data-tester-in]", el); ask(el, i.value); i.value = ""; });
    if (!K) withEngine(function () { c.rerender(); });
  }

  function ask(el, q) {
    q = String(q || "").trim(); if (!q) return;
    withEngine(function () {
      if (!tester) tester = CL.assistant.create({ channel: "probador", persist: false, delay: 0 });
      tester.state.step = null; tester.state.draft = {};
      tester.send(q).then(function (r) {
        testerLog = [{ from: "user", text: q }].concat(r.messages.map(function (m) { return { from: "bot", text: m.text.replace(/\*/g, "") }; }));
        var box = u.$("[data-tester-log]", el);
        if (box) box.innerHTML = testerLog.map(function (m) { return '<div class="bubble bubble--' + (m.from === "user" ? "out" : "in") + '">' + u.esc(m.text) + "</div>"; }).join("");
      });
    });
  }

  function open(id) {
    var x = (CL.store.get().chats || []).filter(function (c) { return c.id === id; })[0]; if (!x) return;
    u.modal({ title: "Conversación · " + (x.patientName || "Visitante (demo)"), actions: '<button class="btn btn--small" value="cancel">Cerrar</button>',
      body: '<div class="pill-row">' + ui.status(OUT_ST[x.outcome] || "completada", OUT[x.outcome] || "Informativa") + '<span class="mod">' + (x.channel === "whatsapp" ? "WhatsApp" : "Web") + '</span><span class="demo-badge">Ficticia</span></div><div class="chat">' +
        (x.messages || []).map(function (m) { return '<div class="bubble bubble--' + (m.from === "user" ? "in" : "out") + '">' + u.esc(String(m.text).replace(/\*/g, "")) + "<time>" + u.fmt("time", m.at) + "</time></div>"; }).join("") + "</div>" });
  }

  function take(id) {
    CL.store.update(function (s) {
      var x = (s.chats || []).filter(function (c) { return c.id === id; })[0]; if (!x) return;
      x.takenBy = "Secretaria";
      x.messages = (x.messages || []).concat([{ from: "bot", text: "Hola, soy la secretaria del consultorio. Ya revisé tu mensaje y te ayudo por aquí. (Simulado)", at: new Date().toISOString() }]);
    }, "Derivación del asistente tomada por la secretaria");
    u.toast("El asistente deja de responder en esa conversación.", { title: "Conversación tomada", icon: "handoff", kind: "ok" });
  }

  CL.panel.register({ id: "asistente", title: "Asistente IA", icon: "bot", group: "Comunicación", order: 41, roles: ["secretaria", "gerente"], render: render,
    restrictedText: "Las conversaciones del asistente las gestiona la secretaria; gerencia ve resultados agregados.",
    count: function (s, r) { return r === "secretaria" ? (s.chats || []).filter(function (x) { return x.engine === "ia-simulada" && x.handoff && !x.takenBy; }).length : 0; } });
})();
