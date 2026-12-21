// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES, EN CLAIR — LA SOURCE UNIQUE DES PRIX, DES OFFRES VENDUES ET DE LEURS LIMITES
// ════════════════════════════════════════════════════════════════════════════
//  La page d'accueil publique ne lit que les noms, les phrases, les montants et les limites :
//  ce petit module, sans la règle des plans (plan-regle.js les ré-exporte à
//  l'identique — une seule source, pour l'app, le serveur, l'accueil, les bancs et les audits).
//  ⚠️⚠️ 21 déc. 2026, DÉCISION FINALE de Julien (remplace 20/25, 9,99/19,99 et 10/15/20) — TROIS offres, aucune autre :
//    · Gratuit (0 €) : 1 compte Vinted relié à l'extension ; 5 republications et 10 messages aux favoris PAR MOIS ;
//      VRM en aperçu (tout flouté) ; ses nouvelles ventes Vinted continuent de s'enregistrer ;
//    · Extension (`extension`, 10,00 €) : l'extension avec absolument tout (seuls les plafonds de sécurité, CLAUDE.md §3),
//      jusqu'à 5 comptes Vinted, une petite partie de VRM (ventes, achats, colis à envoyer, en lecture) SANS CRM, SANS Kops ;
//    · Tout VRM (`pro`, 20,00 €) : absolument tout, comptes Vinted illimités, Kops compris (Kops : cette offre SEULE).
//  « Pas d'offre à 15 € » (Julien, 21 déc.) : l'id `solo` n'est plus vendu (ni payé, ni essayé, ni affiché) ; un ancien
//  abonnement à ce prix reste reconnu par sa clé Stripe (plan-regle.js), rien d'autre.
//  L'année = 10 × le mois (100 €, 200 € — confirmé par Julien le 20 déc.).
// Les montants, en centimes : LA valeur (api/compte.js `PRIX_PRO_CGV` / `PRIX_EXTENSION_CGV` les lisent ;
// src/accueil-reglages.js, les CGV, les bancs (scripts/bancs/_prix-offres.cjs) et audit-offres-finales les vérifient).
export const PRIX_EXTENSION_CENTIMES = 1000;
export const PRIX_PRO_CENTIMES = 2000;

// (21 déc., premier lancement) Une place de compte Vinted LIBÉRÉE (Paramètres → Abonnement, migration 065) reste gelée ce
// nombre de jours pour tout AUTRE compte : une place sert au plus un nouveau compte par 7 jours (pas de rotation).
export const GEL_PLACE_JOURS = 7;

// LES OFFRES VENDUES, dans l'ordre de l'écran. Il n'y en a pas d'autre.
export const OFFRES_VENDUES = Object.freeze(['gratuit', 'extension', 'pro']);

// LES LIMITES DE CHAQUE OFFRE (21 déc.) — lues par la règle (plan-regle.js : `QUOTAS_GRATUIT`, `droitsDuPlan`), le
// serveur (route `permis` : comptes et quotas), les écrans et les bancs. `null` = sans limite.
//   comptesVinted : comptes Vinted que l'extension sert (les premiers vus par le serveur, migration 064) ;
//   republications / favoris : par MOIS civil (heure de Paris) ; offres acceptées seules : par JOUR (21 déc., « 2 par jour ») ;
//   kops : la lecture de Kops ; crm : fiches acheteurs eBay, historique d'un acheteur, favoris vus comme clients ;
//   app : 'apercu' (tout flouté) · 'essentiel' (ventes, achats, colis à envoyer, l'extension ; en lecture) · 'complete'.
export const LIMITES_OFFRES = Object.freeze({
  gratuit: Object.freeze({ comptesVinted: 1, republications: 5, favoris: 10, offresJour: 2, kops: false, crm: false, app: 'apercu' }),
  extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: false, app: 'essentiel' }),
  pro: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, app: 'complete' }),
});

// Les offres, en clair : une phrase par offre, la même dans l'app, la page d'accueil et (en substance) les CGV.
// L'id `pro` reste celui de la base (colonne `abonnements.plan`, migration 028) : seul le nom affiché change.
export const OFFRES = Object.freeze({
  gratuit: Object.freeze({ nom: 'Gratuit', phrase: '1 compte Vinted, 5 republications et 10 messages aux favoris par mois. VRM en aperçu.' }),
  extension: Object.freeze({ nom: 'Extension', phrase: 'L’extension sans limite, jusqu’à 5 comptes Vinted. Dans VRM : tes ventes, tes achats, tes colis à envoyer.' }),
  pro: Object.freeze({ nom: 'Tout VRM', phrase: 'Absolument tout : comptes illimités, toutes les plateformes, compta, CRM et Kops.' }),
});
