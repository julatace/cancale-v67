// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — IMPRIMANTE THERMIQUE RÉGLÉE UNE FOIS (9 déc., lot thermique-imprimante)
//  node scripts/audit-thermique-imprimante.cjs            (vert attendu)
//  node scripts/audit-thermique-imprimante.cjs --prouve   (chaque règle réaffaiblie doit rougir)
// ════════════════════════════════════════════════════════════════════════════
//  Julien : « fais bien les bordereaux pour les personnes qui ont des imprimantes thermiques,
//  regarde comment font les autres ». Le banc `scripts/bancs/thermique-imprimante.cjs` juge ce
//  qui SORT (page test mesurée, dpi, images) ; cet audit tient ce qui se lit dans le code :
//   T1  la pastille du papier : AUCUN `impr.format.${…}` ni `'impr.format.' +` écrit à la main hors de
//       src/impression/nomFormat.js (sinon « Thermique · {papier} » non rempli, ou le papier figé) ;
//       et `impr.format.thermique` porte `{papier}` dans les 5 langues ;
//   T2  chaque texte « thimp.* » existe dans les 5 langues, avec les mêmes {variables} ;
//   T3  « une phrase visible par bloc, ≤ 8 mots » (v4) : les titres des trois réglages, la phrase de la
//       carte, de la page test, les raisons du bouton d'images — 5 langues ;
//   T4  aucun bouton plein ajouté (l'écran a déjà le sien) : ReglerImprimante.jsx n'a ni `primaire`,
//       ni `sb-btn-plein` ; un bouton « Envoyer à l'app » sans partage est ÉTEINT et dit pourquoi ;
//   T5  le dpi : `noircirPage` reçoit `reg.dpi` et le contrôle des barres `codeAssezGros(…, reg.dpi)` ;
//   T6  les papiers « 4×6 » (101,6 × 152,4) et « dhl » (103 × 199) ont leur nom et leur aide (5 langues) ;
//   T7  « Quoi de neuf » : la ligne `thermique-imprimante`.
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
const PROUVE = process.argv.includes('--prouve');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

function sources() {
  const s = {};
  const parcourir = (d) => { for (const e of fs.readdirSync(path.join(R, d), { withFileTypes: true })) { const r = path.join(d, e.name); if (e.isDirectory()) { if (!/i18n|node_modules/.test(e.name)) parcourir(r); } else if (/\.(jsx?|mjs)$/.test(e.name)) s[r] = lire(r); } };
  parcourir('src');
  for (const l of LANGUES) { s[`i18n:${l}`] = lire(`src/i18n/langues/${l}/thermiqueImprimante.js`); s[`impr:${l}`] = lire(`src/i18n/langues/${l}/impression.js`); s[`index:${l}`] = lire(`src/i18n/langues/${l}.js`); }
  // (11 déc., train des oubliés) la mise en page des étiquettes a quitté App.jsx pour src/ecrans/Impression.js (demarrage-30ko) : les deux sont lus.
  s.app = lire('src/App.jsx') + '\n' + lire('src/ecrans/Impression.js');
  s.nouveautes = lire('src/nouveautes.js');
  return s;
}
// Les entrées "clé": "valeur" d'un fichier de langue.
const entrees = (txt) => { const o = {}; const re = /"([a-zA-Z0-9_.]+)":\s*"((?:[^"\\]|\\.)*)"/g; let m; while ((m = re.exec(txt))) o[m[1]] = m[2]; return o; };
const vars = (v) => (String(v).match(/\{[a-z]+\}/gi) || []).sort().join(',');
const mots = (v) => String(v).replace(/\{[a-z]+\}/gi, 'X').split(/\s+/).filter((w) => w && !/^[→:·()%]+$/.test(w)).length;

function juger(s) {
  const res = [];
  const dit = (id, bon, quoi, detail) => res.push({ id, bon: !!bon, quoi, detail: detail || '' });
  // T1
  const fautifs = Object.entries(s).filter(([p, t]) => p.startsWith('src') && !p.endsWith(path.join('impression', 'nomFormat.js')) && /impr\.format\.\$\{|'impr\.format\.'\s*\+|tr\(\s*['"]impr\.format\.thermique['"]/.test(t)).map(([p]) => p);
  dit('T1', fautifs.length === 0, 'le format du lot passe par nomFormatImpression (le vrai papier)', fautifs.join(', '));
  const sansPapier = LANGUES.filter((l) => !/"impr\.format\.thermique":\s*"[^"]*\{papier\}[^"]*"/.test(s[`impr:${l}`]));
  dit('T1', sansPapier.length === 0, '« impr.format.thermique » porte {papier} dans les 5 langues', sansPapier.join(','));
  // T2
  const fr = entrees(s['i18n:fr']);
  dit('T2', Object.keys(fr).filter((k) => k.startsWith('thimp.')).length >= 40, 'les textes thimp.* existent en français', String(Object.keys(fr).length));
  for (const l of LANGUES.slice(1)) {
    const e = entrees(s[`i18n:${l}`]);
    const manque = Object.keys(fr).filter((k) => !(k in e)), varsKo = Object.keys(fr).filter((k) => k in e && vars(e[k]) !== vars(fr[k]));
    dit('T2', manque.length === 0 && varsKo.length === 0, `${l} : toutes les clés, mêmes variables`, [...manque, ...varsKo.map((k) => k + ' (variables)')].slice(0, 6).join(', '));
  }
  for (const l of LANGUES) dit('T2', /thermiqueImprimante\.js/.test(s[`index:${l}`]) && /\.\.\.ecran_thermique_imprimante/.test(s[`index:${l}`]), `${l} : le fichier est chargé par la langue`);
  // T3
  const VISIBLES = ['thimp.carte.phrase', 'thimp.test.phrase', 'thimp.test.question', 'thimp.dpi.aide', 'thimp.dpi.pasChoisi', 'thimp.app.absent', 'thimp.app.ko', 'thimp.test.bien', 'thimp.test.reprendre',
    ...['papier', 'echelle', 'marges'].flatMap((k) => ['windows', 'mac', 'iphone'].map((o) => `thimp.${k}.${o}`))];
  for (const l of LANGUES) {
    const e = entrees(s[`i18n:${l}`]);
    const longs = VISIBLES.filter((k) => !e[k] || mots(e[k]) > 8);
    dit('T3', longs.length === 0, `${l} : une phrase visible ≤ 8 mots par bloc`, longs.map((k) => `${k} (${e[k] ? mots(e[k]) : 'absente'})`).join(', '));
  }
  // T4
  const comp = s[path.join('src', 'impression', 'ReglerImprimante.jsx')] || '';
  dit('T4', !!comp && !/variante=["']primaire|sb-btn-plein/.test(comp), 'aucun bouton plein ajouté par la carte, la page test ou l’envoi');
  dit('T4', /disabled=\{etat\.etat !== 'pret'\}/.test(comp) && /thimp\.app\.absent/.test(comp) && /navigator\.canShare\(\{ files/.test(comp), 'sans partage d’images : bouton éteint + la raison');
  // T5
  dit('T5', /noircirPage\(PL, d, pl\.W, pl\.H, CONTRASTES\[reg\.contraste\], reg\.dpi\)/.test(s.app) && /dpiRendu\(dpiTete\)/.test(s.app), 'le noir pur est rendu au dpi de la tête (reg.dpi)');
  dit('T5', /codeAssezGros\(c\.mm, reg\.dpi\)/.test(s.app), 'les barres trop fines sont jugées au dpi de la tête');
  // T6
  const th = s[path.join('src', 'impression', 'thermique.js')] || '';
  dit('T6', /id: '4x6', w: 101\.6, h: 152\.4/.test(th) && /id: 'dhl', w: 103, h: 199/.test(th), 'papiers 4 × 6 pouces exacts et DHL 103 × 199');
  for (const l of LANGUES) { const e = entrees(s[`i18n:${l}`]); dit('T6', ['impression.format.4x6', 'impression.format.dhl', 'impression.format.4x6.aide', 'impression.format.dhl.aide'].every((k) => e[k]), `${l} : nom et aide des deux papiers`); }
  // T7
  dit('T7', /id: 'thermique-imprimante'/.test(s.nouveautes), '« Quoi de neuf » : thermique-imprimante');
  return res;
}

const MUTATIONS = [
  ['T1', (s) => { const k = path.join('src', 'impression', 'ApercuAvantImpression.jsx'); s[k] = (s[k] || '') + "\nconst x = tr(`impr.format.${papier}`);"; }],
  ['T1', (s) => { s['impr:de'] = s['impr:de'].replace('{papier}', '10×15'); }],
  ['T2', (s) => { s['i18n:it'] = s['i18n:it'].replace(/"thimp\.test\.question": "[^"]*",/, ''); }],
  ['T3', (s) => { s['i18n:en'] = s['i18n:en'].replace('"thimp.echelle.mac": "Scale: 100%"', '"thimp.echelle.mac": "Scale: set it to one hundred percent in the dialog please"'); }],
  ['T4', (s) => { const k = path.join('src', 'impression', 'ReglerImprimante.jsx'); s[k] = s[k].replace('variante="secondaire"', 'variante="primaire"'); }],
  ['T4', (s) => { const k = path.join('src', 'impression', 'ReglerImprimante.jsx'); s[k] = s[k].replace("disabled={etat.etat !== 'pret'}", ''); }],
  ['T5', (s) => { s.app = s.app.replace('CONTRASTES[reg.contraste], reg.dpi)', 'CONTRASTES[reg.contraste])'); }],
  ['T5', (s) => { s.app = s.app.replace('codeAssezGros(c.mm, reg.dpi)', 'codeAssezGros(c.mm)'); }],
  ['T6', (s) => { const k = path.join('src', 'impression', 'thermique.js'); s[k] = s[k].replace("w: 101.6, h: 152.4", 'w: 100, h: 150'); }],
  ['T7', (s) => { s.nouveautes = s.nouveautes.replace("id: 'thermique-imprimante'", "id: 'autre-chose'"); }],
];

const base = sources();
if (!PROUVE) {
  const r = juger(base);
  for (const x of r) console.log(`${x.bon ? '✅' : '❌'} ${x.id} ${x.quoi}${x.detail ? ' — ' + x.detail : ''}`);
  const ko = r.filter((x) => !x.bon).length;
  console.log(`\n${ko ? '❌' : '✅'} audit-thermique-imprimante : ${r.length - ko} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
} else {
  let prouvees = 0;
  for (const [id, m] of MUTATIONS) {
    const s = JSON.parse(JSON.stringify(base)); m(s);
    const rouge = juger(s).some((x) => !x.bon && x.id === id);
    console.log(`${rouge ? '✅' : '❌'} mutation ${id} : ${rouge ? 'rouge' : 'RESTE VERTE'}`);
    if (rouge) prouvees++;
  }
  console.log(`\n${prouvees === MUTATIONS.length ? '✅' : '❌'} --prouve : ${prouvees}/${MUTATIONS.length} mutations rougissent`);
  process.exit(prouvees === MUTATIONS.length ? 0 : 1);
}
