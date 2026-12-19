# 17 déc. — « Accueil personnalisé » : le site qui vend le plus, d'abord

Choix de Julien du 17 déc. (avec « Notifications au choix », `docs/passation/2026-12-17-notifications-accueil.md`, autre PR).
Branche `claude/accueil-perso-17dec`.

## Ce qui était
Au téléphone, Aujourd'hui → « Par site » (`src/natif/ecrans/AujourdhuiV4Plus.jsx`) : une rangée de cases dans un ordre FIXE
(`SITES_V4` : Vinted, Leboncoin, eBay, Vestiaire), seulement les sites qui avaient vendu dans la semaine. Vinted toujours d'abord,
alors que « Vinted n'est pas la plateforme principale des autres vendeurs » (CLAUDE.md §2.11). À l'ordinateur, la carte « Par
site » (`Aujourdhui.jsx` `ParSite`) est une répartition déjà rangée par montant : inchangée.

## La règle (`src/accueilSites.js`, une seule)
- **Ventes** : la population de « Vendu » (`ventesFaites`, toutes plateformes, comptes sélectionnés), PUBLIÉE par la coque
  (`App.jsx`, `publierVentesAccueil(liveStatsVus.venduLignes)`) ; comptées par site sur **90 jours** ; du plus au moins, égalité ⇒
  l'ordre habituel ; puis les sites reliés sans vente.
- **Aucune vente** : les sites où un compte est relié (`CompteRelie.jsx` publie `presents`, comptes écartés exclus), dans
  l'ordre habituel.
- **À la main** : Réglages → Apparence → Écrans → « Ordre des sites » (`src/parametres/categories.js`) (`vrm_ordre_sites`, SYNC_KEYS : un réglage du compte). « Automatique »
  allumé par défaut ; une poignée « ≡ » par rangée qu'on fait glisser (iOS) — déplacer éteint « Automatique » ; au clavier,
  « Monter » / « Descendre » derrière la poignée (cachés, visibles au focus, nommés ; pas de « Monter » en tête ni de
  « Descendre » en bas). Un choix à la main ne fait paraître aucun site sans compte ni vente.
- **Rien ne saute** : le dernier ordre calculé est gardé sur l'appareil (`vrm_ordre_sites_cache`, localStorage direct, lu au
  premier rendu) ; « pas su » (lecture ratée) ne le remplace jamais — ni par l'ordre des sites reliés : ventes pas sues ⇒ aucun ordre calculé ; rien de su du tout ⇒ aucune case (jamais un ordre deviné
  qui changerait). Les cases montrées restent à leur place pendant toute la vie de la page (le calcul frais, gardé, sert à la prochaine ouverture ; seul un nouveau choix à la main range tout de suite). Les cases ont des places fixes : la valeur de la semaine arrive DANS sa case (« — » tant qu'elle n'est pas lue,
  « 0 » si lue et nulle).

## Aussi
- Aujourd'hui → « En ligne » : l'icône d'Annonces (`vitrine`, celle du menu) au lieu du cœur (le cœur = les favoris).

## Coordination
- `claude/onglet-vinted-carre-17dec` touche `EspaceSite.jsx` (pas Aujourd'hui) ; `claude/brancher-sites-17dec` et
  `claude/ouverture-instantanee-17dec` n'étaient pas poussées au moment du travail. Diff tenu minimal : un module neuf, une
  ligne dans `CompteRelie.jsx`, trois dans `App.jsx`, la rangée de `AujourdhuiV4Plus.jsx`, une entrée de Réglages.
- `src/nouveautes.js` / `src/nouveautesLangues.js` : toutes les branches du 17 déc. ajoutent leur ligne en tête (conflit trivial :
  garder les lignes des deux).

## Preuves
`scripts/bancs/accueil-sites.cjs` : la règle (R1 : 90 jours, tri, reliés, pas su, choix, ordre gardé montré avant toute
lecture et jamais remplacé par « pas su »), Aujourd'hui à 390 clair et sombre (A1–A4 : ordre calculé, ordre gardé périmé remplacé
d'emblée sans saut, choix à la main, un seul ordre vu du début à la fin du chargement), Réglages à 390 et 1512 clair et sombre (O1).
Rouge sur origin/main (banc copié dans l'arbre d'origin/main, son build) ; mutations rouges : « pas su » ⇒ reliés, tri retiré,
choix ignoré, ordre gardé ignoré.

Geste de Julien : aucun.
