// ════════════════════════════════════════════════════════════════════════════
//  (22 déc. 2026, concurrents-vinted) LA RÉÉCRITURE DU TITRE À LA REPUBLICATION : LES OFFRES « IA COMPRISE » — LA porte unique côté app
// ════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « construire ce qui manque » — la réécriture par l'IA proposée par les outils concurrents, seulement à
//  partir des offres « IA comprise ». Grille du 22 déc. (coordinateur) : 9,99 € sans IA ; 19,99 € Tout VRM (`toutes`) et
//  24,99 € Vinted + eBay (`illimite`), IA comprise ; `pro` (le propriétaire, l'ancien Tout VRM) aussi. L'IA est celle du
//  NAVIGATEUR (src/iaNavigateur.js, aucune clé, §2.9).
//  Règle (la même forme que `filigraneDansOffre`) :
//    · réponse du serveur pas encore lue / illisible ⇒ { ok: false, raison: 'pas-su' } ;
//    · abonnement pas encore obligatoire (plan null, lu) ⇒ ok, comme avant ; obligatoire et plan null ⇒ 'pas-su' ;
//    · plan lu ⇒ `toutes`, `illimite` ou `pro` ; tout autre plan (Gratuit, Extension, l'ancien Solo) ⇒ 'offre'.
//  Pur, sauf `reecriturePermise()`.
// ════════════════════════════════════════════════════════════════════════════
import { PLAN_PRO } from '../../api/_lib/plan-regle.js';

// Les offres où l'IA est comprise (les noms des plans de la grille du 22 déc. ; `pro` = le propriétaire, l'ancien Tout VRM).
export const PLANS_IA = Object.freeze(['toutes', 'illimite', PLAN_PRO]);
import { abonnementPublie } from './etatAbonnement.js';

export function reecritureDansOffre(abo) {
  if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: false, raison: 'pas-su' });
  const plan = abo.plan == null || abo.plan === '' ? null : String(abo.plan);
  if (plan == null) return abo.obligatoire === true ? Object.freeze({ ok: false, raison: 'pas-su' }) : Object.freeze({ ok: true, raison: null });
  return PLANS_IA.includes(plan) ? Object.freeze({ ok: true, raison: null }) : Object.freeze({ ok: false, raison: 'offre' });
}
export const reecritureIci = () => { try { return reecritureDansOffre(abonnementPublie()); } catch (_) { return reecritureDansOffre(null); } };
