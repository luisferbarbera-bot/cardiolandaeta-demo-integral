/* ==========================================================================
   CalendarProvider · contrato de agenda (DEMO)
   --------------------------------------------------------------------------
   La interfaz de la demo sólo habla con este contrato. Hoy lo implementa
   MockCalendarProvider (mock-provider.js), sin red ni cuentas. En el futuro
   lo podría implementar un backend propio (ver docs/demo-citas-integracion.md).

   listAvailability({ date: "YYYY-MM-DD", modality: "presencial"|"online" })
     -> Promise<{ date, timeZone, slots: Slot[] }>
   requestBooking({ slotId, modality, patient, idempotencyKey })
     -> Promise<Booking>            (estado "simulated" en el mock)
   cancelBooking(bookingId)
     -> Promise<{ bookingId, status: "cancelled" }>

   Slot    = { id, start, end, modality, available }   (ISO 8601 con -04:00)
   Booking = { bookingId, status, slot, modality, patient, createdAt }

   Errores: CalendarError con code
     PAST_DATE · INVALID_DATE · INVALID_MODALITY · SLOT_TAKEN · SLOT_NOT_FOUND
     NOT_FOUND · UNAVAILABLE (error simulado de conexión)
   ========================================================================== */
(function (root) {
  "use strict";

  var TIME_ZONE = "America/Caracas"; // UTC-4 todo el año (Venezuela no usa horario de verano)
  var MODALITIES = ["presencial", "online"];

  function CalendarError(code, message) {
    var e = new Error(message || code);
    e.name = "CalendarError";
    e.code = code;
    return e;
  }

  /** Fecha de hoy (YYYY-MM-DD) en America/Caracas, sin depender de la zona del navegador. */
  function todayInCaracas(now) {
    var parts = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(now || new Date());
    var get = function (t) { return parts.filter(function (p) { return p.type === t; })[0].value; };
    return get("year") + "-" + get("month") + "-" + get("day");
  }

  function isValidDate(s) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var d = new Date(s + "T12:00:00-04:00");
    return !isNaN(d) && d.toISOString().slice(0, 10) === s;
  }

  var api = { TIME_ZONE: TIME_ZONE, MODALITIES: MODALITIES, CalendarError: CalendarError, todayInCaracas: todayInCaracas, isValidDate: isValidDate };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CalendarContract = api;
})(typeof window !== "undefined" ? window : this);
