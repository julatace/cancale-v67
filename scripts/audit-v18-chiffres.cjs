#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  VENDU · REÇU · EN ATTENTE · DISPONIBLE : UN NOMBRE PAR NOTION, LE MÊME PARTOUT (27 déc., Julien)
//  Un jeu INVENTÉ, compté à la main ici (jamais par le code jugé) : vente du jour pas finalisée, vente d'un autre jour finalisée
//  aujourd'hui, annulée, remboursée, compte Pro au détail pas lu, compte écarté, eBay, ventes de l'année sans date de versement, vente de
//  l'année d'avant (sûre avant la marge, « à dater » après). Puis les VRAIES règles : App.jsx, src/, api/_lib (le serveur), et le fichier
//  LIVRÉ de l'extension (vrm-gestion-regles.js). `--mutation` : chaque règle affaiblie doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { reglesApp, SORTIE, RACINE } = require('./gestion-extension.cjs'), esbuild = require('esbuild');
const NOW = Date.parse('2026-12-27T19:00:00+01:00'), J = 864e5, c = (x) => (x == null ? null : Math.round(Number(x) * 100));
let ko = 0, muet = false; const dit = (ok, t, d) => { if (!ok) ko++; if (!muet) console.log(`  ${ok ? '✅' : '❌'} ${t}${ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 260)}`); };
const HORLOGE = class extends Date { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const MUT = {
  'année passée jamais sûre (le délai le plus long oublié)': [/\|\| dit\(Math\.min\(l, v \+ DELAI_VERSEMENT_MAX_J \* 86400000\)\)/, ''],
  'marge effacée (décembre compté dans l’année d’avant)': [/Math\.min\(l, v \+ DELAI_VERSEMENT_MAX_J \* 86400000\)/, 'v'],
  'les ventes sans mois oubliées dans l’année': [/if \(sur\) \{\s*ca \+= sur\.ca; ?n \+= sur\.n;?\s*\}/, ';'],
  'cotisations sur les seules ventes datées': [/base \+ \(A\.aDaterSur \? A\.aDaterSur\.ca : 0\)/, 'base'],
  'bénéfice de l’année sans les ventes sans mois': [/if \(enPlus\)\s*cumulerBenefice\(acc, enPlus\);/, ''],
  'compte écarté compté dans le porte-monnaie': [/\(!garde \|\| garde\(String\(x\.uid\)\)\)/, 'true'],
  'la liste du reçu sans les ventes à dater': [/if \(an\)\s*for \(const l of decl\.aDater \|\| \[\]\)/, 'if (false) for (const l of [])'],
  'la liste du vendu au jour du versement': [/l\.ts >= de && l\.ts < a/, 'l.ts >= de - 864e5 * 20 && l.ts < a'],
  'un prix d’achat manquant retiré du reçu comme une dépense': [/const complet = manque === 0 &&/, 'const complet = true &&'],
  // (28 déc., constats app-chiffres.json) chaque correctif du 27 déc. affaibli doit rougir.
  'une vente importée fait compter tout Vinted une 2e fois': [/\(!sansCompte \|\| !l\.compte\) && /, ''],
  'les bilans oublient les N° vendus sur un autre site': [/,\s*numerosVendusSitesServeur\(\{ ebay/, ', null && ({ ebay'],
  'les bilans comptent les ventes « affaire personnelle »': [/perso: estPersoDe\(e\.ventesPerso\) \|\| undefined/, 'perso: undefined'],
  'les bilans oublient la date Leboncoin « Remis »': [/avecDatesLbcServeur\(e\.lbc, e\.datesLbc\)/, 'e.lbc'],
  'en ligne : un compte pas lu passe pour complet': [/const ko = Array\.isArray\(L\.annPasLus\) \? L\.annPasLus : \[\];/, 'const ko = [];'],
  'disponible : un porte-monnaie sur deux présenté complet': [/partiel: mq, manque/, 'partiel: false, manque'],
  'côté : une plateforme garde aussi les lignes des autres': [/return L\.filter\(\(l\) => l && l\.site === p\);/, "return L.filter((l) => l && l.site !== 'Leboncoin');"],
  'côté : le bénéfice d’un côté pris sur tous les sites': [/R\.parSite\.find\(\(s\) => s && s\.site === p\)/, 'R.parSite[0]'],
  'côté : offert à un vendeur d’un seul site': [/if \(!\(S\.has\('Vinted'\) && S\.has\('eBay'\)\)\) return null;/, ''],
};
let REGLES = null;
async function charger(mut) {
  const R = REGLES || (REGLES = reglesApp(['ventesFaites', 'ventesDeclarables', 'caDeclarableParMois', 'caLigne', 'recuDuMois', 'ajouterVenteBenefice', 'jourBeneficeEnTableau', 'beneficeVide', 'montantCommandeLu', 'classifyOrderStatus', 'beneficeDe', 'aPayerUrssaf', 'tauxUrssaf', 'ymDeTs', 'beneficeDuMoisPub', 'beneficePeriode', 'joursAuVersement', 'regimeFiscal', 'regimeValide', 'comptaChargesAnnee', 'urssafConcerne', 'montantPeriodeUrssaf', 'nextUrssafDeadline', 'moisPeriodeUrssaf', 'moisDeclare', 'suiviUrssaf', 'bilanLignes']));
  let touche = !mut; const mod = (t) => { if (!mut || !mut[0].test(t)) return t; touche = true; return t.replace(mut[0], mut[1]); };
  const e = `export * from 'app-regles'; export { joursBenefice } from './src/ventesJours.js'; export { caAnnee, cotisationsAnnee, jaugeSeuils } from './src/microEntreprise.js'; export { dac7ParPlateforme } from './src/seuilsAnnee.js';
    export { aDaterParAnnee, repartirADater, anneeVersee } from './src/aDaterAnnee.js'; export * as Q from './src/argent/quatre.js'; export { resumePorteMonnaie, porteMonnaieParCompte } from './src/porteMonnaie.js'; export * as X from './src/gestionExt/modele.js';
    export { publicationMois, statsPubliees } from './src/gestionExt/publication.js'; export { calculerBilan } from './api/_lib/bilan-semaine.js'; export { parCompteEtSite } from './src/aujourdhui/modele.js'; export { valeurChiffre } from './src/design/carteChiffres.js'; export { ventesParSite } from './src/aujourdhui/parSite.js'; export * as CO from './src/argent/cote.js';`;
  const r = await esbuild.build({ stdin: { contents: e, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'cjs', platform: 'node', define: { localStorage: 'undefined' }, logLevel: 'error', plugins: [{ name: 'a', setup(b) {
    b.onResolve({ filter: /^app-regles$/ }, () => ({ path: 'a', namespace: 'a' })); b.onLoad({ filter: /.*/, namespace: 'a' }, () => ({ contents: mod(R.texte), resolveDir: path.join(RACINE, 'src'), loader: 'jsx' }));
    b.onLoad({ filter: /[\\/]src[\\/](aDaterAnnee|microEntreprise|porteMonnaie|argent[\\/](?:quatre|reste)|gestionExt[\\/]modele|design[\\/]carteChiffres|aujourdhui[\\/](?:modele|parSite)|argent[\\/]cote)\.js$/ }, (a) => ({ contents: mod(fs.readFileSync(a.path, 'utf8')), loader: 'js' }));
    b.onLoad({ filter: /[\\/]api[\\/]_lib[\\/](bilan-semaine|ventes-ailleurs-sites)\.js$/ }, (a) => ({ contents: mod(fs.readFileSync(a.path, 'utf8')), loader: 'js' })); } }] });
  if (!touche) throw new Error('mutation sans prise');
  const m = { exports: {} }; new Function('module', 'exports', 'require', 'Date', r.outputFiles[0].text)(m, m.exports, require, HORLOGE); return m.exports;
}
const P1 = { login: 'atelier_a', vinted_user_id: 11 }, P2 = { login: 'atelier_b', vinted_user_id: 22 }, EC = { login: 'ecarte_c', vinted_user_id: 33 };
const v = (tx, date, prix, etat, acc = P1, plus = {}) => ({ transaction_id: tx, title: 'Article ' + tx, date, price: { amount: String(prix), currency_code: 'EUR' }, status: { f: 'Commande finalisée', e: 'Commande expédiée', a: 'Commande annulée', r: 'Remboursement effectué' }[etat], transaction_user_status: { f: 'completed', e: 'waiting', a: 'failed', r: 'failed' }[etat], _acc: acc, ...plus });
const VENTES = [
  v(1, '2026-12-27T09:00:00Z', 40, 'e'), v(2, '2026-12-10T10:00:00Z', 62.5, 'f'), v(3, '2026-12-05T10:00:00Z', 30, 'a'), v(4, '2026-12-06T10:00:00Z', 55, 'r'),
  v(5, '2026-12-12T10:00:00Z', 21.35, 'f', P2, { _prixPro: { compter: true, aVerifier: true } }), v(6, '2026-12-11T10:00:00Z', 500, 'f', EC), v(7, '2026-11-28T10:00:00Z', 80, 'f'), v(8, '2026-12-01T23:30:00Z', 12.4, 'e'),
  v(9, '2026-03-04T10:00:00Z', 100, 'f'), v(10, '2026-05-14T10:00:00Z', 150.1, 'f'), v(11, '2025-08-20T10:00:00Z', 70, 'f'), v(12, '2025-12-10T10:00:00Z', 90, 'f'),
];
const VERS = { 2: '2026-12-27T08:00:00Z', 5: '2026-12-20T08:00:00Z', 6: '2026-12-20T08:00:00Z', 7: '2026-12-04T08:00:00Z' };
const EBAY = [{ orderId: 'E-1', orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, creationDate: '2026-12-15T10:00:00.000Z', paymentSummary: { totalDueSeller: { value: '50', currency: 'EUR' } }, totalMarketplaceFee: { value: '5', currency: 'EUR' }, lineItems: [{ title: 'Article eBay' }] }];
const ACHAT = { 2: 20, 5: 8, 7: 30 };
// COMPTÉ À LA MAIN (centimes). Vendu : pas les annulées, les remboursées ni le compte écarté. eBay : 45 € reçus (frais retirés), 50 € de prix de vente (la base déclarée, décision B1 du 18 déc.).
const MAIN = { vendu: 4000 + 6250 + 2135 + 1240 + 4500, venduN: 5, venduJour: 4000, recu: 6250 + 2135 + 8000 + 4500, recuN: 4, recuJour: 6250, an26: 6250 + 2135 + 8000 + 5000 + 10000 + 15010, an26N: 6, sansMois26: 25010, an25: 7000, peut25: 9000, attente: 12345, dispo: 678 };

async function controles(A, G) {
  const exclu = (o) => o && o._acc && o._acc.vinted_user_id === 33, r2 = (x) => Math.round(x * 100) / 100;
  const D = A.ventesDeclarables({ vinted: VENTES, ebay: EBAY, lbc: [], vestiaire: [], versements: VERS, declare: {}, masquee: () => false, exclu }), VF = A.ventesFaites({ vinted: VENTES, ebay: EBAY, lbc: [], vestiaire: [], cachee: exclu, versements: VERS });
  const de = new Date(2026, 11, 1).getTime(), a = new Date(2027, 0, 1).getTime(), LV = A.Q.listeVendu(VF.lignes, { de, a }), LR = A.Q.listeRecu(D, '2026-12', { maintenant: NOW }), LA = A.Q.listeRecu(D, '2026', { maintenant: NOW });
  // A · VENDU
  dit(A.Q.sommeC(LV) === MAIN.vendu && LV.length === MAIN.venduN, `Vendu de décembre : ${MAIN.vendu / 100} €, ${MAIN.venduN} ventes, au jour de la vente`, [A.Q.sommeC(LV), LV.length]);
  const S = { vendu: { lignes: VF.lignes, manque: [], nonComptees: [] } }, regles = { bornesPeriode: null, bilanLignes: null };
  // B · REÇU
  dit(A.Q.sommeC(LR) === MAIN.recu && LR.length === MAIN.recuN && c(A.recuDuMois(D.lignes, '2026-12')) === MAIN.recu, `Reçu de décembre : ${MAIN.recu / 100} €, au jour du versement (la liste = le nombre publié)`, [A.Q.sommeC(LR), A.recuDuMois(D.lignes, '2026-12')]);
  const PJ = A.Q.parJour(LV, LR, '2026-12', NOW), j27 = PJ[26]; dit(j27.v === MAIN.venduJour && j27.r === MAIN.recuJour && PJ.reduce((t, x) => t + x.v, 0) === MAIN.vendu && PJ.reduce((t, x) => t + x.r, 0) === MAIN.recu, 'les barres : vendu et reçu du jour, leur somme = les deux carrés', j27);
  dit(PJ[1].v === 1240 && PJ[0].v === 0, 'une vente du 2 à 0 h 30 (Paris) est le 2, pas le 1er', PJ.slice(0, 2));
  // LA BASE DE L'ANNÉE
  const mois = Object.values(A.caDeclarableParMois(D.lignes)).map((m) => ({ ym: m.ym, n: m.n, ca: r2(m.ca), par: Object.fromEntries(Object.entries(m.par).map(([k, x]) => [k, { n: x.n, ca: r2(x.ca) }])) })), parAd = {}; for (const l of D.aDater) { const q = parAd[l.plateforme] || (parAd[l.plateforme] = { n: 0, ca: 0 }); q.n++; q.ca += A.caLigne(l); }
  const recuJours = {}; for (const x of PJ) if (x.r) recuJours[x.jour] = x.r / 100;
  const ligne = { at: NOW, mois, aDater: { n: D.aDater.length, ca: 1, par: parAd, annees: A.aDaterParAnnee(D.aDater).annees, ...A.repartirADater(D.aDater, { maintenant: NOW }) }, sources: { Vinted: 'lu', eBay: 'lu', Leboncoin: 'lu', Vestiaire: 'lu' }, nonComptees: { n: 0, par: {} }, recu: { '2026-12': MAIN.recu / 100 }, recuJours };
  const an = A.caAnnee(ligne, 2026), av = A.caAnnee(ligne, 2025);
  dit(c(an.ca) === MAIN.an26 && an.n === MAIN.an26N && c(an.aDaterSur.ca) === MAIN.sansMois26 && c(an.date.ca) + c(an.aDaterSur.ca) === c(an.ca), `L'année 2026 : ${MAIN.an26 / 100} €, ${MAIN.an26N} ventes, celles sans date de versement comprises`, an);
  dit(A.Q.sommeC(LA) === c(an.ca) && LA.length === an.n, 'la liste de l’année = le nombre de l’année', [A.Q.sommeC(LA), LA.length]);
  dit(c(av.ca) === MAIN.an25 && av.partiel && av.peut.n === 1 && c(av.peut.ca) === MAIN.peut25, '2025 : la vente d’août compte, celle de décembre reste « à dater »', av);
  dit(an.partiel && an.peut.n === 1, '2026 dit qu’une vente de décembre 2025 peut être la sienne', an.peut);
  const taux = () => 12.3, cot = A.cotisationsAnnee({ ligne, annee: 2026, taux, payer: A.aPayerUrssaf }), se = A.jaugeSeuils({ ligne, now: new HORLOGE(), activite: 'vente', debut: null }), d7 = A.dac7ParPlateforme({ ligne, annee: 2026 }).plateformes;
  dit(c(cot.base) === MAIN.an26 && Math.abs(c(cot.total) - Math.round(MAIN.an26 * 0.123)) <= mois.length, 'les cotisations : la même base, écart 0', [cot.base, cot.total]);
  dit(c(se.ca) === MAIN.an26 && Math.abs(se.plafond.pct - MAIN.an26 / 203100) < .06 && Math.abs(se.tva.pct - MAIN.an26 / 85000) < .06, 'plafond micro et TVA : la même base', [se.ca, se.plafond.pct, se.tva.pct]);
  dit(d7.reduce((t, x) => t + (x.centimes || 0), 0) === MAIN.an26 && d7.reduce((t, x) => t + (x.n || 0), 0) === MAIN.an26N, 'DAC7 : la somme des sites = l’année', d7.map((x) => [x.plateforme, x.n, x.centimes]));
  // LE BÉNÉFICE ET CE QU'IL RESTE
  const jb = A.joursBenefice({ vinted: VENTES, autres: [{ id: 'ebay:E-1', plateforme: 'eBay', ts: Date.parse(EBAY[0].creationDate), tsVers: Date.parse(EBAY[0].creationDate), eur: 45, achat: null, frais: 0, compte: '' }], autresEnCours: [], horsTotaux: exclu, statut: (o) => A.classifyOrderStatus(o.status), montant: A.montantCommandeLu, achat: (o) => ACHAT[o.transaction_id] ?? null, frais: () => 0, versement: (o) => VERS[o.transaction_id] || '', anneeDe: (l) => A.anneeVersee(l, { maintenant: NOW }), compte: (o) => o._acc.login, ajouter: A.ajouterVenteBenefice, vide: A.beneficeVide, enTableau: A.jourBeneficeEnTableau, maintenant: NOW });
  const main = { vinted_urssaf_mois: ligne, vrm_benefice_jours: { v: 4, ...jb, at: NOW }, vrm_urssaf_declare: {}, vrm_compta: { depenses: [], packs: [], fixes: [], abonnements: [] }, vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_accounts_hidden: ['33'] };
  A.poserDonnees && A.poserDonnees(main);
  const B = A.beneficeDe({ pub: main.vrm_benefice_jours, compta: main.vrm_compta, ligneUrssaf: ligne, regime: 'micro' }, 'annee'); dit(B.n === an.n && B.nCout === 3, `le bénéfice de l'année porte sur les mêmes ${an.n} ventes, 3 prix d'achat connus`, [B.n, B.nCout]);
  const rel = VENTES.filter((o) => !exclu(o) && A.classifyOrderStatus(o.status) === 'completed').map((o) => ['Vinted', o._acc.login, String(o.transaction_id), Date.parse(o.date), A.montantCommandeLu(o), ACHAT[o.transaction_id] ?? null, 0, o.title, '', VERS[o.transaction_id] || '']);
  const s = JSON.parse(JSON.stringify(A.statsPubliees({ L: VF.lignes, top: [] }))), pub = { v: 1, at: NOW, pays: 'FR', pc: { types: {}, typesVinted: {} }, fe: null, m: A.publicationMois({ lignes: D.lignes, releve: rel, depuis: '2025-01' }) };
  // C, D · LE PORTE-MONNAIE LU
  const billing = [{ id: 'harvest_11_billing', cap: '2026-12-27T17:00:00Z', escrow: { amount: '100.45', currency_code: 'EUR' }, main: { amount: '6.78', currency_code: 'EUR' } }, { id: 'harvest_22_billing', cap: '2026-12-26T17:00:00Z', pending: { amount: '23.00', currency_code: 'EUR' }, balance: { amount: '0.0', currency_code: 'EUR' } }, { id: 'harvest_33_billing', cap: '2026-12-26T17:00:00Z', pending: { amount: '999', currency_code: 'EUR' }, balance: { amount: '50', currency_code: 'EUR' } }];
  const parCompte = [{ uid: '11', attente: 100.45, dispo: 6.78, at: 1, jours: 0 }, { uid: '22', attente: 23, dispo: 0, at: 2, jours: 1 }, { uid: '33', attente: 999, dispo: 50, at: 3, jours: 1 }], pm = A.resumePorteMonnaie(parCompte, (u) => u !== '33', 2), pm2 = A.porteMonnaieParCompte({ billing, releves: [], comptes: [{ uid: '11', nom: 'a' }, { uid: '22', nom: 'b' }, { uid: '33', nom: 'c' }], ecarte: (u) => u === '33', maintenant: NOW }).total;
  dit(c(pm.attente) === MAIN.attente && c(pm.dispo) === MAIN.dispo && c(pm2.attente) === MAIN.attente && c(pm2.dispo) === MAIN.dispo && !pm.partiel, `Porte-monnaie : ${MAIN.attente / 100} € en attente, ${MAIN.dispo / 100} € disponibles, le compte écarté dehors`, [pm, pm2]);
  dit(A.resumePorteMonnaie([], null, 2) === null && A.resumePorteMonnaie(parCompte.slice(0, 1), null, 2).partiel === true, 'rien de lu : « — » ; un compte sur deux : « au moins »');
  // L'EXTENSION (le fichier livré, et la source)
  for (const [nom, M] of [['extension', G], ['source de l’extension', A.X]]) {
    if (!M || !M.quatreCarres) { dit(false, `${nom} : les quatre carrés existent`); continue; }
    const base = JSON.parse(JSON.stringify({ main, pub })), q = M.quatreCarres({ ...base, s, pm: { lignes: billing, comptes: [{ uid: '11', login: 'a' }, { uid: '22', login: 'b' }, { uid: '33', login: 'c' }] }, periode: '2026-12', maintenant: NOW }), y = M.quatreCarres({ ...base, s, pm: null, periode: '2026', maintenant: NOW }), C = M.modeleCompta({ ...base, maintenant: NOW }), k = C.cascade;
    dit(c(q.vendu.v) === MAIN.vendu && q.vendu.n === MAIN.venduN && c(q.recu.v) === MAIN.recu && c(q.attente.v) === MAIN.attente && c(q.dispo.v) === MAIN.dispo, `${nom} : les quatre mêmes nombres que l'app`, [q.vendu.v, q.recu.v, q.attente, q.dispo]);
    dit(q.jours[26].v === MAIN.venduJour && q.jours[26].r === MAIN.recuJour, `${nom} : les mêmes barres`, q.jours[26]);
    dit(c(y.recu.v) === MAIN.an26 && y.recu.n === MAIN.an26N && y.attente === null, `${nom} : la même année ; porte-monnaie pas lu ⇒ « — »`, y.recu);
    dit(c(C.total.ca) === MAIN.an26 && c(k.recu) === MAIN.an26 && c(C.seuils.ca) === MAIN.an26 && c(C.cotis.base) === MAIN.an26 && c(k.cotisations) === c(C.cotis.total) && C.dac7.L.reduce((t, x) => t + (x.centimes || 0), 0) === MAIN.an26, `${nom} : reçu = seuils = cotisations = DAC7 = reste, écart 0`, [C.total.ca, k.recu, C.seuils.ca, C.cotis.base]);
    dit(k.reste === null && k.manque === 3 && k.sur.n === 3, `${nom} : trois prix d'achat manquent ⇒ « pas encore calculable », jamais une perte`, k);
  }
  // LE SERVEUR (bilans, e-mails)
  const lundi = Date.parse('2026-12-01T00:00:00+01:00'), fin = Date.parse('2027-01-01T00:00:00+01:00'), com = {}; for (const o of VENTES) { const u = String(o._acc.vinted_user_id); (com[u] || (com[u] = { orders: [], txns: null, cap: '2026-12-31T10:00:00Z' })).orders.push(o); }
  const b = A.calculerBilan({ comptes: [P1, P2, EC].map((x) => ({ uid: String(x.vinted_user_id), login: x.login })), commandes: com, masquesTx: new Set(), masquesComptes: new Set(['33']), roles: {}, exclusAutres: {}, panneau: {}, regle: null, lbc: [], ebay: EBAY, vestiaire: [], versements: VERS, decisions: {}, txItem: {}, importees: [], debut: lundi, fin, seuilCapture: lundi, maintenant: NOW, mailsVentes: [] });
  dit(c(b.vendu.eur) === MAIN.vendu && b.vendu.n === MAIN.venduN && c(b.recu.eur) === MAIN.recu, 'bilans et e-mails : les mêmes Vendu et Reçu', [b.vendu, b.recu]);
  // ── LES CONSTATS DU 27 DÉC. (audit app-chiffres) : chaque cas joué sur les vraies règles, compté à la main ──
  const bil = (plus) => A.calculerBilan({ comptes: [P1, P2, EC].map((x) => ({ uid: String(x.vinted_user_id), login: x.login })), commandes: com, masquesTx: new Set(), masquesComptes: new Set(['33']), roles: {}, exclusAutres: {}, panneau: {}, regle: null, lbc: [], ebay: EBAY, vestiaire: [], versements: VERS, decisions: {}, txItem: {}, importees: [], debut: lundi, fin, seuilCapture: lundi, maintenant: NOW, mailsVentes: [], ...plus });
  // K1 · « Vendu ailleurs » N°12 puis la commande eBay VRM-12 : UNE vente (celle d'eBay) ; le N°13, vendu nulle part ailleurs, reste compté.
  const E12 = [...EBAY, { ...EBAY[0], orderId: 'E-12', lineItems: [{ title: 'Article eBay 12', sku: 'VRM-12', legacyItemId: '7712' }] }];
  const dec = { c12: { choix: 'vendu-main', numero: '12', montant: 50, date: '2026-12-14', at: '2026-12-14T10:00:00Z' }, c13: { choix: 'vendu-main', numero: '13', montant: 20, date: '2026-12-14', at: '2026-12-14T10:00:00Z' } };
  const b12 = bil({ ebay: E12, decisions: dec });
  dit(c(b12.vendu.eur) === MAIN.vendu + 4500 + 2000 && b12.vendu.n === MAIN.venduN + 2, 'K1 bilans : un N° « vendu ailleurs » puis vu vendu sur eBay compte une fois (eBay), un N° vendu nulle part ailleurs reste', [b12.vendu.eur, b12.vendu.n]);
  // K2 · une vente « affaire personnelle » sort du Reçu des bilans, comme dans l'app.
  const bp = bil({ ventesPerso: { 'vinted:2': { at: '2026-12-27T10:00:00Z' } } });
  dit(c(bp.recu.eur) === MAIN.recu - 6250 && c(bp.vendu.eur) === MAIN.vendu, 'K2 bilans : la vente « affaire personnelle » (62,50 €) sort du Reçu', [bp.recu.eur, bp.vendu.eur]);
  // K3 · Leboncoin « Remis » : la date qu'IL a donnée (`vrm_lbc_dates`) met la vente dans le Vendu des bilans.
  const L1 = { txId: 'L1', itemId: '901', isSeller: true, title: 'Article Leboncoin', price: 4000, parcelColor: 'finished' };
  const bl0 = bil({ lbc: [L1] }), bl = bil({ lbc: [L1], datesLbc: { L1: '2026-12-15' } });
  dit(bl.vendu.n === MAIN.venduN + 1 && c(bl.vendu.eur) > MAIN.vendu && bl0.vendu.n === MAIN.venduN, 'K3 bilans : la vente Leboncoin « Remis » datée par lui entre dans le Vendu (sans sa date : dehors)', [bl.vendu, bl0.vendu.n]);
  // K4 · Aujourd'hui « Par site » : une vente Vinted importée (sans compte) ne fait pas compter tout Vinted une deuxième fois.
  const sem = { de: Date.parse('2026-12-21T00:00:00+01:00'), a: Date.parse('2026-12-28T00:00:00+01:00') }, regC = { bilanLignes: A.bilanLignes };
  const lig = (plat, compte, ts, eur, tx) => ({ plateforme: plat, compte, ts: Date.parse(ts), eur, tx });
  const LG0 = [lig('Vinted', 'a', '2026-12-22T10:00:00Z', 20, 'x1'), lig('Vinted', 'b', '2026-12-23T10:00:00Z', 30, 'x2'), lig('eBay', '', '2026-12-23T11:00:00Z', 40, 'E-9')];
  const parSite = (L) => { const S2 = { vendu: { lignes: L, manque: [], nonComptees: [] } }, val = (id, p, sel) => A.valeurChiffre(id, { id, p: sem }, S2, sel, regC, NOW), R = A.parCompteEtSite({ lignes: L, valeur: val, periodes: ['semaine'] });
    return { lignes: R.semaine.map((r) => [r.nom, r.v, r.n]), cases: A.ventesParSite({ cases: ['vinted', 'ebay'], semaine: R.semaine }).map((x) => x.n) }; };
  const ps0 = parSite(LG0), psV = parSite([...LG0, lig('Vinted', '', '2025-11-02T10:00:00Z', 50, 'imp1')]), psN = parSite([...LG0, lig('Vinted', '', '2026-12-24T10:00:00Z', 15, 'imp2')]);
  dit(JSON.stringify(ps0.cases) === '[2,1]' && JSON.stringify(psV.cases) === '[2,1]' && psV.lignes.length === 3 && JSON.stringify(psN.cases) === '[3,1]' && psN.lignes.some((r) => r[1] === 15 && r[2] === 1) && !psN.lignes.some((r) => r[1] === 65),
    'K4 Aujourd’hui « Par site » : une vente importée ne compte que pour elle (2 ventes Vinted restent 2 ; une importée de la semaine fait 3, sa ligne à 15 €)', { ps0, psV, psN });
  // K5 · « En ligne » : un compte dont les annonces n'ont pas pu être lues ⇒ un minimum, le compte nommé ; rien de lu ⇒ « — ».
  const enl = (live) => A.valeurChiffre('enligne', { id: 'enligne' }, { live: { sitesRelies: { leboncoin: false, ebay: false, vestiaire: false }, ...live } }, null, regC, NOW);
  const e1 = enl({ online: 54, annAConfirmer: [], annPasLus: ['compte_b'] }), e0 = enl({ online: 54, annAConfirmer: [], annPasLus: [] }), e2 = enl({ online: 0, annAConfirmer: [], annPasLus: ['compte_b'] });
  dit(e1.valeur === 54 && e1.partiel === true && e1.manque.includes('compte_b') && e0.valeur === 54 && !e0.partiel && e2.valeur == null, 'K5 « En ligne » : un compte pas lu ⇒ « au moins » et son nom ; tout pas lu ⇒ « — »', [e1, e0, e2]);
  // K6 · « Disponible » : un porte-monnaie lu sur deux ⇒ « au moins », jamais présenté complet.
  const dp = (live) => A.valeurChiffre('dispo', { id: 'dispo' }, { live }, null, regC, NOW);
  const d1 = dp({ walletDispo: 6.78, walletComptes: 1, walletSur: 2 }), d2 = dp({ walletDispo: 6.78, walletComptes: 2, walletSur: 2 }), d3 = dp({ walletDispo: 0, walletComptes: 1, walletSur: 2 });
  dit(d1.valeur === 6.78 && d1.partiel === true && d2.valeur === 6.78 && !d2.partiel && d3.valeur == null, 'K6 « Disponible » : un porte-monnaie sur deux ⇒ « au moins » ; 0 € sur un sur deux ⇒ « — »', [d1, d2, d3]);
  // ── LE CÔTÉ (28 déc., Julien : « un côté Vinted, un côté eBay, un côté les deux ») : les MÊMES lignes, gardées par plateforme.
  { const CO = A.CO, VD = A.Q.listeVendu(VF.lignes, { de, a }), RD = A.Q.listeRecu(D, '2026-12', { maintenant: NOW }), RA = A.Q.listeRecu(D, '2026', { maintenant: NOW });
    const s = (L) => A.Q.sommeC(L), sv = (c) => s(CO.duCote(VD, c)), sr = (c) => s(CO.duCote(RD, c)), sa = (c) => s(CO.duCote(RA, c));
    // compté à la main : Vendu de décembre = Vinted 40 + 62,50 + 21,35 + 12,40, eBay 45 (reçu, frais retirés) ; Reçu = Vinted 62,50 + 21,35 + 80, eBay 45.
    dit(sv('vinted') === 4000 + 6250 + 2135 + 1240 && sv('ebay') === 4500 && sv('vinted') + sv('ebay') === s(VD) && s(CO.duCote(VD, 'tous')) === MAIN.vendu, 'C1 côté · Vendu : Vinted 136,25 €, eBay 45 €, Vinted + eBay = Les deux (181,25 €)', [sv('vinted'), sv('ebay'), s(VD)]);
    dit(sr('vinted') === 6250 + 2135 + 8000 && sr('ebay') === 4500 && sr('vinted') + sr('ebay') === MAIN.recu, 'C2 côté · Reçu du mois : Vinted 163,85 €, eBay 45 €, Vinted + eBay = Les deux', [sr('vinted'), sr('ebay')]);
    dit(sa('vinted') + sa('ebay') === c(an.ca) && sa('ebay') === 5000, 'C3 côté · Reçu de l’année : Vinted + eBay = l’année (eBay au prix de vente, la base déclarée)', [sa('vinted'), sa('ebay'), c(an.ca)]);
    const pj = (cote) => A.Q.parJour(CO.duCote(VD, cote), CO.duCote(RD, cote), '2026-12', NOW), PV = pj('vinted'), PE = pj('ebay'), PT = pj('tous');
    dit(PT.every((x, k) => x.v === PV[k].v + PE[k].v && x.r === PV[k].r + PE[k].r) && PE[14].v === 4500, 'C4 côté · chaque barre : Vinted + eBay = Les deux, jour par jour', PE[14]);
    const nV = CO.duCote(VD, 'vinted').length, nE = CO.duCote(VD, 'ebay').length;
    dit(nV === 4 && nE === 1 && nV + nE === VD.length, 'C5 côté · le nombre de ventes : 4 + 1 = 5', [nV, nE]);
    const R = { parSite: [{ site: 'Vinted', n: 4, nCout: 3, net: 61.2, ca: 136.25 }, { site: 'eBay', n: 1, nCout: 0, net: null, ca: 45 }] }, bV = CO.beneficeDuCote(R, 'vinted'), bE = CO.beneficeDuCote(R, 'ebay');
    dit(bV.net === 61.2 && bV.nCout === 3 && bE.net === null && bE.n === 1 && CO.beneficeDuCote(R, 'tous') === null, 'C6 côté · le bénéfice : SA rangée de « Par site » ; aucun prix connu ⇒ « — », jamais 0', [bV, bE]);
    dit(CO.choixCotes(new Set(['Vinted'])) === null && CO.choixCotes(new Set(['Vinted', 'eBay'])).autres === false && CO.choixCotes(new Set(['Vinted', 'eBay', 'Leboncoin'])).autres === true && CO.coteValide('x') === 'tous', 'C7 côté · offert seulement à qui vend sur les deux ; « Tous les sites » quand Leboncoin ou Vestiaire comptent aussi');
    // (31 déc.) eBay RELIÉ sans aucune vente : son côté existe, à 0 € lu — jamais les totaux de Vinted à la place.
    dit(CO.choixCotes(new Set(['Vinted']), { ebay: true }) !== null && CO.choixCotes(new Set(['Vinted']), { ebay: false }) === null && CO.duCote([{ site: 'Vinted', c: 5 }], 'ebay').length === 0
      && CO.beneficeDuCote({ parSite: [] }, 'ebay', { aucune: true }).net === 0 && CO.beneficeDuCote({ parSite: [] }, 'ebay').net === null, 'C7b côté · eBay relié, 0 vente ⇒ son côté à 0 € ; pas su reste « — »');
    dit(CO.duCote(null, 'ebay') === null && CO.duCote(undefined, 'vinted') === undefined, 'C8 côté · pas lu reste pas lu (jamais une liste vide)'); }
}
(async () => {
  const livre = fs.readFileSync(SORTIE, 'utf8'), ext = (t) => new Function('Date', t + ';return __vrmGestionRegles;')(HORLOGE);
  if (process.argv.includes('--mutation')) {
    let tus = 0; for (const [nom, m] of Object.entries(MUT)) { ko = 0; muet = true; let pris = true; try { const A = await charger(m); await controles(A, A.X); } catch (e) { if (/sans prise/.test(String(e.message))) pris = false; else ko++; } muet = false; console.log(`  ${pris && ko ? '✅' : '❌'} mutation « ${nom} » : ${pris ? ko + ' rouge(s)' : 'sans prise'}`); if (!pris || !ko) tus++; }
    process.exit(tus ? 1 : 0);
  }
  const A = await charger(null); await controles(A, ext(livre));
  // Les écrans : une seule somme du porte-monnaie, le widget au montant lu, plus de carte de chaleur.
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''), lireApp = () => sansCom(require('./_source-app.cjs').sourceAppCode(RACINE));
  const lire = (f) => /^src\/App\.jsx$/.test(f) ? lireApp() : sansCom(fs.readFileSync(path.join(RACINE, f), 'utf8')), app = lireApp(); // (28 déc., decoupe) App.jsx découpé : son texte entier, morceaux recollés
  dit(/pmLu=resumePorteMonnaie\(/.test(app) && /walletAttente:pmLu\?/.test(app) && /setWidgetBase\(\{enAttente:pmLu/.test(app) && !/base0\.enAttente = /.test(app), 'la coque et le widget : le porte-monnaie lu, une seule somme');
  dit(/resumePorteMonnaie\(pc,/.test(lire('src/ecrans/Comptabilite.jsx')), 'Aujourd’hui : la même somme');
  // (28 déc., constats app-chiffres.json) Ce qui vit dans la coque, la route du widget et l'écran « Argent à venir ».
  { const co = lire('src/ecrans/Compta.jsx'), v4 = lire('src/natif/ecrans/ArgentV4.jsx');
    dit(/const vendu = ebayKO \? null : duCote\(venduT, cote\), recu = ebayKO \|\| \(recuT && !versLus && cote !== 'ebay'\) \? null : duCote\(recuT, cote\)/.test(co) && /V\.jours = parJour\(vendu, recu, V\.cle(?:, Date\.now\(\), S\.vendu && S\.vendu\.luAt)?\)/.test(co) && /ecrireLocal\(CLE_COTE, x\)/.test(co), 'C9 Argent : carrés, listes et barres d’un côté viennent des MÊMES lignes filtrées ; le choix est retenu sur l’appareil');
    dit(/\{unCote \? <BlocCote /.test(v4) && /data-arg-cote-choix/.test(v4), 'C10 Argent : sur un seul côté, rien qui mêle les sites (Par site, Ce qui sort, À venir, autres graphiques) ; le choix Vinted · eBay · Les deux en tête'); }
  dit(/annPasLus:annKO\.map\(/.test(app), 'K5 la coque publie les comptes aux annonces pas lues (`annPasLus`) avec « en ligne »');
  { const r = /const relireVentesCompte = async[\s\S]*?\n {4}\};/.exec(app); dit(!!r && /setAnnoncesTick\(/.test(r[0]), 'K7 une vente relue sur un compte relance le calcul de la coque : « Finalisé », le CA par compte et les vendues suivent « Vendu »'); }
  { const w = lire('api/widget.js'); dit(/photoVieille = Date\.now\(\) - atPhoto > 864e5/.test(w) && /moneyAuMoins: [^\n]*\|\| photoVieille/.test(w) && /Date\.parse\(s\.receivedAt \|\| ''\) > atPhoto/.test(w), 'K8 widget : la photo de plus de 24 h dit « au moins », les ventes reçues par e-mail après elle s’ajoutent'); }
  { const av = lire('src/App.jsx'), ec = lire('src/ArgentAVenirEcran.jsx'); dit(/partiel: L\.walletSur > L\.walletComptes/.test(av) && /porteMonnaie\.partiel/.test(ec), 'K6 « Argent à venir » : un porte-monnaie lu sur deux y est dit (« au moins », n comptes sur m)'); }
  // L'Année et Déclarer disent « au moins » par LE MÊME verdict : un mois sans vente n'est pas un manque.
  dit(/const partiel = CA && CA\.ca > 0 \? CA\.partiel :/.test(lire('src/ecrans/Compta.jsx')), 'l’Année d’Argent est « au moins » comme Déclarer (caAnnee.partiel)');
  // (31 déc., lancement) `ge-cg` est aussi le préfixe des tuiles « Tous tes comptes » (stats-simples) : on juge la GRILLE en cases
  //    elle-même (54 colonnes, carrés `.ge-cg i`, `m.calendrier`, `ge-he`) — vraie sur le panneau d'avant 93d0fdd594, fausse aujourd'hui.
  for (const [f, re] of [['src/graphes/pieces.jsx', /export function (Grille|Calendrier|Mosaique)\b/], ['src/graphes/Graphes.jsx', /<(Grille|Calendrier|Mosaique)\b/], ['vinted-sync-extension/vrm-gestion.js', /\.ge-cg(?:\s+i)?\s*\{[^}]*(?:repeat\(54|aspect-ratio)|\bge-he\b|m\.calendrier\b/], ['src/ebay/stats/StatsEbay.jsx', /ebst-ch-case/]]) dit(!re.test(lire(f)), `plus de cases plus ou moins foncées : ${f}`);
  // ── (28 déc., Julien sur la Comptabilité : « ces chiffres-là ne sont pas bons ») ──
  { const co = lire('src/ecrans/Compta.jsx'), dg = lire('src/natif/ecrans/DeclarerGuide.jsx');
    const boucle = (/for \(const \[site, v\] of par\) \{[\s\S]*?manque\.push\(/.exec(co) || [''])[0];
    dit(/if \(site === 'Vinted'\) continue;/.test(boucle) && !/my_orders\/sold/.test(boucle) && !/q4\.aDater|q4\.moisConnu|data-dg-sans-mois/.test(dg),
      'D1 Comptabilité : plus de carte « ventes sans date de versement » (ni rangée Vinted à dater, ni carrés « Mois connu / À dater ») — l’extension lit la date');
    dit(/const enLectureV = ad && est && Number\(est\.n\) > 0 \? Number\(est\.n\) : ad && !est && adVinted > 0 \? adVinted : 0;/.test(co) && /tr\('dg\.e1\.enLecture'/.test(co) && /'data-dg-en-lecture': String\(D\.estime\.n\)/.test(dg),
      'D2 le manque reste NOMMÉ sous le montant (« N ventes reçues, date en lecture »), sans geste, jamais additionné — et (29 déc.) sans estimation publiée, toutes les ventes Vinted à dater restent nommées (jamais tues)');
    dit(/lecture: Number\(AD\[ym\]\) > 0 \? Number\(AD\[ym\]\) : 0/.test(co) && /g\.m\.lecture > 0 \? tr\('dg\.t\.enLecture'/.test(dg),
      'D3 un mois qui attend des dates dit combien de ses ventes sont en lecture (jamais un petit montant présenté complet)');
    dit(!/data-dg-prix|T\.onPrix|dg\.t\.prix/.test(dg), 'D4 plus de bouton « k / n prix connus » qui réclame des prix d’achat (§2.10) ; le bénéfice garde « k / n »');
    dit(/achatsFenetre\(pubAchats, d, Date\.now\(\) \+ 60000\)/.test(co) && /new Date\(new Date\(\)\.getFullYear\(\), 0, 1\)/.test(co) && /achatsAn, reste:/.test(co)
      && /const AA = T\.achatsAn/.test(dg) && !/\[tr\('dg\.t\.achats'\), R\.achats/.test(dg), 'D5 « Achats {an} » = ce qu’il a PAYÉ cette année (la publication des achats, tous comptes et sites), et non plus le coût des seules ventes reliées');
    // D6 la règle qui le compte (src/achats/statsAchats.js), sur un jeu INVENTÉ compté à la main : deux sites, deux comptes, un annulé, un sans prix.
    const { achatsFenetre } = await import(path.join(RACINE, 'src/achats/statsAchats.js'));
    const t0 = Date.parse('2026-01-01T00:00:00'), L = [[t0 + 5 * J, 'vinted', 'a', 2500, 'EUR', '', 0], [t0 + 40 * J, 'vinted', 'b', 1200, 'EUR', '', 0], [t0 + 90 * J, 'leboncoin', 'c', 3000, 'EUR', '', 0],
      [t0 + 100 * J, 'vinted', 'a', 900, 'EUR', '', 1], [t0 + 120 * J, 'vinted', 'b', null, 'EUR', '', 0], [t0 - 3 * J, 'vinted', 'a', 7000, 'EUR', '', 0]];
    const X = achatsFenetre({ v: 1, owner: 'o', depuis: t0 - 400 * J, L }, t0, NOW);
    dit(X && Math.round(X.total * 100) === 2500 + 1200 + 3000 && X.n === 4 && X.sansPrix === 1, 'D6 achats de l’année : 67 € sur 4 achats (un annulé écarté, l’an d’avant hors fenêtre, 1 sans prix NOMMÉ)', X); }
  console.log(ko ? `\n❌ ${ko} rouge(s)` : '\n✅ vendu, reçu, en attente, disponible : un seul nombre partout'); process.exit(ko ? 1 : 0);
})();
