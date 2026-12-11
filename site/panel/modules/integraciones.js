/* Panel · Integraciones: qué está simulado en la demo y qué haría falta para conectarlo de verdad. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, PLAN = window.CL_PLAN, F = PLAN.f;

  var ITEMS = [
    { icon: "calendar", name: "Google Calendar", min: 1, demo: F.booking === "auto" ? "Cada reserva confirmada se crearía como evento; los bloqueos del calendario quitarían disponibilidad." : "Al confirmar una solicitud se crearía el evento en el calendario del consultorio.",
      needs: ["Cuenta de Google Workspace del consultorio", "Calendario dedicado a la agenda", "Autorización OAuth de una cuenta de servicio", "Backend que bloquee horarios para evitar duplicados"] },
    { icon: "chat", name: "WhatsApp Business", min: 1, demo: F.whatsapp === "basic" ? "Botón de contacto, bienvenida y respuestas rápidas configuradas en la app de WhatsApp Business." : "Mensajes automáticos (confirmación, recordatorios, menú) enviados por la API oficial.",
      needs: F.whatsapp === "basic" ? ["Número del consultorio con WhatsApp Business", "Perfil de empresa verificado", "Textos aprobados por el doctor"] : ["WhatsApp Business Platform (API de Meta) o proveedor autorizado", "Plantillas de mensajes aprobadas por Meta", "Número dedicado", "Costo por conversación según tarifa de Meta"] },
    { icon: "pin", name: "Google Business Profile y Maps", min: 1, demo: "Perfil optimizado con servicios, fotos y enlace a la agenda. El mapa de la web se carga sólo si el paciente lo pide.",
      needs: ["Acceso de administrador al perfil del doctor", "Confirmar dirección, teléfono y horario"] },
    { icon: "mail", name: "Correo de confirmación", min: 1, demo: "Copia de la confirmación por correo cuando el paciente lo deja.",
      needs: ["Dominio cardiolandaeta.com en Google Workspace", "Registros SPF/DKIM configurados por el administrador del dominio"] },
    { icon: "clipboard", name: "Preconsulta y base de pacientes", min: 2, demo: "Formulario móvil y CRM con permisos por rol, guardados en el entorno privado del consultorio.",
      needs: ["Google Workspace del consultorio (Drive/Sheets o base de datos privada)", "Permisos por usuario: doctor, secretaria y gerente", "Formulario definitivo validado por el doctor", "Política de privacidad y consentimiento"] },
    { icon: "chart", name: "Medición de conversiones", min: 2, demo: "Visitas, clics de cita/WhatsApp y reservas por canal (simulado en la demo).",
      needs: ["Herramienta de analítica respetuosa de la privacidad", "Aviso de cookies si aplica", "Enlaces con parámetros por red social"] },
    { icon: "bot", name: "Modelo de inteligencia artificial", min: 3, demo: "Asistente administrativo con instrucciones fijas y herramientas de agenda. En la demo es una simulación controlada por reglas.",
      needs: ["Proveedor de IA con acuerdo de tratamiento de datos", "Instrucciones de sistema y límites aprobados", "Herramientas sólo administrativas (agenda, ubicación)", "Revisión humana de conversaciones derivadas", "Sin datos clínicos en el modelo"] },
    { icon: "video", name: "Videollamada y pago", min: 3, demo: "Enlace de videollamada y referencia de pago de ejemplo; no se crea ninguna sala ni se procesa ningún cobro.",
      needs: ["Cuenta de videollamada del consultorio (p. ej. Google Meet)", "Método de cobro definido por el consultorio", "Conciliación manual o automática del pago"] },
    { icon: "file", name: "Informes médicos y respaldo", min: 3, demo: "Plantilla provisional, edición, validación del doctor y PDF.",
      needs: ["Formato real del informe del doctor", "Almacenamiento cifrado con control de acceso", "Copias de respaldo controladas", "Sesión técnica previa de seguridad y confidencialidad"] }
  ];

  function render(el, c) {
    var items = ITEMS.filter(function (i) { return i.min <= PLAN.level; });
    el.innerHTML = '<div class="view-intro"><p>En esta demostración <strong>ninguna integración está conectada</strong>: todo funciona dentro del navegador con datos ficticios. Estas son las conexiones previstas en el ' + u.esc(PLAN.name) + " y lo que se necesita para activarlas.</p></div>" +
      '<div class="integ">' + items.map(function (i) {
        return '<article class="card"><h3>' + u.icon(i.icon) + u.esc(i.name) + '</h3><p><span class="st st--pendiente">Simulada en la demo</span></p><p>' + u.esc(i.demo) + '</p><p class="label">Para activarla</p><ul>' + i.needs.map(function (n) { return "<li>" + u.esc(n) + "</li>"; }).join("") + "</ul></article>";
      }).join("") + "</div>" +
      '<p class="sim-note">' + u.icon("shield") + "<span>Usar Google Workspace o servicios privados no garantiza por sí solo el cumplimiento de las obligaciones de confidencialidad médica: se definen permisos, acuerdos y procedimientos en la fase de implementación.</span></p>";
  }

  CL.panel.register({ id: "integraciones", title: "Integraciones", icon: "link", group: "Gestión", order: 95, render: render });
})();
