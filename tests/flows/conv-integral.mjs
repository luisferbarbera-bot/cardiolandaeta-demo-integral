// Smoke conversacional · Plan Integral: reserva por WhatsApp (asistente), urgencia, pregunta clínica,
// cancelación por código + teléfono y widget web.
export default async ({ window: w, document: d, $$, wait, log }) => {
  const say = async (v, ms = 600) => { w.CL.wa.say(v); await wait(ms); };
  const lastChips = () => { const m = $$(".wa-msg--in").pop(); return [...m.querySelectorAll(".wa-chip")].map((b) => b.dataset.v); };
  const lastText = () => $$(".wa-msg--in .wa-bubble").pop().textContent;
  const fail = (m) => { throw new Error(m); };

  await say("Quiero agendar una cita presencial");
  await say(lastChips()[0]);                       // servicio
  const days = lastChips(); await say(days[days.length - 1]); // día más lejano (>12 h)
  await say(lastChips()[0]);                       // hora
  await say("Paciente Prueba Demo");
  await say("0414 555 9876");
  await say("si");
  if (!/confirmada/i.test($$(".wa-msg--in .wa-bubble").map((b) => b.textContent).join(" "))) fail("sin confirmación de reserva");
  const s = w.CL.store.get();
  const a = s.appts.find((x) => x.channel === "whatsapp" && x.history[0].by === "Asistente (simulado)");
  if (!a) fail("la cita no aparece en el store");
  if (s.ui.lastCode !== a.code) fail("lastCode no guardado");
  log("  ✓ reserva por asistente en WhatsApp:", a.code, a.start);

  await say("Tengo dolor fuerte en el pecho");
  if (!/emergencia más cercana/.test(lastText())) fail("sin aviso de urgencia");
  const chat = w.CL.store.get().chats.find((c) => c.channel === "whatsapp" && c.outcome === "urgencia");
  if (!chat || !chat.handoff) fail("conversación de urgencia no registrada");
  if (!w.CL.store.get().notifs.some((n) => /URGENCIA/.test(n.text))) fail("sin notificación de urgencia");
  log("  ✓ urgencia: aviso + derivación + notificación");

  await say("¿Qué medicamento me tomo para la tensión?");
  if (!/no puedo responderla/.test(lastText())) fail("no declinó pregunta clínica");
  log("  ✓ pregunta clínica declinada");

  const eng = w.CL.assistant.create({ channel: "asistente", delay: 0 });
  await eng.send("Cancelar " + a.code);
  await eng.send("0414 555 9876");
  const r = await eng.send("si");
  if (w.CL.store.appt(a.code).status !== "cancelada") fail("cancelación no aplicada: " + r.messages[0].text);
  log("  ✓ cancelación por código + teléfono");

  // Widget web
  const sc = d.createElement("script"); sc.src = "../shared/js/asistente-widget.js"; d.head.appendChild(sc);
  await new Promise((res) => sc.addEventListener("load", res)); d.dispatchEvent(new w.Event("DOMContentLoaded")); await wait(50);
  const fab = d.querySelector(".asst-fab"); if (!fab) fail("sin botón del widget");
  fab.click(); await wait(20);
  if (d.querySelector("#asst").hidden) fail("widget no abre");
  w.CL.assistantWidget.send("¿Dónde queda el consultorio?"); await wait(600);
  if (!/Tierra Santa/.test(d.querySelector(".asst__log").textContent)) fail("widget sin respuesta de ubicación");
  d.querySelector("#asst").dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  if (!d.querySelector("#asst").hidden) fail("Escape no cierra");
  log("  ✓ widget: abre, responde, Escape cierra");
};
