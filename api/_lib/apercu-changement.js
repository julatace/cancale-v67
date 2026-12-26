// ══════════════════════════════════════════════════════════════════════════════
// COMBIEN JE PAIE SI JE CHANGE D'OFFRE — L'APERÇU, LU DE STRIPE (26 déc. 2026, ro-prorata — Julien : « mets aussi le prorata,
// si une personne change l'abonnement »). Récit : docs/passation/2026-12-26-prorata.md.
// ══════════════════════════════════════════════════════════════════════════════
// `POST /v1/invoices/create_preview` ne crée ni ne modifie RIEN : Stripe calcule la facture qu'il ferait. On lui donne les
// MÊMES paramètres que le vrai changement (`parametresMontee`, lue ici ET par changement-offre.js) et la MÊME date de prorata :
// Stripe calcule à la seconde, le montant affiché est donc celui prélevé (docs.stripe.com/billing/subscriptions/prorations).
// Remises, parrainage (solde client) et prix gelé sont dans SA réponse : rien n'est recalculé ici.
// « PAS SU » : une réponse illisible, une autre devise, plus d'une page de lignes ⇒ `null` ; la route le dit et l'écran ne
// confirme pas à l'aveugle.
// ══════════════════════════════════════════════════════════════════════════════
import { montantReprise } from './pause-regle.js';

// Un aperçu vaut 10 minutes : au-delà, il se relit.
export const APERCU_VALIDE_S = 600;
// Sous ce montant, Stripe ne prélève pas une carte en euros : il le reporte sur la facture suivante.
export const MINIMUM_PRELEVE_CENTIMES = 50;

// La date de prorata d'un aperçu, rejouée au moment de confirmer : `{ ok, date }` · `{ ok: false }` (trop vieille, illisible).
export function dateProrataValide(brut, { maintenantS = Math.floor(Date.now() / 1000), debutPeriode = 0 } = {}) {
  const d = Number(brut);
  if (!Number.isInteger(d) || d > maintenantS + 5 || maintenantS - d > APERCU_VALIDE_S || d < debutPeriode) return { ok: false };
  return { ok: true, date: d };
}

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

const entier = (n) => (Number.isInteger(n) ? n : null);
const netLigne = (l) => (Number.isInteger(l && l.amount) ? l.amount - (Array.isArray(l.discount_amounts) ? l.discount_amounts : []).reduce((s, d) => s + (Number(d && d.amount) || 0), 0) : null);
const estProrata = (l) => !!((l && l.parent && l.parent.subscription_item_details && l.parent.subscription_item_details.proration) || (l && l.proration));

// LA FACTURE D'APERÇU, LUE : { aujourdhui, credit, nouveau, solde, soldeReste, finPeriode (s) } en centimes, ou null.
// Selon les cas, Stripe rend la facture immédiate seule, ou suivie du renouvellement à venir (ligne qui n'est pas un prorata et
// commence à la fin de la période en cours) : ce renouvellement n'est pas payé aujourd'hui, il est mis à part.
export function lireApercu(inv, { finEnCours }) {
  if (!inv || typeof inv !== 'object' || String(inv.currency || '').toLowerCase() !== 'eur') return null;
  const lignes = inv.lines && Array.isArray(inv.lines.data) ? inv.lines.data : null;
  if (!lignes || !lignes.length || inv.lines.has_more === true) return null;
  const nets = lignes.map(netLigne);
  if (nets.some((n) => n === null)) return null;
  const debut = (l) => Number(l && l.period && l.period.start) || 0, fin = (l) => Number(l && l.period && l.period.end) || 0;
  const plusTard = lignes.map((l) => !estProrata(l) && Number.isFinite(finEnCours) && debut(l) >= finEnCours - 1);
  const immediates = lignes.map((l, i) => ({ l, n: nets[i] })).filter((_, i) => !plusTard[i]);
  if (!immediates.length) return null;
  const somme = immediates.reduce((s, x) => s + x.n, 0);
  const soldeAvant = entier(inv.starting_balance) || 0;   // négatif = un avoir (parrainage…)
  let du;
  if (!plusTard.some(Boolean)) {
    du = entier(inv.amount_due);
    if (du === null || du < 0) return null;
  } else du = Math.max(0, somme + soldeAvant);
  const credit = -immediates.reduce((s, x) => s + Math.min(0, x.n), 0), nouveau = immediates.reduce((s, x) => s + Math.max(0, x.n), 0);
  const utilise = soldeAvant < 0 ? Math.max(0, Math.min(-soldeAvant, Math.max(0, somme))) : 0;
  const reste = soldeAvant < 0 ? -soldeAvant - utilise : 0;
  const reporte = du > 0 && du < MINIMUM_PRELEVE_CENTIMES;
  return { du, aujourdhui: reporte ? 0 : du, reporte: reporte ? du : 0, credit, nouveau, solde: utilise,
    soldeReste: reste + Math.max(0, -somme), finPeriode: Math.max(...immediates.filter((x) => x.n >= 0).map((x) => fin(x.l)), 0) || null };
}

// Le prochain prélèvement au nouveau prix, SES remises encore valables à cette date comprises (la règle de la pause).
export function prochainMontant(sub, prix, leIso) {
  const m = montantReprise({ items: { data: [{ quantity: 1, price: prix }] }, discounts: sub && sub.discounts, discount: sub && sub.discount }, leIso);
  return m && m.devise === 'eur' ? { centimes: m.centimes, remise: m.remise } : { centimes: null, remise: null };
}

// L'APERÇU D'UNE MONTÉE (ou du passage à l'année), lu de Stripe. `null` = pas su.
export async function apercuMontee({ sub, actuel, prixCible, date, autreRythme, finEnCours, stripeApi }) {
  const r = await stripeApi('POST', 'invoices/create_preview', { subscription: sub.id, subscription_details: parametresMontee({ articleId: actuel.articleId, prixId: prixCible.id, date, autreRythme }) }).catch(() => null);
  const lu = r && r.ok ? lireApercu(r.data, { finEnCours }) : null;
  if (!lu) return null;
  // Même rythme ⇒ l'échéance ne bouge pas ; autre rythme ⇒ la fin de la période payée aujourd'hui (la ligne de Stripe).
  const finS = autreRythme ? lu.finPeriode : finEnCours;
  if (!Number.isFinite(finS) || finS <= date) return null;
  return { ...lu, le: new Date(finS * 1000).toISOString() };
}
// L'avoir du client chez Stripe (centimes, 0 = aucun) ; `null` = pas su. Une descente ne le touche pas : il se déduit ensuite.
export async function avoirClient(clientId, stripeApi) {
  const r = clientId ? await stripeApi('GET', `customers/${encodeURIComponent(clientId)}`).catch(() => null) : null;
  const b = r && r.ok && r.data ? entier(r.data.balance) : null;
  return b === null ? null : Math.max(0, -b);
}
