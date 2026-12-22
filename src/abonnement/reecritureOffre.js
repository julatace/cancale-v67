// ════════════════════════════════════════════════════════════════════════════
//  (22 déc. 2026, concurrents-vinted) LA RÉÉCRITURE DU TITRE À LA REPUBLICATION : TOUT VRM (20 €) SEUL — LA porte unique côté app
// ════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « construire ce qui manque » — la réécriture par l'IA proposée par les outils concurrents, seulement à
//  partir de l'offre à 20 € (Tout VRM, plan `pro`). L'IA est celle du NAVIGATEUR (src/iaNavigateur.js, aucune clé, §2.9).
//  Règle (la même forme que `filigraneDansOffre`) :
//    · réponse du serveur pas encore lue / illisible ⇒ { ok: false, raison: 'pas-su' } ;
//    · abonnement pas encore obligatoire (plan null, lu) ⇒ ok, comme avant ; obligatoire et plan null ⇒ 'pas-su' ;
//    · plan lu ⇒ Tout VRM (`pro`) seul ; tout autre plan (Gratuit, Extension, l'ancien Solo) ⇒ 'offre'.
//  Pur, sauf `reecriturePermise()`.
// ════════════════════════════════════════════════════════════════════════════
import { PLAN_PRO } from '../../api/_lib/plan-regle.js';
import { abonnementPublie } from './etatAbonnement.js';

export function reecritureDansOffre(abo) {
  if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: false, raison: 'pas-su' });
  const plan = abo.plan == null || abo.plan === '' ? null : String(abo.plan);
  if (plan == null) return abo.obligatoire === true ? Object.freeze({ ok: false, raison: 'pas-su' }) : Object.freeze({ ok: true, raison: null });
  return plan === PLAN_PRO ? Object.freeze({ ok: true, raison: null }) : Object.freeze({ ok: false, raison: 'offre' });
}
export const reecritureIci = () => { try { return reecritureDansOffre(abonnementPublie()); } catch (_) { return reecritureDansOffre(null); } };
