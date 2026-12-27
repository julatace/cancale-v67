#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT · ARGENT › CONSTATS POUR DÉCIDER (24 déc. 2026, lot constats-decisions — propositions 168 à 183)
// ═══════════════════════════════════════════════════════════════════════════
// Calcule chaque constat (src/argent/constatsDecisions.js) sur un JEU INVENTÉ dont chaque valeur attendue est écrite ICI,
// calculée à la main (le calcul en commentaire) — jamais recopiée d'une exécution. Puis :
//   · R (relevé) : la date de l'achat RELIÉ part dans le relevé ([13], `releveVentes`), revient dans la ligne (`lignesDuReleve`)
//     et dans l'article vendu (`articleVendu`), avec la date de versement ([9]) et le modèle sûr ;
//   · S (stock) : la publication d'Annonces (`stockConstats`) : par modèle et pointure, par compte, temps mort, mis de côté ;
//   · M (mutations) : chaque règle est réaffaiblie dans une COPIE du module : l'audit doit ROUGIR sur chacune ;
//   · C (code) : l'écran ne calcule rien, il n'est monté que dans les Analyses d'Argent (porte « Tout VRM » 19,99 €), ses
//     textes passent par tr() (5 langues), aucun « paire », aucun conseil « où / quand vendre », sa ligne « Quoi de neuf ».
// Aucune donnée réelle, aucune lecture ni écriture en base.
// Lancer : node scripts/audit-constats-decisions.cjs
// ═══════════════════════════════════════════════════════════════════════════
process.env.TZ = 'UTC';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const SRC = path.join(R, 'src', 'argent', 'constatsDecisions.js');

let rouges = 0, verts = 0;
const dit = (ok, quoi, vu) => { if (ok) { verts += 1; if (!process.env.MUET) console.log('✅ ' + quoi); } else { rouges += 1; if (!process.env.MUET) console.log('❌ ' + quoi + (vu !== undefined ? ' — vu : ' + JSON.stringify(vu) : '')); } };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ── LE JEU INVENTÉ ──────────────────────────────────────────────────────────
// « Maintenant » : jeudi 24 décembre 2026, 12 h UTC. t(m, j) = le jour j du mois m (0 = janvier) à midi.
const t = (m, j) => Date.UTC(2026, m, j, 12);
const J = 86400000;
const NOW = t(11, 24);
const AF1 = { cle: 'af1', nom: 'Air Force 1' }, DUNK = { cle: 'dunk', nom: 'Dunk' };
const A = (id, o) => ({ plateforme: 'Vinted', compte: 'a', id: String(id), frais: null, titre: 'Article ' + id, marque: '', taille: '', numero: String(id), item: '', enLigne: null, achatTs: null, verse: null, modele: null, achat: null, ...o });
const ARTS = [
  A(1, { item: 'i1', modele: AF1, taille: '42', achatTs: t(6, 1), ts: t(6, 20), eur: 80, achat: 40, enLigne: t(6, 5), verse: t(6, 25) }),
  A(2, { item: 'i2', modele: AF1, taille: '42', achatTs: t(6, 10), ts: t(7, 25), eur: 60, achat: 30, enLigne: t(6, 12), verse: t(7, 30) }),
  A(3, { item: 'i3', modele: AF1, taille: '43', achatTs: t(6, 15), ts: t(9, 20), eur: 50, achat: 35, enLigne: t(6, 16), verse: t(9, 22) }),
  A(4, { item: 'i4', modele: DUNK, achatTs: t(9, 1), ts: t(9, 11), eur: 100, achat: 50, enLigne: t(9, 3), verse: t(9, 15) }),
  A(5, { item: 'i5', modele: DUNK, achatTs: t(9, 5), ts: t(10, 1), eur: 90, achat: 60, enLigne: t(9, 6), verse: t(10, 4) }),
  A(6, { item: 'i6', modele: DUNK, achatTs: t(9, 20), ts: t(11, 10), eur: 70, achat: 50, enLigne: t(9, 21), verse: null }),
  A(7, { plateforme: 'eBay', compte: 'e', ts: t(11, 5), eur: 120 }),
  A(8, { item: 'i8', ts: t(11, 15), eur: 45, achat: 20, enLigne: t(11, 1) }),
  A(9, { item: 'i9', ts: t(11, 1), eur: 40, enLigne: t(8, 2) }),
  A(10, { item: 'i10', ts: t(11, 20), eur: 30, enLigne: t(9, 1) }),
];
// (27 déc., audit « chiffres ») Les ventes FAITES (`ventesFaites`) : les dix finalisées, plus DEUX de décembre pas encore finalisées — le flux et
// le point mort les comptent (avant : les seules finalisées, « 4 vendus » pour 56). L'attente d'avant (5 en décembre) codait ce défaut.
const VENDUS = [...ARTS.map((x) => x.ts), t(11, 22), t(11, 23)];
// La publication des achats (forme `ligneStatsAchat`) : [t, site, compte, centimes, devise, marque, annulé, lue, seul].
const PUB = { v: 1, owner: 'o', depuis: t(0, 1), L: [
  [t(6, 1), 'vinted', 'a', 4000, 'EUR', '', 0, 0, 0], [t(6, 10), 'vinted', 'a', 3000, 'EUR', '', 0, 0, 0],
  [t(6, 15), 'vinted', 'a', 3500, 'EUR', '', 0, 0, 0], [t(6, 20), 'vinted', 'a', null, '', '', 0, 0, 0],
  [t(6, 22), 'vinted', 'a', 2000, 'EUR', '', 1, 0, 0],                                  // annulé : écarté
  [t(9, 1), 'vinted', 'a', 5000, 'EUR', '', 0, 0, 0], [t(9, 5), 'vinted', 'a', 6000, 'EUR', '', 0, 0, 0],
  [t(9, 20), 'vinted', 'a', 5000, 'EUR', '', 0, 0, 0], [t(9, 25), 'ebay', 'e', 3000, 'USD', '', 0, 0, 0],   // autre devise : écarté
  [t(11, 2), 'vinted', 'a', 2500, 'EUR', '', 0, 0, 0], [t(11, 3), 'leboncoin', '', null, '', '', 0, 0, 0],
] };
// Le journal des prix lus (`vrm_prix_lus`), commencé le 1er juin.
const JOURNAL = { v: 1, debut: '2026-06-01', a: {
  i3: [[t(6, 16), 6000], [t(8, 1), 5500]],      // baisse le 1er sept., vendue le 20 oct. (49 j) : pas dans les 7 j
  i9: [[t(8, 2), 5000], [t(10, 1), 4000]],      // baisse le 1er nov., vendue le 1er déc. : non
  i10: [[t(9, 1), 4000]],
  i6: [[t(9, 21), 8000], [t(11, 5), 7000]],     // baisse le 5 déc. (depuis VRM le 4), vendue le 10 : oui
  i5: [[t(9, 6), 10000], [t(9, 28), 9000]],     // baisse le 28 oct. (à la main), vendue le 1er nov. : oui
  i8: [[t(11, 1), 5000], [t(11, 20), 4500]],    // baisse le 20 déc. : trop récente (vendue AVANT, le 15)
  i4: [[t(9, 3), 9000], [t(9, 5), 9500]],       // une HAUSSE : pas une baisse
} };
const HIST = [{ item: 'i6', avant: 80, apres: 70, at: new Date(t(11, 4)).toISOString() }];
const STOCK = { v: 1, dort: { total: 20, datesConnues: 18, seuils: { 30: { n: 10 }, 60: { n: 7 }, 90: { n: 2 } } },
  parModele: { 'af1|42': { n: 4, nom: 'Air Force 1' }, 'dunk|': { n: 2, nom: 'Dunk' }, 'af1|43': { n: 1, nom: 'Air Force 1' } }, sansModele: 5,
  parCompte: { 'Vinted|a': { n: 5, cent: 20000, nPrix: 4 }, 'Vinted|b': { n: 2, cent: 0, nPrix: 0 } },
  miseEnLigne: { '2026-12': [1, 3, 5, 10], '2026-11': [2, 2], '2025-01': [7] },
  deCote: { n: 2, cent: 5000, nPrix: 1, motifs: { defaut: 1, reparer: 1 } } };

async function verifier(M, prefixe = '') {
  const P = (q) => prefixe + q;
  // 168 · cohortes (juillet → décembre). Juillet : 4 achats comptés (l'annulé écarté) ; reliés : n°1 (19 j), n°2 (46 j), n°3 (97 j)
  //   ⇒ 30 j : 1 · 60 j : 2 · 90 j : 2 ; revenu 80 + 60 + 50 = 190. Septembre : fenêtre 90 j (1er oct. + 90 = 30 déc.) pas encore.
  //   Octobre : 3 achats (USD écarté) ; n°4 (10 j), n°5 (27 j), n°6 (51 j) ; 30 j : 2 ; 60 j : pas encore (1er nov. + 60 = 31 déc.).
  const K = M.cohortesAchats({ arts: ARTS, pubAchats: PUB, maintenant: NOW });
  dit(egal(K.mois.map((m) => m.cle), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']), P('168 · six mois, du plus ancien'), K.mois.map((m) => m.cle));
  dit(egal([K.mois[0].achats, K.mois[0].fen, K.mois[0].revenu], [4, { 30: 1, 60: 2, 90: 2 }, 190]), P('168 · juillet : 4 achats, 1/2/2 vendus à 30/60/90 j, 190 € revenus'), [K.mois[0].achats, K.mois[0].fen, K.mois[0].revenu]);
  dit(K.mois[2].fen[90] === null && K.mois[2].fen[60] === 0, P('168 · septembre : 90 j pas encore écoulés ⇒ null, jamais 0'), K.mois[2].fen);
  dit(egal([K.mois[3].achats, K.mois[3].fen, K.mois[3].revenu], [3, { 30: 2, 60: null, 90: null }, 260]), P('168 · octobre : 3 achats (USD écarté), 30 j : 2, 60 j pas encore'), [K.mois[3].achats, K.mois[3].fen, K.mois[3].revenu]);
  dit(K.mois[5].achats === 2 && K.relies === 6 && K.n === 10, P('168 · décembre : un achat sans prix reste un achat ; couverture 6 reliées sur 10'), [K.mois[5].achats, K.relies, K.n]);
  const K2 = M.cohortesAchats({ arts: ARTS, pubAchats: { ...PUB, depuis: t(8, 1) }, maintenant: NOW });
  dit(K2.mois[0].achats === null && K2.mois[3].achats === 3, P('168 · un mois avant la publication des achats : null (pas su)'), K2.mois.map((m) => m.achats));
  // 169 · argent dehors : Vinted, achat relié ET versement lus : 24, 51, 99, 14, 30 ⇒ médiane 30 ; 5 sur 9 ventes Vinted.
  //   Air Force 1 : 24, 51, 99 ⇒ 51 ; Dunk : 2 seulement ⇒ pas classé.
  const D = M.argentDehors({ arts: ARTS });
  dit(egal([D.mediane, D.k, D.n, D.autres], [30, 5, 9, 1]), P('169 · médiane 30 j, sur 5 ventes Vinted sur 9 (eBay dit à part)'), [D.mediane, D.k, D.n, D.autres]);
  dit(egal(D.modeles, [{ k: 'af1', nom: 'Air Force 1', n: 3, mediane: 51 }]), P('169 · par modèle : seulement à partir de 3 ventes'), D.modeles);
  dit(M.argentDehors({ arts: ARTS.slice(0, 2) }).mediane === null, P('169 · moins de 3 ventes : null'));
  // 170 · après 60 j : n°3 (96 j), n°9 (90 j), n°10 (80 j) ⇒ 3 vendus, médiane 90 j ; prix ÷ premier : 83,3 · 80 · 75 ⇒ 80 % ;
  //   7 encore en ligne depuis 60 j ⇒ 3 ÷ 10 = 30 %.
  const L = M.apres60({ arts: ARTS, journal: JOURNAL, stockPub: STOCK });
  dit(egal([L.vendus, L.mediane, L.pctPrix, L.kPrix, L.encore, L.part, L.dates, L.n], [3, 90, 80, 3, 7, 30, 9, 10]), P('170 · 3 vendus après 60 j (médiane 90 j, 80 % du premier prix), 7 encore en ligne ⇒ 30 %'), L);
  dit(M.apres60({ arts: ARTS, journal: JOURNAL, stockPub: null }).part === null, P('170 · stock pas publié : la part est null'));
  // Le premier prix n'est pas su pour une annonce plus ancienne que le journal.
  dit(M.premierPrix(JOURNAL, { item: 'i3', enLigne: t(4, 1) }) === null && M.premierPrix(JOURNAL, { item: 'i3', enLigne: t(6, 16) }) === 6000, P('177 · premier prix : seulement pour une annonce mise en ligne après le début du journal'));
  // 171 · mois de stock (90 j avant le 24 déc. = 25 sept.) : af1|42 → 0 vente ⇒ null ; af1|43 → n°3 ⇒ 1 ÷ (1/3) = 3 ;
  //   dunk| → n°4, 5, 6 ⇒ 2 ÷ (3/3) = 2. Ordre : sans vente d'abord, puis le plus de mois.
  const S = M.moisDeStock({ arts: ARTS, stockPub: STOCK, maintenant: NOW });
  dit(egal(S.lignes.map((l) => [l.cle, l.enLigne, l.vendus90, l.mois]), [['af1|42', 4, 0, null], ['af1|43', 1, 1, 3], ['dunk|', 2, 3, 2]]), P('171 · mois de stock par modèle et pointure'), S.lignes);
  dit(S.sansModele === 5 && M.moisDeStock({ arts: ARTS, stockPub: { dort: {} }, maintenant: NOW }) === null, P('171 · sans publication par modèle : null ; les annonces sans modèle sont dites'));
  // 172 · flux : juillet +4 −1 = 3 (105 € connus, 1 sans prix ; sorti 40 €) ; décembre +2 −7 = −5 (25 €, 1 sans ; sortis 70 €, 5 sans : 2 pas encore finalisées).
  const F = M.fluxStock({ arts: ARTS, vendus: VENDUS, pubAchats: PUB, maintenant: NOW });
  dit(egal([F[0].entrees, F[0].entreesEur, F[0].entreesSans, F[0].sorties, F[0].sortiesEur, F[0].solde], [4, 105, 1, 1, 40, 3]), P('172 · juillet : +4 −1 = +3, au prix d\'achat connu'), F[0]);
  dit(egal([F[3].entrees, F[3].entreesEur, F[3].sorties, F[3].sortiesEur, F[3].solde], [3, 160, 2, 85, 1]), P('172 · octobre : +3 −2 = +1'), F[3]);
  dit(egal([F[5].entrees, F[5].entreesEur, F[5].entreesSans, F[5].sorties, F[5].sortiesEur, F[5].sortiesSans, F[5].solde], [2, 25, 1, 7, 70, 5, -5]), P('172 · décembre : +2 −7 = −5 (les pas encore finalisées comprises), les prix manquants nommés'), F[5]);
  dit(M.fluxStock({ arts: ARTS, vendus: VENDUS, pubAchats: null, maintenant: NOW })[0].entrees === null, P('172 · achats pas lus : entrées null, jamais 0'));
  dit(((x) => x.sorties === null && x.solde === null)(M.fluxStock({ arts: ARTS, vendus: null, pubAchats: PUB, maintenant: NOW })[5]) && M.pointMort({ arts: ARTS, vendus: null, fixesMois: 10, maintenant: NOW }).faites === null, P('172, 174 · ventes pas lues : pas su, jamais les seules finalisées'));
  // 173 · budget 300 € ; décembre : 25 € lus, 1 achat sans prix ⇒ « au moins », reste 275 €.
  const B = M.budgetAchat({ pubAchats: PUB, budget: 300, maintenant: NOW });
  dit(egal([B.budget, B.depense, B.sansPrix, B.auMoins, B.reste], [300, 25, 1, true, 275]), P('173 · budget : 25 € dépensés (au moins), reste 275 €'), B);
  dit(M.budgetAchat({ pubAchats: PUB, budget: null, maintenant: NOW }).reste === null && M.budgetAchat({ pubAchats: null, budget: 300, maintenant: NOW }).depense === null, P('173 · sans budget ou sans achats lus : null'));
  dit(M.budgetSaisi('300,50') === 300.5 && M.budgetSaisi('') === null && M.budgetSaisi('abc') === undefined && M.budgetSaisi('-5') === undefined, P('173 · la saisie : nombre, vide = retirer, autre = refusé'));
  dit(M.lireBudget({ eur: 300 }) === 300 && M.lireBudget({ eur: 0 }) === null && M.lireBudget(null) === null, P('173 · le budget relu'));
  // 174 · point mort : frais fixes 50 + abonnement 11,98 = 61,98 € ; bénéfice brut moyen des 90 j (n°3 15, n°4 50, n°5 30,
  //   n°6 20, n°8 25) = 140 ÷ 5 = 28 € ⇒ 61,98 ÷ 28 = 2,21 ⇒ 3 ventes ; décembre : 7 ventes faites (dont 2 pas encore finalisées).
  const fx = M.fixesDuMois({ fixes: [{ montant: 50 }, { montant: 'abc' }], depenses: [{ montant: 999, date: '2026-12-01' }] }, 11.98);
  dit(fx === 61.98, P('174 · frais fixes du mois : fixes + abonnements, sans les dépenses ponctuelles'), fx);
  const PM = M.pointMort({ arts: ARTS, vendus: VENDUS, fixesMois: fx, maintenant: NOW });
  dit(egal([PM.parVente, PM.k, PM.besoin, PM.faites], [28, 5, 3, 7]), P('174 · 3 ventes couvrent les frais fixes, 7 faites ce mois'), PM);
  dit(M.pointMort({ arts: ARTS, vendus: VENDUS, fixesMois: null, maintenant: NOW }).raison === 'fixes' && M.pointMort({ arts: ARTS.slice(6), fixesMois: 10, maintenant: NOW }).raison === 'peu', P('174 · frais pas lus ou trop peu de ventes : la raison, jamais un chiffre'));
  // 175 · baisses jugées : i3 (main, non), i9 (main, non), i6 (VRM, oui), i5 (main, oui) ; i8 trop récente ; i4 une hausse.
  const X = M.effetBaisses({ journal: JOURNAL, historiqueVrm: HIST, arts: ARTS, maintenant: NOW });
  dit(egal([X.n, X.vendues, X.taux, X.enAttente], [4, 2, 50, 1]), P('175 · 4 baisses jugées, 2 suivies d\'une vente en 7 j ⇒ 50 %, 1 trop récente'), X);
  dit(egal([X.vrm.n, X.vrm.v, X.vrm.taux, X.main.n, X.main.v, X.main.taux], [1, 1, null, 3, 1, 33]), P('175 · depuis VRM 1 (pas de taux sous 3), à la main 3 (33 %)'), [X.vrm, X.main]);
  dit(X.ebay === null, P('175 · eBay : pas lu ⇒ null, jamais estimé'));
  // 176 · cédé : octobre n°3 (+10) et n°4 (−10) ⇒ 0 € sur 2 ; novembre n°5 10 € ; décembre n°6 10, n°8 5, n°9 10, n°10 10 ⇒ 35 € sur 4 (5 ventes).
  const CE = M.cedeParMois({ arts: ARTS, journal: JOURNAL, maintenant: NOW });
  dit(egal(CE.map((m) => [m.cle, m.cede, m.k, m.n]), [['2026-07', null, 0, 1], ['2026-08', null, 0, 1], ['2026-09', null, 0, 0], ['2026-10', 0, 2, 2], ['2026-11', 10, 1, 1], ['2026-12', 35, 4, 5]]), P('176 · cédé par mois, en euros, avec la couverture'), CE);
  // 177 · prix ÷ premier prix : 83,33 · 111,11 · 90 · 87,5 · 90 · 80 · 75 ⇒ moyenne 88,13 ⇒ 88 % sur 7 ; Dunk 111,11 · 90 · 87,5 ⇒ 96 %.
  const PP = M.ratioPremierPrix({ arts: ARTS, journal: JOURNAL });
  dit(egal([PP.pct, PP.k, PP.n, PP.modeles], [88, 7, 10, [{ k: 'dunk', nom: 'Dunk', n: 3, pct: 96 }]]), P('177 · 88 % du premier prix en moyenne ; Dunk 96 %'), PP);
  // 179 · prix payé par trimestre : Air Force 1 T3 : 40, 30, 35 ⇒ 35 ; ventes 80, 60, 50 ⇒ 60. Dunk T4 : 50, 60, 50 ⇒ 50 ; 100, 90, 70 ⇒ 90.
  const AM = M.prixAchatTrimestres({ arts: ARTS });
  dit(egal(AM.modeles.map((g) => [g.k, g.trimestres.map((q) => [q.k, q.n, q.achat, q.vente]), g.evolution]), [['af1', [['2026-T3', 3, 35, 60]], null], ['dunk', [['2026-T4', 3, 50, 90]], null]]) && AM.k === 6, P('179 · prix d\'achat et de vente médians par trimestre d\'achat'), AM);
  // L'évolution : modèle X, T2 : 10, 20, 30 (20) ; T3 : 22, 24, 26 (24) ⇒ +20 %.
  const XX = (i, m, j, achat) => A(100 + i, { modele: { cle: 'x', nom: 'X' }, achatTs: Date.UTC(2026, m, j, 12), ts: Date.UTC(2026, m, j + 3, 12), eur: 50, achat });
  const AM2 = M.prixAchatTrimestres({ arts: [XX(1, 3, 1, 10), XX(2, 4, 1, 20), XX(3, 5, 1, 30), XX(4, 6, 1, 22), XX(5, 7, 1, 24), XX(6, 8, 1, 26)] });
  dit(AM2.modeles[0].evolution === 20, P('179 · +20 % sur le trimestre d\'avant (deux trimestres pleins)'), AM2.modeles[0]);
  // 180 · bénéfice par jour : 40/19 · 30/46 · 15/97 · 50/10 · 30/27 · 20/51 ⇒ médiane (0,652 + 1,111) ÷ 2 = 0,88 € ; Dunk 1,11 ; Air Force 1 0,65.
  const BJ = M.beneficeParJour({ arts: ARTS });
  dit(egal([BJ.parJour, BJ.k, BJ.modeles.map((g) => [g.k, g.parJour])], [0.88, 6, [['dunk', 1.11], ['af1', 0.65]]]), P('180 · 0,88 € par jour de détention ; Dunk 1,11, Air Force 1 0,65'), BJ);
  const BJ2 = M.beneficeParJour({ arts: [...ARTS, A(11, { achatTs: t(10, 1), ts: t(10, 5), eur: 50, modele: DUNK })] });
  dit(BJ2.k === 6, P('180 · une vente sans prix d\'achat relié n\'entre pas'), BJ2.k);
  // 181 · par compte : a 200 € (4 sur 5 ⇒ au moins), b sans prix (—).
  const PC = M.valeurParCompte({ stockPub: STOCK });
  dit(egal(PC.lignes.map((l) => [l.k, l.valeur, l.auMoins]), [['Vinted|a', 200, true], ['Vinted|b', null, false]]) && PC.n === 7 && PC.nPrix === 4, P('181 · valeur du stock par compte, « au moins » quand un prix manque'), PC);
  // 182 · temps mort : décembre 1, 3, 5, 10 ⇒ 4 j ; novembre 2 seulement ⇒ null ; tout : 1, 2, 2, 3, 5, 7, 10 ⇒ 3 j ; 3 en attente, 90 €.
  const TM = M.tempsMort({ stockPub: STOCK, maintenant: NOW });
  dit(egal([TM.mois[5].mediane, TM.mois[4].mediane, TM.mediane, TM.k], [4, null, 3, 7]), P('182 · arrivée → mise en ligne : 4 j en décembre, 3 j en tout'), TM);
  // 183 · mis de côté : 2, 50 € au moins (1 sur 2 au prix connu).
  const DC = M.misDeCote({ stockPub: STOCK });
  dit(egal([DC.n, DC.valeur, DC.auMoins, DC.motifs], [2, 50, true, { defaut: 1, reparer: 1 }]), P('183 · 2 articles mis de côté, valeur à part au moins 50 €'), DC);
  dit(M.misDeCote({ stockPub: null }) === null, P('183 · stock pas publié : null'));
  // L'ensemble
  dit(M.constatsDecisions({ arts: undefined }).etat === 'encours' && M.constatsDecisions({ arts: null }).etat === 'passu', P('trois états : en lecture · pas su'));
  // S · la publication d'Annonces (pure).
  if (M.stockConstats) {
    const items = [
      { id: 'v1', modele: AF1, pointure: '42', compte: 'Vinted|a', achat: 40, enLigne: t(11, 10), reception: t(11, 7), deCote: '' },
      { id: 'v2', modele: AF1, pointure: '42', compte: 'Vinted|a', achat: null, enLigne: t(11, 12), reception: null, deCote: '' },
      { id: 'v3', modele: null, pointure: '', compte: 'Vinted|b', achat: 25, enLigne: t(10, 20), reception: t(10, 18), deCote: '' },
      { id: 'v4', modele: DUNK, pointure: '', compte: 'Vinted|b', achat: 60, enLigne: t(10, 1), reception: t(10, 5), deCote: '' },   // reçu APRÈS la mise en ligne : écarté
      { id: 'v5', modele: DUNK, pointure: '44', compte: 'Vinted|a', achat: 30, enLigne: t(9, 1), reception: null, deCote: 'reparer' },
    ];
    const SC = M.stockConstats(items);
    dit(egal(SC.parModele, { 'af1|42': { n: 2, nom: 'Air Force 1' }, 'dunk|': { n: 1, nom: 'Dunk' } }) && SC.sansModele === 1, P('S · par modèle et pointure (mis de côté hors), sans modèle compté'), SC);
    dit(egal(SC.parCompte, { 'Vinted|a': { n: 2, cent: 4000, nPrix: 1 }, 'Vinted|b': { n: 2, cent: 8500, nPrix: 2 } }), P('S · par compte, au prix d\'achat connu'), SC.parCompte);
    dit(egal(SC.miseEnLigne, { '2026-12': [3], '2026-11': [2] }), P('S · temps mort : réception lue → mise en ligne, par mois (dates dans le désordre écartées)'), SC.miseEnLigne);
    dit(egal(SC.deCote, { n: 1, cent: 3000, nPrix: 1, motifs: { reparer: 1 } }), P('S · mis de côté : compté à part, hors des autres'), SC.deCote);
    dit(egal(SC.garder.map((x) => x.id), ['v1', 'v2', 'v3', 'v4']), P('S · « dorment » et taux de vente ne reçoivent pas les mis de côté'), SC.garder.map((x) => x.id));
  } else dit(false, P('S · stockConstats absent'));
}

(async () => {
  const M = await import(pathToFileURL(SRC).href);
  console.log('── Les constats ──');
  await verifier(M);

  // R · le relevé : la date de l'achat relié, la date de versement, le modèle sûr.
  console.log('── R · le relevé ──');
  const CQR = await import(pathToFileURL(path.join(R, 'src', 'ceQuiRapporte.js')).href);
  const LR = await import(pathToFileURL(path.join(R, 'src', 'lignesReleve.js')).href);
  const SV = await import(pathToFileURL(path.join(R, 'src', 'statsVendeur.js')).href);
  const o = { transaction_id: 77, date: '2026-12-10T12:00:00Z', title: 'Nike Air Force 1 42', status: 'x' };
  const rel = CQR.releveVentes({ vinted: [o], estFinalisee: () => true, an0: 2020, montant: () => 80, achat: () => 40, frais: () => null, compte: () => 'a',
    versement: () => '2026-12-14T09:00:00Z', achatTs: () => t(10, 2) });
  dit(rel[0][13] === t(10, 2), 'R · [13] la date de l\'achat relié part dans le relevé', rel[0]);
  const rel0 = CQR.releveVentes({ vinted: [o], estFinalisee: () => true, an0: 2020, montant: () => 80, achat: () => 40, frais: () => null, compte: () => 'a' });
  dit(rel0[0].length === 10, 'R · sans date d\'achat, la ligne garde sa forme (rien ajouté)', rel0[0]);
  const lignes = LR.lignesDuReleve({ l: rel }, { txn: {}, items: {} }, null, { clesVenteStats: () => ({ marque: '', taille: '42', modele: '' }), dateMiseEnLigneMs: () => null });
  dit(lignes[0].achatTs === t(10, 2) && lignes[0].verse === Date.parse('2026-12-14T09:00:00Z'), 'R · la ligne relue porte la date d\'achat et la date de versement', lignes[0]);
  const av = SV.articleVendu({ ...lignes[0], modeleSur: { cle: 'af1', nom: 'Air Force 1' } });
  dit(av.achatTs === t(10, 2) && av.verse === Date.parse('2026-12-14T09:00:00Z') && egal(av.modele, { cle: 'af1', nom: 'Air Force 1' }), 'R · l\'article vendu porte achatTs, verse et le modèle sûr', av);
  const lbc = LR.lignesDuReleve({ l: [['Leboncoin', '', 'x1', t(11, 1), 30, null, null, 't', '', new Date(t(11, 1)).toISOString()]] }, {}, null, { clesVenteStats: () => ({}), dateMiseEnLigneMs: () => null });
  dit(lbc[0].verse === null, 'R · Leboncoin : [9] est la date de vente, jamais une date de versement', lbc[0]);

  // M · les mutations : chaque règle réaffaiblie doit faire rougir l'audit.
  console.log('── M · mutations ──');
  const brut = fs.readFileSync(SRC, 'utf8');
  const MUTS = [
    ['premier prix sans la borne du journal', '!(art.enLigne >= debut)', 'false'],
    ['cohorte : fenêtre dite avant son âge', 'maintenant >= m.a + w * J ?', 'true ?'],
    ['argent dehors : toutes les plateformes', "const V = arts.filter((x) => x.plateforme === 'Vinted');", 'const V = arts;'],
    ['argent dehors : un modèle classé sous 3 ventes', 'const modeles = groupesModele(L).filter((g) => g.L.length >= MIN_CAS)\n    .map((g) => ({ k: g.k, nom: g.nom, n: g.L.length, mediane', 'const modeles = groupesModele(L).filter((g) => g.L.length >= 1)\n    .map((g) => ({ k: g.k, nom: g.nom, n: g.L.length, mediane'],
    ['après 60 j : seuil à 30 j', 'x.ts - x.enLigne >= SEUIL_LENT * J', 'x.ts - x.enLigne >= 30 * J'],
    ['mois de stock : pointure ignorée', "&& String(x.taille || '') === String(taille || '')", ''],
    ['flux : un achat sans prix compté comme lu', 'const eP = E ? E.filter((l) => l.cent != null) : [];', 'const eP = E ? E : [];'],
    ['budget : reste sans budget', 'reste: b == null || depense == null ? null', 'reste: depense == null ? null'],
    ['point mort : arrondi au plus proche', 'Math.ceil(f / parVente - 1e-9)', 'Math.round(f / parVente)'],
    ['frais fixes : dépenses ponctuelles comptées', "(Array.isArray(d.fixes) ? d.fixes : [])", "[...(Array.isArray(d.fixes) ? d.fixes : []), ...(Array.isArray(d.depenses) ? d.depenses : [])]"],
    ['baisses : fenêtre de 60 j', 'ts - at <= FENETRE_BAISSE * J', 'ts - at <= 60 * J'],
    ['baisses : trop récentes jugées', 'if (!vend && maintenant - at < FENETRE_BAISSE * J) { enAttente += 1; continue; }', ''],
    ['cédé : ventes sans premier prix comptées 0', 'return p != null && x.eur != null ? p - cents(x.eur) : null; }).filter((v) => v != null);\n    return { cle: m.cle, enCours: m.enCours, cede', 'return p != null && x.eur != null ? p - cents(x.eur) : 0; }).filter((v) => v != null);\n    return { cle: m.cle, enCours: m.enCours, cede'],
    ['bénéfice par jour : ventes non reliées comptées', 'const L = arts.filter((x) => x.achat != null && x.eur != null && x.achatTs != null', 'const L = arts.filter((x) => x.eur != null && x.achatTs != null'],
    ['valeur par compte : « au moins » oublié', 'auMoins: nPrix > 0 && nPrix < n };\n  }).filter((l) => l.n > 0)', 'auMoins: false };\n  }).filter((l) => l.n > 0)'],
    ['mis de côté gardés dans « dorment »', 'const garder = L.filter((x) => !x.deCote);', 'const garder = L.slice();'],
  ];
  for (const [nom, de, vers] of MUTS) {
    if (!brut.includes(de)) { dit(false, 'M · ' + nom + ' : motif introuvable (la mutation ne peut pas être posée)'); continue; }
    const f = path.join(path.dirname(SRC), '.mut-constats-' + Math.random().toString(36).slice(2) + '.js');
    fs.writeFileSync(f, brut.replace(de, vers));
    const avant = rouges;
    process.env.MUET = '1';
    try { const Mm = await import(pathToFileURL(f).href); await verifier(Mm, '[mut] '); } catch (e) { rouges += 1; }
    delete process.env.MUET;
    const rougi = rouges > avant;
    rouges = avant;
    fs.unlinkSync(f);
    dit(rougi, 'M · ' + nom + ' ⇒ l\'audit rougit');
  }

  // C · le code.
  console.log('── C · le code ──');
  const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([^:'"`])\/\/.*$/gm, '$1');
  const ecran = fs.readFileSync(path.join(R, 'src', 'argent', 'ConstatsArgent.jsx'), 'utf8');
  const code = sansCommentaires(ecran);
  dit(!/\.reduce\(|Math\./.test(code), 'C · l\'écran ne calcule rien (aucune somme, aucun Math)');
  const analyses = fs.readFileSync(path.join(R, 'src', 'argent', 'AnalysesArgent.jsx'), 'utf8');
  dit(/import ConstatsArgent from '\.\/ConstatsArgent\.jsx'/.test(analyses) && /<ConstatsArgent\b/.test(sansCommentaires(analyses)), 'C · monté dans les Analyses d\'Argent');
  const tous = [];
  const parcourir = (d) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) parcourir(p); else if (/\.(jsx?|mjs)$/.test(e.name)) tous.push(p); } };
  parcourir(path.join(R, 'src'));
  const monteurs = tous.filter((p) => /<ConstatsArgent\b/.test(sansCommentaires(fs.readFileSync(p, 'utf8'))));
  dit(egal(monteurs.map((p) => path.relative(R, p)), ['src/argent/AnalysesArgent.jsx']), 'C · monté NULLE PART ailleurs (la porte « Tout VRM » d\'Argent le garde)', monteurs.map((p) => path.relative(R, p)));
  const importeurs = tous.filter((p) => !p.includes(path.join('src', 'argent')) && !p.includes(path.join('src', 'i18n')) && /argent\/AnalysesArgent\.jsx'/.test(sansCommentaires(fs.readFileSync(p, 'utf8'))));
  const app = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8'));
  const porte = fs.readFileSync(path.join(R, 'src', 'abonnement', 'comptaOffre.js'), 'utf8');
  dit(egal(importeurs.map((p) => path.relative(R, p)), ['src/ecrans/Compta.jsx']) && /ECRANS_COMPTA = Object\.freeze\(\[[^\]]*'compta'/.test(porte)
    && /tab==='compta'&&calculsCoque&&<PorteArgent tab=\{tab\}><GardeEcran nom="compta"><ComptaPro/.test(app),
    'C · les Analyses (donc les constats) ne vivent que dans l\'écran Argent, monté derrière PorteArgent (« Tout VRM », 19,99 €)', importeurs.map((p) => path.relative(R, p)));
  // Les textes : chaque clé appelée existe dans les 5 langues ; aucune « paire », aucun conseil.
  const bloc = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'argent', 'BlocDeCote.jsx'), 'utf8'));
  const cles = new Set([...(code + bloc).matchAll(/tr\('(argcd\.[A-Za-z0-9_.]*[A-Za-z0-9_])'/g)].map((m) => m[1]));
  const fiche = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'FichePaire.jsx'), 'utf8'));
  const ficheNat = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'natif', 'ecrans', 'Fiche.jsx'), 'utf8'));
  dit(/deCote: p && !double && p\.num \? <BlocDeCote num=\{p\.num\}/.test(fiche) && /\{blocs\.deCote \|\| null\}/.test(ficheNat), 'C · 183 : « Mis de côté » se pose sur la fiche d\'un N° (SON toucher)');
  const appS = fs.readFileSync(path.join(R, 'src', 'App.jsx'), 'utf8');
  const sync = (appS.match(/const SYNC_KEYS = \[[\s\S]*?\];/) || [''])[0];
  dit(/'vrm_budget_achat'/.test(sync) && /'vrm_de_cote'/.test(sync), 'C · budget et mis de côté suivent sur tous ses appareils (SYNC_KEYS)');
  for (const r of ['fixes', 'peu', 'negatif']) cles.add('argcd.pm.raison.' + r);
  for (const r of ['defaut', 'reparer', 'retour', 'autre']) cles.add('argcd.dc.motif.' + r);
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const txt = fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', lg, 'argentAnalyses.js'), 'utf8');
    const manque = [...cles].filter((k) => !txt.includes('"' + k + '"'));
    dit(manque.length === 0, `C · ${lg} : toutes les clés « argcd » (${cles.size})`, manque);
    const lignesCd = txt.split('\n').filter((l) => l.includes('"argcd.'));
    if (lg === 'fr') {
      dit(!lignesCd.some((l) => /\bpaires?\b/i.test(l)), 'C · fr : « article », jamais « paire »');
      dit(!lignesCd.some((l) => /encaiss/i.test(l)), 'C · fr : jamais « encaissé »');
      dit(!lignesCd.some((l) => /devrais|mieux vaut|recommand|conseill|meilleur (jour|moment)|meilleure heure|vends plutôt|achète plutôt/i.test(l)), 'C · fr : aucun conseil « où » ni « quand » vendre');
    }
  }
  const nouv = fs.readFileSync(path.join(R, 'src', 'nouveautes.js'), 'utf8');
  const nl = fs.readFileSync(path.join(R, 'src', 'nouveautesLangues.js'), 'utf8');
  dit(/id: 'constats-decisions'/.test(nouv) && /'constats-decisions': \{/.test(nl), 'C · sa ligne « Quoi de neuf » et ses traductions');
  const compta = fs.readFileSync(path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
  dit(/achatTs: \(o\) =>/.test(compta) && /stockConstats\(/.test(compta), 'C · Ventes publie la date d\'achat relié, Annonces publie le stock des constats');

  console.log(`\n${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
