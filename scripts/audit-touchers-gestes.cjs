// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LES TOUCHERS DES GESTES COURANTS » (22 déc., regard de revendeur ; CLAUDE.md §2.10 : « 1 à 2
//  touchers par geste courant »). Lecture seule, rapide (aucun navigateur) : il garde la RÉFÉRENCE que le banc
//  `scripts/bancs/regard-revendeur.cjs` mesure dans l'app rendue (trois revendeurs inventés, 390 tactile et 1512).
//   T1 la référence existe et se lit ; chaque revendeur a ses deux largeurs ;
//   T2 les cinq gestes courants (`COURANTS` : voir ce qui s'est vendu, imprimer, quoi poster, trouver un N°,
//      répondre à une offre) ont une référence pour Karim aux deux largeurs (Léa et Sophie : ceux qu'elles ont, `SANS`) ;
//   T3 aucun geste courant ne dépasse `PLAFOND_COURANT` touchers ;
//   T4 aucune référence ne MONTE par rapport à origin/main (un geste qui s'allonge se voit ici, même sans banc) ;
//   T5 le banc juge bien avec CETTE référence (`juger` + `lireReference`) et joue chaque geste courant ;
//   T6 le juge est rouge sur un toucher de plus, sur une impasse, et vert sur un toucher de moins.
//   T7 « retrouver un N° » : dans Annonces, l'article dont le N° EST celui tapé passe en tête (`numeroEnTete`, la vraie
//      fonction de src/articles/modele.js, exécutée) — « 3 » ne sort plus d'abord les tailles 36, 37 ; un mot n'y change rien ;
//      rien n'est retiré ; « 003 », « n°3 » valent « 3 » ; et l'écran l'appelle bien.
//  `--prouve` : chaque mutation (référence montée, plafond dépassé, juge affaibli) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const JUGE = require('./bancs/_regard-revendeur-juge.cjs');
const RACINE = path.join(__dirname, '..');
const BANC = path.join(__dirname, 'bancs', 'regard-revendeur.cjs');
const GESTES = path.join(__dirname, 'bancs', '_regard-revendeur-gestes.cjs');
const PERSONAS = ['lea', 'karim', 'sophie'];
const LARGEURS = ['390', '1512'];
// Les gestes courants qu'un revendeur n'a PAS dans l'app, et pourquoi (jamais pour cacher un geste qui s'allonge) :
//   · Sophie, eBay seul : ni offre Vinted, ni N° (ses commandes eBay arrivent « N° à poser ») ; « Imprimer » (l'étiquette
//     prépayée d'eBay) n'apparaît pas encore dans la base du banc : c'est `ebay-seul-parcours.cjs` (P4, « Imprimer 1 ») qui le garde ;
//   · Léa, offre Extension 10 € : VRM est en aperçu flouté (décision du 21 déc., src/abonnement/offresApp.js) — Annonces et
//     Messages sont fermés, le N° et l'offre se font dans l'extension.
//   · Karim à l'ordinateur, « retrouver un N° » : le tableau d'Annonces trouve la ligne, mais le banc n'a pas encore su
//     l'ouvrir d'un toucher (la ligne coche) — à mesurer avant de poser une référence, jamais un nombre deviné.
const SANS = { sophie: ['trouvernum', 'offre', 'imprimer'], lea: ['trouvernum', 'offre'] };
const SANS_LARGEUR = { 'karim 1512': ['trouvernum'] };

function referenceMain() {
  try {
    const rel = path.relative(RACINE, JUGE.FICHIER_REFERENCE).split(path.sep).join('/');
    return JSON.parse(execFileSync('git', ['show', `origin/main:${rel}`], { cwd: RACINE, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  } catch (_) { return null; }   // pas encore sur main : T4 n'a rien à comparer
}

function controler({ ref, refMain, juge = JUGE.juger, banc, gestes }) {
  const r = [];
  const ok = (c, m) => { if (!c) r.push(m); };
  ok(ref && typeof ref === 'object', 'T1 référence illisible');
  if (!ref) return r;
  for (const p of PERSONAS) for (const w of LARGEURS) ok(ref[p] && ref[p][w], `T1 ${p} ${w} : aucune référence`);
  for (const p of PERSONAS) for (const w of LARGEURS) for (const g of JUGE.COURANTS) {
    if ((SANS[p] || []).includes(g) || (SANS_LARGEUR[`${p} ${w}`] || []).includes(g)) continue;
    const v = ((ref[p] || {})[w] || {})[g];
    ok(Number.isInteger(v), `T2 ${p} ${w} ${g} : pas de référence`);
    if (Number.isInteger(v)) ok(v <= JUGE.PLAFOND_COURANT, `T3 ${p} ${w} ${g} : ${v} touchers (plafond ${JUGE.PLAFOND_COURANT})`);
  }
  if (refMain) for (const p of Object.keys(refMain).filter((k) => !k.startsWith("_"))) for (const w of Object.keys(refMain[p] || {})) for (const [g, v] of Object.entries(refMain[p][w] || {})) {
    if (!Number.isInteger(v)) continue;
    const n = ((ref[p] || {})[w] || {})[g];
    ok(n == null ? false : n <= v, `T4 ${p} ${w} ${g} : ${n == null ? 'référence retirée' : n + ' touchers'} (main : ${v})`);
  }
  ok(/JUGE\.juger\(/.test(banc) && /lireReference\(\)/.test(banc), 'T5 le banc ne juge pas avec la référence');
  for (const g of JUGE.COURANTS) ok(new RegExp(`id: '${g}'`).test(gestes), `T5 le banc ne joue pas « ${g} »`);
  const m = { lea: { 390: { imprimer: { touchers: 2 } } } };
  ok(juge(m, { lea: { 390: { imprimer: 1 } } }).rouges.length === 1, 'T6 le juge ne voit pas un toucher de plus');
  ok(juge({ lea: { 390: { imprimer: { impasse: 'x' } } } }, { lea: { 390: { imprimer: 2 } } }).rouges.length === 1, 'T6 le juge ne voit pas une impasse');
  ok(juge(m, { lea: { 390: { imprimer: 3 } } }).rouges.length === 0, 'T6 le juge rougit sur un toucher de moins');
  return r;
}

// T7 : la vraie fonction, exécutée (module ESM) ; `src` = le texte de l'écran qui doit l'appeler.
function essaiNumero(fichier = path.join(RACINE, 'src', 'articles', 'modele.js')) {
  const code = `import { numeroEnTete } from ${JSON.stringify(require('url').pathToFileURL(fichier).href)};
    const L = [{ numero: '406', t: 'a' }, { numero: '3', t: 'b' }, { numero: 'B3', t: 'c' }, { numero: '36', t: 'd' }, { numero: '003', t: 'e' }];
    const o = (q) => numeroEnTete(L, q).map((x) => x.t).join('');
    process.stdout.write(JSON.stringify({ trois: o('3'), n: o('n°3'), b: o('B3'), mot: o('nike'), vide: o(''), long: numeroEnTete(L, '3').length }));`;
  try { return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (_) { return null; }
}
function controlerNumero(r, ecran) {
  const out = [];
  if (!r) return ['T7 numeroEnTete ne s\'exécute pas'];
  if (r.trois !== 'beacd') out.push(`T7 « 3 » : l'article N° 3 n'est pas en tête (${r.trois})`);
  if (r.n !== 'beacd') out.push(`T7 « n°3 » ne vaut pas « 3 » (${r.n})`);
  if (r.b !== 'cabde') out.push(`T7 « B3 » : l'archive B3 n'est pas en tête (${r.b})`);
  if (r.mot !== 'abcde' || r.vide !== 'abcde') out.push('T7 un mot ou une recherche vide change l\'ordre');
  if (r.long !== 5) out.push('T7 un article a disparu');
  if (!/numeroEnTete\(\s*trierArticles\(filtrerArticles\(/.test(ecran)) out.push('T7 Annonces n\'appelle plus numeroEnTete sur sa liste');
  return out;
}

const etat = { ref: JUGE.lireReference(), refMain: referenceMain(), banc: fs.readFileSync(BANC, 'utf8'), gestes: fs.readFileSync(GESTES, 'utf8') };
const ECRAN_ANNONCES = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'AnnoncesEgalite.jsx'), 'utf8');
const rouges = [...controler(etat), ...controlerNumero(essaiNumero(), ECRAN_ANNONCES)];
if (process.argv.includes('--prouve')) {
  const copie = () => JSON.parse(JSON.stringify(etat.ref));
  const mutations = [
    ['référence montée par rapport à main', () => { const ref = copie(); const base = etat.refMain || copie(); ref.lea['390'].imprimer = (base.lea['390'].imprimer || 1) + 1; return { ...etat, ref, refMain: base }; }],
    ['plafond courant dépassé', () => { const ref = copie(); ref.karim['1512'].offre = JUGE.PLAFOND_COURANT + 1; return { ...etat, ref, refMain: null }; }],
    ['geste courant sans référence', () => { const ref = copie(); delete ref.lea['390'].vendu; return { ...etat, ref, refMain: null }; }],
    ['juge affaibli (« ≥ » au lieu de « > »)', () => ({ ...etat, juge: (me, re) => ({ rouges: JUGE.juger(me, re).rouges.filter((x) => !/touchers/.test(x)) }) })],
    ['banc qui ne lit plus la référence', () => ({ ...etat, banc: etat.banc.replace(/lireReference\(\)/g, '{}') })],
  ];
  mutations.push(['N° tapé plus en tête (l\'écran ne l\'appelle plus)', () => null]);
  let tues = 0;
  const ecranSans = ECRAN_ANNONCES.replace(/numeroEnTete\(/g, '(');
  for (const [nom, f] of mutations) { const e = f(); const n = e ? controler(e).length : controlerNumero(essaiNumero(), ecranSans).length; console.log(`${n ? '✓ tuée' : '✗ SURVIT'} : ${nom}`); if (n) tues++; }
  if (tues !== mutations.length) { console.log(`✗ audit-touchers-gestes --prouve : ${mutations.length - tues} mutation(s) survivent`); process.exit(1); }
}
for (const x of rouges) console.log('  ✗ ' + x);
console.log(rouges.length ? `✗ audit-touchers-gestes : ${rouges.length} rouge(s)` : `✅ audit-touchers-gestes : les ${JUGE.COURANTS.length} gestes courants tiennent leur référence (≤ ${JUGE.PLAFOND_COURANT} touchers, jamais plus que main)`);
process.exit(rouges.length ? 1 : 0);
