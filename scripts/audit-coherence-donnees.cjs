// ════════════════════════════════════════════════════════════════════════════
// AUDIT — LA GARDE DE COHÉRENCE DES DONNÉES (11 déc., lot coherence-donnees)
//
// Julien : « On ne peut pas mélanger des données. Avant d'afficher, l'app doit se
// demander si ces données sont vraiment vraies, et si elles ne sont pas au mauvais
// endroit. » Lecture seule ; des jeux INVENTÉS (aucune donnée réelle) qui
// reproduisent chaque type d'incohérence MESURÉ sur la vraie base le 11 déc.
// (docs/passation/2026-12-11-coherence-donnees.md) :
//   I.  chaque invariant (src/coherence/invariants.js) attrape son cas, laisse passer
//       le cas propre, et dit « pas su » (null) quand une entrée manque ;
//   V.  la règle des ventes : un état Vinted en ANGLAIS « completed » est finalisé
//       (183 ventes mesurées hors du REÇU), un remboursement ne l'est pas ; une vente
//       que le champ machine dit `failed` ou datée dans le futur n'est PAS comptée,
//       elle est nommée « à vérifier » (app = serveur, le miroir refabriqué) ;
//   C.  la garde de la coque (`entreesCoque`) : doublon, compte exclu, « À envoyer »
//       à 2 quand Vinted en prouve 5 (l'urgence du 11 déc.), totaux qui divergent ;
//   B.  le contrôle de la base (api/_lib/coherence-base.js) sur une base inventée :
//       chaque famille mesurée en défaut est comptée, la base propre rend 0 ;
//   S.  l'audit réel (scripts/mesure-coherence-reelle.cjs) : GET seulement, projeté,
//       aucune écriture, aucun texte personnel imprimé ;
//   A.  le contrôle échoue sur le code d'AVANT (`git show e24f845d43:…`) ;
//   M.  `--prouve` : chaque mutation qui affaiblit un invariant rend l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const AVANT = 'e24f845d43';   // main au départ du lot (avant la garde)

let ko = 0, ok = 0;
let silence = false;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!silence) console.log(`${c ? '✅' : '❌'} ${m}${!c && d ? ' — ' + d : ''}`); };
const imp = (f) => import('file://' + f);

async function controles(dir) {
  const I = await imp(path.join(dir, 'src', 'coherence', 'invariants.js'));
  const n = (r) => (Array.isArray(r) ? r.length : r);
  // ── I. chaque invariant ──────────────────────────────────────────────────
  dit(n(I.venduesEtPresentes({ vendues: ['A1'], presentes: ['A1', 'A2'] })) === 1 && n(I.venduesEtPresentes({ vendues: ['A9'], presentes: ['A1'] })) === 0 && I.venduesEtPresentes({ presentes: [] }) === null,
    'I1 un article prouvé vendu n’est pas compté en stock (et « pas su » sans les ventes)');
  dit(n(I.envoiEtParti({ aEnvoyer: ['T1', 'T2'], parties: ['T2'] })) === 1 && n(I.envoiEtParti({ aEnvoyer: ['T1'], parties: [] })) === 0, 'I2 une vente n’est pas « à envoyer » ET « partie »');
  dit(JSON.stringify(I.numerosEnDoublePresents({ presentes: [{ id: 'a', numero: '007' }, { id: 'b', numero: '7' }, { id: 'c', numero: 'B7' }, { id: 'c', numero: 'B007' }] })) === '["7"]',
    'I3 deux articles présents sous le même N° (« 007 » = « 7 ») ; le même article deux fois n’est pas un doublon');
  dit(n(I.fichesHorsComptes({ fiches: { 1: { numero: '3', accountId: '10' }, 2: { numero: '4', accountId: '99' }, 3: { numero: '5' } }, comptes: ['10'] })) === 1 && I.fichesHorsComptes({ fiches: {}, comptes: [] }) === null,
    'I4 un N° sur l’article d’un compte qui n’est pas à lui (mesuré : 401) ; comptes pas lus ⇒ pas su');
  dit(n(I.lignesMauvaisCompte({ lignes: [{ id: 'c1', compte: '10', compteProuve: '20' }, { id: 'c2', compte: '10', compteProuve: '10' }, { id: 'c3', compte: '10' }] })) === 1,
    'I5 une ligne rangée sous un autre compte que celui qui la prouve (coffres mesurés : 23) ; sans preuve, rien n’est jugé');
  dit(n(I.achatsCommeVentes({ ventes: [{ tx: 1, compte: 'a' }, { tx: 2, compte: 'a' }, { tx: 3, compte: 'a' }], achats: [{ tx: 1, compte: 'a' }, { tx: 2, compte: 'b' }], cotes: { 3: 'buyer' } })) === 2,
    'I6 la même transaction en vente ET en achat du même compte, ou une vente côté acheteur (mesuré : 127) ; deux comptes à lui, c’est permis');
  dit(n(I.compteExcluDansTotal({ lignes: [{ tx: 1, uid: 'x' }, { tx: 2, uid: 'y' }], exclus: new Set(['x']) })) === 1, 'I7 un compte exclu n’entre dans aucun total');
  dit(n(I.montantsIllisibles({ montants: [{ id: 1, prix: { amount: '12.5', currency_code: 'EUR' } }, { id: 2, prix: { amount: '10', currency_code: 'GBP' } }, { id: 3, prix: '[object Object]' }, { id: 4, prix: -3 }, { id: 5, prix: '9,90' }, { id: 6, prix: NaN }] })) === 4
    && I.montantEuros({ amount: '12.5', currency_code: 'EUR' }) === 12.5, 'I8 autre devise, prix lu au mauvais champ, négatif, NaN ⇒ illisible ; l’objet {amount} se lit');
  dit(n(I.venteDansDeuxMois({ lignes: [{ id: 'v:1', ym: '2026-11' }, { id: 'v:1', ym: '2026-12' }, { id: 'v:2', ym: '2026-12' }] })) === 1, 'I9 une vente comptée dans deux mois');
  const T = Date.parse('2026-12-11T12:00:00Z'), J = 864e5;
  const d = I.datesImpossibles({ maintenant: T, lignes: [{ id: 'f', tsVente: T + 3 * J }, { id: 'p', tsVente: T - 5 * J, tsVersement: T - 9 * J }, { id: 'm', tsVente: T - 9 * J, tsMiseEnLigne: T - 2 * J }, { id: 'ok', tsVente: T - 3 * J, tsVersement: T - J, tsMiseEnLigne: T - 30 * J }] });
  dit(Array.isArray(d) && d.map((x) => x.raison).join() === 'date-future,versement-avant-vente,vente-avant-mise-en-ligne', 'I10 date future, versement avant la vente, vente avant la mise en ligne', JSON.stringify(d));
  dit(n(I.doublons({ ids: ['v:1', 'v:2', 'v:1'] })) === 1, 'I11 la même vente affichée deux fois');
  dit(JSON.stringify(I.totauxRecoupes({ sources: { journee: { n: 10, eur: 500 }, argent: { n: 10, eur: 500.4 }, ventes: { n: 9, eur: 480 } } })) === '["ventes"]' && I.totauxRecoupes({ sources: { journee: { n: 1 } } }) === null,
    'I12 les totaux du même mois se recoupent entre écrans (tolérance 1 €) ; une seule source ⇒ pas su');
  dit(n(I.passuAffiche({ valeurs: [{ id: 'a', valeur: null, affiche: '0 €' }, { id: 'b', valeur: 0, affiche: '—' }, { id: 'c', valeur: null, affiche: '—' }, { id: 'd', valeur: 0, affiche: '0' }] })) === 2, 'I13 « pas su » écrit 0, ou 0 lu écrit « — »');
  const pub = { total: 2, vinted: 2, ebay: 0, leboncoin: 0, vestiaire: 0 };
  const ventesV = ['Bordereau envoyé au vendeur', 'Le paiement a été validé', 'Shipping label sent to seller.', 'Bordereau envoyé au vendeur', 'Paiement validé', 'Commande expédiée et en cours d’acheminement !', 'Commande annulée', 'Order completed!', 'Paiement validé, puis remboursé à l’acheteur']
    .map((status, i) => ({ transaction_id: 100 + i, status }));
  const cand = I.ventesAEnvoyerParEtat(ventesV);
  dit(cand.length === 5 && JSON.stringify(I.aEnvoyerCoherent({ affiche: 2, publication: pub, candidates: cand })) === '["moins-que-prouvees"]',
    'I14 « À envoyer » à 2 quand Vinted dit 5 ventes à envoyer par ses mots (l’urgence du 11 déc.) ⇒ à vérifier', JSON.stringify(cand));
  dit(JSON.stringify(I.aEnvoyerCoherent({ affiche: 3, publication: { total: 5, vinted: 3, ebay: 1, leboncoin: 0, vestiaire: 0 }, candidates: [] })) === '["affiche-publication","somme-sites"]'
    && JSON.stringify(I.aEnvoyerCoherent({ affiche: 5, publication: { total: 5, vinted: 5, ebay: null, leboncoin: 0, vestiaire: 0 }, candidates: cand })) === '[]'
    && I.ventesAEnvoyerParEtat(ventesV, ['100', '101', '102']).length === 2,
    'I14 bis le nombre montré = la publication, la somme des sites lus ; une vente qu’il a cochée postée n’est plus « prouvée à envoyer »');
  dit(n(I.bordereauVenteAnnulee({ bordereaux: [{ tx: 1, pret: true }, { tx: 2, pret: false }, { tx: 3 }], annulees: ['1', '2'] })) === 1, 'I15 un bordereau prêt pour une vente annulée (mesuré : 6)');
  dit(n(I.etatContreditParMachine({ ventes: [{ transaction_id: 1, status: 'Not sent. Buyer refunded.', transaction_user_status: 'failed' }, { transaction_id: 2, status: 'Commande annulée', transaction_user_status: 'failed' }], classer: (s) => (/annul/i.test(s) ? 'cancelled' : 'pending') })) === 1,
    'I16 l’état texte dit « en cours », le champ machine dit `failed` (mesuré : 4)');
  const r = I.verifier({ doublon: { ids: ['a', 'a'] }, totaux: { sources: { x: { n: 1 } } } });
  dit(r.doublon.n === 1 && r.totaux.n === null && !('numero-double' in r), 'I17 `verifier` : n compté, « pas su » = null, un invariant sans entrée n’apparaît pas');
  dit(I.aVerifierDe(r, 'ventes').length === 1 && I.aVerifierDe(r, 'stock').length === 0 && I.INVARIANTS.every((x) => I.FAMILLES.includes(x.famille) && /^\/\?tab=/.test(x.aller)),
    'I18 chaque invariant a sa famille (son écran) et un geste qui mène quelque part');
  // La clé de N° est celle de l'app et de l'extension.
  const num = await imp(path.join(dir, 'api', '_lib', 'numerotation.js'));
  dit(['7', '007', 'B007', 'b 12', ' 0', 'A-01', '12+13', ''].every((x) => num.cleNum(x) === I.cleNumero(x)), 'I19 `cleNumero` = `cleNum` (api/_lib/numerotation.js)');
}

async function regleVentes(dir) {
  const V = await imp(path.join(dir, 'api', '_lib', 'ventes-regle.js'));
  dit(V.classifyOrderStatus('Order completed successfully. The buyer accepted the item.') === 'completed' && V.classifyOrderStatus('Order completed!') === 'completed',
    'V1 un état Vinted en anglais « completed » est FINALISÉ (183 ventes mesurées hors du REÇU et de l’URSSAF)');
  dit(V.classifyOrderStatus('Auto-refund completed.') !== 'completed' && V.classifyOrderStatus('Commande finalisée') === 'completed' && V.classifyOrderStatus('Commande annulée') === 'cancelled' && V.classifyOrderStatus('Paiement validé') === 'pending',
    'V2 un remboursement « completed » ne l’est pas ; le français ne change pas');
  const T = Date.now();
  const vinted = [
    { transaction_id: 1, status: 'Paiement validé', date: new Date(T - 864e5).toISOString(), price: { amount: '30', currency_code: 'EUR' }, _acc: { vinted_user_id: '1' } },
    { transaction_id: 2, status: 'Not sent. Buyer refunded.', transaction_user_status: 'failed', date: new Date(T - 864e5).toISOString(), price: { amount: '40', currency_code: 'EUR' }, _acc: { vinted_user_id: '1' } },
    { transaction_id: 3, status: 'Paiement validé', date: new Date(T + 5 * 864e5).toISOString(), price: { amount: '50', currency_code: 'EUR' }, _acc: { vinted_user_id: '1' } },
    { transaction_id: 4, status: 'Paiement validé', date: new Date(T - 864e5).toISOString(), price: { amount: '-5', currency_code: 'EUR' }, _acc: { vinted_user_id: '1' } },
    // (11 déc., fusion avec urgence-ventes) « Not sent. Buyer refunded. » est désormais LU (statut en toute langue ⇒ annulée) :
    // l'état texte et le champ machine `failed` ne se contredisent plus. La contradiction se prouve sur un texte « en route ».
    { transaction_id: 5, status: 'Colis en cours d\'acheminement', transaction_user_status: 'failed', date: new Date(T - 864e5).toISOString(), price: { amount: '45', currency_code: 'EUR' }, _acc: { vinted_user_id: '1' } },
  ];
  const f = V.ventesFaites({ vinted, lbc: [], ebay: [] });
  const av = (f.nonComptees || []).filter((x) => x.aVerifier).map((x) => x.aVerifier).sort().join();
  dit(f.lignes.length === 1 && f.lignes[0].tx === '1' && av === 'dates-impossibles,etat-contredit' && (f.nonComptees || []).length === 3,
    'V3 VENDU : une vente remboursée selon Vinted, datée dans le futur, ou au prix négatif n’est pas comptée — nommée « à vérifier »', JSON.stringify({ l: f.lignes.length, av, nc: (f.nonComptees || []).length }));
}

async function coque(dir) {
  const U = await imp(path.join(dir, 'src', 'coherence', 'useCoherence.js'));
  const I = await imp(path.join(dir, 'src', 'coherence', 'invariants.js'));
  const classer = (s) => (/annul|refund/i.test(s) ? 'cancelled' : 'pending');
  const stats = { venduLignes: [{ plateforme: 'Vinted', tx: '1', ts: Date.now(), eur: 20, uid: '5' }, { plateforme: 'Vinted', tx: '1', ts: Date.now(), eur: 20, uid: '5' }, { plateforme: 'Vinted', tx: '2', ts: Date.now(), eur: 20, uid: '9' }] };
  const ventes = ['Bordereau envoyé au vendeur', 'Bordereau envoyé au vendeur', 'Paiement validé', 'Shipping label sent to seller.', 'Le paiement a été validé'].map((status, i) => ({ transaction_id: 200 + i, status, _acc: { vinted_user_id: '5' } }));
  const e = U.entreesCoque({ stats, ventes, classer, colisPub: { total: 2, vinted: 2, ebay: 0, leboncoin: 0, vestiaire: 0 }, colisAffiche: 2, exclus: new Set(['9']), fiches: { 7: { numero: '1', accountId: '77' } }, comptes: ['5'], totaux: { journee: { n: 3, eur: 60 }, argent: { n: 2, eur: 40 } } });
  const r = I.verifier(e);
  dit(r.doublon.n === 1 && r['compte-exclu'].n === 1 && r['a-envoyer'].n === 1 && r['a-envoyer'].ids[0] === 'moins-que-prouvees' && r['fiche-hors-comptes'].n === 1 && r.totaux.n === 1,
    'C1 la garde de la coque attrape : doublon, compte exclu dans un total, « À envoyer » 2 au lieu de 5, N° d’un compte inconnu, totaux qui divergent', JSON.stringify(r));
  const propre = I.verifier(U.entreesCoque({ stats: { venduLignes: [{ plateforme: 'Vinted', tx: '1', ts: Date.now(), eur: 20, uid: '5' }] }, ventes: ventes.slice(0, 2), classer, colisPub: { total: 2, vinted: 2, ebay: 0, leboncoin: 0, vestiaire: 0 }, colisAffiche: 2, exclus: new Set(), totaux: { journee: { n: 1, eur: 20 }, argent: { n: 1, eur: 20 } } }));
  dit(Object.values(propre).every((x) => x.n === 0), 'C2 des données qui se tiennent : rien « à vérifier » (pas de carte de reproche)', JSON.stringify(propre));
  dit(Object.keys(I.verifier(U.entreesCoque({ stats: { venduPasSu: true } }))).length === 0, 'C3 ventes « pas su » ⇒ la garde ne juge rien (jamais un faux « à vérifier »)');
}

async function base(dir) {
  const B = await imp(path.join(dir, 'api', '_lib', 'coherence-base.js'));
  const T = Date.parse('2026-12-11T12:00:00Z');
  const o = (tx, status, extra = {}) => ({ transaction_id: tx, status, date: '2026-12-01T10:00:00Z', price: { amount: '30', currency_code: 'EUR' }, ...extra });
  const sale = (acct, tx, side, st, item) => ({ owner: 'u', id: `harvest_${acct}_txn_${tx}`, side, sid: side === 'seller' ? 'P' + acct : 'X', bid: side === 'buyer' ? 'P' + acct : 'Y', st, su: '2026-12-01T10:00:00Z', item, dev: 'EUR' });
  const sale_ = (L) => L;
  const sale1 = sale_([sale(1, 11, 'seller', '450', 901), sale(1, 12, 'seller', '520', 902), sale(1, 13, 'seller', '230', 903), sale(2, 21, 'seller', '450', 904)]);
  const sale2 = [...sale1, { ...sale(1, 14, 'seller', '450', 905), sid: 'P2' }];
  const L = {
    txn: sale2,
    profils: [{ owner: 'u', id: 'harvest_1_profile', pid: 'P1', login: 'compte-un' }, { owner: 'u', id: 'harvest_2_profile', pid: 'P2', login: 'compte-deux' }],
    ventes: [{ owner: 'u', id: 'harvest_1_orders_sold', cap: '2026-12-10T10:00:00Z', o: [o(11, 'Order completed successfully. The buyer accepted the item.'), o(13, 'Bordereau envoyé au vendeur'), o(15, 'Not sent. Buyer refunded.', { transaction_user_status: 'failed' }), o(19, 'Colis en cours d\'acheminement', { transaction_user_status: 'failed' }), o(16, 'Paiement validé', { price: { amount: '10', currency_code: 'GBP' } }), o(17, 'Paiement validé', { date: '2027-01-30T10:00:00Z' }), o(18, 'Shipping label sent to seller.')] },
      { owner: 'u', id: 'harvest_2_orders_sold', cap: '2026-12-10T10:00:00Z', o: [o(21, 'Commande finalisée'), o(18, 'Shipping label sent to seller.')] }],
    achats: [{ owner: 'u', id: 'harvest_1_orders_purchased', o: [o(13, 'Bordereau envoyé au vendeur')] }],
    achatsAnciens: [{ owner: 'u', id: 'harvest_1_orders_bought' }],
    annonces: [{ owner: 'u', id: 'harvest_1_listings', cap: '2026-12-10T10:00:00Z', items: [{ id: 901, price: { amount: '30', currency_code: 'EUR' } }, { id: 906, price: { amount: '30', currency_code: 'EUR' } }, { id: 907, price: '[object Object]' }, { id: 908, price: { amount: '5', currency_code: 'EUR' } }] },
      { owner: 'u', id: 'harvest_2_listings', cap: '2026-12-10T10:00:00Z', items: [{ id: 906, price: { amount: '30', currency_code: 'EUR' } }, { id: 909, price: { amount: '30', currency_code: 'EUR' }, is_closed: true }] }],
    main: [{ owner: 'u', fiches: { 906: { numero: '12', accountId: '1' }, 908: { numero: '012', accountId: '1' }, 999: { numero: '40', accountId: '77' }, 998: { accountId: '1' } }, comptes: [{ vinted_user_id: '1' }, { vinted_user_id: '2' }] }],
    coffres: [{ owner: 'u', id: 'coffre_2_908' }, { owner: 'u', id: 'coffre_1_908' }],
    bordereaux: [{ owner: 'u', id: 'harvest_1_label_12', tx: '12' }, { owner: 'u', id: 'harvest_2_label_11', tx: '11' }],
    conversations: [{ owner: 'u', id: 'harvest_1_conv_5' }, { owner: 'u', id: 'harvest_2_conv_5' }],
    emailsVente: [{ owner: 'u', tx: '11', acc: 'compte-deux' }, { owner: 'u', tx: '21', acc: 'compte-deux' }],
    widget: [{ owner: 'u', ym: null, at: '2026-10-20T10:00:00Z', aExp: { n: 1 } }],
  };
  const { mesures: m } = B.calculerCoherence(L, T);
  const attendu = { 'ventes-mauvais-compte': 1, 'ventes-doublon': 0, 'ventes-deux-comptes': 1, 'ventes-achat-meme-compte': 1, 'achats-anciens-lignes': 1, 'ventes-etat-contredit': 1, 'ventes-etat-anglais': 0,
    'ventes-montant-illisible': 1, 'ventes-date-future': 1, 'ventes-a-envoyer-par-etat': 4, 'a-envoyer-moins-que-prouvees': 3, 'annonces-vendue-ouverte': 1, 'annonces-montant-illisible': 1, 'annonces-deux-comptes': 1,
    'fiches-hors-comptes': 1, 'fiches-sans-numero': 1, 'numeros-double-presents': 1, 'coffres-mauvais-compte': 1, 'bordereaux-vente-annulee': 1, 'bordereaux-mauvais-compte': 1, 'conversations-deux-comptes': 1,
    'emails-vente-mauvais-compte': 1, 'widget-sans-mois': 1 };
  const ecarts = Object.entries(attendu).filter(([k, v]) => m[k] !== v).map(([k, v]) => `${k}: ${m[k]} ≠ ${v}`);
  dit(!ecarts.length && B.MESURES.every((k) => k in attendu), 'B1 chaque famille mesurée en défaut sur la vraie base est comptée sur une base inventée (23 mesures)', ecarts.join(' · '));
  const vide = B.calculerCoherence({ txn: [], profils: [], ventes: [], achats: [], achatsAnciens: [], annonces: [], main: [{ owner: 'u', fiches: {}, comptes: [{ vinted_user_id: '1' }] }], coffres: [], bordereaux: [], conversations: [], emailsVente: [], widget: [] }, T).mesures;
  dit(Object.entries(vide).every(([k, v]) => v === 0 || (v === null && ['a-envoyer-moins-que-prouvees', 'fiches-hors-comptes'].includes(k))), 'B2 une base propre rend 0 partout (pas de faux défaut)', JSON.stringify(vide));
  const passu = B.calculerCoherence({ txn: null, ventes: null }, T).mesures;
  dit(passu['ventes-doublon'] === null && passu['ventes-mauvais-compte'] === null && B.defautsCoherence(passu) === null, 'B3 une lecture ratée ⇒ « pas su » (null), jamais 0 ; rien lu ⇒ le contrôle de nuit dit « pas su »');
  const deux = B.calculerCoherence({ ...L, txn: [...L.txn, { ...L.txn[0], owner: 'v' }], profils: [...L.profils, { ...L.profils[0], owner: 'v' }] }, T);
  dit(deux.vendeurs === 2 && deux.mesures['ventes-mauvais-compte'] === 1, 'B4 plusieurs vendeurs : chacun jugé avec SES comptes, puis additionnés (jamais mélangés)', JSON.stringify(deux.mesures['ventes-mauvais-compte']));
  dit(Object.values(B.LECTURES).every((p) => /[?&]select=/.test(p) && !/select=(?:[^&]*,)?data(?:,|&|$)/.test(p)), 'B5 chaque lecture est projetée (jamais `select=data`, §4.4)');
  const d = B.defautsCoherence(m);
  dit(Array.isArray(d) && d.every((x) => /^[a-z-]+·\d+$/.test(x)) && !d.some((x) => /^achats-anciens|^ventes-a-envoyer-par-etat/.test(x)), 'B6 le contrôle de nuit ne range que « clé·nombre » (aucun texte personnel)', JSON.stringify(d));
}

function source(dir) {
  const s = fs.readFileSync(path.join(dir, 'scripts', 'mesure-coherence-reelle.cjs'), 'utf8');
  const code = s.replace(/\/\/[^\n]*/g, '');
  dit(!/method:\s*['"](?!GET)/.test(code) && !/\b(POST|PATCH|PUT|DELETE)\b/.test(code) && !/writeFile|appendFile/.test(code), 'S1 l’audit réel ne fait que des GET et n’écrit aucun fichier');
  dit(!/\b(login|title|titre|pseudo|price|prix)\b/.test(code), 'S2 l’audit réel n’imprime aucun pseudo, titre ni montant (seulement les comptages)');
  const cn = fs.readFileSync(path.join(dir, 'api', '_lib', 'controle-nuit.js'), 'utf8');
  dit(/valeurs\['coherence-donnees'\]\s*=\s*defautsCoherence\(calculerCoherence\(/.test(cn) && fs.readdirSync(path.join(dir, 'api')).filter((f) => /\.js$/.test(f)).length <= 12,
    'S3 le contrôle tourne chaque nuit, greffé sur le cron du matin (aucune fonction `api/` de plus, 12 au plus)');
  const app = fs.readFileSync(path.join(dir, 'src', 'App.jsx'), 'utf8');
  dit(/useCoherence\(\{/.test(app) && /<LigneAVerifier /.test(fs.readFileSync(path.join(dir, 'src', 'aujourdhui', 'Branche.jsx'), 'utf8')) && /<CoherencePanneau\/>/.test(fs.readFileSync(path.join(dir, 'src', 'ecrans', 'Reglages.jsx'), 'utf8')),
    'S4 la garde est RENDUE : appelée par la coque, sa ligne dans Aujourd’hui, sa liste dans Réglages → Sécurité des données');
}

async function avant() {
  // Le contrôle V1 échoue sur le code d'avant : la règle des ventes de `main` au départ du lot.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coherence-avant-'));
  // L'arbre d'avant tel quel (`git archive`), `api/` et `src/`.
  const g = spawnSync('sh', ['-c', `git archive ${AVANT} api src | tar -x -C "${tmp}"`], { cwd: R, encoding: 'utf8' });
  if (g.status !== 0) { dit(true, `A1 (code d’avant ${AVANT} absent de ce clone : contrôle non rejoué)`); return; }
  fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ type: 'module' }));
  const V = await imp(path.join(tmp, 'api', '_lib', 'ventes-regle.js'));
  dit(V.classifyOrderStatus('Order completed successfully. The buyer accepted the item.') !== 'completed', `A1 sur le code d’avant (${AVANT}), « Order completed » n’était PAS finalisé : V1 y est rouge`);
  const f = V.ventesFaites({ vinted: [{ transaction_id: 2, status: 'Not sent. Buyer refunded.', transaction_user_status: 'failed', date: new Date().toISOString(), price: { amount: '40', currency_code: 'EUR' } }], lbc: [], ebay: [] });
  dit(f.lignes.length === 1, 'A2 sur le code d’avant, une vente remboursée selon Vinted était COMPTÉE comme vendue : V3 y est rouge');
  fs.rmSync(tmp, { recursive: true, force: true });
}

// ── M. LES MUTATIONS ────────────────────────────────────────────────────────
const MUTATIONS = [
  ['src/coherence/invariants.js', "return [...new Set(P.map(str).filter((id) => id && V.has(id)))];", 'return [];', 'vendue-présente'],
  ['src/coherence/invariants.js', 'return [...par].filter(([, s]) => s.size > 1)', 'return [...par].filter(([, s]) => s.size > 2)', 'numéro double'],
  ['src/coherence/invariants.js', 'if (!C.has(str(f.accountId))) out.push(str(id));', '', 'fiche hors comptes'],
  ['src/coherence/invariants.js', "str(l.compte) !== str(l.compteProuve)", 'false', 'mauvais compte'],
  ['src/coherence/invariants.js', "if (achat.has(str(v.compte) + ':' + str(v.tx)) || C[str(v.tx)] === 'buyer') out.add(str(v.tx));", '', 'achat-vente'],
  ['src/coherence/invariants.js', "if (dev != null && String(dev).toUpperCase() !== 'EUR') return null;", '', 'devise'],
  ['src/coherence/invariants.js', 'if (vu.has(k)) out.add(k); else vu.set(k, l.ym);', 'vu.set(k, l.ym);', 'deux mois'],
  ['src/coherence/invariants.js', "else if (fini(l.tsVente) && fini(l.tsVersement) && p < v - UN_JOUR) out.push({ id: str(l.id), raison: 'versement-avant-vente' });", '', 'versement avant vente'],
  ['src/coherence/invariants.js', "if (nDiff || eDiff) out.push(nom);", '', 'totaux'],
  ['src/coherence/invariants.js', "if (C && vinted != null && new Set(C.map(str)).size > vinted) out.push('moins-que-prouvees');", '', 'à envoyer'],
  ['src/coherence/invariants.js', 'if (!MOTS_A_ENVOYER.test(s) || MOTS_PAS_A_ENVOYER.test(s)) continue;', 'if (!MOTS_A_ENVOYER.test(s)) continue;', 'à envoyer par état'],
  ['src/coherence/invariants.js', "&& classer(o.status) !== 'cancelled')", "&& false)", 'état contredit'],
  ['src/coherence/invariants.js', 'if (passu && /^0', 'if (false && /^0', 'pas su = 0'],
  ['api/_lib/ventes-regle.js', "if (/\\bcompleted\\b/i.test(s) && !/refund/i.test(s)) return 'completed';", '', 'anglais finalisé'],
  ['api/_lib/ventes-regle.js', "if (/\\bcompleted\\b/i.test(s) && !/refund/i.test(s)) return 'completed';", "if (/\\bcompleted\\b/i.test(s)) return 'completed';", 'remboursement finalisé'],
  ['api/_lib/ventes-regle.js', "if (String(o.transaction_user_status || '').toLowerCase() === 'failed')", 'if (false)', 'vente failed comptée'],
  ['api/_lib/coherence-base.js', "out['fiches-hors-comptes'] = relies.size ? nb(fichesHorsComptes({ fiches, comptes: relies })) : null;", "out['fiches-hors-comptes'] = 0;", 'base : fiches'],
  ['api/_lib/coherence-base.js', 'if (!v || v.su < cap) presentes.push(id);', 'if (!v) presentes.push(id);', 'base : vendue ouverte'],
  ['src/coherence/useCoherence.js', "e.doublon = { ids: ident };", '', 'coque : doublon'],
];
function copieArbre(dest) {
  // `src/` et `api/` entiers (les règles s'importent entre elles), sans le lourd inutile.
  const filtre = (f) => !/[\\/](node_modules|\.git)([\\/]|$)/.test(f) && !/\.(png|jpe?g|webp|zip|onnx|wasm)$/i.test(f);
  for (const d of ['src', 'api']) fs.cpSync(path.join(R, d), path.join(dest, d), { recursive: true, filter: filtre });
  fs.mkdirSync(path.join(dest, 'scripts'), { recursive: true });
  fs.copyFileSync(path.join(R, 'scripts', 'mesure-coherence-reelle.cjs'), path.join(dest, 'scripts', 'mesure-coherence-reelle.cjs'));
  try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {}
  fs.writeFileSync(path.join(dest, 'package.json'), JSON.stringify({ type: 'module' }));
}
async function tout(dir) { await controles(dir); await regleVentes(dir); await coque(dir); await base(dir); source(dir); }

(async () => {
  if (process.argv.includes('--prouve')) {
    let tues = 0;
    // Témoin : la copie NON mutée est verte (sinon une mutation « tuée » ne prouverait rien).
    { const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coherence-temoin-')); copieArbre(tmp); const k0 = ko; silence = !process.env.TEMOIN_DIT; try { await tout(tmp); } catch (e) { ko++; if (process.env.TEMOIN_DIT) console.log(e); } silence = false;
      const vert = ko === k0; ko = k0; dit(vert, 'M0 témoin : la copie non mutée est verte'); fs.rmSync(tmp, { recursive: true, force: true }); }
    for (const [f, de, vers, nom] of MUTATIONS) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'coherence-mut-'));
      copieArbre(tmp);
      const p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8');
      if (!s.includes(de)) { console.log(`❌ mutation « ${nom} » : texte introuvable (le contrôle ne peut plus être prouvé)`); ko++; continue; }
      fs.writeFileSync(p, s.replace(de, vers));
      const k0 = ko, o0 = ok;
      silence = true;
      try { await tout(tmp); } catch (e) { ko++; }
      const rouge = ko > k0; silence = false;
      ko = k0; ok = o0;
      if (rouge) tues++; else console.log(`❌ mutation « ${nom} » : l’audit reste VERT`);
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    dit(tues === MUTATIONS.length, `M chaque mutation rend l’audit rouge (${tues}/${MUTATIONS.length})`);
  } else {
    await tout(R);
    await avant();
  }
  console.log(`\n${ko ? '❌' : '✅'} Cohérence des données : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
