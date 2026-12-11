// Smoke · módulos del panel Asistente IA y WhatsApp (Integral)
export default async ({ window: w, $, $$, click, fill, wait, log }) => {
  const fail = (m) => { throw new Error(m); };
  await wait(300);
  const s = w.CL.store.get();
  if (!s.ui.chatsSeeded || s.chats.length < 5) fail("conversaciones de ejemplo no sembradas");
  if (!$$(".view--asistente tbody tr").length) fail("tabla vacía");
  await fill("[data-tester-in]", "¿Qué pastilla me tomo?");
  $("[data-tester]").dispatchEvent(new w.Event("submit", { cancelable: true })); await wait(50);
  if (!/médica/.test($("[data-tester-log]").textContent)) fail("probador sin respuesta de guardarraíl");
  const n0 = w.CL.store.get().chats.filter((c) => c.handoff && !c.takenBy).length;
  await click("[data-take]"); await wait(30);
  if (w.CL.store.get().chats.filter((c) => c.handoff && !c.takenBy).length !== n0 - 1) fail("tomar conversación no funcionó");
  await click('[data-f="urgencia"]');
  const rows = $$(".view--asistente .table")[0].querySelectorAll("tbody tr"); if (rows.length !== 1) fail("filtro urgencia: " + rows.length + " " + w.CL.store.get().chats.map((c) => c.outcome + ":" + c.engine).join(","));
  log("  ✓ asistente: semilla, probador, tomar conversación, filtro");
  w.location.hash = "#/whatsapp"; await wait(50);
  await fill("[data-qr-text='0']", "Texto editado de ubicación (demo)");
  await click("[data-qr-save]");
  if (w.CL.store.get().ui.quickReplies[0].text !== "Texto editado de ubicación (demo)") fail("no guardó respuestas rápidas");
  if (!$$(".view--whatsapp [data-take]").length && !$$(".view--whatsapp .st--ok").length) fail("sin derivaciones de WhatsApp");
  log("  ✓ whatsapp: edición de respuestas rápidas persistida, derivaciones visibles");
};
