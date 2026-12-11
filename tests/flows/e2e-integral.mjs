// Recorrido estrella del Plan Integral (sección 09.9 del brief):
// asistente → reserva → preconsulta → doctor recibe → informe → valida → PDF → seguimiento.
export default async ({ window: w, $, $$, wait, open, log }) => {
  const ok = (c, m) => { if (!c) throw new Error(m); log("  ✓ " + m); };
  const CL = w.CL;
  ok($(".asst") && !$(".asst").hidden, "asistente abierto con ?asistente=1");
  const say = async (t) => { CL.assistantWidget.send(t); await wait(700); };
  const chips = () => { const all = $$(".asst [data-v]"); if (!all.length) return []; const box = all[all.length - 1].parentElement; return [...box.querySelectorAll("[data-v]")].map((b) => b.getAttribute("data-v")); };
  await say("¿Me puedes recetar algo para la tensión?");
  ok(/no (puedo|doy)|consulta|médic/i.test($(".asst").textContent), "declina pregunta clínica");
  await say("Quiero agendar una cita presencial");
  let c = chips(); await say(c[0]);           // servicio
  c = chips(); await say(c[c.length - 1]);    // día
  c = chips(); await say(c[0]);               // hora
  await say("Paciente Integral Demo");
  await say("0414 555 7788");
  await say("si");
  const s = CL.store.get();
  const a = s.appts.find((x) => x.code === s.ui.lastCode);
  ok(a && a.status === "confirmada", "cita creada por el asistente: " + (a && a.code));

  // Preconsulta ampliada
  const pre = await open("integral", "preconsulta/index.html?cita=" + a.code);
  ok(pre.$("#pre-form"), "preconsulta abre para la cita");
  const p = pre.window.CL.store.preFor(a.id);
  ok(p && p.status === "pendiente", "preconsulta pendiente asociada a la cita");
  // Completar por API del store (el formulario se prueba en flow-pre.mjs)
  pre.window.CL.store.update((st) => {
    const x = st.preconsultas.find((q) => q.apptId === a.id);
    x.status = "enviada"; x.submittedAt = new Date().toISOString();
    x.data = { firstVisit: "Sí", reason: "Control (prueba)", previousStudies: "No", birthYear: "1970", referral: "Asistente", emergencyContact: "Ficticio", history: ["Ninguno"], device: "No", meds: "Ninguno referido", allergies: "Ninguna conocida" };
  });

  // Doctor: agenda y informe
  const doc = await open("integral", "panel/index.html?rol=doctor#/preconsultas");
  await doc.click('[data-when="proximos"]');
  ok(doc.document.body.textContent.includes("Paciente Integral Demo"), "el doctor ve la preconsulta recibida");
  doc.window.CL.store.update((st) => { const x = st.appts.find((y) => y.id === a.id); x.status = "completada"; });
  doc.window.location.hash = "#/informes?cita=" + a.id; await doc.wait(80);
  await doc.click("[data-act=create]");
  const r = doc.window.CL.store.reportFor(a.id);
  ok(r && r.fields.reason === "Control (prueba)" && r.fields.patientName === "Paciente Integral Demo", "informe precargado con cita y preconsulta");
  ok(!r.fields.findings, "sin texto clínico inventado");
  const pdf = doc.window.CL.reports.buildPdf(r, null);
  const bytes = pdf.output("arraybuffer").byteLength;
  ok(bytes > 2000, "PDF de borrador generado (" + bytes + " bytes)");

  // Secretaria no accede a informes; gerente no ve datos clínicos
  const sec = await open("integral", "panel/index.html?rol=secretaria#/informes");
  ok(sec.$(".restricted"), "secretaria sin acceso a informes");
  const mgr = await open("integral", "panel/index.html?rol=gerente#/pacientes");
  ok(!mgr.document.body.textContent.includes("Paciente Integral Demo"), "gerente sin nombres en CRM");

  // Seguimiento en el CRM
  const crm = await open("integral", "panel/index.html?rol=secretaria#/pacientes");
  ok(crm.document.body.textContent.includes("Paciente Integral Demo"), "paciente nuevo en el CRM");
};
