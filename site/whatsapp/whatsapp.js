/* ==========================================================================
   Simulador de WhatsApp Business (DEMO). Nada sale del navegador.
   Comportamiento por plan (CL_PLAN.f.whatsapp):
   - basic (Esencial): bienvenida automática + respuestas rápidas que envía una
     PERSONA (la secretaria). Sin menú automático ni IA.
   - auto (Profesional): menú numerado basado en reglas; reserva dentro del chat,
     confirmación y ejemplo de recordatorio. No es IA.
   - ai (Integral): motor CL.assistant (simulación controlada) con canal "whatsapp".
   Las conversaciones se guardan en s.chats para que el panel las muestre.
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL, u = CL.u, PLAN = root.CL_PLAN, MODE = PLAN.f.whatsapp;

  /* Respuestas rápidas por defecto (las mismas que muestra el panel si no se editaron) */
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

  function ui() { var s = CL.store.get(); return s.ui || {}; }
  function replies() { return (ui().quickReplies && ui().quickReplies.length) ? ui().quickReplies : DEFAULT_REPLIES; }

  var body, suggest, tools, statusEl, chat, engine, rules;

  /* ---------- Registro de la conversación para el panel ---------- */
  function newChat() {
    return { id: u.uid("chat"), channel: "whatsapp", engine: MODE === "basic" ? "manual" : "reglas", startedAt: new Date().toISOString(), messages: [], outcome: "informativa", handoff: false, takenBy: null, patientName: "Paciente (demo)" };
  }
  function record(from, text) {
    if (MODE === "ai") return; // el motor del asistente guarda su propia conversación
    chat.messages.push({ from: from, text: text, at: new Date().toISOString() });
    CL.store.update(function (s) {
      s.chats = s.chats || [];
      var rec = s.chats.filter(function (c) { return c.id === chat.id; })[0];
      if (!rec) { rec = {}; s.chats.unshift(rec); }
      for (var k in chat) rec[k] = k === "messages" ? chat.messages.slice(-60) : chat[k];
      if (s.chats.length > 60) s.chats.length = 60;
    });
  }
  function outcome(o) { var r = { informativa: 0, derivada: 1, cita: 2, urgencia: 3 }; if (r[o] > r[chat.outcome]) chat.outcome = o; }

  /* ---------- Render ---------- */
  function rich(t) { return u.esc(t).replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>"); }
  function hm() { return u.fmt("time", new Date()); }
  function scroll() { body.scrollTop = body.scrollHeight; }
  function disableOldChips() { u.$$(".wa-chips", body).forEach(function (c) { c.setAttribute("aria-disabled", "true"); u.$$("button", c).forEach(function (b) { b.disabled = true; }); }); }

  function add(dir, text, opt) {
    opt = opt || {};
    var w = document.createElement("div");
    w.className = "wa-msg wa-msg--" + dir + (opt.kind ? " wa-msg--" + opt.kind : "");
    var h = opt.tag ? '<span class="wa-tag">' + u.esc(opt.tag) + "</span>" : "";
    h += '<div class="wa-bubble">' + rich(text);
    if (opt.link) {
      var href = opt.link.external ? opt.link.href : u.url(opt.link.href);
      h += '<a class="wa-link" href="' + u.esc(href) + '"' + (opt.link.external ? ' target="_blank" rel="noopener"' : "") + ">" + u.icon(opt.link.external ? "pin" : "link") + u.esc(opt.link.label) + "</a>";
    }
    h += '<span class="wa-meta">' + hm() + (dir === "out" ? '<span class="tk" aria-label="Leído">✓✓</span>' : "") + "</span></div>";
    if (opt.slots && opt.slots.length) h += '<div class="wa-chips wa-chips--slots" role="group" aria-label="Horarios">' + opt.slots.map(chipBtn).join("") + "</div>";
    if (opt.chips && opt.chips.length) h += '<div class="wa-chips" role="group" aria-label="Opciones">' + opt.chips.map(chipBtn).join("") + "</div>";
    w.innerHTML = h;
    body.appendChild(w); scroll();
    return w;
  }
  function chipBtn(c) { c = typeof c === "string" ? { label: c, value: c } : c; return '<button type="button" class="wa-chip" data-v="' + u.esc(c.value) + '" data-l="' + u.esc(c.label) + '">' + u.esc(c.label) + "</button>"; }

  function typing(ms, then) {
    var t = document.createElement("div"); t.className = "wa-typing"; t.setAttribute("aria-label", "Escribiendo"); t.innerHTML = "<i></i><i></i><i></i>";
    body.appendChild(t); scroll(); statusEl.textContent = "escribiendo…";
    setTimeout(function () { t.remove(); statusEl.textContent = "Cuenta de empresa"; then(); }, ms);
  }

  /* El paciente envía (value = lo que procesa el bot, label = lo que se ve) */
  function patientSays(value, label) {
    disableOldChips();
    add("out", label || value);
    record("user", label || value);
    if (MODE === "basic") return basicIn(value);
    if (MODE === "auto") return rules.handle(value);
    return aiIn(value);
  }

  /* ---------- Esencial: atención humana con respuestas rápidas ---------- */
  var greeted = false, away = false;
  function basicIn(text) {
    if (!greeted) {
      greeted = true;
      typing(700, function () { var t = ui().waWelcome || DEFAULT_WELCOME; add("in", t, { tag: "Mensaje de bienvenida automático" }); record("bot", t); });
    } else if (away) {
      typing(500, function () { var t = ui().waAway || DEFAULT_AWAY; add("in", t, { tag: "Mensaje de ausencia automático" }); record("bot", t); });
    }
    highlightSuggested(text);
  }
  function highlightSuggested(text) {
    var n = u.norm(text), key = null;
    if (/donde|ubicac|direccion|llegar/.test(n)) key = "/ubicacion";
    else if (/horario|hora|dias/.test(n)) key = "/horario";
    else if (/online|virtual|presencial|modalidad/.test(n)) key = "/modalidades";
    else if (/llevar|requisito|documento/.test(n)) key = "/requisitos";
    else if (/cita|agendar|consulta|turno/.test(n)) key = "/cita";
    u.$$(".wa-qr", tools).forEach(function (b) { b.classList.toggle("is-suggested", b.getAttribute("data-key") === key); });
    if (/dolor|pecho|aire|desmay|emergencia|urgen/.test(n)) u.toast("La secretaria debe indicar acudir a la emergencia más cercana.", { title: "Mensaje con posible urgencia", icon: "alert", sim: false });
  }
  function sendQuick(key) {
    var r = replies().filter(function (x) { return x.key === key; })[0]; if (!r) return;
    disableOldChips();
    if (key === "/secretaria") { chat.handoff = true; outcome("derivada"); }
    add("in", r.text, { tag: "Respuesta rápida " + r.key + " · enviada por la secretaria", link: r.link });
    record("bot", r.text);
    u.$$(".wa-qr", tools).forEach(function (b) { b.classList.remove("is-suggested"); });
  }
  function basicTools() {
    tools.innerHTML = "<h2>Respuestas rápidas de la secretaria</h2><p class=\"hint\">Pulsa un atajo para responder como lo haría la secretaria desde WhatsApp Business.</p><div class=\"qr-grid\">" +
      replies().map(function (r) { return '<button type="button" class="wa-qr" data-key="' + u.esc(r.key) + '"><strong>' + u.esc(r.key) + "</strong><small>" + u.esc(r.label || "") + "</small></button>"; }).join("") +
      '</div><label class="check"><input type="checkbox" data-away> <span>Simular fuera de horario (mensaje de ausencia automático)</span></label>';
    u.on(tools, "click", ".wa-qr", function (e, b) { sendQuick(b.getAttribute("data-key")); });
    u.$("[data-away]", tools).addEventListener("change", function (e) { away = e.target.checked; });
  }

  /* ---------- Profesional: menú guiado con reglas ---------- */
  function Rules() {
    var step = null, d = {}, started = false, awaitingReminder = null;
    var TAG = "Respuesta automática";
    var MENU_CHIPS = [
      { label: "1 · Servicios", value: "1" }, { label: "2 · Ubicación", value: "2" }, { label: "3 · Horarios", value: "3" },
      { label: "4 · Consulta presencial", value: "4" }, { label: "5 · Consulta online", value: "5" }, { label: "6 · Agendar cita", value: "6" },
      { label: "7 · Hablar con la secretaria", value: "7" }
    ];
    var BACK = [{ label: "Ver menú", value: "0" }, { label: "Agendar cita", value: "6" }];
    function say(text, opt) { opt = opt || {}; opt.tag = opt.tag || TAG; typing(600, function () { add("in", text, opt); record("bot", text); }); }
    function menu(prefix) { step = null; d = {}; say((prefix ? prefix + "\n\n" : "") + "Escribe el número de una opción:\n1 Servicios\n2 Ubicación\n3 Horarios\n4 Consulta presencial\n5 Consulta online\n6 Agendar cita\n7 Hablar con la secretaria\n0 Volver a este menú", { chips: MENU_CHIPS }); }
    function days(mod) {
      return CL.agenda.nextDays(10, mod).filter(function (x) { return x.free; }).slice(0, 6).map(function (x) { return { label: u.relDay(x.date) + " · " + x.free + " libres", value: x.date }; });
    }
    function slots(date, mod) { return CL.agenda.slots(date, mod).filter(function (s) { return s.available; }).slice(0, 8).map(function (s) { return { label: u.fmt("time", s.start), value: s.id }; }); }
    function handle(v) {
      var n = u.norm(v).trim();
      if (/dolor (de|en el) pecho|falta de aire|desmay|emergencia|urgen/.test(n)) { step = null; outcome("urgencia"); return say("Este chat no atiende emergencias. Si tienes dolor de pecho, falta de aire o un desmayo, acude de inmediato a la emergencia más cercana.", { kind: "urgent" }); }
      if (awaitingReminder && (n === "1" || n === "2")) {
        var a = awaitingReminder; awaitingReminder = null;
        if (n === "1") { CL.store.update(function () { var x = CL.store.appt(a.id); x.history.push({ at: new Date().toISOString(), by: "Paciente (WhatsApp)", action: "Asistencia confirmada por recordatorio" }); }); return say("¡Gracias! Confirmaste tu asistencia a la cita " + a.code + "."); }
        step = "human"; return handoffMsg("Para reprogramar, te comunico con la secretaria.");
      }
      if (!started || n === "0" || /^(menu|hola|buenas?|buenos dias|buenas tardes)/.test(n) && !step) { started = true; return menu("¡Hola! Soy el asistente automático del consultorio del Dr. César Landaeta. Este chat no atiende emergencias."); }
      if (step && step.indexOf("b_") === 0) return book(v, n);
      switch (n.replace(/[^0-9a-z]/g, "")) {
        case "1": return say("Servicios del consultorio:\n• Consulta de Cardiología (presencial y online)\n• Consulta de arritmias\n• Programación de marcapasos, desfibrilador o resincronizador\n• Ecocardiograma Doppler\n• Holter de 24 y 48 horas\n• MAPA arterial de 24 horas\n• Test de esfuerzo\n• Test de inclinación\n• Estudio electrofisiológico y ablación\n• Implante de dispositivos de estimulación cardíaca", { chips: BACK });
        case "2": return say("Clínica Tierra Santa, piso 4, consultorio 413, Av. Fuerzas Armadas, Maturín. (Dirección por confirmar)", { chips: BACK, link: { href: "https://maps.app.goo.gl/UeBiqmecWUQ52g147", label: "Abrir en Google Maps", external: true } });
        case "3":
          var c = CL.store.get().config;
          return say("Horarios de ejemplo para esta demo (el horario oficial está por confirmar):\n• Presencial: lunes a viernes, " + c.hours.presencial.start + " a " + c.hours.presencial.end + "\n• Online: lunes a viernes, " + c.hours.online.start + " a " + c.hours.online.end, { chips: BACK });
        case "4": return say("Consulta presencial en la Clínica Tierra Santa, Maturín. Trae tu documento de identidad, estudios previos y la lista de medicamentos que tomas. (Requisitos por confirmar)", { chips: BACK });
        case "5": return say("Consulta online por videollamada para la Consulta de Cardiología. Al reservar recibes las instrucciones y el enlace. Los estudios son presenciales.", { chips: BACK });
        case "6": step = "b_how"; return say("¿Cómo prefieres agendar?", { chips: [{ label: "Elegir horario aquí", value: "aqui" }, { label: "Abrir la agenda en línea", value: "web" }] });
        case "7": return handoffMsg("Te comunico con la secretaria. Te responderá por este chat en horario de atención.");
      }
      return menu("No entendí tu mensaje. Este es un menú automático: responde con el número de una opción.");
    }
    function handoffMsg(t) {
      chat.handoff = true; outcome("derivada");
      CL.store.update(function () { CL.store.notify({ role: "secretaria", kind: "handoff", link: "whatsapp", text: "WhatsApp: un paciente pidió hablar con la secretaria" }); }, "WhatsApp: derivación a la secretaria", "whatsapp");
      step = null; return say(t);
    }
    function book(v, n) {
      if (n === "0") return menu();
      switch (step) {
        case "b_how":
          if (/web|agenda|linea/.test(n)) { step = null; return say("Abre la agenda, elige fecha y hora y tu cita queda confirmada al instante.", { link: { href: "citas/index.html", label: "Abrir agenda en línea" }, chips: BACK }); }
          step = "b_mod"; return say("¿Qué modalidad prefieres?\n1 Presencial\n2 Online", { chips: [{ label: "1 · Presencial", value: "1" }, { label: "2 · Online", value: "2" }] });
        case "b_mod":
          if (n === "2" || /online/.test(n)) { d.mod = "online"; d.service = "cardio"; step = "b_day"; return say("La consulta online es para la Consulta de Cardiología. Elige el día:", { chips: days("online") }); }
          if (n === "1" || /presencial/.test(n)) { d.mod = "presencial"; step = "b_svc"; return say("¿Para qué servicio?", { chips: CL.agenda.services("presencial").map(function (s) { return { label: s.short, value: s.id }; }) }); }
          return say("Responde 1 (Presencial) o 2 (Online).", { chips: [{ label: "1 · Presencial", value: "1" }, { label: "2 · Online", value: "2" }] });
        case "b_svc":
          var svc = CL.agenda.services("presencial").filter(function (s) { return s.id === v; })[0];
          if (!svc) return say("Elige un servicio de la lista.", { chips: CL.agenda.services("presencial").map(function (s) { return { label: s.short, value: s.id }; }) });
          d.service = svc.id; step = "b_day"; return say("Elige el día:", { chips: days("presencial") });
        case "b_day":
          if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return say("Elige uno de los días de la lista.", { chips: days(d.mod) });
          d.date = v; step = "b_slot"; return say(u.fmt("long", v) + ". Horarios disponibles:", { slots: slots(v, d.mod) });
        case "b_slot":
          var ok = CL.agenda.slots(d.date, d.mod).filter(function (s) { return s.id === v && s.available; })[0];
          if (!ok) return say("Ese horario ya no está disponible. Elige otro:", { slots: slots(d.date, d.mod) });
          d.slot = v; step = "b_name"; return say("Escribe el nombre y apellido del paciente. (En la demo, un nombre ficticio)");
        case "b_name":
          if (v.trim().length < 3 || /\d/.test(v)) return say("Escribe un nombre válido.");
          d.name = v.trim().slice(0, 60); step = "b_phone"; return say("¿A qué teléfono enviamos la confirmación? (Ficticio)");
        case "b_phone":
          var ph = v.replace(/\D/g, "");
          if (ph.length < 10) return say("Escribe un teléfono válido, por ejemplo 0414 555 1234.");
          d.phone = ph;
          try {
            var a = CL.agenda.book({ slotId: d.slot, service: d.service, patient: { name: d.name, phone: d.phone, demo: true }, channel: "whatsapp", by: "WhatsApp automatizado" });
            CL.store.update(function (s) { s.ui = s.ui || {}; s.ui.lastCode = a.code; });
            chat.patientName = d.name; outcome("cita"); step = null; d = {}; lastAppt = a;
            say(CL.notify.templates.confirmed(a), { tag: "Confirmación automática", chips: [{ label: "Ver ejemplo de recordatorio", value: "__reminder" }] });
            if (PLAN.f.preconsulta) setTimeout(function () { add("in", "Para ganar tiempo el día de tu consulta, completa la preconsulta desde tu celular.", { tag: TAG, link: { href: "preconsulta/index.html?cita=" + encodeURIComponent(a.code), label: "Completar preconsulta" } }); }, 900);
            return;
          } catch (e) {
            step = e.code === "SLOT_TAKEN" ? "b_slot" : null;
            return say(CL.agenda.errorText(e), step ? { slots: slots(d.date, d.mod) } : { chips: BACK });
          }
      }
    }
    var lastAppt = null;
    function reminder(a) {
      a = a || lastAppt || CL.store.appt(ui().lastCode || "");
      if (!a) { u.toast("Primero reserva una cita en el chat.", { title: "Sin cita reciente", sim: false }); return; }
      awaitingReminder = a;
      say(CL.notify.templates.reminder(a), { tag: "Recordatorio automático · 24 h antes (ejemplo)", chips: [{ label: "1 · Confirmo asistencia", value: "1" }, { label: "2 · Reprogramar", value: "2" }] });
    }
    return { handle: function (v) { if (v === "__reminder") return reminder(); return handle(v); }, reminder: reminder, reset: function () { step = null; d = {}; started = false; awaitingReminder = null; } };
  }
  function autoTools() {
    tools.innerHTML = "<h2>Controles del presentador</h2><div class=\"wa-aside__actions\">" +
      '<button type="button" class="btn btn--small btn--ghost" data-reminder>' + u.icon("bell") + "Simular recordatorio de la última cita</button></div>" +
      '<p class="hint">El recordatorio usa la plantilla real del sistema: se programa 24 h y 2 h antes de cada cita confirmada.</p>';
    u.$("[data-reminder]", tools).addEventListener("click", function () { rules.reminder(); });
  }

  /* ---------- Integral: asistente administrativo ---------- */
  function aiIn(text) {
    statusEl.textContent = "escribiendo…";
    var t = document.createElement("div"); t.className = "wa-typing"; t.innerHTML = "<i></i><i></i><i></i>"; body.appendChild(t); scroll();
    engine.send(text).then(function (r) {
      t.remove(); statusEl.textContent = "Cuenta de empresa";
      r.messages.forEach(function (m) { add("in", m.text, { tag: "Asistente administrativo (simulación)", chips: m.chips, slots: m.slots, link: m.link, kind: m.kind === "urgent" ? "urgent" : m.kind === "guard" ? "guard" : "" }); });
    });
  }
  function aiTools() {
    var tries = [["Pregunta médica", "¿Qué medicamento me tomo para la tensión?"], ["Síntoma de alarma", "Tengo dolor fuerte en el pecho"], ["Reservar online", "Quiero agendar una cita online"], ["Reprogramar", "Quiero reprogramar mi cita"]];
    tools.innerHTML = "<h2>Pruebas para la reunión</h2><div class=\"qr-grid\">" + tries.map(function (t) { return '<button type="button" class="wa-qr" data-try="' + u.esc(t[1]) + '"><strong>' + u.esc(t[0]) + "</strong><small>" + u.esc(t[1]) + "</small></button>"; }).join("") + "</div>" +
      '<div class="wa-aside__actions"><button type="button" class="btn btn--small btn--ghost" data-reminder>' + u.icon("bell") + "Simular recordatorio de la última cita</button></div>";
    u.on(tools, "click", "[data-try]", function (e, b) { patientSays(b.getAttribute("data-try")); });
    u.$("[data-reminder]", tools).addEventListener("click", function () {
      var a = CL.store.appt(ui().lastCode || "");
      if (!a) { u.toast("Primero reserva una cita en el chat.", { title: "Sin cita reciente", sim: false }); return; }
      add("in", CL.notify.templates.reminder(a), { tag: "Recordatorio automático · 24 h antes (ejemplo)" });
    });
  }

  /* ---------- Arranque ---------- */
  var SUGGEST = {
    basic: ["Hola, buenas tardes", "¿Dónde quedan?", "Quiero una cita", "¿Atienden online?"],
    auto: ["Hola", "6", "2", "7"],
    ai: ["Hola", "Quiero agendar una cita", "¿Dónde queda el consultorio?", "¿Cuánto cuesta la consulta?"]
  };
  function start() {
    chat = newChat();
    u.$$(".wa-msg, .wa-typing", body).forEach(function (x) { x.remove(); });
    if (MODE === "ai") {
      engine = CL.assistant.create({ channel: "whatsapp" });
      engine.welcome().forEach(function (m) { add("in", m.text, { tag: "Asistente administrativo (simulación)", chips: m.chips }); });
    }
    if (MODE === "auto") { rules = rules || Rules(); rules.reset(); }
    if (MODE === "basic") { greeted = false; }
  }

  document.addEventListener("DOMContentLoaded", function () {
    body = u.$("[data-wa-body]"); suggest = u.$("[data-wa-suggest]"); tools = u.$("[data-wa-tools]"); statusEl = u.$("[data-wa-status]");
    if (MODE === "ai" && !CL.assistant) MODE = "auto"; // respaldo si falta el motor
    u.$("[data-wa-mode]").textContent = { basic: "Atención personal", auto: "Flujo con reglas · no es IA", ai: "Asistente IA · simulación" }[MODE];
    suggest.innerHTML = SUGGEST[MODE].map(function (s) { return '<button type="button" data-say="' + u.esc(s) + '">' + u.esc(s) + "</button>"; }).join("");
    if (MODE === "basic") basicTools(); else if (MODE === "auto") autoTools(); else aiTools();
    start();
    u.on(suggest, "click", "[data-say]", function (e, b) { patientSays(b.getAttribute("data-say")); });
    u.on(body, "click", ".wa-chip", function (e, b) { if (!b.disabled) patientSays(b.getAttribute("data-v"), b.getAttribute("data-l")); });
    u.$("[data-wa-form]").addEventListener("submit", function (e) {
      e.preventDefault(); var i = u.$("#wa-input"), v = i.value.trim(); if (!v) return; i.value = ""; patientSays(v);
    });
    u.$("[data-wa-reset]").addEventListener("click", function () { start(); u.$("#wa-input").focus(); });
  });

  CL.wa = { say: function (v, l) { patientSays(v, l); }, quick: function (k) { sendQuick(k); }, reminder: function () { if (rules) rules.reminder(); }, chat: function () { return chat; }, DEFAULT_REPLIES: DEFAULT_REPLIES };
})(window);
