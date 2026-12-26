// ═══════════════════════════════════════════════════════════════════════════
// L'ÉCRAN STOCK EST-IL DANS SON OFFRE ? — la porte unique côté app (23 déc. 2026, lot essentiel-leger)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : à 9,99 € (et au Gratuit), « le stock ne peut plus être juste » sans tout VRM ⇒ l'écran Stock (le garage,
// l'inventaire, le stock Vinted) est FERMÉ : ses vrais composants ne sont pas montés, rien de son contenu n'est lu ni rendu ;
// à leur place un faux gabarit flouté (`inert`) et la carte « Disponible avec Tout VRM » (prix du catalogue, bouton vers
// Abonnement). Les NUMÉROS ne changent jamais (aucune réattribution) : le N° reste visible sur la fiche de l'article, sur les
// rangées et sur le bordereau ; « Tout sur le N° » ouvre la FICHE, pas l'écran Stock.
// x = la réponse du serveur (`/api/compte?mode=abonnement`, `abonnementPublie()`) :
//   · propriétaire ⇒ ouvert ; `x.droits.stock` booléen ⇒ le serveur décide (`droitsDuPlan`) ;
//   · sinon le plan (`stockOuvert`, table `OFFRE_MINIMALE`) ; plan `null` (paiements pas exigés, abonné d'avant) ⇒ ouvert ;
//   · `undefined` (lecture en cours) ⇒ 'attente' : ni le stock ni la carte (un abonné ne voit jamais une porte par erreur,
//     un Gratuit ne voit jamais son stock une seconde) ;
//   · lecture ratée (`null`, forme inconnue) ⇒ « pas su » ⇒ OUVERT, comme avant (on ne bride pas un abonné sur un hoquet ;
//     aucun chiffre d'argent n'est en jeu).
// ═══════════════════════════════════════════════════════════════════════════
import { stockOuvert, OFFRE_CIBLE_STOCK } from '../../api/_lib/plan-regle.js';
import { etatAbonnement } from './etatAbonnement.js';

export { OFFRE_CIBLE_STOCK };
// Les onglets qui montrent le stock (Stock, Inventaire, Stock Vinted).
export const ECRANS_STOCK = Object.freeze(['garage', 'inventory', 'stockvinted']);

export function stockDansOffreApp(x) {
  if (x === undefined) return { etat: 'attente', raison: 'chargement' };
  if (!x || typeof x !== 'object') return { etat: 'oui', raison: 'pas-su' };
  const e = etatAbonnement(x);
  if (e.etat === 'proprietaire') return { etat: 'oui', raison: null };
  if (x.droits && typeof x.droits === 'object' && typeof x.droits.stock === 'boolean') return x.droits.stock ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
  if (!('plan' in x)) return { etat: 'oui', raison: 'pas-su' };
  const plan = typeof x.plan === 'string' ? x.plan : null;
  return stockOuvert(plan) ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
}
