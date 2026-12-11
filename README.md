# cardiolandaeta-demo-integral

Demostración comercial privada del **Plan Integral** (Transformación digital del consultorio) para el Dr. César D. Landaeta T. — Unidad Médica de Corazón y Vasos C.A., Maturín. Preparada por ULARION.

> **Demo con datos ficticios.** No es un sistema clínico en producción. No se conecta a cuentas del doctor, no envía mensajes, no crea citas reales ni procesa pagos. No contiene historias clínicas.

## Cómo verla
No necesita servidor ni instalación:
```bash
open site/index.html           # macOS (o doble clic en el archivo)
```
Opcional, con servidor local (necesario sólo para que el QR de la preconsulta funcione desde otro dispositivo en la misma red):
```bash
python3 -m http.server 8080 --directory site   # http://localhost:8080
```

- Botón **Demo** (abajo a la izquierda): vistas, recorrido guiado y **Reiniciar demo**.
- Tecla **.** oculta/muestra los controles de la demo.
- Los datos viven en el `localStorage` del navegador; dos pestañas abiertas se sincronizan solas (útil en Zoom: web y panel lado a lado).

## Pruebas
```bash
npm install          # jsdom (sólo para las pruebas)
npm test             # recorre las páginas y los flujos con jsdom
```

## Documentación
| Documento | Contenido |
|---|---|
| [GUIA_DE_PRESENTACION.md](GUIA_DE_PRESENTACION.md) | Guion para la reunión por Zoom |
| [docs/FUNCIONALIDADES.md](docs/FUNCIONALIDADES.md) | Inventario: qué funciona, qué está simulado, qué falta |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Estructura, estado, módulos y paso a producción |
| [docs/INTEGRACIONES.md](docs/INTEGRACIONES.md) | Integraciones previstas y requisitos |
| [docs/DATOS_DEMO.md](docs/DATOS_DEMO.md) | Datos ficticios y cómo se generan |
| [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) | Cómo publicar una vista privada protegida |
| [docs/QA.md](docs/QA.md) | Checklist de control de calidad y resultados |
| [docs/REUTILIZACION.md](docs/REUTILIZACION.md) | Qué se reutilizó de las propuestas A y B |

## Inversión del plan (según propuesta comercial)
Implementación $1,450 · Mensualidad $380 / mes · Inicio $1,450 en 3 cuotas.
