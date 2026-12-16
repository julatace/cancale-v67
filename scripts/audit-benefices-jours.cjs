// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : LES VENTES ET LE BÉNÉFICE PAR JOUR, LES MÊMES PARTOUT (30 nov.)
//         node scripts/audit-benefices-jours.cjs            → contrôle
//         node scripts/audit-benefices-jours.cjs --prouve   → chaque mutation doit faire rougir
// ═══════════════════════════════════════════════════════════════════════════
// Julien (30 nov.) : « les bénéfices, les ventes par jour doivent bien être fiables, là
// c'est pas parfait du tout ».
//
// Une journée INVENTÉE (le dépôt est public) — deux comptes Vinted, un compte personnel,
// Leboncoin (une vente en cours, une finalisée datée à la main), eBay (frais lus, frais pas
// lus), Vestiaire (vendue, pas encore versée), une annulation, un retour, une paire
// republiée (même N°), une vente lue deux fois (deux appareils), une vente en livres, une
// au prix pas lu, une paire d'un achat en LOT (prix d'achat jamais divisé ⇒ inconnu), une
// vente à 23 h 30 et une à 0 h 30 (heure de Paris) — est passée par les VRAIES règles de
// l'app (extraites d'App.jsx et des écrans, exécutées dans un vm ; src/ventesJours.js,
// api/_lib/*) sur le chemin de CHAQUE écran, lu dans son code :
//   · Aujourd'hui « Vendu » (coque : `ventesFaites` + `resumeVendu`) et la photo du widget ;
//   · l'écran Ventes « Vendu » (`ventesFaites` avec le prédicat que l'écran lui passe) ;
//   · le bénéfice du jour d'Aujourd'hui (`vrm_benefice_jours` : jours + en cours,
//     `beneficeDesJours`), le bénéfice des finalisées du mois (Argent, Comptabilité) ;
//   · le bilan du mois envoyé par e-mail (api/_lib/bilan-mois.js `beneficeDuMois`) ;
//   · Statistiques « CA entre deux dates » des autres sites (`caAutresParJour`) ;
//   · le widget : la photo du mois acceptée ou refusée (`moisPhotoWidget`).
// Chaque nombre est comparé à celui calculé ICI À LA MAIN (heure de Paris), sous quatre
// fuseaux d'APPAREIL (Paris, Tokyo, New York, UTC = le serveur) : une règle qui prend le jour
// de l'appareil rougit.
//
// Sur le code d'AVANT (src/ventesJours.js absent : la publication vivait dans un effet de
// l'écran Ventes, non exécutable seule), la publication est rejouée telle qu'elle était
// écrite (`publicationAvant`, transcrite d'origin/main au 30 nov.) : les rouges sont des
// NOMBRES, pas « la fonction n'existait pas ».
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { spawnSync } = require('child_process');
const { prouver, sansCommentaires, extraire } = require('./_mutations-gardien.cjs');

const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['jour de l’appareil au lieu de Paris (jourVente)', 'src/ventesJours.js', "  return jourParis(t);\n};", "  const d = new Date(t); return Number.isFinite(d.getTime()) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` : '';\n};"],
    ['prix brut `price.amount` au lieu de montantCommandeLu', 'src/ecrans/Comptabilite.jsx', 'statut: (o) => classifyOrderStatus(o.status), montant: montantCommandeLu,', "statut: (o) => classifyOrderStatus(o.status), montant: (o) => Number(o.price && o.price.amount) || 0,"],
    ['compte personnel dans le bénéfice publié', 'src/ecrans/Comptabilite.jsx', 'autresEnCours: autresEnCoursBenefice, horsTotaux: horsTotauxOf,', 'autresEnCours: autresEnCoursBenefice, horsTotaux: isHidden,'],
    ['compte personnel dans « Vendu » de l’écran Ventes', 'src/ecrans/Comptabilite.jsx', 'cachee: horsTotauxOf, excluAutre, importees: ventesImp', 'cachee: isHidden, excluAutre, importees: ventesImp'],
    ['Leboncoin et Vestiaire en cours oubliés', 'src/ecrans/Comptabilite.jsx', 'autres: autresBenefice, autresEnCours: autresEnCoursBenefice,', 'autres: autresBenefice, autresEnCours: [],'],
    ['dates Leboncoin saisies oubliées', 'src/ecrans/Comptabilite.jsx', 'return ventesAutresBenefice({ lbc: avecDatesLbc(lbcVentes.ventes || [], datesLbc), ebay: ebayCmd,', 'return ventesAutresBenefice({ lbc: lbcVentes.ventes || [], ebay: ebayCmd,'],
    ['une vente lue deux fois comptée deux fois', 'src/ventesJours.js', "if (vus.has(k)) return false; vus.add(k); return true;", 'return true;'],
    ['Statistiques : CA des autres sites au jour de l’appareil', 'src/caAutresParJour.js', 'const jourLocal = (t) => jourVente(t);', "const jourLocal = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };"],
    ['widget : mois UTC de la photo', 'api/_lib/mois-widget.js', "if (/^\\d{4}-\\d{2}$/.test(String(snap.ym || ''))) return String(snap.ym);", "return snap.updatedAt ? String(snap.updatedAt).slice(0, 7) : null;"],
    ['bilan du mois serveur : bornes à minuit UTC', 'api/_lib/bilan-mois.js', 'const r = beneficeDesJours(pub.jours, new Date(y, m - 1, 1), new Date(y, m, 1));', 'const r = beneficeDesJours(pub.jours, new Date(Date.UTC(y, m - 1, 1)), new Date(Date.UTC(m === 12 ? y + 1 : y, m === 12 ? 0 : m, 1)));'],
    ['en cours Leboncoin : l’annulée aussi', 'src/ecrans/Comptabilite.jsx', "if (!v || v.isSeller !== true || !v.txId || lbcAnnulee(v) || lbcFinalisee(v)) continue;", "if (!v || v.isSeller !== true || !v.txId || lbcFinalisee(v)) continue;"],
  ];
  process.exit(prouver(__filename, MUT, R) ? 0 : 1);
}

// ── La journée inventée ─────────────────────────────────────────────────────
// Maintenant : le 1er décembre 2026, 10 h à Paris (9 h UTC).
const MAINTENANT = Date.parse('2026-12-01T09:00:00Z');
const eurV = (x, dev = 'EUR') => ({ amount: String(x), currency_code: dev });
const A = { vinted_user_id: 101, login: 'atelier_a' }, B = { vinted_user_id: 102, login: 'atelier_b' }, P = { vinted_user_id: 103, login: 'perso_p' };
// [transaction, compte, statut, date ISO (UTC), prix, prix d'achat (null = inconnu), frais]
const VINTED = [
  ['v1', A, 'Commande finalisée', '2026-11-30T22:30:00Z', eurV('60.0'), 20, 2],      // 23 h 30 à Paris, le 30
  ['v1', A, 'Commande finalisée', '2026-11-30T22:30:00Z', eurV('60.0'), 20, 2],      // la MÊME, lue par un 2e appareil
  ['v2', A, 'Colis en route', '2026-11-30T23:30:00Z', eurV('45.0'), 15, 0],          // 0 h 30 à Paris, le 1er
  ['v3', B, 'Commande annulée', '2026-12-01T08:00:00Z', eurV('50.0'), 10, 0],        // annulée : nulle part
  ['v4', B, 'Retour en cours', '2026-11-30T10:00:00Z', eurV('80.0'), 30, 0],         // retour : nulle part
  ['v5', B, 'Commande finalisée', '2026-11-30T12:00:00Z', eurV('70.0'), 25, 0],      // paire republiée (N° 12 repris)
  ['v6', P, 'Commande finalisée', '2026-11-30T14:00:00Z', eurV('30.0'), 5, 0],       // compte PERSONNEL : hors des totaux
  ['v7', A, 'Colis en route', '2026-12-01T07:00:00Z', eurV('40.0', 'GBP'), 10, 0],   // en livres : jamais en euros
  ['v8', A, 'Colis en route', '2026-12-01T07:30:00Z', null, 12, 0],                  // prix pas lu
  ['v9', A, 'Commande finalisée', '2026-11-30T16:00:00Z', eurV('120.0'), null, 0],   // paire d'un LOT : achat jamais divisé
  ['v10', A, 'Commande finalisée', '2026-11-15T10:00:00Z', eurV('50.0'), 20, 1],     // plus tôt dans le mois
].map(([tx, acc, status, date, price, achat, frais]) => ({ transaction_id: tx, _acc: acc, status, date, price, _achat: achat, _frais: frais }));
const LBC = [
  { isSeller: true, txId: 'L1', price: 3500, dateVente: '2026-12-01T08:00:00Z', parcelStatus: 'in_transit', _num: '40' },   // en cours
  { isSeller: true, txId: 'L2', price: 2500, parcelColor: 'finished', _num: '' },                                          // finalisée, datée À LA MAIN
  { isSeller: true, txId: 'L3', price: 4000, dateVente: '2026-12-01T07:45:00Z', stepStatus: 'cancelled', _num: '40' },     // annulée : nulle part
];
const DATES_LBC = { L2: '2026-11-30' };
const EBAY = [
  { orderId: 'E1', orderPaymentStatus: 'PAID', creationDate: '2026-11-30T21:00:00Z', paymentSummary: { totalDueSeller: { value: '100.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '13.00', currency: 'EUR' }, lineItems: [{ sku: 'VRM-77' }] },
  { orderId: 'E2', orderPaymentStatus: 'PAID', creationDate: '2026-12-01T05:00:00Z', paymentSummary: { totalDueSeller: { value: '50.00', currency: 'EUR' } }, lineItems: [{ sku: 'VRM-78' }] },   // frais pas lus
];
const VESTIAIRE = [
  { id: 'C1', etat: 'shipped', montant: { valeur: 90, cle: 'sellerEarning', devise: 'EUR' }, date: '2026-12-01T08:30:00Z', num: '55' },
];
const FICHES = { f12: { numero: '12', prix: 25 }, f40: { numero: '40', prix: 12 }, f77: { numero: '77', prix: 40 }, f55: { numero: '55', prix: 50 }, f78: { numero: '78', prix: 20 } };
const PERSO = new Set(['103']);

// ── Ce que chaque écran DOIT dire, calculé à la main (jours de Paris) ─────────
// Le 30 novembre : vendu v1 60 · v5 70 · v9 120 · eBay E1 87 (100 − 13) · Leboncoin L2 25 ⇒ 5 ventes, 362 €.
//   Bénéfice (finalisées) : 5 ventes, prix d'achat connu pour 3 (v1, v5, E1 ; v9 lot, L2 sans N°) ;
//   brut = (60 + 70 + 87) − (20 + 25 + 40) = 132 € ; net = 132 − 2 = 130 €.
// Le 1er décembre (aujourd'hui) : vendu v2 45 · L1 35 · C1 90 ⇒ 3 ventes, 170 € ; pas comptées : v7 (livres),
//   v8 (prix pas lu), E2 (frais eBay pas lus). Bénéfice des ventes du jour (toutes en cours) : 5 ventes
//   (v2, v7, v8, L1, C1 — les deux sans prix lu comptent, hors couverture), 3 au coût connu,
//   brut = (45 + 35 + 90) − (15 + 12 + 50) = 93 €.
// Novembre (finalisées, Argent / bilan serveur) : le 30 + v10 ⇒ 6 ventes, 4 au coût connu, brut 132 + 30 = 162 €,
//   net 162 − 3 = 159 €.
// Décembre (photo du widget) : 3 ventes, 170 €.
const ATTENDU = {
  venduJour: { n: 3, eur: 170 }, venduMois: { n: 3, eur: 170 },
  vendu30: { n: 5, eur: 362 }, ventes30: { n: 5, eur: 362 },
  benef30: { n: 5, nCout: 3, brut: 132, net: 130 },
  benef01: { n: 5, nCout: 3, brut: 93, net: 93 },
  moisNov: { n: 6, nCout: 4, brut: 162, net: 159 },
  serveurNov: { n: 6, nCout: 4, brut: 162 },
  autres30: { n: 2, ca: 112 },   // Statistiques, autres sites finalisés le 30 : E1 87 + L2 25
  widgetMois: '2026-12',
};

// ── Sous-processus : tout calculer sous le fuseau d'appareil donné ──────────────
if (process.argv[2] === '--fuseau') {
  (async () => {
    const out = { erreurs: [] };
    const { sourceApp } = require('./_source-app.cjs');
    const APP = sourceApp(R);
    const imp = async (f) => { try { return await import('file://' + path.join(R, f)); } catch (e) { return null; } };
    const VJ = await imp('src/ventesJours.js');
    const DP = await imp('src/dateParis.js');
    const VC = await imp('api/_lib/vestiaire-regle.js');
    const MW = await imp('api/_lib/mois-widget.js');
    const CA = await imp('src/caAutresParJour.js');
    const ctx = { Date, Math, Number, String, Object, Array, JSON, Set, Map, isFinite, parseFloat, parseInt, isNaN, RegExp, console,
      jourVente: VJ ? VJ.jourVente : null, jourParis: DP && DP.jourParis, ...(VC || {}) };
    vm.createContext(ctx);
    const NOMS = ['BENEF_CHAMPS', 'beneficeVide', 'ajouterVenteBenefice', 'jourBeneficeEnTableau', 'cumulerBenefice', 'resumeBenefice', 'jourClef', 'beneficeDesJours',
      'classifyOrderStatus', 'tsCommande', 'montantCommandeLu', 'lbcAnnulee', 'lbcFinalisee', 'commandeEbayEngagee', 'montantRecuEbay', 'cleNum', 'ficheUniqueDuNumero',
      'DATE_LBC_OK', 'avecDatesLbc', 'STATUT_FINALISEE_VERSEMENT', 'ETAT_VENTE_DEFINITIF', 'finaliseeAuVersement', 'ventesAuVersement', 'ventesFaites', 'resumeVendu', 'ventesAutresBenefice'];
    for (const n of NOMS) {
      const t = extraire(APP, n);
      if (!t) { out.erreurs.push(n + ' introuvable'); continue; }
      try { vm.runInContext(t.replace(/^const /, 'var ') + `\n;this.${n} = ${n};`, ctx); } catch (e) { out.erreurs.push(n + ' : ' + e.message); }
    }
    if (out.erreurs.length) { console.log(JSON.stringify(out)); return; }
    // LE CHEMIN DE CHAQUE ÉCRAN, LU DANS SON CODE (commentaires retirés) — une mutation qui le change change les nombres.
    const SRC = sansCommentaires(APP);
    const horsTotauxPerso = /const horsTotauxOf = \(o\) => isHidden\(o\) \|\| comptePersoOf\(o\)/.test(SRC);
    const pubHors = /joursBenefice\(\{[^}]*horsTotaux: horsTotauxOf/.test(SRC) && horsTotauxPerso;
    const ventesHors = /ventesFaites\(\{ vinted: ventesListe[^\n]*cachee: horsTotauxOf/.test(SRC) && horsTotauxPerso;
    const datesAutres = /return ventesAutresBenefice\(\{ lbc: avecDatesLbc\(lbcVentes\.ventes/.test(SRC);
    const enCoursPasse = /ventesAutresBenefice\(\{ enCours: true, lbc: avecDatesLbc\(/.test(SRC) && /autresEnCours: autresEnCoursBenefice/.test(SRC);
    const mPub = /joursBenefice\(\{[\s\S]{0,400}?montant: ([^,]+(?:\([^)]*\)[^,]*)?),/.exec(SRC);
    const montantPub = mPub ? mPub[1].trim() : '';
    const C = ctx;
    // Le prix d'achat d'une vente Vinted (`achatDe(entreeVenteLot(o, effEntry(o)))`) et ses frais : ceux de sa fiche.
    const achatV = (o) => o._achat, fraisV = (o) => o._frais;
    const cachee = (perso) => (o) => !!(perso && PERSO.has(String(o && o._acc && o._acc.vinted_user_id)));
    const lbcDates = C.avecDatesLbc(LBC, DATES_LBC);
    const autresDe = (lbc, enCours) => C.ventesAutresBenefice({ enCours, lbc, ebay: enCours ? undefined : EBAY, vestiaire: VESTIAIRE, numeros: FICHES,
      achat: (f) => f.prix, frais: () => 0, numLbc: (v) => v._num || '', numEbayLigne: (o, li) => String(li.sku || '').replace(/^VRM-/, ''), excluAutre: null, main: [] });
    // ── VENDU ───────────────────────────────────────────────────────────────
    const vendu = C.ventesFaites({ vinted: VINTED, lbc: lbcDates, ebay: EBAY, vestiaire: VESTIAIRE, cachee: cachee(true), excluAutre: null, importees: [], main: [] });
    const rv = C.resumeVendu(vendu.lignes, MAINTENANT);
    out.venduJour = { n: rv.jour.n, eur: rv.jour.eur }; out.venduMois = { n: rv.mois.n, eur: rv.mois.eur };
    const jourDe = VJ ? VJ.jourVente : (t) => (DP ? DP.jourParis(t) : '');   // la référence de l'audit : le jour de Paris
    const parJour = (lignes, j) => { let n = 0, eur = 0; for (const l of lignes) if (jourDe(l.ts) === j) { n++; eur += l.eur; } return { n, eur }; };
    out.vendu30 = parJour(vendu.lignes, '2026-11-30');
    // Le « Vendu » de l'écran Ventes : le prédicat que l'écran passe à `ventesFaites`.
    const venduEcran = C.ventesFaites({ vinted: VINTED, lbc: lbcDates, ebay: EBAY, vestiaire: VESTIAIRE, cachee: cachee(ventesHors), excluAutre: null, importees: [], main: [] });
    out.ventes30 = parJour(venduEcran.lignes, '2026-11-30');
    // ── LA PUBLICATION `vrm_benefice_jours` ─────────────────────────────────
    const montant = /montantCommandeLu/.test(montantPub) ? C.montantCommandeLu : (o) => Number(o.price && o.price.amount) || 0;
    let pub;
    const autres = autresDe(datesAutres ? lbcDates : LBC, false);
    if (VJ && VJ.joursBenefice) {
      const autresEnCours = enCoursPasse ? autresDe(lbcDates, true) : [];
      pub = VJ.joursBenefice({ vinted: VINTED, autres, autresEnCours, horsTotaux: cachee(pubHors), statut: (o) => C.classifyOrderStatus(o.status), montant,
        achat: achatV, frais: fraisV, ajouter: C.ajouterVenteBenefice, vide: C.beneficeVide, enTableau: C.jourBeneficeEnTableau, maintenant: MAINTENANT });
    } else {
      // L'écran Ventes fusionnait déjà ses lectures par transaction (`loadOrders`) : le code d'avant reçoit la liste dédoublée.
      const vus = new Set(), dedup = VINTED.filter((o) => !vus.has(o.transaction_id) && vus.add(o.transaction_id));
      pub = publicationAvant(C, dedup, autres, MAINTENANT, achatV, fraisV);
    }
    const jourCal = (y, m, d) => new Date(y, m, d);   // une date de CALENDRIER (le lecteur : `jourClef(de)`)
    const somme = (a, b) => ({ n: a.n + b.n, nCout: a.nCout + b.nCout, brut: Math.round((a.brut + b.brut) * 100) / 100, net: a.net == null || b.net == null ? null : Math.round((a.net + b.net) * 100) / 100 });
    const jourB = (y, m, d) => somme(C.beneficeDesJours(pub.jours, jourCal(y, m, d), jourCal(y, m, d + 1)), C.beneficeDesJours(pub.encours, jourCal(y, m, d), jourCal(y, m, d + 1)));
    out.benef30 = jourB(2026, 10, 30); out.benef01 = jourB(2026, 11, 1);
    const nov = C.beneficeDesJours(pub.jours, jourCal(2026, 10, 1), jourCal(2026, 11, 1));
    out.moisNov = { n: nov.n, nCout: nov.nCout, brut: nov.brut, net: nov.net };
    // Le bilan du mois envoyé par e-mail : SA fonction (`beneficeDuMois`), sur la publication telle quelle.
    const BM = await imp('api/_lib/bilan-mois.js');
    if (BM && BM.beneficeDuMois) { const s = BM.beneficeDuMois({ ...pub, versees: pub.jours, at: MAINTENANT }, { ym: '2026-11', fin: Date.parse('2026-11-30T23:00:00Z') }); out.serveurNov = { n: s.n, nCout: s.nCout, brut: s.brut }; }
    else out.erreurs.push('api/_lib/bilan-mois.js ne se charge pas');
    // ── Statistiques : CA des autres sites, finalisé, par jour ──────────────
    if (CA) {
      const a = CA.caAutresParJour({ lbc: lbcDates, ebay: EBAY, vestiaire: VESTIAIRE, excluAutre: null, R: { lbcAnnulee: C.lbcAnnulee, lbcFinalisee: C.lbcFinalisee, commandeEbayEngagee: C.commandeEbayEngagee, montantRecuEbay: C.montantRecuEbay, ...VC } });
      const j = a.parJour['2026-11-30'] || { n: 0, ca: 0 }; out.autres30 = { n: j.n, ca: j.ca };
    }
    // ── Le widget : la photo publiée à 0 h 40 (Paris) le 1er, lue à 10 h ────
    const photo = { ym: '2026-12', updatedAt: '2026-11-30T23:40:00Z', caMois: 170, ventesMois: 3 };
    const photoSansYm = { updatedAt: '2026-11-30T23:40:00Z', caMois: 170, ventesMois: 3 };
    if (MW) { out.widgetMois = MW.moisPhotoWidget(photo); out.widgetMoisAncienne = MW.moisPhotoWidget(photoSansYm); }
    else { const w = String(fs.readFileSync(path.join(R, 'api/widget.js'), 'utf8')); out.widgetMois = /String\(snap\.updatedAt\)\.slice\(0, 7\)/.test(w) ? photo.updatedAt.slice(0, 7) : null; out.widgetMoisAncienne = out.widgetMois; }
    out.chemin = { pubHors, ventesHors, datesAutres, enCoursPasse, montantPub };
    console.log(JSON.stringify(out));
  })().catch((e) => console.log(JSON.stringify({ erreurs: [String(e && e.stack || e)] })));
  return;
}

// La publication telle qu'elle était écrite dans l'effet de l'écran Ventes (origin/main, 30 nov.) :
// `price.amount` brut, jour de l'APPAREIL (`jourClef`), comptes personnels comptés (`isHidden`),
// aucune vente Leboncoin / Vestiaire en cours. Rejouée seulement quand src/ventesJours.js manque.
function publicationAvant(C, vinted, autres, maintenant, achat, frais) {
  const an0 = new Date(maintenant).getFullYear() - 1, jours = {}, encours = {};
  const depuisEnCours = maintenant - 35 * 86400000;
  for (const o of vinted) {
    const cl = C.classifyOrderStatus(o.status);
    if (cl !== 'completed') {
      if (cl === 'cancelled') continue;
      const t2 = o.date ? Date.parse(o.date) : NaN;
      if (!isFinite(t2) || t2 < depuisEnCours) continue;
      C.ajouterVenteBenefice(encours[C.jourClef(new Date(t2))] || (encours[C.jourClef(new Date(t2))] = C.beneficeVide()), o.price && o.price.amount, achat(o), frais(o));
      continue;
    }
    const t = o.date ? Date.parse(o.date) : NaN;
    if (isNaN(t) || new Date(t).getFullYear() < an0) continue;
    const k = C.jourClef(new Date(t));
    C.ajouterVenteBenefice(jours[k] || (jours[k] = C.beneficeVide()), o.price && o.price.amount, achat(o), frais(o));
  }
  for (const x of autres) {
    if (!isFinite(x.ts) || new Date(x.ts).getFullYear() < an0) continue;
    const k = C.jourClef(new Date(x.ts));
    C.ajouterVenteBenefice(jours[k] || (jours[k] = C.beneficeVide()), x.eur, x.achat, x.frais, x.plateforme);
  }
  const ranger = (m) => { const o = {}; for (const k of Object.keys(m).sort()) o[k] = C.jourBeneficeEnTableau(m[k]); return o; };
  return { jours: ranger(jours), encours: ranger(encours) };
}

// ── Le contrôle ─────────────────────────────────────────────────────────────
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const egal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const arr = (x) => (x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v * 100) / 100 : v])) : x);
const LIBELLES = {
  venduJour: 'Aujourd’hui · « Vendu » du jour (coque, ventes faites, toutes plateformes)',
  venduMois: 'Widget · photo du mois (vendu de décembre)',
  vendu30: 'Aujourd’hui · « Vendu » le 30 novembre (23 h 30 compte le 30, 0 h 30 le 1er)',
  ventes30: 'Écran Ventes · « Vendu » le 30 novembre (compte personnel hors, comme la coque)',
  benef30: 'Bénéfice des ventes du 30 nov. (vrm_benefice_jours : jours + en cours)',
  benef01: 'Bénéfice des ventes d’aujourd’hui (Leboncoin et Vestiaire en cours compris, livres et prix pas lu hors couverture)',
  moisNov: 'Argent / Comptabilité · bénéfice des finalisées de novembre',
  serveurNov: 'Serveur · bilan du mois de novembre par e-mail (api/_lib/bilan-mois.js `beneficeDuMois`)',
  autres30: 'Statistiques · CA des autres sites finalisé le 30 nov. (caAutresParJour)',
  widgetMois: 'Widget · mois de la photo publiée à 0 h 40 le 1er (acceptée en décembre)',
};
const FUSEAUX = ['Europe/Paris', 'Asia/Tokyo', 'America/New_York', 'UTC'];
// Les BORNES d'un écran (« aujourd'hui », « ce mois ») suivent le calendrier de l'appareil (`resumeVendu`, `debutPeriode`,
// `bornesPeriode` : sur un même appareil, ils se répondent) : jugées sur l'appareil de Julien, en France. Tout le reste — les
// CLÉS publiées, relues par un autre appareil ou par le serveur — doit être le même sous tous les fuseaux.
const BORNES_APPAREIL = new Set(['venduJour', 'venduMois']);
console.log('── Ventes et bénéfice par jour : chaque écran = le calcul à la main (jours de Paris)');
const parFuseau = {};
for (const tz of FUSEAUX) {
  const r = spawnSync(process.execPath, [__filename, '--fuseau'], { encoding: 'utf8', env: { ...process.env, TZ: tz, VRM_RACINE: R } });
  let j = null; try { j = JSON.parse(String(r.stdout || '').trim().split('\n').pop()); } catch (_) {}
  parFuseau[tz] = j;
  if (!j || (j.erreurs && j.erreurs.length)) { dit(false, `[${tz}] les règles se chargent`, j ? j.erreurs.join(' · ') : (r.stderr || '').slice(0, 300)); continue; }
  console.log(`\n  [appareil ${tz}] chemin lu : ${JSON.stringify(j.chemin)}`);
  for (const k of Object.keys(ATTENDU)) {
    if (tz !== 'Europe/Paris' && BORNES_APPAREIL.has(k)) continue;
    const vu = typeof ATTENDU[k] === 'object' ? arr(j[k]) : j[k];
    dit(egal(vu, ATTENDU[k]), `[${tz}] ${LIBELLES[k]}`, egal(vu, ATTENDU[k]) ? '' : `écran ${JSON.stringify(vu)} ≠ attendu ${JSON.stringify(ATTENDU[k])}`);
  }
  if ('widgetMoisAncienne' in j) dit(j.widgetMoisAncienne === '2026-12', `[${tz}] Widget · photo d’avant (sans « ym ») datée au mois de PARIS de son heure`, String(j.widgetMoisAncienne));
}
// Une même notion, un même nombre, sous tous les fuseaux (l'appareil ne change rien).
const p = parFuseau['Europe/Paris'];
for (const tz of FUSEAUX.slice(1)) {
  const q = parFuseau[tz];
  if (!p || !q) continue;
  const cles = Object.keys(ATTENDU).filter((k) => !BORNES_APPAREIL.has(k));
  dit(cles.every((k) => egal(p[k], q[k])), `appareil ${tz} = appareil Paris (tous les chiffres)`, cles.filter((k) => !egal(p[k], q[k])).join(', '));
}
// Ventes du jour : le nombre du bénéfice = le nombre de « Vendu » + les ventes Vinted au prix pas lu / autre devise
// (comptées, hors couverture, et dites par « Vendu » comme « au moins »).
if (p && p.venduJour && p.benef01) dit(p.benef01.n === p.venduJour.n + 2, 'bénéfice du jour : mêmes ventes que « Vendu » (+ 2 au prix pas lu, hors couverture)', `${p.benef01.n} ≠ ${p.venduJour.n} + 2`);
console.log(`\n${ko ? '❌' : '✅'} benefices-jours : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
