#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « TRÉSORERIE ET CAS PARTICULIERS » (24 déc. 2026, lot tresorerie-cas-24dec)
// ═══════════════════════════════════════════════════════════════════════════
// Exécute la VRAIE règle de src/tresorerieCas.js (points 184, 185, 187, 188, 189, 193, 200 validés par Julien le
// 24 déc. ; 190, 194, 195 retirés : VRM sert des micro-entrepreneurs) et lit l'écran src/TresorerieCas.jsx :
//   184  le bénéfice d'un compte net de SES frais fixes ; un frais pas attribué ne compte dans AUCUN compte ;
//        un bénéfice « pas su » reste « pas su » ;
//   185  une vente n'est jugée sous le prix mini que si ce prix mini était posé AVANT elle (daté) ; identité
//        transaction → annonce → fiche (jamais le titre) ;
//   187  trois lignes séparées, AUCUN total ; seules les dates écrites par le site entrent dans les 30 jours ;
//   188  les espèces du livre des recettes − SES dépôts ; plus déposé que reçu ⇒ « à vérifier », jamais un négatif ;
//        une vente au mode pas dit ⇒ « au moins » ;
//   189  le CA de la ligne PUBLIÉE (datée au versement), mois par mois ; « au moins » nommé ; le PDF se fabrique ;
//   193  la CFE = UNE dépense `cfe-AAAA` du 15 décembre, comptée par LA règle des charges de l'app (comptaChargesMois
//        exécutée depuis src/App.jsx) dans DÉCEMBRE seulement ;
//   200  le stock final vient de l'inventaire lu le 31/12 (Paris) ou de SA saisie ; variation seulement si les deux
//        sont complets.
// Et l'écran : monté dans Argent (porte 19,99 €), chaque `tr()` existe dans les cinq langues, aucune écriture hors
// de SON clic (`geste(` → `ecrire`), « article » jamais « paire », la ligne de « Quoi de neuf ».
// `--mutation=X` réaffaiblit une règle (l'audit doit rougir) ; `--prouve` les joue toutes.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const ICI = path.join(__dirname, '..');
const MUTATIONS = {
  'frais-partout': ["if (!cle) { non.push(f); continue; }", "if (!cle) { non.push(f); for (const g of lignes.values()) { g.fraisC += cents(f.eur); } continue; }"],
  'net-passu-zero': ["netApres: g.net == null ? null : eur(cents(g.net) - g.fraisC)", "netApres: eur(cents(g.net || 0) - g.fraisC)"],
  'mini-apres-juge': ["if (m.at > ts) { r.miniApres += 1; continue; }", ""],
  'mini-non-date-juge': ["if (!(m.at > 0)) { r.miniNonDate += 1; continue; }", ""],
  'p30-total': ["return { fin, lignes: { venir, urssaf, frais } };", "return { fin, total: (venir.eur || 0) + (urssaf.eur || 0) + (frais.eur || 0), lignes: { venir, urssaf, frais } };"],
  'p30-sans-date': ["if (p == null || !Number.isFinite(p)) { sansDateN += 1; sansDateC += cents(l.eur); continue; }", "if (p == null || !Number.isFinite(p)) { sansDateN += 1; sansDateC += cents(l.eur); c += cents(l.eur); n += 1; continue; }"],
  'caisse-negatif': ["enCaisse: resteC < 0 ? null : eur(resteC),", "enCaisse: eur(resteC),"],
  'caisse-sans-mode': ["if (!mode) { sansMode += 1; continue; }", "if (!mode) { continue; }"],
  'att-publie-avant': ["if (!(at >= finPeriode)) raisons.push('publieAvant');", ""],
  'cfe-deux': ["const L = Array.isArray(c.depenses) ? c.depenses.filter((x) => !(x && x.id === idCfe(y))) : [];", "const L = Array.isArray(c.depenses) ? c.depenses : [];"],
  'cfe-date': ["date: `${y}-12-15`", "date: jourLocal(maintenant)"],
  'stock-jour': ["if (jour !== `${annee}-12-31`) return { ok: false, raison: 'pasCeJour', jour };", ""],
  'stock-partiel': ["else if (fin.partiel || debut.partiel) raison = 'partiel';", ""],
};
const arg = (k) => (process.argv.find((a) => a.startsWith(k)) || '').slice(k.length);
if (process.argv.includes('--prouve')) {
  let ok = true;
  for (const k of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + k], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${k} » ⇒ ${rouge ? 'ROUGE' : 'vert (le contrôle ne la voit pas)'}`);
    if (!rouge) ok = false;
  }
  process.exit(ok ? 0 : 1);
}
const mut = arg('--mutation=');
let n = 0, ko = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}${!ok && d !== undefined ? ' — ' + d : ''}`); };
const lire = (p) => { try { return fs.readFileSync(path.join(ICI, p), 'utf8'); } catch (_) { return null; } };

let src = lire('src/tresorerieCas.js');
if (src == null) { dit(false, 'src/tresorerieCas.js existe'); console.log(`\n${n - ko}/${n}`); process.exit(1); }
if (mut) {
  const m = MUTATIONS[mut]; if (!m) { console.error('mutation inconnue', mut); process.exit(2); }
  if (!src.includes(m[0])) { console.error('ancre absente :', m[0]); process.exit(2); }
  src = src.replace(m[0], m[1]);
}
const tmp = path.join(ICI, 'src', `.audit-treso-${process.pid}.mjs`);
fs.writeFileSync(tmp, src);

// La règle des charges de l'APP (src/App.jsx), exécutée telle quelle : de `ymCompta` à la fin de `comptaChargesMois`.
function reglesCharges(extra = {}) {
  const app = lire('src/App.jsx') || '';
  const i = app.indexOf('const ymCompta = ');
  const j0 = app.indexOf('const comptaChargesMois = ', i);
  const j = app.indexOf('\n};\n', j0);
  if (i < 0 || j0 < 0 || j < 0) return null;
  const code = app.slice(i, j + 3) + '\nmodule.exports = { comptaChargesMois, comptaChargesAnnee, chargeAbonnement };';
  // (24 déc., train app 7) compta-juste-2 : chaque échéance à SON tarif — `chargeDesEcheances` vient de src/tarifsAbonnements.js.
  const ctx = { module: { exports: {} }, Date, Number, String, Math, Array, Object, ...extra };
  vm.runInNewContext(code, ctx);
  return ctx.module.exports;
}

(async () => {
  try {
    const M = await import(tmp);
    const TA = await import('file://' + path.join(ICI, 'src', 'tarifsAbonnements.js'));   // (24 déc., compta-restes) + `echeancesDe`, déplacée là
    const RC = reglesCharges({ chargeDesEcheances: TA.chargeDesEcheances, echeancesDe: TA.echeancesDe });
    dit(!!RC, 'la règle des charges de l\'app se lit dans src/App.jsx');
    const chargeAbo = (a, ym) => RC.chargeAbonnement(a, (x) => x === ym, ym);

    // ── 184 ──
    const compta = { abonnements: [{ id: 'a1', libelle: 'Vinted Pro', montant: 20, debut: '2026-01', periode: 'mois' }, { id: 'a2', libelle: 'Box', montant: 9.99, debut: '2026-01', periode: 'mois' }],
      fixes: [{ id: 'f1', libelle: 'Boutique eBay', montant: 30 }], fraisCompte: { a1: 'vinted|alice', f1: 'eBay|shop' } };
    const frais = M.fraisFixesDuMois(compta, '2026-12', chargeAbo);
    dit(frais.length === 3 && frais.find((f) => f.id === 'a1').eur === 20, '184 : les frais fixes du mois (abonnements à échéance + coûts fixes)', JSON.stringify(frais));
    const parCompte = [{ cle: 'vinted|alice', site: 'Vinted', compte: 'alice', n: 4, nCout: 4, net: 100 }, { cle: 'vinted|bob', site: 'Vinted', compte: 'bob', n: 2, nCout: 1, net: null }];
    const FC = M.fraisParCompte({ frais, affectation: compta.fraisCompte, parCompte });
    const al = FC.comptes.find((x) => x.cle === 'vinted|alice'), bo = FC.comptes.find((x) => x.cle === 'vinted|bob'), sh = FC.comptes.find((x) => x.cle === 'eBay|shop');
    dit(al && al.netApres === 80 && al.fraisEur === 20, '184 : alice 100 € − 20 € de SON abonnement = 80 €', JSON.stringify(al));
    dit(bo && bo.netApres === null && bo.fraisEur === 0, '184 : bob, bénéfice pas su ⇒ reste « — » ; le frais pas attribué ne lui est PAS retiré', JSON.stringify(bo));
    dit(sh && sh.sansVente && sh.fraisEur === 30 && sh.netApres === null, '184 : un compte sans vente garde son frais, bénéfice « — » (jamais −30 € deviné)', JSON.stringify(sh));
    dit(FC.nonReparti.n === 1 && FC.nonReparti.eur === 9.99, '184 : le frais pas attribué est NOMMÉ à part (« pas réparti »)', JSON.stringify(FC.nonReparti));
    dit(M.fraisParCompte({ frais, affectation: {}, parCompte: null }) === null, '184 : bénéfice par compte pas publié ⇒ null');
    const c2 = M.affecterFrais(compta, 'a2', 'vinted|bob');
    dit(c2.fraisCompte.a2 === 'vinted|bob' && compta.fraisCompte.a2 === undefined && M.affecterFrais(c2, 'a2', '').fraisCompte.a2 === undefined, '184 : attribuer / retirer rend une ligne nouvelle, sans toucher l\'ancienne');

    // ── 185 ──
    const T = (j) => new Date(2026, 5, j, 12).getTime();
    const ventes = [
      { plateforme: 'Vinted', tx: 't1', eur: 40, ts: T(10) },  // mini 50 posé le 1er ⇒ sous
      { plateforme: 'Vinted', tx: 't2', eur: 40, ts: T(10) },  // mini 50 posé le 20 (après) ⇒ pas jugée
      { plateforme: 'Vinted', tx: 't3', eur: 40, ts: T(10) },  // mini non daté ⇒ pas jugée
      { plateforme: 'Vinted', tx: 't4', eur: 60, ts: T(10) },  // au-dessus du mini
      { plateforme: 'Vinted', tx: 't5', eur: 40, ts: T(10) },  // transaction pas reliée
      { plateforme: 'Leboncoin', tx: 'l1', eur: 10, ts: T(10) },
    ];
    const itemDeTx = { t1: 'i1', t2: 'i2', t3: 'i3', t4: 'i4' };
    const fiches = { i1: { numero: '12', title: 'Nike Air', min: '50', minAt: new Date(2026, 5, 1).toISOString() },
      i2: { numero: '13', title: 'Nike Air', min: '50', minAt: new Date(2026, 5, 20).toISOString() },
      i3: { numero: '14', title: 'Nike Air', min: '50' },
      i4: { numero: '15', title: 'Nike Air', min: '50', minAt: new Date(2026, 5, 1).toISOString() } };
    const SM = M.ventesSousMini({ ventes, itemDeTx, fiches });
    dit(SM && SM.n === 5 && SM.jugees === 2 && SM.sous.length === 1 && SM.sous[0].numero === '12' && SM.ecartEur === 10, '185 : une seule vente sous le mini (N°12, −10 €), sur 2 jugées / 5 Vinted', JSON.stringify(SM));
    dit(SM.miniApres === 1 && SM.miniNonDate === 1 && SM.nonReliees === 1, '185 : mini posé après la vente, mini non daté, vente pas reliée : comptés à part, jamais jugés');
    dit(!SM.sous.some((x) => x.tx === 't5'), '185 : même titre « Nike Air » partout : la vente sans identité n\'emprunte le mini d\'aucune autre');
    dit(M.ventesSousMini({ ventes, itemDeTx: null, fiches }) === null, '185 : table transaction → annonce pas lue ⇒ null');

    // ── 187 ──
    const now = new Date(2026, 11, 24, 12).getTime();
    const aVenir = { lignes: [{ eur: 30, prevu: now + 5 * 864e5 }, { eur: 20, prevu: now + 40 * 864e5 }, { eur: 15, prevu: null }], partiel: false };
    const prev = { etat: 'lu', apayer: 62, partiel: true, dueDate: new Date(2027, 0, 31), label: 'décembre 2026' };
    const P = M.prevision30({ aVenir, prevision: prev, fraisMois: frais, maintenant: now });
    dit(P.lignes.venir.etat === 'lu' && P.lignes.venir.eur === 30 && P.lignes.venir.sansDate.n === 1 && P.lignes.venir.plusTard === 1, '187 : à venir = les 30 € datés dans 30 j ; 15 € sans date à part ; 20 € plus tard', JSON.stringify(P.lignes.venir));
    dit(P.lignes.urssaf.etat === 'horsFenetre', '187 : échéance URSSAF au 31 janvier ⇒ hors des 30 jours (dite, pas comptée)', JSON.stringify(P.lignes.urssaf));
    const P2 = M.prevision30({ aVenir, prevision: { ...prev, dueDate: new Date(2026, 11, 31) }, fraisMois: frais, maintenant: now });
    dit(P2.lignes.urssaf.etat === 'lu' && P2.lignes.urssaf.eur === 62 && P2.lignes.urssaf.partiel, '187 : échéance du 31 décembre ⇒ au moins 62 €', JSON.stringify(P2.lignes.urssaf));
    dit(P.lignes.frais.etat === 'lu' && P.lignes.frais.eur === 59.99, '187 : frais fixes d\'un mois 59,99 €', JSON.stringify(P.lignes.frais));
    dit(!('total' in P) && !Object.keys(P).some((k) => /total|somme/i.test(k)), '187 : AUCUN total des trois lignes');
    const P3 = M.prevision30({ aVenir: { lignes: [{ eur: 15, prevu: null }], partiel: false }, prevision: { etat: 'rythme' }, fraisMois: [], maintenant: now });
    dit(P3.lignes.venir.etat === 'passu' && P3.lignes.urssaf.etat === 'rythme' && P3.lignes.frais.etat === 'aucun', '187 : rien de daté ⇒ « — » (jamais 0 €) ; rythme pas choisi ⇒ dit ; aucun frais noté ⇒ dit', JSON.stringify(P3.lignes));
    dit(M.prevision30({ aVenir: undefined, prevision: null, fraisMois: null, maintenant: now }).lignes.venir.etat === 'encours', '187 : argent à venir pas encore lu ⇒ en cours');

    // ── 188 ──
    const decisions = { a: { choix: 'vendu-main', paiement: 'especes' }, b: { choix: 'vendu-main', paiement: 'virement' }, c: { choix: 'vendu-main' }, d: { choix: 'vendu-main', paiement: 'especes' } };
    const vm2 = [{ id: 'a', eur: 50, ts: new Date(2026, 10, 2, 12).getTime(), num: '7' }, { id: 'b', eur: 80, ts: new Date(2026, 10, 3, 12).getTime() }, { id: 'c', eur: 30, ts: new Date(2026, 10, 4, 12).getTime() }, { id: 'd', eur: 20, ts: new Date(2026, 10, 5, 12).getTime() }];
    const CE = M.caisseEspeces({ ventes: vm2, decisions, depots: [{ id: 'x', date: '2026-11-10', montant: 40 }], annee: 2026 });
    dit(CE.recu === 70 && CE.depose === 40 && CE.enCaisse === 30 && CE.recettes.length === 2, '188 : espèces 50 + 20 − dépôt 40 = 30 € en caisse (le virement n\'y entre pas)', JSON.stringify(CE));
    dit(CE.partiel && CE.sansMode === 1, '188 : une vente au mode pas dit ⇒ « au moins »');
    const CE2 = M.caisseEspeces({ ventes: vm2.slice(0, 1), decisions, depots: [{ id: 'x', date: '2026-11-10', montant: 90 }] });
    dit(CE2.aVerifier && CE2.enCaisse === null, '188 : plus déposé que reçu ⇒ « à vérifier », jamais un négatif', JSON.stringify(CE2));
    dit(M.caisseEspeces({ ventes: null, decisions, depots: [] }) === null, '188 : ventes pas lues ⇒ null');
    dit(!M.nouveauDepot({ id: 'y', date: '2099-01-01', montant: 10, maintenant: now }).ok && !M.nouveauDepot({ id: 'y', date: '2026-12-01', montant: '0', maintenant: now }).ok && M.nouveauDepot({ id: 'y', date: '2026-12-01', montant: '12,50', maintenant: now }).d.montant === 12.5,
      '188 : un dépôt à venir ou nul est refusé ; « 12,50 » ⇒ 12,5 €');
    const cd = M.ajouterDepot({}, { id: 'y', date: '2026-12-01', montant: 12.5 });
    dit(cd.especesDepots.length === 1 && M.ajouterDepot(cd, { id: 'y', date: '2026-12-01', montant: 12.5 }) === null, '188 : un dépôt rejoué n\'est compté qu\'une fois');

    // ── 189 ──
    const ligne = { mois: [{ ym: '2025-12', ca: 100 }, { ym: '2026-01', ca: 200 }, { ym: '2026-11', ca: 300 }], at: new Date(2026, 11, 2).getTime() };
    const per = M.periodeAttestation('douze', now);
    dit(per.debut === '2025-12' && per.fin === '2026-11', '189 : les 12 derniers mois COMPLETS (déc. 2025 → nov. 2026)', JSON.stringify(per));
    const A = M.attestationCa({ ligne, periode: per });
    dit(A.total === 600 && A.mois.length === 12 && !A.partiel && A.mois.find((m) => m.ym === '2026-05').eur === 0, '189 : 600 € (la ligne publiée, datée au versement), 12 mois, complet', JSON.stringify(A));
    const A2 = M.attestationCa({ ligne: { ...ligne, at: new Date(2026, 10, 20).getTime(), aDater: { n: 3 } }, periode: per });
    dit(A2.partiel && A2.raisons.includes('publieAvant') && A2.raisons.includes('aDater'), '189 : publiée avant la fin + ventes à dater ⇒ « au moins », raisons nommées', JSON.stringify(A2.raisons));
    dit(M.attestationCa({ ligne: null, periode: per }) === null, '189 : CA déclaré pas publié ⇒ null');
    const pa = M.periodeAttestation('annee', now, 2026);
    dit(pa.debut === '2026-01' && pa.fin === '2026-11' && !pa.complete, '189 : année en cours ⇒ jusqu\'au dernier mois complet');
    const fr = (await import(path.join(ICI, 'src', 'i18n', 'langues', 'fr', 'tresorerieCas.js'))).default;
    const t = (k, v = {}) => { const x = fr[k]; if (x == null) throw new Error('clé absente ' + k); const s = typeof x === 'string' ? x : (Number(v.n) === 1 ? x.one : x.other); return s.replace(/\{(\w+)\}/g, (_, a) => String(v[a] ?? '')); };
    const octets = await M.pdfAttestation(A2, { t, ident: { nom: 'Test', siret: '' }, montant: (v) => v.toFixed(2) + ' €', libelleMois: (ym) => ym, maintenant: now, PDFLib: require(path.join(ICI, 'node_modules', 'pdf-lib')) });
    dit(octets && octets.length > 800 && Buffer.from(octets.slice(0, 5)).toString() === '%PDF-', '189 : le PDF se fabrique (toutes ses clés existent en français)');

    // ── 193 ──
    const cc = M.poserCfe({ depenses: [{ id: 'd1', date: '2026-12-02', montant: 5, cat: 'Emballage' }] }, { annee: 2026, montant: '312', maintenant: now });
    const cfe = cc.depenses.find((d) => d.id === 'cfe-2026');
    dit(cfe && cfe.date === '2026-12-15' && cfe.montant === 312, '193 : la CFE = une dépense « cfe-2026 » datée du 15 décembre', JSON.stringify(cfe));
    const cc2 = M.poserCfe(cc, { annee: 2026, montant: '320', maintenant: now });
    dit(cc2.depenses.filter((d) => String(d.id).startsWith('cfe-')).length === 1 && M.cfeDe(cc2, 2026) === 320, '193 : la retaper la remplace (une seule par année)');
    dit(RC.comptaChargesMois(cc2, '2026-12').total === 325 && RC.comptaChargesMois(cc2, '2026-11').total === 0, '193 : LA règle des charges de l\'app la compte en DÉCEMBRE (320 + 5), pas en novembre', String(RC.comptaChargesMois(cc2, '2026-12').total));
    dit(M.poserCfe({}, { annee: 2026, montant: 'abc', maintenant: now }) === null && M.poserCfe({}, { annee: 2099, montant: '10', maintenant: now }) === null, '193 : montant illisible ou année future ⇒ rien écrit');

    // ── 200 ──
    const at31 = Date.parse('2026-12-31T15:00:00Z');
    const inv = { v: { c: 123456, n: 40, nPrix: 40, nSans: 0 }, at: at31, partiel: false };
    const r1 = M.stockDepuisInventaire(inv, 2026);
    dit(r1.ok && r1.valeur.c === 123456 && !r1.valeur.partiel, '200 : inventaire lu le 31/12 (Paris) ⇒ stock final retenu', JSON.stringify(r1));
    dit(M.stockDepuisInventaire({ ...inv, at: Date.parse('2026-12-24T12:00:00Z') }, 2026).raison === 'pasCeJour', '200 : inventaire lu le 24/12 ⇒ refusé (jamais présenté comme le 31)');
    let cs = M.poserStockFinal({}, 2026, r1.valeur);
    let V = M.variationStock(cs, 2026);
    dit(V.variation === null && V.raison === 'debutManque', '200 : stock 2025 absent ⇒ « — » (raison dite)');
    cs = M.poserStockFinal(cs, 2025, M.stockSaisi('1 000'));
    V = M.variationStock(cs, 2026);
    dit(V.variation === 234.56, '200 : 1 234,56 € − 1 000 € = +234,56 €', JSON.stringify(V));
    const cs2 = M.poserStockFinal(cs, 2026, { ...r1.valeur, partiel: true, nSans: 2 });
    dit(M.variationStock(cs2, 2026).variation === null && M.variationStock(cs2, 2026).raison === 'partiel', '200 : un stock final partiel ⇒ pas de variation (une différence de minimums n\'est rien)');
    dit(M.stockSaisi('abc') === null && M.stockSaisi('0').c === 0, '200 : saisie illisible refusée ; 0 € accepté (un stock vide est un vrai chiffre)');

    // ── L'écriture ──
    let ecrit = null;
    const e1 = M.ecrireCompta({ pret: () => true, lire: () => { throw new Error('ko'); }, ecrire: (v) => { ecrit = v; } }, (c) => M.poserCfe(c, { annee: 2026, montant: 10, maintenant: now }));
    dit(!e1.ok && e1.raison === 'lecture' && ecrit === null, 'écriture : une lecture ratée n\'écrit RIEN');
    const e2 = M.ecrireCompta({ pret: () => false, lire: () => ({}), ecrire: (v) => { ecrit = v; } }, (c) => c);
    dit(!e2.ok && ecrit === null, 'écriture : nuage pas arrivé ⇒ rien');
  } catch (e) { dit(false, 'la règle s\'exécute', String(e && e.stack || e).slice(0, 400)); }
  finally { try { fs.unlinkSync(tmp); } catch (_) {} }

  // ── L'écran ──
  const ecran = lire('src/TresorerieCas.jsx');
  dit(!!ecran, 'src/TresorerieCas.jsx existe');
  if (ecran) {
    const sansCom = ecran.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
    const cles = new Set([...sansCom.matchAll(/tr\('([a-zA-Z0-9_.]*[a-zA-Z0-9_])'(?!\s*\+)/g)].map((m) => m[1]));
    for (const mm of sansCom.matchAll(/'(treso\.[a-zA-Z0-9_.]*[a-zA-Z0-9_])'/g)) cles.add(mm[1]);
    const fabriquees = [...sansCom.matchAll(/tr\('([a-zA-Z0-9_.]+\.)' \+/g)].map((m) => m[1]);
    const langues = {};
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { try { langues[l] = (await import(path.join(ICI, 'src', 'i18n', 'langues', l, 'tresorerieCas.js'))).default; } catch (_) { langues[l] = null; } }
    const manque = [];
    for (const l of Object.keys(langues)) for (const k of cles) if (!langues[l] || langues[l][k] == null) manque.push(l + ':' + k);
    dit(cles.size > 60 && manque.length === 0, `écran : les ${cles.size} clés tr() existent dans les cinq langues`, manque.slice(0, 8).join(', '));
    const pref = fabriquees.filter((p) => !Object.keys(langues.fr || {}).some((k) => k.startsWith(p)));
    dit(fabriquees.length === 0, 'écran : aucune clé fabriquée (chaque clé écrite en entier)', fabriquees.join(', '));
    const cfr = Object.keys(langues.fr || {});
    dit(cfr.length && ['en', 'es', 'it', 'de'].every((l) => langues[l] && Object.keys(langues[l]).length === cfr.length), 'dictionnaires : les cinq langues ont les mêmes clés');
    dit(!Object.values(langues.fr || {}).some((v) => /\bpaires?\b/i.test(JSON.stringify(v))), 'textes : « article », jamais « paire »');
    dit(!/\bsave\(|localStorage\.setItem|withOwner\(/.test(sansCom), 'écran : aucune écriture directe (tout passe par `ecrire`)');
    const ecritures = (sansCom.match(/geste\(\(c\)/g) || []).length;
    const onclick = [...sansCom.matchAll(/const (\w+) = (?:async )?\([^)]*\) => \{[\s\S]*?geste\(\(c\)/g)].length;
    dit(ecritures >= 7 && /const geste = \(changer, ok\) => \{\s*const r = ecrire\(changer\)/.test(sansCom), `écran : ${ecritures} écritures, toutes par \`geste\` → \`ecrire\` (SON clic)`, String(onclick));
    dit(!/useEffect\([^]*?geste\(/.test(sansCom.replace(/fetchTxnItemIds[\s\S]*?\}, \[\]\);/, '')), 'écran : aucune écriture dans un effet (rien sans son clic)');
  }
  const compta = lire('src/ecrans/Compta.jsx') || '';
  const iP = compta.indexOf('function ComptaPro(');
  const iM = compta.indexOf('<TresorerieCasBranche ');
  const iSuiv = compta.indexOf('\nfunction ', iP + 10);
  dit(iP > 0 && iM > iP && (iSuiv < 0 || iM < iSuiv || compta.slice(iP, iM).indexOf('\nfunction ') < 0), 'montage : dans ComptaPro (l\'écran Argent, onglet `compta`)');
  const porte = lire('src/abonnement/comptaOffre.js') || '';
  dit(/ECRANS_COMPTA = Object\.freeze\(\[[^\]]*'compta'/.test(porte), 'porte : l\'onglet `compta` est fermé sous 19,99 € (`porteCompta`)');
  const nv = lire('src/nouveautes.js') || '', nvl = lire('src/nouveautesLangues.js') || '';
  dit(/id: 'tresorerie-cas-micro'[^\n]*cible: '\[data-tc-repli\]'/.test(nv) && /'tresorerie-cas-micro': \{/.test(nvl) && /data-tc-repli/.test(compta), 'Quoi de neuf : la ligne, ses traductions et sa cible posée dans l\'écran');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const f = lire(`src/i18n/langues/${l}.js`) || '';
    if (!/import ecran_tresorerie_cas from '\.\/\w+\/tresorerieCas\.js'/.test(f) || !/\.\.\.ecran_tresorerie_cas,/.test(f)) dit(false, `dictionnaire ${l} branché`);
  }
  console.log(`\n${n - ko}/${n} contrôles${mut ? ` (mutation ${mut})` : ''}`);
  process.exit(ko ? 1 : 0);
})();
