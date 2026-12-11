# Reutilización de las propuestas A y B (ronda 1, 6–7 dic 2026)

**Base elegida: Propuesta A «consulta contemporánea»**, la recomendada en la ronda 1 (`docs/comparacion.md` del proyecto original): blanca, ordenada, legible para todas las edades y la más cercana al pedido de «página sencilla». La B (editorial cálida) no se usó en estas demos.

## Reutilizado sin cambios
- Tokens de marca (`assets/base.css`), fuente Plus Jakarta Sans autoalojada, sprite de iconos lineales.
- Piezas del LAB ya portadas a vanilla (`assets/lab.css/js`: revelado 23a, FAQ 25, NumberTicker 66, apilado 73, tarjeta de relleno 80).
- Hero, accesos rápidos, servicios (10, en 3 grupos), perfil, formación y trayectoria, FAQ, ubicación con croquis, aviso de urgencias, footer y barra móvil de la Propuesta A.
- Fotografías y video derivados de `04_Media` (`assets/media`), con los mismos criterios de la ronda 2 (sin `IMG_3254`, sin `equipo.jpg` en las demos).
- Lógica del `MockCalendarProvider` (zona America/Caracas, códigos de error, revalidación al confirmar) → evolucionada a `CL.agenda`.

## Modificado (mínimo)
- CTAs de cita: de WhatsApp a la agenda de la demo (WhatsApp se mantiene como segunda opción).
- Barra de revisión amarilla y etiquetas «Por confirmar» ocultas en la vista del paciente (los pendientes están en la guía).
- Pie: «Demostración comercial preparada por ULARION».

## Nuevo
Agenda, panel, simuladores, preconsulta, CRM, teleconsulta, asistente, informes, redes, métricas, modo presentación y documentación (según plan).

Los proyectos originales A y B siguen intactos en `~/ularion-cardiolandaeta`.
