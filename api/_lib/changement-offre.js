// ══════════════════════════════════════════════════════════════════════════════
// CHANGER D'OFFRE SOI-MÊME — MONTÉE, DESCENTE, PORTAIL (la pause : api/_lib/pause-regle.js) (23 déc., lancement — Julien, mot pour mot :
// « pouvoir upgrader, pouvoir descendre d'abonnement ; si j'augmente, je dois avoir toutes les fonctionnalités que j'ai
// payées ; si je redescends à 10 €, je perds ce que j'avais et je n'ai que celles à 10 € »).
// Récit : docs/passation/2026-12-23-lancement.md.
// ══════════════════════════════════════════════════════════════════════════════
// LA RÈGLE (une seule, pour la route `changer-plan` ET le portail client de Stripe) :
//   · MONTÉE (offre plus chère, ou mensuel → annuel) : IMMÉDIATE dès le paiement confirmé. Le prorata est facturé
//     tout de suite (`always_invoice`) et le changement n'est appliqué QUE si cette facture est payée
//     (`payment_behavior: pending_if_incomplete`) : jamais une offre plus chère ouverte sans paiement.
//   · DESCENTE (offre moins chère, ou annuel → mensuel) : à la FIN de la période déjà payée (il garde ce qu'il a payé
//     jusque-là) — un calendrier d'abonnement Stripe (`subscription_schedules`) à deux phases : l'offre actuelle
//     jusqu'à la fin de période, puis la nouvelle. Au changement de phase, Stripe envoie `customer.subscription.updated`
//     et le webhook range le nouveau plan (lu du PRIX) : les droits deviennent EXACTEMENT ceux de la nouvelle offre.
//   · MÊME OFFRE choisie alors qu'une descente est prévue ⇒ la descente est ANNULÉE (calendrier libéré).
//   · Le portail de Stripe suit la même règle : sa configuration (créée par le serveur, `configurationPortail`) ne
//     propose QUE les prix ACTUELS de la grille, ouverts, et planifie les descentes en fin de période
//     (`schedule_at_period_end` : montant qui baisse, période qui raccourcit).
// ⚠️ LA VÉRITÉ EST LE SERVEUR : le plan est toujours relu du prix de SON abonnement chez Stripe (webhook, route
//    `abonnement`) ; jamais d'un champ du navigateur. Rien de ses données n'est supprimé à une descente : ce qui sort
//    de l'offre passe en aperçu (CGV, src/abonnement/apercu.js).
// Pur sauf `appliquerChangement` et `assurerConfigurationPortail`, qui reçoivent `stripeApi` (injecté :
// le banc les exécute sur un Stripe simulé, aucun appel réel).
// ══════════════════════════════════════════════════════════════════════════════

import { sansMarque } from './prix-garanti.js';

// LES PARAMÈTRES DE LA MONTÉE : une seule écriture, pour l'aperçu et pour le vrai changement.
//   · mois ⇄ an : `billing_cycle_anchor: 'now'` — l'année payée commence aujourd'hui (en facturation « flexible », le défaut de
//     notre version d'API, Stripe garderait sinon l'ancienne échéance).
export function parametresMontee({ articleId, prixId, date, autreRythme = false }) {
  return {
    items: [{ id: articleId, price: prixId, quantity: 1 }],
    proration_behavior: 'always_invoice',
    proration_date: date,
    ...(autreRythme ? { billing_cycle_anchor: 'now' } : {}),
  };
}

// Le rang d'une offre : ce qu'elle ouvre. `solo` (ancien, 15 €) = une plateforme, tout VRM ⇒ rang de `pro`.
export const RANG_OFFRE = Object.freeze({ gratuit: 0, extension: 1, solo: 2, pro: 2, illimite: 3 });

// 'monte' · 'descend' · 'meme' · null (pas su : rien ne change).
export function sensChangement({ planActuel, intervalleActuel, planCible, intervalleCible }) {
  const a = RANG_OFFRE[planActuel], c = RANG_OFFRE[planCible];
  if (a == null || c == null) return null;
  if (c > a) return 'monte';
  if (c < a) return 'descend';
  if (planActuel !== planCible) return null;   // même rang, autre offre (ancien Solo ⇄ 19,99 €) : pas décidé ici
  const ia = intervalleActuel === 'year' ? 2 : intervalleActuel === 'month' ? 1 : 0;
  const ic = intervalleCible === 'year' ? 2 : intervalleCible === 'month' ? 1 : 0;
  if (!ia || !ic) return ia === ic ? 'meme' : null;
  return ic > ia ? 'monte' : ic < ia ? 'descend' : 'meme';
}

// La fin de la période payée (secondes Stripe) : sur l'abonnement ou sur son article (API « basil » et après).
export function finPeriodeS(sub) {
  const it = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null;
  const t = Number((sub && sub.current_period_end) || (it && it.current_period_end) || 0);
  return Number.isFinite(t) && t > 0 ? t : null;
}
export const idSchedule = (sub) => { const s = sub && sub.schedule; return typeof s === 'string' ? s : (s && s.id) || ''; };

// La phase À VENIR d'un calendrier (celle qui commence après maintenant) : { prix, le (ms) } ou null.
export function phaseAVenir(schedule, maintenantMs = Date.now()) {
  const ph = schedule && Array.isArray(schedule.phases) ? schedule.phases : [];
  const n = Math.floor(maintenantMs / 1000);
  const p = ph.find((x) => x && Number(x.start_date) > n);
  if (!p) return null;
  const it = Array.isArray(p.items) ? p.items[0] : null;
  const prix = it ? (typeof it.price === 'string' ? { id: it.price } : it.price || null) : null;
  return prix && prix.id ? { prix, le: Number(p.start_date) * 1000 } : null;
}

// LES REMISES DE SON ABONNEMENT (le coupon « à vie » de lancement −30 % / −10 %, un coupon partenaire…), à reporter dans
// CHAQUE phase d'un calendrier. Stripe, mot pour mot (docs.stripe.com/api/subscription_schedules/update, `phases.discounts`) :
// « If not specified, inherits the discount from the subscription's customer. » — la remise du CLIENT, pas celle de
// l'abonnement : une phase sans `discounts` ferait perdre le coupon posé à la souscription (Checkout `discounts`).
// Chaque remise est REPRISE telle quelle (`{ discount: 'di_…' }`, « ID of an existing discount on the object (or one of its
// ancestors) to reuse ») : même coupon, même durée restante, jamais un nouveau coupon. `sub.discounts` : ids (forme par
// défaut) ou objets développés ; `sub.discount` : l'ancienne forme (un seul objet).
export function remisesAbonnement(sub) {
  const ids = [];
  const ajoute = (d) => {
    const id = typeof d === 'string' ? d : (d && typeof d === 'object' && typeof d.id === 'string' ? d.id : '');
    if (id && !ids.includes(id)) ids.push(id);
  };
  if (sub && Array.isArray(sub.discounts)) sub.discounts.forEach(ajoute);
  if (sub && sub.discount && typeof sub.discount === 'object') ajoute(sub.discount);
  return ids.map((id) => ({ discount: id }));
}
// Les remises posées sur l'ARTICLE (VRM n'en pose pas ; reprises sur l'article actuel, phase 1, s'il y en a).
export function remisesArticle(sub) {
  const it = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null;
  return remisesAbonnement(it ? { discounts: it.discounts } : null);
}

// LES PARAMÈTRES des deux phases d'une descente : l'article actuel jusqu'à la fin de période, puis le nouveau prix.
// `debut` = début de la phase en cours (secondes, lu du calendrier) ; `fin` = fin de période (secondes).
// `remises` (remisesAbonnement) : posées sur LES DEUX phases ; aucune ⇒ le champ n'est pas envoyé (comportement de Stripe :
// celle du client, comme l'abonnement sans remise propre).
export function phasesDescente({ prixActuel, prixCible, debut, fin, metadata = {}, remises = [], remisesArticle: rArt = [] }) {
  if (!prixActuel || !prixCible || !Number.isFinite(debut) || !Number.isFinite(fin) || fin <= debut) return null;
  const avecRemises = Array.isArray(remises) && remises.length ? { discounts: remises } : {};
  return {
    end_behavior: 'release',
    proration_behavior: 'none',
    phases: [
      { items: [{ price: prixActuel, quantity: 1, ...(Array.isArray(rArt) && rArt.length ? { discounts: rArt } : {}) }], start_date: debut, end_date: fin, ...avecRemises },
      { items: [{ price: prixCible, quantity: 1 }], metadata, ...avecRemises },
    ],
  };
}


// ── LE PORTAIL CLIENT : sa configuration, limitée aux prix ACTUELS de la grille ─────────────────────────────────
// `prix` : [{ id, product }] — les prix OUVERTS (mensuels et annuels), lus chez Stripe par le serveur.
// (1er janv. 2027) `sansOffres` : caisse fermée — la même page, sans changement d'offre.
export function configurationPortail({ prix, retour, sansOffres = false }) {
  const parProduit = new Map();
  for (const p of !sansOffres && Array.isArray(prix) ? prix : []) {
    if (!p || !/^price_/.test(String(p.id || '')) || !p.product) continue;
    const prod = typeof p.product === 'string' ? p.product : p.product.id;
    if (!prod) continue;
    if (!parProduit.has(prod)) parProduit.set(prod, []);
    if (!parProduit.get(prod).includes(p.id)) parProduit.get(prod).push(p.id);
  }
  const products = [...parProduit.entries()].map(([product, prices]) => ({ product, prices }));
  const empreinte = sansOffres ? 'sans-offres' : products.map((x) => `${x.product}:${x.prices.slice().sort().join('+')}`).sort().join('|');
  return {
    empreinte,
    params: {
      business_profile: { headline: 'VRM — ton abonnement' },
      default_return_url: retour,
      features: {
        invoice_history: { enabled: true },
        payment_method_update: { enabled: true },
        customer_update: { enabled: true, allowed_updates: ['address', 'tax_id'] },
        subscription_cancel: { enabled: true, mode: 'at_period_end', proration_behavior: 'none' },
        subscription_update: products.length ? {
          enabled: true,
          default_allowed_updates: ['price'],
          proration_behavior: 'always_invoice',
          products,
          schedule_at_period_end: { conditions: [{ type: 'decreasing_item_amount' }, { type: 'shortening_interval' }] },
        } : { enabled: false },
      },
      metadata: { vrm_grille: empreinte.slice(0, 450) },
    },
  };
}
// La configuration du portail pour la grille du moment : retrouvée (même empreinte) ou créée. `null` = pas su
// (le portail s'ouvre alors SANS changement d'offre : jamais un prix archivé ou une plateforme fermée proposés).
export async function assurerConfigurationPortail({ prix, retour, stripeApi, sansOffres = false }) {
  const { empreinte, params } = configurationPortail({ prix, retour, sansOffres });
  if (!empreinte) return null;
  const l = await stripeApi('GET', 'billing_portal/configurations', { active: 'true', limit: 100 });
  const deja = l && l.ok && l.data && Array.isArray(l.data.data) ? l.data.data.find((c) => c && c.metadata && c.metadata.vrm_grille === empreinte.slice(0, 450)) : null;
  if (deja && deja.id) return deja.id;
  if (!l || !l.ok) return null;
  const c = await stripeApi('POST', 'billing_portal/configurations', params, `vrm-portail-${empreinte.length}-${hash(empreinte)}`);
  return c && c.ok && c.data && c.data.id ? c.data.id : null;
}
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }

// ── APPLIQUER (Stripe injecté) ──────────────────────────────────────────────────────────────────────────────────
// sub : SON abonnement relu ; cible : { plan, prixId } ; actuel : { plan, prixId, articleId, intervalle } ;
// intervalleCible ; meta : métadonnées à poser (CGV acceptées, plan visé). Rend :
//   { ok, effet: 'immediat' | 'fin-periode' | 'annule-prevu' | 'inchange' | 'en-attente', le?, preleve?, erreur? }
//   erreur 'banque' : le paiement du prorata a été REFUSÉ (rien n'a changé) ; `descenteRemise` / `descenteAnnulee` : la descente
//   prévue avant est de nouveau prévue / n'a pas pu l'être. `dateProrata` (s) : celle de l'aperçu montré (apercu-changement.js).
export async function appliquerChangement({ sub, actuel, cible, intervalleCible, meta: metaBrute = {}, stripeApi, cle, dateProrata = Math.floor(Date.now() / 1000) }) {
  // (24 déc., prix garanti) La marque « prix garanti » (api/_lib/prix-garanti.js) n'est JAMAIS réécrite par un changement d'offre :
  // posée une fois par le serveur à la souscription, elle suit l'abonnement tant qu'il continue.
  const meta = sansMarque(metaBrute) || {};
  // Un abonnement d'une forme ancienne (plan pas sûr : CGV d'avant, ancien prix) : changé TOUT DE SUITE, au prorata payé,
  // comme avant le 23 déc. (jamais bloqué), sauf le même prix (rien à faire).
  let sens = sensChangement({ planActuel: actuel.plan, intervalleActuel: actuel.intervalle, planCible: cible.plan, intervalleCible });
  if (!sens) sens = actuel.prixId && actuel.prixId === cible.prixId ? 'meme' : 'monte';
  const sched = idSchedule(sub);
  const liberer = async () => {
    if (!sched) return true;
    const r = await stripeApi('POST', `subscription_schedules/${encodeURIComponent(sched)}/release`, {}, `${cle}-release-${sched}`);
    return !!(r && (r.ok || (r.data && r.data.error && /released|canceled|not active/i.test(String(r.data.error.message || '')))));
  };
  if (sens === 'meme') {
    if (!sched) return { ok: true, effet: 'inchange' };
    return (await liberer()) ? { ok: true, effet: 'annule-prevu' } : { ok: false, erreur: 'stripe' };
  }
  if (sens === 'monte') {
    // (26 déc., ro-prorata) UNE DESCENTE ÉTAIT PRÉVUE : lue AVANT d'être levée, REMISE si la montée n'aboutit pas (banque qui refuse,
    // confirmation en attente) — sinon il croirait descendre et paierait plein. Pas lue ⇒ rien n'est touché.
    let prevue = null;
    if (sched) {
      const g = await stripeApi('GET', `subscription_schedules/${encodeURIComponent(sched)}`);
      if (!g || !g.ok || !g.data) return { ok: false, erreur: 'stripe', status: g && g.status, data: g && g.data };
      const ph = phaseAVenir(g.data);
      if (ph) prevue = { prixId: ph.prix.id, meta: sansMarque((g.data.phases.find((x) => Number(x.start_date) * 1000 === ph.le) || {}).metadata) || {} };
      if (!(await liberer())) return { ok: false, erreur: 'stripe' };
    }
    // true = remise (ou rien n'était prévu) · false = levée et pas remise (l'appelant le dit).
    const remettre = async () => {
      if (!prevue) return { ok: true, calendrier: '' };
      const p = await poserDescente({ sub: { ...sub, schedule: null }, prixActuel: actuel.prixId, prixCible: prevue.prixId, meta: prevue.meta, stripeApi, cle: `${cle}-remise` });
      return { ok: p.ok, calendrier: p.calendrier || '' };
    };
    // Les remises : PAS de `discounts` envoyé — « If not specified or empty array, it leaves the subscription's discounts
    // unchanged » (docs.stripe.com/api/subscriptions/update) : le coupon « à vie » reste sur l'abonnement.
    const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, {
      ...parametresMontee({ articleId: actuel.articleId, prixId: cible.prixId, date: dateProrata, autreRythme: !!actuel.intervalle && actuel.intervalle !== intervalleCible }),
      payment_behavior: 'pending_if_incomplete',
      expand: ['latest_invoice'],
    }, `${cle}-monte`);
    if (!r || !r.ok || !r.data) { const rem = await remettre(); return { ok: false, erreur: 'stripe', status: r && r.status, data: r && r.data, ...(sched && !rem.ok ? { descenteAnnulee: true } : {}) }; }
    // `pending_update` : la facture du prorata n'est pas payée, RIEN n'a changé (docs.stripe.com/billing/subscriptions/pending-updates).
    // Deux causes, lues sur SON paiement : la banque a REFUSÉ, ou elle demande une confirmation (3-D Secure).
    if (r.data.pending_update) {
      const f = r.data.latest_invoice, fid = typeof f === 'string' ? f : (f && f.id) || '';
      if (await paiementRefuse(fid, stripeApi)) {
        // Refusé : la facture est annulée (Stripe ne la réessaiera pas dans la nuit), le changement avec elle.
        const v = await stripeApi('POST', `invoices/${encodeURIComponent(fid)}/void`, {}, `${cle}-void`);
        if (v && v.ok) { const rem = await remettre(); return { ok: false, erreur: 'banque', descenteRemise: !!prevue && rem.ok, ...(sched && !rem.ok ? { descenteAnnulee: true } : {}) }; }
      }
      // À confirmer : la page de la facture chez Stripe. La descente prévue est remise d'ici là ; marquée, elle se lève quand le
      // paiement passe (webhook, `leverDescentePerimee`).
      const rem = await remettre();
      if (rem.calendrier) await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { metadata: { [META_MONTEE_CALENDRIER]: rem.calendrier, [META_MONTEE_PRIX]: cible.prixId } }, `${cle}-marque`);
      const lien = f && typeof f === 'object' && typeof f.hosted_invoice_url === 'string' && /^https:\/\/invoice\.stripe\.com\//.test(f.hosted_invoice_url) ? f.hosted_invoice_url : null;
      return { ok: true, effet: 'en-attente', lienPaiement: lien, ...(sched && !rem.ok ? { descenteAnnulee: true } : {}) };
    }
    // Les CGV acceptées et le plan visé : une 2e écriture, quand la montée est PAYÉE.
    const m = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { metadata: meta }, `${cle}-meta`);
    const paye = r.data.latest_invoice && typeof r.data.latest_invoice === 'object' && Number.isInteger(r.data.latest_invoice.amount_paid) ? r.data.latest_invoice.amount_paid : null;
    return { ok: true, effet: 'immediat', preleve: paye, sub: m && m.ok && m.data && m.data.id ? m.data : { ...r.data, metadata: { ...(r.data.metadata || {}), ...meta } } };
  }
  // DESCENTE : à la fin de la période payée.
  if (sub.metadata && sub.metadata[META_MONTEE_CALENDRIER]) await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { metadata: { [META_MONTEE_CALENDRIER]: '', [META_MONTEE_PRIX]: '' } }, `${cle}-demarque`);
  return poserDescente({ sub, prixActuel: actuel.prixId, prixCible: cible.prixId, meta, stripeApi, cle });
}

// UNE DESCENTE À LA FIN DE LA PÉRIODE, posée sur le calendrier de l'abonnement (le sien s'il en a un, jamais un second).
export async function poserDescente({ sub, prixActuel, prixCible, meta = {}, stripeApi, cle }) {
  const sched = idSchedule(sub);
  const fin = finPeriodeS(sub);
  if (!fin) return { ok: false, erreur: 'periode' };
  let schedule = null;
  if (sched) {
    const g = await stripeApi('GET', `subscription_schedules/${encodeURIComponent(sched)}`);
    schedule = g && g.ok ? g.data : null;
  } else {
    const c = await stripeApi('POST', 'subscription_schedules', { from_subscription: sub.id }, `${cle}-sched`);
    schedule = c && c.ok ? c.data : null;
  }
  if (!schedule || !schedule.id) return { ok: false, erreur: 'stripe' };
  const ph0 = (schedule.current_phase && Number(schedule.current_phase.start_date)) || (Array.isArray(schedule.phases) && schedule.phases[0] && Number(schedule.phases[0].start_date)) || null;
  const params = phasesDescente({ prixActuel, prixCible, debut: ph0, fin, metadata: meta, remises: remisesAbonnement(sub), remisesArticle: remisesArticle(sub) });
  if (!params) return { ok: false, erreur: 'periode' };
  const u = await stripeApi('POST', `subscription_schedules/${encodeURIComponent(schedule.id)}`, params, `${cle}-phases`);
  if (!u || !u.ok) return { ok: false, erreur: 'stripe' };
  return { ok: true, effet: 'fin-periode', le: new Date(fin * 1000).toISOString(), calendrier: schedule.id };
}

// (26 déc., ro-prorata) La marque d'une montée qui attend sa confirmation alors qu'une descente était prévue : SON calendrier et le
// prix visé. Le jour où ce prix est celui de l'abonnement (payé), la descente d'avant n'a plus de sens : elle est levée, une fois.
export const META_MONTEE_CALENDRIER = 'vrm_montee_calendrier', META_MONTEE_PRIX = 'vrm_montee_prix';
export function descentePerimee(sub) {
  const m = sub && sub.metadata && typeof sub.metadata === 'object' ? sub.metadata : {}, s = idSchedule(sub);
  const it = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null, p = it && it.price && (typeof it.price === 'string' ? it.price : it.price.id);
  return !!(s && m[META_MONTEE_CALENDRIER] === s && m[META_MONTEE_PRIX] && m[META_MONTEE_PRIX] === p && !sub.pending_update);
}
// Rend true (rien à lever, ou levée) · false (Stripe n'a pas confirmé : à rejouer).
export async function leverDescentePerimee(sub, stripeApi) {
  if (!descentePerimee(sub)) return true;
  const s = idSchedule(sub);
  const r = await stripeApi('POST', `subscription_schedules/${encodeURIComponent(s)}/release`, {}, `vrm-montee-leve-${s}`);
  return !!(r && (r.ok || (r.data && r.data.error && /released|canceled|not active/i.test(String(r.data.error.message || '')))));
}
// La banque a-t-elle REFUSÉ le paiement de cette facture ? true seulement si Stripe le dit (`requires_payment_method`) ;
// une confirmation demandée, un paiement en cours ou « pas su » ⇒ false (on ne l'annule pas).
async function paiementRefuse(factureId, stripeApi) {
  if (!/^in_/.test(factureId)) return false;
  const r = await stripeApi('GET', 'invoice_payments', { invoice: factureId, 'expand[]': 'data.payment.payment_intent' }).catch(() => null);
  const l = r && r.ok && r.data && Array.isArray(r.data.data) ? r.data.data : [];
  const st = l.map((x) => x && x.payment && x.payment.payment_intent && x.payment.payment_intent.status).filter(Boolean);
  return st.length > 0 && st.every((x) => x === 'requires_payment_method');
}
