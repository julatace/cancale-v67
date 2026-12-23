// ════════════════════════════════════════════════════════════════════════════
//  LA PAUSE D'ABONNEMENT — LA RÈGLE (23 déc., Julien : « Oui, 1 à 3 mois »)
// ════════════════════════════════════════════════════════════════════════════
//  Proposée SEULEMENT dans le parcours de résiliation (« Plutôt faire une pause ? 1, 2 ou 3 mois »).
//  Pendant la pause : rien n'est prélevé, les données restent intactes, VRM se comporte comme « sans abonnement »
//  (src/abonnement/apercu.js : extrait net, le reste flouté, aucune action ; la base refuse les écritures).
//  Reprise AUTOMATIQUE à la date dite, rappel 3 jours avant (api/_lib/rappel-prelevement.js) ; « Reprendre
//  maintenant » toujours possible. Le prix ne change pas (l'abonnement garde SON prix Stripe, ses coupons à vie).
//
//  CHEZ STRIPE : `pause_collection { behavior: 'void', resumes_at }` sur l'abonnement (docs.stripe.com/billing/
//  subscriptions/pause-payment, relu le 23 déc. 2026) : l'abonnement RESTE `active`, ses factures continuent d'être
//  créées et sont ANNULÉES (void) pendant la pause — aucun prélèvement ; à `resumes_at`, la collecte reprend seule.
//  Rien d'autre n'est touché : ni l'article (son prix), ni `discounts` (le coupon −30 % / −10 % « forever » reste
//  attaché : la pause de la collecte ne retire aucune remise ; un coupon « once » est déjà consommé à la 1re facture).
//
//  LE MOIS DÉJÀ PAYÉ EST RESPECTÉ : la pause commence à la FIN de la période payée (`debut` = current_period_end),
//  et dure N périodes entières. Les N factures de renouvellement qui tombent dedans sont annulées ; `resumes_at` est
//  posé 12 h AVANT le renouvellement suivant (`MARGE_REPRISE_MS`) : cette facture-là est prélevée normalement, au
//  prix de son abonnement. L'accès revient à `resumes_at` (jamais après le prélèvement).
//
//  ÉTAT CÔTÉ VRM : la ligne `abonnements` porte `statut = 'en_pause'` pendant la fenêtre [debut, reprise[ — un statut
//  À NOUS (Stripe dit `active`), distinct du `paused` de Stripe (essai fini sans carte). La base (`vrm_regle_acces`,
//  006) n'ouvre que active / trialing / past_due : `en_pause` = pas d'accès, AUCUNE migration. La règle serveur
//  (`planEffectif`) le traite comme « pas abonné » ⇒ Gratuit. Rien n'est jamais supprimé.
//
//  RÈGLE RAISONNABLE (proposée, à confirmer par Julien) : UNE pause au plus par tranche de 6 mois — la suivante est
//  possible 183 jours après le DÉBUT de la précédente. Pas de pause : pendant un essai, sur un impayé, sur une formule
//  annuelle (l'année est déjà payée : une pause n'y économiserait rien), pendant une autre pause.
//  Pur : aucun appel (api/compte.js lit et écrit chez Stripe ; scripts/audit-pause-abonnement.cjs l'exécute).
// ════════════════════════════════════════════════════════════════════════════

export const STATUT_EN_PAUSE = 'en_pause';
export const PAUSE_MOIS = Object.freeze([1, 2, 3]);
export const PAUSE_INTERVALLE_JOURS = 183;
export const MARGE_REPRISE_MS = 12 * 3600 * 1000;
const JOUR_MS = 86400000;
// Les métadonnées que VRM pose sur l'abonnement (et le client, pour la règle des 6 mois).
export const META_DEBUT = 'vrm_pause_debut';      // secondes : la fin de la période payée = début de la pause
export const META_MOIS = 'vrm_pause_mois';        // 1, 2 ou 3
export const META_DERNIERE = 'vrm_pause_derniere'; // secondes : début de la dernière pause demandée (règle des 6 mois)

const entier = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.floor(n) : null; };
const iso = (s) => (Number.isFinite(s) && s > 0 ? new Date(s * 1000).toISOString() : null);

// La fin de la période en cours (secondes) : sur l'abonnement ou sur son article (API « basil » et après).
export function finPeriodeSec(sub) {
  if (!sub) return null;
  const it = sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null;
  const t = entier(sub.current_period_end || (it && it.current_period_end));
  return t && t > 0 ? t : null;
}
// Le rythme du prix de l'abonnement : { intervalle, n } ou null.
export function rythmeDe(sub) {
  const it = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data[0] : null;
  const p = it && (it.price || it.plan);
  const r = p && (p.recurring || (p.interval ? { interval: p.interval, interval_count: p.interval_count } : null));
  if (!r || !r.interval) return null;
  return { intervalle: String(r.interval), n: Number(r.interval_count || 1) };
}

// LE RENOUVELLEMENT N MOIS APRÈS `depuisSec`, tel que Stripe le calcule : même jour du mois que l'ancre de
// facturation (ramené au dernier jour d'un mois plus court), même heure UTC que l'ancre.
export function moisApres(depuisSec, n, ancreSec) {
  const d = new Date(depuisSec * 1000);
  const a = new Date((Number.isFinite(ancreSec) && ancreSec > 0 ? ancreSec : depuisSec) * 1000);
  const jourAncre = a.getUTCDate();
  const mois = d.getUTCMonth() + n;
  const annee = d.getUTCFullYear() + Math.floor(mois / 12);
  const m = ((mois % 12) + 12) % 12;
  const dernier = new Date(Date.UTC(annee, m + 1, 0)).getUTCDate();
  return Math.floor(Date.UTC(annee, m, Math.min(jourAncre, dernier), a.getUTCHours(), a.getUTCMinutes(), a.getUTCSeconds()) / 1000);
}

// La pause VRM portée par un abonnement Stripe : { debut, reprise, prelevement, mois } (ISO) ou null.
// Une pause posée À LA MAIN dans le tableau de bord de Stripe (sans nos métadonnées) n'est PAS une pause VRM :
// le client garde son accès (c'est le sens de « pause payment collection » chez Stripe).
export function pauseDe(sub) {
  if (!sub || !sub.pause_collection || typeof sub.pause_collection !== 'object') return null;
  const meta = sub.metadata || {};
  const debut = entier(meta[META_DEBUT]);
  const mois = entier(meta[META_MOIS]);
  const reprise = entier(sub.pause_collection.resumes_at);
  if (!debut || !reprise || reprise <= debut || !PAUSE_MOIS.includes(mois)) return null;
  return Object.freeze({ debut: iso(debut), reprise: iso(reprise), prelevement: iso(reprise + MARGE_REPRISE_MS / 1000), mois });
}
// La pause est-elle EN COURS à cet instant ? (fenêtre [debut, reprise[)
export function pauseEnCours(pause, maintenant = Date.now()) {
  if (!pause) return false;
  const d = Date.parse(pause.debut || ''), r = Date.parse(pause.reprise || '');
  return Number.isFinite(d) && Number.isFinite(r) && d <= maintenant && maintenant < r;
}
// LE STATUT QUE VRM RANGE : `en_pause` pendant la fenêtre d'une pause VRM d'un abonnement `active`, sinon celui de Stripe.
export function statutVrm(sub, maintenant = Date.now()) {
  const s = String((sub && sub.status) || 'incomplete');
  return s === 'active' && pauseEnCours(pauseDe(sub), maintenant) ? STATUT_EN_PAUSE : s;
}

// LA DERNIÈRE PAUSE (secondes) : sur l'abonnement ou sur le client (un nouvel abonnement ne remet pas le compteur à zéro).
export function dernierePause(sub, client) {
  const v = [sub && sub.metadata && sub.metadata[META_DERNIERE], client && client.metadata && client.metadata[META_DERNIERE]].map(entier).filter((x) => x && x > 0);
  return v.length ? Math.max(...v) : null;
}
// La prochaine pause possible (ISO) après une pause commencée à `derniereSec`, ou null.
export const prochainePause = (derniereSec) => (derniereSec ? new Date(derniereSec * 1000 + PAUSE_INTERVALLE_JOURS * JOUR_MS).toISOString() : null);

// PEUT-IL FAIRE UNE PAUSE ? `{ ok, raison, prochaine }`. Raisons fermées :
//   'statut' (pas un abonnement actif) · 'essai' · 'impaye' · 'annuel' · 'deja' (une pause prévue ou en cours) ·
//   'six-mois' (la précédente a commencé il y a moins de 183 jours ; `prochaine` dit quand) · 'prevu' (un changement
//   d'offre prévu en fin de période) · 'pas-su'.
export function pausePossible(sub, { client = null, maintenant = Date.now() } = {}) {
  if (!sub || typeof sub !== 'object') return Object.freeze({ ok: false, raison: 'pas-su', prochaine: null });
  if (sub.status === 'trialing') return Object.freeze({ ok: false, raison: 'essai', prochaine: null });
  if (sub.status === 'past_due' || sub.status === 'unpaid') return Object.freeze({ ok: false, raison: 'impaye', prochaine: null });
  if (sub.status !== 'active') return Object.freeze({ ok: false, raison: 'statut', prochaine: null });
  if (sub.pause_collection) return Object.freeze({ ok: false, raison: 'deja', prochaine: null });
  // (23 déc., lancement) Un changement d'offre PRÉVU (calendrier Stripe d'une descente, api/_lib/changement-offre.js) bascule
  // à la fin de la période, là même où une pause commencerait : pas de pause tant qu'il est prévu (« Garder mon offre » d'abord).
  if (sub.schedule) return Object.freeze({ ok: false, raison: 'prevu', prochaine: null });
  const r = rythmeDe(sub);
  if (!r) return Object.freeze({ ok: false, raison: 'pas-su', prochaine: null });
  if (r.intervalle !== 'month' || r.n !== 1) return Object.freeze({ ok: false, raison: 'annuel', prochaine: null });
  if (!finPeriodeSec(sub)) return Object.freeze({ ok: false, raison: 'pas-su', prochaine: null });
  const der = dernierePause(sub, client);
  if (der && maintenant < der * 1000 + PAUSE_INTERVALLE_JOURS * JOUR_MS) return Object.freeze({ ok: false, raison: 'six-mois', prochaine: prochainePause(der) });
  return Object.freeze({ ok: true, raison: null, prochaine: null });
}

// LE PLAN D'UNE PAUSE DE `mois` MOIS : { debut, reprise, prelevement } en secondes, ou null (mois refusé, période illisible).
export function planPause(sub, mois) {
  if (!PAUSE_MOIS.includes(Number(mois))) return null;
  const debut = finPeriodeSec(sub);
  if (!debut) return null;
  const ancre = entier(sub.billing_cycle_anchor) || debut;
  const prelevement = moisApres(debut, Number(mois), ancre);
  const reprise = prelevement - MARGE_REPRISE_MS / 1000;
  if (!(reprise > debut)) return null;
  return Object.freeze({ debut, reprise, prelevement, mois: Number(mois) });
}
// Les propositions (1, 2, 3 mois) telles que l'écran les montre, en ISO.
export const propositionsPause = (sub) => PAUSE_MOIS.map((m) => { const p = planPause(sub, m); return p ? { mois: m, debut: iso(p.debut), reprise: iso(p.reprise), prelevement: iso(p.prelevement) } : null; }).filter(Boolean);

// LES PARAMÈTRES STRIPE d'une pause : `pause_collection`, nos métadonnées, et l'annulation d'une résiliation prévue
// (il choisit la pause AU LIEU de résilier). Ni `items`, ni `price`, ni `discounts` : son prix et ses remises restent.
export function parametresPause(plan) {
  return {
    pause_collection: { behavior: 'void', resumes_at: String(plan.reprise) },
    cancel_at_period_end: 'false',
    metadata: { [META_DEBUT]: String(plan.debut), [META_MOIS]: String(plan.mois), [META_DERNIERE]: String(plan.debut) },
  };
}
// « REPRENDRE MAINTENANT » : la pause retirée (`pause_collection` vide, métadonnées effacées). Pendant une pause EN COURS,
// la période repart d'aujourd'hui (`billing_cycle_anchor: 'now'`, sans prorata) : la facture d'un mois est créée et prélevée
// à l'instant, au prix de SON abonnement (remise à vie comprise) — sinon il aurait l'accès jusqu'au prochain renouvellement
// sans rien payer. Une pause seulement PRÉVUE (pas commencée) s'annule sans rien facturer, et ne compte pas dans les 6 mois.
export function parametresReprise(sub, maintenant = Date.now()) {
  const p = pauseDe(sub);
  const enCours = pauseEnCours(p, maintenant);
  const meta = { [META_DEBUT]: '', [META_MOIS]: '' };
  if (!enCours) meta[META_DERNIERE] = '';
  // UN seul appel (atomique) : la pause retirée ET, si elle était en cours, la période qui repart d'aujourd'hui.
  const params = { pause_collection: '', metadata: meta, ...(enCours ? { billing_cycle_anchor: 'now', proration_behavior: 'none' } : {}) };
  return { enCours, params };
}
// La facture d'un renouvellement est-elle ANNULÉE par la pause ? (le rappel 3 jours avant ne doit pas la promettre)
export function renouvellementAnnule(sub, dateIso) {
  const pc = sub && sub.pause_collection;
  if (!pc || typeof pc !== 'object') return false;
  const r = entier(pc.resumes_at), t = Date.parse(dateIso || '');
  if (!Number.isFinite(t)) return false;
  return !r || t < r * 1000;   // pause sans fin (tableau de bord) : rien n'est prélevé
}
// Le premier prélèvement APRÈS une pause VRM : le rappel le dit avec les mots de la reprise.
export function repriseApresPause(sub, dateIso) {
  const p = pauseDe(sub);
  if (!p) return false;
  const t = Date.parse(dateIso || ''), r = Date.parse(p.reprise);
  return Number.isFinite(t) && t >= r && t - r < 40 * JOUR_MS;
}

// LE MONTANT QUI SERA PRÉLEVÉ À LA REPRISE, lu de SON abonnement (jamais d'une clé de recherche) : le prix de son article,
// moins sa remise encore valable à cette date (coupon « forever » : toujours ; « repeating » : jusqu'à sa fin ; « once » :
// déjà consommée). `sub.discounts` doit être DÉVELOPPÉ (`expand[]=discounts`). Rend { centimes, devise, remise } ou null
// (pas su : plusieurs articles, prix sans montant, remise illisible) — l'écran dit alors le prix de l'article seul, jamais
// un montant deviné.
export function montantReprise(sub, dateIso) {
  const items = sub && sub.items && Array.isArray(sub.items.data) ? sub.items.data : [];
  if (items.length !== 1) return null;
  const it = items[0], p = it && (it.price || it.plan);
  const q = it && it.quantity != null ? Number(it.quantity) : 1;
  if (!p || !Number.isInteger(p.unit_amount) || q !== 1) return null;
  const devise = String(p.currency || '').toLowerCase();
  let centimes = p.unit_amount, remise = null;
  const t = Date.parse(dateIso || '');
  const liste = Array.isArray(sub.discounts) ? sub.discounts : (sub.discount ? [sub.discount] : []);
  for (const d of liste) {
    if (!d || typeof d !== 'object') return null;   // pas développé : on ne devine pas
    const c = d.coupon || (d.source && d.source.coupon);
    if (!c || typeof c !== 'object') return null;
    if (c.duration === 'once') continue;
    if (Number.isFinite(d.end) && d.end > 0 && Number.isFinite(t) && d.end * 1000 <= t) continue;
    if (Number(c.percent_off) > 0) { const pct = Number(c.percent_off); centimes -= Math.round(centimes * pct / 100); remise = pct; }
    else if (Number.isInteger(c.amount_off) && c.amount_off > 0 && String(c.currency || '').toLowerCase() === devise) centimes -= c.amount_off;
    else return null;
  }
  return Object.freeze({ centimes: Math.max(0, centimes), devise, remise });
}
