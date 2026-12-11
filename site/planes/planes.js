/* Página «Qué incluye este plan»: alcance, precios de la propuesta y matriz comparativa. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, PLAN = window.CL_PLAN;

  // Alcance tomado de las propuestas comerciales 1, 2 y 3.
  var INCLUDES = {
    esencial: [
      "Sitio web médico profesional, optimizado para celulares (cardiolandaeta.com)",
      "Perfil médico, especialidades, servicios presenciales y teleconsulta, preguntas frecuentes y contacto",
      "Formulario de solicitud de cita (presencial u online) con confirmación manual de la secretaria",
      "Preparado para Google Calendar y avisos por correo y WhatsApp Business",
      "WhatsApp Business: bienvenida, respuestas rápidas y enlace directo",
      "Optimización del perfil de Google Business Profile para búsquedas en Maturín",
      "Redes sociales: 8 publicaciones al mes en Instagram y Facebook, con calendario aprobado",
      "Reporte mensual sencillo de alcance e interacciones"
    ],
    profesional: [
      "Todo lo del Plan Esencial",
      "Secciones diferenciadas de consulta presencial y teleconsulta, recursos educativos y reseñas verificadas de Google",
      "Agenda automatizada: disponibilidad, confirmación instantánea y recordatorios automáticos",
      "WhatsApp con menú guiado que responde preguntas frecuentes y lleva a la agenda",
      "Autoencuesta móvil de preconsulta por enlace o código QR",
      "Base de pacientes (CRM ligero) con consentimiento, segmentos y acceso para doctor, secretaria y gerente",
      "Redes sociales: 12 publicaciones al mes, carruseles, reels y gestión básica de comunidad",
      "Reporte mensual de métricas y conversiones"
    ],
    integral: [
      "Todo lo del Plan Profesional",
      "Portal de teleconsulta: instrucciones, pago o confirmación y enlace de videollamada",
      "Asistente administrativo 24/7 en la web y WhatsApp, con derivación a la secretaria",
      "Preconsulta ampliada conectada con la cita y el perfil del paciente",
      "Módulo de informes médicos: datos precargados, validación del doctor, impresión y PDF",
      "CRM avanzado con seguimiento, recordatorios de control y comunicaciones con consentimiento",
      "Acceso por roles para doctor, secretaria y gerente, con respaldo controlado",
      "Redes sociales: 16 publicaciones al mes en Instagram, Facebook y TikTok, con reporte ejecutivo"
    ]
  };

  document.addEventListener("DOMContentLoaded", function () {
    u.$("[data-concept]").textContent = PLAN.concept;
    u.$("[data-tagline]").textContent = PLAN.tagline;
    u.$("[data-price]").innerHTML = "<div><dt>Implementación</dt><dd>" + u.esc(PLAN.price.impl) + "</dd></div><div><dt>Mensualidad</dt><dd>" + u.esc(PLAN.price.monthly) + "</dd></div><div><dt>Para iniciar</dt><dd>" + u.esc(PLAN.price.start) + "</dd></div>";
    u.$("[data-includes]").innerHTML = (INCLUDES[PLAN.id] || []).map(function (t) { return "<li>" + u.icon("check") + "<span>" + u.esc(t) + "</span></li>"; }).join("");
    u.$("[data-views]").innerHTML = PLAN.views.filter(function (v) { return v.id !== "planes"; }).map(function (v) {
      return '<a class="plan-view" href="' + u.esc(u.url(v.href)) + '">' + u.icon(v.icon) + "<span>" + u.esc(v.label) + "</span>" + u.icon("chevron", "plan-view__go") + "</a>";
    }).join("");
    var plans = PLAN.plans.slice().sort(function (a, b) { return a.level - b.level; });
    var col = function (p) { return p.id === PLAN.id ? ' class="is-current"' : ""; };
    u.$("[data-matrix]").innerHTML = '<caption class="sr-only">Funcionalidades de los planes Esencial, Profesional e Integral</caption><thead><tr><th scope="col">Funcionalidad</th>' +
      plans.map(function (p) { return '<th scope="col"' + col(p) + ">" + u.esc(p.name.replace("Plan ", "")) + (p.recommended ? ' <span class="rec">Recomendado</span>' : "") + (p.id === PLAN.id ? ' <span class="sr-only">(esta demo)</span>' : "") + "</th>"; }).join("") + "</tr></thead><tbody>" +
      PLAN.matrix.map(function (r) {
        return '<tr><th scope="row">' + u.esc(r[0]) + "</th>" + plans.map(function (p, i) { var v = r[i + 1]; return "<td" + col(p) + ">" + (v === "No" ? '<span class="no">No</span>' : v === "Sí" ? u.icon("check", "yes") + '<span class="sr-only">Sí</span>' : u.esc(v)) + "</td>"; }).join("") + "</tr>";
      }).join("") + "</tbody>";
  });
})();
