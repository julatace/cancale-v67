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
//    · plan lu ⇒ `iaPermise` (pro, illimite, l'ancien solo) ; Gratuit et 9,99 € ⇒ 'offre'.
//  Pur, sauf `reecriturePermise()`.
// ════════════════════════════════════════════════════════════════════════════
import { iaPermise } from '../../api/_lib/plan-regle.js';

// (23 déc., arbitrage n° 7) La liste testait un plan 'toutes' qui n'existe pas : la porte est maintenant `iaPermise`
// (plan-regle.js, la même que le serveur et l'extension) — 19,99 € (`pro`), 24,99 € (`illimite`), l'ancien `solo` (jamais bridé).
import { abonnementPublie } from './etatAbonnement.js';

export function reecritureDansOffre(abo) {
  if (!abo || typeof abo !== 'object' || abo.ok === false) return Object.freeze({ ok: false, raison: 'pas-su' });
  const plan = abo.plan == null || abo.plan === '' ? null : String(abo.plan);
  if (plan == null) return abo.obligatoire === true ? Object.freeze({ ok: false, raison: 'pas-su' }) : Object.freeze({ ok: true, raison: null });
  return iaPermise(plan) ? Object.freeze({ ok: true, raison: null }) : Object.freeze({ ok: false, raison: 'offre' });
}
export const reecritureIci = () => { try { return reecritureDansOffre(abonnementPublie()); } catch (_) { return reecritureDansOffre(null); } };
