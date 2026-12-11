/* @min:3 — Burbuja del asistente administrativo en la web pública (Plan Integral)
   Requiere: util.js, seed.js, store.js, agenda.js, asistente.js.
   Se abre sola con ?asistente=1. Accesible: role="dialog", Escape cierra y
   devuelve el foco, registro con aria-live. Simulación controlada: lo dice. */
(function (root) {
  "use strict";
  var CL = root.CL, u = CL.u;
  var fab, box, log, input, engine, lastFocus;

  function rich(t) { return u.esc(t).replace(/\*([^*\n]+)\*/g, "<strong>$1</strong>"); }
  function scroll() { log.scrollTop = log.scrollHeight; }
  function lockChips() { u.$$(".asst-chip", log).forEach(function (b) { b.disabled = true; }); }

  function addMsg(who, m) {
    var w = document.createElement("div");
    w.className = "asst-msg asst-msg--" + who + (m.kind === "urgent" ? " asst-msg--urgent" : m.kind === "guard" ? " asst-msg--guard" : "");
    var h = '<div class="asst-msg__b">' + (who === "bot" ? '<span class="sr-only">Asistente: </span>' : '<span class="sr-only">Tú: </span>') + rich(m.text) + "</div>";
    if (m.link) h += '<a class="asst-link" href="' + u.esc(m.link.external ? m.link.href : u.url(m.link.href)) + '"' + (m.link.external ? ' target="_blank" rel="noopener"' : "") + ">" + u.icon(m.link.external ? "pin" : "link") + u.esc(m.link.label) + "</a>";
    var chips = (m.slots || []).concat(m.chips || []);
    if (chips.length) h += '<div class="asst-chips" role="group" aria-label="' + (m.slots && m.slots.length ? "Horarios disponibles" : "Sugerencias") + '">' + chips.map(function (c) {
      return '<button type="button" class="asst-chip" data-v="' + u.esc(c.value) + '" data-l="' + u.esc(c.label) + '">' + u.esc(c.label) + "</button>";
    }).join("") + "</div>";
    w.innerHTML = h; log.appendChild(w); scroll();
  }

  function send(value, label) {
    value = String(value || "").trim(); if (!value) return;
    lockChips();
    addMsg("user", { text: label || value });
    var t = document.createElement("div"); t.className = "asst-typing"; t.setAttribute("aria-label", "El asistente está escribiendo"); t.innerHTML = "<i></i><i></i><i></i>";
    log.appendChild(t); scroll();
    engine.send(value).then(function (r) { t.remove(); r.messages.forEach(function (m) { addMsg("bot", m); }); });
  }

  function build() {
    fab = document.createElement("button");
    fab.type = "button"; fab.className = "asst-fab"; fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-controls", "asst");
    fab.innerHTML = '<span class="asst-dot" aria-hidden="true"></span>' + u.icon("bot") + "<span>Asistente de citas</span>";
    fab.setAttribute("aria-label", "Abrir asistente administrativo");

    box = document.createElement("section");
    box.id = "asst"; box.className = "asst"; box.hidden = true;
    box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "false"); box.setAttribute("aria-labelledby", "asst-title");
    box.innerHTML =
      '<header class="asst__head"><img src="' + u.url("assets/media/logo-cl.png") + '" alt=""><div><strong id="asst-title">Asistente administrativo · Cardiolandaeta</strong><small><span class="asst-dot" aria-hidden="true"></span>En línea · citas, ubicación y servicios</small></div>' +
      '<button type="button" class="icon-btn" data-asst-close aria-label="Cerrar asistente">' + u.icon("x") + "</button></header>" +
      '<p class="asst__note">Simulación controlada para la demo — sólo temas administrativos. No da consejos médicos.</p>' +
      '<div class="asst__log" role="log" aria-live="polite" aria-label="Conversación con el asistente"></div>' +
      '<form class="asst__form" autocomplete="off"><label class="sr-only" for="asst-in">Escribe tu mensaje</label><input id="asst-in" class="input" type="text" maxlength="300" placeholder="Escribe tu consulta…"><button class="asst__send" type="submit" aria-label="Enviar">' + u.icon("send") + "</button></form>" +
      '<p class="asst__foot">En una emergencia, acude a la emergencia más cercana.</p>';
    document.body.appendChild(fab); document.body.appendChild(box);
    log = u.$(".asst__log", box); input = u.$("#asst-in", box);

    fab.addEventListener("click", open);
    u.$("[data-asst-close]", box).addEventListener("click", close);
    u.$(".asst__form", box).addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; send(v); });
    u.on(log, "click", ".asst-chip", function (e, b) { if (!b.disabled) send(b.getAttribute("data-v"), b.getAttribute("data-l")); });
    box.addEventListener("keydown", function (e) { if (e.key === "Escape") { e.stopPropagation(); close(); } });
  }

  function open() {
    if (!engine) { engine = CL.assistant.create({ channel: "asistente" }); engine.welcome().forEach(function (m) { addMsg("bot", m); }); }
    lastFocus = document.activeElement;
    box.hidden = false; box.classList.add("is-entering");
    requestAnimationFrame(function () { box.classList.remove("is-entering"); });
    fab.setAttribute("aria-expanded", "true");
    input.focus();
  }
  function close() {
    box.hidden = true; fab.setAttribute("aria-expanded", "false");
    (lastFocus && lastFocus !== document.body ? lastFocus : fab).focus();
  }

  document.addEventListener("DOMContentLoaded", function () {
    if (!CL.assistant) return;
    build();
    if (u.qs("asistente") === "1") open();
  });
  CL.assistantWidget = { open: function () { open(); }, close: function () { close(); }, send: function (v) { send(v); } };
})(window);
