/* ==========================================================================
   CL.store · estado de la DEMO (datos ficticios) en localStorage
   - Una clave por plan, así las tres demos no se mezclan en el mismo navegador.
   - Cambios en una pestaña se reflejan en las demás (evento "storage"):
     útil en Zoom con la vista del paciente y el panel lado a lado.
   - Nunca guarda datos reales: los formularios piden datos ficticios y lo dicen.
   - En producción esto lo sustituye un backend con base de datos, auditoría y
     control de acceso real (ver docs/ARQUITECTURA.md).
   ========================================================================== */
(function (root) {
  "use strict";
  var CL = root.CL = root.CL || {};
  var PLAN = root.CL_PLAN || { id: "dev" };
  var KEY = "cl-demo-" + PLAN.id + "-v1";
  var VERSION = 1;
  var listeners = [];
  var state = null;
  var mem = {}; // respaldo si localStorage no está disponible

  function storage() {
    try { var t = "__cl"; root.localStorage.setItem(t, "1"); root.localStorage.removeItem(t); return root.localStorage; }
    catch (e) { return { getItem: function (k) { return mem[k] || null; }, setItem: function (k, v) { mem[k] = v; }, removeItem: function (k) { delete mem[k]; } }; }
  }
  var LS = storage();

  function load() {
    var raw = LS.getItem(KEY), s = null;
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    if (!s || s.v !== VERSION) s = fresh();
    else if (s.seedDay !== CL.u.today()) s = rebase(s);
    state = s;
    save(true);
    return s;
  }

  function fresh() { return CL.seed.build(PLAN); }

  /* Si la demo se abre otro día, se desplazan todas las fechas para que
     "hoy" siga teniendo citas y el panel no se vea vacío ni desfasado. */
  function rebase(s) {
    var shift = CL.u.daysBetween(s.seedDay, CL.u.today());
    if (!shift) return s;
    function mv(isoStr) { if (!isoStr) return isoStr; var d = CL.u.addDays(isoStr.slice(0, 10), shift); return d + isoStr.slice(10); }
    function mvTs(ts) { return ts ? new Date(new Date(ts).getTime() + shift * 864e5).toISOString() : ts; }
    s.appts.forEach(function (a) {
      a.start = mv(a.start); a.end = mv(a.end); a.createdAt = mvTs(a.createdAt); a.confirmedAt = mvTs(a.confirmedAt);
      (a.history || []).forEach(function (h) { h.at = mvTs(h.at); });
      (a.reminders || []).forEach(function (r) { r.at = mvTs(r.at); });
    });
    (s.config.blocks || []).forEach(function (b) { b.date = CL.u.addDays(b.date, shift); });
    ["comms", "notifs", "log", "chats"].forEach(function (k) { (s[k] || []).forEach(function (x) { x.at = mvTs(x.at); if (x.startedAt) x.startedAt = mvTs(x.startedAt); (x.messages || []).forEach(function (m) { if (m.at) m.at = mvTs(m.at); }); }); });
    s.patients.forEach(function (p) {
      p.createdAt = mvTs(p.createdAt);
      if (p.followUp && p.followUp.next) p.followUp.next = CL.u.addDays(p.followUp.next, shift);
      if (p.consent && p.consent.date) p.consent.date = mvTs(p.consent.date);
    });
    (s.preconsultas || []).forEach(function (x) { x.sentAt = mvTs(x.sentAt); x.submittedAt = mvTs(x.submittedAt); });
    (s.reports || []).forEach(function (x) { x.createdAt = mvTs(x.createdAt); x.updatedAt = mvTs(x.updatedAt); x.validatedAt = mvTs(x.validatedAt); });
    s.seedDay = CL.u.today();
    return s;
  }

  function save(silent) {
    try { LS.setItem(KEY, JSON.stringify(state)); } catch (e) { /* cuota llena: la demo sigue en memoria */ }
    if (!silent) emit({ type: "local" });
  }
  function emit(ev) { listeners.slice().forEach(function (fn) { try { fn(state, ev); } catch (e) { console.error(e); } }); }

  root.addEventListener && root.addEventListener("storage", function (e) {
    if (e.key !== KEY) return;
    if (!e.newValue) { state = fresh(); save(true); emit({ type: "reset" }); return; }
    try { state = JSON.parse(e.newValue); emit({ type: "remote" }); } catch (err) { /* ignorar */ }
  });

  var store = {
    KEY: KEY,
    get: function () { return state || load(); },
    /** Muta el estado dentro de fn(state) y guarda. Devuelve lo que devuelva fn. */
    /** opts.silent: guarda sin avisar a los oyentes de esta pestaña (p. ej. autoguardado mientras se escribe). */
    update: function (fn, logText, who, opts) {
      var s = store.get();
      var out = fn(s);
      if (logText) s.log.unshift({ at: new Date().toISOString(), who: who || store.role(), text: logText });
      if (s.log.length > 200) s.log.length = 200;
      save(opts && opts.silent);
      return out;
    },
    on: function (fn) { listeners.push(fn); return function () { listeners = listeners.filter(function (f) { return f !== fn; }); }; },
    reset: function () { state = fresh(); save(true); emit({ type: "reset" }); },

    /* --- Rol simulado del panel (no es control de acceso real) --- */
    role: function () { return (store.get().ui && store.get().ui.role) || "secretaria"; },
    setRole: function (r) { store.update(function (s) { s.ui = s.ui || {}; s.ui.role = r; }); },

    /* --- Consultas frecuentes --- */
    patient: function (id) { return store.get().patients.filter(function (p) { return p.id === id; })[0] || null; },
    appt: function (id) { return store.get().appts.filter(function (a) { return a.id === id || a.code === id; })[0] || null; },
    pre: function (id) { return (store.get().preconsultas || []).filter(function (p) { return p.id === id; })[0] || null; },
    preFor: function (apptId) { return (store.get().preconsultas || []).filter(function (p) { return p.apptId === apptId; })[0] || null; },
    reportFor: function (apptId) { return (store.get().reports || []).filter(function (r) { return r.apptId === apptId; })[0] || null; },
    apptsOn: function (ymd) {
      return store.get().appts.filter(function (a) { return a.start.slice(0, 10) === ymd; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; });
    },
    apptsOf: function (patientId) {
      return store.get().appts.filter(function (a) { return a.patientId === patientId; }).sort(function (a, b) { return a.start < b.start ? 1 : -1; });
    },
    commsOf: function (patientId) { return store.get().comms.filter(function (c) { return c.patientId === patientId; }); },
    findPatientByPhone: function (phone) {
      var n = String(phone || "").replace(/\D/g, "").slice(-10);
      if (n.length < 7) return null;
      return store.get().patients.filter(function (p) { return String(p.phone).replace(/\D/g, "").slice(-10) === n; })[0] || null;
    },
    nextCode: function () {
      var s = store.get(); s.seq = (s.seq || 100) + 1; return "CL-" + s.seq;
    },
    notify: function (n) {
      store.get().notifs.unshift({ id: CL.u.uid("n"), at: new Date().toISOString(), role: n.role || "secretaria", text: n.text, link: n.link || "", read: false, kind: n.kind || "info" });
      if (store.get().notifs.length > 80) store.get().notifs.length = 80;
    }
  };

  CL.store = store;
})(typeof window !== "undefined" ? window : globalThis);
