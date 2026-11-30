# 30 nov. 2026 — Les annonces Vestiaire redessinées (lot `vestiaire-design`, branche `claude/vestiaire-design`)

## La demande (Julien, mot pour mot)

> « le design notamment aussi des annonces Vestiaire Collective qui sont pas très belles. Je veux que tu améliores ça. »

## Où vivent les annonces Vestiaire (mesuré avant de toucher)

- **Annonces** (l'onglet) est la liste de TOUS les sites depuis le 19 nov. (`src/ecrans/AnnoncesEgalite.jsx` →
  `src/natif/ecrans/Annonces.jsx`, rangées `CarteAnnonce` de `AnnoncesCartes.jsx`). Une annonce Vestiaire y a déjà la
  rangée commune (photo, étiquette N°, état de modération par `bandeauDe` : « En attente de validation », « À corriger »,
  « Refusée par Vestiaire »). **Pas touché** : c'est le dessin commun à tous les sites, le plus récent de l'app.
- **« ⋯ › Tout l'écran Vestiaire »** (la liste filtrée sur Vestiaire) ouvre l'écran propre au site
  (`src/ecrans/Vestiaire.jsx`, `AnnoncesVestiaire`, rendu par `rendreVestiaire('annonces')` d'App.jsx) : c'est LUI qui
  était laid (captures « avant ») — vignette de 44 px, la plaque N° collée devant le titre qui passait sur deux lignes,
  l'état en gris coupé (« En attente d… »), « Corriger sur Vestiaire » en vert vif, « 0 favori », « N°48 N°48 » pour une
  annonce sans titre, la clé Photoroom posée seule sous la liste.

## Ce qui change (présentation seulement)

`src/ecrans/Vestiaire.jsx` (`AnnoncesVestiaire`) — chaque annonce est une **carte** (`li.vrm-vcx`) :

1. **La photo d'abord** : 56 px (60 à l'ordinateur), ENTIÈRE sur blanc (`object-fit: contain`, la règle du 2 nov. :
   « c'est beaucoup zoomé sur le produit »), coins de vignette ; vendue / retirée : la photo s'efface un peu.
2. **Titre** sur une ligne (coupé proprement, le titre entier en `title`), **prix** à droite (chiffres alignés). Sans titre
   lu : « Annonce sans titre lu » (plus « N°48 N°48 »). Prix pas lu : « — » avec sa raison (`title` : « Prix pas lu sur
   Vestiaire »), jamais 0.
3. **2e ligne** : la **plaque** du N° (le composant natif `Plaque`, la même que partout), sinon « N° en attente » (jamais
   un N° deviné) ; puis l'**état en étiquette** pilule, un mot court (`vcx.etat.*`), le libellé long et le mot LU chez
   Vestiaire dans `title`. Tons par la règle : vert = en ligne ; encre + gras = « À corriger » (le seul état qui demande un
   geste, `vcModerationGeste`) et un liseré d'encre à gauche de la carte ; gris = en validation, refusée, à confirmer,
   état pas dit, autre ; contour seul = vendue. Ni rouge (réservé au doublon de N°) ni orange.
4. **3e ligne, seulement s'il y a quelque chose à dire** : ce que Vestiaire a lu — « Boostée · 12 favoris · depuis 9 j »
   (« depuis au moins 20 j » quand la date n'est que celle de la 1re lecture par VRM, la phrase entière en `title`) ;
   « 0 favori » ne s'écrit plus. **Refusée** : « il y a 1 j · motif pas dit par Vestiaire » (`data-vcx-raison="pas-dit"`) —
   l'extension ne lit AUCUN motif de refus (mesuré : `vc-inject.js` ne range que le mot d'état et les compteurs) : rien
   n'est inventé. À confirmer : depuis quand elle n'est plus vue.
5. **UN geste au plus**, à droite sous le prix, 44 px au doigt : « Corriger ↗ » (vers « Mes articles » de Vestiaire)
   passe avant « Relier à Vinted » ; « Relier » / « Délier » gardent leur `data-vc-relier` / `data-vc-delier`, leur geste
   et leur place dans la fiche (`DansFiche`) — quand « Corriger » occupe la rangée, « Relier » reste joignable dans la fiche.
6. **Ordinateur** : une grille de cartes (`auto-fill, minmax(340px, 1fr)`, 3 colonnes à 1512) ; les en-têtes de compte
   (`ListeParCompte`) prennent toute la largeur.
7. **« Chez Vestiaire »** (les compteurs de modération) : une carte calme, les nombres en étiquettes (encre pour « en
   attente de photos », le geste) ; l'âge de la lecture n'est plus en `--n-encre-3` (jamais du texte, NATIF §1).
8. **« Outils Vestiaire »** (App.jsx, `rendreVestiaire`) : ta clé Photoroom et le dernier passage de l'extension dans UN
   groupe titré, toujours sur l'écran Vestiaire (décision du 17 oct. : pas dans les Paramètres ; `detourage-reglage`).

CSS : `src/plateformes/plateformes.css` (fichier existant de ces écrans), classes `.vrm-vcx-*` hors de l'empilement
`.vrm-pf-rangees` / `.vrm-ui-ligne*` du studio (qui ne les vise donc plus), jetons natifs seulement (`--n-*`), aucun
`:has()`, mouvement : appui 80 ms, réduit ⇒ rien. Textes : `vcx.*` dans `src/i18n/langues/*/annulees.js` (5 langues).

Rien ne change dans les données ni les règles : mêmes lectures (`vc_listings`, `vc_ventes`, `vc_prix_recette`), même
`etatAnnonceVc`, même N° par identité (`numVcAnnonce`), mêmes `data-vc-annonce*`, même flou par compte, même fiche au
toucher (`attrsFicheLigne`, `clicAvantSite`).

## Preuves

- **Banc neuf `scripts/bancs/vestiaire-design.cjs`** — la vraie app, 390 tactile et 1512, clair et sombre, huit annonces
  INVENTÉES (en ligne boostée, en ligne à titre très long et prix à 4 chiffres, à corriger, refusée, en validation, vendue
  par une vente lue, plus vue depuis 3 j, sans titre ni prix) ouvertes par le chemin de Julien (Annonces › ⋯ › Tout l'écran
  Vestiaire) : D1 photo d'abord ≥ 56 px, entière · D2 état en étiquette et son ton par la règle, ni rouge ni orange ·
  D3 plaque N° par identité, « N° en attente » sinon · D4 « — » avec raison, « motif pas dit » · D5 un geste au plus, 44 px,
  dans la rangée, « Corriger » vers Vestiaire · D6 aucun débordement, prix entier, titre coupé sans toucher le prix,
  contraste ≥ 4,5:1 · D7 clé Photoroom dans « Outils Vestiaire » · D8 aucune erreur.
  **Code d'avant** (le build d'origin/main) : rouge (44 rouges sur 84) ; après : vert.
- `scripts/bancs/annonces-tete.cjs` : la limite de hauteur d'une rangée Vestiaire qui porte « Relier » passe de 76 à 88 px
  pour la carte `.vrm-vcx` (3e ligne courte) ; les autres règles (dans la rangée, 44 px, une ligne, pas sous la photo) restent.
- Captures regardées : `docs/design/avant-apres/vestiaire-{avant,apres}-{390,1512}-{clair,sombre}.png` et
  `vestiaire-outils-{avant,apres}-390-clair.png`.
- Audits verts : voir le corps de la PR.

## Limites

- La rangée commune d'Annonces (tous sites) n'est pas changée ici.
- Le motif d'un refus n'est pas lu par l'extension : l'écran dit « motif pas dit par Vestiaire ». Le lire demanderait de
  mesurer la vraie réponse de Vestiaire chez lui (aucune annonce refusée vue en base au 22 nov.).

## Geste de Julien

Aucun.
