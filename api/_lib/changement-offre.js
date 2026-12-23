// ══════════════════════════════════════════════════════════════════════════════
// CHANGER D'OFFRE SOI-MÊME — MONTÉE, DESCENTE, PAUSE, PORTAIL (23 déc., lancement — Julien, mot pour mot :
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
// ⚠️ LA PAUSE (un mois, offre MENSUELLE seulement, une fois par 6 mois) : `pause_collection: void` chez Stripe — aucun
//    prélèvement pendant la pause, et VRM passe en aperçu (le webhook range le statut `paused`, qui n'est pas un
//    abonnement vivant). Elle reprend seule à la date dite, ou sur SON toucher « Reprendre ».
// Pur sauf `appliquerChangement`, `pauser` et `assurerConfigurationPortail`, qui reçoivent `stripeApi` (injecté :
// le banc les exécute sur un Stripe simulé, aucun appel réel).
// ══════════════════════════════════════════════════════════════════════════════

// Le rang d'une offre : ce qu'elle ouvre. `solo` (ancien, 15 €) = une plateforme, tout VRM ⇒ rang de `pro`.
export const RANG_OFFRE = Object.freeze({ gratuit: 0, extension: 1, solo: 2, pro: 2, illimite: 3 });
export const JOURS_ENTRE_PAUSES = 182;      // « une fois par 6 mois »
export const JOURS_PAUSE = 30;               // un mois
export const META_PAUSE = 'vrm_pause_le';    // la date de la dernière pause (métadonnée de SON abonnement)
const JOUR_MS = 86400000;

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

// LES PARAMÈTRES des deux phases d'une descente : l'article actuel jusqu'à la fin de période, puis le nouveau prix.
// `debut` = début de la phase en cours (secondes, lu du calendrier) ; `fin` = fin de période (secondes).
export function phasesDescente({ prixActuel, prixCible, debut, fin, metadata = {} }) {
  if (!prixActuel || !prixCible || !Number.isFinite(debut) || !Number.isFinite(fin) || fin <= debut) return null;
  return {
    end_behavior: 'release',
    proration_behavior: 'none',
    phases: [
      { items: [{ price: prixActuel, quantity: 1 }], start_date: debut, end_date: fin },
      { items: [{ price: prixCible, quantity: 1 }], metadata },
    ],
  };
}

// La pause : permise ? { ok } ou { ok:false, raison, le? }. `derniere` = date ISO de la dernière pause (métadonnée).
export function pausePermise({ statut, intervalle, annule, enPause, derniere, maintenant = Date.now() }) {
  if (enPause) return { ok: false, raison: 'deja' };
  if (statut !== 'active') return { ok: false, raison: 'statut' };
  if (annule) return { ok: false, raison: 'resilie' };
  if (intervalle !== 'month') return { ok: false, raison: 'annuel' };
  const t = Date.parse(derniere || '');
  if (Number.isFinite(t) && maintenant - t < JOURS_ENTRE_PAUSES * JOUR_MS) return { ok: false, raison: 'six-mois', le: new Date(t + JOURS_ENTRE_PAUSES * JOUR_MS).toISOString() };
  return { ok: true };
}
// L'état de pause lu sur SON abonnement : { reprendLe (ISO) } ou null.
export function pauseDe(sub) {
  const p = sub && sub.pause_collection;
  if (!p || typeof p !== 'object') return null;
  const r = Number(p.resumes_at);
  return { reprendLe: Number.isFinite(r) && r > 0 ? new Date(r * 1000).toISOString() : null };
}
// Le statut RANGÉ dans `abonnements` : une pause de prélèvement n'est pas un abonnement vivant (aperçu).
export const statutRange = (sub) => (sub && sub.pause_collection && String(sub.status || '') === 'active' ? 'paused' : String((sub && sub.status) || 'incomplete'));

// ── LE PORTAIL CLIENT : sa configuration, limitée aux prix ACTUELS de la grille ─────────────────────────────────
// `prix` : [{ id, product }] — les prix OUVERTS (mensuels et annuels), lus chez Stripe par le serveur.
export function configurationPortail({ prix, retour }) {
  const parProduit = new Map();
  for (const p of Array.isArray(prix) ? prix : []) {
    if (!p || !/^price_/.test(String(p.id || '')) || !p.product) continue;
    const prod = typeof p.product === 'string' ? p.product : p.product.id;
    if (!prod) continue;
    if (!parProduit.has(prod)) parProduit.set(prod, []);
    if (!parProduit.get(prod).includes(p.id)) parProduit.get(prod).push(p.id);
  }
  const products = [...parProduit.entries()].map(([product, prices]) => ({ product, prices }));
  const empreinte = products.map((x) => `${x.product}:${x.prices.slice().sort().join('+')}`).sort().join('|');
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
export async function assurerConfigurationPortail({ prix, retour, stripeApi }) {
  const { empreinte, params } = configurationPortail({ prix, retour });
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
//   { ok, effet: 'immediat' | 'fin-periode' | 'annule-prevu' | 'inchange' | 'en-attente', le?, erreur? }
export async function appliquerChangement({ sub, actuel, cible, intervalleCible, meta = {}, stripeApi, cle }) {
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
    if (!(await liberer())) return { ok: false, erreur: 'stripe' };
    const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, {
      items: [{ id: actuel.articleId, price: cible.prixId, quantity: 1 }],
      proration_behavior: 'always_invoice',
      payment_behavior: 'pending_if_incomplete',
      expand: ['latest_invoice'],
    }, `${cle}-monte`);
    if (!r || !r.ok || !r.data) return { ok: false, erreur: 'stripe', status: r && r.status, data: r && r.data };
    // Paiement à confirmer (3-D Secure) : la page de la facture chez Stripe, où il le confirme (rien d'ouvert d'ici là).
    if (r.data.pending_update) {
      const f = r.data.latest_invoice;
      const lien = f && typeof f === 'object' && typeof f.hosted_invoice_url === 'string' && /^https:\/\/invoice\.stripe\.com\//.test(f.hosted_invoice_url) ? f.hosted_invoice_url : null;
      return { ok: true, effet: 'en-attente', lienPaiement: lien };
    }
    // Les CGV acceptées et le plan visé : une 2e écriture (Stripe refuse `metadata` avec `pending_if_incomplete`).
    const m = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { metadata: meta }, `${cle}-meta`);
    return { ok: true, effet: 'immediat', sub: m && m.ok && m.data && m.data.id ? m.data : { ...r.data, metadata: { ...(r.data.metadata || {}), ...meta } } };
  }
  // DESCENTE : à la fin de la période payée.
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
  const params = phasesDescente({ prixActuel: actuel.prixId, prixCible: cible.prixId, debut: ph0, fin, metadata: meta });
  if (!params) return { ok: false, erreur: 'periode' };
  const u = await stripeApi('POST', `subscription_schedules/${encodeURIComponent(schedule.id)}`, params, `${cle}-phases`);
  if (!u || !u.ok) return { ok: false, erreur: 'stripe' };
  return { ok: true, effet: 'fin-periode', le: new Date(fin * 1000).toISOString() };
}

// Pause ou reprise (Stripe injecté). Rend { ok, reprendLe? , erreur? }.
export async function pauser({ sub, reprendre = false, maintenant = Date.now(), stripeApi, cle }) {
  if (reprendre) {
    const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, { pause_collection: '' }, `${cle}-reprise`);
    return r && r.ok ? { ok: true } : { ok: false, erreur: 'stripe' };
  }
  const reprend = Math.floor((maintenant + JOURS_PAUSE * JOUR_MS) / 1000);
  const r = await stripeApi('POST', `subscriptions/${encodeURIComponent(sub.id)}`, {
    pause_collection: { behavior: 'void', resumes_at: reprend },
    metadata: { [META_PAUSE]: new Date(maintenant).toISOString() },
  }, `${cle}-pause`);
  return r && r.ok ? { ok: true, reprendLe: new Date(reprend * 1000).toISOString() } : { ok: false, erreur: 'stripe' };
}
