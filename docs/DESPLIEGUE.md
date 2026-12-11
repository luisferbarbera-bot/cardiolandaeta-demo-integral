# Despliegue privado para revisión del cliente

**Estado (2026-12-10): no desplegado.** El repositorio es privado; eso no hace privada una página publicada.

## Requisitos
- Enlace protegido con barrera de acceso real (no una contraseña en JavaScript del frontend).
- Nunca usar el dominio oficial cardiolandaeta.com ni tocar DNS.
- Compartir enlace y clave por canales distintos, fuera del repositorio.

## Opción A — Vista cifrada (la usada en la ronda 1, `cl-propuesta-0712`)
StatiCrypt cifra cada página con AES; sin la clave el contenido no es legible (no es un simple formulario). Requiere aplanar el sitio (inlinear CSS/JS/imágenes) porque los assets sueltos quedarían públicos. Herramienta: `tools/preview.mjs` del proyecto de la ronda 1.
- Limitación: el estado de la demo (`localStorage`) funciona igual, pero cada página se descifra por separado (con «recordar» se pide una sola vez por dispositivo).

## Opción B — Hosting con autenticación del servidor (recomendada si hay cuenta)
- **Cloudflare Pages + Cloudflare Access** (correo autorizado con código de un solo uso), o
- **Vercel** con *Password Protection* / *Vercel Authentication*, o
- **Netlify** con *Password protection* (plan de pago).
Publicar la carpeta `site/` tal cual (es estática). Sugerencia de subdominio: `integral.demos.ularion.com` (requiere autorización y acceso al DNS de ularion.com, no del cliente).

## Comprobaciones antes de enviar el enlace
- Abrir en una ventana privada: debe pedir autenticación.
- `robots`: las páginas ya llevan `noindex, nofollow`.
- Probar el recorrido completo y **Reiniciar demo**.
