# Inventario de funcionalidades · Plan Integral

Estado al 2026-12-10. «Funcional» = se puede usar de punta a punta dentro de la demo (datos ficticios en el navegador). «Simulado» = reproduce la experiencia sin conectar el servicio real.

| Funcionalidad | Estado | Detalle |
|---|---|---|
| Plataforma web | Funcional | Todo lo del Profesional + bloque «Tu consulta de principio a fin» con asistente, preconsulta, teleconsulta y seguimiento. |
| Asistente administrativo («IA») | SIMULACIÓN controlada por reglas | Web y WhatsApp: dudas administrativas, disponibilidad, agendar, reprogramar, cancelar, derivar a la secretaria, aviso de urgencia. Declina preguntas clínicas. No hay modelo de IA conectado en la demo. |
| Portal de teleconsulta | Simulado | Instrucciones con confirmación de lectura, pago simulado (sin cobro), enlace de videollamada ficticio, sala simulada, estado y recordatorios. |
| Preconsulta ampliada | Funcional | Además antecedentes básicos, dispositivo, medicamentos y alergias (campos de ejemplo). Conectada a cita, perfil e informe. |
| Informes médicos | Funcional (plantilla provisional) | Crear desde la cita con datos precargados, editar, autoguardar, revisión, validación explícita del doctor, versiones, vista de impresión y PDF. No genera texto clínico. |
| CRM avanzado y seguimiento | Funcional (datos ficticios) | Estados de seguimiento, próximos controles, recordatorios de control, campañas educativas sólo con consentimiento, indicadores. |
| Panel integral por roles | Simulado | Doctor (agenda, preconsultas, informes), secretaria (operación, sin informes ni datos clínicos), gerente (agregados, canales, contenido, actividad). |
| Redes integrales | Maqueta + datos simulados | Calendario de 16 piezas/mes (IG, FB y TikTok), reels, carruseles, guiones para el doctor, reporte ejecutivo. |
| Métricas integrales | Datos simulados | Conversiones, canales, conversaciones del asistente, derivaciones, teleconsultas, informes (sólo conteos) y actividad. |

## Funcionalidades simuladas (decirlo en la reunión)
- Envío de WhatsApp, correo y recordatorios: se registran en «comunicaciones» y se muestran como aviso; **no sale ningún mensaje**.
- Roles: el selector «Ver como» cambia la vista; **no hay autenticación**. En producción, cada persona tiene su usuario y los permisos se aplican en el servidor.
- Google Calendar, Google Business Profile, analítica: no conectados.
- Asistente: **reglas y respuestas controladas**, no un modelo de IA. El motor expone `systemPrompt` y `knowledge` para conectarlo a un modelo real.
- Pago y videollamada: referencias y enlaces ficticios (`.invalid`).
- Métricas de redes y visitas web: números de ejemplo, rotulados en pantalla.

## Fuera del alcance comercial (conceptual)
Los paneles de exposición, el recorrido guiado y el botón de reinicio son herramientas de presentación, no compromisos de producción. El portal de teleconsulta, el agente y el módulo de informes requieren la sesión técnica de seguridad y el formato real del informe antes de construirse en producción.

## Limitaciones técnicas
- Estado en `localStorage`: cada navegador tiene su propia copia; no es multiusuario real. La prevención de duplicados funciona dentro de ese estado; en producción la garantiza el servidor con bloqueo transaccional.
- Abierto como archivo (`file://`), el QR apunta a una ruta local; para escanearlo desde otro dispositivo hace falta servirlo (ver README).
- Probado con jsdom (estructura, flujos y consola). Las capturas visuales en Chromium se generan con `tools/capturas.sh` en el espacio de trabajo (requiere ejecutarse fuera del sandbox de Claude).
