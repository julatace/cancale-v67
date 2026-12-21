// AUDIT — l'âge d'une lecture (« il y a 22 min », « il y a moins d'une heure ») se dit dans SA langue (19 déc., clic-partout).
//   node scripts/audit-age-langue.cjs [--prouve]
// Trouvé par le banc clic-partout en anglais (C8, texte français) : « Read il y a 1 h » (Vestiaire), « il y a 22 min »
// (Mes comptes) — quatre fabriques d'âge de src/App.jsx (`ilYaCourt`, `ageCourtVc`, `depuisFr`, le « Lu il y a » de la
// fiche Vestiaire, et `quandFr` sous l'heure) écrivaient le français en dur. Ici, sur le CODE (commentaires retirés) :
//   1. aucun gabarit `il y a ${…}` ni « il y a moins d'une heure » en dur dans src/App.jsx ;
//   2. chacune des fabriques passe par tr('autoT.…') ; 3. la clé autoT.moinsHeure existe dans les cinq langues.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const corps = (src, tete) => { const i = src.indexOf(tete); if (i < 0) return null; const j = src.indexOf('\n};', i); return src.slice(i, j < 0 ? i + 800 : j); };
function juger(app, langues) {
  const ko = []; const dit = (ok, m) => { if (!ok) ko.push(m); };
  const s = sansCommentaires(app);
  const dur = (s.match(/`il y a \$\{[^`]*`/g) || []).concat(s.match(/["'`]il y a moins d['’]une heure["'`]/g) || []);
  dit(!dur.length, `1 aucun âge français en dur dans src/App.jsx (${dur.length} : ${dur.slice(0, 3).join(' · ')})`);
  for (const f of ['const ilYaCourt = ', 'const ageCourtVc = ', 'const depuisFr = ', 'const quandFr = ']) {
    const c = corps(s, f); dit(!!c && /tr\('autoT\.(min|h|j|moinsHeure|maintenant)'/.test(c), `2 ${f.slice(6, -3)} passe par tr('autoT.…')`);
  }
  for (const [l, t] of Object.entries(langues)) dit(/"autoT\.moinsHeure":\s*"[^"]+"/.test(t), `3 autoT.moinsHeure en ${l}`);
  return ko;
}
const app = lire('src/App.jsx');
const langues = Object.fromEntries(['fr', 'en', 'es', 'it', 'de'].map((l) => [l, lire(`src/i18n/langues/${l}/automatismesClairs.js`)]));
if (process.argv.includes('--prouve')) {
  const M = [
    ['ilYaCourt en dur', (a) => a.replace("m < 60 ? tr('autoT.min', { n: m })", 'm < 60 ? `il y a ${m} min`')],
    ['ageCourtVc en dur', (a) => a.replace("return h < 1 ? tr('autoT.moinsHeure') : h < 24 ? tr('autoT.h', { n: h }) : tr('autoT.j', { n: Math.round(h / 24) }); };", "return h < 1 ? \"il y a moins d'une heure\" : `il y a ${h} h`; };")],
    ['depuisFr en dur', (a) => a.replace("return h < 48 ? tr('autoT.h', { n: Math.max(1, Math.round(h)) }) : tr('autoT.j', { n: Math.round(h / 24) });", 'return `il y a ${Math.round(h)} h`;')],
  ];
  let bon = !juger(app, langues).length; console.log(bon ? 'vert sur le code' : 'ROUGE sur le code : ' + juger(app, langues).join(' · '));
  for (const [n, m] of M) { const a2 = m(app); const r = a2 === app ? ['mutation inopérante'] : juger(a2, langues); const rouge = a2 !== app && r.length > 0; console.log((rouge ? 'rouge ✓ ' : 'VERT ✗ ') + n + (rouge ? ' — ' + r[0] : ' — ' + r[0])); if (!rouge) bon = false; }
  const l2 = { ...langues, it: langues.it.replace(/"autoT\.moinsHeure".*\n/, '') }; const r = juger(app, l2); console.log((r.length ? 'rouge ✓ ' : 'VERT ✗ ') + 'clé absente en italien'); if (!r.length) bon = false;
  process.exit(bon ? 0 : 1);
}
const ko = juger(app, langues);
for (const m of ko) console.log('✗ ' + m);
console.log(ko.length ? `${ko.length} défaut(s)` : '✓ audit-age-langue : l’âge d’une lecture se dit dans sa langue');
process.exit(ko.length ? 1 : 0);
