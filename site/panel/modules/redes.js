/* Panel · Redes y Google (todos los planes).
   Google Business Profile (maqueta), calendario editorial (8/12/16 piezas según plan),
   piezas de muestra con la identidad de Cardiolandaeta y reporte simulado.
   Los textos son de muestra y requieren revisión del doctor. Las métricas son simuladas. */
(function () {
  "use strict";
  var CL = window.CL, u = CL.u, PLAN = window.CL_PLAN, F = PLAN.f, LV = PLAN.level;
  var tab = "google", slide = 0;
  var IMG = function (n) { return u.url("assets/media/" + n + ".jpg"); };
  var SAMPLE = '<span class="demo-badge">Texto de muestra · sujeto a revisión del doctor</span>';
  var SIM = '<span class="demo-badge">Datos simulados</span>';

  var TOPICS = [
    { t: "¿Qué es una arritmia?", f: "post", d: "Explicación general: el corazón late de forma irregular, muy rápida o muy lenta. Invitación a consultar si hay dudas." },
    { t: "Holter de 24 y 48 horas: cómo prepararte", f: "carrusel", d: "Qué es el equipo, cómo se usa en casa y qué anotar durante el registro." },
    { t: "Conoce al Dr. César D. Landaeta T.", f: "reel", d: "Presentación breve del doctor y de su trayectoria en electrofisiología." },
    { t: "MAPA arterial de 24 horas", f: "post", d: "Qué mide el estudio y cómo es un día con el equipo puesto." },
    { t: "Test de esfuerzo: qué esperar", f: "carrusel", d: "Paso a paso del estudio, ropa cómoda y supervisión médica durante la prueba." },
    { t: "¿Dónde queda el consultorio?", f: "historia", d: "Clínica Tierra Santa, piso 4. Cómo llegar y enlace a Google Maps (dirección por confirmar)." },
    { t: "Test de inclinación y desmayos", f: "post", d: "Para qué sirve el estudio en la evaluación de desmayos, en términos generales." },
    { t: "Consulta online: cómo funciona", f: "reel", d: "Cómo pedirla, qué necesitas y cómo recibes el enlace." },
    { t: "Marcapasos: cuidados generales del día a día", f: "carrusel", d: "Información general y la importancia de los controles. Las indicaciones personales las da el especialista." },
    { t: "¿Cuándo acudir a emergencia?", f: "post", d: "Dolor de pecho intenso, falta de aire o desmayo: acude de inmediato a la emergencia más cercana." },
    { t: "Preguntas frecuentes", f: "historia", d: "Cómo pedir cita, modalidades y ubicación." },
    { t: "Prevención cardiovascular general", f: "carrusel", d: "Hábitos generales de salud y la importancia del chequeo periódico." },
    { t: "¿Qué es un ecocardiograma Doppler?", f: "post", d: "Ultrasonido del corazón y del flujo de la sangre, explicado en lenguaje sencillo." },
    { t: "Cómo prepararte para tu primera consulta", f: "reel", d: "Qué traer: estudios previos, lista de medicamentos e informes anteriores." },
    { t: "Un día en el consultorio", f: "reel", d: "Detrás de cámaras del espacio de atención (sin pacientes identificables)." },
    { t: "Control de dispositivos implantados", f: "carrusel", d: "Por qué se programan y revisan los marcapasos y desfibriladores." }
  ];
  var FORMAT = { post: "Post educativo", carrusel: "Carrusel", reel: "Reel", historia: "Historia" };
  var STATE = { borrador: "Borrador", aprobado: "Aprobado por el doctor", programado: "Programado", publicado: "Publicado" };
  var STCLS = { borrador: "borrador", aprobado: "info", programado: "programado", publicado: "ok" };

  function posts(s) {
    var today = u.today(), monthStart = today.slice(0, 8) + "01", perWeek = F.posts / 4, out = [];
    var offsets = [[1, 4], [0, 2, 4], [0, 1, 3, 4]][perWeek - 2];
    var firstMon = u.addDays(monthStart, (8 - u.dow(monthStart)) % 7);
    var nets = F.networks;
    for (var w = 0; w < 4; w++) {
      offsets.forEach(function (off, k) {
        var i = out.length, topic = TOPICS[i % TOPICS.length];
        var date = u.addDays(firstMon, w * 7 + off);
        var net = nets[i % nets.length];
        var fmt = topic.f;
        if (net === "TikTok") fmt = "reel";
        if (LV === 1 && fmt === "reel") fmt = "post";
        var def = date < today ? "publicado" : u.daysBetween(today, date) <= 7 ? "programado" : (i % 3 === 0 ? "borrador" : "aprobado");
        var id = "post-" + (i + 1);
        var st = (s.content && s.content.status && s.content.status[id]) || def;
        out.push({ id: id, week: w + 1, date: date, net: net, fmt: fmt, topic: topic, status: st });
      });
    }
    return out;
  }

  function setStatus(id, st, label) {
    CL.store.update(function (s) { s.content = s.content || { status: {} }; s.content.status = s.content.status || {}; s.content.status[id] = st; }, label + " (" + id + ")");
  }

  /* ---------- a) Google Business Profile ---------- */
  function google() {
    var checks = [
      ["Categoría principal «Cardiólogo» y secundarias", "ok", "Listo en la demo"],
      ["Servicios: consultas, estudios y procedimientos", "ok", "10 servicios cargados"],
      ["Fotos reales del consultorio y del doctor", "ok", "Fotos autorizadas para borrador"],
      ["Dirección verificada", "pendiente", "Por confirmar con el doctor"],
      ["Horario de atención", "pendiente", "Pendiente: el doctor no ha suministrado horarios"],
      ["Enlace directo a citas y WhatsApp", "ok", "Apunta a la web"],
      ["Publicaciones periódicas en el perfil", "info", "Incluidas en el calendario editorial"],
      ["Respuesta a reseñas", "info", "Protocolo de respuesta listo; sin reseñas cargadas"]
    ];
    var photos = ["retrato-a", "consultorio", "consulta", "sala", "laboratorio"];
    return '<div class="cols-2"><section class="card gbp" aria-label="Maqueta del perfil de Google">' +
      '<div class="card__head"><h3>' + u.icon("search") + 'Perfil de Google (maqueta)</h3><span class="demo-badge">Vista previa simulada</span></div>' +
      '<div class="gbp__photos">' + photos.map(function (p, i) { return '<img src="' + IMG(p) + '" alt="' + (i === 0 ? "Retrato del Dr. Landaeta" : "Foto del consultorio y la práctica del doctor") + '" loading="lazy">'; }).join("") + "</div>" +
      '<div class="gbp__body"><h4>Dr. César D. Landaeta T.</h4><p class="meta">Cardiólogo · Electrofisiología · Maturín</p>' +
      '<p>' + u.icon("pin") + ' Clínica Tierra Santa, piso 4, consultorio 413, Av. Fuerzas Armadas, Maturín <span class="st st--pendiente">Por confirmar</span></p>' +
      '<p>' + u.icon("clock") + ' Horario <span class="st st--pendiente">Pendiente</span></p>' +
      '<div class="pill-row gbp__actions"><button type="button" class="btn btn--tiny btn--ghost" data-sim="llamar">' + u.icon("phone") + 'Llamar</button><button type="button" class="btn btn--tiny btn--ghost" data-sim="whatsapp">' + u.icon("chat") + 'WhatsApp</button><button type="button" class="btn btn--tiny btn--ghost" data-sim="llegar">' + u.icon("pin") + 'Cómo llegar</button><button type="button" class="btn btn--tiny" data-sim="cita">' + u.icon("calendar") + "Pedir cita</button></div>" +
      '<div class="gbp__reviews"><p class="label">Reseñas</p><p class="empty">Las reseñas reales se mostrarán desde Google. No se publican reseñas de ejemplo.</p>' +
      (F.reviews ? '<p class="sim-note">' + u.icon("shield") + "<span>Este plan integra en la web las reseñas verificadas del perfil de Google (lectura oficial del perfil, sin editar ni filtrar). Requiere acceso de administrador al perfil.</span></p>" : "") +
      "</div></div></section>" +
      '<section class="card"><div class="card__head"><h3>' + u.icon("clipboard") + "Optimización del perfil</h3></div><ul class=\"list\">" +
      checks.map(function (c) { return '<li><span class="st st--' + c[1] + '">' + (c[1] === "ok" ? "Listo" : c[1] === "pendiente" ? "Pendiente" : "En curso") + '</span><div class="grow"><strong>' + u.esc(c[0]) + '</strong><br><small class="meta">' + u.esc(c[2]) + "</small></div></li>"; }).join("") +
      '</ul><p class="hint">Optimización para búsquedas locales en Maturín. No se garantizan posiciones en Google.</p></section></div>';
  }

  /* ---------- b) Calendario editorial ---------- */
  function calendar(s) {
    var list = posts(s), canApprove = CL.panel.role() !== "secretaria";
    var counts = {}; list.forEach(function (p) { counts[p.status] = (counts[p.status] || 0) + 1; });
    var html = '<section class="card"><div class="card__head"><h3>' + u.icon("calendar") + "Calendario editorial · " + u.fmt("month", u.today()) + '</h3><div class="pill-row"><span class="mod" data-count-posts="' + list.length + '">' + list.length + " publicaciones este mes</span>" + F.networks.map(function (n) { return '<span class="mod">' + n + "</span>"; }).join("") + "</div></div>" +
      '<p class="meta">' + Object.keys(STATE).map(function (k) { return STATE[k] + ": " + (counts[k] || 0); }).join(" · ") + " · " + SAMPLE + "</p>" +
      '<div class="ed-weeks">';
    for (var w = 1; w <= 4; w++) {
      html += '<div class="ed-week"><h4>Semana ' + w + "</h4>" + list.filter(function (p) { return p.week === w; }).map(function (p) {
        return '<article class="ed-post ed-post--' + u.slug(p.net) + '" data-post="' + p.id + '"><header><span class="ed-net">' + u.esc(p.net) + '</span><span class="meta">' + u.fmt("short", p.date) + "</span></header>" +
          "<strong>" + u.esc(p.topic.t) + '</strong><p class="meta">' + FORMAT[p.fmt] + " · " + u.esc(p.topic.d) + "</p>" +
          '<footer><span class="st st--' + STCLS[p.status] + '">' + STATE[p.status] + "</span>" +
          (p.status === "borrador" ? (canApprove ? '<button type="button" class="btn btn--tiny btn--ok" data-approve="' + p.id + '">Registrar aprobación del doctor</button>' : '<small class="meta">Espera aprobación del doctor</small>') : "") +
          (p.status === "aprobado" ? '<button type="button" class="btn btn--tiny btn--ghost" data-schedule="' + p.id + '">Programar</button>' : "") +
          "</footer></article>";
      }).join("") + "</div>";
    }
    html += '</div><p class="hint">Flujo: ULARION redacta → el doctor aprueba → se programa y publica. Estados simulados; nada se publica en redes reales.</p></section>';
    return html;
  }

  /* ---------- c) Piezas de muestra ---------- */
  var SLIDES = [
    { k: "Carrusel educativo", h: "Holter de 24 horas", p: "Un registro continuo del ritmo de tu corazón mientras haces tu vida normal." },
    { k: "1 · Antes", h: "Ropa cómoda", p: "Ve con ropa que permita colocar los electrodos en el pecho." },
    { k: "2 · Durante", h: "Anota lo que sientes", p: "Escribe la hora y lo que estabas haciendo si notas algún síntoma." },
    { k: "3 · Después", h: "Devuelve el equipo", p: "El especialista revisa el registro y te explica el resultado en consulta." },
    { k: "Cardiolandaeta", h: "¿Te indicaron un Holter?", p: "Pide tu cita en la web o por WhatsApp." }
  ];
  function pieces() {
    var html = '<section class="card"><div class="card__head"><h3>' + u.icon("image") + "Posts de muestra (1:1)</h3>" + SAMPLE + '</div><div class="pieces">' +
      '<figure class="sq sq--photo"><img src="' + IMG("retrato-a") + '" alt=""><figcaption><small>Conoce al especialista</small><strong>Dr. César D. Landaeta T.</strong><span>Cardiólogo electrofisiólogo · Maturín</span></figcaption><img class="sq__logo" src="' + IMG("logo-cl").replace(".jpg", ".png") + '" alt=""></figure>' +
      '<figure class="sq sq--navy"><small>¿Sabías que…?</small><strong>Una arritmia es un cambio en el ritmo normal del corazón.</strong><span>Si tienes dudas, consulta con un especialista.</span><svg class="sq__ecg" viewBox="0 0 320 28" aria-hidden="true"><path d="M0 16h96l8-10 10 20 8-24 9 26 7-12h182"/></svg></figure>' +
      '<figure class="sq sq--light"><small>Estudios</small><strong>MAPA arterial de 24 horas</strong><span>Mide tu tensión arterial de forma automática durante un día completo.</span><em>Pide tu cita · cardiolandaeta.com</em></figure>' +
      '<figure class="sq sq--alert"><small>Importante</small><strong>Dolor de pecho intenso, falta de aire o desmayo</strong><span>Acude de inmediato a la emergencia más cercana. El WhatsApp de citas no atiende emergencias.</span></figure>' +
      "</div></section>";
    if (LV >= 2) {
      var sl = SLIDES[slide];
      html += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("layers") + "Carrusel de muestra</h3>" + SAMPLE + "</div>" +
        '<div class="carousel" role="group" aria-roledescription="carrusel" aria-label="Carrusel Holter"><div class="sq sq--' + (slide === 0 || slide === 4 ? "navy" : "light") + ' carousel__slide" aria-live="polite"><small>' + u.esc(sl.k) + "</small><strong>" + u.esc(sl.h) + "</strong><span>" + u.esc(sl.p) + '</span><em class="carousel__n">' + (slide + 1) + " / " + SLIDES.length + "</em></div>" +
        '<div class="carousel__nav"><button type="button" class="icon-btn" data-slide="-1" aria-label="Diapositiva anterior"' + (slide === 0 ? " disabled" : "") + ">" + u.icon("chevron-left") + '</button><span class="carousel__dots">' + SLIDES.map(function (x, i) { return '<i class="' + (i === slide ? "is-on" : "") + '"></i>'; }).join("") + '</span><button type="button" class="icon-btn" data-slide="1" aria-label="Diapositiva siguiente"' + (slide === SLIDES.length - 1 ? " disabled" : "") + ">" + u.icon("chevron") + "</button></div></div></section>" +
        '<section class="card"><div class="card__head"><h3>' + u.icon("video") + "Reel: storyboard para grabar</h3>" + SAMPLE + '</div><div class="reel"><div class="reel__frame"><img src="' + IMG("procedimiento-poster") + '" alt="Fotograma del video del procedimiento suministrado por el cliente"><span>Reel 9:16 · 30 s</span><strong>¿Qué es la electrofisiología?</strong></div>' +
        '<ol class="reel__scenes"><li><b>0–5 s · Gancho</b> El doctor a cámara: «¿Sabes qué estudia un electrofisiólogo?»</li><li><b>5–15 s · Explicación</b> «Estudiamos el sistema eléctrico del corazón: lo que marca su ritmo.» Plano del consultorio.</li><li><b>15–25 s · Contexto</b> Imágenes de la sala (video suministrado), sin pacientes identificables.</li><li><b>25–30 s · Cierre</b> «Si tienes dudas sobre tu ritmo cardíaco, pide tu cita.» Logo y enlace.</li></ol></div></section></div>';
    }
    
    if (LV >= 3) {
      html += '<section class="card"><div class="card__head"><h3>' + u.icon("edit") + "Guiones cortos para el doctor (TikTok, Reels)</h3>" + SAMPLE + '</div><div class="scripts">' +
        [["TikTok · 20 s", "Mito o realidad: «Las palpitaciones siempre son graves»", "Responde con prudencia: pueden tener varias causas; lo importante es consultar si se repiten. Cierre: cómo pedir cita."],
         ["TikTok · 25 s", "3 cosas que traer a tu primera consulta", "Estudios previos, lista de medicamentos e informes anteriores. Cierre con el enlace de la agenda."],
         ["Reel · 30 s", "Así funciona la consulta online", "Pedir cita → recibir instrucciones → enlace de videollamada. Grabado en el consultorio."]]
          .map(function (g) { return '<article class="script"><span class="mod">' + g[0] + "</span><strong>" + u.esc(g[1]) + "</strong><p>" + u.esc(g[2]) + "</p></article>"; }).join("") +
        "</div></section>";
    }
    
    return html;
  }

  /* ---------- d) Reporte ---------- */
  function report(s) {
    var R = u.rng(4417 + LV), weeks = ["Sem 1", "Sem 2", "Sem 3", "Sem 4"];
    var reach = weeks.map(function (x, i) { return Math.round(900 + i * 260 + R() * 400) * LV; });
    var inter = reach.map(function (r) { return Math.round(r * (0.05 + R() * 0.03)); });
    var max = Math.max.apply(null, reach);
    var html = '<section class="card"><div class="card__head"><h3>' + u.icon("chart") + "Reporte mensual · alcance e interacciones</h3>" + SIM + "</div>" +
      '<div class="kpis">' + CL.panel.ui.kpi("Alcance del mes", reach.reduce(function (a, b) { return a + b; }, 0).toLocaleString("es-VE"), "cuentas alcanzadas (simulado)", { icon: "eye", accent: true, bars: reach }) +
      CL.panel.ui.kpi("Interacciones", inter.reduce(function (a, b) { return a + b; }, 0).toLocaleString("es-VE"), "me gusta, comentarios, guardados", { icon: "heart" }) +
      CL.panel.ui.kpi("Publicaciones", String(F.posts), "según el plan", { icon: "megaphone" }) + "</div>" +
      '<figure class="hbars" role="img" aria-label="Alcance semanal simulado: ' + weeks.map(function (w, i) { return w + " " + reach[i]; }).join(", ") + '">' +
      weeks.map(function (w, i) { return '<div><span>' + w + '</span><div class="progress"><i style="width:' + Math.round(reach[i] / max * 100) + '%"></i></div><b>' + reach[i].toLocaleString("es-VE") + "</b></div>"; }).join("") + "</figure></section>";
    if (LV >= 2) {
      var appts30 = s.appts.filter(function (a) { return a.start.slice(0, 10) >= u.addDays(u.today(), -30) && a.start.slice(0, 10) <= u.today(); });
      var social = appts30.filter(function (a) { return a.channel === "instagram"; }).length;
      html += '<div class="cols-2"><section class="card"><div class="card__head"><h3>' + u.icon("chat") + "Gestión de comunidad</h3>" + '<span class="demo-badge">Comentarios de ejemplo</span></div><ul class="list">' +
        [["¿Cómo hago para pedir una cita?", "¡Hola! Puedes reservar directamente en cardiolandaeta.com o escribirnos por WhatsApp. Con gusto te ayudamos."],
         ["¿Hacen consulta online?", "Sí, la Consulta de Cardiología también es online. Reserva en la web y recibirás las instrucciones."],
         ["¿Dónde queda el consultorio?", "En la Clínica Tierra Santa, Maturín. En nuestra bio tienes el enlace a Google Maps y a la agenda."]]
          .map(function (c) { return '<li><div class="grow"><p><strong>Usuario de ejemplo:</strong> ' + u.esc(c[0]) + '</p><p class="reply">' + u.icon("send") + " " + u.esc(c[1]) + "</p></div></li>"; }).join("") +
        '</ul><p class="hint">No se responden dudas médicas en comentarios: se invita a consulta.</p></section>' +
        '<section class="card"><div class="card__head"><h3>' + u.icon("calendar") + "Conversiones desde redes</h3>" + SIM + "</div>" +
        '<dl class="kv"><dt>Clics al enlace de la bio</dt><dd>' + Math.round(reach[3] * 0.012 + 40) + ' <small class="meta">(simulado)</small></dd><dt>Clics a WhatsApp</dt><dd>' + Math.round(reach[3] * 0.008 + 25) + ' <small class="meta">(simulado)</small></dd><dt>Citas con origen Instagram</dt><dd>' + social + ' <small class="meta">(citas de la demo, últimos 30 días)</small></dd></dl></section></div>';
    }
    if (LV >= 3) {
      html += '<section class="card"><div class="card__head"><h3>' + u.icon("layers") + "Reporte ejecutivo por red</h3>" + SIM + '</div><div class="table-wrap"><table class="table"><caption class="sr-only">Resultados simulados por red social</caption><thead><tr><th>Red</th><th>Publicaciones</th><th>Alcance</th><th>Interacciones</th><th>Clics a cita</th></tr></thead><tbody>' +
        F.networks.map(function (n, i) { var share = [0.5, 0.3, 0.2][i], pc = posts(s).filter(function (p) { return p.net === n; }).length; var r = Math.round(reach.reduce(function (a, b) { return a + b; }, 0) * share); return "<tr><td><strong>" + n + "</strong></td><td>" + pc + "</td><td>" + r.toLocaleString("es-VE") + "</td><td>" + Math.round(r * 0.06).toLocaleString("es-VE") + "</td><td>" + Math.round(r * 0.004) + "</td></tr>"; }).join("") +
        "</tbody></table></div></section>";
    }
    return html;
  }

  function render(el, c) {
    var tabs = [["google", "Google Business"], ["calendario", "Calendario editorial"], ["piezas", "Piezas de muestra"], ["reporte", "Reporte"]];
    el.innerHTML = '<div class="view-intro"><p>' + u.esc(PLAN.name) + ": optimización de Google Business Profile y " + F.posts + " publicaciones mensuales en " + F.networks.join(", ").replace(/, ([^,]*)$/, " y $1") + '. Demostración visual del servicio.</p></div>' +
      '<div class="seg" role="tablist" aria-label="Secciones de redes">' + tabs.map(function (t) { return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>" +
      '<div role="tabpanel" class="view">' + (tab === "google" ? google() : tab === "calendario" ? calendar(c.s) : tab === "piezas" ? pieces() : report(c.s)) + "</div>";
    u.on(el, "click", "[data-tab]", function (e, b) { tab = b.getAttribute("data-tab"); render(el, c); var t = u.$("[data-tab='" + tab + "']", el); if (t) t.focus(); });
    u.on(el, "click", "[data-approve]", function (e, b) { setStatus(b.getAttribute("data-approve"), "aprobado", "Publicación aprobada por el doctor"); u.toast("La pieza queda lista para programar.", { title: "Publicación aprobada", icon: "check", kind: "ok" }); });
    u.on(el, "click", "[data-schedule]", function (e, b) { setStatus(b.getAttribute("data-schedule"), "programado", "Publicación programada"); u.toast("Se publicará en la fecha del calendario.", { title: "Publicación programada", icon: "calendar", kind: "ok" }); });
    u.on(el, "click", "[data-slide]", function (e, b) { slide = Math.max(0, Math.min(SLIDES.length - 1, slide + +b.getAttribute("data-slide"))); render(el, c); var n = u.$("[data-slide='" + b.getAttribute("data-slide") + "']", el); if (n && !n.disabled) n.focus(); });
    u.on(el, "click", "[data-sim]", function (e, b) { u.toast("En el perfil real, este botón abre la acción correspondiente.", { title: "Botón del perfil de Google" }); });
  }

  CL.panel.register({ id: "redes", title: "Redes y Google", icon: "megaphone", group: "Gestión", order: 60, roles: ["gerente", "secretaria", "doctor"], render: render,
    restrictedText: "El calendario editorial y los reportes los gestionan la gerencia y la secretaria. El doctor aprueba las piezas desde la vista de gerencia o por mensaje." });
})();
