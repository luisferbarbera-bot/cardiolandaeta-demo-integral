export default async ({ $, $$, click, log }) => {
  const t = $("#contenido").textContent;
  if (/no está disponible/.test(t)) { log("  restringido OK"); return; }
  await click("[data-csv]"); log("  kpis=" + $$(".kpi").length + " funnel=" + $$(".funnel li").length);
};
