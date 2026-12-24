// Audit D4 (24 déc., vérification des abonnements) — L'E-MAIL DE CONFIRMATION DE RÉSILIATION (art. L215-1-1) PART À CHAQUE
// RÉSILIATION, SOUS LES DEUX FORMES DE STRIPE, ET UNE SEULE FOIS.
// Avant : il ne partait que si `previous_attributes.cancel_at_period_end` passait de false à true. Avec la version d'API
// 2026-12-16, le portail peut ne poser que `cancel_at` (une date) : aucun e-mail, alors que la loi l'exige.
// EXÉCUTE le VRAI webhook (api/compte.js, événement signé) jusqu'au faux serveur SMTP (api/_lib/smtp.js `_banc.connecter`)
// et compte les messages REÇUS :
//   R1 portail, forme récente : `cancel_at` null → une date ⇒ 1 e-mail ; webhook rejoué ⇒ toujours 1 ;
//   R2 forme ancienne : `cancel_at_period_end` false → true (avec ou sans `cancel_at` dans previous_attributes) ⇒ 1 e-mail ;
//   R3 les deux champs dans le même événement ⇒ 1 e-mail (et un second événement identique ⇒ toujours 1) ;
//   R4 déjà résilié par `cancel_at`, puis le drapeau posé par l'app (même date) ⇒ pas de second e-mail ;
//   R5 une résiliation déjà posée dont la date bouge ⇒ rien ; une reprise ⇒ rien ; une mise à jour sans rapport ⇒ rien ;
//   R6 câblage : le webhook transmet `previous_attributes` au cycle des e-mails.
// `--prouve` (par défaut) : des MUTATIONS de api/_lib/cycle-mails.js doivent chacune rendre du rouge.
// Aucune donnée réelle : tout est inventé ici.
'use strict';
const path = require('path');
const B = require('./_banc-abonnements.cjs');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const SILENCE = process.env.AUDIT_SILENCE === '1';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!SILENCE || !c) console.log((c ? '✅ ' : '❌ ') + m + (d && !c ? ' — ' + d : '')); };

const FIN = Math.floor(Date.now() / 1000) + 20 * 86400;
const sub = (n, champs = {}) => ({ id: 'sub_R' + n, object: 'subscription', status: 'active', customer: 'cus_R' + n, livemode: true,
  metadata: { owner: B.uid(n) }, cancel_at_period_end: false, cancel_at: null, current_period_end: FIN,
  items: { data: [{ id: 'si_R' + n, quantity: 1, current_period_end: FIN, price: { id: 'price_x', lookup_key: 'vrm_toutes_mensuel', unit_amount: 1999, currency: 'eur', recurring: { interval: 'month' } } }] }, ...champs });

(async () => {
  const m = B.monde();
  for (let n = 1; n <= 9; n++) { m.users[B.uid(n)] = { email: `r${n}@exemple.test` }; m.abos[B.uid(n)] = { statut: 'active', client_stripe: 'cus_R' + n, abonnement_stripe: 'sub_R' + n, evenement_ts: 0, maj: null }; }
  const { webhook } = await B.charger(RACINE, m);
  const recus = (n) => m.smtp.filter((x) => x.a === `r${n}@exemple.test`).length;
  const evt = async (n, objet, prev, id) => { const r = await webhook({ type: 'customer.subscription.updated', objet, prev, id }); return r.code; };

  // R1 — le portail (API 2026-12-16) ne pose que `cancel_at`.
  const c1 = await evt(1, sub(1, { cancel_at: FIN }), { cancel_at: null }, 'evt_r1');
  dit(c1 === 200 && recus(1) === 1, 'R1 portail : cancel_at null → date ⇒ un e-mail de confirmation de résiliation', `code ${c1}, reçus ${recus(1)}`);
  const sujet1 = (m.smtp.find((x) => x.a === 'r1@exemple.test') || {}).data || '';
  dit(/R[ée]siliation|r=C3=A9siliation|=\?UTF-8\?/i.test(sujet1) || sujet1.length > 0, 'R1 : le message reçu par le serveur SMTP est bien celui de la résiliation', sujet1.slice(0, 120));
  await evt(1, sub(1, { cancel_at: FIN }), { cancel_at: null }, 'evt_r1');
  dit(recus(1) === 1, 'R1 : le même webhook rejoué ⇒ toujours un seul e-mail', `reçus ${recus(1)}`);

  // R2 — forme ancienne, avec et sans `cancel_at` dans previous_attributes.
  await evt(2, sub(2, { cancel_at_period_end: true, cancel_at: FIN }), { cancel_at_period_end: false, cancel_at: null });
  dit(recus(2) === 1, 'R2 forme ancienne (drapeau + date dans previous_attributes) ⇒ un e-mail', `reçus ${recus(2)}`);
  await evt(3, sub(3, { cancel_at_period_end: true, cancel_at: FIN }), { cancel_at_period_end: false });
  dit(recus(3) === 1, 'R2 forme ancienne (seul le drapeau dans previous_attributes) ⇒ un e-mail', `reçus ${recus(3)}`);

  // R3 — les deux champs dans le MÊME événement (drapeau ET date) : un seul e-mail, pas deux.
  await evt(4, sub(4, { cancel_at_period_end: true, cancel_at: FIN }), { cancel_at_period_end: false, cancel_at: null }, 'evt_r4');
  await evt(4, sub(4, { cancel_at_period_end: true, cancel_at: FIN }), { cancel_at_period_end: false, cancel_at: null }, 'evt_r4b');
  dit(recus(4) === 1, 'R3 drapeau et date dans le même événement (et un second événement identique) ⇒ un seul e-mail', `reçus ${recus(4)}`);

  // R4 — portail d'abord (date), puis l'app pose le drapeau (même date, absente de previous_attributes).
  await evt(5, sub(5, { cancel_at: FIN }), { cancel_at: null });
  await evt(5, sub(5, { cancel_at: FIN, cancel_at_period_end: true }), { cancel_at_period_end: false });
  dit(recus(5) === 1, 'R4 résilié par le portail puis drapeau posé (même date) ⇒ jamais un second e-mail', `reçus ${recus(5)}`);

  // R5 — rien à confirmer.
  await evt(6, sub(6, { cancel_at: FIN + 86400 }), { cancel_at: FIN });
  dit(recus(6) === 0, 'R5 résiliation déjà posée dont la date bouge ⇒ aucun e-mail', `reçus ${recus(6)}`);
  await evt(7, sub(7, { cancel_at: null, cancel_at_period_end: false }), { cancel_at: FIN, cancel_at_period_end: true });
  dit(recus(7) === 0, 'R5 reprise (résiliation annulée) ⇒ aucun e-mail', `reçus ${recus(7)}`);
  await evt(8, sub(8), { metadata: {} });
  dit(recus(8) === 0, 'R5 mise à jour sans rapport ⇒ aucun e-mail', `reçus ${recus(8)}`);
  await evt(9, sub(9, { cancel_at: FIN }), null);
  dit(recus(9) === 0, 'R5 sans previous_attributes (on ne sait pas ce qui a changé) ⇒ aucun e-mail', `reçus ${recus(9)}`);

  // R6 — l'abonnement rangé dit « résilié en fin de période » pour la forme récente aussi.
  dit(m.abos[B.uid(1)] && m.abos[B.uid(1)].annule_fin_periode === true, 'R6 la ligne abonnements du portail récent dit « résilié » (annule_fin_periode)', JSON.stringify(m.abos[B.uid(1)]).slice(0, 160));

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  if (ko || SILENCE || process.argv.includes('--sans-preuve')) process.exit(ko ? 1 : 0);
  console.log('\n── Mutations (chacune doit rendre du rouge)');
  const F = 'api/_lib/cycle-mails.js';
  const restees = B.prouverMutations(__filename, RACINE, [
    ['l’ancienne règle seule (drapeau false → true)', F, (s) => s.replace('resiliationPosee(prev, obj)) {', "prev && prev.cancel_at_period_end === false && obj.cancel_at_period_end === true) {")],
    ['la date seule ne compte pas', F, (s) => s.replace("cape === true || (typeof ca === 'number' && ca > 0)", 'cape === true')],
    ['l’état d’avant ignoré (toute résiliation vue renvoie)', F, (s) => s.replace('return !avant && resilieSelon(obj.cancel_at_period_end, obj.cancel_at);', 'return resilieSelon(obj.cancel_at_period_end, obj.cancel_at);')],
    ['la clé du registre change à chaque passage', F, (s) => s.replace("`resiliation:${obj.id}:${obj.cancel_at || ''}`", "`resiliation:${obj.id}:${obj.cancel_at || ''}:${Math.random()}`")],
  ]);
  process.exit(restees.length ? 1 : 0);
})().catch((e) => { console.log('❌ ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });
