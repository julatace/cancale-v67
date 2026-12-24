// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « COMPTA RESTES » (24 déc. 2026) — les restes des lots compta-juste, compta-juste-2 et constats-decisions.
// ═══════════════════════════════════════════════════════════════════════════
// Chaque règle est EXÉCUTÉE (modules purs de src/), puis son câblage lu dans les écrans :
//  A. 183 · un article MIS DE CÔTÉ ne « dort » pas (src/quiDorment.js, src/quoiRepublier.js) ; Annonces le passe partout, et
//     la déclaration des mis de côté est AVANT le premier `useMemo` qui la lit (piège TDZ, CLAUDE.md §4.6).
//  B. 182 · l'argent qui attend d'être en vente = la règle PROUVÉE « Achetés, pas en ligne » (src/pasEnLigne.js exécutée), publiée
//     (`publierAttente`) puis lue (`attenteVente`) : vieille ⇒ « pas su », doute ⇒ « au moins », rien de prouvé avec un doute ⇒ —.
//  C. 178 · offres refusées puis vendu moins cher : la règle du fil (`etatOffreVinted`, exécutée), l'identité par l'ANNONCE
//     (jamais le titre), seulement après l'offre, plus bas, ni lot ni autre site.
//  D. 151 · la destination d'une sortie sans vente au livre de police (par N°, « 007 » = « 7 ») ; pas lue ⇒ nommée « Pas lu ».
//  E. 151 · les pertes de l'année dans Argent (la règle `pertesSorties`, au prix SAISI).
//  F. 154 · l'export comptable compte chaque échéance d'abonnement à SON tarif daté ; sans nouveau prix ⇒ « tarif actuel » DIT.
//  G. 165 · « Affaire personnelle » sur une vente eBay et Leboncoin, par l'identité du CA déclaré.
//  H. ACRE · la ligne dans Déclarer, seulement si elle est dite (téléphone et ordinateur).
//  I. Textes : clés dans les cinq langues ; lignes visibles des constats ≤ 8 mots.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE. Racine : `CR_RACINE` (défaut : le dépôt) — pour l'arbre d'avant.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.CR_RACINE || path.join(__dirname, '..');
const SRC = process.env.CR_SRC || path.join(R, 'src');
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) ok++; else { ko++; console.log('  ❌ ' + m); } };
const lireR = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
const lireS = (p) => { try { return fs.readFileSync(path.join(SRC, p), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
async function charger(nom) {
  const p = path.join(SRC, nom);
  if (!fs.existsSync(p)) return null;
  try { return await import(pathToFileURL(p).href + '?t=' + Date.now()); } catch (e) { console.log('  ❌ ' + nom + ' ne se charge pas : ' + e.message.slice(0, 120)); return null; }
}
const J = 86400000;

(async () => {
  const comptab = sansCommentaires(lireS('ecrans/Comptabilite.jsx'));
  const compta = sansCommentaires(lireS('ecrans/Compta.jsx'));
  const app = sansCommentaires(lireS('App.jsx'));
  const constatsUi = sansCommentaires(lireS('argent/ConstatsArgent.jsx'));

  // ── A. 183 ──
  console.log('A. Mis de côté hors de « qui dorment » (183)');
  const Q = await charger('quiDorment.js');
  if (Q) {
    const r = Q.articlesQuiDorment([{ id: 'a', age: 90 }, { id: 'b', age: 90, deCote: true }, { id: 'c', age: 10 }, { id: 'd', age: null }], 30);
    verif(r && r.n === 1 && r.liste[0].id === 'a' && r.total === 3 && r.deCote === 1, 'le mis de côté ne dort pas, compté à part (rend ' + JSON.stringify(r && { n: r.n, total: r.total, deCote: r.deCote }) + ')');
  } else verif(false, 'src/quiDorment.js absent');
  const QR = await charger('quoiRepublier.js');
  if (QR) {
    const r = QR.quoiRepublier([{ uid: '1', id: 'x', age: 120, vues: 1, favoris: 0 }, { uid: '1', id: 'y', age: 120, vues: 1, favoris: 0, deCote: true }], null);
    verif(r && r.anciennes === 1 && r.liste.length === 1 && r.liste[0].id === 'x', 'un mis de côté n’est jamais « à republier »');
  } else verif(false, 'src/quoiRepublier.js absent');
  const nAppels = (comptab.match(/articlesQuiDorment\([^;]*deCote: ?!!deCoteDe\(it\)/g) || []).length;
  verif(nAppels === 3, 'Annonces passe le mis de côté à ses trois « qui dort » (vue, bilan, À relancer) — ' + nAppels);
  verif(/deCote: !!deCoteDe\(it\) \}; \}\), qrReglage\)/.test(comptab), '« quelles annonces republier » le reçoit aussi');
  const iDecl = comptab.indexOf('const deCoteDe = (it) =>');
  const iUse = comptab.indexOf('deCoteDe(it)');
  verif(iDecl > 0 && iDecl < iUse, 'la déclaration des mis de côté précède son premier usage (TDZ)');

  // ── B. 182 ──
  console.log('B. L’argent qui attend d’être en vente (182)');
  const CD = await charger('argent/constatsDecisions.js');
  const PL = await charger('pasEnLigne.js');
  if (CD && PL && CD.publierAttente && CD.attenteVente) {
    const maint = Date.parse('2026-12-24T12:00:00');
    const hors = [
      { id: 'h1', title: 'Article un', price: '40', date: '2026-11-01', numero: '501' },
      { id: 'h2', title: 'Article deux', price: '', date: '2026-11-02', numero: '502' },
      { id: 'h3', title: 'Article trois', price: '25,50', date: '2026-12-20', numero: '503' },
      { id: 'h4', title: 'Article quatre', price: '30', date: '2026-10-01', numero: '504' },
    ];
    const cand = PL.candidatsPasEnLigne({ hors, achats: [], connus: new Set(), vendus: new Set() });
    const presents = [{ cles: ['504'], txs: [] }];
    const sources = [{ plateforme: 'vinted', nom: 'a', ok: true, lu: maint - 3600000, complet: true }];
    const r = PL.jugerPasEnLigne({ candidats: cand.candidats, presents, sources, ventesLibres: [], seuilJours: 14, maintenant: maint });
    const pub = CD.publierAttente(r, maint);
    verif(pub && pub.n === 2 && pub.cent === 4000 && pub.nPrix === 1 && pub.doute === false && pub.seuil === 14, 'publié depuis la règle prouvée : 501 et 502 (14 j et plus), 504 en ligne, 503 récent (rend ' + JSON.stringify(pub) + ')');
    const A = CD.attenteVente(pub, maint + 60000);
    verif(A && A.n === 2 && A.valeur === 40 && A.auMoins === true && A.nPrix === 1, 'un prix manquant ⇒ « au moins 40,00 € » sur 2 articles');
    verif(CD.attenteVente(pub, maint + 25 * 3600000) === null, 'plus vieille que 24 h ⇒ « pas su »');
    verif(CD.attenteVente(null, maint) === null && CD.attenteVente({ v: 1, n: 2, nPrix: 3, cent: 1, at: maint }, maint) === null, 'pas publiée ou incohérente ⇒ « pas su »');
    const rKO = PL.jugerPasEnLigne({ candidats: cand.candidats, presents, sources: [{ plateforme: 'vinted', nom: 'a', ok: false }], ventesLibres: [], seuilJours: 14, maintenant: maint });
    const pKO = CD.publierAttente(rKO, maint);
    const AKO = CD.attenteVente(pKO, maint);
    verif(pKO && pKO.doute === true && AKO && AKO.n === null && AKO.valeur === null, 'une lecture ratée : rien de prouvé avec un doute ⇒ « — », jamais « au moins 0 »');
    verif(CD.publierAttente({ su: false }, maint) === null && CD.publierAttente(null) === null, 'règle pas sue ⇒ rien publié');
    const tm = CD.tempsMort({ stockPub: { miseEnLigne: {}, attente: { n: 3, cent: 9000, nPrix: 2 } }, maintenant: maint });
    verif(tm && !('attente' in tm), 'le temps mort ne lit plus une publication que personne n’écrit');
    const C0 = CD.constatsDecisions({ arts: [], attentePub: pub, maintenant: maint });
    verif(C0.attente && C0.attente.n === 2, 'l’ensemble des constats porte l’argent qui attend');
  } else verif(false, 'publierAttente / attenteVente absents');
  verif(/publierAttente\(pasEnLigneJ\)/.test(comptab) && /save\(CLE_ATTENTE_VENTE, v\)/.test(comptab), 'Achats publie la règle prouvée (vrm_attente_vente)');
  verif(/attentePub: load\(CLE_ATTENTE_VENTE, null\)/.test(constatsUi) && /<CarteAttente C=\{C\}\/>/.test(constatsUi), 'Argent › Constats la lit et la montre');

  // ── C. 178 ──
  console.log('C. Offres refusées, puis vendu moins cher (178)');
  const OV = await charger('offresVinted.js');
  if (CD && OV && CD.offresRefuseesDe && CD.offresRefuseesPuisMoins) {
    const conv = { side: 'seller', opp: '9', item: '111', msgs: [
      { entity_type: 'offer_request_message', created_at_ts: '2026-11-01T10:00:00+01:00', entity: { user_id: 9, status: 30, price: { amount: '80.0', currency_code: 'EUR' } } },
      { entity_type: 'offer_request_message', created_at_ts: '2026-11-02T10:00:00+01:00', entity: { user_id: 9, status: 30, price: { amount: '85.0', currency_code: 'EUR' } } },
      { entity_type: 'offer_request_message', created_at_ts: '2026-11-02T11:00:00+01:00', entity: { user_id: 5, status: 30, price: { amount: '99.0', currency_code: 'EUR' } } },
      { entity_type: 'offer_request_message', created_at_ts: '2026-11-03T10:00:00+01:00', entity: { user_id: 9, status: 10, price: { amount: '90.0', currency_code: 'EUR' } } },
      { entity_type: 'offer_request_message', created_at_ts: '2026-11-03T11:00:00+01:00', entity: { user_id: 9, status: 30, price: { amount: '95.0', currency_code: 'GBP' } } },
      { entity_type: 'message', created_at_ts: '2026-11-03T12:00:00+01:00', entity: { user_id: 9, body: 'ok' } },
    ] };
    const O = CD.offresRefuseesDe(conv, OV.etatOffreVinted);
    verif(O.length === 2 && O.every((o) => o.item === '111') && O.map((o) => o.prix).join(',') === '80,85', 'seules les offres de L’ACHETEUR, refusées, en euros (rend ' + JSON.stringify(O.map((o) => o.prix)) + ')');
    verif(CD.offresRefuseesDe({ ...conv, side: 'buyer' }, OV.etatOffreVinted).length === 0, 'une conversation où il achète ne compte pas');
    const tsO = Date.parse('2026-11-02T10:00:00+01:00');
    const arts = [
      { plateforme: 'Vinted', item: '111', ts: tsO + 10 * J, eur: 70, titre: 'Même titre' },
      { plateforme: 'Vinted', item: '222', ts: tsO + 10 * J, eur: 50, titre: 'Même titre' },
      { plateforme: 'Vinted', item: '333', ts: tsO - J, eur: 40, titre: 'Avant' },
      { plateforme: 'Vinted', item: '444', ts: tsO + J, eur: 120, titre: 'Plus cher' },
      { plateforme: 'Vinted', item: '555', ts: tsO + J, eur: 10, titre: 'Lot', lot: true },
      { plateforme: 'eBay', item: '666', ts: tsO + J, eur: 10, titre: 'Autre site' },
    ];
    const offres = [...O, { item: '333', prix: 60, ts: tsO }, { item: '444', prix: 100, ts: tsO }, { item: '555', prix: 90, ts: tsO }, { item: '666', prix: 90, ts: tsO }];
    const RR = CD.offresRefuseesPuisMoins({ arts, offres });
    verif(RR && RR.n === 1 && RR.ecart === 15 && RR.lignes[0].item === '111' && RR.lignes[0].offre === 85, '1 article : refusé 85 € (la meilleure AVANT la vente) puis vendu 70 € ⇒ 15 € (rend ' + JSON.stringify(RR && { n: RR.n, e: RR.ecart }) + ')');
    verif(RR && !RR.lignes.some((l) => l.item === '222'), 'jamais par le titre : une autre annonce au même titre n’est pas reliée');
    verif(RR && RR.base.items === 5 && RR.base.ventes === 4, 'la base est dite (annonces à offre refusée, ventes Vinted à annonce connue, lot écarté)');
    verif(CD.offresRefuseesPuisMoins({ arts, offres: null }) === null, 'conversations pas lues ⇒ « — »');
  } else verif(false, 'offresRefuseesDe / offresRefuseesPuisMoins absents');
  verif(/msgs:data->payload->conversation->messages/.test(constatsUi) && /status: 30/.test(constatsUi) && /current_user_side=eq\.seller/.test(constatsUi) && /lireFamilleCopiee\('offresrefus'/.test(constatsUi), 'la lecture : conversations côté vendeur à offre refusée, gardées sur l’appareil');
  const releve = sansCommentaires(lireS('lignesReleve.js')), sv = sansCommentaires(lireS('statsVendeur.js'));
  verif(/lot: !!itemLot/.test(releve) && /lot: l\.lot === true/.test(sv), 'un article de lot est marqué (sa part du prix ne se compare pas)');

  // ── D. 151 destination ──
  console.log('D. Destination d’une sortie sans vente au livre de police');
  const LP = await charger('livrePolice.js');
  if (LP && LP.destinationDe) {
    const cle = (n) => { const s = String(n).toUpperCase().replace(/\s/g, ''); const m = /^([A-Z]*)0*(\d+)$/.exec(s); return m ? m[1] + m[2] : s; };
    const sorties = { 7: { motif: 'perdu', at: '2026-12-01T10:00:00Z', num: '7' }, B9: { motif: 'garde', at: '2026-12-03T10:00:00Z', num: 'B9' } };
    verif(LP.destinationDe({ num: '007' }, sorties, cle) === 'Sorti sans vente · Perdu le 01/12/2026', 'par SON N° (« 007 » = « 7 »)');
    const multi = LP.destinationDe({ num: '12 + B9' }, sorties, cle);
    verif(multi === 'N° B9 : Sorti sans vente · Gardé pour soi le 03/12/2026', 'un achat à plusieurs N° nomme lequel');
    verif(LP.destinationDe({ num: '12' }, sorties, cle) === '' && LP.destinationDe({ num: '7' }, null, cle) === '', 'pas sorti ou pas lu ⇒ vide');
    const reg = { periode: '2026-12', lignes: [{ id: 'hors:1', ts: Date.parse('2026-11-01'), titre: 'Article', num: '7', montant: 40, source: 'saisi', reglement: 'Espèces', plateforme: 'Hors plateforme' }], manque: [] };
    const L1 = LP.livreDePolice({ registre: reg, etat: LP.etatVide(), pseudos: new Map(), sorties, cle });
    verif(L1 && L1.lignes[0].destination.startsWith('Sorti sans vente · Perdu') && /Destination/.test(LP.csvLivre(L1)) && /Sorti sans vente · Perdu/.test(LP.csvLivre(L1)), 'la colonne Destination est dans le livre et son export');
    const L2 = LP.livreDePolice({ registre: reg, etat: LP.etatVide(), pseudos: new Map(), sorties: null, cle });
    verif(L2 && L2.pasLu.includes('sorties sans vente'), 'sorties pas lues ⇒ nommé « Pas lu »');
  } else verif(false, 'destinationDe absent');
  verif(/sorties: lireSorties\(\), cle: cleNum/.test(sansCommentaires(lireS('LivrePoliceCarte.jsx'))), 'la carte du livre passe les sorties lues');

  // ── E. pertes ──
  console.log('E. Les pertes de l’année dans Argent');
  const cj = sansCommentaires(lireS('comptaJuste/ComptaJuste.jsx'));
  verif(/export function PertesSortiesCarte/.test(cj) && /pertesSorties\(carte, \{ prixDe:/.test(cj) && /P\.auMoins \? tr\('cj2\.ab\.auMoins'\)/.test(cj), 'la carte des pertes exécute LA règle, « au moins » si un prix manque');
  verif(/<PertesSortiesCarte d=\{DEPS_CJ2\}\/>/.test(compta) && /prixAchat: \(n\) => achatDuNumeroLu\(n\)/.test(compta), 'Argent la monte, au prix d’achat SAISI');

  // ── F. 154 export ──
  console.log('F. Export comptable : abonnements à leur tarif daté');
  const T = await charger('tarifsAbonnements.js');
  const EX = await charger('exportComptable.js');
  if (T && EX && T.echeancesDe) {
    const date = T.avecNouveauTarif({ libelle: 'Outil', montant: 10, periode: 'mois', debut: '2026-01-10' }, { depuis: '2026-07', montant: 15 });
    const annuel = { libelle: 'Assurance', montant: 120, periode: 'an', debut: '2025-06-01' };
    const fin = { libelle: 'Fini', montant: 5, periode: 'mois', debut: '2026-01-01', fin: '2026-05-31' };
    const c = { depenses: [], packs: [], fixes: [{ nom: 'Box', montant: 30 }], abonnements: [date, annuel, fin, { libelle: 'Sans début', montant: 9 }] };
    const juin = EX.depensesPeriode(c, { yms: ['2026-06'] }), juil = EX.depensesPeriode(c, { yms: ['2026-07'] });
    const m = (d, lib) => (d.lignes.find((l) => l.libelle.startsWith(lib)) || {}).montant;
    verif(m(juin, 'Outil') === 10 && m(juil, 'Outil') === 15, 'juin à l’ancien tarif (10 €), juillet au nouveau (15 €)');
    verif(m(juin, 'Assurance') === 120 && m(juil, 'Assurance') === undefined, 'annuel : une échéance en juin seulement');
    verif(m(juin, 'Fini') === undefined, 'un abonnement fini ne compte plus');
    verif(JSON.stringify(T.echeancesDe(annuel, '2026-12')) === '["2025-06","2026-06"]' && JSON.stringify(T.echeancesDe(fin, '2026-12')) === '["2026-01","2026-02","2026-03","2026-04","2026-05"]', 'les échéances : un annuel une fois l’an, un abonnement fini s’arrête');
    verif(juin.aboTarifActuel === 1 && juil.aboTarifActuel === 0 && juin.fixes === 2, 'sans nouveau prix ⇒ « tarif actuel » DIT (l’annuel en juin, rien en juillet) ; coût fixe et abonnement sans début : pas détaillés');
    const an = EX.depensesPeriode(c, { yms: ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'] });
    const outil = an.lignes.filter((l) => l.libelle.startsWith('Outil')).reduce((s, l) => s + l.montant, 0);
    verif(outil === T.chargeDesEcheances(date, T.echeancesDe(date, '2026-12')) && outil === 6 * 10 + 6 * 15, 'l’année : les MÊMES échéances que Comptabilité (150 €)');
    const cov = EX.couvertureExport({ fixesNonDetailles: 1, aboTarifActuel: 1 });
    verif(cov.some((x) => /1 coût fixe sans date/.test(x)) && cov.some((x) => /1 abonnement au tarif actuel/.test(x)) && !cov.some((x) => /coûts? fixes? ou abonnements?/.test(x)), 'la couverture ne dit plus « abonnements pas détaillés »');
  } else verif(false, 'echeancesDe / depensesPeriode absents');
  verif(/const echeancesAbonnement = \(a, jusqua\) => echeancesDe\(a, jusqua\);/.test(app), 'Comptabilité et l’export comptent les mêmes échéances (une règle)');

  // ── G. 165 ──
  console.log('G. Affaire personnelle : eBay et Leboncoin');
  const VP = await charger('ventePersonnelle.js');
  const vt = sansCommentaires(lireS('ecrans/VentesToutes.jsx'));
  if (VP) verif(VP.identiteVente('leboncoin', '42') === 'lbc:42' && VP.identiteVente('ebay', '12-345') === 'ebay:12-345', 'identités du CA déclaré (lbc:{txId}, ebay:{commande})');
  verif(/const id = 'lbc:' \+ v\.txId;/.test(app) && /const id = 'ebay:' \+ e\.orderId;/.test(app), 'le CA déclaré compte ces mêmes identités');
  verif(/const tx = eb \? String\(l\.id \|\| ''\) : l\.site === 'leboncoin' && l\.brut && l\.brut\.txId != null \? String\(l\.brut\.txId\) : '';/.test(vt) && /<VentePerso depuis=\{\{ contexte: 'vente', site: l\.site, tx \}\} d=\{DEPS_COMPTA_ART\}\/>/.test(vt), 'la fiche d’une vente eBay / Leboncoin porte « Affaire personnelle » (jamais l’annonce ni le titre)');

  // ── H. ACRE ──
  console.log('H. ACRE dans Déclarer');
  const AC = await charger('acre.js');
  if (AC && AC.ligneAcre) {
    verif(AC.ligneAcre({ options: { acre: false }, debut: '2026-03-10' }) === null, 'pas dite ⇒ aucune ligne');
    verif(JSON.stringify(AC.ligneAcre({ options: { acre: 'avant' }, debut: null })) === '{"etat":"passu","fin":null}', 'dite sans date ⇒ « date de début à dire »');
    const e = AC.ligneAcre({ options: { acre: 'avant' }, debut: '2026-03-10', jour: '2026-12-24' });
    verif(e && e.etat === 'encours' && e.fin === '2026-12-31', 'mars 2026 ⇒ jusqu’au 31 décembre 2026');
    verif(AC.ligneAcre({ options: { acre: 'apres' }, debut: '2026-03-10', jour: '2027-01-02' }).etat === 'finie', 'passée la fin ⇒ finie');
  } else verif(false, 'ligneAcre absent');
  const v4 = sansCommentaires(lireS('natif/ecrans/ArgentV4.jsx'));
  // (24 déc., train app 7) Déclarer est le GUIDE en cinq étapes, au téléphone ET à l'ordinateur (urssaf-accompagne, DeclarerV4
  // n'existe plus) : l'ACRE y est une rangée « Aussi », au régime micro seulement, rendue avec ou sans montant calculé.
  void v4;
  const guide = (compta.split('function GuideDeclarerCompta(')[1] || '').split('\nfunction ')[0];
  verif(/const acre = useLigneAcre\(\);/.test(guide) && /regime === 'micro' && acre \? \{ cle: 'acre', titre: texteAcre\(acre\), onClick: ouvrirStatut, attrs: \{ 'data-dg-acre': acre\.etat, 'data-urssaf-ligne': 'acre'/.test(guide), 'Déclarer (téléphone et ordinateur) : l’ACRE dite, micro seulement, une rangée du guide');

  // ── I. Textes ──
  console.log('I. Textes');
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const charge = async (l, f) => { try { return (await import(pathToFileURL(path.join(SRC, 'i18n/langues', l, f)).href + '?t=' + Date.now())).default; } catch (_) { return null; } };
  const CLES_AA = ['argcd.att.q', 'argcd.att.pasSu', 'argcd.att.doute', 'argcd.att.ligne', 'argcd.att.prix', 'argcd.att.pourquoi', 'argcd.ref.q', 'argcd.ref.pasSu', 'argcd.ref.ligne', 'argcd.ref.rangee', 'argcd.ref.sansTitre', 'argcd.ref.pourquoi'];
  const CLES_C = ['compta.acreLigneSansDebut', 'compta.acreLigneJusqua', 'compta.acreLigneFinie', 'compta.acreNon', 'compta.acreAvant', 'compta.acreApres', 'cj2.pertes.titre', 'cj2.pertes.n', 'cj2.pertes.n1', 'cj2.pertes.sansPrix', 'cj2.pertes.pasSu', 'cj2.pertes.aide'];
  for (const l of langues) {
    const aa = await charge(l, 'argentAnalyses.js'), cc = await charge(l, 'compta.js');
    const manque = [...CLES_AA.filter((k) => !aa || !aa[k]), ...CLES_C.filter((k) => !cc || !cc[k])];
    verif(!manque.length, `${l} : clés présentes (${manque.slice(0, 3).join(', ')})`);
    const formes = (v) => (v && typeof v === 'object' ? Object.values(v) : [v]);
    const longues = aa ? Object.entries(aa).filter(([k]) => k.startsWith('argcd.') && !/pourquoi/.test(k)).filter(([, v]) => formes(v).some((x) => String(x).replace(/\{[^}]+\}/g, 'X').split(/\s+/).filter(Boolean).length > 8)) : [['?', '']];
    verif(!longues.length, `${l} : lignes visibles des constats ≤ 8 mots (${longues.slice(0, 2).map((x) => x[0]).join(', ')})`);
  }
  const fr = await charge('fr', 'argentAnalyses.js');
  verif(fr && !Object.entries(fr).some(([k, v]) => k.startsWith('argcd.') && /\bpaires?\b/i.test(v)), 'aucune « paire » visible');

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (ko) process.exitCode = 1;
  if (process.argv.includes('--prouve') && !process.env.CR_SRC) await prouver();
})();

async function prouver() {
  const MUT = [
    ['quiDorment.js', "    if (a.deCote) { deCote += 1; continue; }\n", '', 'le mis de côté dort'],
    ['quoiRepublier.js', ", deCote: !!a.deCote });", " });", 'un mis de côté à republier'],
    ['argent/constatsDecisions.js', "if (!Number.isFinite(at) || !(maintenant - at <= ATTENTE_FRAIS_MS)", "if (!Number.isFinite(at)", 'une vieille publication vaut « su »'],
    ['argent/constatsDecisions.js', "if (!n) return { n: doute ? null : 0, valeur: doute ? null : 0,", "if (!n) return { n: 0, valeur: 0,", '« au moins 0 » avec un doute'],
    ['argent/constatsDecisions.js', "auMoins: doute || nPrix < n,", "auMoins: false,", 'un total partiel présenté complet'],
    ['argent/constatsDecisions.js', "if (e.user_id == null || String(e.user_id) !== String(conv.opp) || etatOffre(e).etat !== 'refusee') continue;", "if (etatOffre(e).etat !== 'refusee') continue;", 'ses propres offres comptées'],
    ['argent/constatsDecisions.js', "const avant = L.filter((o) => o.ts < a.ts);", "const avant = L;", 'une offre APRÈS la vente comptée'],
    ['argent/constatsDecisions.js', "a.plateforme === 'Vinted' && a.item && !a.lot", "a.item", 'lot et autres sites comparés'],
    ['livrePolice.js', "const s = sorties[cle(n)];", "const s = sorties[n];", 'destination sans l’identité du N°'],
    ['livrePolice.js', ", ...(sorties === null ? ['sorties sans vente'] : [])", '', 'sorties pas lues tues'],
    ['exportComptable.js', "      const m = montantDuMois(a, ym);", "      const m = Number(a.montant);", 'abonnement au tarif actuel sur tout son passé'],
    ['exportComptable.js', "    if (pris && date) aboTarifActuel++;", '', 'tarif actuel tu'],
    ['acre.js', "  if (!e.dite) return null;", "  if (!e.dite) return { etat: 'passu', fin: null };", 'ACRE montrée sans qu’il l’ait dite'],
    ['tarifsAbonnements.js', "  const pas = a.periode === 'an' ? 12 : 1;\n  const out = [];\n  let y = Number(deb.slice(0, 4))", "  const pas = 1;\n  const out = [];\n  let y = Number(deb.slice(0, 4))", 'un annuel compté chaque mois'],
  ];
  let rouges = 0;
  for (const [f, de, vers, nom] of MUT) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cr-'));
    const parties = f.split('/');
    const monter = (base, rel) => {
      for (const e of fs.readdirSync(path.join(SRC, rel))) {
        const cible = path.join(SRC, rel, e), ici = path.join(base, rel, e);
        if (parties.length > 1 && rel === '' && e === parties[0]) { fs.mkdirSync(ici); monter(base, parties[0]); continue; }
        fs.symlinkSync(cible, ici);
      }
    };
    monter(dir, '');
    const ici = path.join(dir, f);
    const t = fs.readFileSync(path.join(SRC, f), 'utf8');
    fs.rmSync(ici, { force: true });
    if (!t.includes(de)) { console.log(`  ⚠️ mutation introuvable : ${nom}`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
    fs.writeFileSync(ici, t.replace(de, vers));
    const r = spawnSync(process.execPath, ['--preserve-symlinks', __filename], { env: { ...process.env, CR_SRC: dir }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    const pourquoi = ((r.stdout || '').split('\n').find((x) => x.includes('❌')) || '').trim().slice(0, 110);
    console.log(`  ${rouge ? '🔴' : '🟢 (NE ROUGIT PAS)'} ${nom}${pourquoi ? ' — ' + pourquoi : ''}`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`--prouve : ${rouges}/${MUT.length} mutations rouges`);
  if (rouges !== MUT.length) process.exitCode = 1;
}
