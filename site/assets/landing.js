/* Landing de las demos: mapa de Google bajo demanda, guías para pacientes y
   medición SIMULADA de conversiones (Profesional e Integral). */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, F = window.CL_PLAN.f;

  /* Mapa: el iframe de Google sólo se carga cuando el paciente lo pide (privacidad y velocidad). */
  function map() {
    u.on(document, "click", "[data-load-map]", function (e, b) {
      var fig = b.closest("figure");
      var src = "https://www.google.com/maps?q=" + encodeURIComponent("Clínica Tierra Santa, Av. Fuerzas Armadas, Maturín, Monagas") + "&output=embed";
      fig.innerHTML = '<iframe class="map-embed" title="Mapa de Google: Clínica Tierra Santa, Maturín" src="' + src + '" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><figcaption>Ubicación según el perfil de Google Maps del doctor (por confirmar).</figcaption>';
    });
  }

  /* Guías de muestra: generales, sin indicaciones clínicas personalizadas. */
  var GUIDES = {
    holter: { title: "Holter de 24 y 48 horas", body: "<p>El Holter es un equipo pequeño que registra el ritmo del corazón de forma continua mientras haces tu vida normal.</p><h3>El día del estudio</h3><ul><li>Te colocan unos electrodos en el pecho conectados a un equipo portátil.</li><li>Sigue tus actividades habituales, salvo que el doctor te indique otra cosa.</li><li>Anota en un papel a qué hora sientes algo fuera de lo común y qué estabas haciendo.</li><li>Pregunta en el consultorio cómo cuidar el equipo durante el estudio.</li></ul>" },
    mapa: { title: "MAPA de 24 horas", body: "<p>El MAPA mide tu tensión arterial de forma automática varias veces a lo largo de un día completo.</p><h3>Qué esperar</h3><ul><li>Llevas un brazalete en el brazo conectado a un equipo pequeño.</li><li>El brazalete se infla solo cada cierto tiempo, también de noche.</li><li>Mantén el brazo quieto mientras mide.</li><li>Sigue las indicaciones que te dé el consultorio al colocarlo.</li></ul>" },
    online: { title: "Consulta online: cómo prepararte", body: "<p>La consulta online es una videollamada con el doctor.</p><h3>Antes de empezar</h3><ul><li>Busca un lugar tranquilo, con buena luz y señal estable.</li><li>Ten a mano tus estudios e informes anteriores.</li><li>Conéctate unos minutos antes con el enlace que recibes al confirmar.</li><li>Si la conexión falla, el consultorio te contactará por WhatsApp.</li></ul>" }
  };
  function guides() {
    u.on(document, "click", "[data-article]", function (e, b) {
      var g = GUIDES[b.getAttribute("data-article")]; if (!g) return;
      track("guia");
      u.modal({ title: g.title, body: '<div class="guide">' + g.body + '<p class="fine">Guía general de muestra, pendiente de revisión del doctor. No sustituye sus indicaciones.</p></div>',
        actions: '<a class="btn btn--small" href="citas/index.html">' + u.icon("calendar") + 'Reservar cita</a><button class="btn btn--small btn--ghost" value="cancel">Cerrar</button>' });
    });
  }

  /* Conversiones simuladas: cuenta clics en CTA dentro del estado de la demo (Métricas las muestra). */
  function track(kind) {
    if (!F.conversions) return;
    CL.store.update(function (s) { s.ui = s.ui || {}; s.ui.events = s.ui.events || {}; s.ui.events[kind] = (s.ui.events[kind] || 0) + 1; }, null, null, { silent: true });
  }
  function conversions() {
    track("visita");
    u.on(document, "click", "[data-track]", function (e, a) { track(a.getAttribute("data-track")); });
  }

  /* Asistente (Integral): botones que lo abren */
  function assistant() {
    u.on(document, "click", "[data-open-assistant]", function () {
      if (CL.assistantWidget && CL.assistantWidget.open) CL.assistantWidget.open();
    });
  }

  document.addEventListener("DOMContentLoaded", function () { CL.store.get(); map(); guides(); conversions(); assistant(); });
})();
