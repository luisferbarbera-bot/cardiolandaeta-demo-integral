# Arquitectura · Plan Integral

## Estructura
```
site/
  index.html              Web pública (Propuesta A reutilizada + bloques del plan)
  citas/                  Flujo de cita del paciente
  whatsapp/               Simulador de WhatsApp Business
  preconsulta/             Autoencuesta móvil
  teleconsulta/            Portal de teleconsulta
  planes/                 Qué incluye el plan + matriz comparativa
  panel/                  Panel del consultorio (shell + modules/*.js, uno por sección)
  shared/js/              Núcleo: util, seed (datos ficticios), store (estado), agenda (reglas), dock (modo presentación), asistente
  shared/css/demo.css     Componentes de interfaz con la marca del cliente
  assets/                 Tokens de marca, fuente Plus Jakarta Sans (OFL), iconos, fotos optimizadas (AVIF/JPEG)
tests/                    Pruebas jsdom (smoke + recorridos)
```

## Decisiones
- **Mismo stack que las propuestas A/B:** HTML + CSS + JavaScript sin framework ni build. Funciona con `file://`, pesa poco y no hace peticiones a terceros (el mapa de Google se carga sólo si el paciente lo pide).
- **Scripts clásicos (ES5, `window.CL`)**, no módulos ES, para que todo funcione al abrir el archivo.
- **Un solo estado** (`CL.store`, `localStorage` con clave `cl-demo-integral-v1`): todas las vistas leen y escriben ahí, por eso la cita creada por el paciente aparece en el panel, en el CRM, en la preconsulta y en el informe. Las fechas se generan alrededor de «hoy» y se desplazan si la demo se abre otro día.
- **Contrato de agenda** (`CL.agenda`): `slots`, `book`, `confirm`, `cancel`, `reschedule`, `runReminders`, con los mismos códigos de error que el `CalendarProvider` de la ronda 1 (`SLOT_TAKEN`, `PAST_DATE`, `DUPLICATE`, `TOO_LATE`…). Zona horaria fija America/Caracas.
- **Módulos del panel**: cada archivo de `panel/modules/` se registra con `CL.panel.register({ id, roles, render })`. El plan decide qué archivos existen; el rol decide qué se ve.
- **Separación de datos**: contacto y marketing (CRM) separados de datos clínicos (preconsulta, informes). La secretaria y el gerente no ven contenido clínico.

## Origen
Generado desde el espacio de trabajo común `ularion-cardiolandaeta-demos` (`src/` + `tools/build.mjs`), que produce las tres demos con los mismos componentes y quita lo que no corresponde a cada plan (`plans.config.mjs`). Este repositorio contiene el código legible del plan, listo para revisar o desplegar.

## Paso a producción (resumen)
1. Backend con base de datos, autenticación por usuario y permisos por rol aplicados en el servidor; registro de auditoría.
2. Sustituir `CL.store` por llamadas a la API, manteniendo el contrato de `CL.agenda`.
3. Bloqueo transaccional de horarios; Google Calendar como espejo.
4. WhatsApp Business Platform con plantillas aprobadas; modelo de IA con instrucciones de sistema, herramientas sólo administrativas y revisión humana.
5. Hosting con HTTPS, copias de respaldo y política de privacidad; eliminar `dock.js`, `seed.js` y las marcas de demo.
