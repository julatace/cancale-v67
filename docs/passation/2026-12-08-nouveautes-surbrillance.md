# 8 déc. — « Nouveau » : de petites îles en haut ; la toucher ouvre son écran, l'ajout est entouré

## ⚠️ Le soir, la décision qui prime (Julien, mot pour mot)
« Le pop-up, c'est vraiment de la grosse merde, ne le mettez pas. Je fais les petits pop-up tout simples qu'on a qui
arrivent en haut de l'écran, un peu comme les iPhones. C'est trop moche. »
- La FEUILLE « Nouveau » (`FeuilleNouveauApp`, 21 nov.) est **RETIRÉE et REFUSÉE** : ne jamais la remettre. La carte
  d'explication de la surbrillance (« Nouveau · titre · OK », « Pas visible ici ») est retirée avec elle.
- À la place : `IlesNouveauApp` (App.jsx) passe chaque nouveauté **à cible** dans **l'île** existante (`montrerIle`,
  src/natif/ile.js — la pilule du haut qui porte déjà tous les messages passagers ; aucun style inventé) : « Nouveau » +
  titre, icône étoile, une à la fois (la file de l'île), partie seule (`dureeIle` avec action, 5 s ; le temps s'arrête
  sous le doigt). La toucher (`ouvrir`) : « vu », demande de surbrillance, son écran. Mêmes règles d'une fois que la
  feuille (`vrm_nouveau_feuille`, `vrm_nouveautes_vues`, après le nuage lu, jamais devant une feuille ni un parcours).
- **Sans cible ⇒ aucune île** (la nouveauté reste dans Paramètres → Aide → Quoi de neuf). Les nouveautés à cible passent
  d'abord, 3 au plus (`feuilleNouveau(q.aVoir.filter(cible))`).
- Cible introuvable en 9 s ⇒ la demande s'efface sans rien poser (plus de carte).
- `kops-copieur` menait à une carte de Kops que rien ne rendait sans données : `KopsResume` montre désormais, sans rien
  de Kops lu, la seule rangée « Installer VRM Kops (copieur) » (`data-kops-petite`, la cible) — aucun chiffre inventé.
- L'anneau dans une carte qui ROGNE (rangée de Mes comptes, segments de Ventes) était coupé, puis couvert par le fond des
  enfants : il y est un calque `::after` par-dessus l'élément (`data-vrm-surbrillance-dedans`, rejugé à chaque passe),
  de spécificité haute (la v3 éteint le `::after` des segments).
- L'espace démo du propriétaire (src/natif/EspaceDemo.jsx) rejoue encore une feuille « Quoi de neuf » FICTIVE : pas
  touché (données de démo, aucune écriture) — à retirer aussi si Julien le veut.

## Preuves (le soir)
- Banc `scripts/bancs/nouveautes-surbrillance.cjs` réécrit (S0 aucune feuille, S1 une île en haut, S2–S7, S9 l'anneau se
  voit en PIXELS — avec/sans, décodage PNG sans dépendance ; la FILE F0–F2), joué sur une fusion LOCALE avec la v3
  (#1863, pas encore sur `main`) : **145 OK · 0 KO** (390/1512 × sombre/clair × Ventes, Messages › Favoris, Mes comptes ;
  la file ; `reducedMotion`).
  - **Rouge sur origin/main 7c9e5d007** (build de main, banc copié dedans) : S0 `{"feuille":1}` — la feuille s'ouvre —
    et S1 sans île, sur les trois nouveautés.
  - **Mutation** (build muté : l'île touchée ne demande plus la surbrillance) : rouge S3 (0/null/1), S5, S6, S9.
  - S9 a attrapé deux défauts que les styles calculés ne voyaient pas : la règle v3 en couche (`@layer vrm-v3`) éteint un
    `!important` sans couche (décalage remis à 0, `::after` éteint) ⇒ l'anneau est posé EN STYLE de l'élément ; dans une
    rangée qui rogne, son bouton (z-index 1) couvrait le contour ⇒ l'enfant couvrant le porte aussi.
  - Le banc range l'écriture de `main` (PATCH id=eq.main) que le harnais ignorait : S7 juge vraiment « rechargée, rien ne
    revient ».
- `audit-quoi-de-neuf` : la feuille n'existe plus, `IlesNouveauApp` passe par `montrerIle`, sans cible pas d'île, l'île
  demande la surbrillance ; `--prouve` : 3 nouvelles mutations rouges (île sans demande, île sans cible, la feuille
  revient). `ux-reglages` partie N jugée en îles.
- `audit-traduction` 50/0, `audit-icones`, `audit-coherence`, `audit-boutons` verts. Clés `uxr.surb.ici/absent/ok/fermer`
  retirées (5 langues) ; reste `uxr.surb.nouveau` (la petite ligne de l'île).

## Ce qui suit est le récit du matin (la feuille), gardé tel quel — la feuille et la carte n'existent plus.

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
