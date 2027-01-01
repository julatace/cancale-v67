#!/usr/bin/env node
// audit-tampon-attend (31 déc. 2026) — L'ÉTIQUETTE ATTEND L'OFFRE ET LES N° (Julien : « toujours pas les numéros sur mes bordereaux »).
// La règle (src/impression/lecturesTampon.js) est EXÉCUTÉE ; son branchement est lu dans Comptabilite.jsx et Impression.js.
//   A  offre pas lue ⇒ on attend, quel que soit le reste ; propriétaire, plan connu, « pas obligatoire » ⇒ lue ;
//   B  offre à N° : une vente Vinted sans N° et des sources pas toutes lues ⇒ on attend ; tout lu ⇒ jamais (« N° ? » se dit ailleurs) ;
//   C  Starter, Gratuit : aucun N° de VRM à attendre ;  D  un lot : tous ses articles comptent ;
//   E  l'attente est bornée, rend ce qui manque encore, et s'arrête dès que c'est lu ;
//   F  la signature du PDF préparé d'avance change quand l'offre arrive (le défaut : le PDF sans N° restait « prêt ») ;
//   H  (1er janv.) un N° donné d'office à une vente dont l'article n'est pas prouvé n'est pas sûr : tu à l'écran, jamais imprimé, demandé ;
//   I  (1er janv.) le N° réellement imprimé est gardé avec l'heure (src/impression/numeroImprime.js) ; l'article se révèle un autre ⇒ dit une fois ;
//   J  (1er janv.) deux rendus dans la même tâche : la règle d'identité gardée (`memoVersion`) relit sa clé à CHAQUE rendu ;
//   K  (1er janv.) la transaction lue APRÈS la liste des ventes remet aussitôt le N° de son article ;
//   G  lot, rangée, préparation d'avance et impression directe passent par elle ; toujours pas lu ⇒ une question, dans les 5 langues.
// L'app rendue : scripts/bancs/tout-imprimer.cjs (T). `--prouve` : chaque règle réaffaiblie doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), i0 = process.argv.indexOf('--regle');
const F = i0 > 0 ? path.resolve(process.argv[i0 + 1]) : path.join(R, 'src/impression/lecturesTampon.js');
if (process.argv.includes('--prouve')) {
  const s = fs.readFileSync(F, 'utf8'), abs = s.replace("'../abonnement/numerosOffre.js'", JSON.stringify(pathToFileURL(path.join(R, 'src/abonnement/numerosOffre.js')).href)); let rate = 0;
  for (const [nom, a, b] of [['offre jamais attendue', "return 'offre';", "return '';"], ['N° jamais attendus', "return 'numeros';", "return '';"], ['N° neuf cru sans preuve', 'if (!identite) return true;', 'if (!identite) return false;'], ['N° contredit par l’annonce cru', 'return !!n && cle(n) !== cle(ov.numero);', 'return false;'], ['N° pas sûr jamais attendu', "? 'identite' : ''", "? '' : ''"], ['attente sans fin utile', "if (!m || maintenant() >= fin) return m;", "return m;"], ['un lot à moitié lu passe', 'l.nums.every(Boolean)', 'l.nums.some(Boolean)'], ['signature aveugle', ": 'pas-lue'", ": 'num'"]]) {
    if (!abs.includes(a)) { console.log(`❌ mutation « ${nom} » introuvable`); rate++; continue; }
    const f = path.join(os.tmpdir(), `tampon-attend-${process.pid}.mjs`); fs.writeFileSync(f, abs.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--regle', f], { encoding: 'utf8' }); fs.unlinkSync(f);
    const ok = r.status === 1 && /❌/.test(r.stdout); if (!ok) rate++; console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${ok ? 'rouge' : 'PAS rouge'}`);
  }
  process.exit(rate ? 1 : 0);
}
let ko = 0; const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' → ' + JSON.stringify(d)}`); };
(async () => {
  const L = await import(pathToFileURL(F).href), m = L.manqueAuTampon, v = (num, x = {}) => ({ site: 'vinted', num, ...x }), P = { ok: true, proprietaire: true };
  dit(m({ plan: null, reponse: null, lignes: [v('21')], identitesLues: true }) === 'offre' && m({ plan: null, reponse: { ok: false, proprietaire: true }, lignes: [v('21')] }) === 'offre', 'A l’offre pas lue (aucune réponse, réponse en erreur) ⇒ on attend l’offre');
  dit(m({ plan: null, reponse: P, lignes: [v('21')] }) === '' && m({ plan: 'pro', reponse: null, lignes: [v('21')] }) === '', 'A propriétaire ou plan connu ⇒ l’offre est lue');
  dit(m({ plan: null, reponse: P, lignes: [v('21'), v('')], identitesLues: false }) === 'numeros', 'B une vente sans N° et des sources pas lues ⇒ on attend les N°');
  dit(m({ plan: null, reponse: P, lignes: [v('')], identitesLues: true }) === '' && m({ plan: null, reponse: P, lignes: [v('21')], identitesLues: false }) === '' && m({ plan: null, reponse: P, lignes: [{ site: 'ebay', num: '' }], identitesLues: false }) === '', 'B tout lu, ou chaque N° déjà là, ou un autre site ⇒ rien à attendre');
  dit(m({ plan: 'extension', reponse: null, lignes: [v('')], identitesLues: false }) === '', 'C Starter : aucun N° de VRM à attendre');
  dit(m({ plan: 'pro', reponse: null, lignes: [v('21', { nums: ['21', ''] })], identitesLues: false }) === 'numeros' && m({ plan: 'pro', reponse: null, lignes: [v('', { nums: ['21', '22'] })], identitesLues: false }) === '', 'D un lot : chacun de ses articles');
  const S = L.numeroPasSur, auto = { numero: '27', autoAssigned: true, autoShip: true };
  dit(S(auto, '') === true && S(auto, null) === true && S(auto, 'i1', '24') === true, 'H N° donné d’office : article pas prouvé, ou son annonce porte un AUTRE N° ⇒ pas sûr');
  dit(S(auto, 'i1', '') === false && S(auto, 'i1', '27') === false && S({ numero: '27', autoAssigned: false }, '') === false && S({ numero: '27' }, '') === false && S({ autoAssigned: true, numero: '' }, '') === false && S(null, '') === false, 'H annonce prouvée sans N°, même N°, N° posé par lui, rien de posé ⇒ sûr (ou rien à dire)');
  dit(m({ plan: null, reponse: P, lignes: [v('21'), v('', { pasSur: true })] }) === 'identite' && m({ plan: 'extension', reponse: null, lignes: [v('', { pasSur: true })] }) === '', 'H un tel article dans le lot ⇒ on attend, puis on demande ; une offre sans N° n’attend rien');
  let t = 0; const h = { maintenant: () => t, dormir: async (n) => { t += n; } };
  dit(await L.attendreLectures(() => (t >= 1200 ? '' : 'offre'), h) === '' && t >= 1200 && t < 1500, 'E lue au bout de 1,2 s ⇒ l’attente s’arrête là', t);
  t = 0; dit(await L.attendreLectures(() => 'offre', h) === 'offre' && t >= 8000 && t < 8500, 'E jamais lue ⇒ 8 s au plus, et ce qui manque est rendu', t);
  const e = L.empreinteOffre; dit(new Set([e(null, null), e(null, P), e('extension', null)]).size === 3, 'F l’empreinte de l’offre : pas lue, avec N°, sans N° — trois PDF différents');
  const C = fs.readFileSync(path.join(R, 'src/ecrans/Comptabilite.jsx'), 'utf8'), I = fs.readFileSync(path.join(R, 'src/ecrans/Impression.js'), 'utf8');
  dit(/reglageImpressionChoisi\(\), empreinteOffre\(/.test(C), 'F la signature du PDF compte l’offre');
  dit(/if \(!opts\.lu && manqueTamponRef\.current\(cles\)\)/.test(C) && /if \(lu !== true && manqueTamponRef\.current\(\[l\.cle\]\)\)/.test(C) && /if \(manqueTamponRef\.current\(lignes\.map\(\(l\) => l\.cle\)\)\)/.test(C), 'G le lot, la rangée et la préparation d’avance attendent');
  dit(/const ok = await askConfirm\([^\n]*impr\.nums\.offreTitre[^\n]*\n\s*if \(ok\) noterSansNumero\(\); return ok;/.test(C) && /if \(relance !== true && manqueVenteRef\.current\(o\)\)/.test(C) && /const offrePasLueIci = !!\(await attendreOffre\(/.test(I), 'G toujours pas lu ⇒ la question avant d’imprimer ; l’impression directe attend aussi');
  const numTuOk = /const numTu = \(o\) => \(needsBordereau\(o && o\.status\) \|\| aExpedier\(o\)\) && venteNumPasSur\(o\);/.test(C);
  dit(numTuOk && /if \(ve\) return numTu\(ve\) \? '' :/.test(C) && /numTu\(soldByTxn\[txB\]\)\) return '';/.test(C) && /\(o && !numTu\(o\) \? \(\(effEntry\(o\)/.test(C), 'H le N° d’une vente à envoyer, pas sûr, n’est rendu par aucune des lectures communes');
  dit(/pasSur: !enLotV && venteNumPasSur\(o\)/.test(C) && /pasSur: !lotLuDe\(o\) && venteNumPasSur\(o\)/.test(C) && /if \(m === 'identite'\) \{/.test(C) && /relireTxnItemDe\(ventes\(\)\)/.test(C) && /\('numero' in patch\) && !\('autoAssigned' in patch\)/.test(C), 'H lot, rangée, impression directe : Attendre, sans N°, ou choisir ; un N° posé par lui devient sûr');
  const N = await import(pathToFileURL(path.join(R, 'src/impression/numeroImprime.js')).href), cle = (x) => String(x).replace(/^0+(?=\d)/, '');
  let g = N.avecNumImprime({ 9204: '2027-01-01T09:00:00.000Z' }, 9204, '27', '2027-01-01T09:00:00.000Z');
  dit(g[9204] === '2027-01-01T09:00:00.000Z' && g['n:9204'].n === '27' && g['n:9204'].at === '2027-01-01T09:00:00.000Z', 'I le N° écrit et l’heure sont gardés, la date d’impression ne change pas', g);
  const p1 = N.etiquettePerimee(g, 9204, '24', cle); g = N.avecDit(g, 9204, '24'); const p2 = N.etiquettePerimee(g, 9204, '24', cle), p3 = N.etiquettePerimee(g, 9204, '25', cle);
  dit(p1 && p1.imprime === '27' && p1.article === '24' && p1.dit === false && p2.dit === true && p3.dit === false && g['n:9204'].n === '27', 'I 27 imprimé, l’article est le 24 ⇒ dit une fois ; un autre changement se redit', [p1, p2, p3]);
  dit(!N.etiquettePerimee(g, 9204, '', cle) && !N.etiquettePerimee(g, 9204, '027', cle) && !N.etiquettePerimee(N.avecNumImprime({}, 1, ''), 1, '24', cle) && !N.etiquettePerimee({ 9204: 'x' }, 9204, '24', cle) && !N.etiquettePerimee(N.avecNumImprime({}, 1, '31 · 24'), 1, '24 · 31', cle), 'I article pas prouvé, même N°, rien d’imprimé ou ancienne impression ⇒ aucune alerte');
  const E = { permis: true, lue: true, tampons: { a4: { num: true }, th: { num: true }, types: {} } };
  dit(N.numSurEtiquette('27', E) === '27' && N.numSurEtiquette('27', { ...E, permis: false }) === '' && N.numSurEtiquette('27', { ...E, lue: false }) === '' && N.numSurEtiquette('27', { ...E, tampons: { a4: { num: false } } }) === '', 'I seul un N° vraiment écrit sur le papier est noté');
  dit((C.match(/noterApresImpression\(/g) || []).length >= 4 && /noterNumsImprimes\(its\.filter/.test(C) && /perimC \? \{ cle: 'etiquette-perimee'/.test(C) && /if \(!p \|\| p\.dit\) continue;/.test(C), 'I lot, rangée et impression directe le notent ; la rangée et un dialogue le disent');
  { const i = C.indexOf('  const memoVersion = (nom, fn, cle) => (o) => {'), j = C.indexOf('\n  };', i) + 5, corps = C.slice(i, j);
    const jouer = (src) => { const memosVersion = { current: {} }, o = { tx: 1 }, rendu = (n) => new Function('memosVersion', 'n', `const _renduMemo = {}; ${src} return memoVersion('effective', () => n, () => [n]);`)(memosVersion, n);
      const a = rendu('27')(o), b = rendu('24')(o); return a + ',' + b; };
    dit(i > 0 && jouer(corps) === '27,24', 'J deux rendus dans la même tâche : le second rend le N° à jour (24), jamais celui d’avant', i > 0 && jouer(corps));
    dit(jouer(corps.replace('e.lue !== _renduMemo', '!e.lue')) === '27,27', 'J la règle d’avant (relue une fois par tâche) rendait encore 27 : ce contrôle le voit'); }
  { const d = C.indexOf("ovNext[tid] = { ...(cur||{}), numero: reuse, autoAssigned: false }"), q = /\n  \}, \[([^\]]*)\]\);/.exec(C.slice(d));
    dit(d > 0 && !!q && /\btxnItem\b/.test(q[1]), 'K la transaction lue après la liste remet aussitôt le N° de SON article (la passe des N° dépend de `txnItem`)', q && q[1]); }
  for (const l of ['fr', 'en', 'es', 'it', 'de']) { const s = fs.readFileSync(path.join(R, `src/i18n/langues/${l}/impression.js`), 'utf8'); dit(['lecture', 'titre', 'offreTitre', 'desc', 'sans', 'attendre', 'pasSurTitre', 'pasSurDesc', 'choisir', 'choisirTitre', 'choisirDesc', 'autre'].every((k) => new RegExp(`"impr\\.nums\\.${k}": "[^"]{4,}"`).test(s)) && /"impr\.perim\.titre": "[^"]*\{a\}[^"]*\{b\}/.test(s), `G les textes en ${l}`); }
  console.log(ko ? `\n❌ audit-tampon-attend : ${ko} rouge(s)` : '\n✅ audit-tampon-attend : vert'); process.exit(ko ? 1 : 0);
})();
