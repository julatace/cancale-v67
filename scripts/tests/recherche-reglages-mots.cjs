#!/usr/bin/env node
// (1er janv., v20) Les mots qu'une vendeuse tape trouvent leur réglage ; deux lettres ne trouvent pas au milieu d'un mot.
const path = require('path'), { buildSync } = require('esbuild');
const js = buildSync({ entryPoints: [path.join(__dirname, '../../src/rechercheReglages.js')], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text;
const M = { exports: {} }; new Function('module', 'exports', js)(M, M.exports);
const f = (id, q, lib = 'x') => M.exports.filtrerReglages([{ titre: '', items: [{ id, lib }] }], q).length === 1;
let ko = 0; const dit = (ok, t) => { console.log((ok ? '  ok ' : '  ❌ ') + t); if (!ok) ko++; };
for (const [q, id] of [['tampon', 'imprimante'], ['prix minimum', 'proteger-prix'], ['republier', 'automatisations-ext'], ['photo', 'publier-reglages'], ['nuit', 'choix-notifs'], ['widget', 'widget'], ['ia', 'publier-reglages'], ['ia', 'automatisations-ext'], ['papier thermique', 'imprimante'], ['numéro', 'numeros']]) dit(f(id, q), `« ${q} » trouve ${id}`);
dit(!f('mes-plateformes', 'ia', 'Plateformes affichées via les sites') && f('x', 'ia', 'L’IA'), '« ia » : en début de mot seulement');
process.exit(ko ? 1 : 0);
