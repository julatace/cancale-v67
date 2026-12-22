// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'IA DU NAVIGATEUR DANS LA CRÉATION D'ANNONCE — LA porte unique côté app (22 déc. 2026)
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Décision de Julien : « 9,99 € = une plateforme, illimitée, SANS IA » — l'IA du navigateur comprise, pour que ce qui
// distingue 19,99 et 24,99 reste net. Pendant de `iaAnnoncePermis` (api/_lib/plan-regle.js). x = la réponse du serveur
// (`abonnementPublie()`) :
//   · `x.droits.iaAnnonce` booléen ⇒ il décide ;
//   · sinon le plan : `pro` / `toutes` / `illimite` ⇒ oui ; tout autre plan ⇒ non ;
//   · le propriétaire de l'installation ⇒ oui ; abonnement fini ⇒ non ; rien de lu ⇒ non (« pas su » ne promet rien).
// La création d'annonce MANUELLE n'est jamais touchée ici : seule l'aide qui remplit la fiche se tait.
import { etatAbonnement } from './etatAbonnement.js';

export const PLANS_IA_ANNONCE = Object.freeze(['pro', 'toutes', 'illimite']);

export function iaAnnonceDansOffre(x) {
  if (!x || typeof x !== 'object') return false;
  const e = etatAbonnement(x);
  if (e.etat === 'proprietaire') return true;
  if (e.lectureSeule) return false;
  if (x.droits && typeof x.droits === 'object' && typeof x.droits.iaAnnonce === 'boolean') return x.droits.iaAnnonce;
  return PLANS_IA_ANNONCE.includes(typeof x.plan === 'string' ? x.plan : '');
}
