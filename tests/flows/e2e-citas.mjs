// Recorrido comercial común: web → citas → reserva/solicitud → panel secretaria → confirmación.
// PLAN=esencial|profesional|integral node tools/smoke.mjs $PLAN index.html --script tools/smoke/e2e-citas.mjs
const KEY = (p) => "cl-demo-" + p + "-v1";
export default async ({ document, $, $$, open, log }) => {
  const plan = process.env.PLAN;
  const S = (pg) => JSON.parse(pg.window.localStorage.getItem(KEY(plan)));
  const ok = (c, m) => { if (!c) throw new Error(m); log("  ✓ " + m); };

  // Landing: CTA a citas, sin barra de revisión ni enlaces rotos a la ronda 1
  ok($$('a[href="citas/index.html"]').length >= 3, "landing con CTA de cita");
  ok(!$(".review-bar") && !document.body.innerHTML.includes("demo-citas"), "sin barra de revisión de la ronda 1");
  ok(!!$("#modalidades") === (plan !== "esencial"), "sección modalidades según plan");
  ok(!!$("#tu-consulta") === (plan === "integral"), "sección recorrido Integral sólo en Integral");
  ok($(".dock"), "dock de presentación visible");

  // Citas
  const pg = await open(plan, "citas/index.html?modalidad=online");
  ok(pg.$("input[name=modality][value=online]").checked, "acepta ?modalidad=online");
  await pg.click("[data-go='2']");
  const slot = pg.$("[data-slot]:not([disabled])");
  ok(slot, "hay horarios libres");
  await pg.click(slot);
  await pg.click("[data-go='3']");
  ok(!pg.$("[data-step='3']").hidden, "paso de datos");
  // Validación
  pg.$("#datos").dispatchEvent(new pg.window.Event("submit", { cancelable: true })); await pg.wait();
  ok(!pg.$("[data-form-err]").hidden, "valida datos vacíos");
  await pg.fill("#datos [name=name]", "Paciente Prueba Demo");
  await pg.fill("#datos [name=phone]", "+58 414 555 9911");
  pg.$("#datos").dispatchEvent(new pg.window.Event("submit", { cancelable: true }));
  await pg.wait(600);
  ok(!pg.$("[data-step='4']").hidden, "confirmación visible");
  const code = pg.$("[data-code]").textContent;
  const s1 = S(pg), a = s1.appts.find((x) => x.code === code);
  ok(a, "cita " + code + " guardada");
  ok(a.status === (plan === "esencial" ? "pendiente" : "confirmada"), "estado inicial " + a.status);
  ok(plan === "esencial" ? a.reminders.length === 0 : a.reminders.length > 0, "recordatorios según plan");
  ok(s1.ui.lastCode === code, "lastCode guardado para el recorrido");
  if (plan !== "esencial") ok(pg.$("[data-pre-link]").href.includes("cita=" + code) && pg.$("[data-qr] svg"), "enlace y QR de preconsulta");

  // Duplicado: mismo teléfono, mismo día
  const pg2 = await open(plan, "citas/index.html?modalidad=" + a.modality);
  await pg2.click("[data-go='2']");
  const sameDay = pg2.$(`.day-btn[data-date="${a.start.slice(0, 10)}"]`);
  if (sameDay && !sameDay.disabled) {
    await pg2.click(sameDay);
    const s2 = pg2.$("[data-slot]:not([disabled])");
    if (s2) {
      ok(!pg2.$(`[data-slot="${a.start.slice(0, 10)}T${a.start.slice(11, 16)}|${a.modality}"]:not([disabled])`), "el horario tomado ya no está disponible");
      await pg2.click(s2); await pg2.click("[data-go='3']");
      await pg2.fill("#datos [name=name]", "Paciente Prueba Demo"); await pg2.fill("#datos [name=phone]", "+58 414 555 9911");
      pg2.$("#datos").dispatchEvent(new pg2.window.Event("submit", { cancelable: true })); await pg2.wait(600);
      ok(/Ya tienes una cita activa ese día/.test(pg2.$("[data-form-err]").textContent), "bloquea reserva duplicada del mismo paciente");
    }
  }

  // Panel secretaria
  const panel = await open(plan, "panel/index.html?rol=secretaria#/citas");
  const st = panel.$$(".chip").find((c) => /Todas/.test(c.textContent)); await panel.click(st);
  await panel.fill("[data-q]", code);
  const row = panel.$$("tbody tr").find((r) => r.textContent.includes("Paciente Prueba Demo"));
  ok(row, "la cita aparece en el panel");
  if (plan === "esencial") {
    const btn = row.querySelector("[data-do=confirm]"); ok(btn, "botón confirmar manual");
    await panel.click(btn);
    ok(S(panel).appts.find((x) => x.code === code).status === "confirmada", "confirmación manual aplicada");
    ok(S(panel).comms.some((c) => c.apptId === a.id && c.kind === "Confirmación"), "mensaje de confirmación registrado (simulado)");
  }
  // Ficha + reprogramar
  await panel.click(row.querySelector("[data-open]"));
  ok(panel.$("dialog[open]"), "ficha de la cita abre");
  await panel.click(panel.$("dialog[open] button[value=move]"));
  const free = panel.$("dialog[open] [data-ps]:not([disabled])"); ok(free, "selector de nuevo horario");
  await panel.click(free);
  await panel.click(panel.$("dialog[open] button[value=ok]"));
  const moved = S(panel).appts.find((x) => x.code === code);
  ok(moved.history.some((h) => /Reprogramada/.test(h.action)), "reprogramación registrada");

  // Calendario y notificaciones
  const cal = await open(plan, "panel/index.html?rol=secretaria#/calendario");
  ok(cal.$$(".ev").length > 5, "calendario con citas");
  ok(cal.$("[data-notifs] .dot") || S(cal).notifs.some((n) => /Paciente Prueba/.test(n.text)), "notificación a la secretaria");

  // Roles: gerente no ve teléfonos en citas
  const mgr = await open(plan, "panel/index.html?rol=gerente#/citas");
  ok(!mgr.document.body.textContent.includes("555 9911"), "gerente no ve teléfonos");

  // Reinicio de la demo
  const home = await open(plan, "index.html");
  home.$(".dock__btn").click(); await home.wait();
  await home.click('[data-dock="reset"]');
  await home.click(home.$("dialog[open] button[value=ok]"));
  ok(!S(home).appts.some((x) => x.code === code), "reiniciar demo restaura los datos");
};
