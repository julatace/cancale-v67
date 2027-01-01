#!/usr/bin/env node
// scripts/audit-emails-abonnement.cjs
// ════════════════════════════════════════════════════════════════════════════
// LES E-MAILS D'ABONNEMENT, ÉVÉNEMENT PAR ÉVÉNEMENT (21 déc., lot emails-signaler).
// Récit : docs/passation/2026-12-21-emails-signaler.md. Exécute les VRAIES fonctions (api/_lib/cycle-mails.js) sur des
// faux (registre, SMTP, adresses) et juge, pour chaque événement Stripe, QUEL e-mail part et COMBIEN de fois :
//   A1 bienvenue d'essai (customer.subscription.created « trialing ») : câblée dans le webhook (api/compte.js) ;
//   A2 essai J-1 (Tout VRM, 3 jours) : la veille de la fin, une fois ;
//   A3 essai fini : customer.subscription.deleted après un essai, une fois ;
//   A4 paiement réussi : invoice.paid ⇒ reçu ; 1re facture d'un abonnement payé (Extension) ⇒ BIENVENUE + reçu ;
//      payée après un échec ⇒ « c'est réglé » ; UNE clé par facture (jamais deux e-mails pour une facture) ;
//      facture à 0 € (début d'essai) ⇒ rien ;
//   A5 paiement échoué : invoice.payment_failed (1er essai seulement) ⇒ le geste « Régler maintenant », une fois ;
//   A6 résiliation : cancel_at_period_end false → true ⇒ « accès jusqu'au … », une fois ;
//   A7 OFFRE CHANGÉE : le PRIX change (Extension ⇄ Tout VRM, mois ⇄ an) ⇒ un e-mail ; rejeu du MÊME événement ⇒ rien ;
//      un autre événement ⇒ un autre e-mail ; quantité ou métadonnée seule ⇒ rien ; le webhook passe l'id d'événement ;
//   A8 SMTP pas configuré ⇒ RIEN ne part (et rien n'est réservé) ;
//   A9 chaque modèle rend dans les 5 langues, sans trou « {…} », avec son bouton ; les noms des offres du 21 déc.
// `AUDIT_RACINE=<arbre>` juge un autre arbre (l'ancien code : `git archive origin/claude/offres-finales-21dec`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const A = '11111111-1111-4111-8111-111111111111', P = '99999999-9999-4999-8999-999999999999';
const T0 = Date.parse('2026-12-21T09:00:00Z');
const J = 86400e3;
let ko = 0, ok = 0;
const dit = (v, quoi, detail = '') => { if (v) ok++; else ko++; console.log(`${v ? '✅' : '❌'} ${quoi}${!v && detail ? ' — ' + detail : ''}`); };

function fauxDeps({ pret = true, langue = 'fr' } = {}) {
  const registre = new Map(), envoyes = [];
  return {
    cfg: { pret, modeTest: false, port: 465, manque: pret ? [] : ['RELANCES_SMTP_HOTE'] }, service: 'cle-de-service-de-banc', registre, envoyes,
    adresse: async (o) => ({ etat: 'ok', email: `${o.slice(0, 4)}@exemple.test`, langue }),
    lireChoix: async () => ({ desinscrit: false }),
    reserver: async (o, cle) => { const k = `${o}|${cle}`; const x = registre.get(k); if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return { reserve: false, raison: 'deja' }; registre.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, cle, issue) => { const k = `${o}|${cle}`; if (issue === 'refuse') registre.delete(k); else registre.set(k, { issue }); return true; },
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
    stripe: null,
  };
}
const prix = (id, cle, montant, interval) => ({ id, lookup_key: cle, currency: 'eur', unit_amount: montant, recurring: { interval } });
const sub = (p, extra = {}) => ({ id: 'sub_offre1', object: 'subscription', status: 'active', customer: 'cus_1', items: { data: [{ id: 'si_1', quantity: 1, price: p }] }, ...extra });

(async () => {
  const imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href);
  const CY = await imp('api/_lib/cycle-mails.js');
  const W = (type, obj, d, extra = {}) => CY.mailDuWebhook({ type, obj, owner: A, deps: d, proprio: new Set([P]), maintenant: T0, ...extra });
  const EXT = prix('price_ext_m', 'vrm_extension_mensuel', 1000, 'month');
  const TOUT = prix('price_tout_m', 'vrm_toutes_mensuel', 2000, 'month');
  const TOUT_AN = prix('price_tout_a', 'vrm_toutes_annuel', 20000, 'year');

  // A1 — la bienvenue d'essai part du webhook (compte.js) au début d'un essai.
  const compte = fs.readFileSync(path.join(RACINE, 'api/compte.js'), 'utf8');
  dit(/sub\.status === 'trialing' && \(type === 'customer\.subscription\.created'[^)]*\)\)\s*\{\s*await mailCycleBorne\(\(\) => envoyerBienvenue\(/.test(compte), 'A1 bienvenue d’essai : le webhook l’envoie à customer.subscription.created « trialing »');

  // A2 — essai J-1
  {
    const fin = T0 + J; const e = CY.etapeEssai({ subId: 'sub_e', fin, annule: false, maintenant: T0, envois: {} });
    dit(!!e && e.type === 'essai-j1', 'A2 essai J-1 : la veille de la fin ⇒ « essai-j1 »', JSON.stringify(e));
    const e2 = e && CY.etapeEssai({ subId: 'sub_e', fin, annule: false, maintenant: T0, envois: { [e.cle]: { issue: 'envoye' } } });
    dit(!!e && !e2, 'A2 essai J-1 : une fois (clé déjà envoyée ⇒ rien)', JSON.stringify(e2));
  }
  // A3 — essai fini
  {
    const d = fauxDeps(); const s = { ...sub(TOUT, { status: 'canceled', trial_start: (T0 - 3 * J) / 1000, trial_end: (T0 - 60e3) / 1000, ended_at: (T0 - 60e3) / 1000 }) };
    const r1 = await W('customer.subscription.deleted', s, d); const r2 = await W('customer.subscription.deleted', s, d);
    dit(r1 && r1.type === 'essai-fini' && d.envoyes.length === 1 && r2 && r2.issue === 'déjà envoyé', 'A3 essai fini : un e-mail, rejeu ⇒ rien', JSON.stringify([r1, r2, d.envoyes.length]));
  }
  // A4 — paiement réussi
  {
    const d = fauxDeps();
    const fac = (id, extra) => ({ id, object: 'invoice', currency: 'eur', amount_paid: 1000, attempt_count: 1, billing_reason: 'subscription_cycle', status_transitions: { paid_at: T0 / 1000 }, lines: { data: [{ price: EXT }] }, ...extra });
    const r1 = await W('invoice.paid', fac('in_cycle1'), d);
    dit(r1 && r1.type === 'recu' && r1.issue === 'envoye', 'A4 facture de renouvellement ⇒ « reçu »', JSON.stringify(r1));
    const r2 = await W('invoice.paid', fac('in_creee01', { billing_reason: 'subscription_create' }), d);
    // (24 déc., train app 7) la bienvenue de la 1re facture porte aussi l'accord donné au paiement (retractation) : type « recu-premier », mots `bp.*`.
    dit(r2 && ['bienvenue-payee', 'recu-premier'].includes(r2.type) && r2.issue === 'envoye', 'A4 1re facture d’un abonnement payé (Extension) ⇒ « bienvenue » (avec le reçu)', JSON.stringify(r2));
    const dernier = d.envoyes[d.envoyes.length - 1] || {};
    dit(/VRM Starter/.test(dernier.texte || '') && /10,00/.test(dernier.texte || '') && /Bienvenue/.test(dernier.sujet || ''), 'A4 la bienvenue nomme l’offre lue sur le PRIX (« VRM Starter ») et le montant lu', `${dernier.sujet} · ${(dernier.texte || '').slice(0, 160)}`);
    const r3 = await W('invoice.paid', fac('in_creee01', { billing_reason: 'subscription_create' }), d);
    const r4 = await W('invoice.paid', fac('in_creee01', { billing_reason: 'subscription_create', attempt_count: 2 }), d);
    dit(r3 && r3.issue === 'déjà envoyé' && r4 && r4.issue === 'déjà envoyé', 'A4 une clé par facture : rejeu ou « réglé » de la même facture ⇒ rien', JSON.stringify([r3, r4]));
    const r5 = await W('invoice.paid', fac('in_relance1', { attempt_count: 3 }), d);
    dit(r5 && r5.type === 'regle', 'A4 payée après un échec ⇒ « c’est réglé »', JSON.stringify(r5));
    const r6 = await W('invoice.paid', fac('in_essai00', { amount_paid: 0, billing_reason: 'subscription_create' }), d);
    dit(r6 === null, 'A4 facture à 0 € (début d’essai) ⇒ rien', JSON.stringify(r6));
    dit(d.envoyes.length === 3, 'A4 trois factures payées ⇒ trois e-mails exactement', String(d.envoyes.length));
  }
  // A5 — paiement échoué
  {
    const d = fauxDeps(); const f = { id: 'in_ko0001', object: 'invoice', currency: 'eur', amount_due: 2000, attempt_count: 1, billing_reason: 'subscription_cycle', customer: 'cus_1', subscription: 'sub_offre1' };
    const r1 = await W('invoice.payment_failed', f, d); const r2 = await W('invoice.payment_failed', f, d); const r3 = await W('invoice.payment_failed', { ...f, attempt_count: 2 }, d);
    const m = d.envoyes[0] || {};
    dit(r1 && r1.type === 'impaye-j0' && d.envoyes.length === 1 && r2 && r2.issue === 'déjà envoyé' && r3 === null, 'A5 paiement échoué : un e-mail au 1er essai raté, rejeu et 2e essai ⇒ rien', JSON.stringify([r1, r2, r3]));
    dit(/Régler maintenant/.test(m.texte || '') && /mode=stripe-lien/.test(m.texte || ''), 'A5 le geste : « Régler maintenant », un lien signé vers Stripe', (m.texte || '').slice(0, 200));
  }
  // A6 — résiliation
  {
    const d = fauxDeps(); const fin = T0 + 20 * J; const s = sub(TOUT, { cancel_at_period_end: true, cancel_at: fin / 1000 });
    const r1 = await W('customer.subscription.updated', s, d, { prev: { cancel_at_period_end: false }, evId: 'evt_res1' });
    const r2 = await W('customer.subscription.updated', s, d, { prev: { cancel_at_period_end: false }, evId: 'evt_res1' });
    dit(r1 && r1.type === 'resiliation' && r2 && r2.issue === 'déjà envoyé' && d.envoyes.length === 1 && /10\u00a0janvier|10 janvier/.test(d.envoyes[0].texte), 'A6 résiliation : « s’arrête le 10 janvier », une fois', JSON.stringify([r1, r2]));
  }
  // A7 — offre changée
  {
    const d = fauxDeps();
    const r1 = await W('customer.subscription.updated', sub(TOUT), d, { prev: { items: { data: [{ id: 'si_1', price: EXT }] } }, evId: 'evt_chg1' });
    dit(!!r1 && r1.type === 'offre-changee' && r1.issue === 'envoye', 'A7 Extension → Tout VRM ⇒ « offre changée »', JSON.stringify(r1));
    const m = d.envoyes[0] || {};
    dit(/VRM Pro/.test(m.sujet || '') && /20,00/.test(m.texte || '') && /par mois/.test(m.texte || '') && /VRM Starter/.test(m.texte || ''), 'A7 le nouveau nom, le prix LU et sa période, l’ancienne offre', `${m.sujet} · ${(m.texte || '').slice(0, 220)}`);
    const r2 = await W('customer.subscription.updated', sub(TOUT), d, { prev: { items: { data: [{ id: 'si_1', price: EXT }] } }, evId: 'evt_chg1' });
    dit(!!r2 && r2.issue === 'déjà envoyé' && d.envoyes.length === 1, 'A7 rejeu du MÊME événement ⇒ rien', JSON.stringify(r2));
    const r3 = await W('customer.subscription.updated', sub(TOUT_AN), d, { prev: { items: { data: [{ id: 'si_1', price: TOUT }] } }, evId: 'evt_chg2' });
    dit(!!r3 && r3.type === 'offre-changee' && d.envoyes.length === 2 && /par an/.test(d.envoyes[1].texte || '') && /200,00/.test(d.envoyes[1].texte || ''), 'A7 mois → an (autre événement) ⇒ un 2e e-mail, « par an »', JSON.stringify(r3));
    const r4 = await W('customer.subscription.updated', sub(TOUT), d, { prev: { items: { data: [{ id: 'si_1', quantity: 2, price: TOUT }] } }, evId: 'evt_q' });
    const r5 = await W('customer.subscription.updated', sub(TOUT), d, { prev: { metadata: { a: 'b' } }, evId: 'evt_m' });
    dit(r4 === null && r5 === null && d.envoyes.length === 2, 'A7 même prix (quantité, métadonnée) ⇒ rien', JSON.stringify([r4, r5]));
    const r6 = await W('customer.subscription.updated', sub(TOUT, { status: 'canceled' }), d, { prev: { items: { data: [{ id: 'si_1', price: EXT }] } }, evId: 'evt_x' });
    dit(r6 === null, 'A7 abonnement fini ⇒ rien', JSON.stringify(r6));
    dit(/mailDuWebhook\(\{[^}]*type, obj: sub,[^}]*evId: String\(ev\.id/.test(compte), 'A7 le webhook (api/compte.js) passe l’id de l’événement Stripe');
  }
  // A8 — SMTP pas configuré
  {
    const d = fauxDeps({ pret: false });
    const r = await W('customer.subscription.updated', sub(TOUT), d, { prev: { items: { data: [{ id: 'si_1', price: EXT }] } }, evId: 'evt_s' });
    const r2 = await W('invoice.payment_failed', { id: 'in_smtp01', currency: 'eur', amount_due: 2000, attempt_count: 1, billing_reason: 'subscription_cycle' }, d);
    dit(d.envoyes.length === 0 && d.registre.size === 0 && (!r || r.issue === 'envoi non configuré') && (!r2 || r2.issue === 'envoi non configuré'), 'A8 SMTP pas configuré ⇒ rien envoyé, rien réservé', JSON.stringify([r, r2]));
    const RE = await imp('api/_lib/relances-essai.js');
    const c = RE.configurationRelances({});
    dit(c && c.pret === false, 'A8 sans RELANCES_SMTP_* la configuration réelle dit « pas prêt »', JSON.stringify(c));
  }
  // A9 — 5 langues, chaque modèle
  {
    const types = ['essai-j1', 'essai-fini', 'recu', 'bienvenue-payee', 'regle', 'impaye-j0', 'resiliation', 'offre-changee'];
    const manque = [];
    for (const L of ['fr', 'en', 'es', 'it', 'de']) for (const t of types) {
      const m = CY.mailCycle ? CY.mailCycle(t, { langue: L, date: T0 + 5 * J, montant: 2000, offre: CY.nomOffre ? CY.nomOffre('pro') : 'VRM', ancienne: 'VRM Starter', intervalle: 'month', ref: 'in_1', lien: 'https://vrm.center/x' }) : null;
      if (!m || !m.sujet || /\{\w+\}/.test(m.sujet + m.texte) || !m.html || !/https:\/\/vrm\.center\/x/.test(m.html)) manque.push(`${L}:${t}`);
    }
    dit(!manque.length, `A9 ${types.length} modèles × 5 langues rendus sans trou, bouton compris`, manque.join(', '));
    dit(CY.nomOffre && CY.nomOffre('pro') === 'VRM Pro' && CY.nomOffre('extension') === 'VRM Starter', 'A9 les noms des offres du 26 déc. (« VRM Pro », « VRM Starter »)', CY.nomOffre ? `${CY.nomOffre('pro')} / ${CY.nomOffre('extension')}` : '');
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
