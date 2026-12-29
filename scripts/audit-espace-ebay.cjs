// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : L'ONGLET eBAY (9 déc., lot espace-ebay)         node scripts/audit-espace-ebay.cjs [--mutations]
//  EXÉCUTE src/ebay/espace.js, src/litigesEcran.js et LA règle `montantRecuEbay` d'App.jsx (extraite, jamais recopiée) :
//    O  observateurs : en cours · pas su (registre ou compte illisible, aucune annonce qui porte le nombre) · total AVEC couverture
//       (« au moins » quand une annonce ne le dit pas) ; le compte par SON identité (`_compte`), jamais un autre ;
//    R  repères d'une offre : par le N° de l'annonce (identité : `numEbayLu(null, itemId)`), jamais par le titre ; pas reliée ⇒ rien ;
//    M  « Reçu par commande » : le montant de `montantRecuEbay` (totalDueSeller − totalMarketplaceFee, port retiré), autre devise /
//       frais inconnus / remboursée ⇒ ÉCARTÉE et dite, pas une vente (non payée, annulée) ⇒ ni comptée ni à part, total « au moins » ;
//    E  §2.8 : l'onglet n'achète aucune étiquette, ne pose jamais « livraison gratuite », n'appelle eBay pour rien ;
//    A  §3 : aucune acceptation automatique (Accept seulement sur SON clic, après confirmation ; l'onglet n'y touche pas) ;
//    N  la navigation : chaque rubrique est une section de `rendreEbay`, l'onglet `ebay` est rendu, lié, titré ;
//    L  Retours et litiges filtré sur eBay : les cartes de CE site par `plateforme`, un site pas lu ⇒ « pas su ».
//  `--mutations` : chaque règle réaffaiblie dans une COPIE doit rendre ROUGE (le contrôle peut échouer).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return c; };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return null; } };

// ── Les mutations : chacune réaffaiblit UNE règle dans une copie ─────────────
const MUTATIONS = {
  'obs-zero': ['src/ebay/espace.js', "  if (items.length && !connus) return null;", ''],
  'obs-illisible': ['src/ebay/espace.js', "  if (Array.isArray(lu.illisibles) && lu.illisibles.some((c) => c && String(c.ref || 'principal') === r)) return null;", ''],
  'obs-compte': ['src/ebay/espace.js', 'x.itemId != null && du(x)', 'x.itemId != null'],
  'recu-total': ['src/ebay/espace.js', "    const r = recuDe(o) || { eur: null, raison: '' };", "    const r = { eur: Number(o.pricingSummary && o.pricingSummary.total && o.pricingSummary.total.value), raison: '' };"],
  'recu-ecarte': ['src/ebay/espace.js', '    if (r.eur == null) {', '    if (false) {'],
  'recu-rembourse': ['src/ebay/espace.js', "    if (l && l.rembourse) { ecartees.push({ id: String(o.orderId), o, raison: 'rembourse' }); continue; }", ''],
  'reperes-titre': ['src/ebay/espace.js', "  if (!k) return { num: null, miniC: null, achatC: null };", "  if (!k) return { num: 'ressemble', miniC: 1, achatC: 1 };"],
  'etiquette': ['src/ecrans/EspaceEbay.jsx', "export default function EspaceEbay(", "const _x = () => appelerEbay('acheteretiquette', { applyFreeShipping: true });\nexport default function EspaceEbay("],
  'accept-auto': ['src/ebayGestion.jsx', " useEffect(()=>{charger();const timer=", " useEffect(()=>{(rows||[]).forEach(o=>agir(o,'Accept'));},[rows]);\n useEffect(()=>{charger();const timer="],
  'litige-tout': ['src/litigesEcran.js', "  const du = (c) => c && (c.plateforme || 'vinted') === site;", '  const du = () => true;'],
  'rubrique-perdue': ['src/App.jsx', "          {sec==='retours'&&<div", "          {false&&<div"],
  'tete-site': ['src/App.jsx', "{!opts.aller && ['tableau'", "{['tableau'"],
  'accueil': ['src/ecrans/EspaceEbay.jsx', "useChoixSession('vrm_ebe_partie', 'accueil', VUES)", "useChoixSession('vrm_ebe_partie', 'ventes', VUES)"],
  'sous-titre': ['src/ecrans/EspaceEbay.jsx', "titre={tr('ebe.r.' + r.cle)} fin=\"chevron\"", "titre={tr('ebe.r.' + r.cle)} sous={tr('ebe.r.' + r.cle)} fin=\"chevron\""],
};

async function juger(racine) {
  const L = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return null; } };
  let E, LI;
  try { E = await import('file://' + path.join(racine, 'src/ebay/espace.js') + '?t=' + Math.random()); }
  catch (e) { dit(false, 'src/ebay/espace.js se charge (la règle de l’onglet existe)', String(e && e.message)); return; }
  try { LI = await import('file://' + path.join(racine, 'src/litigesEcran.js') + '?t=' + Math.random()); } catch (e) { LI = null; }

  // ── O : les observateurs ──
  const it = (id, compte, o) => ({ itemId: id, _compte: compte, ...(o === undefined ? {} : o) });
  dit(E.observateursDe(undefined) === undefined, 'O1 en cours ⇒ undefined (le squelette)');
  dit(E.observateursDe(null) === null, 'O1 registre illisible ⇒ null (« — »), jamais 0');
  dit(E.observateursDe({ items: [it('1', 'principal', { observateurs: 4 })], illisibles: [{ ref: 'principal' }] }, 'principal') === null, 'O1 compte illisible ⇒ null, jamais compté vide');
  const o2 = E.observateursDe({ items: [it('1', 'principal', { observateurs: 4 }), it('2', 'principal', { vues: '3' }), it('3', 'principal', {})], illisibles: [] }, 'principal');
  dit(o2 && o2.n === 7 && o2.connus === 2 && o2.total === 3 && o2.partiel === true, 'O2 total 4 + 3 sur 3 annonces dont 1 muette ⇒ 7, partiel (« au moins »)', o2);
  const o3 = E.observateursDe({ items: [it('1', 'principal', { observateurs: 4 }), it('9', 'pro2', { observateurs: 50 })], illisibles: [] }, 'principal');
  dit(o3 && o3.n === 4 && o3.total === 1, 'O3 l’autre compte eBay n’entre pas (identité `_compte`)', o3);
  dit(E.observateursDe({ items: [it('1', 'principal', {}), it('2', 'principal', {})], illisibles: [] }, 'principal') === null, 'O4 aucune annonce ne dit son nombre ⇒ null, jamais 0');
  const o5 = E.observateursDe({ items: [], illisibles: [] }, 'principal');
  dit(o5 && o5.n === 0 && o5.total === 0 && !o5.partiel, 'O5 lu et aucune annonce ⇒ 0 sur 0 (un vrai zéro)', o5);

  // ── R : les repères d'une offre, 50 annonces au même titre ──
  const parNum = { 12: [4500, 3000], 13: [null, 2000] };
  dit(E.reperesOffre(undefined, '12') === undefined, 'R1 publication en cours ⇒ undefined');
  const r0 = E.reperesOffre(parNum, '');
  dit(r0 && r0.num === null && r0.miniC === null && r0.achatC === null, 'R2 annonce sans N° par identité ⇒ rien (jamais le N° d’une jumelle)', r0);
  const r1 = E.reperesOffre(parNum, '12'), r2 = E.reperesOffre(parNum, '13');
  dit(r1 && r1.miniC === 4500 && r1.achatC === 3000 && r2 && r2.miniC === null && r2.achatC === 2000, 'R3 le mini et l’achat de CE N° ; un mini pas saisi reste « — »', [r1, r2]);
  const app = L('src/App.jsx') || '';
  dit(/numDe: \(id\) => numEbayLu\(null, id, null, null\)/.test(app), 'R4 le N° d’une offre vient de `numEbayLu(null, itemId)` : aucun SKU deviné, aucun titre');
  const gest = L('src/ebayGestion.jsx') || '';
  const reperesDe = (gest.match(/const reperesDe=\(itemId\)=>\{[^\n]*/) || [''])[0];
  dit(/reperes\.numDe\(itemId\)/.test(reperesDe) && !/titre/.test(reperesDe), 'R5 l’offre se relie par son itemId seul', reperesDe.slice(0, 160));

  // ── M : le reçu par commande, LA règle de l'app ──
  const src = require(path.join(racine, 'scripts', '_source-app.cjs')).sourceAppDe(path.join(racine, 'src', 'App.jsx'));
  const morceau = (nom) => { const i = src.indexOf('const ' + nom + ' = '); if (i < 0) return ''; const j = src.indexOf('\n};\n', i); const k = src.indexOf(';\n', i); return src.slice(i, nom === 'montantRecuEbay' ? j + 3 : k + 1); };
  const ctx = {}; vm.createContext(ctx);
  try { vm.runInContext(morceau('montantRecuEbay') + '\n' + morceau('commandeEbayEngagee') + '\nthis.montantRecuEbay = montantRecuEbay; this.commandeEbayEngagee = commandeEbayEngagee;', ctx); }
  catch (e) { dit(false, 'M0 la règle montantRecuEbay se lit dans App.jsx', String(e.message)); return; }
  const recu = { de: ctx.montantRecuEbay, garder: (o) => String((o && o.orderPaymentStatus) || '').toUpperCase() === 'PAID' && ctx.commandeEbayEngagee(o) };
  const eur = (v) => ({ value: String(v), currency: 'EUR' });
  const cmd = [
    { orderId: 'A', creationDate: '2026-12-01T10:00:00Z', orderPaymentStatus: 'PAID', paymentSummary: { totalDueSeller: eur('100.00') }, totalMarketplaceFee: eur('13.50'), pricingSummary: { total: eur('108.00'), priceSubtotal: eur('100.00') } },
    { orderId: 'B', creationDate: '2026-12-02T10:00:00Z', orderPaymentStatus: 'PAID', paymentSummary: { totalDueSeller: eur('58.00') }, totalMarketplaceFee: eur('6.00'), pricingSummary: { total: eur('58.00'), priceSubtotal: eur('50.00'), deliveryCost: eur('8.00') } },
    { orderId: 'C', creationDate: '2026-12-03T10:00:00Z', orderPaymentStatus: 'PAID', paymentSummary: { totalDueSeller: { value: '80.00', currency: 'USD' } }, totalMarketplaceFee: { value: '9.00', currency: 'USD' } },
    { orderId: 'D', creationDate: '2026-12-04T10:00:00Z', orderPaymentStatus: 'PAID', paymentSummary: { totalDueSeller: eur('70.00') } },
    { orderId: 'E', creationDate: '2026-12-05T10:00:00Z', orderPaymentStatus: 'PENDING', paymentSummary: { totalDueSeller: eur('40.00') }, totalMarketplaceFee: eur('4.00') },
    { orderId: 'F', creationDate: '2026-12-06T10:00:00Z', orderPaymentStatus: 'PAID', cancelStatus: { cancelState: 'CANCELED' }, paymentSummary: { totalDueSeller: eur('40.00') }, totalMarketplaceFee: eur('4.00') },
    { orderId: 'G', creationDate: '2026-12-07T10:00:00Z', orderPaymentStatus: 'PAID', paymentSummary: { totalDueSeller: eur('30.00') }, totalMarketplaceFee: eur('3.00') },
  ];
  const ledger = { A: { versement: '2026-12-04', statut: 'SUCCEEDED' }, G: { rembourse: true } };
  const rc = typeof E.recuParCommande === 'function' ? E.recuParCommande(cmd, recu, ledger) : null;
  const par = rc ? Object.fromEntries(rc.lignes.map((x) => [x.id, x])) : {};
  const apart = rc ? Object.fromEntries(rc.ecartees.map((x) => [x.id, x.raison])) : {};
  dit(par.A && par.A.eur === 86.5 && par.A.frais === 13.5, 'M1 A : 100,00 − 13,50 = 86,50 € (totalDueSeller − totalMarketplaceFee), jamais le total de l’acheteur', par.A);
  dit(par.B && par.B.eur === 44, 'M2 B : le port payé par l’acheteur retiré (58 − 8 − 6 = 44 €, §2.8)', par.B);
  dit(par.A && par.A.versement === '2026-12-04' && par.B && par.B.versement === null, 'M3 la date du versement lue chez eBay, par le n° de commande ; pas versée ⇒ dit', [par.A && par.A.versement, par.B && par.B.versement]);
  // (29 déc., revue eBay) B n'a AUCUNE ligne dans le registre d'eBay : « pas su », jamais « en attente » ; A en a une.
  dit(par.A && par.A.lu === true && par.B && par.B.lu === false && /x\.lu \? tr\('ebt\.argent\.pasVersee'\) : tr\('ebt\.argent\.versementPasSu'\)/.test(fs.readFileSync(path.join(R, 'src/ebay/EspaceEbay.jsx'), 'utf8')), 'M3b sans ligne au registre d’eBay ⇒ « versement : — », jamais « en attente »', [par.A && par.A.lu, par.B && par.B.lu]);
  dit(apart.C === 'devise USD' && !par.C, 'M4 autre devise ⇒ écartée et dite, jamais convertie', apart);
  dit(apart.D === 'frais eBay inconnus' && !par.D, 'M5 frais inconnus ⇒ écartée et dite', apart);
  dit(apart.G === 'rembourse' && !par.G, 'M6 remboursée (finances eBay) ⇒ à part', apart);
  dit(!par.E && !('E' in apart) && !par.F && !('F' in apart), 'M7 pas une vente (non payée, annulée) ⇒ ni comptée ni à part', Object.keys(par).concat(Object.keys(apart)));
  dit(rc && rc.total === 130.5 && rc.partiel === true && rc.frais === 19.5, 'M8 total 86,50 + 44 = 130,50 € « au moins » (3 à part), frais 19,50 €', rc && { total: rc.total, frais: rc.frais, partiel: rc.partiel });
  dit(E.recuParCommande(null, recu) === null && E.recuParCommande(cmd, null) === null, 'M9 commandes pas lues ⇒ null (l’écran garde sa lecture d’eBay), jamais 0');
  dit(/const RECU_EBAY = Object\.freeze\(\{ de: \(o\) => montantRecuEbay\(o\)/.test(app) && /recu=\{opts\.aller\?recuEbayDuCompte\(ref\):null\}/.test(app) && /if \(dev === 'EUR'\) return RECU_EBAY;/.test(app), 'M10 l’onglet passe LA règle de l’app (`montantRecuEbay`), aucune copie — un compte en euros garde RECU_EBAY (23 déc. : hors euro, `recuEbayEn`, égale en euros, audit-ebay-devise)');

  // ── E : §2.8, l'étiquette et le port ──
  const tab = (L('src/ecrans/EspaceEbay.jsx') || '').replace(/\/\/[^\n]*/g, '');
  const esp = (L('src/ebay/espace.js') || '').replace(/\/\/[^\n]*/g, '');
  const iRet = app.indexOf("{sec==='retours'&&<div"), bloc = iRet >= 0 ? app.slice(iRet, app.indexOf('\n', app.indexOf('</EbayActionCompte></div>}', iRet)) + 1) : '';
  const INTERDIT = /acheter_?etiquette|acheteretiquette|purchase.?label|shipping_?label|createShipping|applyFreeShipping\s*:\s*true|freeShipping\s*:\s*true|livraison gratuite/i;
  dit(tab && !INTERDIT.test(tab) && !INTERDIT.test(esp) && !INTERDIT.test(bloc), 'E1 l’onglet n’achète aucune étiquette et ne pose jamais « livraison gratuite » (§2.8)');
  dit(tab && !/appelerEbay|fetch\s*\(|\/api\/ebay/.test(tab) && !/appelerEbay|fetch\s*\(/.test(esp), 'E2 l’onglet n’appelle eBay pour rien : il range les écrans qui existent');
  const fr = L('src/i18n/langues/fr/espaceEbay.js') || '';
  const cmdR = Array.isArray(E.RUBRIQUES) ? E.RUBRIQUES.find((r) => r.cle === 'commandes') : null;
  dit(cmdR && cmdR.sec === 'ventes' && /\{sec==='ventes'&&<EbayVentes /.test(app), 'E3 la rubrique Commandes est l’écran des commandes d’eBay (`EbayVentes` : l’étiquette PRÉPAYÉE d’eBay, l’acheteur paie le port)');
  // ── V : le dessin v4 (Julien, 9 déc. : « assez brouillon ») : quatre cases, UNE liste icône + un mot, ni logo ni phrase ──
  const tabSrc = L('src/ecrans/EspaceEbay.jsx') || '';
  const espSrc = L('src/ebay/EspaceEbay.jsx') || '';
  const listees = Array.isArray(E.RUBRIQUES) ? E.RUBRIQUES.filter((r) => r.liste).map((r) => r.cle) : [];
  dit(JSON.stringify(listees) === JSON.stringify(['annonces', 'commandes', 'argent', 'acheteurs', 'retours', 'auto', 'analyse', 'stats', 'gerer', 'outils']), 'V1 la liste : Annonces, Commandes, Argent, Acheteurs, Retours, Automatismes, Analyse (lot ebay-analyse), Statistiques (lot ebay-stats), Gérer (lot ebay-gestion, 23 déc.), Stock et outils (lot ebay-complet, 22 déc.)', listees);
  const rubSrc = (tabSrc.match(/function Rubriques\([\s\S]*?\n}\n/) || [''])[0];   // (10 déc.) la règle vaut pour la LISTE des rubriques
  dit(/<LigneListe [^>]*fin="chevron"/.test(rubSrc) && !/sousTitre=|\bsous=\{/.test(rubSrc), 'V2 une rangée = une icône, UN mot, le chevron ; aucun sous-titre');
  // (11 déc. nuit, Julien : « tu peux faire encore mieux ») Chaque nombre UNE fois (§7) : à envoyer, en ligne, offres et messages
  // sont au bout de LEUR rangée ; les cases ne portent que ce qu'aucune rangée ne dit (à venir, versé du mois, observateurs), SU et
  // non nul, sans petite courbe ; jamais « Versé · rien lu ».
  const brAcc = (espSrc.match(/if \(typeof espace\.accueil === 'function'\) \{([\s\S]*?)\n    \}\n/) || ['', ''])[1];
  const clesCases = [...brAcc.matchAll(/cle: '([a-z]+)'/g)].map((m) => m[1]);
  dit(brAcc && clesCases.length && clesCases.every((k) => ['avenir', 'mois', 'observateurs'].includes(k)) && !/trace:/.test(brAcc) && !/moisPasLu/.test(brAcc) && /tot > 0/.test(brAcc) && /vm\.eur > 0/.test(brAcc),
    'V3 les cases de l’accueil : à venir · versé ce mois · observateurs, sus et non nuls, sans courbe — rien que les rangées disent déjà', clesCases);
  const parties = (tabSrc.match(/export const PARTIES = Object\.freeze\(\[([^\]]*)\]\)/) || ['', ''])[1].replace(/['\s]/g, '');
  dit(parties === 'annonces,ventes,echanges,chiffres' && /parEtat: true, retours: rendre\('retours'/.test(tabSrc), 'V3b quatre parties (Annonces · Ventes · Messages · Chiffres) ; Ventes par état, les retours et litiges dans leur case', parties);
  // (11 déc. nuit, Julien : « nul et incompréhensible ») L'ACCUEIL d'abord : la vue par défaut, UN plein « Publier un article »,
  // les rangées des parties ; une partie ouverte n'a plus le tableau au-dessus.
  const accueilSrc = tabSrc.replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
  const vAcc = accueilSrc.slice(accueilSrc.indexOf("corps = partie === 'accueil' ? ("), accueilSrc.indexOf(') : (', accueilSrc.indexOf("corps = partie === 'accueil' ? (")));
  const vPart = accueilSrc.slice(accueilSrc.indexOf(') : (', accueilSrc.indexOf("corps = partie === 'accueil' ? (")), accueilSrc.indexOf('else corps = ('));
  const fnAcc = (accueilSrc.match(/const accueil = React\.useCallback\(\(r\) => \{([\s\S]*?)\n  \}, \[/) || ['', ''])[1];
  // (20 déc., refonte — Julien : « c'est mal foutu ») L'accueil a la GRILLE des autres sites (§2.11) : une case par partie (CaseEbay,
  // `data-ebe-partie-choix`), le nombre de chaque partie DANS sa case (à envoyer, offres, messages), plus aucun nombre au bout d'une
  // rangée (le geste du moment seul garde son délai) ; LE plein « Publier » est dans la tête de l'accueil (`tete(true)`), une fois, jamais
  // dans celle d'une partie (`tete(false)`) ; un vendeur NEUF l'a dans l'accueil (sous sa phrase), la tête le cède alors (`neufVu`).
  const fnTete = (accueilSrc.match(/const tete = \(avecPublier\) => ([\s\S]*?)<\/header>;/) || ['', ''])[1];
  const fnCase = (accueilSrc.match(/function CaseEbay\([\s\S]*?\n}\n/) || [''])[0];
  dit(/useChoixSession\('vrm_ebe_partie', 'accueil', VUES\)/.test(tabSrc) && (fnTete.match(/variante="plein"/g) || []).length === 1 && /avecPublier && onPublier/.test(fnTete) && /\{tete\(true\)\}/.test(vAcc) && /\{tete\(false\)\}/.test(vPart) && !/tete\(true\)/.test(vPart)
    && (fnAcc.match(/variante="plein"/g) || []).length === 1 && /\{neuf && onPublier \? <div className="vrm-ebe-publier[^"]*" data-ebe-publier-plein=""><Bouton variante="plein"/.test(fnAcc) && /avecPublier && onPublier && !neufVu/.test(fnTete) && (vAcc.match(/variante="plein"/g) || []).length === 0 && (vPart.match(/variante="plein"/g) || []).length === 0
    && /rendre\('tableau'/.test(vAcc) && /<CaseEbay /.test(fnAcc) && /data-ebe-partie-choix=\{c\.partie/.test(fnCase) && /cle: 'ventes'[^\n]*partie: \['ventes'\]/.test(fnAcc) && /cle: 'offres', n: pret && t\.offres/.test(L('src/ebay/EspaceEbay.jsx') || '') && /cle: 'messages'[^\n]*ms\.n/.test(fnAcc)
    && (fnAcc.match(/valeur=\{/g) || []).length === 1 && /data-ebe-geste/.test(fnAcc) && /rendre\('tableau'/.test(vPart) && /data-ebe-accueil-retour/.test(vPart),
    // (23 déc., ebay « bande de chiffres ») Les nombres (à envoyer, offres, messages) sont dans la BANDE en haut de l'onglet, la même sur
    // l'accueil et dans chaque partie (`rendre('tableau'`) ; la case « Ventes » / « Offres » ouvre sa partie (« voir »).
    'V3c l’accueil par défaut : le geste du moment, la grille des parties, la bande de chiffres (accueil et parties), UN plein « Publier » dans la tête ; une partie seule avec « ‹ eBay »', { acc: vAcc.length, fn: fnAcc.length, part: vPart.length });
  dit(/\{!opts\.aller && (?:!\(lireEspacePage\(\)[^\n]*?\) && )?\['tableau'[^\n]*<TeteSite /.test(app) && /opts\.aller\?null:<GuidesEbay ids=\{\['offre'\]\}\/>/.test(app), 'V4 dans l’onglet : ni logo ni phrase d’en-tête (TeteSite, guides), un seul titre');

  // (11 déc., choix de Julien) Le geste du haut de l'accueil eBay est « Imprimer le bordereau » : eBay fournit l'étiquette
  // PRÉPAYÉE (§2.8), VRM n'achète rien. Jugé sur la clé et sa valeur dans les 5 langues, et l'icône d'imprimante.
  const frE = (L('src/i18n/langues/fr/espaceEbay.js') || '');
  const valFr = (frE.match(/"ebe\.accueil\.envoyer": "([^"]*)"/) || [])[1];
  const autres = ['en', 'es', 'it', 'de'].map((l) => (L(`src/i18n/langues/${l}/espaceEbay.js`) || '').match(/"ebe\.accueil\.envoyer": "([^"]*)"/));
  const ligneGeste = (tabSrc.match(/<LigneListe icone=\{<IconeV3 nom="([a-z]+)"\/>\} titre=\{tr\(un \? 'ebe\.accueil\.envoyer'/) || [])[1];
  dit(valFr === 'Imprimer le bordereau' && autres.every((m) => m && m[1] && !/^Envoyer/.test(m[1])) && ligneGeste === 'imprimer',
    'V5 le geste du haut de l’accueil eBay : « Imprimer le bordereau » (l’étiquette prépayée d’eBay), traduit, icône imprimante', { valFr, ligneGeste });

  // ── A : §3, aucune acceptation automatique ──
  const sansCom = gest.replace(/\/\/[^\n]*/g, '');
  dit(!/useEffect\([^\n]*agir\(/.test(sansCom), 'A1 aucun effet ne répond à une offre (accepter, contre-offre, refuser) tout seul');
  const agirF = (sansCom.match(/async function agir\(o,decision\)\{[\s\S]*?\n \}/) || [''])[0];
  const iConf = agirF.indexOf('if(!await confirm('), iCall = agirF.indexOf("call('repondreoffre'");
  dit(iConf > 0 && iCall > iConf, 'A2 la réponse à une offre part APRÈS SA confirmation, jamais avant');
  dit((sansCom.match(/agir\(o,'Accept'\)/g) || []).length === 1 && /onClick=\{\(\)=>agir\(o,'Accept'\)\}/.test(sansCom), 'A3 « Accepter » n’est appelé que par SON toucher');
  dit(!/repondreoffre|'Accept'|BestOfferAutoAccept/.test(tab + esp), 'A4 l’onglet ne touche ni à la réponse aux offres ni au seuil (les écrans d’Offres et d’Annonces le font)');

  // ── N : la navigation ──
  const secs = Array.isArray(E.RUBRIQUES) ? E.RUBRIQUES.map((r) => r.sec) : [];
  const manquent = secs.filter((s) => !(s === 'tableau' || app.includes("sec==='" + s + "'")));
  dit(secs.length >= 8 && !manquent.length, 'N1 chaque rubrique est une section de `rendreEbay` (rien de recopié)', manquent);
  dit(E.rubriqueDe(E.subDeSection('ventes')) && E.rubriqueDe(E.subDeSection('ventes')).cle === 'commandes' && E.subDeSection('compte') === null && E.rubriqueDe('vinted') === null, 'N2 une section demandée ⇒ SA rubrique ; « compte » suit son chemin ; un autre sub ⇒ le tableau du jour');
  dit(/tab==='ebay'&&<GardeEcran nom="ebay"[^\n]*<EspaceEbayEcran/.test(app) && /'plat_ebay','plat_vestiaire','ebay',/.test(app) && /if \(tab === 'ebay'\) return tr\('ebe\.titre'\)/.test(app), 'N3 l’onglet `ebay` est rendu, joignable par lien, titré');
  dit(/import\('\.\/ecrans\/EspaceEbay\.jsx'\)/.test(app) && !/^import[^\n]*EspaceEbay\.jsx/m.test(app), 'N4 l’écran est chargé à la demande (budget de démarrage)');
  const ann = L('src/natif/ecrans/Annonces.jsx') || '';
  dit(/data-eg-espace-ebay/.test(ann) && /\?tab=ebay/.test(ann), 'N5 joignable depuis Annonces sans la barre du bas');

  // ── L : Retours et litiges filtré sur eBay ──
  if (!LI || typeof LI.litigesDuSite !== 'function') dit(false, 'L0 `litigesDuSite` existe');
  else {
    const r = { etat: 'lu', cartes: [{ cle: 'v1', plateforme: 'vinted', titre: 'Nike Dunk' }, { cle: 'e1', plateforme: 'ebay', titre: 'Nike Dunk' }], anciennes: [{ cle: 'v2' }], plateformes: [{ site: 'vinted', etat: 'lu' }, { site: 'ebay', etat: 'lu' }], manques: [] };
    const f = LI.litigesDuSite(r, 'ebay');
    dit(f.cartes.length === 1 && f.cartes[0].cle === 'e1' && !f.anciennes.length && f.plateformes.length === 1 && !f.manques.length, 'L1 seulement les litiges eBay, par `plateforme` (même titre côté Vinted : écarté)', f);
    const g = LI.litigesDuSite({ ...r, plateformes: [{ site: 'vinted', etat: 'lu' }] }, 'ebay');
    dit(g.manques.length === 1 && g.plateformes[0].etat === 'passu', 'L2 eBay pas lu par l’écran ⇒ « pas su » nommé, jamais « aucun litige »', g.plateformes);
    dit(LI.litigesDuSite(undefined, 'ebay') === undefined && LI.litigesDuSite(r, null) === r, 'L3 sans filtre ou en lecture : tel quel');
  }
}

async function main() {
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, [fichier, avant, apres]] of Object.entries(MUTATIONS)) {
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebe-mut-'));
      cp.execSync(`git -C "${R}" ls-files -z src scripts | xargs -0 -I{} cp --parents "{}" "${d}"`, { stdio: 'ignore', shell: '/bin/bash' });
      try { fs.symlinkSync(path.join(R, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
      for (const f of ['src/ebay/espace.js', 'src/ecrans/EspaceEbay.jsx', 'src/i18n/langues/fr/espaceEbay.js', 'scripts/audit-espace-ebay.cjs']) {
        try { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.copyFileSync(path.join(R, f), path.join(d, f)); } catch (_) {}
      }
      for (const f of ['src/App.jsx', 'src/ebayGestion.jsx', 'src/litigesEcran.js', 'src/natif/ecrans/Annonces.jsx']) fs.copyFileSync(path.join(R, f), path.join(d, f));
      const p = path.join(d, fichier), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log('⚠️  mutation ' + nom + ' : motif absent'); rouges = -999; continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      let rouge = false;
      try { cp.execFileSync(process.execPath, [path.join(d, 'scripts/audit-espace-ebay.cjs')], { env: { ...process.env, VRM_RACINE: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      console.log((rouge ? '✅ mutation ' : '❌ mutation ') + nom + (rouge ? ' ⇒ rouge' : ' ⇒ reste VERTE (le contrôle ne la voit pas)'));
      if (rouge) rouges++;
      fs.rmSync(d, { recursive: true, force: true });
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(rouges === n ? `\n✅ ${n}/${n} mutations attrapées` : `\n❌ ${rouges}/${n} mutations attrapées`);
    process.exit(rouges === n ? 0 : 1);
  }
  if (MUT) { console.log('mutation inconnue'); process.exit(2); }
  await juger(R);
  console.log(ko ? `\n❌ audit-espace-ebay : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-espace-ebay : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
