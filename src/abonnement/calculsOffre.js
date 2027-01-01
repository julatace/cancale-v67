// ═══════════════════════════════════════════════════════════════════════════
// LES SOMMES ET LES CALCULS SONT-ILS DANS SON OFFRE ? — la porte unique côté app (23 déc. 2026, lot achats-sans-kops)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.), gratuit ET 9,99 € : « tu peux voir tes achats et tes ventes, mais pas la somme de tout ça, parce que
// ça relève de la comptabilité. Tu peux voir le détail, mais pas la somme et les calculs qui vont avec » ; « ni les
// analyses ». Le DÉTAIL reste net (chaque vente, chaque achat avec son montant, retours, litiges, bordereaux) ; chaque
// SOMME, moyenne, bénéfice, marge, compteur par période, statistique et analyse devient un FAUX GABARIT (`ChiffreFerme`) :
// le vrai chiffre n'est jamais rendu (ni texte, ni attribut, ni titre) — un flou CSS posé sur le vrai nombre se lirait à
// l'inspecteur. Un toucher ouvre l'écran des offres sur l'offre qui les inclut (`OFFRE_CIBLE_CALCULS`, plan-regle).
// x = la réponse du serveur (`/api/compte?mode=abonnement`, `abonnementPublie()`) :
//   · propriétaire ⇒ ouvert ; `x.droits.calculs` booléen ⇒ il décide (le serveur, `droitsDuPlan`) ;
//   · sinon le plan (`calculsOuverts`, la table `OFFRE_MINIMALE`) ; plan `null` (paiements pas exigés, ancien abonné) ⇒ ouvert ;
//   · rien de lu (en cours, lecture ratée) ⇒ « pas su » : FERMÉ (un vrai chiffre montré ne se reprend pas).
// ═══════════════════════════════════════════════════════════════════════════
import { calculsOuverts, OFFRE_CIBLE_CALCULS, OFFRE_CIBLE_BOTS, BOTS_ACHAT, NOMS_BOTS, estBotAchat } from '../../api/_lib/plan-regle.js';
import { etatAbonnement } from './etatAbonnement.js';

export { OFFRE_CIBLE_CALCULS, OFFRE_CIBLE_BOTS, BOTS_ACHAT, NOMS_BOTS, estBotAchat };

export function calculsDansOffreApp(x) {
  if (x === undefined) return { etat: 'pas-su', raison: 'chargement' };
  if (!x || typeof x !== 'object') return { etat: 'pas-su', raison: 'pas-lu' };
  const e = etatAbonnement(x);
  if (e.etat === 'proprietaire') return { etat: 'oui', raison: null };
  if (x.droits && typeof x.droits === 'object' && typeof x.droits.calculs === 'boolean') return x.droits.calculs ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
  if (!('plan' in x) && typeof x.sommes === 'boolean') return x.sommes ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };   // (1er janv.) hors ligne : la dernière offre lue (src/porteHorsLigne.js)
  if (!('plan' in x)) return { etat: 'pas-su', raison: 'pas-lu' };
  const plan = typeof x.plan === 'string' ? x.plan : null;
  return calculsOuverts(plan) ? { etat: 'oui', raison: null } : { etat: 'non', raison: 'offre' };
}
export const calculsOuvertsApp = (x) => calculsDansOffreApp(x).etat === 'oui';

// Les cases de la carte des chiffres (src/design/carteChiffres.js) qui sont du DÉTAIL opérationnel, jamais un calcul :
// des colis à traiter, des annonces présentes. Toute autre case (montant, pourcentage, ventes du mois…) est un calcul.
export const CASES_DETAIL = Object.freeze(['aposter', 'retirer', 'enligne', 'masquees', 'enroute', 'recus']);
export function caseEstCalcul(id, type) {
  if (CASES_DETAIL.includes(String(id || ''))) return type === 'eur' || type === 'pct';
  return true;
}
// Le faux gabarit, par type : une forme de nombre, jamais le vrai (aucune longueur ni grandeur lue de la valeur).
export const GABARIT = Object.freeze({ eur: '1 234,56 €', n: '12', pct: '34 %' });
export const gabaritDe = (type) => GABARIT[type] || GABARIT.eur;
