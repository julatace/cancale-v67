// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES, EN CLAIR — LA SOURCE UNIQUE DES PRIX, DES OFFRES VENDUES ET DE LEURS LIMITES
// ════════════════════════════════════════════════════════════════════════════
//  La page d'accueil publique ne lit que les noms, les phrases, les montants et les limites :
//  ce petit module, sans la règle des plans (plan-regle.js les ré-exporte à
//  l'identique — une seule source, pour l'app, le serveur, l'accueil, les bancs et les audits).
//  ⚠️⚠️⚠️ 22 déc. 2026, 19 h 45 (Julien : « tous les prix un centime de moins ») : 9,99 / 19,99 / 24,99 € par mois, 99,99 / 199,99 / 249,99 € par an.
//  ⚠️⚠️⚠️ 22 déc. 2026 (Julien) : 10 € une plateforme sans IA · 20 € une plateforme, tout VRM · 25 € Vinted et eBay (`illimite`).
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
// ⚠️ (22 déc., 19 h 45, Julien : « tous les prix un centime de moins, c'est plus pro ») 9,99 / 19,99 / 24,99 € par mois et
// 99,99 / 199,99 / 249,99 € par an — créés tels quels chez Stripe (mêmes clés `vrm_*_mensuel` / `vrm_*_annuel`).
export const PRIX_EXTENSION_CENTIMES = 999;
export const PRIX_PRO_CENTIMES = 1999;
// (22 déc., nouvelle grille) Vinted ET eBay (puis Leboncoin, Vestiaire) (`vrm_illimite_*`).
export const PRIX_ILLIMITE_CENTIMES = 2499;
// L'ANNÉE n'est plus « 10 × le mois » au centime près (10 × 9,99 = 99,90) : son montant est écrit ici, une fois.
export const PRIX_EXTENSION_ANNUEL_CENTIMES = 9999;
export const PRIX_PRO_ANNUEL_CENTIMES = 19999;
export const PRIX_ILLIMITE_ANNUEL_CENTIMES = 24999;
export const PRIX_ANNUEL_CENTIMES = Object.freeze({ extension: PRIX_EXTENSION_ANNUEL_CENTIMES, pro: PRIX_PRO_ANNUEL_CENTIMES, illimite: PRIX_ILLIMITE_ANNUEL_CENTIMES });
// Le prix remisé, arrondi COMME STRIPE (au centime le plus proche, demi vers le haut) : 1999 × 70 % = 1399,3 ⇒ 1399.
export const prixRemise = (centimes, pourcent) => Math.round(Number(centimes) * (100 - Number(pourcent)) / 100);

// (21 déc., premier lancement) Une place de compte Vinted LIBÉRÉE (Paramètres → Abonnement, migration 065) reste gelée ce
// nombre de jours pour tout AUTRE compte : une place sert au plus un nouveau compte par 7 jours (pas de rotation).
export const GEL_PLACE_JOURS = 7;

// LES OFFRES VENDUES, dans l'ordre de l'écran. Il n'y en a pas d'autre.
// (22 déc., grille 10 / 20 / 25 €) + `illimite` (25 €, Vinted et eBay).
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
  gratuit: Object.freeze({ comptesVinted: 1, republications: 5, favoris: 10, offresJour: 2, kops: false, crm: false, compta: false, app: 'apercu', numerosVrm: false, achatsRelies: false, filigrane: false, plateformes: 'vinted', ia: false }),
  // (22 déc., grille) 10 € et 20 € : UNE plateforme choisie (`plateformes: 'une'`, Vinted ou eBay, rangée par le serveur) ;
  // 25 € (`illimite`) : toutes. 20 € = tout VRM sur sa plateforme (Kops, CRM, N° VRM, achats reliés, filigrane, IA).
  // (22 déc. soir, Julien par le coordinateur) 9,99 € = une plateforme au choix, TOUT VRM en illimité SANS IA (Ventes, Annonces,
  // Achats, Argent, compta, N° VRM, achats reliés, filigrane, offres, favoris, republication) ; CRM et Kops restent à 19,99 €
  // (« 20 € … plus le CRM ») ; l'IA à 19,99 et 24,99.
  // ⚠️ (23 déc., 14 h 27, Julien : « c'est à partir de 19,99 la compta… 9,99, c'est toutes les automatisations de VRM sans IA… »,
  // « tu peux voir tes achats et tes ventes, mais pas la somme… ça relève de la comptabilité », « ni les analyses ») :
  // `compta` (totaux, sommes, analyses, statistiques, export, URSSAF) FERMÉE au Gratuit et à 9,99 € ; ouverte dès 19,99 €.
  // Remplace « compta » de la ligne du 22 déc. soir ci-dessus. Le détail (chaque vente, chaque achat avec son montant) reste.
  // ⚠️⚠️ (23 déc., Julien, lot essentiel-leger — remplace la ligne du 22 déc. soir et `plateformes: 'une'`) :
  //   · 9,99 € « Essentiel » (`extension`) : Vinted OU eBay, au choix (la grille est la même pour les deux) ; ses ventes, achats, messages, favoris
  //     et messages aux favoris, colis, bordereaux, codes de retrait, e-mails, automatisations ; SON numéro à lui (sa règle,
  //     src/numeroEcrit.js) ; PAS : la numérotation de VRM (pool, N° donné seul, N° VRM tamponné), les achats reliés et le
  //     bénéfice, le filigrane (« Republier à la main » reste), le Stock, la compta, les statistiques, le CRM, l'IA, les bots ;
  //   · 19,99 € « Tout VRM » (`pro`) : Vinted OU eBay, au choix, tout le reste (IA comprise) ; 24,99 € : les deux.
  //   eBay reste « Bientôt » dans le choix tant qu'api/_lib/plateformes-ouvertes.js ne l'ouvre pas.
  extension: Object.freeze({ comptesVinted: 5, republications: null, favoris: null, offresJour: null, kops: false, crm: false, compta: false, app: 'complete', numerosVrm: false, achatsRelies: false, filigrane: false, plateformes: 'une', ia: false }),
  pro: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, compta: true, app: 'complete', numerosVrm: true, achatsRelies: true, filigrane: true, plateformes: 'une', ia: true }),
  illimite: Object.freeze({ comptesVinted: null, republications: null, favoris: null, offresJour: null, kops: true, crm: true, compta: true, app: 'complete', numerosVrm: true, achatsRelies: true, filigrane: true, plateformes: 'toutes', ia: true }),
});

// ⚠️ LES NOMS DES OFFRES (26 déc., Julien : « Starter, Pro, Elite ») — LA source. Les mêmes dans les 5 langues (`offres.nom.*`
// des dictionnaires, comparés par scripts/audit-noms-offres.cjs). Les clés (`extension`, `pro`, `illimite`) et celles de Stripe ne changent pas.
export const NOMS_OFFRES = Object.freeze({ gratuit: 'Gratuit', extension: 'Starter', solo: 'Une plateforme', pro: 'Pro', illimite: 'Elite' });

// Les offres, en clair : une phrase par offre, la même dans l'app, la page d'accueil et (en substance) les CGV.
// L'id `pro` reste celui de la base (colonne `abonnements.plan`, migration 028) : seul le nom affiché change.
// (23 déc., lot essentiel-leger) Les phrases réécrites : « Vinted ou eBay, au choix » pour 9,99 et 19,99 ; 24,99 = les deux.
// (30 déc., v18-pret) Starter redit comme l'article 2 des CGV et `ECRANS_APP_EXTENSION` / `ECRANS_APP_EBAY` (plan-regle.js) : sur Vinted
// l'extension fait tout et l'app ne sert qu'au compte, à l'extension, aux e-mails et à « À distance » ; sur eBay l'app de base, sans automatismes.
export const OFFRES = Object.freeze({
  gratuit: Object.freeze({ nom: NOMS_OFFRES.gratuit, phrase: '1 compte Vinted, 5 republications et 10 messages aux favoris par mois. Tes annonces actuelles, lues quand tu ouvres VRM.' }),
  extension: Object.freeze({ nom: NOMS_OFFRES.extension, phrase: 'Vinted ou eBay au choix (eBay bientôt), jusqu’à 5 comptes. Sur Vinted, tout se fait dans l’extension VRM pour Chrome, avec ses automatisations sans quota ; l’app sert à ton compte, à l’extension, à tes e-mails et à la piloter depuis ton téléphone. Sur eBay, l’app pour tes annonces, tes ventes et leurs bordereaux, tes messages et tes offres, sans les automatisations eBay. 10 annonces rédigées par l’IA par mois, pour tester. Stock, numérotation VRM, achats reliés, compta, statistiques, CRM et le reste de l’IA : à 19,99 €.' }),
  solo: Object.freeze({ nom: NOMS_OFFRES.solo, phrase: 'Une plateforme, tous tes comptes : tout VRM, sans limite, compta comprise.' }),
  pro: Object.freeze({ nom: NOMS_OFFRES.pro, phrase: 'Vinted ou eBay au choix (eBay bientôt), comptes illimités : tout VRM — stock et numérotation VRM, achats reliés et bénéfice, compta, statistiques, fiches des acheteurs eBay, lecture de ton bot d’achat et IA.' }),
  illimite: Object.freeze({ nom: NOMS_OFFRES.illimite, phrase: 'Vinted et eBay ensemble, bientôt : tout VRM, IA comprise, comptes illimités.' }),
});

// ════════════════════════════════════════════════════════════════════════════
//  L'IA EN LIGNE (22 déc. 2026, lot ia-en-ligne — DÉCISION FINALE de Julien, remplace les « packs IA ») :
//  l'IA de Chrome reste gratuite et illimitée là où l'offre ouvre l'IA ; l'IA EN LIGNE (une IA plus forte, sur téléphone et sur tout
//  navigateur) n'est donnée qu'à un abonné PAYÉ (jamais pendant l'essai de 3 jours), par mois civil, sans report :
//    (23 déc., intégration IA) LA PORTE est `iaPermise` (plan-regle.js) ; ce tableau ne donne que les QUANTITÉS.
//    · 19,99 € (`pro`) : 25 annonces et 1 000 réponses par mois, compteur visible (ancien solo et propriétaire : les mêmes) ;
//    · 24,99 € (`illimite`) : 300 annonces et 2 000 réponses par mois, compteur visible (27 déc., Julien : « 1000 et 2000 » ; avant : 500 et 5 000) ;
//    · Gratuit et 9,99 € (`extension`) : AUCUNE IA (ni en ligne ni celle de Chrome, grille du 22 déc.).
//  `budgetCentimes` : la dépense IA maximale d'UN compte sur un mois (au-delà, « usage inhabituel » : un usage anormal
//  ne coûte jamais plus que ce que l'abonné paie). Calcul et sources : docs/passation/2026-12-22-ia-en-ligne.md.
//  ⚠️ PRIX ET QUANTITÉS PROPOSÉS, À CONFIRMER PAR JULIEN pour les budgets (les quantités sont les siennes).
// ════════════════════════════════════════════════════════════════════════════
export const IA_EN_LIGNE = Object.freeze({
  // (23 déc., Julien, lot essentiel-leger) 9,99 € : l'IA reste à 19,99 €, MAIS 10 ANNONCES rédigées par l'IA sont OFFERTES par
  // mois civil (heure de Paris), sans report, abonné PAYÉ seulement (jamais pendant l'essai), AUCUNE réponse IA. Une « annonce
  // IA » = la génération COMPLÈTE d'un article (photos ⇒ tous les champs) : relancer ou ajuster le MÊME article (identité
  // vérifiée par le serveur) ne recompte pas (`generationsParCredit` 50 : borné, le budget aussi). Budget : 10 annonces ×
  // ≈ 0,006 € (avec la catégorie cran par cran) ≈ 0,06 €, relances comprises ≈ 0,20 € ; 0,50 € = la marge (~5 % de 9,99 €).
  // Ni l'IA de Chrome ni aucune autre IA à 9,99 € hors de ces 10 (`iaPermise` reste fermée).
  // (26 déc., Julien : « l'offre à 9,99, l'intelligence artificielle, c'est juste un test… c'est 20 annonces test par mois ») 10 ⇒ 20, dites « pour tester ».
  // (26 déc., le soir, Julien : « à 9,99, on peut mettre 10 annonces en fait ; 10 par mois, c'est déjà énorme ») 20 ⇒ 10, budget en proportion. Un
  // compteur déjà au-dessus de 10 ce mois-ci ⇒ « épuisé » (`droitsIa` compare, jamais une soustraction affichée).
  extension: Object.freeze({ annonces: 10, reponses: 0, illimiteAffiche: false, budgetCentimes: 25, offertes: true, generationsParCredit: 50 }),
  pro: Object.freeze({ annonces: 25, reponses: 1000, illimiteAffiche: false, budgetCentimes: 220 }),
  // (23 déc., correction légale) 24,99 € est PLAFONNÉ : jamais affiché « illimité » (pratique trompeuse) ;
  // le compteur montre le vrai plafond, comme à 19,99 €.
  // (26 déc., Julien : « il faut forcément le baisser, c'est obligé ») À 2 000 / 20 000, un client qui utilisait tout coûtait ≈ 17 € d'IA pour
  // 24,99 € : ramené à 300 annonces et 5 000 réponses par mois, 5 € d'IA au plus (offre pas encore en vente).
  illimite: Object.freeze({ annonces: 300, reponses: 2000, illimiteAffiche: false, budgetCentimes: 500 }),
});

