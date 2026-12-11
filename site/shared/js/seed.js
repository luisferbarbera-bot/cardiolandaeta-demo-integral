/* ==========================================================================
   CL.seed · datos FICTICIOS de demostración
   - Nombres, teléfonos (prefijo 555) y correos @ejemplo.com inventados.
   - Las fechas se generan alrededor de "hoy" para que el panel siempre se vea
     operativo. No representan pacientes, horarios ni cifras reales del doctor.
   - Los textos de preconsulta e informes son de relleno y lo indican.
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL = root.CL || {};
  var u = function () { return CL.u; };

  var SERVICES = [
    { id: "cardio", name: "Consulta de Cardiología", short: "Cardiología", modalities: ["presencial", "online"] },
    { id: "arritmias", name: "Consulta de arritmias", short: "Arritmias", modalities: ["presencial"] },
    { id: "dispositivo", name: "Programación de marcapasos, desfibrilador o resincronizador", short: "Control de dispositivo", modalities: ["presencial"] },
    { id: "estudio", name: "Estudio cardiológico (según indicación médica)", short: "Estudio", modalities: ["presencial"] }
  ];

  var NAMES = [
    "María Fernanda Rojas", "José Gregorio Salazar", "Carmen Elena Marcano", "Luis Alberto Guevara", "Ana Karina Velásquez",
    "Pedro Rafael Brito", "Yusmary Coromoto Lárez", "Carlos Eduardo Rondón", "Rosa Virginia Malavé", "Jesús Manuel Hernández",
    "Daniela Alejandra Campos", "Ramón Antonio Figuera", "Gladys Josefina Moreno", "Héctor Luis Zapata", "Mariela del Valle Sifontes",
    "Freddy José Cedeño", "Nelly Margarita Ortiz", "Wilmer Enrique Patiño", "Oriana Sofía Bermúdez", "Julio César Aguilera",
    "Thais Carolina Mata", "Orlando Rafael Fermín", "Beatriz Elena Natera", "Andrés Felipe Lugo", "Zuleima Isabel Bello",
    "Rafael Ignacio Tovar", "Lisbeth Andreina Rivas", "Gustavo Adolfo Medina", "Iris Coromoto Salas", "Néstor Javier Quijada"
  ];
  var CITIES = ["Maturín", "Maturín", "Maturín", "Punta de Mata", "Caripito", "Temblador", "El Tigre", "Barcelona", "Puerto La Cruz", "Ciudad Bolívar"];
  var REASONS = ["Primera consulta", "Control periódico", "Palpitaciones (motivo general)", "Revisión de resultados", "Control de marcapasos", "Chequeo preventivo", "Segunda opinión", "Referido por otro médico"];

  function build(PLAN) {
    var f = PLAN.f || {};
    var R = u().rng(20261210);
    var pick = function (arr) { return arr[Math.floor(R() * arr.length)]; };
    var today = u().today(), nowMs = Date.now();
    var auto = f.booking === "auto";

    var config = {
      durationMin: 30,
      weekdays: [1, 2, 3, 4, 5],
      hours: { presencial: { start: "08:00", end: "12:00" }, online: { start: "14:00", end: "16:00" } },
      blocks: [{ id: "blk-1", date: u().addDays(today, 3), start: "08:00", end: "10:00", reason: "Procedimiento programado (ejemplo)" }],
      cancelHours: 12,
      reminders: auto ? [{ h: 24, label: "24 horas antes" }, { h: 2, label: "2 horas antes" }] : [],
      teleFee: "Por confirmar",
      services: SERVICES
    };

    var channels = ["web", "whatsapp", "whatsapp", "instagram", "google", "telefono", "referido"];
    if (f.assistant) channels.push("asistente", "asistente");

    var patients = NAMES.map(function (name, i) {
      var first = name.split(" ")[0], last = name.split(" ").slice(-1)[0];
      var city = pick(CITIES);
      var marketing = R() > 0.35;
      return {
        id: "pac-" + (i + 1), name: name, demo: true,
        phone: "+58 41" + pick(["2", "4", "6"]) + " 555 " + u().pad(10 + i) + u().pad(Math.floor(R() * 90 + 10)),
        email: u().slug(first) + "." + u().slug(last) + "@ejemplo.com",
        city: city,
        channel: pick(channels),
        segment: [],
        consent: { contact: true, marketing: marketing, date: new Date(nowMs - (30 + i * 9) * 864e5).toISOString(), source: "Formulario web (demo)" },
        createdAt: new Date(nowMs - (40 + i * 11) * 864e5).toISOString(),
        notes: "",
        followUp: null
      };
    });

    var appts = [], seq = 100;
    function mk(p, ymd, hm, modality, service, status, channel, reason) {
      var start = u().iso(ymd, hm), end = u().iso(ymd, u().addMin(hm, config.durationMin));
      var created = new Date(new Date(start).getTime() - (2 + Math.floor(R() * 8)) * 864e5).toISOString();
      var a = {
        id: "apt-" + (++seq), code: "CL-" + seq, patientId: p.id, modality: modality, service: service, start: start, end: end,
        status: status, channel: channel || p.channel, reason: reason || pick(REASONS), createdAt: created,
        confirmedAt: status === "pendiente" ? null : created,
        history: [{ at: created, by: channel === "asistente" ? "Asistente (simulado)" : "Paciente", action: auto ? "Reserva automática" : "Solicitud recibida" }],
        reminders: [], demo: true
      };
      if (status === "confirmada" || status === "completada" || status === "inasistencia") {
        a.history.push({ at: created, by: auto ? "Sistema" : "Secretaria", action: "Cita confirmada" });
      }
      if (status === "cancelada") a.history.push({ at: created, by: pick(["Paciente", "Secretaria"]), action: "Cita cancelada" });
      if (modality === "online") a.tele = { link: "https://meet.ejemplo-demo.invalid/cl-" + seq, paid: status !== "pendiente", instructionsRead: R() > 0.4, payRef: status !== "pendiente" ? "DEMO-PAGO-" + seq : "" };
      config.reminders.forEach(function (r) {
        var at = new Date(new Date(start).getTime() - r.h * 36e5);
        a.reminders.push({ h: r.h, label: r.label, at: at.toISOString(), status: at.getTime() < nowMs && status !== "cancelada" && status !== "pendiente" ? "enviado" : (status === "cancelada" ? "omitido" : "programado") });
      });
      appts.push(a);
      return a;
    }

    var times = { presencial: ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30"], online: ["14:00", "14:30", "15:00", "15:30"] };
    var pIdx = 0;
    function nextP() { var p = patients[pIdx % patients.length]; pIdx++; return p; }

    for (var d = -24; d <= 12; d++) {
      var ymd = u().addDays(today, d), wd = u().dow(ymd);
      if (wd === 0 || wd === 6) continue;
      var nPres = d === 0 ? 5 : d < 0 ? 3 + Math.floor(R() * 3) : Math.max(1, 4 - Math.floor(d / 3) - Math.floor(R() * 2));
      var nOnl = d === 0 ? 2 : R() > 0.45 ? 1 + Math.floor(R() * 2) : 0;
      var usedP = times.presencial.slice().sort(function () { return R() - 0.5; }).slice(0, nPres).sort();
      var usedO = times.online.slice().sort(function () { return R() - 0.5; }).slice(0, nOnl).sort();
      [["presencial", usedP], ["online", usedO]].forEach(function (pair) {
        pair[1].forEach(function (hm) {
          var p = nextP();
          var startMs = new Date(u().iso(ymd, hm)).getTime();
          var status;
          if (startMs < nowMs) { var r = R(); status = r < 0.84 ? "completada" : r < 0.93 ? "inasistencia" : "cancelada"; }
          else if (d === 0) status = "confirmada";
          else { var r2 = R(); status = auto ? (r2 < 0.9 ? "confirmada" : "cancelada") : (d <= 2 ? (r2 < 0.75 ? "confirmada" : "pendiente") : (r2 < 0.45 ? "confirmada" : r2 < 0.92 ? "pendiente" : "cancelada")); }
          var service = pair[0] === "online" ? "cardio" : pick(["cardio", "cardio", "arritmias", "dispositivo", "estudio"]);
          mk(p, ymd, hm, pair[0], service, status);
        });
      });
    }
    // En el plan manual siempre hay solicitudes nuevas por revisar
    if (!auto) appts.filter(function (a) { return a.status === "pendiente"; }).slice(-3).forEach(function (a) { a.createdAt = new Date(nowMs - (20 + Math.floor(R() * 200)) * 6e4).toISOString(); a.history[0].at = a.createdAt; });

    // Segmentos y seguimiento derivados de las citas
    patients.forEach(function (p) {
      var mine = appts.filter(function (a) { return a.patientId === p.id; });
      var seg = {};
      mine.forEach(function (a) { seg[a.modality] = 1; if (a.service === "dispositivo") seg.dispositivo = 1; });
      if (mine.length > 1) seg.control = 1;
      p.segment = Object.keys(seg);
      if (f.followup >= 2) {
        var last = mine.filter(function (a) { return a.status === "completada"; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; })[0];
        var future = mine.filter(function (a) { return a.start > new Date(nowMs).toISOString() && a.status !== "cancelada"; })[0];
        p.followUp = future ? { status: "Cita agendada", next: future.start.slice(0, 10), note: "" }
          : last ? { status: pick(["Control pendiente", "Recordatorio enviado", "Sin respuesta"]), next: u().addDays(last.start.slice(0, 10), pick([30, 60, 90])), note: "Seguimiento administrativo (ejemplo)" }
          : { status: "Nuevo contacto", next: null, note: "" };
      }
    });

    var s = {
      v: 1, plan: PLAN.id, seedDay: today, seq: seq, ui: { role: "secretaria" },
      config: config, patients: patients, appts: appts,
      preconsultas: [], reports: [], comms: [], notifs: [], log: [], chats: []
    };

    // Comunicaciones simuladas (confirmaciones y recordatorios ya enviados)
    appts.forEach(function (a) {
      if (a.confirmedAt) s.comms.push({ id: "c-" + a.id, patientId: a.patientId, apptId: a.id, channel: "whatsapp", kind: "Confirmación", text: "Confirmación de cita " + a.code, at: a.confirmedAt, status: "simulado" });
      a.reminders.forEach(function (r) { if (r.status === "enviado") s.comms.push({ id: "c-" + a.id + "-" + r.h, patientId: a.patientId, apptId: a.id, channel: "whatsapp", kind: "Recordatorio " + r.label, text: "Recordatorio de cita " + a.code, at: r.at, status: "simulado" }); });
    });
    if (f.followup >= 3) {
      patients.filter(function (p) { return p.consent.marketing; }).slice(0, 10).forEach(function (p, i) {
        s.comms.push({ id: "edu-" + p.id, patientId: p.id, channel: i % 2 ? "correo" : "whatsapp", kind: "Contenido educativo", text: "Boletín: «¿Qué es un Holter y cómo prepararse?» (ejemplo)", at: new Date(nowMs - (3 + i) * 864e5).toISOString(), status: "simulado" });
      });
    }

    // Preconsultas (Profesional e Integral)
    if (f.preconsulta) {
      appts.filter(function (a) { return a.status === "completada" || a.status === "confirmada"; }).forEach(function (a, i) {
        var daysAhead = u().daysBetween(today, a.start.slice(0, 10));
        if (daysAhead > 4) return;
        var done = a.status === "completada" || R() > 0.45;
        var pre = {
          id: "pre-" + a.id, apptId: a.id, patientId: a.patientId, status: done ? (a.status === "completada" ? "revisada" : "enviada") : "pendiente",
          sentAt: a.createdAt, submittedAt: done ? new Date(new Date(a.start).getTime() - (1 + Math.floor(R() * 40)) * 36e5).toISOString() : null,
          via: pick(["enlace de confirmación", "código QR en sala de espera", "enlace por WhatsApp"]),
          data: done ? demoPre(a, R, f.preconsulta) : null, demo: true
        };
        a.preId = pre.id;
        s.preconsultas.push(pre);
      });
    }

    // Informes (Integral): algunos validados y un borrador, con texto de relleno
    if (f.reports) {
      appts.filter(function (a) { return a.status === "completada" && a.preId; }).slice(-6).forEach(function (a, i) {
        var st = i < 4 ? "validado" : i === 4 ? "revision" : "borrador";
        s.reports.push(CL.seed.newReport(s, a, st));
      });
    }

    s.notifs = [
      { id: "n1", at: new Date(nowMs - 25 * 6e4).toISOString(), role: "secretaria", kind: "cita", text: auto ? "Nueva reserva automática desde la web (demo)" : "Nueva solicitud de cita desde la web (demo)", link: "citas", read: false },
      { id: "n2", at: new Date(nowMs - 3 * 36e5).toISOString(), role: "doctor", kind: "info", text: "Tienes " + appts.filter(function (a) { return a.start.slice(0, 10) === today && a.status !== "cancelada"; }).length + " consultas hoy (demo)", link: "inicio", read: false }
    ];
    if (f.preconsulta) s.notifs.push({ id: "n3", at: new Date(nowMs - 50 * 6e4).toISOString(), role: "doctor", kind: "pre", text: "Preconsulta recibida de un paciente de hoy (demo)", link: "preconsultas", read: false });
    s.log.push({ at: new Date(nowMs - 864e5).toISOString(), who: "sistema", text: "Datos de demostración generados" });
    return s;
  }

  /* Datos de preconsulta de relleno. Nivel 1 = datos y motivo; nivel 2 = + antecedentes básicos de ejemplo. */
  function demoPre(a, R, level) {
    var pick = function (arr) { return arr[Math.floor(R() * arr.length)]; };
    var d = {
      firstVisit: pick(["Sí", "No"]),
      reason: pick(["Control periódico", "Palpitaciones ocasionales", "Revisión de un estudio reciente", "Referido por su médico tratante", "Control del dispositivo"]) + " (texto de ejemplo)",
      previousStudies: pick(["Sí, traeré el informe", "No", "Sí, lo envié por WhatsApp"]),
      birthYear: String(1950 + Math.floor(R() * 45)),
      referral: pick(["Instagram", "Google", "Recomendación de un familiar", "Otro médico", "WhatsApp"]),
      emergencyContact: "Familiar (dato ficticio)"
    };
    if (level >= 2) {
      d.history = ["Hipertensión arterial", "Diabetes", "Colesterol alto", "Tabaquismo", "Antecedentes familiares cardíacos", "Ninguno"].filter(function () { return R() > 0.7; });
      if (!d.history.length) d.history = ["Ninguno"];
      d.device = pick(["No", "No", "Sí, marcapasos"]);
      d.meds = pick(["Ninguno referido", "Refiere tomar 1 medicamento (ejemplo)", "Trae la lista en consulta"]);
      d.allergies = pick(["Ninguna conocida", "Refiere alergia (ejemplo)"]);
    }
    return d;
  }

  /* Informe nuevo a partir de cita + preconsulta (sólo datos autorizados; sin texto clínico inventado). */
  function newReport(s, a, status) {
    var p = s.patients.filter(function (x) { return x.id === a.patientId; })[0];
    var pre = (s.preconsultas || []).filter(function (x) { return x.apptId === a.id; })[0];
    var d = pre && pre.data || {};
    var filled = status === "validado" || status === "revision";
    var now = new Date().toISOString();
    return {
      id: "inf-" + a.id, apptId: a.id, patientId: a.patientId, status: status || "borrador", demo: true,
      createdAt: status === "borrador" ? now : a.end, updatedAt: status === "borrador" ? now : a.end,
      validatedAt: status === "validado" ? a.end : null, validatedBy: status === "validado" ? "Dr. César D. Landaeta T." : null,
      fields: {
        patientName: p ? p.name : "", birthYear: d.birthYear || "", phone: p ? p.phone : "",
        date: a.start.slice(0, 10), modality: a.modality, service: a.service,
        reason: d.reason || a.reason || "",
        history: (d.history || []).join(", "), meds: d.meds || "", allergies: d.allergies || "", device: d.device || "",
        findings: filled ? "[Texto de ejemplo: aquí el doctor registra sus hallazgos de la consulta.]" : "",
        studies: filled ? "[Texto de ejemplo: estudios revisados o realizados.]" : "",
        impression: filled ? "[Texto de ejemplo: impresión del especialista.]" : "",
        plan: filled ? "[Texto de ejemplo: indicaciones y próximo control.]" : ""
      },
      versions: [{ at: now, by: "Sistema", note: "Informe creado con datos precargados de la cita y la preconsulta" }]
    };
  }

  CL.seed = { build: build, SERVICES: SERVICES, newReport: newReport, demoPre: demoPre };
})(typeof window !== "undefined" ? window : globalThis);
