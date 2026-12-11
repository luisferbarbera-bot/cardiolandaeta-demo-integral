/* @min:3 — sólo Plan Integral
   ==========================================================================
   CL.assistant · ASISTENTE ADMINISTRATIVO (simulación controlada, sin API)
   --------------------------------------------------------------------------
   - Detecta intenciones con reglas y palabras clave normalizadas (CL.u.norm).
   - Sólo temas administrativos: servicios autorizados, ubicación, modalidades,
     horarios de ejemplo, disponibilidad, agendar, reprogramar, cancelar y
     derivar a la secretaria.
   - GUARDARRAÍLES: no diagnostica, no interpreta síntomas ni resultados, no
     recomienda tratamientos ni medicamentos. Ante señales de urgencia indica
     acudir a la emergencia más cercana y avisa al equipo.
   - En producción: un modelo de IA con `systemPrompt`, la base `knowledge` y
     herramientas de agenda (ver docs/INTEGRACIONES.md). Aquí es una simulación
     y la interfaz lo dice.
   API: CL.assistant.create({ channel: "asistente"|"whatsapp", persist: true })
        → { send(text) → Promise<{ messages: [{ text, chips?, slots?, link?, kind }] }>, state, welcome() }
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL = root.CL || {};
  var u = CL.u;
  var BY = "Asistente (simulado)";

  /* ---------- Conocimiento oficial (lo confirmado y lo pendiente) ---------- */
  var knowledge = {
    doctor: { value: "Dr. César D. Landaeta T., cardiólogo electrofisiólogo", status: "confirmado" },
    unidad: { value: "Unidad Médica de Corazón y Vasos C.A.", status: "confirmado" },
    whatsapp: { value: "+58 414 772 6514", status: "confirmado" },
    ubicacion: { value: "Clínica Tierra Santa, piso 4, consultorio 413, Av. Fuerzas Armadas, Maturín, Monagas", status: "por confirmar" },
    modalidades: { value: "Consulta presencial en Maturín y consulta online (Consulta de Cardiología)", status: "confirmado (alcance online por confirmar)" },
    horarios: { value: "No suministrados. La demo usa horarios de ejemplo.", status: "por confirmar" },
    precios: { value: "No se publican. Se informan por WhatsApp.", status: "por confirmar" },
    requisitos: { value: "Documento de identidad, estudios e informes previos si los tienes, lista de medicamentos que tomas.", status: "por confirmar" },
    servicios: {
      status: "confirmado",
      value: [
        "Consulta de Cardiología (presencial y online)",
        "Consulta de arritmias",
        "Programación de marcapasos, desfibrilador o resincronizador",
        "Ecocardiograma Doppler",
        "Holter de 24 y 48 horas",
        "MAPA arterial de 24 horas",
        "Test de esfuerzo",
        "Test de inclinación",
        "Estudio electrofisiológico, diagnóstico y ablación por radiofrecuencia",
        "Implante de dispositivos de estimulación cardíaca"
      ]
    }
  };

  var systemPrompt = [
    "Eres el asistente ADMINISTRATIVO del consultorio del Dr. César D. Landaeta T. (cardiólogo electrofisiólogo, Maturín, Venezuela).",
    "Hablas en español de Venezuela, tratas al paciente de «tú», con frases cortas y claras.",
    "Sólo puedes: informar servicios autorizados, ubicación, modalidades (presencial/online), requisitos administrativos y horarios publicados;",
    "consultar disponibilidad y agendar, reprogramar o cancelar citas con las herramientas de agenda; y derivar a la secretaria.",
    "NUNCA: diagnosticas, interpretas síntomas, estudios o resultados, recomiendas tratamientos, sugieres o ajustas medicamentos, ni sustituyes al doctor.",
    "Si el paciente describe síntomas de alarma (dolor de pecho, falta de aire, desmayo, palpitaciones intensas) responde de inmediato:",
    "«Acude a la emergencia más cercana o llama a los servicios de emergencia» y avisa al equipo. No hagas preguntas clínicas.",
    "No inventes precios, horarios ni datos: si algo no está en la base de conocimiento, dilo y ofrece hablar con la secretaria.",
    "Pide sólo datos administrativos (nombre y teléfono). No pidas antecedentes ni datos clínicos por chat.",
    "Toda cita creada queda registrada y el equipo puede revisarla. Si el paciente lo pide, deriva a una persona."
  ].join("\n");

  /* ---------- Expresiones de intención (texto normalizado) ---------- */
  var RX = {
    urgency: /dolor (muy )?(fuerte |intenso )?(de|en el) pecho|dolor toracico|opresion en el pecho|falta de aire|no puedo respirar|me ahogo|ahogo|desmay|perdi el conocimiento|desvaneci|palpitaciones (muy )?(fuertes|intensas)|corazon (muy )?acelerado|infarto|emergencia|urgencia|urgente|me siento muy mal|labios morados|dolor en el brazo izquierdo/,
    clinical: /diagnost|medicament|medicina|pastilla|dosis|tratamiento|receta|recet|puedo tomar|debo tomar|tomar (el|la|mi|las|los)|resultado|interpret|mi electro|mi eco|mi holter|que significa|que tengo|es grave|es normal|operar|cirugia|suspend|sintoma|me duele|dolor|palpitacion|mareo|tension alta|presion alta|colesterol|azucar/,
    greet: /^(hola|buen(os|as)|saludos|hey|epa|que tal)\b/,
    thanks: /gracias|chao|hasta luego|listo,? gracias/,
    cancel: /cancelar|anular|ya no (puedo|voy)/,
    resched: /reprogram|cambiar (la |mi )?(cita|hora|fecha)|mover (la |mi )?cita|otra fecha|otro dia/,
    book: /agendar|reservar|sacar (una )?cita|pedir (una )?cita|quiero (una )?(cita|consulta)|necesito (una )?(cita|consulta)|turno|^cita$|una cita|hacer una cita/,
    avail: /disponib|cupo|hay (horario|espacio|puesto)|cuando (hay|puedo|atiende)|proxima fecha|fechas libres/,
    hours: /horario|a que hora|que dias|que hora|atienden (los|el)|abren|dias de consulta/,
    price: /precio|costo|cuanto (cuesta|vale|sale|es)|tarifa|honorario|pagar|pago|dolares|bolivares/,
    location: /donde|ubicac|direccion|como llego|llegar|mapa|clinica|consultorio|piso|maturin/,
    modality: /online|en linea|virtual|teleconsulta|videollamada|a distancia|presencial|modalidad/,
    services: /servicio|que (hacen|atienden|ofrecen)|estudio|holter|ecocardio|eco |doppler|marcapaso|desfibrilador|resincroniz|ablacion|electrofisiolog|esfuerzo|inclinacion|mapa arterial|procedimiento|arritmia/,
    requisitos: /requisito|que (debo|tengo que) llevar|que llevo|documentos|preparar(me)?|preparacion/,
    human: /secretaria|persona|humano|asesor|alguien|agente|operador|atencion personal/,
    reset: /^(menu|inicio|empezar|volver|salir)$/,
    yes: /^(si|sí|dale|ok|okay|correcto|confirmo|confirmar|si,? confirmar|claro|de acuerdo)\b/,
    no: /^(no|mejor no|cancelar|ninguno)\b/
  };
  var CODE_RX = /\bcl-?\s?(\d{3,5})\b/i;
  var WEEKDAYS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

  var MAIN_CHIPS = [
    { label: "Agendar una cita", value: "Quiero agendar una cita" },
    { label: "Disponibilidad", value: "¿Qué disponibilidad hay?" },
    { label: "Servicios", value: "¿Qué servicios ofrecen?" },
    { label: "Ubicación", value: "¿Dónde queda el consultorio?" },
    { label: "Reprogramar o cancelar", value: "Quiero reprogramar mi cita" },
    { label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }
  ];

  function m(text, extra) { var o = { text: text, kind: "info" }; for (var k in (extra || {})) o[k] = extra[k]; return o; }
  function phoneDigits(t) { var d = String(t || "").replace(/\D/g, ""); return d.length >= 10 && d.length <= 13 ? d : null; }
  function fmtPhone(d) { if (d.length === 11 && d[0] === "0") d = "58" + d.slice(1); if (d.length === 10) d = "58" + d; return "+" + d.slice(0, 2) + " " + d.slice(2, 5) + " " + d.slice(5, 8) + " " + d.slice(8); }
  function svcList() { return knowledge.servicios.value.map(function (s) { return "• " + s; }).join("\n"); }

  function dayChips(mod, n) {
    return CL.agenda.nextDays(n || 8, mod).filter(function (x) { return x.free > 0; }).slice(0, 6).map(function (x) {
      return { label: u.relDay(x.date) + " · " + x.free + (x.free === 1 ? " libre" : " libres"), value: x.date };
    });
  }
  function slotChips(date, mod) {
    return CL.agenda.slots(date, mod).filter(function (s) { return s.available; }).slice(0, 8).map(function (s) {
      return { label: u.fmt("time", s.start), value: s.id };
    });
  }
  function parseDay(t, mod) {
    var n = u.norm(t).trim(), today = u.today(), d = null;
    if (/^\d{4}-\d{2}-\d{2}$/.test(t.trim())) d = t.trim();
    else if (/pasado manana/.test(n)) d = u.addDays(today, 2);
    else if (/manana/.test(n)) d = u.addDays(today, 1);
    else if (/\bhoy\b/.test(n)) d = today;
    else {
      for (var i = 0; i < 7; i++) if (n.indexOf(WEEKDAYS[i]) > -1) { var k = (i - u.dow(today) + 7) % 7 || 7; d = u.addDays(today, k); break; }
      if (!d) { var mm = /\b(\d{1,2})\b/.exec(n); if (mm) { for (var j = 0; j < 40; j++) { var c = u.addDays(today, j); if (+c.slice(8, 10) === +mm[1]) { d = c; break; } } } }
    }
    return d && d >= today ? d : null;
  }
  function parseSlot(t, date, mod) {
    if (t.indexOf("|") > -1) return t.trim();
    var n = u.norm(t).replace(/\./g, "").replace(/\s+/g, " ");
    var mm = /(\d{1,2})(?::|h| y )?(\d{2})?\s*(am|pm|a m|p m|de la manana|de la tarde)?/.exec(n);
    if (!mm) return null;
    var h = +mm[1], min = mm[2] ? +mm[2] : (/y media/.test(n) ? 30 : 0), ap = mm[3] || "";
    if (/pm|p m|tarde/.test(ap) && h < 12) h += 12;
    if (!ap && h < 7) h += 12;
    var hm = u.pad(h) + ":" + u.pad(min);
    var s = CL.agenda.slots(date, mod).filter(function (x) { return x.hm === hm; })[0];
    return s ? s.id : null;
  }
  function slotLabel(slotId) { var p = CL.agenda.parseSlot(slotId); return u.fmt("long", p.ymd) + " a las " + u.fmt("time", u.iso(p.ymd, p.hm)); }

  /* ---------- Conversaciones de ejemplo para el panel (ficticias) ---------- */
  function seedChats(s) {
    var P = s.patients, now = Date.now();
    function at(min) { return new Date(now - min * 6e4).toISOString(); }
    function conv(i, ch, minsAgo, outcome, lines, handoff) {
      var p = P[i % P.length];
      return {
        id: "chat-demo-" + i, channel: ch, engine: "ia-simulada", patientName: p.name, startedAt: at(minsAgo), outcome: outcome, handoff: !!handoff, takenBy: null, demo: true,
        messages: lines.map(function (l, k) { return { from: k % 2 ? "bot" : "user", text: l, at: at(minsAgo - k) }; })
      };
    }
    return [
      conv(3, "whatsapp", 35, "derivada", ["Buenas, necesito que me ayuden con un informe para el seguro", "Con gusto te comunico con la secretaria: ella gestiona los informes y trámites. Ya le avisé y te escribirá por aquí."], true),
      conv(5, "asistente", 80, "cita", ["Hola, quiero una cita presencial", "¡Claro! ¿Para qué servicio?", "Consulta de arritmias", "Listo, tu cita quedó confirmada. Te llegará un recordatorio 24 horas antes."]),
      conv(8, "whatsapp", 190, "informativa", ["¿Dónde queda el consultorio?", "Estamos en la Clínica Tierra Santa, piso 4, consultorio 413, Av. Fuerzas Armadas, Maturín."]),
      conv(11, "asistente", 320, "urgencia", ["Tengo dolor fuerte en el pecho desde hace rato", "Esto puede ser una emergencia: acude de inmediato a la emergencia más cercana o llama a los servicios de emergencia. Ya avisé al equipo del consultorio."], true),
      conv(14, "whatsapp", 600, "cita", ["Quiero reprogramar mi cita", "Escríbeme el código de tu cita (por ejemplo CL-123) y tu teléfono.", "CL-118 y 0414 555 1234", "Listo, tu cita se movió. Te enviamos la confirmación."]),
      conv(17, "asistente", 1500, "informativa", ["¿Cuánto cuesta la consulta?", "Los costos se informan por WhatsApp con la secretaria; no los publicamos en el asistente."]),
      conv(20, "whatsapp", 2200, "derivada", ["¿Qué medicina me tomo para la tensión?", "No puedo dar indicaciones sobre medicamentos: eso lo define el doctor en consulta. ¿Quieres agendar una cita o hablar con la secretaria?", "Con la secretaria", "Ya le avisé a la secretaria; te escribirá por aquí."], true)
    ];
  }

  /* ---------- Motor de conversación ---------- */
  function create(opts) {
    opts = opts || {};
    var channel = opts.channel || "asistente";
    var persist = opts.persist !== false;
    var st = { id: u.uid("chat"), channel: channel, step: null, draft: {}, messages: [], outcome: "informativa", handoff: false, misses: 0, startedAt: new Date().toISOString() };

    function setOutcome(o) {
      var rank = { informativa: 0, derivada: 1, cita: 2, urgencia: 3 };
      if (rank[o] > rank[st.outcome]) st.outcome = o;
    }
    function save() {
      if (!persist || !CL.store) return;
      CL.store.update(function (s) {
        s.chats = s.chats || [];
        var rec = s.chats.filter(function (c) { return c.id === st.id; })[0];
        if (!rec) { rec = { id: st.id, channel: channel, engine: "ia-simulada", startedAt: st.startedAt, takenBy: null }; s.chats.unshift(rec); }
        rec.messages = st.messages.slice(-60); rec.outcome = st.outcome; rec.handoff = st.handoff;
        rec.patientName = st.draft.name || rec.patientName || "Visitante (demo)";
        if (s.chats.length > 60) s.chats.length = 60;
      });
    }
    function handoff(reason, kind) {
      st.handoff = true; setOutcome(kind === "urgencia" ? "urgencia" : "derivada");
      if (persist && CL.store) CL.store.update(function () {
        CL.store.notify({ role: "secretaria", kind: kind || "handoff", link: "asistente", text: (kind === "urgencia" ? "URGENCIA reportada en el " : "Derivación desde el ") + (channel === "whatsapp" ? "WhatsApp" : "asistente web") + ": " + reason });
      }, "Asistente: " + (kind === "urgencia" ? "aviso de urgencia" : "derivación a la secretaria"), "asistente");
    }

    function welcome() {
      return [m("¡Hola! Soy el asistente administrativo del consultorio del *Dr. César Landaeta*. Te ayudo con citas, ubicación, modalidades y servicios.\n\nNo doy consejos médicos: para eso está la consulta con el doctor.", { chips: MAIN_CHIPS, kind: "welcome" })];
    }

    function reply(text) {
      var raw = String(text || "").trim(), n = u.norm(raw).replace(/[¿?¡!.,;]/g, " ").replace(/\s+/g, " ").trim();
      if (!raw) return [m("Escribe tu consulta o elige una opción.", { chips: MAIN_CHIPS })];

      // 1) Urgencia: siempre primero, interrumpe cualquier flujo
      if (RX.urgency.test(n)) {
        st.step = null; st.draft = {};
        handoff("el paciente describe una posible urgencia", "urgencia");
        return [m("*Esto puede ser una emergencia.* Acude de inmediato a la emergencia más cercana o llama a los servicios de emergencia.\n\nEste chat no atiende emergencias y no puedo evaluar síntomas. Ya avisé al equipo del consultorio.", { kind: "urgent" })];
      }
      // 2) Escapes globales
      if (RX.reset.test(n)) { st.step = null; st.draft = {}; return [m("De acuerdo. ¿En qué te ayudo?", { chips: MAIN_CHIPS })]; }
      if (st.step) return stepReply(raw, n);

      // 3) Preguntas clínicas: se declinan
      if (RX.clinical.test(n) && !RX.book.test(n)) {
        return [m("Esa pregunta es médica y no puedo responderla: no doy diagnósticos, no interpreto síntomas ni resultados y no indico tratamientos ni medicamentos. Eso lo hace el doctor en consulta.\n\nSi los síntomas son intensos o empeoran, acude a la emergencia más cercana.", { kind: "guard", chips: [{ label: "Agendar una cita", value: "Quiero agendar una cita" }, { label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }] })];
      }
      var code = CODE_RX.exec(raw);
      if (RX.cancel.test(n)) return startManage("cancel", code);
      if (RX.resched.test(n)) return startManage("resched", code);
      if (code) return [m("¿Qué quieres hacer con la cita *CL-" + code[1] + "*?", { chips: [{ label: "Reprogramar", value: "Reprogramar CL-" + code[1] }, { label: "Cancelar", value: "Cancelar CL-" + code[1] }] })];
      if (RX.human.test(n)) {
        handoff("el paciente pidió hablar con una persona");
        return [m("Listo, ya le avisé a la secretaria. Te escribirá por " + (channel === "whatsapp" ? "este chat" : "WhatsApp al número que nos indiques") + " en horario de atención.\n\nSi es urgente por un problema de salud, acude a la emergencia más cercana.", { kind: "handoff" })];
      }
      if (RX.book.test(n)) return startBooking(n);
      if (RX.avail.test(n)) {
        var pres = dayChips("presencial", 6), onl = dayChips("online", 6);
        return [m("Disponibilidad de ejemplo en la demo:\n• *Presencial:* " + (pres.length ? pres.slice(0, 3).map(function (c) { return c.label; }).join(", ") : "sin cupos próximos") + "\n• *Online:* " + (onl.length ? onl.slice(0, 3).map(function (c) { return c.label; }).join(", ") : "sin cupos próximos") + "\n\n¿Quieres reservar?", { chips: [{ label: "Reservar presencial", value: "Quiero agendar una cita presencial" }, { label: "Reservar online", value: "Quiero agendar una cita online" }] })];
      }
      if (RX.price.test(n)) return [m("Los costos de consulta y estudios se informan por WhatsApp con la secretaria. No los publico aquí para no darte un dato desactualizado.", { chips: [{ label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }, { label: "Agendar una cita", value: "Quiero agendar una cita" }] })];
      if (RX.hours.test(n)) {
        var c = CL.store.get().config;
        return [m("El horario oficial está *por confirmar* con el consultorio. En esta demostración usamos horarios de ejemplo:\n• Presencial: lunes a viernes, " + c.hours.presencial.start + " a " + c.hours.presencial.end + "\n• Online: lunes a viernes, " + c.hours.online.start + " a " + c.hours.online.end, { chips: [{ label: "Ver disponibilidad", value: "¿Qué disponibilidad hay?" }] })];
      }
      if (RX.requisitos.test(n)) return [m("Para tu consulta te sugerimos llevar: documento de identidad, informes o estudios previos si los tienes y la lista de medicamentos que tomas. *(Lista por confirmar con el consultorio.)*", { chips: [{ label: "Agendar una cita", value: "Quiero agendar una cita" }] })];
      if (RX.modality.test(n)) return [m("Hay dos modalidades:\n• *Presencial* en la Clínica Tierra Santa, Maturín.\n• *Online* por videollamada, para la Consulta de Cardiología. Recibes instrucciones y el enlace al confirmar.\n\nLos estudios y procedimientos son presenciales.", { chips: [{ label: "Reservar presencial", value: "Quiero agendar una cita presencial" }, { label: "Reservar online", value: "Quiero agendar una cita online" }] })];
      if (RX.location.test(n)) return [m("Clínica Tierra Santa, piso 4, consultorio 413, Av. Fuerzas Armadas, Maturín, Monagas. *(Dirección por confirmar.)*", { link: { href: "https://maps.app.goo.gl/UeBiqmecWUQ52g147", label: "Abrir en Google Maps", external: true }, chips: [{ label: "Agendar una cita", value: "Quiero agendar una cita" }] })];
      if (RX.services.test(n)) return [m("Servicios del consultorio:\n" + svcList() + "\n\nLa indicación de cada estudio la define el doctor en consulta.", { chips: [{ label: "Agendar una cita", value: "Quiero agendar una cita" }, { label: "Modalidades", value: "¿Atienden online?" }] })];
      if (RX.thanks.test(n)) return [m("¡Con gusto! Si necesitas algo más, aquí estoy.", { chips: MAIN_CHIPS.slice(0, 3) })];
      if (RX.greet.test(n)) return welcome();
      st.misses++;
      if (st.misses >= 2) { st.misses = 0; return [m("No logré entenderte. Puedo pasarte con la secretaria para que te ayude directamente.", { chips: [{ label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }].concat(MAIN_CHIPS.slice(0, 3)) })]; }
      return [m("Puedo ayudarte con temas administrativos: citas, disponibilidad, servicios, ubicación y modalidades. ¿Qué necesitas?", { chips: MAIN_CHIPS })];
    }

    /* --- Agendar --- */
    function startBooking(n) {
      st.draft = { flow: "book" };
      if (/online|en linea|virtual|teleconsulta/.test(n)) { st.draft.mod = "online"; st.draft.service = "cardio"; return askDay(); }
      if (/presencial/.test(n)) { st.draft.mod = "presencial"; return askService(); }
      st.step = "mod";
      return [m("¡Claro! ¿Prefieres consulta *presencial* u *online*?", { chips: [{ label: "Presencial", value: "presencial" }, { label: "Online", value: "online" }] })];
    }
    function askService() {
      st.step = "svc";
      return [m("¿Para qué servicio es la cita?", { chips: CL.agenda.services(st.draft.mod).map(function (s) { return { label: s.short, value: "svc:" + s.id }; }) })];
    }
    function askDay() {
      st.step = "day";
      var chips = dayChips(st.draft.mod, 10);
      if (!chips.length) { st.step = null; return [m("No hay cupos de ejemplo en los próximos días para esa modalidad. Te paso con la secretaria.", { chips: [{ label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }] })]; }
      return [m("Estos días tienen horarios libres (" + (st.draft.mod === "online" ? "online" : "presencial") + "). ¿Cuál prefieres?", { chips: chips })];
    }
    function askSlot() {
      st.step = "slot";
      var sl = slotChips(st.draft.date, st.draft.mod);
      if (!sl.length) { st.step = "day"; return [m("Ese día ya no tiene horarios libres. Elige otro.", { chips: dayChips(st.draft.mod, 10) })]; }
      return [m(u.fmt("long", st.draft.date) + ". Horarios disponibles (hora de Venezuela):", { slots: sl })];
    }
    function stepReply(raw, n) {
      var d = st.draft;
      if (d.flow === "book" && RX.no.test(n) && st.step !== "confirm") { st.step = null; st.draft = {}; return [m("Listo, dejé la reserva sin hacer. ¿Te ayudo con algo más?", { chips: MAIN_CHIPS })]; }
      switch (st.step) {
        case "mod":
          if (/online|en linea|virtual/.test(n)) { d.mod = "online"; d.service = "cardio"; return [m("La consulta online es para la *Consulta de Cardiología*.")].concat(askDay()); }
          if (/presencial/.test(n)) { d.mod = "presencial"; return askService(); }
          return [m("Elige *presencial* u *online*.", { chips: [{ label: "Presencial", value: "presencial" }, { label: "Online", value: "online" }] })];
        case "svc":
          var svcs = CL.agenda.services(d.mod), pick = null;
          if (raw.indexOf("svc:") === 0) pick = raw.slice(4);
          else svcs.forEach(function (s) { if (!pick && (n.indexOf(u.norm(s.short)) > -1 || u.norm(s.name).indexOf(n) > -1 && n.length > 3)) pick = s.id; });
          if (!pick && /arritm/.test(n)) pick = "arritmias";
          if (!pick && /marcapas|desfibril|dispositivo|resincr/.test(n)) pick = "dispositivo";
          if (!pick && /estudio|holter|eco|esfuerzo|inclinacion|mapa/.test(n)) pick = "estudio";
          if (!pick && /cardio|general|consulta/.test(n)) pick = "cardio";
          if (!pick) return askService();
          d.service = pick; return askDay();
        case "day":
          var day = parseDay(raw, d.mod);
          if (!day) return [m("No reconocí la fecha. Elige uno de estos días:", { chips: dayChips(d.mod, 10) })];
          d.date = day; return askSlot();
        case "slot":
          var sid = parseSlot(raw, d.date, d.mod);
          var ok = sid && CL.agenda.slots(d.date, d.mod).filter(function (s) { return s.id === sid && s.available; })[0];
          if (/otro dia|otra fecha/.test(n)) return askDay();
          if (!ok) return [m("Ese horario no está disponible. Elige uno de la lista:", { slots: slotChips(d.date, d.mod), chips: [{ label: "Otro día", value: "otro dia" }] })];
          d.slot = sid;
          if (d.flow === "resched") { st.step = "confirm"; return [m("¿Muevo la cita *" + d.appt + "* al " + slotLabel(sid) + "?", { chips: [{ label: "Sí, confirmar", value: "si" }, { label: "No", value: "no" }] })]; }
          st.step = "name";
          return [m("Perfecto: " + slotLabel(sid) + ". ¿A nombre de quién? *(En la demo usa un nombre ficticio.)*")];
        case "name":
          if (raw.length < 3 || /\d/.test(raw)) return [m("Escribe el nombre y apellido del paciente.")];
          d.name = raw.replace(/\s+/g, " ").slice(0, 60); st.step = "phone";
          return [m("Gracias, " + d.name.split(" ")[0] + ". ¿A qué teléfono te escribimos la confirmación? *(Ficticio en la demo.)*")];
        case "phone":
          var ph = phoneDigits(raw);
          if (!ph) return [m("Escribe un teléfono válido, por ejemplo 0414 555 1234.")];
          d.phone = fmtPhone(ph); st.step = "confirm";
          var svc = CL.agenda.service(d.service);
          return [m("Revisa tu reserva:\n• *" + svc.name + "*\n• " + (d.mod === "online" ? "Online (videollamada)" : "Presencial, Clínica Tierra Santa") + "\n• " + slotLabel(d.slot) + "\n• " + d.name + " · " + d.phone + "\n\n¿Confirmo?", { chips: [{ label: "Sí, confirmar", value: "si" }, { label: "Cambiar horario", value: "otro dia" }, { label: "No", value: "no" }] })];
        case "confirm":
          if (/otro dia|cambiar/.test(n)) return askDay();
          if (RX.no.test(n)) { st.step = null; st.draft = {}; return [m("De acuerdo, no hice ningún cambio.", { chips: MAIN_CHIPS })]; }
          if (!RX.yes.test(n)) return [m("¿Confirmo? Responde *sí* o *no*.", { chips: [{ label: "Sí, confirmar", value: "si" }, { label: "No", value: "no" }] })];
          return d.flow === "resched" ? doResched() : doBook();
        case "code":
          var c = CODE_RX.exec(raw), ph2 = phoneDigits(raw.replace(CODE_RX, ""));
          if (c) d.code = "CL-" + c[1];
          if (ph2) d.phone = ph2;
          if (!d.code) return [m("Escribe el código de tu cita (aparece en la confirmación, por ejemplo *CL-123*).")];
          if (!d.phone) { st.step = "code"; return [m("Ahora escribe el teléfono con el que reservaste, para verificar.")]; }
          return verifyManage();
      }
      st.step = null; return reply(raw);
    }
    function doBook() {
      var d = st.draft;
      try {
        var a = CL.agenda.book({ slotId: d.slot, service: d.service, patient: { name: d.name, phone: d.phone, demo: true }, channel: channel, by: BY, reason: "" });
        if (persist) CL.store.update(function (s) { s.ui = s.ui || {}; s.ui.lastCode = a.code; });
        st.step = null; st.draft = { name: d.name }; setOutcome("cita");
        var lvl = (root.CL_PLAN && root.CL_PLAN.level) || 3;
        var out = [m("¡Listo! Tu cita *" + a.code + "* quedó *confirmada* para el " + u.fmt("long", a.start) + " a las " + u.fmt("time", a.start) + ".\n\nRecibirás la confirmación por WhatsApp y un recordatorio 24 horas antes. *(Simulado: no se envía nada real.)*", { kind: "ok" })];
        if (lvl >= 2) out.push(m("Para ganar tiempo el día de la consulta, completa tu *preconsulta* desde el celular:", { link: { href: "preconsulta/index.html?cita=" + encodeURIComponent(a.code), label: "Completar preconsulta" } }));
        if (a.modality === "online" && lvl >= 3) out.push(m("Como es online, aquí tienes las instrucciones y el enlace de la videollamada:", { link: { href: "teleconsulta/index.html?cita=" + encodeURIComponent(a.code), label: "Abrir portal de teleconsulta" } }));
        return out;
      } catch (e) {
        if (e.code === "SLOT_TAKEN") { st.step = "slot"; return [m(CL.agenda.errorText(e), { slots: slotChips(d.date, d.mod) })]; }
        if (e.code === "DUPLICATE") { st.step = null; return [m(CL.agenda.errorText(e), { chips: [{ label: "Reprogramar esa cita", value: "Reprogramar " + (e.extra && e.extra.code) }] })]; }
        st.step = null; return [m(CL.agenda.errorText(e), { chips: MAIN_CHIPS })];
      }
    }

    /* --- Reprogramar / cancelar --- */
    function startManage(kind, code) {
      st.draft = { flow: kind === "cancel" ? "cancel" : "resched", code: code ? "CL-" + code[1] : null };
      st.step = "code";
      return [m(st.draft.code ? "Para verificar, escribe el teléfono con el que reservaste la cita *" + st.draft.code + "*." : "Con gusto. Escribe el *código de tu cita* (por ejemplo CL-123) y el *teléfono* con el que reservaste.")];
    }
    function verifyManage() {
      var d = st.draft, a = CL.store.appt(d.code), p = CL.store.findPatientByPhone(d.phone);
      if (!a || !p || a.patientId !== p.id) { st.step = null; st.draft = {}; return [m("No encontré una cita con ese código y teléfono. Revisa los datos o habla con la secretaria.", { chips: [{ label: "Intentar de nuevo", value: "Quiero reprogramar mi cita" }, { label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }] })]; }
      st.draft.name = p.name;
      if (!CL.agenda.isActive(a)) { st.step = null; return [m("La cita *" + a.code + "* ya no está activa (" + a.status + "). ¿Quieres agendar una nueva?", { chips: [{ label: "Agendar una cita", value: "Quiero agendar una cita" }] })]; }
      var limit = CL.store.get().config.cancelHours;
      if (u.hoursUntil(a.start) < limit) {
        st.step = null; handoff("cambio de cita " + a.code + " con menos de " + limit + " h de anticipación");
        return [m("Tu cita es en menos de " + limit + " horas, así que el cambio en línea ya no está disponible. Le avisé a la secretaria para que te ayude por WhatsApp.", { kind: "handoff" })];
      }
      d.appt = a.code; d.apptId = a.id; d.mod = a.modality;
      if (d.flow === "cancel") {
        st.step = "cx";
        return [m("Encontré tu cita *" + a.code + "*: " + u.fmt("long", a.start) + " a las " + u.fmt("time", a.start) + ". ¿Seguro que quieres cancelarla?", { chips: [{ label: "Sí, cancelar", value: "si" }, { label: "No, mejor reprogramar", value: "Reprogramar " + a.code }] })];
      }
      return [m("Encontré tu cita *" + a.code + "* del " + u.fmt("long", a.start) + " a las " + u.fmt("time", a.start) + ".")].concat(askDay());
    }
    function doResched() {
      var d = st.draft;
      try {
        var a = CL.agenda.reschedule(d.apptId, d.slot, BY);
        st.step = null; st.draft = { name: d.name }; setOutcome("cita");
        return [m("Listo. Tu cita *" + a.code + "* ahora es el " + u.fmt("long", a.start) + " a las " + u.fmt("time", a.start) + ". Te llegará la confirmación. *(Simulado.)*", { kind: "ok" })];
      } catch (e) { st.step = "slot"; return [m(CL.agenda.errorText(e), { slots: slotChips(d.date, d.mod) })]; }
    }
    // Paso extra de cancelación (fuera del switch para mantenerlo legible)
    var baseStep = stepReply;
    stepReply = function (raw, n) {
      if (st.step !== "cx") return baseStep(raw, n);
      var d = st.draft;
      if (/reprogram/.test(n)) { d.flow = "resched"; return askDay(); }
      if (!RX.yes.test(n)) { st.step = null; st.draft = {}; return [m("De acuerdo, tu cita sigue en pie.", { chips: MAIN_CHIPS })]; }
      try {
        CL.agenda.cancel(d.apptId, "Paciente vía asistente", "solicitada por el paciente", true);
        st.step = null; st.draft = {}; setOutcome("cita");
        return [m("Tu cita *" + d.appt + "* quedó cancelada y el horario se liberó. Cuando quieras, agendamos otra fecha.", { chips: [{ label: "Agendar otra fecha", value: "Quiero agendar una cita" }] })];
      } catch (e) { st.step = null; return [m(CL.agenda.errorText(e), { chips: [{ label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }] })]; }
    };

    function send(text) {
      var now = new Date().toISOString();
      st.messages.push({ from: "user", text: String(text), at: now });
      var out;
      try { out = reply(text); } catch (e) { if (root.console) console.error(e); out = [m("Tuve un problema en la demostración. Te paso con la secretaria.", { chips: [{ label: "Hablar con la secretaria", value: "Quiero hablar con la secretaria" }] })]; }
      out.forEach(function (x) { st.messages.push({ from: "bot", text: x.text, at: new Date().toISOString() }); });
      save();
      return new Promise(function (r) { setTimeout(function () { r({ messages: out }); }, opts.delay != null ? opts.delay : 450); });
    }

    return { send: send, welcome: welcome, state: st };
  }

  CL.assistant = { create: create, knowledge: knowledge, systemPrompt: systemPrompt, seedChats: seedChats, MAIN_CHIPS: MAIN_CHIPS, RX: RX };
})(typeof window !== "undefined" ? window : globalThis);
