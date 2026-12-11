/* ==========================================================================
   CL.agenda · motor de agenda de la DEMO (sobre CL.store)
   Evolución del MockCalendarProvider de la ronda 1 (mismo contrato de errores
   y zona horaria). Reglas:
   - Horarios, duración y bloqueos configurables (config del estado).
   - Un horario con cita pendiente o confirmada no se puede volver a tomar.
   - Un mismo teléfono no puede tener dos citas activas el mismo día.
   - Plan Esencial: la solicitud queda "pendiente" hasta confirmación manual.
     Planes Profesional e Integral: confirmación automática + recordatorios.
   - El paciente sólo puede cancelar hasta X horas antes (config.cancelHours);
     el equipo puede hacerlo siempre y queda registrado.
   En producción: un backend con bloqueo transaccional y Google Calendar como
   espejo (ver docs/INTEGRACIONES.md). Aquí todo ocurre en el navegador.
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL = root.CL || {};
  var PLAN = root.CL_PLAN || { f: {} };
  var u = CL.u;
  var ACTIVE = ["pendiente", "confirmada"];

  function Err(code, msg, extra) { var e = new Error(msg || code); e.name = "CalendarError"; e.code = code; if (extra) e.extra = extra; return e; }
  function S() { return CL.store.get(); }
  function auto() { return PLAN.f && PLAN.f.booking === "auto"; }

  function services(modality) { return S().config.services.filter(function (s) { return !modality || s.modalities.indexOf(modality) > -1; }); }
  function service(id) { return S().config.services.filter(function (s) { return s.id === id; })[0] || { id: id, name: id, short: id }; }
  function isActive(a) { return ACTIVE.indexOf(a.status) > -1; }

  function slots(ymd, modality) {
    var s = S(), c = s.config, h = c.hours[modality];
    if (!h || c.weekdays.indexOf(u.dow(ymd)) === -1) return [];
    var out = [], now = Date.now();
    for (var t = u.toMin(h.start); t + c.durationMin <= u.toMin(h.end); t += c.durationMin) {
      var hm = u.pad(Math.floor(t / 60)) + ":" + u.pad(t % 60);
      var start = u.iso(ymd, hm), end = u.iso(ymd, u.addMin(hm, c.durationMin));
      var reason = null;
      if (new Date(start).getTime() <= now) reason = "pasado";
      var blk = (c.blocks || []).filter(function (b) { return b.date === ymd && u.toMin(b.start) < t + c.durationMin && u.toMin(b.end) > t; })[0];
      if (!reason && blk) reason = "bloqueado";
      // Ocupado si se solapa con una cita activa de cualquier modalidad (un solo médico)
      var busy = s.appts.filter(function (a) { return isActive(a) && a.start < end && a.end > start; })[0];
      if (!reason && busy) reason = busy.status === "pendiente" ? "solicitado" : "ocupado";
      out.push({ id: ymd + "T" + hm + "|" + modality, start: start, end: end, hm: hm, modality: modality, available: !reason, reason: reason, block: blk || null });
    }
    return out;
  }

  function nextDays(n, modality, from) {
    var out = [], d = from || u.today(), guard = 0;
    while (out.length < n && guard++ < 60) {
      var sl = slots(d, modality);
      if (sl.length) out.push({ date: d, free: sl.filter(function (x) { return x.available; }).length, total: sl.length });
      d = u.addDays(d, 1);
    }
    return out;
  }

  function parseSlot(slotId) {
    var p = String(slotId).split("|"), ymd = p[0].slice(0, 10), hm = p[0].slice(11, 16);
    return { ymd: ymd, hm: hm, modality: p[1] };
  }

  function upsertPatient(s, data, channel) {
    var p = CL.store.findPatientByPhone(data.phone);
    if (p) {
      if (data.email && !p.email) p.email = data.email;
      if (data.marketing != null && PLAN.f.crm) { p.consent.marketing = !!data.marketing; p.consent.date = new Date().toISOString(); }
      return p;
    }
    p = {
      id: u.uid("pac"), name: data.name, phone: data.phone, email: data.email || "", city: data.city || "", channel: channel || "web",
      segment: [], consent: { contact: true, marketing: !!data.marketing, date: new Date().toISOString(), source: "Formulario de cita (demo)" },
      createdAt: new Date().toISOString(), notes: "", followUp: PLAN.f.followup >= 2 ? { status: "Nuevo contacto", next: null, note: "" } : null, demo: true
    };
    s.patients.unshift(p);
    return p;
  }

  function scheduleReminders(a) {
    a.reminders = (S().config.reminders || []).map(function (r) {
      var at = new Date(new Date(a.start).getTime() - r.h * 36e5);
      return { h: r.h, label: r.label, at: at.toISOString(), status: at.getTime() < Date.now() ? "omitido" : "programado" };
    });
  }

  /** Reserva o solicitud. Devuelve la cita creada o lanza CalendarError. */
  function book(req) {
    var sl = parseSlot(req.slotId);
    if (!u.asDate(sl.ymd) || !sl.modality) throw Err("SLOT_NOT_FOUND", "Horario no encontrado.");
    if (sl.ymd < u.today()) throw Err("PAST_DATE", "La fecha ya pasó.");
    if (!req.patient || !String(req.patient.name || "").trim() || String(req.patient.phone || "").replace(/\D/g, "").length < 7) throw Err("INVALID_PATIENT", "Faltan nombre o teléfono.");
    var slot = slots(sl.ymd, sl.modality).filter(function (x) { return x.id === req.slotId; })[0];
    if (!slot) throw Err("SLOT_NOT_FOUND", "Horario no encontrado.");
    if (!slot.available) throw Err("SLOT_TAKEN", "Ese horario ya no está disponible.");
    var existing = CL.store.findPatientByPhone(req.patient.phone);
    if (existing) {
      var dup = S().appts.filter(function (a) { return a.patientId === existing.id && isActive(a) && a.start.slice(0, 10) === sl.ymd; })[0];
      if (dup) throw Err("DUPLICATE", "Ya existe una cita activa para ese teléfono ese día.", { code: dup.code });
    }
    var svc = service(req.service || "cardio");
    if (svc.modalities.indexOf(sl.modality) === -1) throw Err("INVALID_MODALITY", "Ese servicio no está disponible en esa modalidad.");

    var appt = CL.store.update(function (s) {
      var p = upsertPatient(s, req.patient, req.channel);
      if (p.segment.indexOf(sl.modality) === -1) p.segment.push(sl.modality);
      if (p.followUp) p.followUp = { status: "Cita agendada", next: sl.ymd, note: "" };
      var code = CL.store.nextCode();
      var now = new Date().toISOString();
      var a = {
        id: "apt-" + code.slice(3), code: code, patientId: p.id, modality: sl.modality, service: svc.id,
        start: slot.start, end: slot.end, status: auto() ? "confirmada" : "pendiente", channel: req.channel || "web",
        reason: String(req.reason || "").slice(0, 140), createdAt: now, confirmedAt: auto() ? now : null,
        history: [{ at: now, by: req.by || "Paciente", action: auto() ? "Reserva automática confirmada" : "Solicitud recibida (pendiente de confirmación)" }],
        reminders: [], demo: true, fresh: true
      };
      if (sl.modality === "online") a.tele = { link: "https://meet.ejemplo-demo.invalid/" + code.toLowerCase(), paid: false, instructionsRead: false, payRef: "" };
      if (auto()) scheduleReminders(a);
      if (PLAN.f.preconsulta) {
        var pre = { id: "pre-" + a.id, apptId: a.id, patientId: p.id, status: "pendiente", sentAt: now, submittedAt: null, via: "enlace de confirmación", data: null, demo: true };
        s.preconsultas.unshift(pre); a.preId = pre.id;
      }
      s.appts.push(a);
      CL.store.notify({ role: "secretaria", kind: "cita", link: "citas", text: (auto() ? "Nueva reserva confirmada: " : "Nueva solicitud pendiente: ") + p.name + " · " + u.relDay(sl.ymd) + " " + u.fmt("time", slot.start) });
      if (auto()) CL.store.notify({ role: "doctor", kind: "cita", link: "inicio", text: "Nueva cita en tu agenda: " + u.relDay(sl.ymd) + " " + u.fmt("time", slot.start) + " (" + sl.modality + ")" });
      return a;
    }, (auto() ? "Reserva automática " : "Solicitud ") + "desde " + (req.channel || "web"), req.by || "paciente");
    CL.notify.booked(appt);
    return appt;
  }

  function mutate(id, fn, logText, by) {
    return CL.store.update(function (s) {
      var a = s.appts.filter(function (x) { return x.id === id; })[0];
      if (!a) throw Err("NOT_FOUND", "Cita no encontrada.");
      fn(a, s);
      a.fresh = false;
      return a;
    }, logText, by);
  }

  function confirm(id, by) {
    var a = mutate(id, function (a) {
      if (a.status !== "pendiente") throw Err("INVALID_STATE", "La cita no está pendiente.");
      a.status = "confirmada"; a.confirmedAt = new Date().toISOString();
      a.history.push({ at: a.confirmedAt, by: by || "Secretaria", action: "Cita confirmada manualmente" });
      if (auto()) scheduleReminders(a);
    }, "Cita confirmada", by);
    CL.notify.confirmed(a);
    return a;
  }

  function cancel(id, by, reason, asPatient) {
    var a0 = CL.store.appt(id);
    if (!a0) throw Err("NOT_FOUND");
    if (asPatient && u.hoursUntil(a0.start) < S().config.cancelHours) throw Err("TOO_LATE", "Sólo se puede cancelar en línea hasta " + S().config.cancelHours + " horas antes. Escribe por WhatsApp.");
    var a = mutate(id, function (a) {
      if (!isActive(a)) throw Err("INVALID_STATE", "La cita ya no está activa.");
      a.status = "cancelada";
      a.history.push({ at: new Date().toISOString(), by: by || "Secretaria", action: "Cita cancelada" + (reason ? ": " + reason : "") });
      (a.reminders || []).forEach(function (r) { if (r.status === "programado") r.status = "omitido"; });
    }, "Cita cancelada", by);
    CL.store.update(function () { CL.store.notify({ role: "secretaria", kind: "cancel", link: "citas", text: "Cita cancelada: " + a.code + " (" + (by || "Secretaria") + ")" }); });
    CL.notify.cancelled(a, by);
    return a;
  }

  function reschedule(id, slotId, by) {
    var a0 = CL.store.appt(id), sl = parseSlot(slotId);
    if (!a0) throw Err("NOT_FOUND");
    var slot = slots(sl.ymd, sl.modality).filter(function (x) { return x.id === slotId; })[0];
    if (!slot) throw Err("SLOT_NOT_FOUND", "Horario no encontrado.");
    if (!slot.available) throw Err("SLOT_TAKEN", "Ese horario ya no está disponible.");
    var prev = a0.start;
    var a = mutate(id, function (a) {
      a.start = slot.start; a.end = slot.end; a.modality = sl.modality;
      if (a.status === "cancelada") a.status = auto() ? "confirmada" : "pendiente";
      a.history.push({ at: new Date().toISOString(), by: by || "Secretaria", action: "Reprogramada desde " + u.fmt("short", prev) + " " + u.fmt("time", prev) });
      if (auto() || a.status === "confirmada") { if (auto()) scheduleReminders(a); }
      if (sl.modality === "online" && !a.tele) a.tele = { link: "https://meet.ejemplo-demo.invalid/" + a.code.toLowerCase(), paid: false, instructionsRead: false, payRef: "" };
    }, "Cita reprogramada", by);
    CL.notify.rescheduled(a);
    return a;
  }

  function attendance(id, status, by) {
    return mutate(id, function (a) {
      a.status = status;
      a.history.push({ at: new Date().toISOString(), by: by || "Secretaria", action: status === "completada" ? "Marcada como atendida" : "Marcada como inasistencia" });
    }, status === "completada" ? "Consulta atendida" : "Inasistencia registrada", by);
  }

  /** Envía (simulado) los recordatorios programados con fecha <= limite. */
  function runReminders(untilMs) {
    var sent = [], due = S().appts.some(function (a) { return a.status === "confirmada" && (a.reminders || []).some(function (r) { return r.status === "programado" && new Date(r.at).getTime() <= untilMs; }); });
    if (!due) return 0;
    CL.store.update(function (s) {
      s.appts.forEach(function (a) {
        if (a.status !== "confirmada") return;
        (a.reminders || []).forEach(function (r) {
          if (r.status === "programado" && new Date(r.at).getTime() <= untilMs) {
            r.status = "enviado"; r.sentAt = new Date().toISOString();
            sent.push({ a: a, r: r });
          }
        });
      });
    }, null);
    sent.forEach(function (x) { CL.notify.reminder(x.a, x.r); });
    return sent.length;
  }

  /** Recordatorio manual (plan Esencial: la secretaria lo envía desde WhatsApp Business). */
  function manualReminder(id, by) {
    var a = CL.store.appt(id);
    CL.store.update(function () { a = CL.store.appt(id); a.history.push({ at: new Date().toISOString(), by: by || "Secretaria", action: "Recordatorio manual enviado (simulado)" }); });
    CL.notify.reminder(a, { label: "manual" });
  }

  function errorText(e) {
    switch (e && e.code) {
      case "PAST_DATE": return "Esa fecha ya pasó. Elige hoy o una fecha posterior.";
      case "SLOT_TAKEN": return "Ese horario acaba de ocuparse. Elige otro de los disponibles.";
      case "SLOT_NOT_FOUND": return "No encontramos ese horario. Vuelve a elegirlo.";
      case "DUPLICATE": return "Ya tienes una cita activa ese día (" + (e.extra && e.extra.code) + "). Para cambiarla, reprográmala en lugar de pedir otra.";
      case "INVALID_PATIENT": return "Escribe tu nombre y un teléfono válido.";
      case "INVALID_MODALITY": return "Ese servicio no se ofrece en esa modalidad.";
      case "TOO_LATE": return e.message;
      case "INVALID_STATE": return e.message;
      default: return "Ocurrió un problema inesperado en la demostración.";
    }
  }

  CL.agenda = {
    services: services, service: service, slots: slots, nextDays: nextDays, parseSlot: parseSlot, isActive: isActive,
    book: book, confirm: confirm, cancel: cancel, reschedule: reschedule, attendance: attendance,
    runReminders: runReminders, manualReminder: manualReminder, errorText: errorText, auto: auto, Err: Err
  };

  /* ==========================================================================
     CL.notify · mensajes SIMULADOS al paciente y avisos al equipo
     Nada sale del navegador: se registra en "comunicaciones" y se muestra un aviso.
     ========================================================================== */
  function addComm(a, kind, text, channel) {
    CL.store.update(function (s) {
      s.comms.unshift({ id: u.uid("c"), patientId: a.patientId, apptId: a.id, channel: channel || "whatsapp", kind: kind, text: text, at: new Date().toISOString(), status: "simulado" });
    });
  }
  function when(a) { return u.fmt("long", a.start) + " a las " + u.fmt("time", a.start); }
  function first(a) { var p = CL.store.patient(a.patientId); return p ? p.name.split(" ")[0] : ""; }
  var place = "Clínica Tierra Santa, piso 4, consultorio 413, Maturín";

  CL.notify = {
    templates: {
      received: function (a) { return "Hola " + first(a) + ", recibimos tu solicitud de cita (" + a.code + ") para el " + when(a) + ". Te confirmaremos por este medio. Cardiolandaeta."; },
      confirmed: function (a) { return "Hola " + first(a) + ", tu cita " + a.code + " está confirmada para el " + when(a) + (a.modality === "online" ? ". Es una consulta online: te enviaremos el enlace." : ". Dirección: " + place + ".") + " Cardiolandaeta."; },
      reminder: function (a) { return "Recordatorio: tienes cita con el Dr. César Landaeta el " + when(a) + (a.modality === "online" ? " (online)." : " en " + place + ".") + " Responde 1 para confirmar asistencia o 2 para reprogramar."; },
      cancelled: function (a) { return "Tu cita " + a.code + " del " + when(a) + " fue cancelada. Si quieres una nueva fecha, escríbenos."; },
      rescheduled: function (a) { return "Tu cita " + a.code + " se movió al " + when(a) + ". Cardiolandaeta."; }
    },
    booked: function (a) {
      var t = CL.notify.templates[auto() ? "confirmed" : "received"](a);
      addComm(a, auto() ? "Confirmación automática" : "Acuse de recibo", t);
      if (root.document) u.toast(auto() ? "Confirmación enviada al paciente por WhatsApp y correo." : "El paciente recibe un acuse de recibo y la secretaria un aviso.", { title: auto() ? "Reserva confirmada" : "Solicitud registrada", icon: "check", kind: "ok" });
    },
    confirmed: function (a) {
      addComm(a, "Confirmación", CL.notify.templates.confirmed(a));
      if (root.document) u.toast("Mensaje de confirmación preparado y enviado al paciente.", { title: "Cita " + a.code + " confirmada", icon: "check", kind: "ok" });
    },
    cancelled: function (a) {
      addComm(a, "Cancelación", CL.notify.templates.cancelled(a));
      if (root.document) u.toast("El horario quedó libre y se avisó al paciente.", { title: "Cita " + a.code + " cancelada", icon: "x" });
    },
    rescheduled: function (a) {
      addComm(a, "Reprogramación", CL.notify.templates.rescheduled(a));
      if (root.document) u.toast("Nuevo horario: " + when(a) + ".", { title: "Cita " + a.code + " reprogramada", icon: "calendar", kind: "ok" });
    },
    reminder: function (a, r) {
      addComm(a, "Recordatorio " + (r.label || ""), CL.notify.templates.reminder(a));
      if (root.document) u.toast(CL.store.patient(a.patientId).name + " · " + when(a), { title: "Recordatorio " + (r.label || "") + " enviado", icon: "bell", kind: "ok", ms: 3200 });
    },
    custom: function (a, kind, text, channel) { addComm(a, kind, text, channel); }
  };
})(typeof window !== "undefined" ? window : globalThis);
