/* Generado por tools/build.mjs · no editar a mano. Alcance de esta demo. */
window.CL_PLAN = {
  "id": "integral",
  "level": 3,
  "name": "Plan Integral",
  "concept": "Transformación digital del consultorio",
  "tagline": "Asistente administrativo 24/7, teleconsulta, preconsulta conectada e informes médicos en PDF.",
  "price": {
    "impl": "$1,450",
    "monthly": "$380 / mes",
    "start": "$1,450 en 3 cuotas"
  },
  "f": {
    "booking": "auto",
    "whatsapp": "ai",
    "preconsulta": 2,
    "crm": 2,
    "dashboard": 3,
    "roles": 3,
    "tele": 3,
    "assistant": true,
    "reports": true,
    "followup": 3,
    "reminders": "auto",
    "posts": 16,
    "networks": [
      "Instagram",
      "Facebook",
      "TikTok"
    ],
    "reviews": true,
    "articles": true,
    "conversions": true
  },
  "views": [
    {
      "id": "web",
      "label": "Vista del paciente (web)",
      "href": "index.html",
      "icon": "home",
      "min": 1
    },
    {
      "id": "citas",
      "label": "Sistema de citas",
      "href": "citas/index.html",
      "icon": "calendar",
      "min": 1
    },
    {
      "id": "whatsapp",
      "label": "Simulador de WhatsApp",
      "href": "whatsapp/index.html",
      "icon": "chat",
      "min": 1
    },
    {
      "id": "asistente",
      "label": "Asistente administrativo (IA)",
      "href": "index.html?asistente=1",
      "icon": "bot",
      "min": 3
    },
    {
      "id": "preconsulta",
      "label": "Preconsulta móvil",
      "href": "preconsulta/index.html",
      "icon": "clipboard",
      "min": 2
    },
    {
      "id": "teleconsulta",
      "label": "Portal de teleconsulta",
      "href": "teleconsulta/index.html",
      "icon": "video",
      "min": 3
    },
    {
      "id": "secretaria",
      "label": "Panel · Secretaria",
      "href": "panel/index.html?rol=secretaria#/inicio",
      "icon": "inbox",
      "min": 1
    },
    {
      "id": "doctor",
      "label": "Panel · Doctor",
      "href": "panel/index.html?rol=doctor#/inicio",
      "icon": "steth",
      "min": 1
    },
    {
      "id": "gerente",
      "label": "Panel · Gerente",
      "href": "panel/index.html?rol=gerente#/inicio",
      "icon": "chart",
      "min": 1
    },
    {
      "id": "crm",
      "label": "CRM de pacientes",
      "href": "panel/index.html?rol=secretaria#/pacientes",
      "icon": "users",
      "min": 2
    },
    {
      "id": "informes",
      "label": "Informes médicos",
      "href": "panel/index.html?rol=doctor#/informes",
      "icon": "file",
      "min": 3
    },
    {
      "id": "redes",
      "label": "Redes sociales y contenido",
      "href": "panel/index.html?rol=gerente#/redes",
      "icon": "megaphone",
      "min": 1
    },
    {
      "id": "metricas",
      "label": "Métricas",
      "href": "panel/index.html?rol=gerente#/metricas",
      "icon": "chart",
      "min": 1
    },
    {
      "id": "integraciones",
      "label": "Integraciones (simuladas)",
      "href": "panel/index.html?rol=gerente#/integraciones",
      "icon": "link",
      "min": 1
    },
    {
      "id": "planes",
      "label": "Qué incluye este plan",
      "href": "planes/index.html",
      "icon": "layers",
      "min": 1
    }
  ],
  "tour": [
    {
      "title": "El paciente encuentra Cardiolandaeta",
      "text": "La misma web sencilla, con acceso a teleconsulta, preconsulta y asistente.",
      "href": "index.html"
    },
    {
      "title": "Asistente administrativo",
      "text": "Responde dudas administrativas, consulta disponibilidad y agenda. No da consejos médicos.",
      "href": "index.html?asistente=1"
    },
    {
      "title": "Reserva una cita",
      "text": "Desde el asistente o desde la agenda. Confirmación y recordatorios automáticos.",
      "href": "citas/index.html"
    },
    {
      "title": "Completa la preconsulta",
      "text": "Datos y antecedentes básicos desde el celular, asociados a su cita.",
      "href": "preconsulta/index.html?cita={cita}"
    },
    {
      "title": "El doctor recibe la información",
      "text": "Agenda del día con las preconsultas listas para revisar.",
      "href": "panel/index.html?rol=doctor#/inicio"
    },
    {
      "title": "Prepara su informe",
      "text": "Plantilla con los datos ya cargados. El doctor completa y edita su parte.",
      "href": "panel/index.html?rol=doctor#/informes"
    },
    {
      "title": "Valida y exporta el PDF",
      "text": "Validación explícita del doctor, vista de impresión y PDF.",
      "href": "panel/index.html?rol=doctor#/informes"
    },
    {
      "title": "Seguimiento administrativo",
      "text": "Controles pendientes, recordatorios y comunicaciones con consentimiento.",
      "href": "panel/index.html?rol=secretaria#/pacientes"
    },
    {
      "title": "Teleconsulta",
      "text": "Instrucciones, pago simulado y enlace de videollamada en un solo lugar.",
      "href": "teleconsulta/index.html"
    },
    {
      "title": "Vista del gerente",
      "text": "Indicadores agregados, canales y contenido, sin acceso a datos clínicos.",
      "href": "panel/index.html?rol=gerente#/metricas"
    },
    {
      "title": "Qué incluye el Plan Integral",
      "text": "Resumen del alcance completo.",
      "href": "planes/index.html"
    }
  ],
  "matrix": [
    [
      "Landing page existente",
      "Sí",
      "Sí",
      "Sí"
    ],
    [
      "Identidad gráfica y fotografías",
      "Sí",
      "Sí",
      "Sí"
    ],
    [
      "Google Maps",
      "Sí",
      "Sí",
      "Sí"
    ],
    [
      "Google Business Profile",
      "Sí",
      "Sí",
      "Sí"
    ],
    [
      "WhatsApp Business",
      "Básico",
      "Automatizado",
      "Agente administrativo IA"
    ],
    [
      "Solicitud de citas",
      "Manual",
      "Automática simulada",
      "Automática simulada"
    ],
    [
      "Calendario",
      "Básico",
      "Avanzado",
      "Avanzado"
    ],
    [
      "Confirmación de citas",
      "Manual",
      "Automatizada",
      "Automatizada"
    ],
    [
      "Recordatorios",
      "Básicos/manuales",
      "Automáticos simulados",
      "Automáticos simulados"
    ],
    [
      "Preconsulta",
      "No",
      "Básica",
      "Ampliada"
    ],
    [
      "CRM",
      "No",
      "Ligero",
      "Avanzado"
    ],
    [
      "Dashboard",
      "Básico",
      "Operativo",
      "Integral"
    ],
    [
      "Acceso por roles",
      "Básico",
      "Simulado",
      "Ampliado"
    ],
    [
      "Consultas online",
      "Solicitud",
      "Gestión de citas",
      "Flujo avanzado"
    ],
    [
      "Agente de inteligencia artificial",
      "No",
      "No",
      "Sí"
    ],
    [
      "Generación de informes médicos",
      "No",
      "No",
      "Sí"
    ],
    [
      "Exportación de informes PDF",
      "No",
      "No",
      "Sí"
    ],
    [
      "Seguimiento administrativo",
      "Básico",
      "Intermedio",
      "Avanzado"
    ],
    [
      "Publicaciones mensuales",
      "8",
      "12",
      "16"
    ]
  ],
  "plans": [
    {
      "id": "esencial",
      "name": "Plan Esencial",
      "concept": "Presencia digital y accesibilidad",
      "level": 1,
      "recommended": false
    },
    {
      "id": "profesional",
      "name": "Plan Profesional",
      "concept": "Automatización y ahorro de tiempo",
      "level": 2,
      "recommended": true
    },
    {
      "id": "integral",
      "name": "Plan Integral",
      "concept": "Transformación digital del consultorio",
      "level": 3,
      "recommended": false
    }
  ]
};
