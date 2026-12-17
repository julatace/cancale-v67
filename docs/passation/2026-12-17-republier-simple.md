# Republier simple — 17 déc. 2026 (`claude/republier-simple-17dec`)

Julien (17 déc.) : « Regarde également la republication automatique, la republication à la main, parce que la
modification de la photo est pas top. Avec le filigrane, je trouve pas ça incroyable, et même l'accompagnement pour
republier est pas ouf… Fais comme les apps d'iPhone et même comme le style de VRM sur l'onglet Ma Journée, des choses
simples, sans trop de mots. » Puis : « tout doit être parfait, un design de niveau pro ».

## Ce qui n'allait pas (inventaire, origin/main, captures `republier-modes-*` du 15 déc.)

| étape | ce qu'on voyait | pourquoi c'est confus |
|---|---|---|
| Choix « Republier » | trois rangées de texte, sans l'article ; un long « Pourquoi ? » | on ne voit pas QUEL article on republie |
| En ligne → en ligne | la boîte générique « Republier supprime l'ancienne annonce. Tu confirmes ? », l'île « Reprise après rechargement » par-dessus | l'ordre (coffre → brouillon → suppression → en ligne) n'est montré nulle part ; la boîte ressemble à toutes les autres |
| Après l'envoi | un toast (« Brouillon demandé… ») puis plus rien | aucun suivi dans l'app : parti ? pris ? fait ? refusé ? |
| À la main · photos | une rangée de vignettes de retouche + un avant/après à glisser + « Réglages fins » repliés (5 curseurs) dans la feuille | trois outils empilés, petits, dans une feuille qui défile ; le filigrane n'est qu'une phrase |
| Bancs `republier-feuille`, `republier-main` | n'ouvrent plus que l'écran Annonces, captures « erreur » | périmés depuis le choix du 14 déc. |

## Ce qui est fait

1. **La feuille « Republier » en trois écrans, une décision chacun** (`src/agir/ChoixRepublier.jsx`, `data-rs-ecran`) :
   - **Choix** : en tête, l'article (photo 76 × 95 + plaque du N° + titre ; plusieurs : une pile de 4 photos et « N articles ») ;
     « À la main » dit « Photos prêtes, tu publies toi-même. » ; le reste inchangé (portes, raisons, dernier choix coché).
   - **Confirmer** (« En ligne → en ligne » seulement) : l'article, puis **l'ordre dessiné** en quatre ronds reliés
     (Coffre → Brouillon → Suppression → En ligne, la suppression en encre pleine), une phrase (« L'ancienne annonce sera
     supprimée. »), le détail sous « Pourquoi ? ». Un plein « Oui, republier », « Retour » ne lance rien. Remplace la boîte générique.
   - **Suivi** : un bilan (rond, « 0 sur 1 », barre, une phrase) et une rangée par article (photo, N°, état, heure).
     **« Fait » seulement quand la commande le dit** (`useSuiviCommande` relit `cmd_dist_*` : attente → pris → fait ;
     refusé + raison ; « à vérifier » si l'extension a pris sans finir ; expirée). « Fermer » ne renvoie rien.
   - `republierDansApp` (src/agir/porte.js) rend aussi `parArticle` (compte, id, commande) ; la feuille dépose par `envoyer`
     (Comptabilite.jsx), la porte est la même (`agirMaintenant`), « en ligne → brouillon » part toujours sur SON toucher.
2. **L'éditeur de photo comme Photos** (`src/republier/EditeurPhoto.jsx`, chargé au premier « Modifier ») :
   écran noir plein, « Annuler » · « Photo » · « OK » ; la photo dans son cadre 4:5 (maintenir = l'original) ;
   trois outils en bas — **Ajuster** (luminosité, contraste, saturation : un rond par outil, sa valeur dedans, une règle
   graduée, double-toucher = zéro), **Filtres** (les retouches modérées, chacune dessinée sur SA photo par
   `dessinerPhotoReglee`, CSS en repli), **Recadrer** (redresser, zoom ; grille des tiers pendant le geste).
   L'aperçu = `cssApercuPhoto` (zoom couvrant : aucun coin blanc) ; la fabrication des photos ne change pas (Lanczos, nettes).
   Dans la feuille « à la main », les trois outils empilés deviennent **une carte** : la couverture retouchée en grand,
   le nom de la retouche, « Filigrane invisible, toujours posé », et « Modifier ».
3. **Le filigrane** : une ligne avec un cadenas et un interrupteur **« Montrer le filigrane »** qui DESSINE sur l'aperçu ce
   que VRM relit (le N° répété). Il ne l'ajoute ni ne l'enlève : la marque reste toujours posée et invisible (identité,
   CLAUDE.md §5, #2127). Aucune fonction ne modifie les photos pour tromper la détection de doublons (§3).
4. Textes : lot `republierSimple` (fr/en/es/it/de), une ligne « Quoi de neuf » (`republier-simple`), « article » partout.

## Preuves

- Banc **`scripts/bancs/republier-simple.cjs`** (S1–S9 ; 390 tactile et 1512, clair et sombre) : tête de l'article,
  écran de confirmation avec l'ordre, rien avant SON « oui », une commande, suivi attente → pris → fait servis
  (jamais « Fait » avant), éditeur (un plein, 44 px, redresser 8° ⇒ échelle > 1,2, filigrane montré, « OK » garde).
  **Rouge sur origin/main** (même banc copié dans l'arbre de `main`, dist de `main` : 16 rouges, S1 à S7).
  **Mutation** : `etatSuiviRepub` qui rend « fait » avant la première relecture ⇒ S5 rouge (les états sont relevés toutes
  les 30 ms dès le toucher, premier rendu compris). Les quatre vues vertes, `republier-modes` vert.
- Finitions vues aux captures : éditeur qui débordait à droite (cadre 4:5 calculé sur la scène, `cqw/cqh`), « Annuler »
  illisible en clair (le jeton `--n-v3-encre` en `!important` de couche gagnait : redéfini dans `.vrm-ed`), « Réinitialiser »
  au milieu de la barre du haut (comme Photos), un filtre garde le cadrage déjà fait, barre de suivi teal à la prise.
- Bancs mis à jour : `republier-modes` (M5 ferme le suivi, M7 = `data-rs-confirmer-ok`).
- Audits mis à jour sur la nouvelle forme, même règle : `audit-republier-choix` (C3, C4 : « en ligne → en ligne » ne part
  que par `data-rs-confirmer-ok`, R2), `audit-republier-modes` (M8), `audit-agir-boutons` (porte, inventaire 12),
  `audit-repub-main-file` (C3 : filtres dessinés dans l'éditeur), `audit-republier-guide` (D7 : règles de l'éditeur).

## Retouches demandées après la revue (17 déc.)

- Filigrane : « Voir le filigrane », sous-ligne « Invisible sur la photo publiée » ; l'interrupteur n'est qu'un aperçu
  (la marque est toujours posée, invisible). Carte : « Filigrane invisible sur la photo publiée ».
- La grille des tiers n'apparaît plus que sur Recadrer (S7 le vérifie sur Filtres).
- « Enregistrer à nouveau » ⇒ « Réenregistrer les photos » (il remet les photos réglées dans la galerie ; ce n'est pas
  « Suivant », qui passe à l'étape d'après).
- « Modifier » sur la carte : la forme `.sb-touche` (fond un cran plus marqué que la carte, 44 px). Le fond « teinte »
  vient d'une couche `!important` (vrm-v3) : le jeton `--n-v3-surface-2` est redéfini sur le bouton.
- Bancs : `republier-main-file` (filtres et avant/après dans l'éditeur) et `republier-retouche` (glisser la règle,
  maintenir pour comparer, préparation relancée après « OK ») réécrits sur l'éditeur, verts. Retirés, périmés (ils
  ouvraient l'ancien atelier de curseurs et étaient déjà rouges sur `main`) : `republier-feuille` (remplacé par
  `republier-simple` pour la carte et l'éditeur, `republier-main-parcours` et `republier-main-galerie` pour les étapes et
  la galerie, `republier-priorite` pour l'annonce masquée), `republier-main` (remplacé par `republier-simple`,
  `republier-main-file` pour la série et `republier-kit` pour le texte copié), `republier-guide` (remplacé par
  `republier-main-parcours`, `republier-main-galerie` et `republier-simple` ; l'audit `audit-republier-guide` reste).

## Ce qui reste / pas fait exprès

- **L'atelier automatique de l'extension** (panneau `vrm-ui.js`, options « comme Vintex ») n'est pas redessiné : l'extension
  n'est pas touchée (#2127 et #2139 la portent, versions 5.677/5.678). La feuille de l'app suit, l'atelier reste le même.
- **#2133** (`claude/republier-galerie-16dec`) est fusionnée dans cette branche (galerie, suivi de la main) ; **#2127**
  (filigrane v3, extension) ne l'est pas : ses retouches de `Republier.jsx` touchent d'autres lignes.
- `ChoixRetouche` et `CurseursPresentation` (Republier.jsx) ne sont plus rendus ; gardés le temps que #2127 fusionne
  (audits `audit-photos-vinted`, `audit-republier-choix` les lisent encore). À retirer ensuite.
- Prix et titre (« à la main ») restent sous leur repli actuel.
- `republier-main-parcours` P6 (annonce reconnue par SA marque) est rouge, **le même rouge sur origin/main** (arbre de
  `main`, dist de `main`) : pas lié à ce lot.
- WebKit absent de ce conteneur : `republier-main-galerie` (WebKit par défaut) n'a pas pu tourner ici ; la CI le joue.
