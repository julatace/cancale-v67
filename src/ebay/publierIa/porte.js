// ════════════════════════════════════════════════════════════════════════════
//  QUI A LES AIDES IA DE PUBLICATION eBAY ? (23 déc. 2026, lot ebay-publier-ia) — RÈGLE PURE
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 22 h 40) : « TOUT ce qui aide à publier sur eBay est fait PAR L'IA et réservé à Tout VRM 19,99 (pas de
// version « règles » à 9,99) ». Puis (coordinateur, même soir) : « les 10 annonces IA offertes par mois à 9,99 sont
// GARDÉES (avant-goût), pour Vinted comme pour eBay : pendant ces 10 annonces, toutes les aides IA de publication
// fonctionnent ; au-delà, visibles éteintes avec la carte Tout VRM. Pas pendant l'essai. »
//  · LA DÉCISION EST AU SERVEUR : `iaOuverte` = la porte unique de l'app (src/abonnement/porteIa.js ← `iaPermise` de
//    api/_lib/plan-regle.js, plan lu chez le serveur) ; les annonces offertes = l'état de l'IA en ligne LU chez le
//    serveur (`etatEnLigne` : `offertes`, compteur `annonces`), et chaque demande est refusée par la route elle-même
//    hors offre (api/_lib/ia-en-ligne.js, abonnement lu en base). Rien du navigateur ne l'ouvre.
//  · 'ouverte' (19,99 et plus) · 'offertes' (9,99, crédit offert restant) · 'hors-offre' (visible, éteinte, carte Tout VRM)
//    · 'pas-su' (plan ou compteur pas encore lu : rien n'est dit, rien n'est ouvert).
//  · AUCUNE version « règles » : hors offre, les aides ne remplissent RIEN.
// ════════════════════════════════════════════════════════════════════════════
import { etatIaEnLigne } from '../../iaNavigateur.js';

export const ETATS_PORTE = Object.freeze(['ouverte', 'offertes', 'hors-offre', 'pas-su']);

export function porteAidesEbay({ planLu = false, iaOuverte = false, etatEnLigne = undefined } = {}) {
  if (iaOuverte === true) return 'ouverte';
  if (!planLu) return 'pas-su';
  if (etatEnLigne === undefined) return 'pas-su';                    // compteur pas encore lu
  if (etatEnLigne && etatEnLigne.offertes === true) {
    const e = etatIaEnLigne(etatEnLigne, 'annonce');
    if (e === 'credit') return 'offertes';
    if (e === 'pas-su') return 'pas-su';
  }
  return 'hors-offre';
}
// Les aides fonctionnent-elles ? (un seul endroit pour la règle, lu par l'écran et par l'audit)
export const aidesActives = (porte) => porte === 'ouverte' || porte === 'offertes';
