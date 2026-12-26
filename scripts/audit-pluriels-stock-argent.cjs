// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — PLURIELS ET TEXTES DU STOCK (24 déc., revue-design-2, propositions 1 et 2)
//  `{tr('stock.rangee3')}{n > 1 ? 's' : ''}` collait un « s » à un texte TRADUIT : « storeds », « eingelagerts »,
//  « sistematos ». Et des phrases du Stock restaient en français dans toutes les langues.
//   P1  Stock.jsx et Compta.jsx : aucun `tr('…')` suivi d'un « s » conditionnel (le pluriel est une clé { one, other }) ;
//   P2  chaque clé de pluriel ajoutée existe dans les 5 langues, en { one, other }, et rend le bon mot
//       (règle Intl de la langue, comme `choisirPluriel` de src/i18n/index.js) — « stored » à 2, jamais « storeds » ;
//   T1  les phrases du Stock passées par tr() n'apparaissent plus en dur dans Stock.jsx ;
//   T2  leurs clés existent dans les 5 langues, avec les mêmes variables {x} que le français, et ne sont pas
//       restées en français ailleurs qu'en fr.
//  Mutation : `MUTATION=s` remet un « s » collé dans le source lu ⇒ P1 rouge. Échoue sur l'arbre d'avant
//  (`node scripts/audit-pluriels-stock-argent.cjs --racine <arbre d'avant>`).
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const i = process.argv.indexOf('--racine');
const RACINE = i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + (Array.isArray(d) ? d.slice(0, 12).join(' · ') : d) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

// Les dictionnaires : `export default { … }`, des littéraux seulement.
const dico = (l, nom) => { const s = lire(`src/i18n/langues/${l}/${nom}.js`); if (!s) return {}; try { return Function('return ' + s.replace(/^[\s\S]*?export default/, '').replace(/;\s*$/, ''))(); } catch (_) { return {}; } };
const D = Object.fromEntries(LANGUES.map((l) => [l, { ...dico(l, 'stock'), ...dico(l, 'compta') }]));
const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const pluriel = (e, n, l) => { const c = new Intl.PluralRules(LOC[l]).select(n); return e[c] != null ? e[c] : e.other; };
const vars = (s) => [...String(s).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(',');

console.log('── P. les pluriels');
let stock = sansCommentaires(lire('src/ecrans/Stock.jsx')), compta = sansCommentaires(lire('src/ecrans/Compta.jsx'));
if (process.env.MUTATION === 's') stock += "\n{tr('stock.rangee3')}{n > 1 ? 's' : ''}";
const COLLE = /tr\('[\w.]+'\)\}\{[^{}]{1,60}\?\s*'s'\s*:\s*''\}/g;
const colles = [...(stock.match(COLLE) || []).map((x) => 'Stock ' + x), ...(compta.match(COLLE) || []).map((x) => 'Compta ' + x)];
dit(stock.length > 1000 && compta.length > 1000 && !colles.length, 'P1 aucun « s » collé à un texte traduit dans Stock.jsx et Compta.jsx', colles);
const PLURIELS = { 'stock.rangeeN': ['rangées', 'stored'], 'stock.encoreRangeeN': ['pas encore rangées', 'not stored yet'], 'stock.masqueeN': ['masquées', 'hidden'],
  'stock.annonceN': ['annonces', 'listings'], 'stock.sansCompteeN': ['sans N° pas comptées', 'without a number not counted'], 'stock.vestiaireSansCompteeN': ['Vestiaire sans N° pas comptées', 'Vestiaire without a number not counted'],
  'compta.factureN': ['factures', 'invoices'], 'compta.venteN': ['ventes', 'sales'], 'compta.vendueN': ['vendues', 'sold'], 'compta.encoreDateeN': ['pas encore datées', 'not dated yet'],
  'compta.noteeN': ['pas notées', 'recorded'], 'compta.dejaNoteN': ['déjà notés', 'already recorded'] };
const p2 = [];
for (const [k, [fr2, en2]] of Object.entries(PLURIELS)) {
  for (const l of LANGUES) { const e = D[l][k]; if (!e || typeof e !== 'object' || typeof e.one !== 'string' || typeof e.other !== 'string') p2.push(`${l}:${k} absent ou pas { one, other }`); }
  if (D.fr[k] && pluriel(D.fr[k], 2, 'fr') !== fr2) p2.push(`fr:${k} à 2 ⇒ « ${pluriel(D.fr[k], 2, 'fr')} »`);
  if (D.fr[k] && D.fr[k].one && pluriel(D.fr[k], 1, 'fr') === fr2) p2.push(`fr:${k} à 1 ⇒ pluriel`);
  if (D.en[k] && pluriel(D.en[k], 2, 'en') !== en2) p2.push(`en:${k} à 2 ⇒ « ${pluriel(D.en[k], 2, 'en')} »`);
  if (!new RegExp(`tr\\('${k.replace('.', '\\.')}', \\{ n: `).test(stock + compta)) p2.push(`${k} pas appelée par tr(clé, { n })`);
}
dit(!p2.length, `P2 ${Object.keys(PLURIELS).length} pluriels { one, other } dans les 5 langues, appelés avec { n }, le bon mot à 1 et à 2`, p2);

console.log('── T. les textes du Stock');
const PHRASES = ["Échanger : N°", 'Je choisis maintenant la nouvelle case', 'repart dans « À ranger »', 'est maintenant dans', 'Touche la case où tu poses N°${',
  'Hors connexion — dernier état', 'Cherche un N°, fais l’inventaire', 'Hors connexion — le Stock', 'Ouvre-le une fois avec du réseau', 'Changer un N° ou publier une annonce demande',
  'Ce dernier état a plus d’un jour', 'Une lecture manque : ouvre ce site', 'À confirmer : repasse sur ce compte', 'touche « Ranger » dans la liste', 'Tout ce qui est en ligne est rangé',
  "'sans titre lu'", 'articles revenus d’un retour', 'Un article revenu d’un retour', '>Remettre en ligne<', 'sans N° connu : à numéroter', "'Annuler — ne rien changer'"];
const restent = PHRASES.filter((p) => stock.includes(p));
dit(!restent.length, `T1 ${PHRASES.length} phrases du Stock passées par tr() (plus en dur dans Stock.jsx)`, restent);
const TEXTES = ['stock.echangerCase', 'stock.choisirNouvelleCase', 'stock.repartARanger', 'stock.maintenantDans', 'stock.toucheCaseOuPoser', 'stock.estDansARanger', 'stock.hlDernierEtat',
  'stock.hlDernierEtatSuite', 'stock.hlJamais', 'stock.hlJamaisSuite', 'stock.hlRefuse', 'stock.hlVieux', 'stock.phraseLectureManque', 'stock.phraseAConfirmer', 'stock.phraseRange',
  'stock.phraseToutRange', 'stock.sansTitreLu', 'stock.revenusRetour', 'stock.revenuRetourUn', 'stock.remettreEnLigne', 'stock.retoursSansNum', 'stock.retourSansNumUn'];
const aplat = (v) => (v && typeof v === 'object' ? [v.one, v.other].join(' | ') : String(v == null ? '' : v));
const t2 = [];
for (const k of TEXTES) {
  if (!new RegExp(`tr\\('${k.replace('.', '\\.')}'`).test(stock)) t2.push(`${k} pas appelée dans Stock.jsx`);
  for (const l of LANGUES) {
    const v = D[l][k];
    if (v == null) { t2.push(`${l}:${k} absente`); continue; }
    if (vars(aplat(v)) !== vars(aplat(D.fr[k]))) t2.push(`${l}:${k} variables ${vars(aplat(v))} ≠ fr ${vars(aplat(D.fr[k]))}`);
    if (l !== 'fr' && aplat(v) === aplat(D.fr[k])) t2.push(`${l}:${k} restée en français`);
  }
}
dit(!t2.length, `T2 ${TEXTES.length} clés du Stock dans les 5 langues, mêmes variables, aucune restée en français`, t2);

console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
