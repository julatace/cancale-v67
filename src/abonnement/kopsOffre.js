// ═══════════════════════════════════════════════════════════════════════════
// KOPS EST-IL DANS SON OFFRE ? — LA porte unique côté app (21 déc. 2026, lot `vente-achat-kops`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : « Kops, c'est que dans la version à 20 € ». Le pendant de `kopsDansOffre()` de l'extension
// (background.js, bloc <kops-offre>). x = la réponse du serveur (`/api/compte?mode=abonnement`, `abonnementPublie()`) :
//   · `x.droits.kops` booléen (la forme des offres finales, api/_lib/plan-regle.js `droitsDuPlan`) ⇒ il décide ;
//   · sinon le plan : `pro` (20 €) ⇒ oui ; `gratuit`, `extension`, `solo` ⇒ non ;
//   · le propriétaire de l'installation ⇒ oui ; abonnement fini (lecture seule) ⇒ non ;
//   · rien de lu (`undefined` en cours, `null` lecture ratée, autre forme) ⇒ « pas su » : Kops caché, et dit.
// L'agent de `claude/offres-finales-21dec` branche ICI sa règle s'il en change : aucun autre endroit de l'app ne décide.
import { etatAbonnement } from './etatAbonnement.js';

export const PLAN_KOPS = 'pro';
const PLANS_SANS_KOPS = new Set(['gratuit', 'extension', 'solo']);

export function kopsDansOffreApp(x) {
  if (x === undefined) return { etat: 'pas-su', raison: 'chargement' };
  if (!x || typeof x !== 'object') return { etat: 'pas-su', raison: 'pas-lu' };
  const e = etatAbonnement(x);
  if (e.etat === 'proprietaire') return { etat: 'oui', raison: null };
  if (e.lectureSeule) return { etat: 'non', raison: 'fin' };
  if (x.droits && typeof x.droits === 'object' && typeof x.droits.kops === 'boolean') return x.droits.kops ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
  const plan = typeof x.plan === 'string' ? x.plan : '';
  if (plan === PLAN_KOPS) return { etat: 'oui', raison: null };
  if (PLANS_SANS_KOPS.has(plan)) return { etat: 'non', raison: 'offre' };
  return { etat: 'pas-su', raison: 'pas-lu' };
}
