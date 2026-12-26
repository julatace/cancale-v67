// Audit D6 (24 déc., vérification des abonnements) — UN LITIGE STRIPE PRÉVIENT LE PROPRIÉTAIRE, SANS RIEN COUPER.
// Avant : `charge.dispute.created` annulait la commission partenaire et le gain de parrainage de la facture, et c'est tout :
// personne n'était prévenu, l'abonnement serait reprélevé le mois suivant. Décision : alerter le PROPRIÉTAIRE (notification
// et carte dans son espace : l'identifiant du client, le montant, le lien Stripe) ; Julien décide, rien n'est coupé.
// EXÉCUTE le VRAI webhook (api/compte.js, signé) et la VRAIE route `?mode=alertes` sur une fausse base et un faux Stripe :
//   D1 le litige ⇒ 200 ; la carte `litiges_stripe` du PROPRIÉTAIRE porte le litige : client `cus_…` (lu du paiement contesté),
//      montant, devise, lien https://dashboard.stripe.com/disputes/dp_… ; UNE notification au propriétaire (et à lui seul) ;
//   D2 rien n'est coupé : aucune écriture chez Stripe, la ligne `abonnements` du client inchangée ;
//   D3 l'existant est gardé : l'annulation partenaire (`partenaire_annulations`) part toujours, raison « litige » ;
//   D4 webhook rejoué ⇒ une seule entrée, aucune seconde notification ;
//   D5 la carte pas rangée (base en panne) ⇒ 503 (Stripe rejoue), aucune notification ;
//   D6 `?mode=alertes` (GET) : le propriétaire voit le litige (client, montant, lien) ; un vendeur reçoit 403 ;
//   D7 un second litige d'un autre client ⇒ une seconde entrée et une seconde notification ; un litige en mode test ⇒ lien /test/.
// `--prouve` (par défaut) : des MUTATIONS doivent chacune rendre du rouge.
// Aucune donnée réelle : tout est inventé ici.
'use strict';
const path = require('path');
const B = require('./_banc-abonnements.cjs');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const SILENCE = process.env.AUDIT_SILENCE === '1';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!SILENCE || !c) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };

const A = B.uid(201), C = B.uid(202);
const litige = (n, charge, montant = 1999, extra = {}) => ({ id: 'dp_D' + n, object: 'dispute', amount: montant, currency: 'eur', charge, payment_intent: 'pi_D' + n,
  reason: 'fraudulent', status: 'needs_response', created: Math.floor(Date.parse('2026-12-24T09:00:00Z') / 1000), ...extra });

(async () => {
  const m = B.monde();
  m.jetons = { 'aa.bb.P': { id: B.PROP, email: 'p@exemple.test' }, 'aa.bb.A': { id: A, email: 'a@exemple.test' } };
  m.abos[A] = { statut: 'active', client_stripe: 'cus_DA', abonnement_stripe: 'sub_DA', evenement_ts: 0, maj: null, annule_fin_periode: false };
  m.abos[C] = { statut: 'active', client_stripe: 'cus_DC', abonnement_stripe: 'sub_DC', evenement_ts: 0, maj: null, annule_fin_periode: false };
  m.charges = { ch_DA: { id: 'ch_DA', object: 'charge', customer: 'cus_DA', invoice: 'in_DA' }, ch_DC: { id: 'ch_DC', object: 'charge', customer: 'cus_DC', invoice: 'in_DC' } };
  m.subs = { sub_DA: { id: 'sub_DA', status: 'active', customer: 'cus_DA', cancel_at_period_end: false } };
  const { webhook, appel } = await B.charger(RACINE, m);
  let L = null;
  try { L = await import('file://' + path.join(RACINE, 'api', '_lib', 'litiges-stripe.js')); } catch (_) { L = null; }
  const notifs = [];
  if (L && L._bancLitiges) L._bancLitiges.pousser = async (n, qui) => { notifs.push({ n, qui }); return { sent: 1 }; };
  dit(!!(L && L._bancLitiges), 'le module des litiges existe (api/_lib/litiges-stripe.js)');
  const carte = () => { const d = m.lireApp(B.PROP, 'litiges_stripe'); return d && d.litiges ? d.litiges : {}; };
  const abosAvant = JSON.stringify(m.abos[A]);
  const stripeAvant = m.stripe.length;

  // D1 + D2 + D3
  const r1 = await webhook({ type: 'charge.dispute.created', objet: litige(1, 'ch_DA') });
  const e1 = carte().dp_D1;
  dit(r1.code === 200, 'D1 le webhook du litige répond 200', `code ${r1.code} ${JSON.stringify(r1.corps)}`);
  dit(!!e1 && e1.client === 'cus_DA' && e1.montant === 1999 && e1.devise === 'eur' && e1.lien === 'https://dashboard.stripe.com/disputes/dp_D1',
    'D1 la carte du PROPRIÉTAIRE porte le litige : client cus_DA (lu du paiement contesté), 19,99 EUR, lien du litige dans Stripe', JSON.stringify(e1));
  dit(notifs.length === 1 && notifs[0].qui === B.PROP && /19,99/.test(notifs[0].n.body) && /cus_DA/.test(notifs[0].n.body),
    'D1 UNE notification, au propriétaire seul, qui dit le montant et le client', JSON.stringify(notifs));
  const ecritsStripe = m.stripe.slice(stripeAvant).filter((x) => x.meth !== 'GET');
  dit(ecritsStripe.length === 0 && JSON.stringify(m.abos[A]) === abosAvant && m.subs.sub_DA.cancel_at_period_end === false,
    'D2 rien n’est coupé : aucune écriture chez Stripe, l’abonnement et sa ligne inchangés', JSON.stringify(ecritsStripe.map((x) => x.chemin)));
  const annul = m.appels.filter((x) => x.meth === 'POST' && x.u.includes('/rest/v1/partenaire_annulations'));
  dit(annul.length >= 1 && annul.some((x) => /"raison":"litige"/.test(x.corps)), 'D3 l’annulation des commissions partenaire part toujours (raison « litige »)', String(annul.length));

  // D4 rejoué
  const r1b = await webhook({ type: 'charge.dispute.created', objet: litige(1, 'ch_DA') });
  dit(r1b.code === 200 && Object.keys(carte()).length === 1 && notifs.length === 1, 'D4 webhook rejoué ⇒ une seule entrée, aucune seconde notification', `code ${r1b.code}, entrées ${Object.keys(carte()).length}, notifs ${notifs.length}`);

  // D5 base en panne
  m.panne = (u, meth) => (u.includes('/rest/v1/app_data') && /litiges_stripe/.test(u) ? new Response('{}', { status: 500 }) : null);
  const r2 = await webhook({ type: 'charge.dispute.created', objet: litige(2, 'ch_DC') });
  m.panne = null;
  dit(r2.code === 503 && !carte().dp_D2 && notifs.length === 1, 'D5 la carte pas rangée ⇒ 503 (Stripe rejoue), aucune notification', `code ${r2.code}`);

  // D7 second litige (le rejeu après la panne), puis un litige en mode test
  const r3 = await webhook({ type: 'charge.dispute.created', objet: litige(2, 'ch_DC', 999) });
  dit(r3.code === 200 && carte().dp_D2 && carte().dp_D2.client === 'cus_DC' && notifs.length === 2, 'D7 le litige rejoué après la panne ⇒ rangé et notifié une fois', `code ${r3.code}, notifs ${notifs.length}`);
  await webhook({ type: 'charge.dispute.created', objet: litige(3, 'ch_DA', 500), livemode: false });
  dit(carte().dp_D3 && carte().dp_D3.lien === 'https://dashboard.stripe.com/test/disputes/dp_D3', 'D7 un litige du mode test ⇒ le lien mène à Stripe en mode test', JSON.stringify(carte().dp_D3));

  // D6 la route du propriétaire
  const g = await appel({ method: 'GET', mode: 'alertes', headers: { authorization: 'Bearer aa.bb.P' } });
  const l = g.corps && Array.isArray(g.corps.litiges) ? g.corps.litiges : null;
  const x1 = l && l.find((x) => x.id === 'dp_D1');
  dit(g.code === 200 && x1 && x1.client === 'cus_DA' && x1.montant === 1999 && x1.lien === 'https://dashboard.stripe.com/disputes/dp_D1', 'D6 ?mode=alertes : le propriétaire voit le litige (client, montant, lien)', `${g.code} ${JSON.stringify(l)}`);
  const gA = await appel({ method: 'GET', mode: 'alertes', headers: { authorization: 'Bearer aa.bb.A' } });
  dit(gA.code === 403 && !(gA.corps && gA.corps.litiges), 'D6 un vendeur : 403, aucun litige montré', `${gA.code}`);

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (ko || SILENCE || process.argv.includes('--sans-preuve')) process.exit(ko ? 1 : 0);
  console.log('\n── Mutations (chacune doit rendre du rouge)');
  const F = 'api/_lib/litiges-stripe.js', W = 'api/compte.js';
  const restees = B.prouverMutations(__filename, RACINE, [
    ['le webhook n’appelle plus l’alerte', W, (s) => s.replace("if (type === 'charge.dispute.created') {\n      const proprio", "if (false) {\n      const proprio")],
    ['une écriture ratée répond quand même 200', W, (s) => s.replace("if (!al.ok) return repondre(res, 503, { erreur: 'litige non rangé', reessayer: true });", '')],
    ['chaque passage re-sonne', F, (s) => s.replace('if (!n.nouveau) return { ok: true, nouveau: false, notifie: false };', '')],
    ['le client du paiement contesté n’est pas lu', F, (s) => s.replace("const r = await stripeApi('GET', `charges/${encodeURIComponent(litige.charge)}`);", 'const r = null;')],
    ['l’alerte coupe l’abonnement', F, (s) => s.replace("const n = await noterLitige({ proprio, litige, env, fetcher, maintenant });", "try { await stripeApi('POST', 'subscriptions/sub_DA', { cancel_at_period_end: true }); } catch (_) {}\n  const n = await noterLitige({ proprio, litige, env, fetcher, maintenant });")],
    ['la route du propriétaire ne dit pas les litiges', W, (s) => s.replace("r.corps.litiges = await listerLitiges({ proprio: utilisateur.id }).catch(() => null);", 'r.corps.litiges = null;')],
  ]);
  process.exit(restees.length ? 1 : 0);
})().catch((e) => { console.log('❌ ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });
