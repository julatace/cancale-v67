# Annonces au téléphone : filtres carrés, vue d'ensemble, regrouper, comptes, brouillons (31 déc. 2026)

Branche `claude/v19-annonces`. Demandes écrites de Julien : « une vision plus globale de mes annonces sur Vinted ; trier par marque,
par taille ; ces filtres ne sont vraiment pas beaux du tout, c'est horrible ; on ne voit pas le nom du compte sur les annonces ;
deux brouillons ne sont pas sur mon Vinted ».

## Les deux brouillons fantômes : la cause (mesurée sur la copie locale)
Deux brouillons, de deux AUTRES comptes, chacun montré par une lecture COMPLÈTE de son dressing vieille de 7 et 12 jours, vides (ni
titre, ni photo, prix 0). Rien ne prouvait qu'ils existaient encore ; la liste ne disait ni le compte ni la date, et ne lisait pas
les brouillons déjà écartés (`vrm_brouillons_ecartes`), que « Voir mes brouillons » respecte depuis le 28 oct.
Règle : `src/articles/brouillonsOrigine.js`, par identifiant seulement. Origine prouvée (Vinted · préparé par VRM · republication à
reprendre), « vu le… » ou « pas revu depuis N j » (plus de 24 h), le geste « Ouvrir Vinted » avec les comptes nommés, « Retirer ce brouillon
d'ici » dans « ⋯ ». Il sort quand sa sortie est prouvée (publié depuis, écarté, absent d'une lecture plus récente). « Pas su » ne fait rien sortir.

## Les pièces
- `src/filtres/pieces.jsx` + `.css` : LES cases de toute feuille de filtres (grilles égales, marge de 16, comptes par ligne, ceux à 0
  repliés, date seulement si la lecture a plus de 24 h, rappel de ce qui est posé). Servent Annonces, la feuille « Comptes » de Ventes,
  Achats, Messages et Stock (`FeuilleComptes`), et les tuiles d'Achats.
- `src/natif/ecrans/AnnoncesEnsemble.jsx` : la bande (en vente, vues, favoris, plus de 30 j, à republier, masquées), « Détail » (répartition
  par marque, taille, compte, prix, ancienneté ; toucher = filtrer ; « Ne plaisent pas » y est rangé), la liste regroupée.
- `src/articles/groupesArticles.js` : grouper, avec nombre et valeur. Aucune règle neuve : `facettes.js`, `annoncesComptes.js`, `valeurStockAffiche`.
- `src/natif/ecrans/AnnoncesCase.jsx` : le compte d'une rangée ou d'une case, la grille à trois colonnes.
- « En ligne », « Brouillons », « Toutes » restent dites par les pilules (un nombre ne s'écrit qu'une fois par écran, §7).
- Corrigé au passage : « Filtrer 1 » alors que rien n'était posé, dans l'espace d'un site quand le vendeur n'en a qu'un.

## Preuves
`scripts/audit-annonces-ensemble.cjs --prouve` · banc `scripts/bancs/annonces-ensemble.cjs` (base inventée `_base-neuf-comptes.cjs`).

## Retouches après relecture (31 déc., soir)
- Plusieurs sites mêlés : le logo du site revient, en petite plaque sur le coin de l'avatar de chaque compte (`MotCompte sites`), liste et grille ; aucun mot de plus. Dans l'espace d'un site (le cas courant depuis le 29 déc.), rien : il est déjà dit. Audit S1–S3, banc `PARTIES=sites`.
- Un long pseudo sortait de la carte sans « … » (une règle plus forte posait `flex: none`) : il se coupe.
- « Ne plaisent pas » en tête du Détail : une rangée de 46 px qui se touche.
