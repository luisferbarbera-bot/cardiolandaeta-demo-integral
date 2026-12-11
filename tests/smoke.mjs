#!/usr/bin/env node
// Prueba de humo con jsdom (el sandbox no permite lanzar Chrome).
// Carga una página de dist/<plan>, ejecuta sus scripts y reporta errores de consola.
// Uso:
//   node tools/smoke.mjs <plan> <ruta-relativa> [--script archivo.mjs] [--dist DIR]
//   p. ej. node tools/smoke.mjs integral panel/index.html#/informes
// Con --script, el archivo exporta default async ({ window, document, $, $$, click, wait, log }) => {} para recorrer la interfaz.
// La persistencia (localStorage) se conserva entre páginas dentro del mismo proceso si se usa la función open().
import { JSDOM, VirtualConsole } from "jsdom";
import path from "node:path";
import fs from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// Dependencia: jsdom (npm i)
const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i > -1 ? args[i + 1] : null; };
const [plan, rel] = args;
const DIST = opt("--dist") ? path.resolve(opt("--dist")) : path.join(ROOT, "dist");
const scriptFile = opt("--script");

const errors = [];
let storage = {};

export async function open(planId, relPath, { dist = DIST, onError } = {}) {
  const [file, hash = ""] = relPath.split("#");
  const [fpath, query = ""] = file.split("?");
  // SITE_DIR: en los repos exportados el sitio está en ./site (un solo plan)
  const full = path.join(process.env.SITE_DIR ? path.resolve(process.env.SITE_DIR) : path.join(dist, planId), fpath);
  if (!fs.existsSync(full)) throw new Error("No existe " + full);
  const vc = new VirtualConsole();
  const pageErrors = [];
  vc.on("jsdomError", (e) => { const m = "jsdomError: " + (e.message || e) + (e.detail ? " " + (e.detail.stack || e.detail) : ""); if (!/Not implemented: (navigation|window\.scrollTo|HTMLMediaElement|window\.print|HTMLCanvasElement)|Could not parse CSS/.test(m)) pageErrors.push(m); });
  vc.on("error", (...a) => pageErrors.push("console.error: " + a.map(String).join(" ")));
  const url = pathToFileURL(full).href + (query ? "?" + query : "") + (hash ? "#" + hash : "");
  const dom = await JSDOM.fromFile(full, {
    url, runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      // localStorage compartido entre páginas del mismo proceso (simula el mismo navegador)
      const ls = { getItem: (k) => (k in storage ? storage[k] : null), setItem: (k, v) => { storage[k] = String(v); }, removeItem: (k) => { delete storage[k]; }, clear: () => { storage = {}; }, key: (i) => Object.keys(storage)[i] ?? null, get length() { return Object.keys(storage).length; } };
      Object.defineProperty(w, "localStorage", { value: ls, configurable: true });
      const ss = {}; Object.defineProperty(w, "sessionStorage", { value: { getItem: (k) => (k in ss ? ss[k] : null), setItem: (k, v) => { ss[k] = String(v); }, removeItem: (k) => { delete ss[k]; }, key: (i) => Object.keys(ss)[i] ?? null, get length() { return Object.keys(ss).length; } }, configurable: true });
      w.history.replaceState = () => {};
      w.matchMedia = w.matchMedia || ((q) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }));
      w.IntersectionObserver = class { constructor(cb) { this.cb = cb; } observe(el) { this.cb([{ isIntersecting: true, target: el }]); } unobserve() {} disconnect() {} };
      w.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
      w.HTMLDialogElement && (w.HTMLDialogElement.prototype.showModal = function () { this.open = true; this.setAttribute("open", ""); });
      w.HTMLDialogElement && (w.HTMLDialogElement.prototype.close = function (v) { if (v !== undefined) this.returnValue = v; this.open = false; this.removeAttribute("open"); this.dispatchEvent(new w.Event("close")); });
      w.scrollTo = () => {}; w.print = () => { w.__printed = (w.__printed || 0) + 1; };
      w.HTMLElement.prototype.scrollIntoView = function () {};
      w.URL.createObjectURL = () => "blob:demo"; w.URL.revokeObjectURL = () => {};
    }
  });
  const w = dom.window;
  await new Promise((r) => { if (w.document.readyState === "complete") r(); else w.addEventListener("load", r); setTimeout(r, 4000); });
  await new Promise((r) => setTimeout(r, 50));
  // <dialog method="dialog">: jsdom no cierra el diálogo al enviar; lo emulamos.
  w.document.addEventListener("submit", (e) => {
    const f = e.target; if (f.method !== "dialog") return; e.preventDefault();
    const d = f.closest("dialog"); const sub = e.submitter; d && d.close(sub ? sub.value : "");
  }, true);
  const $ = (s, r = w.document) => r.querySelector(s);
  const $$ = (s, r = w.document) => [...r.querySelectorAll(s)];
  const wait = (ms = 30) => new Promise((r) => setTimeout(r, ms));
  const click = async (sel) => {
    const el = typeof sel === "string" ? $(sel) : sel;
    if (!el) throw new Error("No encontrado para click: " + sel);
    if (el.tagName === "BUTTON" && el.form && el.closest("dialog") && el.form.method === "dialog" && (el.type === "submit" || !el.getAttribute("type"))) {
      el.form.dispatchEvent(new w.SubmitEvent("submit", { bubbles: true, cancelable: true, submitter: el }));
    } else el.click();
    await wait();
  };
  const fill = async (sel, v) => { const el = typeof sel === "string" ? $(sel) : sel; if (!el) throw new Error("No encontrado para fill: " + sel); el.value = v; el.dispatchEvent(new w.Event("input", { bubbles: true })); el.dispatchEvent(new w.Event("change", { bubbles: true })); await wait(); };
  const report = () => pageErrors.splice(0);
  return { dom, window: w, document: w.document, $, $$, click, fill, wait, errors: report, close: () => w.close() };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  if (!plan || !rel) { console.log("Uso: node tools/smoke.mjs <plan> <ruta> [--script f.mjs] [--dist DIR]"); process.exit(1); }
  const page = await open(plan, rel);
  if (scriptFile) {
    const mod = await import(pathToFileURL(path.resolve(scriptFile)).href);
    try { await mod.default({ ...page, open: (p, r) => open(p || plan, r), log: console.log }); }
    catch (e) { errors.push("script: " + (e.stack || e)); }
  }
  errors.push(...page.errors());
  const title = page.document.title;
  console.log(`[${plan}] ${rel} · «${title}» · ${errors.length ? errors.length + " error(es)" : "sin errores"}`);
  errors.forEach((e) => console.log("  ✗ " + e));
  process.exit(errors.length ? 1 : 0);
}
