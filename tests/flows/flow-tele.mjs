// Recorrido teleconsulta: instrucciones → pago simulado → sala → secretaria verifica pago.
export default async ({ $$, open, log }) => {
  const a = $$("#access .list a")[0]; if (!a) throw new Error("sin teleconsultas");
  const code = a.textContent;
  const pg = await open("integral", "teleconsulta/index.html?cita=" + code);
  if (pg.$("#inst")) { pg.$("#inst button").click(); await pg.wait(); if (pg.$("#inst-err").hidden) throw new Error("no valida checklist"); pg.$$("#inst input").forEach((i) => (i.checked = true)); pg.$("#inst button").click(); await pg.wait(); }
  if (pg.$("#pay")) { pg.$("#pay button").click(); await pg.wait(); }
  const st = () => JSON.parse(pg.window.localStorage.getItem("cl-demo-integral-v1")).appts.find((x) => x.code === code);
  const s = st();
  if (!s.tele.instructionsRead || !s.tele.paid || !/^DEMO-PAGO/.test(s.tele.payRef)) throw new Error("tele no persistido " + JSON.stringify(s.tele));
  const room = pg.$("[data-room]"); if (room && !room.disabled) { room.click(); await pg.wait(); if (!pg.$(".room")) throw new Error("sala no abre"); }
  const sec = await open("integral", "panel/index.html?rol=secretaria#/teleconsultas");
  const v = sec.$(`[data-verify="${s.id}"]`); if (!v) throw new Error("no aparece verificar pago");
  v.click(); await sec.wait();
  if (!JSON.parse(sec.window.localStorage.getItem("cl-demo-integral-v1")).appts.find((x) => x.code === code).tele.verified) throw new Error("no verificó");
  const doc = await open("integral", "panel/index.html?rol=doctor#/teleconsultas");
  doc.$(`[data-room="${s.id}"]`).click(); await doc.wait();
  if (!doc.$("dialog[open]")) throw new Error("sala doctor no abre");
  const er = [...pg.errors(), ...sec.errors(), ...doc.errors()]; if (er.length) throw new Error(er.join("\n"));
  log("  teleconsulta " + code + ": instrucciones, pago simulado, sala, verificación OK");
};
