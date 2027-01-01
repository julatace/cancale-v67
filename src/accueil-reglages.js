// ── LA PAGE D'ACCUEIL PUBLIQUE : CE QUI CHANGE LE JOUR J ─────────────────────
// Un seul endroit à changer, et le banc (scripts/bancs/accueil.cjs) lit ces
// valeurs pour juger la page rendue : une phrase qui dépend d'un réglage ne
// s'affiche que si le réglage le permet.

// L'accès est offert tant que l'abonnement n'est pas exigé
// (`vrm_reglages.abonnement_obligatoire` = '0'). Le jour où Julien le passe à
// '1' : mettre `false` ici — « Gratuit pour l'instant » et « Aucune carte
// bancaire » disparaissent d'un coup de toute la page.
// ⚠️ (18 déc., revue de lancement n°5) Les DEUX se basculent ensemble. /api/sante relit la base et compare à cette
// valeur (api/_lib/vitrine-acces.js, qui l'IMPORTE) : en désaccord, la sonde après mise en ligne et la surveillance
// horaire crient (« page publique et accès en désaccord »). scripts/audit-vitrine-acces.cjs le prouve.
export const ACCES_OFFERT = true;

// `true` le jour où la fiche de l'extension existe sur le Chrome Web Store (aujourd'hui elle s'installe à la main, VRM guide
// pas à pas). (1er janv.) DÉDUIT de l'adresse de la fiche (src/extensionLien.js `EXTENSION_STORE_URL`, le seul réglage) : l'accueil
// ne peut plus dire « en un clic » quand l'extension s'installe à la main, ni l'inverse.
import { ajoutParBoutique } from './extensionLien.js';
export const EXTENSION_SUR_LE_STORE = ajoutParBoutique();

// `true` quand la page d'accueil parle du détourage du Studio photo (18 déc. : il se fait dans le navigateur, sans
// clé, pour tous). Tant qu'il vaut `false`, la page n'en dit RIEN (Julien n'a pas demandé d'en parler).
export const DETOURAGE_POUR_TOUS = false;

// `true` quand VRM compte vraiment les ventes Vestiaire Collective. Tant qu'il
// vaut `false`, Vestiaire n'apparaît que dans la FAQ (« pas encore »).
// (15 nov., lot site-public — MESURÉ dans le code) Vestiaire est compté : `ventesFaites` (VENDU) et
// `ventesDeclarables` (CA déclaré) de src/App.jsx reçoivent `vestiaire: ventesVc` et rangent chaque
// vente Vestiaire datée au montant sûr (sinon NOMMÉE, jamais devinée). La question « Et Vestiaire ?
// En cours » de la FAQ était devenue fausse : `true`.
export const VESTIAIRE_BRANCHE = true;

// ⚠️⚠️⚠️ Les offres et leurs montants ne s'écrivent PAS ici : ils VIENNENT de la source unique (api/_lib/plan-offres.js
// `PRIX_*_CENTIMES`, `NOMS_OFFRES`), mis en forme « 9,99 » (CGV, serveur, page d'accueil — audit-offres-finales). (30 déc. : la
// grille en vigueur est Gratuit, Starter, Pro, Elite ; l'ancienne mention « 10,00 € / 20,00 € » du 21 déc. était périmée.)
// `PRIX_MOIS` = le prix de RÉFÉRENCE (celui que suit l'essai de 3 jours) = Tout VRM. (Avant : 10/15/20 le 20 déc., 20 € /
// 25 € le 19 déc., 16,99 € / 19,99 € le 10 nov.)
import { PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES } from '../api/_lib/plan-offres.js';
const enVirgule = (c) => `${Math.floor(c / 100)},${String(c % 100).padStart(2, '0')}`;
export const PRIX_EXTENSION_MOIS = enVirgule(PRIX_EXTENSION_CENTIMES);
export const PRIX_PRO_MOIS = enVirgule(PRIX_PRO_CENTIMES);
export const PRIX_MOIS = PRIX_PRO_MOIS;
// (21 déc., landing-seo) L'ANNÉE et LE JOUR, dérivés de la même source — jamais écrits à la main.
//   · l'année = `MOIS_PAYES_ANNUEL` × le mois (« 2 mois offerts », CGV « Formule annuelle » : 100,00 € et 200,00 €) ;
//   · le jour (Tout VRM seul, conseil « prix ramené à l'échelle utile ») = le mois × 12 / 365, ARRONDI AU CENTIME SUPÉRIEUR :
//     la page ne dit jamais un prix par jour plus bas que le vrai (20,00 € ⇒ 0,66 €, car 0,6575 → 0,66).
import { MOIS_PAYES_ANNUEL } from '../api/_lib/plan-regle.js';
export { MOIS_PAYES_ANNUEL };
// (24 déc., prix-public) L'ANNÉE est celle de Stripe et des CGV, écrite UNE fois dans api/_lib/plan-offres.js
// (`PRIX_ANNUEL_CENTIMES` : 99,99 / 199,99 / 249,99 €) — plus « 10 × le mois » (99,90 / 199,90 €, des prix qui n'existent pas).
export const PRIX_EXTENSION_AN = enVirgule(PRIX_ANNUEL_CENTIMES.extension);
export const PRIX_PRO_AN = enVirgule(PRIX_ANNUEL_CENTIMES.pro);
export const PRIX_ILLIMITE_AN = enVirgule(PRIX_ANNUEL_CENTIMES.illimite);
export const MOIS_OFFERTS_AN = 12 - MOIS_PAYES_ANNUEL;
export const PRIX_PRO_JOUR = enVirgule(Math.ceil((PRIX_PRO_CENTIMES * 12) / 365));
export { PRIX_EXTENSION_CENTIMES, PRIX_PRO_CENTIMES, PRIX_ILLIMITE_CENTIMES, PRIX_ANNUEL_CENTIMES };
// Le montant COURT d'un titre de page (« 10 € », « €10 ») : sans centimes quand il n'y en a pas, au format de la langue.
export const montantCourt = (centimes, langue = 'fr') => new Intl.NumberFormat(langue, { style: 'currency', currency: 'EUR', minimumFractionDigits: centimes % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(centimes / 100);
// (22 déc., grille 10 / 20 / 25 €) 20 € = une plateforme, tout VRM (`pro`) ; 25 € = Vinted et eBay (`illimite`).
export const PRIX_ILLIMITE_MOIS = enVirgule(PRIX_ILLIMITE_CENTIMES);
// `true` : Tout VRM se paie — son prix se cherche par la clé `vrm_toutes_mensuel` (STRIPE_PRIX_PRO facultatif) ;
// tant que Stripe ne dit pas 20,00 € par mois, le paiement reste fermé (aucune offre n'est « bientôt » sur la page).
export const PRO_OUVERT = true;

// (8 nov.) La durée de l'essai gratuit : celle que donne le serveur
// (api/_lib/essai-regle.js `ESSAI_JOURS`, lue par api/compte.js `trial_period_days` et
// api/_lib/relances-essai.js) et que disent les CGV (« essai gratuit de 3 jours »).
// (15 déc., décision de Julien) 3 jours, plus 7. Le banc accueil et scripts/audit-essai-trois-jours.cjs
// comparent : la page ne peut pas promettre une autre durée.
export const ESSAI_JOURS = '3';

// (1er déc., accueil-public) `true` tant que le programme de parrainage est OUVERT
// (`vrm_reglages.parrainage` = '1' — MESURÉ le 1er déc. 2026 en lecture seule : '1').
// La page publique ne lit rien en base : le jour où Julien le ferme, mettre `false` ici
// et la ligne « Invité par un vendeur ? » disparaît. Ce que la ligne dit vient de la règle
// (api/_lib/parrainage-regle.js : REMISE_FILLEUL_POURCENT, −10 % sur le 1er mois payé).
export const PARRAINAGE_PUBLIC = true;

// (18 déc., revue de lancement n°9) La mesure d'audience Vercel Web Analytics (public/stats.js). Décidée le 1er déc.,
// mais JAMAIS activée sur le projet Vercel (lu le 18 déc.) : la politique de confidentialité et la page des cookies
// n'en parlent plus, et public/stats.js ne fait rien. Pour l'allumer : activer Web Analytics sur Vercel, passer ici ET dans
// public/stats.js à `true`, et remettre sa ligne dans public/legal/confidentialite.html (sous-traitants) et public/legal/cookies.html —
// scripts/audit-confidentialite-sous-traitants.cjs exige que les trois disent la même chose.
export const MESURE_AUDIENCE = false;

// (21 déc., landing-seo — conseils #6 et #105 : Microsoft Clarity, PostHog) LA MESURE DES PARCOURS, PRÉPARÉE, ÉTEINTE.
// ⚠️ PAGE D'ACCUEIL ET /tarifs SEULEMENT, JAMAIS DANS L'APP (ventes, n° de suivi, adresses : src/accueil/mesureParcours.js
// refuse de démarrer hors de ces deux adresses). Rien n'est chargé SANS le consentement du visiteur (bandeau « Accepter /
// Refuser », refus = aucun script, aucun cookie ; le choix est gardé 6 mois et se retire depuis le pied de page).
// Éteint (`null`) : aucun bandeau, aucun morceau téléchargé, aucune requête. Pour l'allumer (geste de Julien) :
//   1. créer le projet chez Clarity (clarity.microsoft.com) OU PostHog UE (eu.posthog.com) et coller ici son identifiant ;
//   2. ajouter l'hôte au `script-src` et au `connect-src` de la CSP (vercel.json, en-tête de `/((?!sw\.js).*)`) — Clarity :
//      https://www.clarity.ms https://*.clarity.ms ; PostHog UE : https://eu-assets.i.posthog.com https://eu.i.posthog.com ;
//   3. nommer le service dans public/legal/confidentialite.html (sous-traitants) et public/legal/cookies.html.
// scripts/audit-landing-seo.cjs vérifie : éteint ⇒ rien n'est importé au démarrage ; jamais dans l'app.
export const MESURE_CLARITY_ID = null;      // ex. 'abcd1234ef' (l'identifiant du projet Clarity)
export const MESURE_POSTHOG_CLE = null;     // ex. 'phc_…' (la clé PUBLIQUE du projet PostHog UE — jamais une clé personnelle)

// (21 déc., landing-seo — conseil #73 « date de mise à jour visible ») LA DATE DU CONTENU DE CETTE PAGE ET DE /tarifs :
// à changer QUAND leur texte, leurs offres ou leurs prix changent (pas à chaque mise en ligne). Elle est dite en bas de page,
// dans les données structurées (`dateModified`) et dans le plan du site (sitemap.xml `lastmod`). AAAA-MM-JJ.
export const ACCUEIL_MIS_A_JOUR = '2027-01-01';

// (1er déc., passe conversion) « Sans carte bancaire », sous le bouton du haut. VRAI tant que l'abonnement n'est pas
// exigé (`vrm_reglages.abonnement_obligatoire` = '0', MESURÉ le 1er déc.) : l'inscription ne passe alors par aucun
// paiement. Le jour où l'abonnement est exigé, l'essai passe par Stripe, qui demande une carte : la phrase disparaît
// avec ACCES_OFFERT. Une seule source (dérivée, elle ne peut pas diverger) ; scripts/audit-sans-carte.cjs relie la
// phrase à la règle de la base (vrm_acces) et au paiement Stripe.
// (27 déc.) L'essai ne passe PLUS par Stripe depuis le 20 déc. (route `essai-sans-carte`, CGV « Essai gratuit de 3 jours, sans carte
// bancaire ») : la phrase reste vraie le jour où l'abonnement est exigé. Sans ce réglage, ouvrir les paiements aurait fait dire à
// l'accueil « 3 jours gratuits, puis 19,99 €/mois » (un prélèvement automatique qui n'existe pas) sous des cartes « sans carte ».
export const ESSAI_SANS_CARTE = true;
export const SANS_CARTE_BANCAIRE = ACCES_OFFERT || ESSAI_SANS_CARTE;

// ── (1er déc., Julien : « les vidéos, c'est nul, on les fera plus tard » ; « les motion design, c'est nul ») ──────────
// Trois interrupteurs ÉTEINTS. Le code reste (rien n'est supprimé) ; éteint, rien n'est rendu ni téléchargé.
// Le banc (scripts/bancs/accueil.cjs, blocs `video` et `immobile`) et scripts/audit-accueil-video.cjs lisent ces valeurs
// et jugent l'état qui va avec : éteint ⇒ aucune section, aucun morceau, aucun fichier demandé ; allumé ⇒ les anciens contrôles.
// Pour rallumer : passer la valeur à `true`, relancer le banc (récit : docs/passation/2026-12-01-accueil-public.md).
// La section vidéo (src/accueil/AccueilVideo.jsx, src/accueil/video.js, public/accueil/film-45s.*).
export const VIDEO_ACCUEIL = false;
// Les quatre simulations animées (src/accueil/Simulations.jsx). Éteintes : les trois grandes idées en captures fixes.
export const SIMULATIONS_ACCUEIL = false;
// Le mouvement de la page : apparitions au défilement, titre mot par mot, iPhone qui flotte et pivote au défilement,
// glissement automatique du curseur avant/après, entrée du bouton de la barre, tracé des étapes, défilement doux.
// Éteint, seuls restent les états de survol / d'appui des boutons et l'ouverture des repliés (fonctionnels).
export const MOUVEMENT_ACCUEIL = false;
// (22 déc., lot accueil-iphone — conversation B : « une vidéo de 30 s : une vente qui arrive, le bordereau capté, le robot qui fête »)
// Le FILM dessiné (src/accueil/FilmVente.jsx) : aucun fichier vidéo, fausses données, il ne part que sur SON toucher
// (MOUVEMENT_ACCUEIL reste éteint : rien ne bouge tout seul). Banc : scripts/bancs/accueil-iphone.cjs. (Fusionné le 24 déc.)
export const FILM_ACCUEIL = true;
