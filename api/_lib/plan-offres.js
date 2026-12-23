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
// (22 déc., Julien, décision finale de l'offre IA) « Illimité » (id `illimite`, 25,00 €) : Tout VRM + l'IA en ligne
// affichée ILLIMITÉE (plafond de sécurité caché, `IA_EN_LIGNE`). Un NOUVEAU plan : Tout VRM (20 €) garde son id `pro`.
export const PRIX_ILLIMITE_CENTIMES = 2500;

// (21 déc., premier lancement) Une place de compte Vinted LIBÉRÉE (Paramètres → Abonnement, migration 065) reste gelée ce
// nombre de jours pour tout AUTRE compte : une place sert au plus un nouveau compte par 7 jours (pas de rotation).
export const GEL_PLACE_JOURS = 7;

// LES OFFRES VENDUES, dans l'ordre de l'écran. Il n'y en a pas d'autre.
export const OFFRES_VENDUES = Object.freeze(['gratuit', 'extension', 'pro', 'illimite']);

// LES LIMITES DE CHAQUE OFFRE (21 déc.) — lues par la règle (plan-regle.js : `QUOTAS_GRATUIT`, `droitsDuPlan`), le
// serveur (route `permis` : comptes et quotas), les écrans et les bancs. `null` = sans limite.
//   comptesVinted : comptes Vinted que l'extension sert (les premiers vus par le serveur, migration 064) ;
//   republications / favoris : par MOIS civil (heure de Paris) ; offres acceptées seules : par JOUR (21 déc., « 2 par jour ») ;
//   kops : la lecture de Kops ; crm : fiches acheteurs eBay, historique d'un acheteur, favoris vus comme clients ;
//   app : 'apercu' (tout flouté) · 'essentiel' (les colis et l'impression des bordereaux ; 21 déc. soir) · 'complete' ;
//   numerosVrm : la numérotation de VRM (le pool de N°, le N° donné tout seul, le N° VRM tamponné). Julien (21 déc. soir) :
//     « On peut imprimer les bordereaux pour les colis avec numéro d'étiquetage que la personne a mis, si on veut avec le
//     titre de l'annonce sur le colis, mais pas l'étiquetage de VRM. L'étiquetage de VRM se débloque à partir de
//     l'abonnement à 20 €, avec tout le reste : la comptabilité, les achats reliés, le montant du chiffre d'affaires à
//     déclarer, etc. » ⇒ à 10 € le tampon porte SON numéro (écrit dans son annonce) ou le titre, à son choix ;
//   achatsRelies : relier une vente à son achat (et le bénéfice qui en découle) — Tout VRM seul ;
//   filigrane : la marque de VRM sur les photos (ancienne annonce reconnue, N° suivi, « Supprimer l'ancienne », scanner) —
//     Tout VRM seul ; « Republier à la main » reste dans toutes les offres, photos sans marque (src/abonnement/filigraneOffre.js).
//   plateformes : 'vinted' (Gratuit, Extension) · 'toutes' (Tout VRM : Leboncoin, Vestiaire, eBay en plus). Julien (21 déc.
//     soir) : « l'extension marche pour Leboncoin, Vestiaire sur l'offre à 20 euros » ; « oui eBay aussi à 20 € ». La règle :
//     `plateformeDansOffre(plan, site)` (plan-regle.js), la même au serveur, dans l'extension et à l'écran.
export const LIMITES_OFFRES = Object.freeze({
  gratuit: Object.freeze({ comptesVinted: 1, republications: 5, favoris: 10, offresJour: 2, kops: false, crm: false, app: 'apercu', numerosVrm: false, achatsRelies: false, filigrane: false, plateformes: 'vinted' }),
  extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: false, app: 'essentiel', numerosVrm: false, achatsRelies: false, filigrane: false, plateformes: 'vinted' }),
  pro: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, app: 'complete', numerosVrm: true, achatsRelies: true, filigrane: true, plateformes: 'toutes' }),
  // (22 déc.) Illimité : exactement Tout VRM ; seule l'IA en ligne change (`IA_EN_LIGNE`).
  illimite: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, app: 'complete', numerosVrm: true, achatsRelies: true, filigrane: true, plateformes: 'toutes' }),
});

// Les offres, en clair : une phrase par offre, la même dans l'app, la page d'accueil et (en substance) les CGV.
// L'id `pro` reste celui de la base (colonne `abonnements.plan`, migration 028) : seul le nom affiché change.
export const OFFRES = Object.freeze({
  gratuit: Object.freeze({ nom: 'Gratuit', phrase: '1 compte Vinted, 5 republications et 10 messages aux favoris par mois. VRM en aperçu.' }),
  extension: Object.freeze({ nom: 'Extension', phrase: 'L’extension sans limite, jusqu’à 5 comptes Vinted, Vinted seulement. Dans VRM : tes colis et tes bordereaux, à ton numéro ou au titre.' }),
  pro: Object.freeze({ nom: 'Tout VRM', phrase: 'Absolument tout : comptes illimités, numéros VRM, compta, achats reliés, CRM et Kops ; Leboncoin, Vestiaire et eBay bientôt. IA en ligne : 25 annonces et 500 réponses par mois.' }),   // (22 déc., Julien) « Bientôt » : api/_lib/plateformes-ouvertes.js
  illimite: Object.freeze({ nom: 'Illimité', phrase: 'Tout VRM, sur toutes les plateformes, sans aucune limite — l’IA en ligne comprise, sur téléphone et sur tout navigateur.' }),
});

// ════════════════════════════════════════════════════════════════════════════
//  L'IA EN LIGNE (22 déc. 2026, lot ia-en-ligne — DÉCISION FINALE de Julien, remplace les « packs IA ») :
//  l'IA de Chrome reste GRATUITE et illimitée partout ; l'IA EN LIGNE (une IA plus forte, sur téléphone et sur tout
//  navigateur) n'est donnée qu'à un abonné PAYÉ (jamais pendant l'essai de 3 jours), par mois civil, sans report :
//    · Tout VRM (`pro`, 20 €) : 25 annonces et 500 réponses par mois, compteur visible ;
//    · Illimité (`illimite`, 25 €) : affichée ILLIMITÉE, aucun compteur ; un PLAFOND DE SÉCURITÉ CACHÉ, 2 000 annonces et
//      20 000 réponses par mois : au-delà « Usage inhabituel, contacte-nous », aucun frais en plus, l'Administration le
//      signale (CGV : « usage raisonnable ») ;
//    · tout autre plan (Gratuit, Extension, ancien Solo) : 0 — l'IA de Chrome seulement.
//  `budgetCentimes` : la dépense IA maximale d'UN compte sur un mois (au-delà, « usage inhabituel » : un usage anormal
//  ne coûte jamais plus que ce que l'abonné paie). Calcul et sources : docs/passation/2026-12-22-ia-en-ligne.md.
//  ⚠️ PRIX ET QUANTITÉS PROPOSÉS, À CONFIRMER PAR JULIEN pour les budgets (les quantités sont les siennes).
// ════════════════════════════════════════════════════════════════════════════
export const IA_EN_LIGNE = Object.freeze({
  pro: Object.freeze({ annonces: 25, reponses: 500, illimiteAffiche: false, budgetCentimes: 150 }),
  illimite: Object.freeze({ annonces: 2000, reponses: 20000, illimiteAffiche: true, budgetCentimes: 2000 }),
});

