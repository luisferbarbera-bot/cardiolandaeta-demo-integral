// Recorrido: preconsulta pendiente → completar y enviar → panel doctor/secretaria → CRM/gerente.
const KEY = (p) => "cl-demo-" + p + "-v1";
const state = (pg, plan) => JSON.parse(pg.window.localStorage.getItem(KEY(plan)));
export default async ({ $$, open, log }) => {
  const plan = process.env.PLAN;
  const sc = $$(".pre-shortcuts a");
  if (!sc.length) throw new Error("sin atajos de preconsulta pendiente");
  const code = sc[0].querySelector(".code").textContent;
  const pg = await open(plan, "preconsulta/index.html?cita=" + code);
  const sub = async () => { pg.$("#pre-form button[type=submit]").click(); await pg.wait(); };
  await pg.fill("#pre-form [name=birthYear]", "");
  await sub();
  if (!pg.$("#pre-form .err")) throw new Error("no valida año");
  await pg.fill("#pre-form [name=birthYear]", "1968");
  await sub();
  pg.$("#pre-form [name=firstVisit][value='No']").checked = true;
  await pg.fill("#pre-form [name=reason]", "Control periódico (prueba)");
  pg.$("#pre-form [data-save]").click(); await pg.wait();
  if (!pg.$(".saved")) throw new Error("borrador no guardado");
  await sub();
  if (plan === "integral") {
    if (!pg.$("#pre-form [name=history]")) throw new Error("falta paso antecedentes");
    pg.$("#pre-form [name=history][value='Diabetes']").checked = true;
    pg.$("#pre-form [name=device][value='No']").checked = true;
    await pg.fill("#pre-form [name=meds]", "Ninguno");
    await sub();
  } else if (pg.$("#pre-form [name=history]")) throw new Error("antecedentes no debería estar en profesional");
  await sub();
  if (!pg.$("#pre-form .err")) throw new Error("no exige consentimiento");
  pg.$("#pre-form [name=consent]").checked = true;
  await sub();
  if (!pg.$(".success")) throw new Error("no muestra estado enviada");
  let er = pg.errors(); if (er.length) throw new Error(er.join("\n"));
  log("  preconsulta " + code + " enviada");

  const st = state(pg, plan);
  const appt = st.appts.find((a) => a.code === code), pid = "pre-" + appt.id;
  const pr = st.preconsultas.find((p) => p.id === pid);
  if (pr.status !== "enviada" || pr.data.reason !== "Control periódico (prueba)") throw new Error("registro no actualizado");
  if (plan === "integral" && !pr.data.history.includes("Diabetes")) throw new Error("history no guardado");
  if (!st.notifs.some((n) => n.role === "doctor" && n.text.includes("Preconsulta recibida"))) throw new Error("sin notificación doctor");
  if (!st.notifs.some((n) => n.role === "secretaria" && n.text.includes("Preconsulta completada"))) throw new Error("sin notificación secretaria");

  const findRow = async (p) => { for (const w of ["hoy", "proximos"]) { p.$(`.view [data-when=${w}]`).click(); await p.wait(); if (p.$(`[data-open="${pid}"]`)) return p.$(`[data-open="${pid}"]`); } throw new Error("fila no visible"); };
  const doc = await open(plan, "panel/index.html?rol=doctor#/preconsultas");
  (await findRow(doc)).click(); await doc.wait();
  const dlg = doc.$("dialog[open]");
  if (!dlg.textContent.includes("Control periódico (prueba)")) throw new Error("doctor no ve motivo");
  if (plan === "integral" && !dlg.querySelector("button[value=report]")) throw new Error("falta Crear informe");
  if (plan !== "integral" && dlg.querySelector("button[value=report]")) throw new Error("Crear informe en profesional");
  dlg.close("review"); await doc.wait();
  if (state(doc, plan).preconsultas.find((p) => p.id === pid).status !== "revisada") throw new Error("no marcó revisada");
  log("  doctor ve motivo y marca revisada");

  const sec = await open(plan, "panel/index.html?rol=secretaria#/preconsultas");
  (await findRow(sec)).click(); await sec.wait();
  const d2 = sec.$("dialog[open]");
  if (d2.textContent.includes("Control periódico (prueba)")) throw new Error("secretaria VE el motivo");
  if (!d2.querySelector(".restricted")) throw new Error("secretaria sin aviso restringido");
  d2.close("close"); await sec.wait();

  const crm = await open(plan, "panel/index.html?rol=doctor#/pacientes?id=" + appt.patientId);
  const body = crm.document.querySelector("#contenido").textContent;
  if (body.includes("Control periódico (prueba)")) throw new Error("CRM muestra datos clínicos");
  if (!body.includes("tiene preconsulta")) throw new Error("CRM no indica preconsulta");
  const mgr = await open(plan, "panel/index.html?rol=gerente#/pacientes");
  if (st.patients.some((p) => mgr.document.querySelector("#contenido").textContent.includes(p.name))) throw new Error("gerente ve nombres");

  const s3 = await open(plan, "panel/index.html?rol=secretaria#/pacientes");
  await s3.fill(".view [data-q]", "zzzz-no-existe");
  if (!s3.$(".view .empty")) throw new Error("búsqueda no filtra");
  await s3.fill(".view [data-q]", "");
  s3.$(".view [data-new]").click(); await s3.wait();
  const nd = s3.$("dialog[open]");
  nd.querySelector("[name=name]").value = "Contacto Prueba"; nd.querySelector("[name=phone]").value = "+58 414 555 9911";
  await s3.click(nd.querySelector("button[value=ok]"));
  if (!state(s3, plan).patients.some((p) => p.name === "Contacto Prueba")) throw new Error("alta no guardada");
  if (plan === "integral") {
    s3.window.location.hash = "#/pacientes"; await s3.wait(80);
    s3.$(".view [data-campaign]").click(); await s3.wait();
    await s3.click(s3.$("dialog[open] button[value=ok]"));
    const st5 = state(s3, plan);
    const edu = st5.comms.filter((m) => m.kind === "Contenido educativo" && Date.now() - new Date(m.at) < 6e4);
    if (!edu.length || edu.some((m) => !st5.patients.find((p) => p.id === m.patientId).consent.marketing)) throw new Error("campaña incorrecta");
    log("  campaña: " + edu.length + " envíos, todos con consentimiento");
  }
  er = [...doc.errors(), ...sec.errors(), ...crm.errors(), ...mgr.errors(), ...s3.errors()]; if (er.length) throw new Error(er.join("\n"));
  log("  secretaria sin contenido clínico; CRM/gerente sin datos clínicos ni nombres; búsqueda y alta OK");
};
