// ═══════════════════════════════════════════════════════════════════════════
// LA PORTE DE L'IA DANS L'APP (22 déc. ; unifiée le 23 déc., intégration IA) — Julien : « l'offre à 10 € n'a AUCUNE IA,
// ni en ligne ni celle de Chrome ; l'IA est réservée à partir de 20 € ». La règle est `iaPermise` (api/_lib/plan-regle.js,
// la même que le serveur et l'extension) ; ici, seulement LE plan publié par le serveur (`publierAbonnement` →
// `poserPlanIA(planIaDe(réponse))`). UNE source : `src/iaNavigateur.js` (`apiModele`, `iaPermiseParOffre`) lit ce même état.
// Sans elle, aucune session d'IA ne s'ouvre et chaque écran retombe sur ses règles (catalogue, champs), comme sur un
// navigateur sans IA. « Pas su » (réponse pas encore lue, illisible) ⇒ FERMÉE (grille du 22 déc.).
// ═══════════════════════════════════════════════════════════════════════════
import { iaPermise } from '../../api/_lib/plan-regle.js';

let _planIA = null;
export function poserPlanIA(plan) { _planIA = typeof plan === 'string' && plan ? plan : null; }
export const planIACourant = () => _planIA;
export function iaOuverte(plan = _planIA) {
  try { return iaPermise(plan); } catch (_) { return false; }
}
