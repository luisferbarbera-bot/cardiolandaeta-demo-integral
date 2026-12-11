export default async ({ $, $$, click, document, window, log }) => {
  const plan = window.CL_PLAN; const out = [];
  for (const t of ["google", "calendario", "piezas", "reporte"]) {
    await click(`[data-tab='${t}']`);
    if (t === "calendario") {
      const n = $$(".ed-post").length; out.push("posts=" + n);
      if (n !== plan.f.posts) throw new Error("posts " + n + " != " + plan.f.posts);
      const ap = $("[data-approve]"); if (ap) { await click(ap); out.push("aprobado ok"); }
      const sc = $("[data-schedule]"); if (sc) { await click(sc); out.push("programado ok"); }
    }
    if (t === "piezas" && $("[data-slide='1']")) { await click("[data-slide='1']"); out.push("slide=" + $(".carousel__n").textContent); }
    if (/equipo\.jpg/.test(document.body.innerHTML)) throw new Error("equipo.jpg usada");
    const tik = /TikTok/.test(document.body.textContent);
    if (tik !== (plan.level === 3)) throw new Error("TikTok visible=" + tik + " en " + plan.id + " pestaña " + t);
  }
  log("  " + plan.id + ": " + out.join(", "));
};
