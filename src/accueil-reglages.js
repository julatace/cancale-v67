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

// Le prix des CGV (public/legal/cgv.html : « abonnement à 16,99 € par mois », depuis le 31 octobre — 14,99 € du 27 au 31 oct.,
// depuis le 27 octobre — 12,99 € avant, 9,99 € avant le 11 octobre). Le banc
// compare les deux : la page ne peut pas dire un autre prix.
export const PRIX_MOIS = '16,99';
// (9 nov.) Deux offres. Solo = `PRIX_MOIS` (un compte vendeur par plateforme + comptes d'achat).
// Pro = les ventes de tous les comptes, sans limite de nombre (décision de Julien du
// 10 nov., 20 h, qui annule les 10 comptes), 19,99 € / mois (9 nov.) — le même montant que `PRIX_PRO_CGV` (api/compte.js) et les CGV. Le
// paiement Pro reste fermé tant que son prix Stripe n'est pas posé
// (`STRIPE_PRIX_PRO`) : la page dit « bientôt ».
export const PRIX_PRO_MOIS = '19,99';
// `true` le jour où le paiement Pro est ouvert (prix Stripe posé, `STRIPE_PRIX_PRO`) : la page cesse de dire « bientôt ».
export const PRO_OUVERT = false;
// (12 déc., premier-contact) Le compte vendeur de plus en Solo (+3 €/mois, api/_lib/plan-offres.js) : « bientôt » sur la page
// publique tant que son prix Stripe `vrm_compte_sup` n'est pas créé et le montant confirmé par Julien.
export const COMPTE_SUP_OUVERT = false;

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
