# 31 décembre 2026 · L'ordinateur porte le dessin du panneau de l'extension (`claude/v19-onglets`)

**Demandes de Julien** (31 déc.) : « l'application doit avoir sur l'ordinateur les mêmes designs d'onglets que sur l'extension car je les
trouve très beaux. Et pareil pour les boutons. En gros, l'application doit être l'extension, mais qui regroupe toutes les données et
beaucoup plus d'informations » ; puis : « ça doit ressembler plus à l'onglet Ma journée sur iPhone ; beaucoup plus visuel ; captiver
l'attention par la simplicité visuelle ; tout simplifié ; des boutons simples à comprendre, un design pas trop compliqué ».

## Une seule source : le panneau
- `scripts/fabriquer-dessin-panneau.cjs` LIT dans `vinted-sync-extension/vrm-badge.js` et `vrm-badge-css.js` les icônes des onglets et les
  mesures des rôles, et fabrique `src/natif/panneau/icones.js` et `src/natif/panneau/jetons.css`. On change le panneau, puis
  `--ecrire`. Jamais à la main (`audit-v19-onglets`, 17 mutations).
- `src/natif/panneau/panneau.css` pose ces mesures sur les rôles de l'app. Couche `vrm-panneau`, la première nommée (index.html) ; chargée
  par `refonte-large.css` seule, tout y est sous la règle de coque : **le téléphone ne la télécharge pas**.
- `src/natif/panneau/index.jsx` : icône d'un onglet, « Chercher ⌘K » en tête de la colonne, « Mis à jour … ⟳ » en haut à droite.

## Écarts mesurés (1440, sombre) et corrigés
| rôle | panneau | app avant |
|---|---|---|
| onglet de la colonne | 32 de haut, rayon 8, icône 20, texte 13,5/500 gris 154 | 32, rayon 7, icône 17, autres icônes (page, coche, maison, €) |
| « Chercher » | champ 40, rayon 8, en tête de la colonne | une loupe en haut à droite, absente de 6 écrans |
| barre du haut | 60, fixe, pastille du compte après le titre, heure et ⟳ | défilait avec la page ; « Comptes » à droite ; heure dans le tableau ou absente ; filet décalé de 8 px de la colonne |
| onglets d'une page | actif ET son nombre en couleur, 20 entre deux | actif blanc, nombre d'une autre taille |
| bouton plein | couleur de la barre, rayon 8 | blanc, noir ou couleur selon l'écran, rayon 12 |
| choix court (Jour · Semaine · Mois) | cadre à filets, choisi teinté | pastille grise pleine |
| interrupteur | 51 × 31 | 36 × 20 |

## Rien de perdu
La loupe du haut est cachée parce que « Chercher » est dans la colonne, dépliée et réduite (même recherche, ⌘K et « / » inchangés). La
cloche reste. Le rond « Rafraîchir » des tableaux est le même bouton, posé dans la barre du haut.

## Gardé, décision de Julien
Le mot-symbole VRM (1er et 20 déc.), le rangement de la colonne (26 déc.), « Créer une nouvelle annonce » en tête (23 déc.).

## Proposition A (« Fait tout mieux encore », 31 déc.) : l'iPhone en grand
- **Aujourd'hui** : le chiffre, LE geste à droite, la courbe sur toute la largeur, cinq cases, six photos. Mêmes données que l'iPhone.
- **Annonces** : le nombre en ligne et « Créer une annonce » (`src/natif/panneau/HerosListe.jsx`), les états en onglets, la grille de photos
  par défaut ; la liste est à un toucher et le choix est gardé.
- **Ventes** : le nombre à poster et « Imprimer », puis la liste nette.
- **Le compte** est sur chaque carte et chaque rangée dès que plusieurs comptes sont mêlés ; « Ranger par » compte, marque ou taille
  (`src/natif/panneau/ranger.jsx`, champs LUS seulement, jamais le titre ; pas lu ⇒ un paquet à part).
- Un nombre pas lu s'écrit « — » ; un compte dont le dressing n'est pas lu en entier ⇒ « au moins ».
- Rien en ligne avant que Julien ait vu les captures de la vraie app.
