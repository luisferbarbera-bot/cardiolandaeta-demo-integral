export default async ({ $, $$, document, window, log }) => {
  const p = window.CL_PLAN; const cur = $$("thead .is-current").length, rows = $$(".matrix tbody tr").length;
  if (cur !== 1 || rows !== 19) throw new Error("matriz " + cur + "/" + rows);
  if (!/Recomendado/.test($("thead").textContent)) throw new Error("sin recomendado");
  if (/TikTok/.test(document.body.textContent) !== (p.level === 3)) throw new Error("TikTok mal en planes");
  log("  " + p.id + ": incluye=" + $$(".inc li").length + " vistas=" + $$(".plan-view").length + " precio=" + $("[data-price] dd").textContent);
};
