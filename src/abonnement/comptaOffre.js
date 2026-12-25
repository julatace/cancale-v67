// ═══════════════════════════════════════════════════════════════════════════
// TOTAUX, ANALYSES ET COMPTA À PARTIR DE 19,99 € — LA porte des écrans d'argent (23 déc. 2026, train 6)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 14 h 27) : « c'est à partir de 19,99 la compta » ; « tu peux voir tes achats et tes ventes, mais pas la somme
// de tout ça, parce que ça relève de la comptabilité » ; « ni les analyses ». La règle est `droitsDuPlan(plan).compta`
// (api/_lib/plan-regle.js, `OFFRE_MINIMALE.compta = PLAN_PRO`), lue par `fonctionFermeeIci` sur la réponse du serveur.
// Au Gratuit et à 9,99 €, les écrans d'argent (Argent et ses segments, Statistiques, Ma semaine, l'ancienne Comptabilité) ne
// sont PAS MONTÉS : la carte « dès 19,99 € » prend leur place (aucun montant calculé, envoyé ni rendu derrière — pas un flou).
// Jamais fermés : le propriétaire de l'installation, une offre qui a la compta (19,99 €, 24,99 €, l'ancien solo), « pas su »
// (réponse illisible : la règle « pas su ne bride jamais »), un ANCIEN abonné (`finAncien` : il relit ses lignes d'avant la fin,
// décision du 20 déc., CGV — la règle de l'aperçu s'applique). Réponse pas encore arrivée (`undefined`) ⇒ « attente » : l'écran
// attend sans rien calculer (sinon les totaux s'affichent une fraction de seconde avant la carte).
// Les totaux DANS Ventes et Achats suivent au train 7 (achats-sans-kops).
import { fonctionFermeeIci } from './plateformeOffre.js';

export const ECRANS_COMPTA = Object.freeze(['compta', 'dashboard', 'semaine', 'comptabilite']);

// 'ouvert' · 'ferme' · 'attente'
export function porteCompta(abo, tab) {
  if (!ECRANS_COMPTA.includes(String(tab || ''))) return 'ouvert';
  if (abo === undefined) return 'attente';
  if (!abo || typeof abo !== 'object') return 'ouvert';
  if (typeof abo.finAncien === 'string' && abo.finAncien) return 'ouvert';
  return fonctionFermeeIci('compta', abo) ? 'ferme' : 'ouvert';
}
