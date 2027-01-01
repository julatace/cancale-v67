#!/usr/bin/env node
// audit-filtre-anime (1er janv. 2027) — AUCUN `filter` NI `backdrop-filter` ANIMÉ dans l'app.
// Mesuré en CI (run 53073327586) : un filtre animé fait tomber l'onglet de WebKit (Linux) — 14 et 15 pages tombées en 6 passages, 0 sans
// filtre, 0 sans animation. À la place : l'opacité et un petit déplacement. Un filtre FIXE reste permis.
//   T  aucune `transition` (ni `transition-property`, ni `will-change`) ne nomme un filtre ;  K  aucune @keyframes n'en contient ;
//   A  aucun `.animate([...])` n'en anime ;  P  une transition SANS propriété (« .2s ease », `all`) prend aussi le filtre : interdite sur une règle
//   qui en porte un.   `--prouve` : chaque forme, remise, doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..');
const FILTRE = /(?<![\w-])(?:-webkit-)?(?:backdrop-)?filter(?![\w-])/i, FILTRE_JS = /(?<![\w-])(?:webkit)?(?:backdropFilter|filter|-webkit-backdrop-filter|backdrop-filter)(?![\w-])/i;
const nu = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
function juger(nom, brut) {
  const t = nu(brut), css = /\.(css|html)$/.test(nom), ko = [], ligne = (i) => t.slice(0, i).split('\n').length;
  for (const m of t.matchAll(/(?<![\w-])(?:-webkit-)?(?:transition(?:-property|Property)?|will-?[cC]hange)['"]?\s*:\s*(`[^`]*`|'[^']*'|"[^"]*"|[^;{}]*)/g)) if (FILTRE.test(m[1]) || /backdropFilter/.test(m[1])) ko.push(`T ${nom}:${ligne(m.index)} ${m[0].slice(0, 90)}`);
  for (const m of t.matchAll(/@(?:-webkit-)?keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)) if (/(?<![\w-])(?:-webkit-)?(?:backdrop-)?filter\s*:/.test(m[2])) ko.push(`K ${nom}:${ligne(m.index)} @keyframes ${m[1]}`);
  if (!css) for (const m of t.matchAll(/\.animate\(\s*(\[[\s\S]{0,600}?\]|\{[\s\S]{0,600}?\})\s*,/g)) if (FILTRE_JS.test(m[1].replace(/\.filter\(/g, ''))) ko.push(`A ${nom}:${ligne(m.index)} .animate`);
  if (css) for (const m of t.matchAll(/\{([^{}]*)\}/g)) if (/(?:^|;)\s*(?:-webkit-)?(?:backdrop-)?filter\s*:\s*(?!none)/.test(m[1]) && /(?:^|;)\s*transition\s*:\s*(?:all\b|[\d.]+m?s)/.test(m[1])) ko.push(`P ${nom}:${ligne(m.index)} transition sans propriété sur un filtre`);
  return ko;
}
if (process.argv.includes('--prouve')) {
  const cas = [['transition', 'x.css', 'a{transition:opacity .2s, filter .2s}'], ['backdrop', 'x.css', 'a{transition:-webkit-backdrop-filter 1s}'], ['will-change', 'x.css', 'a{will-change:filter, transform}'], ['keyframes', 'x.css', '@keyframes k{from{opacity:0;filter:blur(2px)}to{opacity:1}}'],
    ['jsx', 'x.jsx', "const s = { transition: 'filter 1s' }"], ['animate', 'x.js', "e.animate([{ filter: 'blur(2px)' }, { filter: 'none' }], 200)"], ['tout', 'x.css', 'a{filter:blur(2px);transition:all .2s}'], ['sans propriété', 'x.css', 'a{filter:blur(2px);transition:.2s ease}']];
  const bons = [['x.css', 'a{filter:blur(2px);transition:opacity .2s}'], ['x.js', 'l.animate(a.filter((x) => x), 2)'], ['x.css', '/* transition: filter */ a{transition:transform .1s}'], ['x.css', '@keyframes k{from{opacity:0}to{opacity:1}} b{filter:grayscale(1)}']];
  let rate = 0; for (const [n, f, t] of cas) { const r = juger(f, t).length > 0; if (!r) rate++; console.log(`${r ? '✅' : '❌'} ${n} ⇒ ${r ? 'rouge' : 'PAS rouge'}`); }
  for (const [f, t] of bons) { const r = juger(f, t); if (r.length) { rate++; console.log('❌ faux rouge : ' + t); } }
  process.exit(rate ? 1 : 0);
}
const L = []; (function lire(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) lire(p); else if (/\.(css|jsx?|html)$/.test(e.name)) L.push(p); } })(path.join(R, 'src'));
L.push(path.join(R, 'index.html'));
const ko = L.flatMap((p) => juger(path.relative(R, p), fs.readFileSync(p, 'utf8')));
ko.forEach((x) => console.log('❌ ' + x)); console.log(ko.length ? `\n❌ audit-filtre-anime : ${ko.length} filtre(s) animé(s)` : `✅ audit-filtre-anime : ${L.length} fichiers, aucun filtre animé`); process.exit(ko.length ? 1 : 0);
