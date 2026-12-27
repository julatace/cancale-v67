// ── (26 déc. 2026, lot ro-relier) RELIER UN ACHAT EST-IL DANS SON OFFRE ? — la porte côté app ──────────────────────────────
// Relier un achat à un article (et le bénéfice qui en découle) : Pro et Elite (`achatsRelies`, api/_lib/plan-offres.js — la source
// unique). Au Gratuit et chez Starter, la case se VOIT et mène à l'offre ; les liens déjà faits restent lisibles et déliables, rien
// n'est jamais effacé quand l'offre change. x = la réponse du serveur (`abonnementPublie()`) : le serveur décide (`x.droits`) ;
// lecture en cours ou ratée ⇒ ouvert, comme avant (on ne bride pas un abonné sur un hoquet).
import { droitsDuPlan, OFFRE_MINIMALE } from '../../api/_lib/plan-regle.js';
import { etatAbonnement } from './etatAbonnement.js';

export const OFFRE_CIBLE_ACHATS = OFFRE_MINIMALE.achatsRelies;
export function achatsReliesDansOffreApp(x) {
  if (!x || typeof x !== 'object') return { etat: 'oui', raison: 'pas-su' };
  if (etatAbonnement(x).etat === 'proprietaire') return { etat: 'oui', raison: null };
  if (x.droits && typeof x.droits === 'object' && typeof x.droits.achatsRelies === 'boolean') return x.droits.achatsRelies ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
  if (typeof x.plan !== 'string') return { etat: 'oui', raison: 'pas-su' };
  return droitsDuPlan(x.plan).achatsRelies === true ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
}
