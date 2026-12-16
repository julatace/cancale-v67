#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — ACHATS : TOUS LES TRANSPORTEURS, LE RETOUR PUIS L'ARGENT, LES POINTS RELAIS (1er déc. 2026, lot achats-suivi-complet)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « je veux vraiment tous les transporteurs pour chaque annonce » ; « fais vraiment le suivi du retour, ainsi que de
// l'argent dont je vais me faire rembourser » ; « le pourcentage de colis qui arrivent là-bas, le nombre de colis par point
// relais, le temps qu'ils mettent à arriver… des statistiques. Fais des choses bien et carrées. »
//
//  C. Le transporteur de chaque achat (src/transporteurAchat.js), EXÉCUTÉ sur les codes MESURÉS de ses lignes de suivi
//     (« MONDIAL », « CHRONOPOST », « BRT-SHOP-IT », « SEUR-SHOP-ES », « PRO-CARRIER », vide) et sur chaque transporteur
//     que VRM lit : un logo pour chacun ; rien ⇒ « pas encore dit » avec SA raison ; jamais « PRO-CARRIER » ni « autre ».
//  R. Le retour puis l'argent (src/argentARevenir.js) sur SON cas réel (forme mesurée : commande « finalisée », transaction
//     430, expédition « non réclamée - Retournée à l'expéditeur ») passé par la VRAIE règle du coût (`avecRemboursements`) :
//     retourné ⇒ à revenir = ce qu'il a payé ; e-mail de remboursement ⇒ remboursé (montant, date, arrivée prévue) ;
//     partiel ⇒ le reste ; total « au moins », jamais un faux 0.
//  P. Les points relais (src/statsPointsRelais.js) : un jeu de 14 colis COMPTÉ À LA MAIN (ci-dessous) — nombres, parts,
//     médianes, moyennes, pas retirés, répartition, filtres ; identité par identifiant ou adresse, JAMAIS par le nom.
//  L. `ligneAchat` porte l'identité du point (ligne du transporteur, sinon point Vinted ; le nom seul ne suffit pas).
//  B. Le branchement (texte) : tableau et rangée d'Achats, sections Achats et Statistiques, tuile d'Argent, 5 langues.
//
//  `node scripts/audit-achats-suivi-complet.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');

let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href); } catch (e) { return { _err: e.message }; } };
const J = 86400000;
const T0 = Date.parse('2026-11-01T08:00:00Z');

async function main() {
  const TA = await imp('src/transporteurAchat.js');
  const TV = await imp('src/transporteursVisuels.js');
  const AR = await imp('src/argentARevenir.js');
  const CN = await imp('src/coutAchatNet.js');
  const PR = await imp('src/statsPointsRelais.js');
  const ST = await imp('src/statsTransporteurs.js');
  dit(!TA._err && !AR._err && !PR._err && !ST._err, 'les modules se chargent', [TA._err, AR._err, PR._err, ST._err].filter(Boolean).join(' | '));
  if (TA._err || AR._err || PR._err || ST._err) return ko;

  // ── C. Le transporteur de chaque achat ───────────────────────────────────
  const ta = (o) => TA.transporteurAchat(o);
  const MESURES = [['MONDIAL', '87410001', 'mondialrelay'], ['CHRONOPOST', 'XW741000006TS', 'chronopost'], ['BRT-SHOP-IT', '123456789012345', 'brt'], ['SEUR-SHOP-ES', '12345678901234', 'seur']];
  for (const [code, su, cle] of MESURES) {
    const r = ta({ declares: [code], suivi: su });
    dit(r.dit && r.cle === cle && !!TV.marqueDuTransporteur(r.cle), `C1 code de trajet Vinted « ${code} » ⇒ ${cle}, avec son logo`, r);
  }
  const LISTE = { 'Mondial Relay': 'mondialrelay', 'Vinted Go': 'vinted', Chronopost: 'chronopost', 'Chrono Relais Europe': 'chronopost', Colissimo: 'colissimo', 'Relais Colis': 'relaiscolis', DPD: 'dpd', UPS: 'ups', InPost: 'mondialrelay', GLS: 'gls', 'Colis Privé': 'colisprive', 'Shop2Shop': 'shop2shop', DHL: 'dhl' };
  const mal = Object.entries(LISTE).filter(([n, c]) => { const r = ta({ declares: [n] }); return !(r.dit && r.cle === c && TV.marqueDuTransporteur(c)); });
  dit(mal.length === 0, `C2 chaque transporteur que VRM lit a sa clé et son logo (${Object.keys(LISTE).length})`, mal);
  const pro = ta({ declares: ['PRO-CARRIER'], suivi: 'CP123456789IE' });
  dit(pro.dit && !/PRO-CARRIER/i.test(pro.nom) && /Irlande/.test(pro.nom) && pro.cle == null, `C3 « PRO-CARRIER » n'est pas un nom : le pays lu dans le n° (« ${pro.nom} »)`, pro);
  const proSans = ta({ declares: ['PRO-CARRIER'], suivi: '' , etape: { step: 2 } });
  dit(!proSans.dit && proSans.raison === 'suivi-pas-lu', 'C3 « PRO-CARRIER » sans n° ⇒ pas encore dit (jamais recopié)', proSans);
  const transp = new Map([['1234567890123456', { suivi: '1234567890123456', carrier: 'vinted', etat: 'retire', lu: '2026-11-20T10:00:00Z' }]]);
  const vg = ta({ declares: [''], suivi: '1234567890123456', transp });
  dit(vg.dit && vg.cle === 'vinted' && vg.source === 'transporteur', 'C4 suivi sans code, le transporteur qui a RÉPONDU pour SON n° le nomme (Vinted Go)', vg);
  const autre = ta({ declares: ['autre'], suivi: '', etape: { step: 3 } });
  dit(!autre.dit && autre.raison === 'suivi-pas-lu', 'C5 « autre » (l\'e-mail de Vinted) ne nomme personne', autre);
  dit(ta({ declares: [], etape: { step: 1 } }).raison === 'pas-expedie', 'C6 payé, pas expédié ⇒ raison « pas-expedie »');
  dit(ta({ declares: [], suivi: 'ZZ99', etape: { step: 2 } }).raison === 'muet', 'C6 un n° lu sans transporteur nommé ⇒ raison « muet »');
  const cv = TA.couvertureTransporteurs([vg, autre, pro]);
  dit(cv.total === 3 && cv.dits === 2 && cv.raisons['suivi-pas-lu'] === 1, 'C7 couverture : dits sur total, raisons comptées', cv);

  // ── R. Le retour puis l'argent ───────────────────────────────────────────
  const achat = (x) => ({ transaction_id: 99410100, title: 'Paire banc', price: { amount: '38.50', currency_code: 'EUR' }, status: "Transaction finalisée - L'acheteur a validé la commande", date: '2026-11-10T10:00:00Z', ...x });
  const txnReel = { s: 430, ss: "Commande non réclamée - Retournée à l'expéditeur.rice", su: '2026-11-24T09:00:00Z' };
  const montantDe = (o) => { const n = Number(o.price && o.price.amount); return Number.isFinite(n) ? n : null; };
  const passe = (o, { remb = null, txn = txnReel } = {}) => {
    const L = CN.avecRemboursements([o], { remb, txn: () => txn, montantDe });
    return AR.suiviRetourAchat(L[0], { txn, remb: remb ? remb.get(String(o.transaction_id)) : null, paye: montantDe(L[0]) });
  };
  const r1 = passe(achat());
  dit(r1 && r1.etat === 'retourne' && r1.attenduC === 3850 && r1.payeC === 3850 && r1.retourAt === Date.parse(txnReel.su) && r1.preuve === 'vinted' && r1.rembourse.c == null,
    'R1 SON cas : commande « finalisée », transaction non réclamée ⇒ retourné, 38,50 € à revenir, reparti le jour de SA transaction', r1);
  const remb = new Map([['99410100', { tx: '99410100', montant: 38.5, estime: '2026-12-07', at: '2026-12-01T08:00:00Z' }]]);
  const r2 = passe(achat(), { remb });
  dit(r2 && r2.etat === 'rembourse' && r2.attenduC === 0 && r2.rembourse.c === 3850 && r2.rembourse.estime === '2026-12-07' && r2.rembourse.at === Date.parse('2026-12-01T08:00:00Z'),
    'R2 l\'e-mail « … a été remboursée » (même n°) ⇒ remboursé, montant, date, arrivée prévue lue', r2);
  const r3 = passe(achat(), { remb: new Map([['99410100', { tx: '99410100', montant: 30, estime: '', at: '2026-12-01T08:00:00Z' }]]) });
  dit(r3 && r3.etat === 'partiel' && r3.attenduC === 850 && r3.rembourse.c === 3000, 'R3 remboursé en partie ⇒ seul le reste est à revenir (8,50 €)', r3);
  const r4 = passe(achat({ status: 'Remboursement validé' }));
  dit(r4 && r4.etat === 'rembourse' && r4.attenduC === 0, 'R4 statut Vinted « Remboursement validé » + non réclamée ⇒ remboursé (pas « en attente »)', r4);
  dit(passe(achat(), { txn: { s: 450, ss: 'Commande livrée ! ', su: null } }) === null, 'R5 une commande livrée n\'est pas un retour');
  const r6 = AR.suiviRetourAchat(achat(), { txn: { s: 230, ss: "Commande expédiée et en cours d'acheminement ! " }, transporteur: { etat: 'retour_expediteur', etatAt: '2026-11-25T12:00:00Z' }, paye: 38.5 });
  dit(r6 && r6.etat === 'retourne' && r6.preuve === 'transporteur' && r6.retourAt === Date.parse('2026-11-25T12:00:00Z'), 'R6 le transporteur de SON n° dit « retour à l\'expéditeur » ⇒ retourné, sa date', r6);
  dit(AR.suiviRetourAchat(achat(), { txn: txnReel, transporteur: { etat: 'retire', etatAt: '2026-11-20T12:00:00Z' }, paye: 38.5 }) === null, 'R7 un retiré gagne toujours');
  const sansPrix = AR.suiviRetourAchat(achat({ transaction_id: 2, price: null }), { txn: txnReel, paye: null });
  const T = AR.argentARevenir([r1, sansPrix, r2]);
  dit(T.n === 2 && T.eurC === 3850 && T.connus === 1 && T.pasSu === 1 && T.revenus.n === 1 && T.revenus.eurC === 3850, 'R8 total : « au moins 38,50 € », 1 prix pas lu dit, 1 remboursé', T);
  dit(AR.argentARevenir([sansPrix]).eurC === null, 'R9 aucun montant su ⇒ null (« — »), jamais 0');
  dit(AR.argentARevenir([]).eurC === 0 && AR.argentARevenir([r2]).n === 0, 'R9 rien à revenir ⇒ 0 exact');

  // ── P. Les points relais — un jeu compté À LA MAIN ───────────────────────
  // payeAt (jours après le 1er nov.), expédié, au point, retiré (jours) ; pid / padr ; t ; cpt.
  const L = (j, exp, pt, rt, p, t = 'mondialrelay', cpt = 'compteA', x = {}) => ({ site: 'vinted', t, payeAt: T0 + j * J, expedieAt: exp == null ? null : T0 + exp * J, pointAt: pt == null ? null : T0 + pt * J, retireAt: rt == null ? null : T0 + rt * J, nonReclame: false, cpt, ...p, ...x });
  const PRESSE = { pid: 'id:mondialrelay:024680', padr: 'adr:12ruedesessais|35400', pn: 'Maison de la Presse', pa: '12 rue des Essais', pc: '35400', pv: 'Saint-Malo' };
  const PRESSE_ADR = { pid: '', padr: 'adr:12ruedesessais|35400', pn: 'MAISON PRESSE', pa: '12 rue des Essais', pc: '35400', pv: 'Saint-Malo' };
  const TABAC = { pid: '', padr: 'adr:3ruedubanc|22100', pn: 'Tabac du Banc', pa: '3 rue du Banc', pc: '22100', pv: 'Dinan' };
  const CONSIGNE = { pid: 'id:vinted:107232', padr: '', pn: 'Consigne Vinted Go', pa: '', pc: '', pv: '' };
  // Un AUTRE « Maison de la Presse » (même nom, autre ville) : jamais avec le premier.
  const PRESSE2 = { pid: '', padr: 'adr:1placedumarche|56000', pn: 'Maison de la Presse', pa: '1 place du Marché', pc: '56000', pv: 'Vannes' };
  const NOM_SEUL = { pid: '', padr: '', pn: 'Maison de la Presse', pa: '', pc: '', pv: '' };
  const JEU = [
    L(1, 2, 4, 5, PRESSE),                 // ach 2, ret 1
    L(2, 3, 6, 6.5, PRESSE),               // ach 3, ret 0.5
    L(3, 4, 5, 8, PRESSE_ADR),             // ach 1, ret 3 (même adresse ⇒ rejoint l'identifiant)
    L(4, 5, 9, null, PRESSE, 'mondialrelay', 'compteA', { nonReclame: true }), // ach 4, pas retiré
    L(5, 6, 8, 9, PRESSE, 'mondialrelay', 'compteB'),                           // ach 2, ret 1
    L(6, 7, 8, 10, TABAC, 'chronopost'),   // ach 1, ret 2
    L(7, 8, 10, 11, TABAC, 'chronopost'),  // ach 2, ret 1
    L(8, 9, 16, 18, TABAC, 'chronopost', 'compteB'), // ach 7, ret 2
    L(9, 10, 11, 11.25, CONSIGNE, 'vinted'),         // ach 1, ret 0.25
    L(10, null, 12, 13, CONSIGNE, 'vinted'),         // ach pas su (expédition pas lue), ret 1
    L(11, 12, 15, 16, PRESSE2),            // ach 3, ret 1
    L(12, 13, 14, 15, NOM_SEUL),           // point pas lu (le nom seul)
    L(13, 14, null, null, { pid: '', padr: '', pn: '', pa: '', pc: '', pv: '' }, 'pas-lu'), // rien
    L(40, 41, 43, 44, PRESSE),             // hors fenêtre 30 j
  ];
  const S = PR.statsPointsRelais({ lignes: JEU, de: T0, a: T0 + 30 * J });
  const pt = (cle) => (S.points.find((x) => x.cle === cle) || {});
  // À la main : 13 colis dans la fenêtre ; points : Presse St-Malo 5 (4 identifiant + 1 adresse), Tabac 3, Consigne 2,
  // Presse Vannes 1 ; 2 sans point lu.
  dit(S.total === 13 && S.pasLu === 2 && S.identifies === 11 && S.partiel === true, `P1 13 colis, 11 à un point identifié, 2 sans point lu (dit partiel) — ${S.total}/${S.identifies}/${S.pasLu}`, S);
  dit(S.points.map((x) => x.n).join(',') === '5,3,2,1' && pt('id:mondialrelay:024680').n === 5, 'P2 classement exact : 5 · 3 · 2 · 1 (l\'adresse rejoint SON identifiant)', S.points.map((x) => [x.cle, x.n]));
  dit(pt('id:mondialrelay:024680').part === 38.5 && pt('adr:3ruedubanc|22100').part === 23.1 && pt('id:vinted:107232').part === 15.4 && pt('adr:1placedumarche|56000').part === 7.7,
    'P3 parts sur TOUS les colis du filtre : 38,5 % · 23,1 % · 15,4 % · 7,7 %', S.points.map((x) => x.part));
  dit(S.points.filter((x) => /presse/i.test(x.nom)).length === 2 && pt('adr:1placedumarche|56000').ville === 'Vannes', 'P4 deux « Maison de la Presse » dans deux villes = deux points ; le nom seul n\'en fait aucun');
  const P = pt('id:mondialrelay:024680');
  // Acheminement : 2, 3, 1, 4, 2 ⇒ trié 1,2,2,3,4 ⇒ médiane 2, moyenne 2,4. Retrait : 1, 0,5, 3, 1 ⇒ 0,5 1 1 3 ⇒ médiane 1, moyenne 1,375 ⇒ 1,4.
  dit(P.acheminement.mediane === 2 && P.acheminement.moyenne === 2.4 && P.acheminement.n === 5, `P5 acheminement Presse : médiane 2 j, moyenne 2,4 j sur 5 (${P.acheminement.mediane}/${P.acheminement.moyenne})`, P.acheminement);
  dit(P.retrait.mediane === 1 && P.retrait.moyenne === 1.4 && P.retrait.n === 4, `P6 retrait Presse : médiane 1 j, moyenne 1,4 j sur 4 (${P.retrait.mediane}/${P.retrait.moyenne})`, P.retrait);
  dit(P.nonRetires === 1 && P.partNonRetires === 20, 'P7 pas retirés : 1 sur 5 = 20 %', P);
  const Tb = pt('adr:3ruedubanc|22100');
  // Tabac : ach 1, 2, 7 ⇒ médiane 2, moyenne 3,3 ; ret 2, 1, 2 ⇒ médiane 2, moyenne 1,7.
  dit(Tb.acheminement.mediane === 2 && Tb.acheminement.moyenne === 3.3 && Tb.retrait.mediane === 2 && Tb.retrait.moyenne === 1.7, 'P8 Tabac : acheminement 2 j (moy. 3,3), retrait 2 j (moy. 1,7)', Tb);
  const Cg = pt('id:vinted:107232');
  dit(Cg.acheminement.mediane == null && Cg.acheminement.n === 1 && Cg.acheminement.sur === 2, 'P9 moins de 3 mesures ⇒ « — » et « 1 mesuré sur 2 » (jamais un chiffre sur 1 colis)', Cg.acheminement);
  // Répartition (tous les colis aux deux dates, fenêtre) : 2,3,1,4,2,1,2,7,1,3,1 ⇒ [0,1):0 [1,2):4 [2,3):3 [3,4):2 [4,5):1 [5,7):0 [7,+):1
  dit(S.repartition.map((c) => c.n).join(',') === '0,4,3,2,1,0,1' && S.mesures === 11, `P10 répartition des temps d'acheminement exacte (${S.repartition.map((c) => c.n).join(',')})`, S.repartition);
  // Tous : acheminement trié 1,1,1,2,2,2,3,3,4,7 + 1 (pas lu exclu car point null) : la ligne 13 n'a pas d'arrivée ⇒ 11 mesures.
  dit(S.acheminement.n === 11 && S.acheminement.mediane === 2 && S.nonRetires === 1, 'P11 ensemble : médiane 2 j sur 11, 1 pas retiré', S.acheminement);
  const Sc = PR.statsPointsRelais({ lignes: JEU, de: T0, a: T0 + 30 * J, transporteur: 'chronopost' });
  dit(Sc.total === 3 && Sc.points.length === 1 && Sc.points[0].part === 100, 'P12 filtre transporteur : Chronopost seul ⇒ 3 colis, 1 point, 100 %', Sc);
  const Sb = PR.statsPointsRelais({ lignes: JEU, de: T0, a: T0 + 30 * J, compte: 'compteB' });
  dit(Sb.total === 2 && Sb.points.map((x) => x.n).join(',') === '1,1', 'P13 filtre compte : compteB ⇒ 2 colis, deux points', Sb);
  const St = PR.statsPointsRelais({ lignes: JEU });
  dit(St.total === 14 && St.points[0].n === 6, 'P14 « tout » : 14 colis, la Presse en a 6', St.points.map((x) => x.n));
  dit(PR.statsPointsRelais({ lignes: null }) === null, 'P15 rien de publié ⇒ null (« ouvre Achats »), jamais une liste vide');
  const lien = PR.lienCartePoint({ nom: 'Maison de la Presse', rue: '12 rue des Essais', cp: '35400', ville: 'Saint-Malo' });
  dit(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/.test(lien) && /12%20rue%20des%20Essais/.test(lien) && PR.lienCartePoint({ nom: 'X' }) === '', 'P16 le lien ouvre le point sur la carte (adresse lue) ; sans adresse, aucun lien', lien);
  const id1 = PR.identitePoint({ carrier: 'mondialrelay', pointId: '024680', rue: '12 rue des Essais', cp: '35400' });
  const id2 = PR.identitePoint({ rue: 'Maison de la Presse', cp: '35400' });
  dit(id1.pid === 'id:mondialrelay:024680' && id1.padr === 'adr:12ruedesessais|35400' && !id2.pid && !id2.padr, 'P17 identité : identifiant + adresse lus ; un nom sans n° de rue n\'est pas une adresse', [id1, id2]);

  // ── L. ligneAchat porte l'identité du point ──────────────────────────────
  const la1 = ST.ligneAchat({ tr: { cle: 'vinted', nom: 'Vinted Go' }, payeAt: T0, ligne: { carrier: 'vinted', etat: 'retire', etatAt: '2026-11-05T10:00:00Z', lieuNom: 'Consigne', lieuRue: '10 rue du Bois', lieuVille: 'Saint-Malo', pointId: '107232' }, compte: 'compteA' });
  dit(la1.pid === 'id:vinted:107232' && la1.padr === 'adr:10ruedubois|~saintmalo' && la1.cpt === 'compteA', 'L1 ligne du transporteur : identifiant et adresse du point, le compte', la1);
  const la2 = ST.ligneAchat({ tr: { cle: 'mondialrelay', nom: 'Mondial Relay' }, payeAt: T0, ligne: null, lieu: { nom: 'Tabac du Banc', rue: '3 rue du Banc', cp: '22100', ville: 'Dinan' } });
  dit(la2.pid === '' && la2.padr === 'adr:3ruedubanc|22100' && la2.pn === 'Tabac du Banc', 'L2 sans ligne du transporteur : le point écrit par Vinted (adresse)', la2);
  const la3 = ST.ligneAchat({ tr: null, payeAt: T0, ligne: null, lieu: { nom: 'Maison de la Presse' } });
  dit(!la3.pid && !la3.padr, 'L3 le nom seul ⇒ aucune identité (compté « sans point lu »)', la3);
  dit(['pid', 'padr', 'pn', 'pa', 'pc', 'pv', 'cpt'].every((k) => ST.CHAMPS_PUB_TRANSP.includes(k)) && !ST.CHAMPS_PUB_TRANSP.some((k) => /titre|title|suivi|prix|montant/i.test(k)), 'L4 la publication garde le point et le compte, jamais titre, n° ni montant');

  // ── E. Les n° écrits mais pas extraits (revue de données du 1er déc. : sujets et étiquettes rangés sans n°) ─────────
  const SC = await imp('api/_lib/suivi-colis.js'), TP = await imp('api/_lib/transporteur-pdf.js');
  // Formes RÉELLES des sujets (chiffres inventés) : Chronopost « Votre colis  est en chemin <15 chiffres> » / « <14 chiffres + lettre> ».
  dit(SC.suiviDuSujet('Votre colis  est en chemin 123456789012345') === '123456789012345' && SC.suiviDuSujet('Votre colis  est en chemin 12345678901234A') === '12345678901234A',
    'E1 sujet Chronopost « est en chemin <n°> » : le n° est lu (avant : rien)');
  dit(SC.suiviDuSujet("Ton colis arrive aujourd'hui ! #4200000000000006") === '4200000000000006', 'E1 sujet Vinted Go « #<n°> » : lu (règle d\'avant gardée)');
  dit(['Votre colis est en route !', 'Bug application mondial relais', 'Mondial Relay - Vérification de votre compte', 'Votre colis est en chemin'].every((x) => SC.suiviDuSujet(x) === ''), 'E2 un sujet sans n° n\'en invente aucun');
  dit(SC.avecSuiviDuSujet({ subject: 'Votre colis  est en chemin 123456789012345', status: 'transit', carrier: 'chronopost' }).suivi === '123456789012345', 'E3 la ligne rangée sans n° le reçoit à la lecture (identité seulement)');
  const pdf = (x) => TP.decisionTexteBordereau(x);
  dit(pdf("MONDIAL RELAY  N° d'expédition : 12 345 678  DINAN").s === '12345678' && pdf('Mondial Relay Colis 1234 5678').s === '12345678', 'E4 étiquette Mondial Relay : le n° imprimé en groupes après « expédition / colis » est lu');
  dit(pdf('Mondial Relay 12 345 678 Tel 06 12 345 678').s === '' && pdf('Mondial Relay').s === '', 'E5 sans le mot qui l\'annonce, aucun n° deviné ⇒ « n° pas encore lu »');
  dit(/envois\.sansNumero/.test(lire('src/SuiviEnvoi.jsx')) && /"envois\.sansNumero": "n° de suivi pas encore lu"/.test(lire('src/i18n/langues/fr/envois.js')), 'E6 une étiquette lue sans n° se dit « n° de suivi pas encore lu » (jamais rien)');

  // ── B. Le branchement ─────────────────────────────────────────────────────
  const C = lire('src/ecrans/Comptabilite.jsx'), AT = lire('src/natif/ecrans/AchatsTableau.jsx');
  dit((C.match(/transporteurAchat\(\{/g) || []).length >= 3, 'B1 Achats (tableau, rangée, publication) lisent LA règle du transporteur d\'un achat');
  dit(/cle: 'pas-dit', raison: trA\.raison/.test(C) && /data-achat-transporteur-raison/.test(AT) && /tr\('asc\.pasDit'\)/.test(C), 'B2 « Pas encore dit » et SA raison, au tableau comme à la rangée');
  // (14 déc., Julien : « tu mets deux fois la même chose dans les achats ») Achats ne monte plus la carte « Argent à revenir » :
  // ces achats sont sous « Argent à vérifier » (une seule place) ; Argent la garde (B5).
  dit(!/<ArgentARevenir suivis=\{retoursArgent\}/.test(C.replace(/\{\/\*[\s\S]*?\*\/\}/g, '')) && /<PointsRelaisAchats( v3=\{vitrineAchats\})?\/>/.test(C), 'B3 Achats montre « Points relais » et ne redit pas « Argent à revenir » (une seule place)');
  dit(/<PointsRelais lignes=\{PR\}/.test(lire('src/natif/ecrans/StatsTransporteurs.jsx')) && /pointsRelais=\{pubT\.achats\}/.test(lire('src/aujourdhui/StatsBranche.jsx')), 'B4 Statistiques → Transporteurs montre les points relais');
  dit(/<ArgentARevenirTuile P=\{aRevenir\}/.test(lire('src/ecrans/Compta.jsx')), 'B5 Argent montre « Argent à revenir »');
  const langues = ['fr', 'en', 'es', 'it', 'de'].filter((l) => /"rv\.titre"/.test(lire(`src/i18n/langues/${l}/achatsSuiviComplet.js`)) && /achatsSuiviComplet/.test(lire(`src/i18n/langues/${l}.js`)));
  dit(langues.length === 5, `B6 les textes en 5 langues (${langues.join(',')})`);

  console.log(`\n${ko ? '❌' : '✅'} audit-achats-suivi-complet : ${ok} verts, ${ko} rouges`);
  return ko;
}

// ── --prouve : chaque mutation doit rougir ─────────────────────────────────────
const MUTATIONS = [
  ['BRT inconnu', 'src/transporteursVisuels.js', "if (/^brt\\b/.test(s)) return 'brt';", ''],
  ['PRO-CARRIER recopié comme un nom', 'src/transporteursVisuels.js', '|pro[\\s_-]*carrier)$/i', ')$/i'],
  ['un nom lu sans logo tenu pour « pas dit »', 'src/transporteurAchat.js', 'if (t && (t.cle || t.nom)) return', 'if (t && t.cle) return'],
  ['raison toujours la même', 'src/transporteurAchat.js', "const raison = str(suivi) ? 'muet' : step != null && step <= 1 ? 'pas-expedie' : 'suivi-pas-lu';", "const raison = 'suivi-pas-lu';"],
  ['retour : statut remboursé ignoré', 'src/argentARevenir.js', "const remboursement = o._rembourse || /annul|rembours|refus/i.test(str(o.status)) ? 'rembourse' : null;", "const remboursement = o._rembourse ? 'rembourse' : null;"],
  ['retour : partiel compté entier', 'src/argentARevenir.js', "etat === 'partiel' ? (payeC != null && rembC != null ? Math.max(0, payeC - rembC) : null) : payeC", 'payeC'],
  ['total : 0 quand rien n\'est su', 'src/argentARevenir.js', 'connus.length ? connus.reduce((t, x) => t + x.attenduC, 0) : null', 'connus.reduce((t, x) => t + x.attenduC, 0)'],
  ['points : le nom fait l\'identité', 'src/statsPointsRelais.js', "const k = cleDe(x);", "const k = cleDe(x) || (x.pn ? 'nom:' + x.pn : '');"],
  ['points : l\'adresse ne rejoint pas l\'identifiant', 'src/statsPointsRelais.js', "x.pid || (x.padr ? (idsParAdr.has(x.padr) && idsParAdr.get(x.padr).size === 1 ? [...idsParAdr.get(x.padr)][0] : x.padr) : '')", "x.pid || x.padr"],
  ['points : part sur les seuls identifiés', 'src/statsPointsRelais.js', 'part: pct(X.length, total),', 'part: pct(X.length, total - pasLu),'],
  ['points : médiane = moyenne', 'src/statsPointsRelais.js', 'const med = n % 2 ? v[(n - 1) / 2] : (v[n / 2 - 1] + v[n / 2]) / 2;', 'const med = v.reduce((t, x) => t + x, 0) / n;'],
  ['points : seuil de 3 retiré', 'src/statsPointsRelais.js', 'if (n < MIN_COLIS) return', 'if (n < 1) return'],
  ['points : classe ouverte oubliée', 'src/statsPointsRelais.js', '[5, 7], [7, null]]', '[5, 7]]'],
  ['ligneAchat sans point', 'src/statsTransporteurs.js', 'point, ...pointDeLigne(l, lieu, tr), cpt:', 'point, cpt:'],
  ['sujet : « en chemin » ignoré', 'api/_lib/suivi-colis.js', '|| SUIVI_SUJET_FIN.exec(String(sujet || \'\'))', ''],
  ['pdf : groupes ignorés', 'api/_lib/transporteur-pdf.js', '(\\d{8}|\\d{2} \\d{3} \\d{3}|\\d{4} \\d{4})', '(\\d{8})'],
  ['tableau : pas encore dit tombe', 'src/ecrans/Comptabilite.jsx', ": { nom: tr('asc.pasDitCourt'), logo: <LogoInconnu taille={18}/>, cle: 'pas-dit', raison: trA.raison },", ': null,'],
];
function prouve() {
  let attrapees = 0;
  MUTATIONS.unshift(['(témoin : copie non mutée, doit rester VERTE)', 'package.json', '', '']);
  const FICHIERS = ['src/transporteursVisuels.js', 'src/transporteurAchat.js', 'src/argentARevenir.js', 'src/coutAchatNet.js', 'src/statsPointsRelais.js', 'src/statsTransporteurs.js',
    'src/ecrans/Comptabilite.jsx', 'src/ecrans/Compta.jsx', 'src/natif/ecrans/AchatsTableau.jsx', 'src/natif/ecrans/StatsTransporteurs.jsx', 'src/aujourdhui/StatsBranche.jsx', 'src/SuiviEnvoi.jsx', 'package.json'];
  for (const [nom, fichier, de, vers] of MUTATIONS) {
    // L'arbre copié en entier (src, api : les modules s'importent entre eux), en mémoire quand c'est possible (disque partagé).
    const t = fs.mkdtempSync(path.join(fs.existsSync('/dev/shm') ? '/dev/shm' : os.tmpdir(), 'asc-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true, filter: (x) => !/node_modules|\.zip$|\.png$|\.jpe?g$|\.woff2?$|\.onnx$|\.wasm$/.test(x) });
    for (const f of FICHIERS) { fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); try { fs.copyFileSync(path.join(RACINE, f), path.join(t, f)); } catch (_) {} }
    const p = path.join(t, fichier); const s = fs.readFileSync(p, 'utf8');
    const m = s.replace(de, vers);
    if (!de) { const r0 = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' }); console.log(`${r0.status === 0 ? '✅' : '❌'} témoin : la copie non mutée est ${r0.status === 0 ? 'verte' : 'ROUGE (copie incomplète)'}`); if (r0.status === 0) attrapees++; fs.rmSync(t, { recursive: true, force: true }); continue; }
    if (m === s) { console.log(`⚠️ mutation « ${nom} » : motif absent`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, m);
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'attrapée' : 'PAS attrapée'}`);
    if (rouge) attrapees++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`\n${attrapees === MUTATIONS.length ? '✅' : '❌'} --prouve : ${attrapees}/${MUTATIONS.length} mutations attrapées`);
  process.exit(attrapees === MUTATIONS.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouve();
else main().then((n) => process.exit(n ? 1 : 0), (e) => { console.error(e); process.exit(1); });
