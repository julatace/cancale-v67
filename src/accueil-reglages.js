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

// `true` le jour où la fiche de l'extension existe sur le Chrome Web Store
// (aujourd'hui elle s'installe à la main, VRM guide pas à pas).
export const EXTENSION_SUR_LE_STORE = false;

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

// ⚠️⚠️ 20 déc. 2026 (Julien : « 10 € juste l'extension ; 15 € une plateforme au choix, tout, illimité, compta comprise ;
// 20 € toutes les plateformes ») LES TROIS OFFRES : Extension 10,00 € / mois ; Une plateforme (`solo`) 15,00 € / mois ;
// Toutes les plateformes (`pro`) 20,00 € / mois. Les mêmes montants que les CGV (public/legal/cgv.html) et que le serveur
// (api/_lib/plan-offres.js `PRIX_*_CENTIMES`, api/compte.js `PRIX_CGV`/`PRIX_PRO_CGV`/`PRIX_EXTENSION_CGV`) —
// scripts/audit-plans-solo-pro.cjs les compare. (Avant : 20 € / 25 € le 19 déc., 16,99 € / 19,99 € le 10 nov.)
// ⚠️⚠️ 22 déc. 2026 (Julien, NOUVELLE GRILLE : « 20 € pour une seule plateforme, 25 € pour les deux ») : 10 € une plateforme
// sans IA (`extension`) ; 20 € une plateforme, tout VRM (`pro`, `PRIX_PRO_MOIS`) ; 25 € Vinted et eBay (`illimite`).
// `PRIX_MOIS` = le prix après l'essai dans la phrase publique (« 3 jours gratuits, puis 20,00 €/mois ») : l'offre à 20 €,
// la moins chère qui a un essai. Mêmes montants que les CGV et le serveur (api/_lib/plan-offres.js).
export const PRIX_EXTENSION_MOIS = '10,00';
export const PRIX_MOIS = '20,00';
export const PRIX_PRO_MOIS = '20,00';
export const PRIX_ILLIMITE_MOIS = '25,00';
// `true` : Pro se paie comme Solo — son prix se cherche par la clé `vrm_toutes_mensuel` (STRIPE_PRIX_PRO facultatif) ;
// tant que Stripe ne dit pas 20,00 € par mois, le paiement reste fermé pour LES DEUX de la même façon
// (aucune offre n'est « bientôt » sur la page).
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

// (1er déc., passe conversion) « Sans carte bancaire », sous le bouton du haut. VRAI tant que l'abonnement n'est pas
// exigé (`vrm_reglages.abonnement_obligatoire` = '0', MESURÉ le 1er déc.) : l'inscription ne passe alors par aucun
// paiement. Le jour où l'abonnement est exigé, l'essai passe par Stripe, qui demande une carte : la phrase disparaît
// avec ACCES_OFFERT. Une seule source (dérivée, elle ne peut pas diverger) ; scripts/audit-sans-carte.cjs relie la
// phrase à la règle de la base (vrm_acces) et au paiement Stripe.
export const SANS_CARTE_BANCAIRE = ACCES_OFFERT;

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
