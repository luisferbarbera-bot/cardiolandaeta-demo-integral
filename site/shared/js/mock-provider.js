/* ==========================================================================
   MockCalendarProvider · DEMO, horarios ficticios
   - Sin red, sin cuentas, sin OAuth, sin Google Calendar.
   - Estado en memoria de la pestaña: se pierde al recargar. No guarda datos reales.
   - Horarios, días y duración son SIMULADOS; no son los del doctor.
   - Protección contra doble reserva sólo dentro de esta instancia (una pestaña).
     Dos pestañas o dos personas reales NO comparten estado: eso exige servidor
     con bloqueo transaccional (ver docs/demo-citas-integracion.md).
   ========================================================================== */
(function (root) {
  "use strict";

  var C = (typeof module !== "undefined" && module.exports) ? require("./calendar-provider.js") : root.CalendarContract;

  var DEFAULTS = {
    // Días hábiles simulados: 1 = lunes … 5 = viernes
    weekdays: [1, 2, 3, 4, 5],
    durationMin: 30,
    hours: {
      presencial: ["08:00", "08:30", "09:00", "09:30", "10:00", "10:30", "11:00", "11:30"],
      online: ["14:00", "14:30", "15:00", "15:30"]
    },
    // Ocupación ficticia determinista: ~1 de cada 4 horarios aparece ocupado
    busyEvery: 4,
    latencyMs: 250,
    horizonDays: 60
  };

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function addMinutes(hhmm, m) {
    var p = hhmm.split(":"), t = (+p[0]) * 60 + (+p[1]) + m;
    return pad(Math.floor(t / 60)) + ":" + pad(t % 60);
  }
  function hash(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function dayOfWeek(date) { return new Date(date + "T12:00:00-04:00").getUTCDay(); }
  function daysBetween(a, b) { return Math.round((new Date(b + "T12:00:00Z") - new Date(a + "T12:00:00Z")) / 864e5); }

  function MockCalendarProvider(options) {
    var o = {};
    for (var k in DEFAULTS) o[k] = DEFAULTS[k];
    for (var j in (options || {})) o[j] = options[j];
    this.opts = o;
    this.now = o.now || function () { return new Date(); };
    this.taken = {};        // slotId -> bookingId
    this.bookings = {};     // bookingId -> booking
    this.idem = {};         // idempotencyKey -> bookingId
    this.failNext = false;  // simula un error de conexión en la próxima llamada
    this.seq = 0;
  }

  MockCalendarProvider.prototype._wait = function () {
    var ms = this.opts.latencyMs;
    return new Promise(function (r) { setTimeout(r, ms); });
  };
  MockCalendarProvider.prototype._maybeFail = function () {
    if (this.failNext) { this.failNext = false; throw C.CalendarError("UNAVAILABLE", "Error de conexión simulado."); }
  };

  MockCalendarProvider.prototype._slotsFor = function (date, modality) {
    if (this.opts.weekdays.indexOf(dayOfWeek(date)) === -1) return [];
    var self = this, today = C.todayInCaracas(this.now()), nowMs = this.now().getTime();
    return this.opts.hours[modality].map(function (hhmm) {
      var id = date + "T" + hhmm + "|" + modality;
      var start = date + "T" + hhmm + ":00-04:00";
      var end = date + "T" + addMinutes(hhmm, self.opts.durationMin) + ":00-04:00";
      var seededBusy = hash(id) % self.opts.busyEvery === 0;
      var past = date === today && new Date(start).getTime() <= nowMs;
      return { id: id, start: start, end: end, modality: modality, available: !seededBusy && !past && !self.taken[id] };
    });
  };

  MockCalendarProvider.prototype.listAvailability = function (q) {
    var self = this;
    return this._wait().then(function () {
      self._maybeFail();
      if (!q || !C.isValidDate(q.date)) throw C.CalendarError("INVALID_DATE", "Fecha no válida.");
      if (C.MODALITIES.indexOf(q.modality) === -1) throw C.CalendarError("INVALID_MODALITY", "Modalidad no válida.");
      var today = C.todayInCaracas(self.now());
      if (q.date < today) throw C.CalendarError("PAST_DATE", "La fecha ya pasó.");
      var slots = daysBetween(today, q.date) > self.opts.horizonDays ? [] : self._slotsFor(q.date, q.modality);
      return { date: q.date, timeZone: C.TIME_ZONE, slots: slots };
    });
  };

  /** Reserva simulada. Revalida el horario en el momento de confirmar (como haría un servidor). */
  MockCalendarProvider.prototype.requestBooking = function (req) {
    var self = this;
    // La comprobación y la marca de "tomado" ocurren en el mismo turno síncrono:
    // dos llamadas seguidas al mismo slot nunca pasan ambas.
    try {
      if (req && req.idempotencyKey && self.idem[req.idempotencyKey]) {
        var prev = self.bookings[self.idem[req.idempotencyKey]];
        return self._wait().then(function () { return prev; });
      }
      self._maybeFail();
      var parts = String(req && req.slotId).split("|");
      var date = parts[0].slice(0, 10), modality = parts[1];
      if (!C.isValidDate(date) || C.MODALITIES.indexOf(modality) === -1) throw C.CalendarError("SLOT_NOT_FOUND", "Horario no encontrado.");
      if (date < C.todayInCaracas(self.now())) throw C.CalendarError("PAST_DATE", "La fecha ya pasó.");
      var slot = self._slotsFor(date, modality).filter(function (s) { return s.id === req.slotId; })[0];
      if (!slot) throw C.CalendarError("SLOT_NOT_FOUND", "Horario no encontrado.");
      if (!slot.available) throw C.CalendarError("SLOT_TAKEN", "Ese horario acaba de ocuparse.");

      var id = "DEMO-" + (++self.seq).toString().padStart(4, "0");
      self.taken[slot.id] = id;
      var booking = {
        bookingId: id, status: "simulated", slot: { id: slot.id, start: slot.start, end: slot.end },
        modality: modality, patient: { name: (req.patient && req.patient.name) || "Paciente Demo", demo: true },
        createdAt: self.now().toISOString()
      };
      self.bookings[id] = booking;
      if (req.idempotencyKey) self.idem[req.idempotencyKey] = id;
      return self._wait().then(function () { return booking; });
    } catch (e) {
      return self._wait().then(function () { throw e; });
    }
  };

  MockCalendarProvider.prototype.cancelBooking = function (bookingId) {
    var self = this;
    return this._wait().then(function () {
      self._maybeFail();
      var b = self.bookings[bookingId];
      if (!b || b.status === "cancelled") throw C.CalendarError("NOT_FOUND", "Solicitud no encontrada.");
      delete self.taken[b.slot.id];
      b.status = "cancelled";
      return { bookingId: bookingId, status: "cancelled" };
    });
  };

  /** Sólo demo: otra "persona" toma el horario justo antes de confirmar. */
  MockCalendarProvider.prototype.simulateConflict = function (slotId) { this.taken[slotId] = "OTRA-PERSONA"; };
  MockCalendarProvider.prototype.simulateErrorOnce = function () { this.failNext = true; };
  MockCalendarProvider.prototype.reset = function () { this.taken = {}; this.bookings = {}; this.idem = {}; this.failNext = false; this.seq = 0; };

  if (typeof module !== "undefined" && module.exports) module.exports = { MockCalendarProvider: MockCalendarProvider };
  else root.MockCalendarProvider = MockCalendarProvider;
})(typeof window !== "undefined" ? window : this);
