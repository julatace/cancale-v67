# 8 déc. — « Nouveau » : la ligne touchée ouvre son écran, ce qui a été ajouté est entouré

## La demande (Julien, mot pour mot)
« quand on arrive sur VRM, le pop-up qui informe ce qui a été ajouté depuis la dernière fois que VRM a été allumé : je
veux que quand on clique sur le pop-up ça nous redirige, peu importe de quoi il parle, sur l'info qu'il dit ; je veux que
ce qui a été ajouté soit entouré en surbrillance ».

## Quel pop-up (mesuré avant de coder)
- Le SEUL pop-up qui s'ouvre de lui-même à l'arrivée sur VRM est la feuille **« Nouveau »** (`FeuilleNouveauApp`, App.jsx,
  21 nov.) : les nouveautés de VRM (src/nouveautes.js) arrivées depuis sa dernière ouverture, 3 lignes au plus.
- La feuille « Depuis ta dernière visite » (ventes, messages captés : `src/capteNotif/FeuilleArrivee.jsx`) a été **retirée
  le 4 déc. sur sa demande** (« J'avais demandé d'arrêter les pop-up de merde comme ça », banc `sans-feuille-seule`) : elle
  ne s'affiche plus, le marqueur avance en silence. **Ne pas la remettre** pour ce chantier.
- L'état `vintedNotif` (« bandeau nouveautés depuis la dernière ouverture », App.jsx) est posé mais **rendu nulle part**.
- Donc « ce qui a été ajouté » = la nouveauté de VRM ; « l'info qu'il dit » = l'élément ajouté, sur son écran.

## Ce qui est fait
- `src/surbrillanceNouveaute.js` (règle pure + petite file) : `demanderSurbrillance(n)` pose UNE demande
  `{ id, tab, cible, titre, phrase }` ; `cibleSure` n'accepte que des sélecteurs d'ATTRIBUTS `[data-…]` (classe, balise,
  `title`, texte, `:has`, descendant refusés) — l'élément est désigné par SON identité, jamais par un titre (§5).
- `src/SurbrillanceNouveaute.jsx`, monté par la coque à côté de la feuille avec l'écran ouvert : sur l'écran de la demande
  (son `tab`, ou l'écran où la coque l'a menée : `favoris` ⇒ Messages), cherche la cible jusqu'à 9 s (écrans à la
  demande), pose `data-vrm-surbrillance="<id>"` sur CHAQUE élément visible (plusieurs ⇒ tous, défilement jusqu'au premier,
  `block: center`, sans animation si `prefers-reduced-motion`), et publie `data-vrm-surbrillance-etat` /
  `data-vrm-surbrillance-n` (le nombre entouré) ;
  - pas de cible ⇒ une carte « Nouveau · titre · phrase » entourée en haut de l'écran ; cible introuvable (rien à montrer,
    données pas lues) ⇒ la même carte + « Pas visible ici pour l'instant. » — jamais un écran muet ; « OK » la ferme ;
  - un toucher sur l'élément entouré, « OK », ou un autre écran ⇒ tout s'efface ; la nouveauté est « vue » (`marquerVues`)
    au toucher de la ligne : elle n'est plus jamais entourée.
- Branché : la ligne de « Nouveau » ET « Voir » de Paramètres → Aide → Quoi de neuf (`QuoiDeNeufParametres`).
- Style (`src/quoi-de-neuf.css`) : anneau ARDOISE 2 px (#3D4B5B clair, #C9D6E3 sombre) + halo doux, deux battements au
  plus ; ni orange ni rouge ; l'anneau ne touche ni la position ni la mise en page (une 1re version posait
  `position: relative` et déplaçait la carte fixe : vu au banc, retiré).
- `src/nouveautes.js` : champ facultatif `cible` documenté ; posé sur `favoris-modeles` (`[data-fpm-ouvrir]`),
  `kops-copieur` (`[data-kops-resume]`), `ventes-envoyer-juste` (les segments « À envoyer » et « Envoyés ») ; ligne
  `nouveautes-surbrillance` ajoutée (sans cible : la carte).
- Textes : `uxr.surb.*` dans les 5 langues (`src/i18n/langues/*/uxReglages.js`).

## Preuves
- `scripts/audit-quoi-de-neuf.cjs` : chaque `cible` est sûre ET chacun de ses attributs est posé dans `src/` ; la ligne
  demande la surbrillance avant d'ouvrir l'écran ; la coque monte le composant. `--prouve` : 4 nouvelles mutations
  rouges (cible par titre, cible jamais posée, ligne sans demande, composant pas monté). (4 mutations anciennes du
  fichier sont « introuvables » sur origin/main aussi : textes qui ont changé depuis, pas ce lot.)
- Banc `scripts/bancs/nouveautes-surbrillance.cjs` (README des bancs), joué sur une fusion LOCALE avec la v3
  (`claude/onglets-contour-actif`, #1863) : **129 OK · 0 KO** sur 390/1512 × sombre/clair × 4 lignes (cible à 2 éléments :
  Ventes « À envoyer »/« En route » ; à 1 élément : Messages › Favoris « Messages » ; cible absente : Mes comptes, carte
  « Pas visible ici » ; sans cible : carte sur Aujourd'hui), + `reducedMotion` (17 OK).
  - **Rouge sur origin/main 7c9e5d007** (`git archive`, banc copié dedans, build de main) : 12 KO (aucune surbrillance,
    aucune carte, l'id du lot absent).
  - **Mutation** (build muté : un élément de moins entouré, `l.slice(0, l.length - 1)`) : rouge
    `S3 entourés = publiés = éléments de la cible (1/1/2)`.
  - ⚠️ Le harnais `_ux-harnais.cjs` n'applique pas les PATCH de `main` (corps sans `id`) : une page rechargée relit
    l'ancien `main` et la feuille « Nouveau » peut y revenir — c'est le harnais, pas l'app ; S7 juge donc « vu » rangé
    (localStorage, la valeur que `save` envoie) et aucune surbrillance revenue.

## Ce qui n'est pas fait
- Les ~400 nouveautés plus anciennes n'ont pas de `cible` : leur ligne ouvre l'écran et montre la carte entourée (la
  nouveauté elle-même). Une nouvelle ligne de `nouveautes.js` devrait porter sa `cible` (attribut `data-*` de l'élément
  ajouté).
- La carte « Pas visible ici » n'a pas de bouton « retirer le filtre » : une nouveauté de VRM ne sait pas quel filtre
  la cache (les écrans n'exposent pas leurs filtres de façon commune).
