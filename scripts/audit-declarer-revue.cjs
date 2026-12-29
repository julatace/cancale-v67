// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ARGENT → DÉCLARER, REVUE DU 29 DÉC. »   node scripts/audit-declarer-revue.cjs
//  Les défauts vérifiés de la revue de l'écran Déclarer (src/natif/ecrans/DeclarerGuide.jsx, GuideDeclarerCompta de
//  src/ecrans/Compta.jsx, src/argent/reste.js), chacun jugé sur sa RÈGLE (rendu ou exécution, commentaires retirés) :
//   A · « Ce qu'il te reste » : les rangées rendues (data-r) s'additionnent au Reste (data-dg-reste) — frais, dépenses, cotisations.
//  Chaque contrôle est prouvé rouge par mutation (MUTER=1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..');
const esbuild = require(path.join(RACINE, 'node_modules', 'esbuild'));
let ko = 0, ok = 0;
const dit = (b, quoi, detail) => { if (b) ok++; else ko++; console.log(`${b ? '✓' : '✗'} ${quoi}${!b && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 400) : ''}`); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger(entree, mut) {
  let touche = !mut;
  const r = await esbuild.build({ entryPoints: [path.join(RACINE, entree)], bundle: true, write: false, format: 'cjs', platform: 'node', jsx: 'automatic', logLevel: 'error',
    loader: { '.css': 'empty', '.svg': 'text', '.png': 'empty' }, define: { 'import.meta.env': '{}' }, external: ['react', 'react-dom', 'react/jsx-runtime'],
    plugins: [{ name: 'mut', setup(b) { if (!mut) return; b.onLoad({ filter: mut.fichier }, (a) => { const t = fs.readFileSync(a.path, 'utf8'); if (mut.re.test(t)) touche = true; return { contents: t.replace(mut.re, mut.par), loader: a.path.endsWith('x') ? 'jsx' : 'js' }; }); } }] });
  if (!touche) throw new Error('mutation sans prise : ' + mut.nom);
  const m = { exports: {} }; new Function('module', 'exports', 'require', r.outputFiles[0].text)(m, m.exports, require); return m.exports;
}
const _err = console.error; console.error = (...a) => { if (/useLayoutEffect/.test(String(a[0]))) return; _err(...a); };
const React = require(path.join(RACINE, 'node_modules', 'react'));
const { renderToStaticMarkup } = require(path.join(RACINE, 'node_modules', 'react-dom', 'server'));
const montant = (v) => `${Number(v).toFixed(2).replace('.', ',')} €`;

async function controleReste(mut) {
  const G = await charger('src/natif/ecrans/DeclarerGuide.jsx', mut);
  const Guide = G.default;
  // Année complète, comptée à la main : reçu 3 000 €, achats vendus 1 500 €, frais 200 €, dépenses 100 €, cotisations 372 € ⇒ reste 828 €.
  const reste = { recu: 3000, n: 30, manque: 0, achats: 1500, frais: 200, charges: 100, cotisations: 372, sansCotis: false, reste: 828, complet: true, connus: 30, sur: { n: 30, v: 828 } };
  const D = { etat: 'avant', ca: 1000, tableau: { an: 2026, annees: { 2026: [] }, totaux: {}, reste, seuils: null, achatsAn: null } };
  let html = '';
  try { html = renderToStaticMarkup(React.createElement(Guide, { D, montant })); } catch (e) { html = 'ERREUR ' + e.message; }
  const lignes = [...html.matchAll(/<li data-r="([a-z]+)"[\s\S]*?<b>([^<]*)<\/b><\/li>/g)].map((m) => [m[1], m[2]]);
  const ct = (s) => { const neg = /^−/.test(s); const n = Math.round(Number(s.replace(/[^\d,]/g, '').replace(',', '.')) * 100); return neg ? -n : n; };
  const somme = lignes.filter(([k]) => k !== 'reste').reduce((t, [, v]) => t + ct(v), 0);
  const fin = Number((html.match(/data-dg-reste="(-?\d+)"/) || [])[1]);
  return { ok: lignes.length === 6 && somme === fin && fin === 82800 && lignes.map(([k]) => k).join(',') === 'recu,achats,frais,depenses,cotis,reste', lignes, somme, fin, err: html.startsWith('ERREUR') ? html : '' };
}

const MUTATIONS = [
  { nom: 'A · les retraits frais/dépenses/cotisations retombent dans le commentaire', fichier: /DeclarerGuide\.jsx$/, re: /\n  moins\('frais'/, par: " // moins('frais'", ctl: controleReste },
];

(async () => {
  if (process.env.MUTER === '1') {
    for (const m of MUTATIONS) { const r = await m.ctl(m); dit(!r.ok, `mutation rougit : ${m.nom}`, r); }
  } else {
    const A = await controleReste(null);
    dit(A.ok, 'A · « Ce qu’il te reste » : Reçu, Achats, Frais, Dépenses, Cotisations, Reste — les rangées s’additionnent au Reste (828 €)', A);
  }
  console.log(`\n${ok} ✓ · ${ko} ✗`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
