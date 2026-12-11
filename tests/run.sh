#!/bin/bash
# Pruebas con jsdom: páginas, secciones del panel × roles y recorridos. Uso: npm test
cd "$(dirname "$0")/.."
export SITE_DIR=site PLAN=integral
FAIL=0
run() { out=$(node tests/smoke.mjs integral "$1" ${2:+--script tests/flows/$2} 2>&1); rc=$?; echo "$out" | grep -v "^    at" | grep -E "^\[|✗"; [ $rc -ne 0 ] && FAIL=$((FAIL+1)); }
for p in index.html citas/index.html whatsapp/index.html planes/index.html; do run $p; done
for r in secretaria doctor gerente; do for v in inicio citas calendario recordatorios configuracion pacientes preconsultas teleconsultas informes whatsapp asistente redes metricas actividad integraciones; do run "panel/index.html?rol=$r#/$v"; done; done
run "index.html" e2e-citas.mjs
run "index.html?asistente=1" e2e-integral.mjs
run "whatsapp/index.html" conv-integral.mjs
run "preconsulta/index.html" flow-pre.mjs
run "teleconsulta/index.html" flow-tele.mjs
run "panel/index.html?rol=doctor#/informes" informes.mjs
run "panel/index.html?rol=secretaria#/asistente" conv-panel.mjs
run "panel/index.html?rol=gerente#/redes" redes.mjs
run "panel/index.html?rol=gerente#/metricas" met.mjs
run "planes/index.html" planes.mjs
[ $FAIL -eq 0 ] && echo "TODO OK" || echo "FALLOS: $FAIL"
exit $FAIL
