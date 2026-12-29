# 29 déc. 2026 — revue complète, zone « annonces » : corrections

Branche `claude/v18-rv-annonces-29dec` (depuis `claude/v18-suite-28dec`). 26 constats confirmés de la revue
(`revue/annonces.json`, hors dépôt), revérifiés dans le code, tous traités. Extension inchangée (5.818.0),
`background.js` et `vrm-badge.js` non touchés.

## Critiques
- **Modifier les articles — Préfixe/Suffixe sur une description PAS LUE** (constats 0, 2, 3, le même défaut) :
  la description non lue valait `''`, « Appliquer à tout » la remplaçait par le seul ajout, puis le PUT écrasait la
  vraie description Vinted. Désormais : description pas lue = `null` (`src/agir/ModifierAnnonces.jsx`), Préfixe /
  Suffixe ne touche jamais un champ vide ou pas lu (`appliquerATout`, `src/modifierAnnonces.js`), bouton éteint tant
  que les descriptions ne sont pas lues. `audit-modifier-tiroir` A5 + mutation `ajout-sur-pas-lu` (rouge prouvé).
- **Annonces relisait tout le réseau à chaque signe** (constat 1) : les `vrm:save` et `maj` passent par le minuteur de
  300 ms ; `repub`, `messages`, `etatcompte`, `capteReglage` ne relisent plus (`src/ecrans/AnnoncesEgalite.jsx`).

## Importants
- Mis de côté (`vrm_de_cote`, par SON N°) jamais proposé dans Stagnantes ni « Republier en priorité », compté
  « mis de côté » (5 langues) ; audits republier-stagnantes / republier-priorite + mutations.
- Publier sur 2 sites : le suivi lit eBay seul toutes les 20 s ; les adresses blob: créées par la feuille sont rendues.
- Republier : aperçus blob: d'une préparation jetée rendus (jamais ceux de `PREP_FOND`). Non fait : vignettes réduites
  à 256 px et borne en octets de `PREP_FOND` (changement plus large, à mesurer sur iPhone).
- Brouillons à valider : une pause ne relit plus le coffre ; étapes regroupées en 2 s.
- Republier : `plafond` / `plafond-jour` disent « Ta limite VRM d'actions est atteinte » (plus « Vinted demande d'attendre »).
- À compléter : « Brouillon » (atelier jamais relu) devient « Compléter » ⇒ « Modifier l'annonce », envoyé par l'extension.
- Publier partout / ailleurs : quand Leboncoin ou Vestiaire n'est pas lu, le texte dit d'ouvrir « Mes annonces » ;
  « Coche si tu es sûr » reste pour eBay.
- Couleurs : « en ligne » / « prêt » à l'encre, « attente » en gris (vert = hausse seule, sarcelle = Nouveau).
- Atelier brouillon : bouton « enregistré » lisible en sombre, sans émoji.

## Mineurs
Ordre réel du passage en brouillon dans les textes ; lien Vinted sur le domaine du compte ; N° plus répété (Publier
ailleurs, Publier partout seul) ; bilan seul après « Enregistrer » ; kit « Publier à la main » traduit, « Descriptions
prêtes » sans nombre répété ; boutons de l'atelier à 44 px (libellés encore en français : pas traduits ici) ;
« Ouvrir » à 44 px au doigt ; OK de l'éditeur photo à 44 px ; titre + texte ajouté séparés par un espace
(`lotAppliqueTitre`).

## Vérifié
Audits des fichiers touchés tous verts (dont numeros-filigrane, republier-*, publier-partout, modifier-tiroir,
couleurs-app, style-vintex), audit-tdz, audit-variables, audit-traduction. Banc publier-deux-sites : 50 verts.
Banc modifier-annonces / republier-main-file pas lancés : la construction (`vite build`) a été tuée faute de mémoire
(trois constructions en même temps sur la machine).

Geste de Julien : aucun.
