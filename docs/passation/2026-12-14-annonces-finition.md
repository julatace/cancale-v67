# 14 déc. 2026 — Annonces : la barre du bas et la finition (branche `claude/annonces-finition-barre`)

## La demande
Capture iPhone de Julien (Annonces, sombre) : « Ici ça peut être amélioré le design et pareil pas de barre en bas pour
les onglets ». Puis, transmis par le coordinateur : « laisse bien les logos… tu laisses tout ça. Mais c'est plus ces choses
inutiles, tu les enlèves. Ou alors tu simplifies, mais vraiment visuellement pour que ce soit clair, net, précis. Parce que
ça fait un peu brouillon. »

## 1. Pourquoi la barre du bas manquait
`BottomBar` (src/App.jsx) cache la barre (`hidden`) dès qu'un champ à clavier a le focus (`kbOpen`, 19 oct. : sinon iOS la
pose au-dessus du clavier). Sur sa capture, le champ « N°, modèle, taille » a le focus (le double contour) **sans clavier** :
clavier baissé d'un glissement, app revenue du fond, ou focus RENDU au champ par une page poussée qui se ferme
(`PagePoussee` remet le focus sur l'élément d'avant). Le focus restait, la barre restait cachée — plus aucun onglet.
Le banc à 390 px sans focus voyait la barre partout : ce n'était pas une condition d'écran, c'était le focus.

**Correction** : la barre ne se cache que si le clavier est vraiment là — un champ à clavier a le focus ET
`visualViewport.height` a perdu plus de 120 px sur la hauteur sans clavier (relevée quand aucun champ n'a le focus ;
remise à zéro à la rotation). Clavier baissé avec le focus gardé ⇒ la barre revient. Sans `visualViewport` : la règle
d'avant.

## 2. La finition d'Annonces (style v4 existant, `src/natif/v4-annonces.css`, aucun nouveau jeton)
- **Pilules** : « En ligne », « Brouillons », « Toutes » portent chacune leur nombre (`compterArticles` compte maintenant
  « toutes », la même règle que la liste). Un nombre n'est SU que sur une liste lue : non vide, ou vide depuis 4 s
  (`zeroSur`) — jamais un « 0 » pendant le chargement (le banc onglets-v3 l'a montré : « Toutes 0 » 1 s avant la vraie
  liste). La case du nombre fait 2 chiffres (avant 3, vide sur « Brouillons » ⇒ la pilule démesurée) ; pendant la lecture
  elle tient le nombre de chiffres vu la dernière fois sur cet appareil (`vrm_annonces_pilules_ch`, commodité d'affichage)
  pour que rien ne bouge à l'arrivée du nombre.
- **Rangée** (76 px gardés) : grille de deux lignes — titre sur 2 lignes au plus (« Adidas Handball Spezial… » se lit),
  prix sur la ligne du titre, cœur sur la ligne d'infos ; prix et cœur au même bord droit.
- **Moins de bruit** (sa 2e remarque) : le site est SON logo (nom au lecteur d'écran) au lieu du mot « Vinted » ; le cœur
  ne se montre que s'il y a des favoris (« ♡ 0 » sur chaque rangée était du bruit). N°, photo, logos, nombres gardés.
- **Espacements** : titre → champ 24, champ → pilules 16, pilules → « Récentes » 24 (avant 28 · 22 · 32).
- Le double contour du champ au focus n'est PAS traité ici (autre branche, `claude/champ-recherche-un-contour`) ;
  la rangée des sites cliquable non plus (`claude/onglets-sites-partout`).

## 3. Preuve
`scripts/bancs/annonces-finition.cjs` (vrai `dist/`, base inventée, 390 tactile, sombre et clair) : B1 barre sur
Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages, Stock ; B2 champ pris sans clavier ⇒ barre là ; B3 clavier
simulé (`visualViewport` −320) ⇒ cachée, clavier baissé ⇒ revenue ; P1/P2 pilules ; L1/L2 rangées.
Sur `origin/main` : **18 rouges** (B2, B3 retour, P1, P2, L1, L2). Sur la branche : vert.
Captures : `annonces-390-sombre.png`, `annonces-390-clair.png`, `-focus`, `annonces-1512-*` (non versionnées).

## Geste de Julien
Aucun.

## 4. Audit visuel du 14 déc. (ordinateur) — #15 et #16
- **#15 la plaque N° du tableau** (« [N° 366 ») : `src/natif/finitions.css` posait sur chaque plaque hors Ma journée / Stock un
  trait d'encre de 3 px à gauche (`box-shadow: inset 3px 0 0`), qui dans des coins de 4 px se lisait comme un crochet blanc,
  un bord cassé (Annonces, Ventes). Retiré : la plaque garde son fond, sans le trait.
- **#16 « En attente de publication »** : le dossier s'ouvrait toujours en feuille « pleine » (760 px à l'ordinateur), même vide.
  Vide ⇒ la feuille prend la hauteur de son contenu (333 px : le vide + « Nouvel article ») ; pleine dès qu'il y a une fiche
  (`src/enAttente/EnAttente.jsx`, `data-ea-vide`). La puce « Affiché avec · Filtre : Republier » restée après `?tab=republier` :
  ce filtre d'avant (`annonces-tri` = « republier ») n'est appliqué par aucun écran natif d'Annonces — le bandeau disait un filtre
  que la liste ne faisait pas. L'écran le remet au tri par défaut (`estFiltreAnnoncesAvant`, src/repriseSynchro.js). Le banc n'a
  pas su reproduire la puce par ce chemin (rapporté, pas jugé).
- Banc : O1 (plaque sans trait) et O2 (dossier vide ≤ 420 px) ajoutés à `annonces-finition.cjs` — rouges sur origin/main
  (« inset 3px », 760 px), verts ici.

## 5. Retours de la CI
- **accessibilite E1** (Annonces 390 sombre) : le nombre d'une pilule non choisie était au gris faible (2,7:1). Il passe au gris
  des infos `--n-v3-gris` (5,5:1 la nuit, 5,3:1 le jour).
- **nouveau-vendeur** (« aucune ligne qui commence par « · » — · 42 ») : le titre passant sur 2 lignes, « Modèle · 42 » se
  coupait avant « · 42 ». La taille reste collée au modèle (espaces insécables autour du dernier « · », `AnnoncesCartes.jsx`).
