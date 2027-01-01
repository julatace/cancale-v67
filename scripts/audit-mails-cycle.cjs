#!/usr/bin/env node
// scripts/audit-mails-cycle.cjs
// ════════════════════════════════════════════════════════════════════════════
// LE CYCLE DES E-MAILS D'ABONNEMENT ET « TA SEMAINE » (1er déc., lot mails-cycle).
// Exécute les VRAIES fonctions (api/_lib/cycle-mails.js, bilan-semaine-mail.js) sur des faux
// (Stripe, registre, SMTP, adresses) et juge les RÈGLES :
//   C1 chaque e-mail part UNE fois par événement (registre : deux passages, un rejeu de webhook ⇒ un envoi ;
//      « reçu » et « c'est réglé » d'une même facture : jamais les deux) ;
//   C2 jamais à un abonné à jour (Stripe dit « active », ou plus aucune facture ouverte ⇒ aucune relance) ;
//   C3 jamais un chiffre inventé (pas su ⇒ pas de ligne ; un montant absent ⇒ la phrase sans montant ou rien ;
//      « pendant ton absence » seulement sur des chiffres sûrs ; jamais « au moins » devant un bénéfice) ;
//   C4 les boutons mènent à Stripe : lien signé, à durée limitée ; la route ne redirige que vers
//      billing.stripe.com, invoice.stripe.com (facture de CE client) ou la page Abonnement ;
//   C5 à qui jamais : propriétaire, mode test, désinscrit (relances facultatives) — un transactionnel part quand même ;
//   C6 les décisions de calendrier (impayé J+3/J+7/aperçu, essai fini J0/J+3/J+10, J-3 résilié/J-1, carte, J+30) ;
//   C7 câblage : le webhook (api/compte.js) appelle le cycle pour payment_failed, paid, updated, deleted ; le cron
//      (api/ship-reminders.js) lance le passage ; la route stripe-lien rend un 302 ; 12 fonctions au plus.
// Puis --prouve (lancé par défaut) : chaque règle MUTÉE dans une copie du module doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', P = '99999999-9999-4999-8999-999999999999';
const SERVICE = 'cle-de-service-de-banc';
const J = 86400e3;
const T0 = Date.parse('2026-12-01T05:00:00Z');

function fauxDeps({ desinscrits = new Set(), registre = new Map(), envoyes = [], activite = new Map() } = {}) {
  return {
    cfg: { pret: true, modeTest: false, port: 465, manque: [] }, service: SERVICE, registre, envoyes,
    adresse: async (o) => ({ etat: 'ok', email: `${o.slice(0, 4)}@exemple.test`, langue: 'fr' }),
    lireChoix: async (o) => ({ desinscrit: desinscrits.has(o) }),
    lireEnvois: async (o) => Object.fromEntries([...registre].filter(([k]) => k.startsWith(o + '|')).map(([k, v]) => [k.split('|')[1], v])),
    reserver: async (o, cle) => { const k = `${o}|${cle}`; const x = registre.get(k); if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return { reserve: false, raison: 'deja' }; registre.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, cle, issue) => { const k = `${o}|${cle}`; if (issue === 'refuse') registre.delete(k); else registre.set(k, { issue }); return true; },
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
    derniereActivite: async (o) => activite.get(o),
  };
}
function fauxStripe({ subs = {}, factures = {} } = {}) {
  return async (meth, chemin, params) => {
    let m;
    if ((m = /^subscriptions\/(.+)$/.exec(chemin))) { const s = subs[decodeURIComponent(m[1])]; return s ? { ok: true, data: s } : { ok: false, data: {} }; }
    if (chemin === 'invoices') { const l = factures[params && params.customer] || []; return { ok: true, data: { data: l.filter((f) => f.status === 'open') } }; }
    if ((m = /^invoices\/(.+)$/.exec(chemin))) { for (const l of Object.values(factures)) { const f = l.find((x) => x.id === m[1]); if (f) return { ok: true, data: f }; } return { ok: false, data: {} }; }
    if (chemin === 'billing_portal/sessions') return { ok: true, data: { url: `https://billing.stripe.com/p/session/${params.customer}` } };
    return { ok: false, data: {} };
  };
}

async function controles(CY, SM) {
  const f = [];
  const dit = (ok, quoi) => { if (!ok) f.push(quoi); };
  const proprio = new Set([P]);

  // ── C1 le registre ──
  {
    const d = fauxDeps();
    const r1 = await CY.envoyerCycle({ owner: A, type: 'impaye-j0', cle: 'impaye-j0:in_aaaaaa1', vars: { montant: 1699 }, maintenant: T0, deps: d });
    const r2 = await CY.envoyerCycle({ owner: A, type: 'impaye-j0', cle: 'impaye-j0:in_aaaaaa1', vars: { montant: 1699 }, maintenant: T0, deps: d });
    dit(r1 === 'envoye' && r2 === 'déjà envoyé' && d.envoyes.length === 1, 'C1 la même clé ne part qu’une fois');
    const w = { id: 'in_bbbbbb1', customer: 'cus_a', currency: 'eur', amount_paid: 1699, attempt_count: 1, status_transitions: { paid_at: T0 / 1000 } };
    await CY.mailDuWebhook({ type: 'invoice.paid', obj: w, owner: A, deps: d, proprio, maintenant: T0 });
    await CY.mailDuWebhook({ type: 'invoice.paid', obj: w, owner: A, deps: d, proprio, maintenant: T0 });
    await CY.mailDuWebhook({ type: 'invoice.paid', obj: { ...w, attempt_count: 3 }, owner: A, deps: d, proprio, maintenant: T0 });
    dit(d.envoyes.length === 2, `C1 un rejeu de webhook et « reçu » puis « réglé » de la même facture ⇒ un seul e-mail (vu ${d.envoyes.length - 1})`);
    const d2 = fauxDeps(); d2.envoyer = async (m) => { d2.envoyes.push(m); return { issue: 'refuse' }; };
    await CY.envoyerCycle({ owner: A, type: 'impaye-j0', cle: 'k:1', vars: { montant: 1699 }, deps: d2 });
    await CY.envoyerCycle({ owner: A, type: 'impaye-j0', cle: 'k:1', vars: { montant: 1699 }, deps: d2 });
    dit(d2.envoyes.length === 2, 'C1 un refus SMTP (rien n’est parti) libère la clé');
    const d3 = fauxDeps(); d3.reserver = async () => ({ reserve: false, raison: 'pas-su' });
    await CY.envoyerCycle({ owner: A, type: 'impaye-j0', cle: 'k:2', vars: { montant: 1699 }, deps: d3 });
    dit(d3.envoyes.length === 0, 'C1 réservation non confirmée par la base ⇒ rien ne part');
  }

  // ── C2 jamais à un abonné à jour ──
  {
    const ligne = (o, statut, x = {}) => ({ owner: o, statut, impaye_depuis: new Date(T0 - 4 * J).toISOString(), mode_test: false, abonnement_stripe: `sub_${o.slice(0, 4)}`, client_stripe: `cus_${o.slice(0, 4)}`, ...x });
    const subs = { sub_1111: { id: 'sub_1111', customer: 'cus_1111', status: 'active', current_period_end: (T0 + 20 * J) / 1000 }, sub_2222: { id: 'sub_2222', customer: 'cus_2222', status: 'past_due' } };
    const d = fauxDeps();
    const r = await CY.passageCycle({ maintenant: T0, deps: d, pret: true, proprio, stripe: fauxStripe({ subs, factures: { cus_1111: [{ id: 'in_x0', status: 'open', customer: 'cus_1111', currency: 'eur', amount_due: 1699 }], cus_2222: [{ id: 'in_x1', status: 'paid', customer: 'cus_2222' }] } }), lister: async () => [ligne(A, 'past_due'), ligne(B, 'past_due')] });
    dit(d.envoyes.length === 0 && r.envoyes === 0, `C2 base « impayé » mais Stripe « à jour », ou plus rien d’ouvert ⇒ aucune relance (vu ${d.envoyes.length})`);
    const d2 = fauxDeps();
    await CY.passageCycle({ maintenant: T0, deps: d2, pret: true, proprio, stripe: fauxStripe({ subs, factures: { cus_2222: [{ id: 'in_x2', status: 'open', customer: 'cus_2222', currency: 'eur', amount_due: 1699, hosted_invoice_url: 'https://invoice.stripe.com/i/x2' }] } }), lister: async () => [ligne(B, 'past_due')] });
    dit(d2.envoyes.length === 1 && /n’est pas passé|attente/.test(d2.envoyes[0].sujet) && /16,99/.test(d2.envoyes[0].texte), 'C2 une facture OUVERTE chez Stripe ⇒ la relance J+3, montant LU');
  }

  // ── C3 jamais un chiffre inventé ──
  {
    dit(CY.lignesChiffres(null).length === 0 && CY.lignesChiffres({ ventes: { etat: 'pas-su', n: 0 }, comptes: null }).length === 0, 'C3 « pas su » ⇒ aucune ligne de chiffres');
    dit(CY.lignesChiffres({ ventes: { etat: 'partiel', n: 0, eur: 0 } }).length === 0, 'C3 un partiel nul ne s’écrit pas (« au moins 0 » jamais)');
    const part = CY.lignesChiffres({ ventes: { etat: 'partiel', n: 3, eur: 90 } });
    dit(part.length === 2 && /au moins 3/.test(part[0][1]) && /au moins 90,00/.test(part[1][1]), 'C3 un partiel se dit « au moins »');
    const L = 'https://vrm.center/api/compte?mode=stripe-lien&j=x';
    const sans = CY.mailCycle('impaye-j0', { lien: L });
    dit(sans && !/\d+,\d\d/.test(sans.texte.split('—')[0]), 'C3 montant pas su ⇒ la phrase sans montant (aucun chiffre)');
    dit(CY.mailCycle('regle', { lien: L }) === null && CY.mailCycle('recu', { lien: L, date: T0 }) === null, 'C3 « réglé » / reçu sans montant LU ⇒ aucun e-mail');
    dit(CY.mailCycle('impaye-j7', { lien: L }) === null, 'C3 une date manquante ⇒ aucun e-mail (jamais un trou)');
    const semPartielle = { lundi: '2026-11-23', dimanche: '2026-11-29', vendu: { etat: 'partiel', n: 2, eur: 50 }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'su', n: 0 } };
    dit(CY.mailCycle('essai-inactif', { lien: 'https://vrm.center/', desinscription: L, semaine: semPartielle }) === null, 'C3 « pendant ton absence » refusé sur des chiffres partiels');
    const semSure = { ...semPartielle, vendu: { etat: 'su', n: 2, eur: 50 }, benefice: { etat: 'partiel', brut: 20, n: 2, nCout: 1 } };
    const inactif = CY.mailCycle('essai-inactif', { lien: 'https://vrm.center/', desinscription: L, semaine: semSure });
    dit(inactif && /50,00/.test(inactif.texte) && /sur 1 vente de 2/.test(inactif.texte) && !/au moins 20/.test(inactif.texte), 'C3 « pendant ton absence » sur des chiffres sûrs : bénéfice avec sa couverture, jamais « au moins »');
    const vide = { ...semSure, vendu: { etat: 'su', n: 0, eur: 0 }, aEnvoyer: { etat: 'su', n: 0 } };
    dit(SM.semaineVide(vide) === true && SM.semaineVide({ vendu: { etat: 'pas-su' }, aEnvoyer: { etat: 'pas-su' }, aRetirer: { etat: 'pas-su' } }) === true, 'C3 « Ta semaine » : rien à dire ou rien lu ⇒ pas d’e-mail');
    const t = SM.texteSemaine(semSure, { lien: L });
    dit(/sur 1 vente de 2/.test(t.texte) && !/au moins 20/.test(t.texte), 'C3 « Ta semaine » : bénéfice partiel = brut connu + couverture');
  }

  // ── C4 les liens ──
  {
    const j = CY.jetonStripe(A, 'portail', { maintenant: T0, service: SERVICE });
    dit(!!CY.lireJetonStripe(j, { maintenant: T0, service: SERVICE }) && CY.lireJetonStripe(j, { maintenant: T0, service: 'autre' }) === null, 'C4 le lien est signé (une autre clé ne le lit pas)');
    dit(CY.lireJetonStripe(j.replace('.portail.', '.payer.'), { maintenant: T0, service: SERVICE }) === null, 'C4 changer l’action casse la signature');
    dit(CY.lireJetonStripe(j, { maintenant: T0 + 60 * J, service: SERVICE }).expire === true, 'C4 le lien expire');
    const lire = async (o) => ({ client_stripe: o === A ? 'cus_a' : 'cus_b' });
    const st = fauxStripe({ factures: { cus_a: [{ id: 'in_aaaaaa9', status: 'open', customer: 'cus_a', hosted_invoice_url: 'https://invoice.stripe.com/i/a' }], cus_b: [{ id: 'in_bbbbbb9', status: 'open', customer: 'cus_b', hosted_invoice_url: 'https://invoice.stripe.com/i/b' }] } });
    const go = (jeton) => CY.routeStripeLien({ jeton, maintenant: T0, service: SERVICE, lireLigne: lire, stripe: st, pret: true });
    const r1 = await go(j), r2 = await go(CY.jetonStripe(A, 'payer', { maintenant: T0, service: SERVICE })), r3 = await go(CY.jetonStripe(A, 'facture', { ref: 'in_bbbbbb9', maintenant: T0, service: SERVICE })), r4 = await go('nimporte.quoi'), r5 = await go(CY.jetonStripe(A, 'reprendre', { maintenant: T0, service: SERVICE }));
    dit(r1.location === 'https://billing.stripe.com/p/session/cus_a', 'C4 « portail » ⇒ le portail Stripe de CE client');
    dit(r2.location === 'https://invoice.stripe.com/i/a', 'C4 « payer » ⇒ la page de SA facture ouverte');
    dit(!/\/i\/b$/.test(r3.location), 'C4 la facture d’un AUTRE client n’est jamais ouverte');
    dit(r4.location === CY.LIEN_ABONNEMENT && /^https:\/\/vrm\.center\/\?tab=settings&vue=abonnement&reprendre=1$/.test(r5.location), 'C4 lien faux ⇒ page Abonnement ; « reprendre » ⇒ page Abonnement (les deux cases de la loi)');
    for (const type of Object.keys(CY.MODELES)) {
      // (24 déc., arrivee-client) « ouvert-site » nomme le site ouvert, la lettre du mois porte ses lignes : des données complètes les ont.
      const m = CY.mailCycle(type, { recap: { nom: 'Client Exemple', contrat: 'VRM', recue: '1er mars 2027 à 10:00', montant: '10,00 €' }, site: 'leboncoin', liste: ['Une nouveauté du mois inventée.'], lien: CY.lienStripe(A, 'portail', { service: SERVICE }), desinscription: 'https://vrm.center/api/compte?mode=relances&d=x', montant: 1699, date: T0 + 5 * J, mois: T0, semaine: { lundi: '2026-11-23', dimanche: '2026-11-29', vendu: { etat: 'su', n: 1, eur: 10 }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'su', n: 0 } } });
      if (!m) { f.push(`C4 ${type} : aucun e-mail rendu sur des données complètes`); continue; }
      const hrefs = [...m.html.matchAll(/href="([^"]+)"/g)].map((x) => x[1].replace(/&amp;/g, '&'));
      const etrangers = hrefs.filter((h) => !/^https:\/\/vrm\.center(\/|$)/.test(h));
      dit(!etrangers.length, `C4 ${type} : lien hors de vrm.center (${etrangers[0]})`);
      dit(!/<input|<form|numéro de carte|card number/i.test(m.html), `C4 ${type} : aucune saisie de carte dans l’e-mail`);
      dit((m.html.match(/data-vv="plein"/g) || []).length === 1, `C4 ${type} : UN bouton`);
    }
  }

  // ── C5 à qui jamais ──
  {
    const d = fauxDeps({ desinscrits: new Set([A]) });
    const w = { id: 'in_cccccc1', customer: 'cus_a', currency: 'eur', amount_due: 1699, attempt_count: 1, billing_reason: 'subscription_cycle' };
    await CY.mailDuWebhook({ type: 'invoice.payment_failed', obj: w, owner: P, deps: d, proprio });
    await CY.mailDuWebhook({ type: 'invoice.payment_failed', obj: w, owner: B, deps: d, proprio, livemode: false });
    dit(d.envoyes.length === 0, 'C5 propriétaire de l’installation et mode test : rien');
    await CY.mailDuWebhook({ type: 'invoice.payment_failed', obj: w, owner: A, deps: d, proprio });
    dit(d.envoyes.length === 1, 'C5 désinscrit des relances : un transactionnel (paiement échoué) part quand même');
    const r = await CY.envoyerCycle({ owner: A, type: 'parti-j30', cle: 'parti-j30:sub_a', deps: d });
    dit(r === 'désinscrit' && d.envoyes.length === 1, 'C5 désinscrit : une relance facultative ne part pas');
    const d2 = fauxDeps(); d2.cfg = { ...d2.cfg, pret: false };
    await CY.envoyerCycle({ owner: A, type: 'impaye-j0', cle: 'x', vars: { montant: 1699 }, deps: d2 });
    dit(d2.envoyes.length === 0, 'C5 envoi pas configuré : rien');
    await CY.mailDuWebhook({ type: 'invoice.payment_failed', obj: { ...w, attempt_count: 2 }, owner: B, deps: fauxDeps(), proprio });
  }

  // ── C8 la carte (décision de Julien) : la marque et les 4 derniers chiffres SEULEMENT ──
  {
    const L = 'https://vrm.center/api/compte?mode=stripe-lien&j=x';
    const pm = { card: { brand: 'visa', last4: '4242', exp_month: 12, exp_year: 2027, country: 'FR', funding: 'credit' }, billing_details: { name: 'Nom Exemple' } };
    const m = CY.mailCycle('impaye-j0', { montant: 1699, lien: L, carte: CY.carteDe(pm) });
    dit(m && /Visa •••• 4242/.test(m.texte) && !/12\/27|2027|Nom Exemple|\bFR\b|credit/.test(m.texte + m.html), 'C8 la carte : marque et 4 derniers chiffres, rien d’autre');
    dit(CY.carteDe({ card: { brand: 'visa', last4: '42a4' } }) === null && CY.carteDe(null) === null, 'C8 une carte de forme inattendue n’est pas écrite');
    const r = CY.mailCycle('recu', { montant: 1699, date: T0, lien: L, carte: CY.carteDe(pm) });
    dit(r && !/4242/.test(r.texte), 'C8 la carte n’apparaît que sur un paiement refusé');
  }

  // ── C6 les calendriers ──
  {
    const iso = (t) => new Date(t).toISOString();
    const e = (j) => CY.etapeImpaye({ subId: 'sub_x', impayeDepuis: iso(T0 - j * J), maintenant: T0 });
    dit(e(1) === null && e(3).type === 'impaye-j3' && e(7).type === 'impaye-j7' && e(14).type === 'impaye-apercu' && e(9).type === 'impaye-j7', 'C6 impayé : rien avant J+3, puis J+3, J+7, aperçu à J+14 (la base ferme)');
    dit(CY.etapeImpaye({ subId: 'sub_x', impayeDepuis: iso(T0 - 8 * J), maintenant: T0, envois: { [`impaye-j7:sub_x:${new Date(T0 - 8 * J).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' })}`]: { issue: 'envoye' } } }) === null, 'C6 impayé : une étape partie ne repart pas');
    const ef = (j) => (CY.etapeEssaiFini({ subId: 's', fin: T0 - j * J, maintenant: T0 }) || {}).type || null;
    dit(ef(0) === 'essai-fini' && ef(3) === 'essai-fini-j3' && ef(10) === 'essai-fini-j10' && ef(25) === null, 'C6 essai fini : J0, J+3, J+10, puis plus rien');
    const es = (j, annule) => (CY.etapeEssai({ subId: 's', fin: T0 + j * J + 3600e3, annule, maintenant: T0 }) || {}).type || null;
    dit(es(3, true) === 'essai-j3-resilie' && es(3, false) === null && es(1, false) === 'essai-j1' && es(1, true) === 'essai-j1-resilie' && es(2, true) === null, 'C6 essai : J-3 si résilié (sinon le rappel de prélèvement), J-1 pour tous');
    const T5 = T0 + 5 * J;
    const car = CY.carteAExpirer({ expMois: 12, expAnnee: 2026, prochain: T5 + 40 * J, maintenant: T5 });
    dit(!!car && CY.carteAExpirer({ expMois: 12, expAnnee: 2026, prochain: T5 + 10 * J, maintenant: T5 }) === null && CY.carteAExpirer({ expMois: 6, expAnnee: 2027, prochain: T5 + 40 * J, maintenant: T5 }) === null, 'C6 carte : seulement si elle expire avant le prochain prélèvement, dans les 30 jours');
    dit((CY.etapeParti({ subId: 's', fin: T0 - 31 * J, maintenant: T0 }) || {}).type === 'parti-j30' && CY.etapeParti({ subId: 's', fin: T0 - 10 * J, maintenant: T0 }) === null, 'C6 « toujours là » : 30 jours après la fin');
    // (7 déc., fix-mails-cycle) Un essai dure 7 jours : 3 jours sans session, PENDANT l'essai (jamais le dernier matin, ni le
    // jour du rappel J-3) — avant, le seuil de 7 jours ne laissait partir l'e-mail qu'au dernier matin.
    dit((CY.etapeInactif({ subId: 's', derniere: T0 - 3 * J, fin: T0 + 4 * J + 3600e3, maintenant: T0 }) || {}).type === 'essai-inactif' && CY.etapeInactif({ subId: 's', derniere: T0 - 2 * J, fin: T0 + 4 * J, maintenant: T0 }) === null && CY.etapeInactif({ subId: 's', derniere: T0 - 7 * J, fin: T0 + 3600e3, maintenant: T0 }) === null && CY.etapeInactif({ subId: 's', derniere: undefined, fin: T0 + 4 * J, maintenant: T0 }) === null, 'C6 inactif : 3 jours sans session pendant l’essai, jamais le dernier jour, jamais sur une activité « pas sue »');
    dit(CY.finDEssai({ status: 'canceled', trial_end: 1000, ended_at: 1000 }) === 1000e3 && CY.finDEssai({ status: 'canceled', trial_end: 1000, ended_at: 1000 + 40 * 86400 }) === null, 'C6 un abonnement PAYÉ terminé n’est pas un « essai fini »');
  }
  return f;
}

function cablage() {
  const f = [];
  const compte = fs.readFileSync(path.join(RACINE, 'api/compte.js'), 'utf8');
  const cron = fs.readFileSync(path.join(RACINE, 'api/ship-reminders.js'), 'utf8');
  if (!/type === 'invoice\.payment_failed'[\s\S]{0,800}mailDuWebhook/.test(compte)) f.push('C7 le webhook ne branche pas invoice.payment_failed sur le cycle');
  if (!/reglerGains\(pp\)[\s\S]{0,400}mailDuWebhook\(\{ type, obj, owner/.test(compte)) f.push('C7 invoice.paid ne branche pas le reçu / « réglé »');
  if (!/customer\.subscription\.updated' \|\| type === 'customer\.subscription\.deleted'[\s\S]{0,300}mailDuWebhook/.test(compte)) f.push('C7 résiliation / fin non branchées');
  if (!/envoyerBienvenue\(/.test(compte)) f.push('C7 la bienvenue au début de l’essai n’est pas branchée');
  if (!/mode === 'stripe-lien'[\s\S]{0,400}routeStripeLien/.test(compte)) f.push('C7 la route stripe-lien manque');
  if (!/passageCycle\(\{/.test(cron) || !/semaineMailVendeur\(/.test(cron)) f.push('C7 le cron ne lance pas le cycle ou « Ta semaine »');
  const n = fs.readdirSync(path.join(RACINE, 'api')).filter((x) => x.endsWith('.js')).length;
  if (n > 12) f.push(`C7 ${n} fonctions api/ (12 au plus)`);
  return f;
}

(async () => {
  const imp = (r, p) => import(pathToFileURL(path.join(r, p)).href);
  const CY = await imp(RACINE, 'api/_lib/cycle-mails.js');
  const SM = await imp(RACINE, 'api/_lib/bilan-semaine-mail.js');
  globalThis.VRM_EDITEUR = undefined;
  const fautes = [...(await controles(CY, SM)), ...cablage()];
  for (const x of fautes) console.error('❌ ' + x);
  let rouge = fautes.length;
  if (!rouge) console.log('✅ C1–C7 : une fois par événement, jamais à un abonné à jour, aucun chiffre inventé, boutons vers Stripe, à qui jamais, calendriers, câblage');

  // --prouve (par défaut) : la règle mutée dans une COPIE du module doit rougir.
  if (!process.argv.includes('--sans-preuve')) {
    const src = fs.readFileSync(path.join(RACINE, 'api/_lib/cycle-mails.js'), 'utf8');
    const mutations = [
      ['registre ignoré (deja toujours faux)', (s) => s.replace("if (!res || !res.reserve) return res && res.raison === 'deja' ? 'déjà envoyé' : 'réservation non confirmée';", '')],
      ['facture ouverte non vérifiée', (s) => s.replace("if (!ouverte) { ign('rien d’ouvert (à jour)'); continue; }", '')],
      ['Stripe « actif » pris pour impayé', (s) => s.replace("if (sub.status === 'past_due' || sub.status === 'unpaid') {", "if (true) {")],
      ['facture d’un autre client ouverte', (s) => s.replace('f && f.customer === client &&', 'f &&')],
      ['partiel écrit comme sûr', (s) => s.replace("(v.etat === 'partiel' ? T('c.auMoins', { x }) : x)", 'x')],
      ['« pendant ton absence » sans chiffres sûrs', (s) => s.replace('if (M.semaine && !chiffresSurs(semaine)) return null;', '')],
      ['désinscription ignorée', (s) => s.replace("if (choix.desinscrit === true) return 'désinscrit';", '')],
      ['propriétaire non écarté', (s) => s.replace("if (!p || p.has(String(owner).toLowerCase())) return null;", 'if (!p) return null;')],
      ['reçu et réglé sous deux clés', (s) => s.replace('`paye:${obj.id}`', "`${Number(obj.attempt_count) > 1 ? 'regle' : 'recu'}:${obj.id}`")],
      ['montant inventé (16,99 par défaut)', (s) => s.replace("const montantTxt = Number.isSafeInteger(montant) && montant > 0 ? eurosMail(montant / 100, L) : '';", "const montantTxt = eurosMail((Number.isSafeInteger(montant) && montant > 0 ? montant : 1699) / 100, L);")],
      ['carte : l’expiration écrite aussi', (s) => s.replace("return { marque: MARQUES[String(c.brand || '').toLowerCase()] || '', fin: String(c.last4) };", "return { marque: MARQUES[String(c.brand || '').toLowerCase()] || '', fin: `${c.last4} exp. ${c.exp_month}/${String(c.exp_year).slice(2)}` };").replace("/^\\d{4}$/.test(String(carte.fin || ''))", 'carte.fin')],
      ['lien sans signature vérifiée', (s) => s.replace('if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;', '')],
    ];
    // La copie mutée vit À CÔTÉ du module (mêmes imports relatifs, aucun gros dossier copié), effacée à la fin.
    const fics = [];
    try {
      let i = 0;
      for (const [nom, muter] of mutations) {
        const s2 = muter(src);
        if (s2 === src) { console.error(`❌ mutation « ${nom} » : le texte visé n’existe plus`); rouge++; continue; }
        const fic = path.join(RACINE, 'api/_lib', `.cycle-mails-mutation-${process.pid}-${i++}.js`);
        fs.writeFileSync(fic, s2); fics.push(fic);
        const CYm = await import(pathToFileURL(fic).href);
        const n = (await controles(CYm, SM)).length;
        if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n})`);
        else { console.error(`❌ mutation « ${nom} » passe inaperçue`); rouge++; }
      }
    } finally { for (const x of fics) { try { fs.unlinkSync(x); } catch (_) {} } }
  }
  if (rouge) { console.error(`❌ ${rouge} rouge(s)`); process.exit(1); }
  console.log('✅ audit-mails-cycle : tout est vert');
})().catch((e) => { console.error('❌ ' + (e && e.stack || e)); process.exit(1); });
