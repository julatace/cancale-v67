#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  MÊME CHIFFRE DANS L'EXTENSION QUE SUR vrm.center (26 déc., ro-gestion)
//  Une base INVENTÉE de ventes Vinted (et eBay) brutes. D'un côté l'APP : ses règles, prises dans le vrai src/App.jsx
//  (`ventesDeclarables`, `caDeclarableParMois`, `montantPeriodeUrssaf`, `beneficePeriode`, `caAnnee`, l'export). De l'autre le PANNEAU :
//  la ligne `vrm_gestion` fabriquée par src/gestionExt/publication.js, passée par du JSON comme en base, lue par le fichier LIVRÉ
//  vinted-sync-extension/vrm-gestion-regles.js. Les deux rendent le même centime : à déclarer, cotisations, chaque mois, l'année, le reste,
//  les seuils, l'export octet pour octet. Puis les gestes : « J'ai déclaré », annuler, le statut — repris une seule fois par l'app.
//  `--mutation` : chaque règle affaiblie doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { fabriquer, reglesApp, SORTIE, RACINE } = require('./gestion-extension.cjs');
const esbuild = require('esbuild');
const NOW = Date.parse('2026-12-26T18:00:00+01:00'), J = 86400000;
// (1er janv.) Le jeu et les réponses comptées à la main sont ceux du 26 décembre 2026 : l'horloge du banc aussi. « L'année » lue sur la vraie
// horloge devenait 2027 au nouvel an, et l'audit comparait deux années.
{ const V = Date; globalThis.Date = class extends V { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } }; }
let ko = 0; const dit = (ok, t, d) => { if (!ok) ko++; console.log(`  ${ok ? '✅' : '❌'} ${t}${ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 300)}`); };
const DateNow = class extends Date { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const app = async () => {
  const R = reglesApp(['ventesFaites', 'ventesDeclarables', 'caDeclarableParMois', 'caLigne', 'ajouterVenteBenefice', 'jourBeneficeEnTableau', 'beneficeVide', 'montantCommandeLu', 'classifyOrderStatus', 'beneficeDe', 'beneficeDuMoisPub', 'montantPeriodeUrssaf', 'nextUrssafDeadline', 'aPayerUrssaf', 'tauxUrssaf', 'ymDeTs', 'moisPeriodeUrssaf', 'moisDeclare']);
  const e = `export * from 'app-regles'; export { joursBenefice } from './src/ventesJours.js'; export { caAnnee, jaugeSeuils, cotisationsAnnee } from './src/microEntreprise.js'; export { aDaterParAnnee, repartirADater, anneeVersee } from './src/aDaterAnnee.js'; export { livreDesRecettes } from './src/registres.js'; export { donneesExportComptable, csvImportComptable } from './src/exportComptable.js'; export { publicationMois, statsPubliees } from './src/gestionExt/publication.js'; export * as K from './src/graphes/calculs.js'; export { beneficeReleve } from './src/vraiBenefice.js'; export { gestesARependre, ligneAvecGeste, superposerDeltas } from './src/gestionExt/deltas.js'; export { dac7ParPlateforme } from './src/seuilsAnnee.js';`;
  const r = await esbuild.build({ stdin: { contents: e, resolveDir: RACINE, loader: 'js' }, bundle: true, write: false, format: 'cjs', define: { localStorage: 'undefined' }, plugins: [{ name: 'a', setup(b) { b.onResolve({ filter: /^app-regles$/ }, () => ({ path: 'a', namespace: 'a' })); b.onLoad({ filter: /.*/, namespace: 'a' }, () => ({ contents: R.texte, resolveDir: path.join(RACINE, 'src'), loader: 'jsx' })); } }] });
  const m = { exports: {} }; new Function('module', 'exports', 'require', 'Date', r.outputFiles[0].text)(m, m.exports, require, DateNow); return m.exports;   // (1er janv. 2027) l'app à la MÊME heure que le panneau : sinon « l'année » devient 2027
};
const panneau = (t) => new Function('Date', t + ';return __vrmGestionRegles;')(DateNow);

function ventes() {   // brutes, comme lues chez Vinted et eBay
  let g = 7; const R = () => { g = (g * 16807) % 2147483647; return g / 2147483647; }, V = [], vers = {}, fiches = {}, E = [];
  for (let k = 0, t = Date.parse('2025-02-03T10:00:00Z'); t < NOW - J; t += J * (0.6 + R() * 2.4), k++) {
    const tx = 91000000000 + k, prix = Math.round((9 + R() * 120) * 100) / 100, annule = R() < 0.05, sansDate = !annule && R() < 0.03, fin = t + (3 + Math.floor(R() * 8)) * J;
    if (R() < 0.12) { E.push({ orderId: 'E-' + k, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, creationDate: new Date(t).toISOString(), pricingSummary: { total: { value: String(prix), currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: String(prix), currency: 'EUR' } }, totalMarketplaceFee: { value: (prix * 0.08).toFixed(2), currency: 'EUR' }, lineItems: [{ title: 'Article ' + k }] }); continue; }
    V.push({ transaction_id: tx, title: 'Article ' + k, date: new Date(t).toISOString(), price: { amount: String(prix), currency_code: 'EUR' }, status: annule ? 'Commande annulée' : fin < NOW ? 'Commande finalisée' : 'Commande en cours', transaction_user_status: annule ? 'failed' : fin < NOW ? 'completed' : 'waiting', _acc: { login: k % 3 ? 'boutique_a' : 'boutique_b', vinted_user_id: k % 3 ? 1 : 2 } });
    if (!annule && !sansDate && fin < NOW) vers[tx] = new Date(fin).toISOString();
    fiches[tx] = { num: String(100 + k), achat: R() < 0.2 ? null : Math.round(prix * (0.2 + R() * 0.5) * 100) / 100, frais: R() < 0.1 ? 2.5 : 0 };
  }
  return { V, vers, fiches, E };
}
async function jouer(texte, { regime = 'micro', rythme = 'mensuel', tordre = null } = {}) {
  const A = await app(), G = panneau(texte), B = ventes(), r2 = (x) => Math.round(x * 100) / 100, reg = {};
  const lire = (declare) => A.ventesDeclarables({ vinted: B.V, ebay: B.E, lbc: [], vestiaire: [], versements: B.vers, declare, masquee: () => false, exclu: () => false });
  // il a déclaré jusqu'en octobre, dans l'app
  { const d0 = lire({}); for (const m of Object.values(A.caDeclarableParMois(d0.lignes))) if (m.ym < '2026-11') { const L = d0.lignes.filter((l) => l.ym === m.ym); reg[m.ym] = { ids: L.map((l) => l.id), n: L.length, ca: r2(m.ca), montant: null, regle: 'versement', at: NOW - 40 * J }; } }
  const D = lire(reg), vinted = (x) => 'vinted:' + x.transaction_id;
  const mois = Object.values(A.caDeclarableParMois(D.lignes)).map((m) => ({ ym: m.ym, n: m.n, ca: r2(m.ca), par: Object.fromEntries(Object.entries(m.par).map(([k, v]) => [k, { n: v.n, ca: r2(v.ca) }])), declare: reg[m.ym] || null })).sort((a, b) => (a.ym < b.ym ? 1 : -1));
  const parMois = {}; for (const l of D.aDater) { const t = Date.parse(l.dateVente || ''); if (t) parMois[A.ymDeTs(t)] = (parMois[A.ymDeTs(t)] || 0) + 1; }
  const ligne = { mois, aDater: { n: D.aDater.length, ca: r2(D.aDater.reduce((t, l) => t + A.caLigne(l), 0)), par: {}, parMois, annees: A.aDaterParAnnee(D.aDater).annees, ...A.repartirADater(D.aDater, { maintenant: NOW }) }, sources: { Vinted: 'lu', eBay: 'lu', Leboncoin: 'lu', Vestiaire: 'lu' }, nonComptees: { n: 0, par: {} }, at: NOW - 60000 };
  const autres = D.lignes.filter((l) => l.plateforme === 'eBay').map((l) => ({ id: l.id, plateforme: 'eBay', ts: l.ts, tsVers: l.ts, eur: l.eur, achat: null, frais: 0, compte: '' }));
  const jb = A.joursBenefice({ vinted: B.V, autres, autresEnCours: [], horsTotaux: () => false, statut: (o) => A.classifyOrderStatus(o.status), montant: A.montantCommandeLu, achat: (o) => B.fiches[o.transaction_id].achat, frais: (o) => B.fiches[o.transaction_id].frais, versement: (o) => B.vers[o.transaction_id] || '', anneeDe: (l) => A.anneeVersee(l, { maintenant: NOW }), compte: (o) => o._acc.login, ajouter: A.ajouterVenteBenefice, vide: A.beneficeVide, enTableau: A.jourBeneficeEnTableau, maintenant: NOW });
  const releve = B.V.filter((o) => A.classifyOrderStatus(o.status) === 'completed').map((o) => { const f = B.fiches[o.transaction_id]; return ['Vinted', o._acc.login, String(o.transaction_id), Date.parse(o.date), A.montantCommandeLu(o), f.achat, f.frais, o.title, f.num, B.vers[o.transaction_id] || '']; }).concat(autres.map((x) => ['eBay', '', x.id, x.ts, x.eur, null, 0, '', '', new Date(x.ts).toISOString()]));
  const compta = { depenses: [{ date: '2026-04-02', libelle: 'Cartons', montant: 41.3 }], packs: [], fixes: [], abonnements: [{ id: 'a', libelle: 'VRM', montant: 19.99, periode: 'mois', debut: '2026-05-02', fin: '' }] };
  const main = { vinted_urssaf_mois: ligne, vrm_benefice_jours: { v: 4, ...jb, at: NOW }, vrm_urssaf_declare: reg, vrm_compta: compta, ...(regime ? { vinted_regime: regime } : {}), vinted_urssaf_freq: rythme };
  const pub = { v: 1, at: NOW, pays: 'FR', pc: { types: {}, typesVinted: {} }, fe: null, m: A.publicationMois({ lignes: D.lignes, releve, compteDe: (l) => (l.o && l.o._acc ? l.o._acc.login : ''), depuis: '2025-01' }) };
  const base = JSON.parse(JSON.stringify({ main, pub })); if (tordre) tordre(base);
  return { A, G, B, D, reg, ligne, main, base, releve, compta, r2, vinted };
}
const c = (x) => (x == null ? null : Math.round(x * 100));
async function controles(texte, tordre) {
  for (const [regime, rythme] of [['micro', 'mensuel'], ['micro', 'trimestriel'], [null, 'mensuel'], ['particulier', 'mensuel']]) {
    const X = await jouer(texte, { regime, rythme, tordre }), { A, G, ligne, main, base, D, releve, compta } = X, now = new Date(NOW);
    A.poserDonnees(main);
    const M = G.modeleCompta({ ...base, maintenant: NOW }), nom = `${regime || 'sans statut'} · ${rythme}`;
    if (regime === 'micro') {
      const due = A.nextUrssafDeadline(rythme, now), yms = A.moisPeriodeUrssaf(due).filter((ym) => !A.moisDeclare(X.reg, ym)), att = A.montantPeriodeUrssaf(due, { ...ligne, mois: ligne.mois.filter((m) => !X.reg[m.ym]) }, A.tauxUrssaf);
      dit(yms.length > 0 && c(M.prevision.ca) === c(att.ca) && c(M.prevision.apayer) === c(att.apayer) && att.ca > 0, `${nom} : à déclarer ${att.ca} €, cotisations ${att.apayer} €`, [M.prevision.ca, att.ca, M.prevision.apayer, att.apayer]);
    } else dit(M.prevision.etat === (regime ? 'horsMicro' : 'statut') && M.mois.every((m) => m.cotis == null), `${nom} : aucune cotisation inventée`, M.prevision.etat);
    const an = A.caAnnee(ligne, 2026), an0 = A.caAnnee(ligne, 2025); dit(c(M.total.ca) === c(an.ca) && c(M.totalAvant.ca) === c(an0.ca), `${nom} : l'année ${an.ca} €, l'année d'avant ${an0.ca} €`);
    dit(M.mois.every((m) => m.futur || m.ca == null || c(m.ca) === c((ligne.mois.find((x) => x.ym === m.ym) || { ca: 0 }).ca)), `${nom} : les douze mois`);
    const Ba = A.beneficeDe({ pub: main.vrm_benefice_jours, compta, ligneUrssaf: ligne, regime }, 'annee'), net = Ba.netFinal != null ? Ba.netFinal : Ba.netConnu, k = M.cascade;
    // (27 déc.) UNE base : le reçu du « reste » est celui de l'année ; un prix d'achat manquant ⇒ pas de reste (jamais retiré comme une dépense), le bénéfice connu à côté.
    const cot = regime === 'micro' ? A.cotisationsAnnee({ ligne, annee: 2026, taux: A.tauxUrssaf, payer: A.aPayerUrssaf }) : null;
    dit(net != null && c(k.recu) === c(an.ca) && k.n === an.n && k.n === Ba.n && k.connus === Ba.nCout && k.reste === null && !k.complet && c(k.sur.v) === c(net), `${nom} : reçu ${k.recu} € (${k.n} ventes), reste pas encore calculable, bénéfice connu ${net} € sur ${Ba.nCout}`, [k, net, an]);
    if (cot) dit(c(cot.base) === c(an.ca) && c(k.cotisations) === c(cot.total) && c(M.cotis.total) === c(cot.total), `${nom} : cotisations ${cot.total} € sur la même base`, [cot.base, an.ca]);
    if (regime === 'micro') { const s = A.jaugeSeuils({ ligne, now, activite: 'vente', debut: null }); dit(M.seuils.plafond.pct === s.plafond.pct && M.seuils.tva.pct === s.tva.pct, `${nom} : plafond ${s.plafond.pct} %, TVA ${s.tva.pct} %`); } else dit(M.seuils === null, `${nom} : pas de plafond micro hors micro`);
    const d7 = A.dac7ParPlateforme({ ligne, annee: 2026 }).plateformes.find((p) => p.plateforme === 'Vinted'), e7 = M.dac7.L.find((p) => p.plateforme === 'Vinted'); dit(d7.n === e7.n && d7.centimes === e7.centimes, `${nom} : DAC7 ${d7.n} ventes`);
    if (rythme !== 'mensuel') continue;
    for (const ym of ['2026-11', '2026-03', '2025-06']) {
      const m = G.modeleMois({ ...base, ym, maintenant: NOW }), L = D.lignes.filter((l) => l.ym === ym), ca = c(L.reduce((t, l) => t + A.caLigne(l), 0) ), b = A.beneficeDuMoisPub({ pub: main.vrm_benefice_jours, compta, ligneUrssaf: ligne, regime }, ym), nb = b.netFinal != null ? b.netFinal : b.netConnu;
      dit(m.ventes && m.ventes.length === L.length && c(m.somme) === ca && c(m.ca) === ca && m.coherent && c(m.cascade && (m.cascade.complet ? m.cascade.reste : m.cascade.sur && m.cascade.sur.v)) === c(nb), `${nom} : ${ym}, ${L.length} ventes, ${ca / 100} €, reste ${nb} €`, [m.somme, ca / 100, m.cascade && m.cascade.reste, nb]);
    }
    if (regime !== 'micro') continue;
    const parId = new Map(releve.map((l) => [l[0] === 'Vinted' ? 'vinted:' + l[2] : String(l[2]), l]));
    for (const periode of ['2026-11', '2026']) {
      const livre = A.livreDesRecettes({ decl: { ...D, aDater: [], ecartees: [] }, periode, numDe: (id) => (parId.get(id) || [])[8] || '', compteDe: (id) => { const l = D.lignes.find((x) => x.id === id); return (l && l.o && l.o._acc && l.o._acc.login) || (parId.get(id) || [])[1] || ''; } });
      const att = A.csvImportComptable(A.donneesExportComptable({ periode, recettes: livre, ligne, regime, taux: A.tauxUrssaf(), montantPeriode: A.montantPeriodeUrssaf, aPayer: A.aPayerUrssaf, maintenant: NOW, compta, releve })), x = G.exporter({ ...base, periode, maintenant: NOW });
      const tri = (t) => t.split('\r\n').sort().join('\n'); dit(!!x && tri(x.csv) === tri(att) && x.n > 5, `export ${periode} : ${x && x.n} lignes, le même fichier que l'app`, x && [x.csv.split('\r\n')[1], att.split('\r\n')[1]]);
    }
    // LES STATISTIQUES : le vendu de l'app (`ventesFaites`), publié serré, relu par le panneau.
    const VF = A.ventesFaites({ vinted: X.B.V, ebay: X.B.E, lbc: [], vestiaire: [], cachee: () => false, versements: X.B.vers }).lignes, s = JSON.parse(JSON.stringify(A.statsPubliees({ L: VF.map((l) => { const f = X.B.fiches[l.tx] || {}; return { ...l, marque: 'M' + (Number(f.num) % 4 || 0), achat: f.achat ?? null, frais: f.frais ?? null, enLigne: l.ts - 6 * J }; }), top: releve.map((r) => [r[3], Math.round(r[4] * 100), r[7], r[8], null, r[0]]) })));
    for (const P of [{ type: 'annee', annee: 2026 }, { type: 'mois', annee: 2026, mois: 9 }, { type: 'tout' }]) { const b = A.K.bornesG(P, VF, NOW), att = A.K.somme(A.K.dansG(VF, b)), x = G.modeleStats({ s, P, main: base.main, pub: base.pub, maintenant: NOW }), ch = A.K.chaleur(A.K.dansG(VF, b)); dit(att.n > 5 && x.n === att.n && x.c === att.c && x.prix.moyen === A.K.prixClasses(A.K.dansG(VF, b)).moyen && JSON.stringify(x.heures.C) === JSON.stringify(Array.from({ length: 8 }, (_, k) => ch.grille.reduce((t, l) => t + l[k], 0))), `statistiques ${P.type} : ${att.n} ventes, ${att.c / 100} €, mêmes jours et heures`, [x.n, att.n, x.c, att.c]);
      if (P.type === 'mois') { const b1 = A.beneficeDuMoisPub({ pub: main.vrm_benefice_jours, compta, ligneUrssaf: ligne, regime }, '2026-10'), v = b1.netFinal != null ? b1.netFinal : b1.netConnu; dit(x.benefice.length === 1 && c(x.benefice[0].v) === c(v), `  bénéfice d'octobre : ${v} €, celui d'Argent`, x.benefice); } }
    // LES GESTES
    const pas = G.noterDeclares({ ...base, mois: ['2026-12'], maintenant: NOW }); dit(!pas.ok && pas.code === 'pas-fini', 'décembre pas fini : rien ne se note', pas);
    const ko1 = G.noterDeclares({ main: { ...base.main, vinted_urssaf_mois: { ...base.main.vinted_urssaf_mois, sources: { Vinted: 'lu', eBay: 'pasSu' } } }, pub: base.pub, mois: ['2026-11'], maintenant: NOW }); dit(!ko1.ok && ko1.code === 'incomplet', 'un site pas lu : rien ne se note');
    const vieux = G.noterDeclares({ main: { ...base.main, vinted_urssaf_mois: { ...base.main.vinted_urssaf_mois, at: Date.parse('2026-11-20') } }, pub: base.pub, mois: ['2026-11'], maintenant: NOW }); dit(!vieux.ok && vieux.code === 'vieux', 'chiffres d’avant la fin du mois : rien ne se note');
    const n = G.noterDeclares({ ...base, mois: ['2026-11'], maintenant: NOW }), L = D.lignes.filter((l) => l.ym === '2026-11').map((l) => l.id).sort();
    dit(n.ok && JSON.stringify(n.declare['2026-11'].ids.slice().sort()) === JSON.stringify(L) && c(n.declare['2026-11'].ca) === c(ligne.mois.find((m) => m.ym === '2026-11').ca), `« J'ai déclaré » note les ${L.length} ventes mêmes de novembre`, n);
    if (!n.ok) continue;
    const ext = A.ligneAvecGeste(null, { declare: n.declare, lu: 0, maintenant: NOW }), apres = G.modeleCompta({ ...base, ext, maintenant: NOW }); dit(apres.mois[10].declare && !M.mois[10].declare && apres.prevision.mois[0] === '2026-12', '  le panneau le montre tout de suite, la suite est décembre');
    const rep = A.gestesARependre(main, ext); dit(rep.cles.vrm_urssaf_declare['2026-11'] && rep.cles.vrm_urssaf_declare['2026-03'], '  l’app le reprend, sans perdre le reste du registre');
    const D2 = A.ventesDeclarables({ vinted: B0(X), ebay: X.B.E, versements: X.B.vers, declare: rep.cles.vrm_urssaf_declare }); dit(D2.lignes.filter((l) => l.ym === '2026-11').every((l) => l.declaree), '  et chaque vente de novembre y est « déclarée »');
    const main2 = { ...main, vrm_gestion_ext_lu: rep.at }; delete rep.cles.vrm_urssaf_declare['2026-11'];
    dit(!Object.keys(A.gestesARependre({ ...main2, vrm_urssaf_declare: rep.cles.vrm_urssaf_declare }, ext).cles).length, '  annulée ensuite dans l’app : jamais ressuscitée');
    const an2 = A.ligneAvecGeste(ext, { annuler: ['2026-11'], lu: 0, maintenant: NOW - 9 * J }); dit(!A.superposerDeltas(main, an2).vrm_urssaf_declare['2026-11'], '  « Annuler » dans le panneau, même avec une horloge en retard');
    const st = A.ligneAvecGeste(null, { reglage: { cle: 'vinted_regime', v: 'micro' }, lu: 0, maintenant: NOW }), faux = A.ligneAvecGeste(null, { reglage: { cle: 'vinted_regime', v: 'autre' }, lu: 0, maintenant: NOW }); dit(A.superposerDeltas({}, st).vinted_regime === 'micro' && !Object.keys(faux.g).length, 'le statut choisi dans le panneau ; une valeur inconnue est refusée');
  }
}
const B0 = (X) => X.B.V;
(async () => {
  const vrai = fs.readFileSync(SORTIE, 'utf8');
  if (process.argv.includes('--mutation')) {
    const log = console.log; let tus = 0;
    const M = { 'prix d’achat perdu à la publication': (b) => { for (const m of Object.values(b.pub.m)) for (const r of m.r) r[5] = null; }, 'une vente de novembre oubliée': (b) => { b.pub.m.m2026_11.d.pop(); }, 'un centime de plus en mars': (b) => { b.pub.m.m2026_03.d[0][3] += 0.01; if (b.pub.m.m2026_03.d[0][4] != null) b.pub.m.m2026_03.d[0][4] += 0.01; }, 'dépense oubliée': (b) => { b.main.vrm_compta.depenses = []; }, 'registre pas lu': (b) => { b.main.vrm_urssaf_declare = {}; }, 'dépenses pas lues': (b) => { b.main.vrm_compta = null; } };
    for (const [nom, t] of Object.entries(M)) { ko = 0; console.log = () => {}; try { await controles(vrai, t); } catch (_) { ko++; } console.log = log; log(`  ${ko ? '✅' : '❌'} mutation « ${nom} » : ${ko} contrôle(s) rouge(s)`); if (!ko) tus++; }
    process.exit(tus ? 1 : 0);
  }
  dit((await fabriquer()) === vrai, 'vrm-gestion-regles.js : la copie à jour des règles de l’app');
  await controles(vrai);
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ même chiffre dans l’extension que dans l’app'); process.exit(ko ? 1 : 0);
})();
