#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-ext-bravo-bilan (23 déc., ext. 5.791 `bilanplus` `bravovente`) — LE VRAI background.js (`_fond-vm.cjs`)
//  Julien (23 déc.) : « chaque lundi, cette semaine VRM a republié N articles, envoyé N messages, accepté N offres… et t'a fait
//  gagner ~X h » ; le CHIFFRE D'AFFAIRES de la semaine en clair UNE fois par semaine (Gratuit et 9,99 € compris, calculé dans
//  l'extension, jamais envoyé) ; « Bravo pour ta vente » à une vente prouvée, et DE TEMPS EN TEMPS une proposition d'offre.
//  « C'est ça, faut pas spammer, faut que ça soit bien fait. »
//   L1  la semaine PASSÉE (vrai fond, fausse base à la vraie forme) : republiés, messages, offres acceptées (deux navigateurs,
//       une fois chacune), ventes PROUVÉES ; temps gagné = la formule BS_MINUTES ; CA = la somme des prix (objet `{amount}`) des
//       ventes prouvées de la semaine, en euros ; une vente en dollars écartée et comptée à part ; un prix illisible ⇒ « au
//       moins » ; une commande non prouvée jamais comptée ;
//   L2  le CA ne quitte jamais ce Chrome : aucune écriture à la base (ni `vrm_semaine_`, ni `vrm_bravo_`, ni aucune autre) ni
//       appel à vrm.center ne porte la somme ni un prix ; la ligne de tous les jours (`bilanSemaineGarde`) n'a pas de CA ;
//   L3  la carte du lundi : montrée tant que SON « OK » n'est pas rangé (au serveur) ; « OK » ⇒ plus cette semaine ; état
//       illisible ⇒ pas de carte (jamais deux fois) ; le message `etat` du panneau la porte sur l'onglet Vinted ;
//   B1  `bravoDecider` (pur) : aucune proposition au 19,99 € et plus, au propriétaire, sans offre exigée, offre pas lue, pendant
//       un travail du robot, après « Ne plus me proposer » ; au plus une par 7 jours (jamais deux jours de suite) ; 2 « Plus
//       tard » ⇒ 30 jours de silence puis UNE question ; question déjà posée ⇒ plus rien ;
//   B2  vrai fond : une vente neuve (n° jamais vu, < 48 h) entre dans la file SANS aucun prix ; la 1re lecture d'un compte ne
//       fait que noter ; la proposition est réservée au SERVEUR avant d'être dite (écriture ratée ⇒ aucune) ; décidée une fois
//       par vente ; robot au travail ⇒ la bulle attend ; 60 jours d'une vente par jour ⇒ au plus 9 propositions, jamais deux
//       à moins de 7 jours ; au 19,99 € : aucune, aucune écriture ;
//   B3  les réponses : 2 « Plus tard » ⇒ question 30 j après ; « garder » ⇒ reprend ; deux « Plus tard » encore ⇒ plus jamais ;
//       « Ne plus me proposer » ⇒ plus jamais ; « Me reproposer » (Paramètres) ⇒ reprend ;
//   B4  le message `etat` : la bulle ne porte aucun montant (ni prix, ni CA), pour toutes les offres.
//  `--prouve` : chaque garde réaffaiblie dans une copie de background.js ⇒ rouge. `--src <fichier>` : juger une autre copie
//  (preuve sur le code d'avant).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource();
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const J = 864e5;
const OWNER = '0b1c2d3e-4f50-4617-8899-aabbccddeeff';
const UID = '111';
// Lundi 28 déc. 2026, 9 h : la semaine passée va du lundi 21 au lundi 28.
const NOW = new Date(2026, 11, 28, 9, 0).getTime();
const LUN = new Date(2026, 11, 21).getTime();

function base() {
  const L = {};
  const iso = (t) => new Date(t).toISOString();
  // Deux navigateurs : la même offre acceptée vue des deux côtés compte UNE fois.
  L[`journal_vrm_${UID}_aaaaaaaaaaaaaaaa`] = { e: [
    { s: 'republiee', t: LUN + J, a: '9001', b: '1010' }, { s: 'republiee', t: LUN + 2 * J, a: '9002', b: '1011' }, { s: 'republiee', t: LUN - 3 * J, a: '9003', b: '1012' },
    { s: 'offre_acceptee', t: LUN + J + 1000, a: '1001', x: '7001' }, { s: 'offre_acceptee', t: LUN + 3 * J, a: '1002', x: '7002' }, { s: 'offre_refusee', t: LUN + 3 * J, a: '1003', x: '7003' },
    { s: 'offre_acceptee', t: LUN - 2 * J, a: '1004', x: '7004' }] };
  L[`journal_vrm_${UID}_bbbbbbbbbbbbbbbb`] = { e: [{ s: 'offre_acceptee', t: LUN + J + 1000, a: '1001', x: '7001' }, { s: 'offre_acceptee', t: LUN + 4 * J, a: '1005', x: '7005' }] };
  L[`favoris_reponses_${UID}_aaaaaaaaaaaaaaaa`] = { uid: UID, e: [{ t: LUN + J, i: '1001', a: '501' }, { t: LUN + 2 * J, i: '1002', a: '502' }, { t: LUN + 5 * J, i: '1003', a: '503' }, { t: LUN - J, i: '1009', a: '509' }] };
  // Les commandes vendues : le prix est un OBJET { amount, currency_code } (la vraie forme).
  const orders = [
    { transaction_id: 8001, date: iso(LUN + J + 3600000), title: 'Nike Air Max 90', price: { amount: '45.00', currency_code: 'EUR' } },
    { transaction_id: 8002, date: iso(LUN + 2 * J), title: 'Nike Air Max 90', price: { amount: '62.50', currency_code: 'EUR' } },
    { transaction_id: 8003, date: iso(LUN + 3 * J), title: 'Nike Air Max 90', price: { amount: '30.00', currency_code: 'USD' } },   // autre devise : écartée, dite
    { transaction_id: 8004, date: iso(LUN + 4 * J), title: 'Nike Air Max 90', price: { amount: '', currency_code: 'EUR' } },        // prix illisible : « au moins »
    { transaction_id: 8005, date: iso(LUN + 5 * J), title: 'Nike Air Max 90', price: { amount: '999.00', currency_code: 'EUR' } },  // NON prouvée : jamais
    { transaction_id: 8006, date: iso(LUN - 2 * J), title: 'Nike Air Max 90', price: { amount: '77.00', currency_code: 'EUR' } },   // semaine d'avant
  ];
  L[`harvest_${UID}_orders_sold`] = { capturedAt: iso(NOW), payload: { my_orders: orders } };
  for (const o of orders) L[`harvest_${UID}_txn_${o.transaction_id}`] = { capturedAt: iso(NOW), payload: { transaction: { id: o.transaction_id, item_id: 1000 + (o.transaction_id % 100), buyer: { id: 500 + (o.transaction_id % 100) } } } };
  return L;
}
const PROUVEES = new Set(['8001', '8002', '8003', '8004', '8006']);
function monter(opts = {}) {
  const f = faireFond({ src: SRC, lignes: opts.lignes || base(), connecte: UID, store: { vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 365 * J }, ...(opts.store || {}) },
    lectureKO: opts.lectureKO || (() => false), ecritureKO: opts.ecritureKO || (() => false), vrm: opts.vrm || null });
  f.ctx.lireVentesProuvees = async () => ({ tx: new Set(opts.prouvees || PROUVEES), vendus: new Set() });
  f.ctx.compteConnecte = async () => UID;
  vm.runInContext(`Date.now = () => ${opts.maintenant || NOW};`, f.ctx);
  return f;
}
const figer = (f, t) => vm.runInContext(`Date.now = () => ${t};`, f.ctx);
const fn = (f, n) => typeof f.ctx[n] === 'function';
const abonnement = (plan, extra = {}) => ({ ok: true, obligatoire: true, proprietaire: false, plan, droits: { comptesVinted: 5, kops: plan === 'pro', filigrane: plan === 'pro', numerosVrm: plan === 'pro', achatsRelies: plan === 'pro', plateformes: plan === 'pro' ? null : ['vinted'] },
  quotas: plan === 'gratuit' ? { republication: { utilise: 1, plafond: 5, periode: 'mois', cle: 'M2026-12' }, favori: { utilise: 1, plafond: 10, periode: 'semaine', cle: 'S2026-12-21' }, offre: { utilise: 0, plafond: 2, periode: 'jour', cle: 'D2026-12-28' } } : null, comptesVinted: null, ...extra });
const offreLue = (plan, extra = {}) => ({ etat: 'lu', plan, quotas: null, comptes: null, droits: {}, at: NOW, proprietaire: false, ...extra });
// Toutes les écritures faites par l'extension pendant l'essai (lignes nouvelles ou changées) et tous les appels à vrm.center.
const ecrits = (f, avant) => Object.entries(f.lignes).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(avant[k])).map(([k, v]) => [k, v]);

(async () => {
  const ESSENTIELLES = ['bilanLundiTick', 'lundiPourCarte', 'lundiLu', 'bravoDecider', 'bravoNouvelles', 'bravoPourCarte', 'bravoRepondre', 'bsCaSemaine', 'bsTempsGagne'];
  { const f = monter(); const manque = ESSENTIELLES.filter((n) => !fn(f, n)); dit(!manque.length, 'le fond sait faire la carte du lundi et « Bravo » (' + ESSENTIELLES.length + ' fonctions)', manque); if (manque.length) return fin(); }

  // ── L1 / L2 — la semaine passée, calculée par le vrai fond ──
  let f = monter();
  const avant = JSON.parse(JSON.stringify(f.lignes));
  await f.ctx.bilanSemaineTick(NOW);
  const cache = (await f.ctx.chrome.storage.local.get('vrmBilanLundi')).vrmBilanLundi || {};
  const L = cache[UID];
  dit(L && L.de === LUN, 'L1 la carte du lundi est la semaine PASSÉE (lundi 21 → lundi 28)', L && L.de);
  dit(L && L.republications === 2 && L.messages === 3, 'L1 republiés = 2, messages aux favoris = 3 (la semaine d’avant ne compte pas)', L && [L.republications, L.messages]);
  dit(L && L.offres === 3, 'L1 offres acceptées = 3 (vue de deux navigateurs : une fois ; une refusée, une d’avant : non)', L && L.offres);
  dit(L && L.ventes === 4, 'L1 ventes = 4 PROUVÉES de la semaine (la non prouvée et celle d’avant : non)', L && L.ventes);
  dit(L && L.temps && L.temps.min === 2 * 4 + 3 * 1 + 3 * 1 && L.temps.auMoins === false, 'L1 temps gagné = 2 × 4 min + 3 × 1 min + 3 × 1 min = 14 min (la formule BS_MINUTES)', L && L.temps);
  dit(L && L.ca && L.ca.c === 10750 && L.ca.autres === 1 && L.ca.manque === 1 && L.ca.auMoins === true && L.ca.n === 4, 'L1 CA = 45,00 + 62,50 = 107,50 € « au moins » (1 vente en dollars écartée, 1 prix illisible) ; la non prouvée (999 €) jamais', L && L.ca);
  const sem = f.lignes[`vrm_semaine_${UID}`];
  dit(sem && !('ca' in sem) && !/10750|107[.,]5|45[.,]0|62[.,]5|999/.test(JSON.stringify(sem)), 'L2 la ligne `vrm_semaine_` (serveur) ne porte ni CA ni prix', sem);
  const tout = JSON.stringify(ecrits(f, avant)) + JSON.stringify(f.j.vrmApi || []);
  dit(!/10750|107[.,]5|"prixC"|"ca"\s*:|62[.,]5/.test(tout), 'L2 aucune écriture à la base ni appel à vrm.center ne porte la somme ou un prix', tout.slice(0, 300));
  const g = await f.ctx.bilanSemaineGarde(UID, NOW);
  dit(g && !('ca' in g), 'L2 la ligne de tous les jours (`bilanSemaineGarde`) n’a aucune somme', g && Object.keys(g));
  // Les règles du CA, une à une.
  const ca = (v, c) => JSON.parse(JSON.stringify(f.ctx.bsCaSemaine(v, LUN, LUN + 7 * J, c)));
  dit(ca([{ ts: LUN + J, prixC: null, devise: 'EUR' }], true).c === null, 'L1 rien de lu et une part qui manque ⇒ « — » (jamais « au moins 0 € »)');
  dit(ca([], true).c === 0 && ca([], true).auMoins === false, 'L1 rien vendu, tout lu ⇒ 0 € (un vrai zéro)');
  dit(ca([{ ts: LUN + J, prixC: 1000, devise: 'EUR' }], false).auMoins === true, 'L1 liste qui ne remonte pas au lundi ⇒ « au moins »');
  dit(ca(null).c === null, 'L1 ventes pas lues ⇒ null (« — »)');
  dit(f.ctx.bsTempsGagne({ republications: null, messages: null, offres: null }).min === null && f.ctx.bsTempsGagne({ republications: 1, messages: null, offres: 0 }).auMoins === true, 'L1 temps gagné : tout pas su ⇒ « — » ; une part pas sue ⇒ « au moins »');

  // ── L3 — la carte du lundi, une fois par semaine ──
  let c = await f.ctx.lundiPourCarte(UID, NOW);
  dit(c && c.ca && c.ca.c === 10750 && c.offres === 3 && c.temps && c.temps.min === 14, 'L3 la carte du lundi porte les nombres et le CA (la seule place)', c);
  const r = await f.envoyer({ from: 'vrm-badge', action: 'etat' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0, id: f.ctx.chrome.runtime.id });
  dit(r && r.site && r.site.lundi && r.site.lundi.de === LUN, 'L3 le message `etat` du panneau porte la carte sur l’onglet Vinted', r && r.site && r.site.lundi);
  const lu = await f.ctx.lundiLu(UID, LUN);
  dit(lu && lu.ok && f.lignes[`vrm_bravo_${OWNER}`] && f.lignes[`vrm_bravo_${OWNER}`].lundi[UID] === LUN, 'L3 « OK » est rangé AU SERVEUR (`vrm_bravo_{compte VRM}`)', f.lignes[`vrm_bravo_${OWNER}`]);
  c = await f.ctx.lundiPourCarte(UID, NOW + 2 * J);
  dit(c === null, 'L3 après « OK » : plus de carte cette semaine', c);
  { const f4 = monter(); f4.lignes[`vrm_bravo_${OWNER}`] = { lundi: { [UID]: LUN } }; await f4.ctx.bilanSemaineTick(NOW); const c4 = await f4.ctx.lundiPourCarte(UID, NOW);
    dit(c4 === null, 'L3 « OK » donné sur un AUTRE navigateur (rangé au serveur) ⇒ pas de carte ici non plus', c4); }
  { const f2 = monter({ lectureKO: (u) => /vrm_bravo_/.test(u) }); await f2.ctx.bilanSemaineTick(NOW); dit(await f2.ctx.lundiPourCarte(UID, NOW) === null, 'L3 état illisible ⇒ aucune carte (jamais deux fois)'); }
  { const f3 = monter({ maintenant: NOW + 7 * J }); f3.lignes[`vrm_bravo_${OWNER}`] = { lundi: { [UID]: LUN } }; await f3.ctx.bilanSemaineTick(NOW + 7 * J); const c3 = await f3.ctx.lundiPourCarte(UID, NOW + 7 * J); dit(c3 && c3.de === LUN + 7 * J, 'L3 la semaine suivante : une nouvelle carte (la sienne)', c3 && c3.de); }

  // ── B1 — `bravoDecider`, pur ──
  const D = (etat, ctx) => f.ctx.bravoDecider(etat, Object.assign({ maintenant: NOW }, ctx));
  dit(D({}, { plan: 'gratuit' }) === 'extension' && D({}, { plan: 'extension' }) === 'pro' && D({}, { plan: 'solo' }) === 'pro', 'B1 Gratuit ⇒ les automatismes (9,99 €) ; 9,99 € ⇒ le bénéfice (19,99 €)');
  dit(D({}, { plan: 'pro' }) === null && D({}, { plan: 'illimite' }) === null, 'B1 19,99 € et plus : jamais une proposition');
  dit(D({}, { plan: 'gratuit', proprietaire: true }) === null && D({}, { plan: 'gratuit', libre: true }) === null && D({}, { plan: null }) === null, 'B1 propriétaire, offre non exigée, offre pas lue : jamais');
  dit(D({}, { plan: 'gratuit', robot: true }) === null, 'B1 pendant un travail du robot : jamais');
  dit(D({ nePlus: true }, { plan: 'gratuit' }) === null, 'B1 « Ne plus me proposer » : jamais');
  dit(D({ derniere: NOW - 3 * J }, { plan: 'gratuit' }) === null && D({ derniere: NOW - 6.9 * J }, { plan: 'gratuit' }) === null && D({ derniere: NOW - 8 * J }, { plan: 'gratuit' }) === 'extension', 'B1 au plus une par 7 jours');
  dit(D({ derniere: NOW - J }, { plan: 'gratuit' }) === null, 'B1 jamais deux jours de suite');
  dit(D({ refus: 2, refusAt: NOW - 10 * J }, { plan: 'gratuit' }) === null && D({ refus: 2, refusAt: NOW - 31 * J }, { plan: 'gratuit' }) === 'question', 'B1 2 « Plus tard » ⇒ 30 jours de silence, puis UNE question');
  dit(D({ refus: 2, refusAt: NOW - 90 * J, question: true }, { plan: 'gratuit' }) === null, 'B1 la question déjà posée : plus rien');

  // ── B2 — le vrai fond : la file, la réservation, la fréquence ──
  const vente = (tx, ts) => ({ tx: String(tx), ts, titre: 'Nike Air Max 90', prixC: 4500, devise: 'EUR' });   // le fond la reçoit AVEC son prix : il ne doit pas le garder
  f = monter({ lignes: {} });
  dit(await f.ctx.bravoNouvelles(UID, [vente(9001, NOW - 3600000)], NOW) === 0, 'B2 la 1re lecture d’un compte ne fait que noter (jamais 30 bravos d’un coup)');
  await f.ctx.bravoNouvelles(UID, [vente(9001, NOW - 3600000), vente(9002, NOW - 1800000), vente(9003, NOW - 3 * J)], NOW);
  let file = (await f.ctx.chrome.storage.local.get('vrmBravoFile')).vrmBravoFile || [];
  dit(file.length === 1 && file[0].tx === '9002', 'B2 une vente neuve (< 48 h) entre dans la file ; une de 3 jours ou déjà vue, non', file);
  dit(file.every((e) => !Object.keys(e).some((k) => /prix|montant|amount|ca/i.test(k))), 'B2 la file ne porte AUCUN prix', file);
  const oG = offreLue('gratuit');
  let b = JSON.parse(JSON.stringify(await f.ctx.bravoPourCarte(UID, oG, NOW)));
  const ligneB = () => f.lignes[`vrm_bravo_${OWNER}`];
  dit(b && b.tx === '9002' && b.proposition === 'extension' && ligneB() && ligneB().derniere === NOW, 'B2 Gratuit : « Bravo » + la proposition, RÉSERVÉE au serveur avant d’être dite', { b, l: ligneB() });
  const ecr1 = JSON.stringify(ligneB());
  const b2 = JSON.parse(JSON.stringify(await f.ctx.bravoPourCarte(UID, oG, NOW + 60000)));
  dit(b2 && b2.proposition === 'extension' && JSON.stringify(ligneB()) === ecr1, 'B2 décidée une fois par vente (redemandée : la même, rien de réécrit)', b2);
  await f.ctx.bravoVu('9002');
  await f.ctx.bravoNouvelles(UID, [vente(9004, NOW + J - 600000)], NOW + J);
  b = JSON.parse(JSON.stringify(await f.ctx.bravoPourCarte(UID, oG, NOW + J)));
  dit(b && b.tx === '9004' && b.proposition === null, 'B2 le lendemain : « Bravo » seul, aucune proposition', b);
  // Écriture ratée ⇒ aucune proposition.
  { const fe = monter({ lignes: {}, ecritureKO: (id) => /vrm_bravo_/.test(id) }); await fe.ctx.bravoNouvelles(UID, [], NOW); await fe.ctx.bravoNouvelles(UID, [vente(9101, NOW - 600000)], NOW);
    const be = await fe.ctx.bravoPourCarte(UID, oG, NOW); dit(be && be.proposition === null, 'B2 réservation au serveur ratée ⇒ aucune proposition (le « Bravo » reste)', be); }
  // État illisible ⇒ aucune proposition.
  { const fl = monter({ lignes: {}, lectureKO: (u) => /vrm_bravo_/.test(u) }); await fl.ctx.bravoNouvelles(UID, [], NOW); await fl.ctx.bravoNouvelles(UID, [vente(9201, NOW - 600000)], NOW);
    const bl = await fl.ctx.bravoPourCarte(UID, oG, NOW); dit(bl && bl.proposition === null && !fl.lignes[`vrm_bravo_${OWNER}`], 'B2 état pas lu ⇒ aucune proposition, rien d’écrit', bl); }
  // Le robot au travail ⇒ la bulle attend.
  { const fr = monter({ lignes: {} }); await fr.ctx.bravoNouvelles(UID, [], NOW); await fr.ctx.bravoNouvelles(UID, [vente(9301, NOW - 600000)], NOW);
    await fr.ctx.chrome.storage.local.set({ vrmActionEnCours: { v: 1, actif: true, enCours: true, uid: UID } });
    const br = await fr.ctx.bravoPourCarte(UID, oG, NOW);
    await fr.ctx.chrome.storage.local.set({ vrmActionEnCours: { v: 1, actif: false, enCours: false } });
    const br2 = await fr.ctx.bravoPourCarte(UID, oG, NOW + 60000);
    dit(br === null && br2 && br2.tx === '9301', 'B2 robot au travail ⇒ la bulle attend, puis vient', { br, br2 }); }
  // 19,99 € : aucune proposition, aucune écriture.
  for (const plan of ['pro', 'illimite']) { const fp = monter({ lignes: {} }); await fp.ctx.bravoNouvelles(UID, [], NOW); await fp.ctx.bravoNouvelles(UID, [vente(9401, NOW - 600000)], NOW);
    const bp = await fp.ctx.bravoPourCarte(UID, offreLue(plan), NOW); dit(bp && bp.proposition === null && !fp.lignes[`vrm_bravo_${OWNER}`], `B2 ${plan} : « Bravo » seul, aucune proposition, rien d’écrit`, bp); }
  { const fo = monter({ lignes: {} }); await fo.ctx.bravoNouvelles(UID, [], NOW); await fo.ctx.bravoNouvelles(UID, [vente(9501, NOW - 600000)], NOW);
    const bo = await fo.ctx.bravoPourCarte(UID, offreLue('gratuit', { proprietaire: true }), NOW); dit(bo && bo.proposition === null, 'B2 propriétaire : aucune proposition', bo); }
  // 60 jours, une vente par jour, aucune réponse : au plus une proposition par 7 jours.
  { const fq = monter({ lignes: {} }); await fq.ctx.bravoNouvelles(UID, [], NOW); const quand = [];
    for (let d = 0; d < 60; d++) { const t = NOW + d * J; figer(fq, t); await fq.ctx.bravoNouvelles(UID, [vente(9600 + d, t - 600000)], t); const x = await fq.ctx.bravoPourCarte(UID, oG, t); if (x && x.proposition) quand.push(d); if (x) await fq.ctx.bravoVu(x.tx); }
    const ecart = quand.slice(1).map((d, i) => d - quand[i]);
    dit(quand.length >= 1 && quand.length <= 9 && ecart.every((e) => e >= 7), `B2 60 jours d’une vente par jour : ${quand.length} propositions, toujours à 7 jours ou plus`, quand); }

  // ── B3 — les réponses ──
  { const fa = monter({ lignes: {} }); const rep = async (x, t) => { figer(fa, t); return fa.ctx.bravoRepondre(x, t); };
    const E = () => fa.lignes[`vrm_bravo_${OWNER}`] || {};
    fa.lignes[`vrm_bravo_${OWNER}`] = { derniere: NOW - 30 * J };
    await rep('plusTard', NOW); await rep('plusTard', NOW + 8 * J);
    dit(E().refus === 2, 'B3 deux « Plus tard » comptés au serveur', E());
    dit(fa.ctx.bravoDecider(E(), { plan: 'gratuit', maintenant: NOW + 20 * J }) === null && fa.ctx.bravoDecider(E(), { plan: 'gratuit', maintenant: NOW + 39 * J }) === 'question', 'B3 puis 30 jours de silence, puis LA question', E());
    await rep('garder', NOW + 39 * J);
    dit(E().question === true && E().refus === 0 && fa.ctx.bravoDecider(E(), { plan: 'gratuit', maintenant: NOW + 47 * J }) === 'extension', 'B3 « Oui, garder » ⇒ les suggestions reprennent', E());
    await rep('plusTard', NOW + 47 * J); await rep('plusTard', NOW + 55 * J);
    dit(E().nePlus === true && fa.ctx.bravoDecider(E(), { plan: 'gratuit', maintenant: NOW + 200 * J }) === null, 'B3 deux « Plus tard » encore après la question ⇒ plus jamais', E());
    await rep('reactiver', NOW + 200 * J);
    dit(E().nePlus === false && fa.ctx.bravoDecider(E(), { plan: 'gratuit', maintenant: NOW + 200 * J }) !== null, 'B3 Paramètres → « Suggestions » rallumé ⇒ reprend', E());
    await rep('nePlus', NOW + 201 * J);
    dit(E().nePlus === true, 'B3 « Ne plus me proposer » ⇒ plus jamais', E());
    await rep('pasGarder', NOW + 202 * J);
    dit(E().nePlus === true && E().question === true, 'B3 « Non, plus jamais » ⇒ plus jamais', E()); }

  // ── B4 — le message `etat` : aucune somme dans la bulle, pour chaque offre ──
  for (const plan of ['gratuit', 'extension', 'pro']) {
    const fb = monter({ vrm: (req) => (req.mode === 'abonnement' ? { status: 200, body: abonnement(plan) } : null) });
    await fb.ctx.bilanSemaineTick(NOW);   // note les ventes (1re lecture)
    await fb.ctx.bravoNouvelles(UID, [{ tx: '8999', ts: NOW - 600000, titre: 'Nike Air Max 90', prixC: 12345 }], NOW);
    const e = await fb.envoyer({ from: 'vrm-badge', action: 'etat' }, { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0, id: fb.ctx.chrome.runtime.id });
    const bj = JSON.stringify(e && e.bravo);
    dit(e && e.bravo && e.bravo.tx === '8999' && !/12345|123[.,]45|prix|amount|€/.test(bj) && e.bravo.proposition === (plan === 'gratuit' ? 'extension' : plan === 'extension' ? 'pro' : null), `B4 ${plan} : la bulle du message \`etat\` n’a aucun montant (proposition : ${plan === 'pro' ? 'aucune' : plan === 'gratuit' ? 'extension' : 'pro'})`, bj);
  }
  fin();
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); ko++; fin(); });

function fin() {
  console.log(`\n${ko ? '❌' : '✅'} audit-ext-bravo-bilan : ${ok} vert(s), ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) prouver();
  else process.exitCode = ko ? 1 : 0;
}
function prouver() {
  const MUT = [
    ['7 jours retirés', "if (s.derniere && (maintenant - s.derniere < BRAVO_ESPACE_MS || bravoJour(maintenant) - bravoJour(s.derniere) <= 864e5)) return null;", ''],
    ['deux jours de suite permis', "maintenant - s.derniere < BRAVO_ESPACE_MS || bravoJour(maintenant) - bravoJour(s.derniere) <= 864e5", "bravoJour(maintenant) - bravoJour(s.derniere) < 864e5"],
    ['19,99 € proposé', "if (!BRAVO_PLANS_BAS.includes(plan) || planTout(plan)) return null;", "if (!plan) return null;"],
    ['propriétaire ignoré', "if (libre || proprietaire || robot) return null;", "if (libre || robot) return null;"],
    ['robot ignoré', "if (await robotOccupe()) return null;", ''],
    ['robot ignoré (règle)', "if (libre || proprietaire || robot) return null;", "if (libre || proprietaire) return null;"],
    ['pause de 30 jours retirée', "if (s.question || maintenant - s.refusAt < BRAVO_PAUSE_MS) return null;", "if (s.question) return null;"],
    ['question reposée', "if (s.question || maintenant - s.refusAt < BRAVO_PAUSE_MS) return null;", "if (maintenant - s.refusAt < BRAVO_PAUSE_MS) return null;"],
    ['« Ne plus » ignoré', "  if (s.nePlus) return null;\n  if (s.derniere", "  if (s.derniere"],
    ['réservation ratée ignorée', "if (await ecrireEtatBravo(st.owner, st.etat)) prop = p;", "await ecrireEtatBravo(st.owner, st.etat); prop = p;"],
    ['le prix dans la file', "file.push({ uid: String(uid), tx, titre: String(v.titre || '').slice(0, 80), ts, t: maintenant });", "file.push({ uid: String(uid), tx, titre: String(v.titre || '').slice(0, 80), ts, t: maintenant, prixC: v.prixC });"],
    ['le CA envoyé au serveur', "apresMessage: b.apresMessage, apresRepublication: b.apresRepublication, aVerifier: b.aVerifier, auMoins: b.auMoins, apresAuMoins: !!b.apresAuMoins };", "apresMessage: b.apresMessage, apresRepublication: b.apresRepublication, aVerifier: b.aVerifier, auMoins: b.auMoins, apresAuMoins: !!b.apresAuMoins, ca: b.ca };"],
    ['le CA dans la ligne de tous les jours', "  const { ca, ...sans } = b; void ca;\n  return sans;", "  return b;"],
    ['« OK » du serveur oublié', "  if (st.etat.lundi[String(uid)] === de) { await noterLundiVuLocal(uid, de); return null; }", ''],
    ['commande non prouvée comptée', "datees.filter((d) => d.ts >= lun && pr.tx.has(d.tx)).filter((d) => d.ts < fin)", "datees.filter((d) => d.ts >= lun).filter((d) => d.ts < fin)"],
    ['autre devise convertie', "if (v.devise && v.devise !== 'EUR') { autres++; continue; }", ''],
    ['offre comptée deux fois', "if (vo.has(k)) return; vo.add(k);", ''],
    ['1re lecture fêtée', "if (premiere || !(ts > 0)", "if (!(ts > 0)"],
  ];
  let rouges = 0;
  for (const [nom, avant, apres] of MUT) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-bravo-'));
    try {
      let s = fs.readFileSync(SRC, 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : ancre introuvable`); continue; }
      s = s.replace(avant, () => apres);
      const fic = path.join(d, 'background.js'); fs.writeFileSync(fic, s);
      const r = cp.spawnSync(process.execPath, [__filename, '--src', fic], { encoding: 'utf8', timeout: 300000 });
      const rouge = r.status !== 0 && /rouge\(s\)/.test(r.stdout || '');
      if (rouge) rouges++;
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'toujours vert'}${rouge ? '  · ' + ((r.stdout || '').split('\n').find((x) => x.startsWith('❌')) || '').slice(0, 110) : ''}`);
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  console.log(`${rouges === MUT.length ? '✅' : '❌'} --prouve : ${rouges}/${MUT.length} mutations attrapées`);
  process.exitCode = rouges === MUT.length && ko === 0 ? 0 : 1;
}
