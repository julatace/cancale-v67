// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LE MORCEAU COMPTABILITE NE PART QU'AVEC LES ÉCRANS QUI LE MONTRENT
//         npm run build && node scripts/audit-compta-a-part.cjs [--prouve] [dist]
// ═══════════════════════════════════════════════════════════════════════════
// (23 déc., compta-allegee — mesure juste du banc budget-vitesse, `VITESSE_HONNETE=1`)
// Le morceau `Comptabilite-<empreinte>.js` (src/ecrans/Comptabilite.jsx et ses ~95 modules, ≈ 292 Ko compressés, plus ses
// 82 dépendances : 506 à 582 Ko) porte Ma journée, Ventes, Annonces, Achats et Messages. Stock, E-mails et Argent
// ne le montrent pas : ouverts par un lien sur un appareil neuf, ils le téléchargeaient quand même (Stock 2 461 Ko,
// E-mails 2 387 Ko), parce que l'app montait Ma journée ~200 ms avant l'écran demandé.
//
// Ce que la build montre (mesuré sur main dfefe47) : environ 20 morceaux importent Comptabilite de façon STATIQUE
// (CarteRelais, AchatsPlus, Completer, regles, Branche…). Ce n'est PAS du code qui vit dans Comptabilite.jsx (aucun
// fichier de src/ n'importe Comptabilite.jsx en statique) : ce sont des modules partagés (achatDivise.js, retraitPreuves.js…)
// que Rollup range DANS le morceau Comptabilite parce que ces morceaux ne s'ouvrent QUE depuis lui (il est déjà en
// mémoire). C'est juste tant que c'est vrai — d'où la règle B, qui la juge sur le graphe réel des morceaux.
//
//   A1. aucun fichier de src/ (hors Comptabilite.jsx et ses sections) n'importe src/ecrans/Comptabilite.jsx en STATIQUE
//       (un `import()` à la demande est permis : c'est ainsi qu'App monte l'écran) ;
//   A2. un lien `?tab=<écran>` vers un écran de `ECRANS_SANS_COMPTA` (Stock, Argent, E-mails) ouvre CET écran d'emblée
//       (`ongletLienSimple` le rend) — jamais Ma journée d'abord ;
//   B1. dans dist/ : aucun morceau qu'on peut atteindre SANS passer par le morceau Comptabilite (depuis l'entrée
//       d'index.html et ce que public/demarrage-app.js précharge, par imports statiques et `import()`) n'importe le
//       morceau Comptabilite en statique ;
//   B2. la lecture se fait (morceau Comptabilite trouvé, morceau App trouvé, ses importeurs statiques comptés).
// `--prouve` : 4 mutations, chacune doit rendre l'audit rouge (lien Stock ⇒ Ma journée ; Stock.jsx importe Comptabilite.jsx ;
// le morceau App importe Comptabilite en statique ; App ouvre CarteRelais à la demande).
// Sans build : A est jugé, B est « non vérifié », sortie 2 (jamais vert).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const R = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const DIST = path.resolve(args[0] || path.join(R, 'dist'));
const PROUVE = process.argv.includes('--prouve');

const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// ── A1 ─ les imports statiques de Comptabilite.jsx dans src/ ─────────────────
function fichiersSrc(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) fichiersSrc(p, out); else if (/\.(jsx?|mjs)$/.test(e.name)) out.push(p);
  }
  return out;
}
const RE_STATIQUE = /(?:^|[;\n])\s*(?:import|export)\b(?:[^;'"`]*?\bfrom\s*)?\s*['"]([^'"]*\/Comptabilite(?:\.jsx)?)['"]/g;
function importeursStatiques(textes) {
  const out = [];
  for (const [f, t] of textes) {
    if (/[\\/]src[\\/]ecrans[\\/]Comptabilite\.jsx$/.test(f)) continue;
    for (const m of sansCommentaires(t).matchAll(RE_STATIQUE)) out.push(path.relative(R, f) + ' ← ' + m[1]);
  }
  return out;
}

// ── A2 ─ le lien simple vers un écran sans Comptabilite ──────────────────────
// Les chemins d'Argent, lus dans src/argent.js (un objet de littéraux).
function cheminsArgent() {
  const t = fs.readFileSync(path.join(process.env.AUDIT_RACINE || path.join(__dirname, '..'), 'src', 'argent.js'), 'utf8');
  const m = /export const CHEMINS_ARGENT = (?:Object\.freeze\()?(\{[\s\S]*?\n\})\)?;/.exec(t); if (!m) throw new Error('CHEMINS_ARGENT');
  return vm.runInNewContext('(' + m[1] + ')');
}
function lienSimple(app) {
  const ecrans = /\nconst ECRANS_SANS_COMPTA = (\[[^\]]*\]);/.exec(app);
  const copie = /\nconst ECRANS_COPIE = (\[[^\]]*\]);/.exec(app);
  const fn = /\nfunction ongletLienSimple\(search\) \{[\s\S]*?\n\}/.exec(app);
  if (!ecrans || !fn) return { lu: false };
  // (1er janv. 2027) + les anciens noms d'écran (`ONGLETS_DEPLACES`, lus dans l'app) : la fonction les traduit d'abord.
  const dep = /\nconst ONGLETS_DEPLACES = (?:Object\.freeze\()?(\{[\s\S]*?\n\})\)?;/.exec(app);
  let deplaces = null; try { deplaces = dep ? vm.runInNewContext('(' + dep[1] + ')', { CHEMINS_ARGENT: cheminsArgent() }) : null; } catch (_) { deplaces = null; }
  if (/ONGLETS_DEPLACES/.test(fn[0]) && !deplaces) return { lu: false };
  const ctx = { URLSearchParams, ONGLETS_DEPLACES: deplaces || {}, ID_PAIRES: 'paires', dernierePaire: () => 'annonces', ongletColisLien: () => null, ECRANS_SANS_COMPTA: vm.runInNewContext(ecrans[1]), ECRANS_COPIE: copie ? vm.runInNewContext(copie[1]) : [] };
  vm.createContext(ctx);
  vm.runInContext(fn[0] + '\nthis.ongletLienSimple = ongletLienSimple;', ctx);
  const rendu = ctx.ECRANS_SANS_COMPTA.map((t) => [t, ctx.ongletLienSimple('?tab=' + t)]);
  return { lu: true, rendu, faux: rendu.filter(([t, r]) => r !== t) };
}

// ── B ─ le graphe des morceaux de dist/ ──────────────────────────────────────
function graphe(dist) {
  const dir = path.join(dist, 'assets');
  const morceaux = fs.readdirSync(dir).filter((f) => f.endsWith('.js'));
  const g = new Map();
  for (const f of morceaux) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const stat = new Set(), dyn = new Set();
    for (const m of t.matchAll(/(?:\bfrom|\bimport)\s*"\.\/([\w.-]+\.js)"/g)) stat.add(m[1]);
    for (const m of t.matchAll(/\bimport\(\s*"\.\/([\w.-]+\.js)"\s*\)/g)) dyn.add(m[1]);
    g.set(f, { stat, dyn });
  }
  const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
  const entrees = new Set();
  for (const m of html.matchAll(/<script[^>]*type="module"[^>]*src="\/assets\/([\w.-]+\.js)"/g)) entrees.add(m[1]);
  for (const m of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*href="\/assets\/([\w.-]+\.js)"/g)) entrees.add(m[1]);
  for (const m of html.matchAll(/data-js(?:-ensuite)?="([^"]*)"/g)) for (const f of m[1].split(',').filter(Boolean)) entrees.add(f.replace(/^.*\//, ''));
  return { g, entrees: [...entrees].filter((f) => g.has(f)) };
}
function jugerGraphe({ g, entrees }) {
  const compta = [...g.keys()].find((f) => /^Comptabilite-[\w-]{8}\.js$/.test(f));
  const app = [...g.keys()].find((f) => /^App-[\w-]{8}\.js$/.test(f));
  if (!compta || !app) return { lu: false, compta, app };
  // Atteignable sans passer par le morceau Comptabilite : parcours depuis les entrées, Comptabilite retiré.
  const vus = new Set(), pile = entrees.filter((f) => f !== compta);
  while (pile.length) {
    const f = pile.pop(); if (vus.has(f)) continue; vus.add(f);
    const n = g.get(f); if (!n) continue;
    for (const x of [...n.stat, ...n.dyn]) if (x !== compta && !vus.has(x)) pile.push(x);
  }
  const importeurs = [...g.keys()].filter((f) => g.get(f).stat.has(compta));
  const fautifs = importeurs.filter((f) => vus.has(f));
  return { lu: true, compta, app, entrees, importeurs, fautifs, atteints: vus.size, appAtteint: vus.has(app) };
}

function juger({ app, textes, gr, dire }) {
  let ko = 0;
  const dit = (c, m, d) => { if (!c) ko++; if (dire) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
  const imp = importeursStatiques(textes);
  dit(imp.length === 0, 'A1. aucun fichier de src/ n\'importe src/ecrans/Comptabilite.jsx en statique', imp.join(' | ') || `${textes.length} fichiers lus`);
  const l = lienSimple(app);
  dit(l.lu && l.faux.length === 0, 'A2. un lien ?tab= vers Stock, Argent ou E-mails ouvre CET écran d\'emblée (ongletLienSimple)',
    !l.lu ? 'ongletLienSimple / ECRANS_SANS_COMPTA introuvables dans src/App.jsx' : l.rendu.map(([t, r]) => `${t} ⇒ ${r === null ? 'Ma journée d\'abord' : r}`).join(', '));
  if (gr) {
    const j = jugerGraphe(gr);
    dit(j.lu && j.appAtteint && j.importeurs.length > 0, 'B2. le graphe des morceaux se lit', j.lu ? `${gr.g.size} morceaux, ${j.atteints} atteignables sans Comptabilite, ${j.importeurs.length} importent ${j.compta} en statique (tous derrière lui)` : `Comptabilite ${j.compta || 'absent'}, App ${j.app || 'absent'}`);
    if (j.lu) dit(j.fautifs.length === 0, 'B1. aucun morceau atteignable sans Comptabilite ne l\'importe en statique', j.fautifs.join(', ') || 'aucun');
  }
  return ko;
}

const appVrai = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
const textesVrais = fichiersSrc(path.join(R, 'src')).map((f) => [f, fs.readFileSync(f, 'utf8')]);
const aBuild = fs.existsSync(path.join(DIST, 'index.html')) && fs.existsSync(path.join(DIST, 'assets'));
const grVrai = aBuild ? graphe(DIST) : null;

if (PROUVE) {
  if (!grVrai) { console.log(`❌ audit-compta-a-part --prouve : pas de build dans ${DIST}`); process.exit(2); }
  const cloneGr = (gr) => ({ entrees: gr.entrees, g: new Map([...gr.g].map(([k, v]) => [k, { stat: new Set(v.stat), dyn: new Set(v.dyn) }])) });
  const j0 = jugerGraphe(grVrai);
  const muts = [
    ['le lien ?tab=garage remonte Ma journée d\'abord (ongletLienSimple sans ECRANS_SANS_COMPTA)', () => ({ app: appVrai.replace(/ \|\| ECRANS_SANS_COMPTA\.includes\(t\)/, ''), textes: textesVrais, gr: grVrai })],
    ['Stock.jsx importe Comptabilite.jsx en statique', () => ({ app: appVrai, textes: textesVrais.map(([f, t]) => [f, /[\\/]ecrans[\\/]Stock\.jsx$/.test(f) ? "import { prechargerTetes } from './Comptabilite.jsx';\n" + t : t]), gr: grVrai })],
    ['le morceau App importe Comptabilite en statique', () => { const gr = cloneGr(grVrai); gr.g.get(j0.app).stat.add(j0.compta); return { app: appVrai, textes: textesVrais, gr }; }],
    ['App ouvre à la demande un morceau qui importe Comptabilite (CarteRelais)', () => { const gr = cloneGr(grVrai); const c = j0.importeurs.find((f) => /^CarteRelais-/.test(f)) || j0.importeurs.find((f) => !/^Comptabilite-/.test(f)); gr.g.get(j0.app).dyn.add(c); return { app: appVrai, textes: textesVrais, gr }; }],
  ];
  if (juger({ app: appVrai, textes: textesVrais, gr: grVrai, dire: false })) { console.log('❌ audit-compta-a-part --prouve : l\'arbre réel n\'est pas vert, rien à prouver'); process.exit(1); }
  let rouges = 0;
  for (const [nom, f] of muts) { const ko = juger({ ...f(), dire: false }); console.log((ko ? '  ✅ ' : '  ❌ ') + `mutation « ${nom} » ⇒ ${ko ? 'rouge' : 'VERT'}`); if (ko) rouges++; }
  console.log(rouges === muts.length ? `\n✅ audit-compta-a-part --prouve : ${rouges}/${muts.length} mutations rouges` : `\n❌ audit-compta-a-part --prouve : une mutation reste verte`);
  process.exit(rouges === muts.length ? 0 : 1);
}

console.log('AUDIT : le morceau Comptabilite ne part qu\'avec les écrans qui le montrent');
const ko = juger({ app: appVrai, textes: textesVrais, gr: grVrai, dire: true });
if (!grVrai) { console.log(`  ⚠️  B non vérifié : pas de build dans ${DIST} (npm run build d'abord)`); console.log(ko ? `\n❌ audit-compta-a-part : ${ko} contrôle(s) rouge(s)` : '\n⚠️  audit-compta-a-part : A vert, B NON VÉRIFIÉ'); process.exit(ko ? 1 : 2); }
console.log(ko ? `\n❌ audit-compta-a-part : ${ko} contrôle(s) rouge(s)` : '\n✅ audit-compta-a-part : vert');
process.exit(ko ? 1 : 0);
