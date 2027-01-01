// ── src/navigation/porteSite.js — RELIER UN SITE HORS DE SON OFFRE (1er janv. 2027) ────────────────────────────────────────────────
// « Relier mon compte eBay » et « Ajouter eBay » partaient chez le serveur même quand eBay n'est pas dans l'offre : il refusait
// (`decisionEbayPlan`, raison « plateforme ») et l'écran n'affichait qu'une erreur. La règle est `siteFermeIci` (⇒ `plateformeDansOffre`,
// api/_lib/plan-regle.js) ; hors offre, le même geste ouvre la feuille « Passer à l'offre supérieure » (./MonteeSite.jsx, décision du
// 24 déc.). « Pas su », le propriétaire et un plan `null` ne sont jamais arrêtés ici : le serveur décide.
import { siteFermeIci } from '../abonnement/plateformeOffre.js';
import { ouvrirMonteeSite } from './MonteeSite.jsx';

// Vrai : on peut continuer. Faux : la feuille de l'offre est ouverte, rien n'est parti.
export function passerPorteSite(site) {
  if (!siteFermeIci(site)) return true;
  ouvrirMonteeSite(site);
  return false;
}
