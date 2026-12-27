// ════════════════════════════════════════════════════════════════════════════
//  UN ACHAT « EN ROUTE » QUE PLUS RIEN NE CONFIRME (27 déc. 2026, audit des colis) — module PUR (scripts/audit-colis-vrais.cjs).
//  MESURÉ : 6 achats de plus d'un mois encore « En livraison » (4 finalisés, 2 remboursés d'après la relecture), et 6 autres que la
//  règle des retraits disait déjà « Fini avec le n°… » sans que leur onglet bouge. Deux cas, et eux seuls, passent « À vérifier » :
//   · payé ou en route, acheté il y a plus de 45 jours (la règle du panneau de l'extension, `carteAchats` : le même nombre des deux côtés) ;
//   · le colis du même point, arrivé les mêmes jours, est fini chez le transporteur (`douteux`, `pickupUnion.txDoutes`).
//  « Pas su » n'est ni « en route » ni « retiré » : l'achat reste visible sous « À vérifier », jamais compté. Date pas lue ⇒ rien ne change.
// ════════════════════════════════════════════════════════════════════════════
import { tr } from '../i18n/index.js';
export const JOURS_ROUTE_MAX = 45;
export function etapeFraiche(st, { achatMs = null, douteux = false, maintenant = Date.now() } = {}) {
  if (!st || !(st.step === 1 || st.step === 2) || st.retour || st.litige || st.nonRetire || st.aVerifier || st.inconnu) return st;
  const vieux = Number(achatMs) > 0 && maintenant - Number(achatMs) > JOURS_ROUTE_MAX * 864e5;
  if (!douteux && !vieux) return st;
  return { label: tr('achats.etape.aVerifier'), cleLabel: 'achats.etape.aVerifier', step: 1, color: st.color, aVerifier: true, inconnu: true, avant: st.label };
}
