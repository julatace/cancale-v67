// ════════════════════════════════════════════════════════════════════════════
//  audit-ebay-lots — niveau à garder, suivis en lot, stock en lot, bénéfice par vente, section Dropshipping
//  (22 déc. 2026, chantier `dropshipping-22dec`) — node scripts/audit-ebay-lots.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// Ce qui est EXÉCUTÉ (les vrais modules, aucune base, aucun appel à eBay) :
//   N · src/ebay/protegerNiveau.js : la marge avant le seuil sur les chiffres d'eBay, le niveau prévu plus bas, les colis
//       en retard ; « pas su » ⇒ null (jamais « tout va bien ») ;
//   S · src/ebay/suivisLot.js : forme par transporteur, doublon dans le fichier, n° déjà envoyé pour une autre commande,
//       commande inconnue ou plus à expédier, liste des transporteurs pas lue ⇒ rien d'envoyable ;
//   K · src/ebay/stockLot.js : 50 annonces au MÊME titre — l'identité est le SKU exact ; SKU ambigu ⇒ rien ; quantité 0
//       sans l'option « en rupture de stock » ⇒ pas envoyée ; 60 000 lignes jugées (aucun plafond posé par VRM) ;
//   B · src/ebay/beneficeVente.js : coût ou port manquant ⇒ « — » ; autre devise mise à part ; total partiel dit ;
//   D · src/ebay/dropshipping.js : seules les ventes payées ; une carte par ligne ; retard ; adresse lue, jamais rangée ;
//       sous le plancher = SA règle ;
//   L · api/_lib/ebay-lots.js (route) : confirmation exigée avant tout appel ; 0 refusé sans l'option lue ; 4 par appel ;
//       réponse incertaine ⇒ arrêt et reste rendu ; n° de suivi déjà pris refusé ; journal illisible ⇒ refus ; « commandé »
//       deux fois = une commande ; allumer la section exige l'avertissement vu ; lecture ratée ⇒ rien d'écrit ;
//   P · la porte de plan (api/_lib/plan-regle.js `decisionEbayPlan`) : eBay à partir de 10 €, jamais au Gratuit.
// `--prouve` : chaque mutation (règle réaffaiblie) doit rendre l'audit ROUGE (CLAUDE.md §6.1).
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const F = {
  niveau: path.join(R, 'src/ebay/protegerNiveau.js'), suivis: path.join(R, 'src/ebay/suivisLot.js'), stock: path.join(R, 'src/ebay/stockLot.js'),
  benef: path.join(R, 'src/ebay/beneficeVente.js'), ds: path.join(R, 'src/ebay/dropshipping.js'), lots: path.join(R, 'api/_lib/ebay-lots.js'),
  plan: path.join(R, 'api/_lib/plan-regle.js'), plus: path.join(R, 'src/ebay/outilsPlus.js'),
};
const MUTATIONS = {
  'marge-urgent': ['marge <= MARGE_URGENT ?', 'marge <= -1 ?', 'niveau'],
  'prevu-oublie': ['if (niveau.prevu && rang(niveau.prevu.niveau) >= 0', 'if (false && niveau.prevu', 'niveau'],
  'colis-retard': ['if (l < maintenant) enRetard.push(o);', 'if (false) enRetard.push(o);', 'niveau'],
  'doublon-fichier': ["if ((compte.get(numero) || 0) > 1) return { ...base, verdict: 'doublon-fichier' };", '', 'suivis'],
  'deja-pris': ["if (dejaEnvoyes instanceof Map && dejaEnvoyes.has(numero) && dejaEnvoyes.get(numero) !== orderId)", 'if (false)', 'suivis'],
  'transporteur-devine': ["if (!(transporteurs instanceof Set) || !transporteurs.has(transporteur))", 'if (transporteurs instanceof Set && !transporteurs.has(transporteur))', 'suivis'],
  'forme-ignoree': ["if (forme === 'mauvaise') return { ...base, verdict: 'forme' };", '', 'suivis'],
  'rupture-sans-option': ["r.verdict = rupture === true ? 'rupture' : 'rupture-sans-option';", "r.verdict = 'rupture';", 'stock'],
  'sku-ambigu': ["if (cibles.length > 1) { out.push({ ...base, apres: q, verdict: 'ambigu', n: cibles.length }); continue; }", '', 'stock'],
  'cout-manquant': ["if (manqueCout) return { ...out, raison: 'cout' };", '', 'benef'],
  'port-manquant': ["if (manquePort) return { ...out, raison: 'port' };", '', 'benef'],
  'non-payee': ["if (etatEbay === 'non-payee' || etatEbay == null) continue;", '', 'ds'],
  'carte-double': ['if (vues.has(cle)) continue;', '', 'ds'],
  'lots-sans-confirme': ["if (b.confirme !== true) return echec(400, 'confirmation', \"Confirme les quantités : rien n'a été envoyé à eBay.\");", '', 'lots'],
  'lots-zero-sans-option': ['if (l.quantite === 0 && rupture !== true)', 'if (false)', 'lots'],
  'lots-incertain-continue': ["return { status: 200, body: { ok: false, reason: 'incertain'", "if (false) return { status: 200, body: { ok: false, reason: 'incertain'", 'lots'],
  'lots-suivi-pris': ['if (autre && autre !== String(b.orderId))', 'if (false)', 'lots'],
  'lots-journal-pas-su': ["if (d === undefined) return echec(503, 'journal-pas-su'", "if (false) return echec(503, 'journal-pas-su'", 'lots'],
  'lots-commandee-deux': ["commandes[cle] = avant && avant.etat === 'passee' ? avant : {", 'commandes[cle] = {', 'lots'],
  'lots-avertissement': ["if (b.actif === true && b.avertiVu !== true)", 'if (false)', 'lots'],
  // (22 déc., dropshipping-ecrans) les fonctions qui manquaient (src/ebay/outilsPlus.js) et leurs gestes serveur.
  'lots-quantite-comparee': ['if (r.ok && v) faits.push(v.quantite == null ? { ...l, nonRelu: true } : l);', 'if (r.ok && v && v.quantite === l.quantite) faits.push(l);', 'lots'],
  'lots-brouillon-ecrase': ['if (!br[k]) br[k] = v;', 'br[k] = v;', 'lots'],
  'gpsr-hors-ue': ['const horsUe = !f.pays || !PAYS_UE_GPSR.includes(f.pays);', 'const horsUe = false;', 'plus'],
  'gpsr-incomplete-envoyee': ["if (!fiche || manqueGpsr(fiche).filter((m) => m !== 'securite').length) return '';", "if (!fiche) return '';", 'plus'],
  'surveiller-non-payee': ["if (etat !== 'a-expedier' && etat !== 'expediee') continue;", '', 'plus'],
  'retour-frais-devine': ["if (!fini(fraisRetour)) return { ...base, raison: 'frais' };", '', 'plus'],
  'tresorerie-ecart-partiel': ['ecart: chezEbay != null && connues === total &&', 'ecart: chezEbay != null &&', 'plus'],
  'catalogue-doublon': ["if (n.get(sku) > 1) { refuses.push({ _ligne: l._ligne, sku, raison: 'doublon-fichier' }); continue; }", '', 'plus'],
  'reponse-pas-sienne': ['const essais = [...siens.map((t) => [t, true]), ...(defaut ? [[defaut, false]] : [])];', 'const essais = [...(defaut ? [[defaut, false]] : []), ...siens.map((t) => [t, true])];', 'plus'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' });
    const rouge = r.status === 1 && /❌/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${!rouge ? ' · ' + (r.stdout || r.stderr || '').split('\n').slice(-3).join(' ') : ''}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
const temporaires = [];
process.on('exit', () => { for (const f of temporaires) { try { fs.unlinkSync(f); } catch (_) {} } });
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(F[M[2]], 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(path.dirname(F[M[2]]), `.mut-lots-${argMut}-${process.pid}.mjs`);
  fs.writeFileSync(dest, s.split(M[0]).join(M[1])); temporaires.push(dest); F[M[2]] = dest;
}
let ko = 0, n = 0;
const ok = (c, msg) => { n++; if (c) console.log('✅ ' + msg); else { ko++; console.log('❌ ' + msg); } };
const imp = (p) => import(pathToFileURL(p).href);

(async () => {
  // ── N ───────────────────────────────────────────────────────────────────
  const N = await imp(F.niveau);
  const m = (num, den, seuil, cle = 'DEFECTIVE_TRANSACTION_RATE') => ({ cle, type: 'RATE', num, den, valeur: num / den, seuilHaut: seuil });
  const niv = (metriques, prevu) => ({ actuel: { niveau: 'ABOVE_STANDARD', metriques }, prevu: prevu ? { niveau: prevu } : null });
  let p = N.protegerNiveau({ niveau: niv([m(3, 200, 0.02)]) });
  ok(p && p.alertes[0] && p.alertes[0].gravite === 'urgent' && p.alertes[0].marge === 1, 'N1 · 3 défauts sur 200 (seuil 2 %) : marge 1 ⇒ urgent');
  p = N.protegerNiveau({ niveau: niv([m(0, 200, 0.02)]) });
  ok(p && p.alertes[0] && p.alertes[0].gravite === 'attention' && p.alertes[0].marge === 4, 'N2 · 0 sur 200 : marge 4 ⇒ attention');
  p = N.protegerNiveau({ niveau: niv([m(1, 1000, 0.02)]) });
  ok(p && p.alertes.length === 0 && p.sures === 1, 'N3 · 1 sur 1000 : marge 19 ⇒ aucune alerte, critère sûr');
  p = N.protegerNiveau({ niveau: niv([m(6, 200, 0.02)]) });
  ok(p && p.alertes[0] && p.alertes[0].depasse === true && p.alertes[0].gravite === 'urgent', 'N4 · 6 sur 200 : dépassé ⇒ urgent');
  p = N.protegerNiveau({ niveau: niv([m(1, 1000, 0.02)], 'BELOW_STANDARD') });
  ok(p && p.alertes.some((a) => a.sorte === 'prevu' && a.gravite === 'urgent'), 'N5 · niveau prévu plus bas ⇒ urgent');
  ok(N.protegerNiveau({ niveau: { ko: { raison: 'scope' } } }) === null && N.protegerNiveau({ niveau: null }) === null, 'N6 · niveau pas su ⇒ null, jamais « tout va bien »');
  const T = Date.parse('2026-12-22T10:00:00Z');
  p = N.protegerNiveau({ niveau: niv([]), colis: [{ orderId: 'A', l: T - 3600000 }, { orderId: 'B', l: T + 3600000 }, { orderId: 'C', l: T + 5 * 86400000 }], limiteDe: (o) => o.l, maintenant: T });
  ok(p && p.aVenir.enRetard === 1 && p.aVenir.aujourdhui === 1 && p.alertes.some((a) => a.cle === 'LATE_NOW' && a.gravite === 'urgent'), 'N7 · colis à poster : 1 en retard (urgent), 1 aujourd\'hui');
  ok(p && p.alertes.every((a) => typeof a.geste === 'string' && a.geste.startsWith('eban.prot.geste.')), 'N8 · chaque alerte porte son geste');

  // ── S ───────────────────────────────────────────────────────────────────
  const S = await imp(F.suivis);
  ok(S.formeSuivi('1Z999AA10123456784', 'UPS') === 'ok' && S.formeSuivi('12345', 'UPS') === 'mauvaise', 'S1 · forme UPS');
  ok(S.formeSuivi('6A12345678901', 'Colissimo') === 'ok' && S.formeSuivi('LB123456789FR', 'Colissimo') === 'ok' && S.formeSuivi('ABC', 'Colissimo') === 'mauvaise', 'S2 · forme Colissimo (13 car. ou S10)');
  ok(S.formeSuivi('XYZ12345678', 'TransporteurInconnu') === 'inconnue', 'S3 · transporteur sans forme connue ⇒ « inconnue »');
  const cmds = new Map([['11-1', { etat: 'a-expedier', suivis: [] }], ['11-2', { etat: 'a-expedier', suivis: [] }], ['11-3', { etat: 'expediee', suivis: [] }], ['11-4', { etat: 'a-expedier', suivis: ['6A00000000004'] }], ['11-5', { etat: 'a-expedier', suivis: [] }], ['11-6', { etat: 'a-expedier', suivis: [] }]]);
  const tr = new Set(['Colissimo', 'UPS', 'Autre']);
  const j = S.jugerSuivis([
    { orderId: '11-1', suivi: '6A00000000001', transporteur: 'Colissimo' },
    { orderId: '11-2', suivi: '6A00000000002', transporteur: 'Colissimo' },
    { orderId: '11-5', suivi: '6A00000000002', transporteur: 'Colissimo' },
    { orderId: '11-3', suivi: '6A00000000003', transporteur: 'Colissimo' },
    { orderId: '11-4', suivi: '6A00000000004', transporteur: 'Colissimo' },
    { orderId: '99-9', suivi: '6A00000000009', transporteur: 'Colissimo' },
    { orderId: '11-6', suivi: '6A00000000006', transporteur: 'Colissimo' },
    { orderId: '11-1', suivi: 'BAD', transporteur: 'UPS' },
    { orderId: '11-1', suivi: '6A00000000007', transporteur: 'Inconnu' },
  ], { commandes: cmds, transporteurs: tr, dejaEnvoyes: new Map([['6A00000000006', '22-0']]) });
  const v = j.lignes.map((x) => x.verdict);
  ok(v[0] === 'pret', 'S4 · ligne propre ⇒ prête');
  ok(v[1] === 'doublon-fichier' && v[2] === 'doublon-fichier', 'S5 · même n° deux fois dans le fichier ⇒ les deux refusées');
  ok(v[3] === 'pas-a-expedier' && v[4] === 'deja' && v[5] === 'commande-inconnue', 'S6 · déjà expédiée · déjà posé · commande inconnue');
  ok(v[6] === 'deja-pris', 'S7 · n° déjà envoyé pour une autre commande ⇒ refusé');
  ok(v[7] === 'forme' && v[8] === 'transporteur', 'S8 · mauvaise forme · transporteur hors de la liste d\'eBay');
  const j2 = S.jugerSuivis([{ orderId: '11-1', suivi: '6A00000000001', transporteur: 'Colissimo' }], { commandes: cmds, transporteurs: null, dejaEnvoyes: null });
  ok(j2.prets === 0 && j2.lignes[0].verdict === 'transporteur' && j2.sansJournal === true, 'S9 · liste des transporteurs pas lue ⇒ rien d\'envoyable (on ne devine pas)');
  const f = S.lireFichierSuivis('\uFEFFN° commande;Numéro de suivi;Transporteur\r\n11-1;"6A 0000 0000 001";Colissimo\r\n');
  ok(f.manque.length === 0 && f.lignes[0].orderId === '11-1' && S.normaliserSuivi(f.lignes[0].suivi) === '6A00000000001', 'S10 · fichier ; avec BOM, guillemets, espaces');

  // ── K ───────────────────────────────────────────────────────────────────
  const K = await imp(F.stock);
  const annonces = Array.from({ length: 50 }, (_, i) => ({ itemId: String(100000000000 + i), title: 'Nike Air Max 90 blanche 42', sku: 'SKU-' + i, qty: '3' }));
  annonces.push({ itemId: '200000000001', title: 'Nike Air Max 90 blanche 42', sku: 'SKU-7', qty: '1' });
  annonces.push({ itemId: '200000000002', title: 'Lot variantes', variantes: [{ sku: 'V-1', dispo: 2 }, { sku: 'V-2', dispo: 0 }] });
  const idx = K.indexAnnonces(annonces);
  let k = K.jugerStock([{ sku: 'SKU-12', quantite: '5' }, { sku: 'SKU-7', quantite: '4' }, { sku: 'SKU-13', quantite: '0' }, { sku: 'SKU-14', quantite: '3' }, { sku: 'V-1', quantite: '9' }, { sku: '', itemId: '', quantite: '2' }, { sku: 'Nike Air Max 90 blanche 42', quantite: '2' }], { index: idx, rupture: false });
  const kv = k.lignes.map((x) => x.verdict);
  ok(kv[0] === 'changer' && k.aEnvoyer[0].itemId === '100000000012' && k.aEnvoyer[0].quantite === 5, 'K1 · 50 annonces au même titre : le SKU exact désigne UNE annonce');
  ok(kv[1] === 'ambigu', 'K2 · SKU porté par deux annonces ⇒ ambigu, rien envoyé');
  ok(kv[2] === 'rupture-sans-option' && !k.aEnvoyer.some((x) => x.quantite === 0), 'K3 · 0 sans l\'option « en rupture de stock » ⇒ pas envoyé');
  ok(kv[3] === 'inchange' && kv[4] === 'changer' && k.aEnvoyer.some((x) => x.sku === 'V-1' && x.itemId === '200000000002'), 'K4 · inchangé · variante désignée par SON SKU');
  ok(kv[5] === 'vide' && kv[6] === 'introuvable', 'K5 · ligne vide · un titre n\'est jamais une identité');
  k = K.jugerStock([{ sku: 'SKU-13', quantite: '0' }], { index: idx, rupture: true });
  ok(k.lignes[0].verdict === 'rupture' && k.aEnvoyer[0].quantite === 0, 'K6 · option LUE activée ⇒ 0 envoyé (annonce gardée)');
  const gros = Array.from({ length: 60000 }, (_, i) => ({ sku: 'X' + i, quantite: String(i % 7) }));
  const t0 = Date.now(); k = K.jugerStock(gros, { index: idx, rupture: true });
  ok(k.lignes.length === 60000 && Date.now() - t0 < 5000, `K7 · 60 000 lignes jugées, aucun plafond (${Date.now() - t0} ms)`);
  ok(K.enLots(Array.from({ length: 10 }, (_, i) => i)).map((x) => x.length).join(',') === '4,4,2', 'K8 · 4 par appel (limite d\'eBay)');
  const cf = K.coutsDuFichier([{ sku: 'A', cout: '12,50', port: '' }, { sku: 'B', cout: 'abc' }, { sku: '', itemId: '123456789012', cout: '3' }]);
  ok(cf.couts['s:A'].cout === 12.5 && !('port' in cf.couts['s:A']) && cf.illisibles === 1 && cf.couts['i:123456789012'].cout === 3, 'K9 · coûts du fichier : vide n\'efface rien, illisible compté');

  // ── B ───────────────────────────────────────────────────────────────────
  const B = await imp(F.benef);
  const o = { orderId: 'O1', lineItems: [{ sku: 'A', quantity: 2, lineItemId: '1' }] };
  const fr = { orderId: 'O1', paye: 100, fvf: 12, fixe: 0.35, pub: 5, autres: 0, recu: 82.65, ecart: '' };
  let b = B.beneficeVente(fr, o, { 's:A': { cout: 20, port: 4 } });
  ok(b.benefice === 34.65 && b.cout === 40 && b.port === 8 && b.raison === '', 'B1 · 82,65 − 2×20 − 2×4 = 34,65');
  ok(B.beneficeVente(fr, o, { 's:A': { port: 4 } }).benefice === null && B.beneficeVente(fr, o, { 's:A': { port: 4 } }).raison === 'cout', 'B2 · coût inconnu ⇒ « — » (cout)');
  ok(B.beneficeVente(fr, o, { 's:A': { cout: 20 } }).raison === 'port', 'B3 · port non saisi ⇒ « — » (port)');
  ok(B.beneficeVente({ ...fr, ecart: 'devise:USD' }, o, {}).raison === 'devise', 'B4 · autre devise mise à part');
  ok(B.beneficeVente(null, o, {}).benefice === null, 'B5 · frais pas lus ⇒ « — »');
  const t = B.totalBenefices([b, { benefice: null }]);
  ok(t.benefice === 34.65 && t.partiel === true && t.connues === 1 && t.total === 2, 'B6 · total : la somme connue ET la couverture');

  // ── D ───────────────────────────────────────────────────────────────────
  const D = await imp(F.ds);
  const fournisseurs = [{ id: 'fabc1234', nom: 'Grossiste A', delai: 2, margeMin: 20 }];
  const articles = { 's:A': { f: 'fabc1234', ref: 'REF-A' } };
  const cmd = [
    { orderId: 'P1', orderPaymentStatus: 'PAID', lineItems: [{ sku: 'A', lineItemId: '10', quantity: 1, title: 'X' }], l: T + 2 * 86400000 },
    { orderId: 'P1', orderPaymentStatus: 'PAID', lineItems: [{ sku: 'A', lineItemId: '10', quantity: 1, title: 'X' }], l: T + 2 * 86400000 },
    { orderId: 'N1', orderPaymentStatus: 'PENDING', lineItems: [{ sku: 'A', lineItemId: '11', quantity: 1 }] },
    { orderId: 'P2', orderPaymentStatus: 'PAID', lineItems: [{ sku: 'A', lineItemId: '12', quantity: 1 }], l: T + 5 * 86400000 },
    { orderId: 'P3', orderPaymentStatus: 'PAID', lineItems: [{ sku: 'Z', lineItemId: '13', quantity: 1 }] },
  ];
  const etatDe = (x) => (x.orderPaymentStatus === 'PAID' ? 'a-expedier' : 'non-payee');
  const L = D.commandesFournisseur(cmd, { articles, fournisseurs, suivi: { 'P2|12': { etat: 'passee', le: T - 4 * 86400000 } }, etatDe, limiteDe: (x) => x.l, maintenant: T });
  ok(L.length === 2 && !L.some((x) => x.orderId === 'N1'), 'D1 · seules les ventes payées, une carte par ligne (commande rangée deux fois)');
  ok(L.find((x) => x.orderId === 'P2').retard === 'fournisseur' && L[0].orderId === 'P2', 'D2 · passée depuis plus que le délai du fournisseur ⇒ en retard, en tête');
  ok(!L.some((x) => x.orderId === 'P3'), 'D3 · article sans fournisseur ⇒ pas de carte');
  const adr = D.adresseAcheteur({ fulfillmentStartInstructions: [{ shippingStep: { shipTo: { fullName: 'Marie D', contactAddress: { addressLine1: '1 rue X', postalCode: '75001', city: 'Paris', countryCode: 'FR' }, primaryPhone: { phoneNumber: '0600000000' } } } }] });
  ok(adr && adr.lignes.length === 4 && adr.tel === '0600000000', 'D4 · l\'adresse lue chez eBay, prête à copier');
  const sp = D.sousLePlancher([{ itemId: '1', sku: 'A', price: '20', currency: 'EUR' }], { articles, couts: { 's:A': { cout: 18, port: 3 } }, fournisseurs });
  ok(sp.length === 1 && sp[0].sorte === 'perte' && sp[0].plancher === 25.2, 'D5 · prix sous coût + port ⇒ perte ; plancher = SA marge (20 %)');
  ok(D.sectionVisible({ actif: false, fournisseurs: [] }) === false && D.sectionVisible({ fournisseurs: [{ id: 'f1' }] }) === true, 'D6 · section visible : réglage, ou un fournisseur saisi');
  const lots = fs.readFileSync(F.lots, 'utf8');
  ok(!/shipTo|contactAddress|fullName/.test(lots.replace(/\/\/.*$/gm, '')), 'D7 · la route ne range jamais l\'adresse de l\'acheteur');

  // ── L ───────────────────────────────────────────────────────────────────
  const Lb = await imp(F.lots);
  const appels = [];
  let rupturePref = 'false', reponse = null;
  const tradingCall = async (tok, nom, inner) => {
    appels.push({ nom, inner });
    if (nom === 'GetUserPreferences') return { ok: true, ack: 'Success', status: 200, xml: `<OutOfStockControlPreference>${rupturePref}</OutOfStockControlPreference>` };
    if (reponse) return reponse(inner);
    const st = [...inner.matchAll(/<ItemID>(\d+)<\/ItemID>(?:<SKU>([^<]*)<\/SKU>)?<Quantity>(\d+)<\/Quantity>/g)].map((x) => `<InventoryStatus><ItemID>${x[1]}</ItemID>${x[2] ? `<SKU>${x[2]}</SKU>` : ''}<Quantity>${x[3]}</Quantity></InventoryStatus>`).join('');
    return { ok: true, ack: 'Success', status: 200, xml: st };
  };
  const rangs = {};
  let lectureKo = false;
  const lireDonnee = async (id) => (lectureKo ? undefined : (rangs[id] === undefined ? null : JSON.parse(JSON.stringify(rangs[id]))));
  const modifierDonnee = async (id, owner, fn) => { if (lectureKo) return null; const nouv = fn(rangs[id] === undefined ? null : JSON.parse(JSON.stringify(rangs[id]))); if (nouv !== undefined) rangs[id] = nouv; return true; };
  let horloge = 1000;
  const lotsApi = Lb.creerLotsEbay({ jetonDe: async () => ({ ok: true, token: 't' }), tradingCall, lireDonnee, modifierDonnee, ligneDe: (b) => b, maintenant: () => horloge });
  const ctx = { owner: 'o', compte: {} };
  let r = await lotsApi.stocklot({ lignes: [{ itemId: '100000000001', quantite: 2 }] }, ctx);
  ok(r.status === 400 && appels.length === 0, 'L1 · sans confirmation : refus AVANT tout appel à eBay');
  const dix = Array.from({ length: 10 }, (_, i) => ({ itemId: String(100000000000 + i), quantite: i + 1 }));
  r = await lotsApi.stocklot({ confirme: true, lignes: [...dix, { itemId: '100000000099', quantite: 0 }] }, ctx);
  const revs = appels.filter((a) => a.nom === 'ReviseInventoryStatus');
  ok(r.body.ok && revs.length === 3 && r.body.faits.length === 10, 'L2 · 10 quantités ⇒ 3 appels (4 par appel), toutes faites');
  ok(r.body.refuses.length === 1 && r.body.refuses[0].raison === 'rupture-eteinte' && !revs.some((a) => a.inner.includes('100000000099')), 'L3 · 0 avec l\'option éteinte : refusé, jamais envoyé');
  appels.length = 0; rupturePref = 'true';
  r = await lotsApi.stocklot({ confirme: true, lignes: [{ itemId: '100000000099', quantite: 0 }] }, ctx);
  ok(r.body.faits.length === 1 && appels.some((a) => a.nom === 'ReviseInventoryStatus' && a.inner.includes('<Quantity>0</Quantity>')), 'L4 · option LUE activée ⇒ 0 envoyé');
  appels.length = 0; reponse = () => ({ status: 0, ok: false, ack: '' });
  r = await lotsApi.stocklot({ confirme: true, lignes: dix }, ctx);
  ok(r.body.ok === false && r.body.reason === 'incertain' && appels.filter((a) => a.nom === 'ReviseInventoryStatus').length === 1 && r.body.reste.length === 6, 'L5 · réponse incertaine : arrêt, la suite rendue dans `reste`');
  reponse = null;
  r = await lotsApi.stocklot({ confirme: true, lignes: [{ itemId: '123', quantite: 2 }] }, ctx);
  ok(r.status === 400, 'L6 · annonce mal formée ⇒ rien envoyé');
  rangs.ebay_suivis_envoyes = { n: { '6A00000000001': 'A-1' } };
  r = await lotsApi.gardeSuivi({ orderId: 'B-2', trackingNumber: '6A 0000 0000 001' }, ctx);
  ok(r && r.status === 409 && r.body.reason === 'deja-pris', 'L7 · n° déjà envoyé pour une autre commande ⇒ 409');
  ok((await lotsApi.gardeSuivi({ orderId: 'A-1', trackingNumber: '6A00000000001' }, ctx)) === null, 'L8 · même commande : passe');
  lectureKo = true;
  r = await lotsApi.gardeSuivi({ orderId: 'C-3', trackingNumber: '6A00000000003' }, ctx);
  ok(r && r.status === 503, 'L9 · journal illisible ⇒ refus (pas su ≠ libre)');
  r = await lotsApi.coutsecrire({ modifs: { 's:A': { cout: 3 } } }, ctx);
  ok(r.status === 503 && !rangs.ebay_couts, 'L10 · lecture ratée ⇒ rien d\'écrit');
  lectureKo = false;
  r = await lotsApi.dsecrire({ op: 'actif', actif: true }, ctx);
  ok(r.status === 400 && r.body.reason === 'avertissement', 'L11 · allumer sans avoir vu l\'avertissement ⇒ refusé');
  r = await lotsApi.dsecrire({ op: 'actif', actif: true, avertiVu: true }, ctx);
  ok(r.body.ok && r.body.actif === true && r.body.avertiLe === 1000, 'L12 · allumé, l\'avertissement daté une fois');
  r = await lotsApi.dsecrire({ op: 'commandee', cle: 'P1|10', refF: 'CMD-1' }, ctx);
  ok(r.status === 400 && r.body.reason === 'confirmation', 'L13 · « commandé » exige SA confirmation');
  await lotsApi.dsecrire({ op: 'commandee', cle: 'P1|10', refF: 'CMD-1', confirme: true }, ctx);
  horloge = 5000;
  r = await lotsApi.dsecrire({ op: 'commandee', cle: 'P1|10', refF: 'CMD-2', confirme: true }, ctx);
  ok(r.body.commandes['P1|10'].le === 1000 && r.body.commandes['P1|10'].refF === 'CMD-1', 'L14 · une vente = une commande fournisseur (le 2e « commandé » ne crée rien)');
  r = await lotsApi.coutsecrire({ modifs: { 's:A': { cout: 12.5, port: 3, stock: 0 }, 'i:123456789012': { cout: 1 } } }, ctx);
  ok(r.body.ok && rangs.ebay_couts.articles['s:A'].stock === 0 && rangs.ebay_couts.articles['s:A'].stockLe === 5000, 'L15 · coûts et stock rangés');
  r = await lotsApi.coutsecrire({ modifs: { 'titre: Nike': { cout: 1 } } }, ctx);
  ok(r.status === 400, 'L16 · une clé qui n\'est ni un SKU ni un n° d\'annonce ⇒ refus');
  // (22 déc., dropshipping-ecrans) La doc officielle de ReviseInventoryStatus : la quantité n'est plus rendue (et valait
  // disponible + vendu) ⇒ un appel accepté qui rend l'annonce sans <Quantity> (ou avec une autre) est FAIT, jamais refusé.
  appels.length = 0;
  reponse = (inner) => ({ ok: true, ack: 'Success', status: 200, xml: [...inner.matchAll(/<ItemID>(\d+)<\/ItemID>/g)].map((x) => `<InventoryStatus><ItemID>${x[1]}</ItemID></InventoryStatus>`).join('') });
  r = await lotsApi.stocklot({ confirme: true, lignes: dix.slice(0, 4) }, ctx);
  ok(r.body.ok && r.body.faits.length === 4 && r.body.faits.every((x) => x.nonRelu) && !r.body.refuses.length, 'L17 · réponse sans <Quantity> (doc eBay) ⇒ faites, « pas relue », jamais refusées');
  reponse = (inner) => ({ ok: true, ack: 'Success', status: 200, xml: [...inner.matchAll(/<ItemID>(\d+)<\/ItemID>/g)].map((x) => `<InventoryStatus><ItemID>${x[1]}</ItemID><Quantity>99</Quantity></InventoryStatus>`).join('') });
  r = await lotsApi.stocklot({ confirme: true, lignes: dix.slice(0, 2) }, ctx);
  ok(r.body.ok && r.body.faits.length === 2 && !r.body.refuses.length, 'L18 · quantité rendue différente (disponible + vendu) ⇒ faite quand même');
  reponse = null;
  ok(Lb.PAR_APPEL === 4 || /PAR_APPEL = 4\b/.test(lots), 'L19 · 4 annonces par appel (doc officielle)');
  // GPSR : la fiche rangée ; le bloc <Regulatory> seulement pour une fiche complète.
  r = await lotsApi.gpsrecrire({ op: 'fiche', fiche: { id: 'gabcdef12', nom: 'Usine', fabricant: { societe: 'Acme Inc', rue1: '1 Main St', ville: 'Austin', cp: '73301', pays: 'US', email: 'a@acme.com' }, aucunAvertissement: true } }, ctx);
  ok(r.body.ok && r.body.parDefaut === 'gabcdef12', 'L20 · une fiche GPSR rangée devient la fiche par défaut');
  ok((await lotsApi.regulatoryDe('VRM-12', ctx)) === '', 'L21 · fabricant hors UE sans personne responsable ⇒ rien n\'est envoyé à eBay');
  await lotsApi.gpsrecrire({ op: 'fiche', fiche: { id: 'gabcdef12', nom: 'Usine', fabricant: { societe: 'Acme Inc', rue1: '1 Main St', ville: 'Austin', cp: '73301', pays: 'US', email: 'a@acme.com' }, responsable: { societe: 'EU Rep BV', rue1: 'Damrak 1', ville: 'Amsterdam', cp: '1012', pays: 'NL', email: 'r@eurep.nl' }, aucunAvertissement: true } }, ctx);
  const reg = await lotsApi.regulatoryDe('VRM-12', ctx);
  ok(/^<Regulatory><Manufacturer><CompanyName>Acme Inc<\/CompanyName>/.test(reg) && /<Type>EUResponsiblePerson<\/Type>/.test(reg) && /<Country>NL<\/Country>/.test(reg), 'L22 · fiche complète ⇒ <Regulatory> avec le fabricant et la personne responsable (EUResponsiblePerson)');
  r = await lotsApi.gpsrecrire({ op: 'lier', articles: { 'titre: x': 'gabcdef12' } }, ctx);
  ok(r.status === 400, 'L23 · relier une fiche à autre chose qu\'un SKU ou un n° d\'annonce ⇒ refus');
  // Brouillons du catalogue : rangés, jamais publiés, jamais écrasés.
  appels.length = 0;
  r = await lotsApi.dsecrire({ op: 'brouillons', ajouter: { 's:G-1': { titre: 'Gourde 1 L', cout: 4.2 } } }, ctx);
  await lotsApi.dsecrire({ op: 'brouillons', ajouter: { 's:G-1': { titre: 'Autre', cout: 9 } } }, ctx);
  ok(rangs.ebay_dropship && rangs.ebay_dropship.brouillons['s:G-1'].titre === 'Gourde 1 L' && appels.length === 0, 'L24 · un brouillon rangé n\'est ni publié (aucun appel eBay) ni écrasé par un second import');
  r = await lotsApi.dsecrire({ op: 'retour', cle: 'P1|10', rembourseF: 12 }, ctx);
  ok(r.body.ok && rangs.ebay_dropship.retours['P1|10'].rembourseF === 12 && rangs.ebay_dropship.retours['P1|10'].fraisRetour === null, 'L25 · retour fournisseur : ce qui est saisi, le reste « pas dit » (null), jamais 0');

  // ── O : les fonctions qui manquaient (src/ebay/outilsPlus.js) ─────────────
  const O = await imp(F.plus);
  const usine = { nom: 'U', fabricant: { societe: 'Acme', rue1: '1 Main St', ville: 'Austin', cp: '73301', pays: 'US', email: 'a@acme.com' }, aucunAvertissement: true };
  ok(O.manqueGpsr(usine).includes('responsable') && O.xmlRegulatory(usine) === '', 'O1 · GPSR : fabricant hors UE ⇒ personne responsable exigée ; fiche incomplète jamais envoyée');
  ok(O.manqueGpsr({ ...usine, fabricant: { ...usine.fabricant, pays: 'DE' } }).length === 0, 'O2 · fabricant dans l\'UE ⇒ complète sans personne responsable');
  ok(O.ficheGpsr({ fabricant: { societe: 'Acme' } }).nom === 'Acme' && O.ficheGpsr({ fabricant: {} }) === null, 'O2b · sans nom de fiche, le nom du fabricant en tient lieu ; ni l\'un ni l\'autre ⇒ pas de fiche');
  ok(O.alerteGpsr(undefined, '').etat === 'pas-su' && O.alerteGpsr({ fiches: [] }, 's:A').etat === 'absente', 'O3 · alerte : pas lue ⇒ « pas su », aucune fiche ⇒ « absente »');
  const T0 = Date.parse('2026-12-20T12:00:00Z');
  const cmdS = [
    { orderId: 'S1', orderFulfillmentStatus: 'FULFILLED', fulfillmentStartInstructions: [{ maxEstimatedDeliveryDate: '2026-12-18T00:00:00Z' }] },
    { orderId: 'S2', orderFulfillmentStatus: 'NOT_STARTED', fulfillmentStartInstructions: [{ maxEstimatedDeliveryDate: '2026-12-20T20:00:00Z' }] },
    { orderId: 'S3', fulfillmentStartInstructions: [{ maxEstimatedDeliveryDate: '2026-12-10T00:00:00Z' }] },
    { orderId: 'S4', orderFulfillmentStatus: 'FULFILLED', fulfillmentStartInstructions: [{ maxEstimatedDeliveryDate: '2026-12-28T00:00:00Z' }] },
  ];
  const sv = O.aSurveiller(cmdS, { etatDe: (o) => (o.orderId === 'S3' ? 'non-payee' : o.orderId === 'S2' ? 'a-expedier' : 'expediee'), maintenant: T0 });
  ok(sv.map((x) => x.orderId + ':' + x.etat).join(',') === 'S1:depassee,S2:pas-envoyee', 'O4 · date promise : dépassée et pas envoyée remontent ; non payée et en route non', sv.map((x) => x.orderId + ':' + x.etat));
  ok(O.aSurveiller(null, {}) === null, 'O5 · commandes pas lues ⇒ null (jamais « rien en retard »)');
  const bm = O.bilanRetour({ remboursementAcheteur: 40, cout: 18, port: 3, regle: { paye: 'moi', rembourse: 'tout' } });
  const bf = O.bilanRetour({ remboursementAcheteur: 40, cout: 18, port: 3, regle: { paye: 'fournisseur', rembourse: 'tout' } });
  ok(bm.aCharge === null && bm.raison === 'frais' && bf.aCharge === 19 && bf.provisoire === true, 'O6 · retour : port du retour à sa charge pas saisi ⇒ « — » ; règle fournisseur ⇒ 40 − 21 = 19 (provisoire)');
  ok(O.bilanRetour({ remboursementAcheteur: 40, cout: 18, port: 3, regle: { paye: 'fournisseur', rembourse: 'tout' }, rembourseF: 10 }).aCharge === 30, 'O7 · ce que le fournisseur a VRAIMENT remboursé passe avant sa règle');
  const lignesT = [{ etat: 'passee', orderId: 'A', article: 's:A', quantite: 1 }, { etat: 'expediee', orderId: 'B', article: 's:B', quantite: 2 }, { etat: 'a-passer', orderId: 'C', article: 's:A', quantite: 1 }];
  const tp = O.tresorerie({ lignes: lignesT, couts: { 's:A': { cout: 10, port: 2 } }, versees: new Set(), solde: { dispo: { v: '50', c: 'EUR' } } });
  ok(tp.avance === 12 && tp.connues === 1 && tp.total === 2 && tp.partiel && tp.ecart === null && tp.chezEbay === 50, 'O8 · trésorerie : avancé au moins 12 sur 2 lignes, écart tu tant que c\'est partiel');
  const tc = O.tresorerie({ lignes: lignesT, couts: { 's:A': { cout: 10, port: 2 }, 's:B': { cout: 5, port: 1 } }, versees: new Set(['B']), solde: { dispo: { v: '50', c: 'EUR' } } });
  ok(tc.avance === 12 && tc.total === 1 && tc.ecart === 38, 'O9 · une commande déjà versée sort de l\'avancé ; complet ⇒ écart dit');
  ok(O.tresorerie({ lignes: [], solde: { dispo: { v: '5', c: 'USD' } } }).raisonEbay === 'devise', 'O10 · une autre devise n\'est jamais additionnée');
  const cat = O.brouillonsDuCatalogue('sku;titre;prix;stock\nG-1;Gourde;4,20;10\nG-2;Tasse;3;0\nG-2;Tasse bis;3;1\n;Sans;1;1\nG-3;Vendue;2;1', { enLigne: new Set(['G-3']) });
  ok(cat.brouillons.length === 1 && cat.brouillons[0].cout === 4.2 && cat.refuses.map((x) => x.raison).sort().join(',') === 'doublon-fichier,doublon-fichier,en-ligne,sku', 'O11 · catalogue : un brouillon par SKU sûr ; doublons, sans SKU et déjà en ligne écartés', cat.refuses);
  ok(!cat.brouillons.some((b) => 'prix' in b || 'price' in b), 'O12 · un brouillon ne porte aucun prix de vente (jamais proposé)');
  const rr = O.reponseOuEstColis({ reglage: { modeles: { envoi: ['Salut {pseudo}, c\'est parti !'] } }, vars: { pseudo: 'bob' }, defaut: 'Bonjour {pseudo}.', ligneSuivi: 'Suivi : X' });
  ok(rr && rr.sienne === true && rr.texte === 'Salut bob, c\'est parti !\nSuivi : X', 'O13 · « où est mon colis ? » : SON modèle « envoi » d\'abord, le n° LU ajouté', rr);
  ok(O.reponseOuEstColis({ vars: {}, defaut: 'Bonjour {pseudo}.' }) === null, 'O14 · une variable absente ⇒ rien d\'inventé (null)');

  // ── P ───────────────────────────────────────────────────────────────────
  const P = await imp(F.plan);
  if (typeof P.decisionEbayPlan === 'function') {
    const ext = P.regleVentes({ plan: P.PLAN_EXTENSION, plateformeSolo: 'ebay' });
    // (22 déc., fusion avec main) eBay est aujourd'hui dans « Tout VRM » seul (`plateformeDansOffre`) : les actions des lots
    // sont dans la liste de l'offre à 10 € (prêtes le jour où eBay s'y ouvre), et permises à Tout VRM.
    ok(['stocklot', 'coutsecrire', 'dsecrire', 'expedier'].every((a) => P.ACTIONS_EBAY_EXTENSION.includes(a) && P.decisionEbayPlan(P.regleVentes({ plan: P.PLAN_PRO }), a).ok), 'P1 · stock, coûts, section, suivis : dans la liste de l\'offre à 10 € et permis à Tout VRM');
    ok(!P.decisionEbayPlan(P.regleVentes({ plan: P.PLAN_GRATUIT }), 'stocklot').ok, 'P2 · Gratuit : refusé');
  } else ok(false, 'P · decisionEbayPlan absente (la règle unique de gratuits-legers)');

  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-lots : ${n - ko}/${n}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ audit en erreur : ' + (e && e.stack || e)); process.exit(1); });
