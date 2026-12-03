# Minimal partout — 3 déc. 2026

Julien : « Tu fais quelque chose de simple, de minimaliste, de beau. Tu dois refaire toute l'application bien. Tout le design
doit être minimaliste. Les couleurs sont bien. » (et, sur Argent : trop de « Voir » à contour, des pastilles « À faire /
À vérifier » sur chaque carte, des bandes vides, des libellés serrés).

## Ce qui a été fait

Une passe sur la couche **partagée** seulement, pour que chaque écran se calme d'un coup, sans toucher au JSX des écrans
(d'autres chantiers tournent en même temps sur Argent, Stock, Photos, Messages, icônes). Aucun texte, aucun comportement,
aucune couleur changés.

Un seul fichier : `src/natif/minimal-partout.css` (importé dans `src/App.jsx` juste après `minimaliste.css`).

| avant | après | pourquoi |
|---|---|---|
| carte = fond + filet `--n-bord` (+ ombre la nuit) | le ton seul (`.n-groupe-carte`, `.sb-tuile`, `.vrm-a-venir`, `.vrm-set-liste`…) | une carte se distingue de la page par sa surface ; pas de double trait |
| bouton secondaire `.n-bouton` : aplat carte + contour 1 px | aplat très doux (`--n-bouton-doux`), sans contour ; dans une carte ou une rangée : bouton TEXTE | les « Voir », « Relier un achat », « Compte ▾ » ne se dessinent plus, ils se lisent |
| étiquette `.n-tt-etiquette` : pilule pastel + filet | un mot (12/500, gris ; vert pour « en ligne », encre grasse pour un geste) | « À expédier », « En ligne » sur chaque ligne d'un tableau |
| N° : plaque blanche à filet, étiquette à œillet blanc vif la nuit | ton `--n-carte-2`, sans filet ni ombre (le doublon garde son rouge) | la tache la plus forte de chaque liste |
| segmenté : rail à contour + choix à contour | rail sans contour ; le choix garde sa limite ≥ 3:1 | WCAG 1.4.11 (décision du 28 nov.) gardée |
| barre d'onglets : icône active sur aplat vert | encre + graisse, sans aplat ; « + » plat à l'encre, sans dégradé ni ombre | vert rare |
| barre latérale : aplat vert + diode | surface `--n-carte-2` + graisse ; « Nouveau » plat | état actif calme |
| ordinateur : 52 à 80 px vides au-dessus du titre (barre de la coque qui ne porte que loupe + cloche ; barre de page vide) | la barre de la coque ne prend plus de hauteur, ses ronds flottent à droite sur la ligne du titre ; la barre d'une page native garde 36 px | titre à 52 px du haut au lieu de 104–120 (Argent, Stock, Paramètres), 70 au lieu de 85 (Annonces, Ventes) |
| appui : `filter: brightness` | `scale(.97)`, 160 ms, `cubic-bezier(0.23, 1, 0.32, 1)` ; rien sous `prefers-reduced-motion` | retour au toucher |

Couches : composants natifs dans `vrm-natif` (préfixe `:root`, passe devant natif.css quel que soit l'ordre des paquets) ;
classes d'avant dans `vrm-vintex` (première couche nommée : ses `!important` gagnent). Tout est `!important` dans
`vrm-vintex` (une déclaration normale dans la première couche perd contre tout — piège rencontré sur la place des ronds).

Le `:has()` de la barre flottante est un `:has()` SUJET (`audit-has-non-sujet` : 18, plafond 18, inchangé).

## Aucun dessin de chaussure (même jour)

Julien : ses clients vendent des vêtements et tout le reste — plus aucune chaussure dessinée, même pour Sneakers.

- `src/composants/Illustration.jsx` : le dessin `basket` est retiré ; un nom inconnu (ou « basket ») donne l'étiquette.
- Ma journée, « rien à faire » (`src/ecrans/Comptabilite.jsx`) : une coche discrète (`Icon check`, rond `--n-carte-2`) à la place du dessin.
- `src/StockExplication.jsx` : l'étiquette pour tous (le libellé « Air Max 90 » reste un texte réservé à Sneakers, inchangé).
- `src/FichePaire.jsx` : la silhouette de basket (définie, plus rendue) est supprimée, avec sa règle CSS.
- `src/GuideDemarrage.jsx` : la petite chaussure de la vignette « vente » devient un cadre photo (montagne).
- `audit-vendeur-generaliste` S4/S5 durcis : aucune basket dans les dessins ni dans un appel (rouge si on remet `basket:`).
- Restent hors périmètre : les photos inventées des bancs (des baskets dessinées servies par le banc, jamais dans l'app) ;
  les icônes (`ICON_PATHS`, chantier `claude/icones-minimales`).

## Ce qui reste exprès

- La limite ≥ 3:1 des CHAMPS (recherche) et du choix d'un segmenté (WCAG 1.4.11, décision du 28 nov.).
- L'ombre des feuilles et des menus flottants (NATIF §1).
- Le rouge du doublon de N° (`.n-plaque[data-n-doublon]`, `.sb-plaque.is-double` exclus de la passe).

## Preuve

Planches avant | après (390 tactile ×2 et 1512, sombre, base inventée `_base-volume`, aucune donnée réelle), une par écran :
Aujourd'hui, Annonces, Ventes, Achats, Argent, Stock, Messages, Notifications, E-mails, Paramètres, Favoris (rangées hors
dépôt, dossier scratch de la session). Les écarts de chiffres entre deux captures (« — » au lieu d'un montant, compteurs)
sont l'instant de capture (lectures pas encore revenues), pas la passe : elle ne touche aucun calcul.

Relevé des décorations par écran (sonde : contours, ombres, pilules) avant / après : cartes à filet, boutons à contour,
étiquettes en pilule et plaques à filet disparaissent des écrans communs.

## Écrans qui demandent encore une passe écran par écran

Leur style est écrit en dur contre le système (non touchés ici, ils ont leur chantier ou leurs feuilles) :

- **Aujourd'hui (téléphone)** : une bande vide d'environ 90 px entre « 1 chose à régler » et le bonjour ; les tuiles `sj-*`
  (studio-journee.css) gardent leurs propres rayons.
- **Argent** (chantier `claude/argent-clair`) : les étiquettes `.n-ar-etiq` « À faire / À vérifier », la carte « 6 derniers
  mois » à grand padding.
- **Stock** (chantier `claude/stock-juste`) : la carte « Comment marche le Stock » garde son contour (`.vrm-ms-*`).
- **Messages** (chantier `claude/messages-beaux`) : le bandeau « Favoris en cours de lecture », le sélecteur de compte en bloc.
- **Achats** : la barre d'outils (« Choisir une action ▾ », « Compte ▾ », « Trier ▾ », « Filtres ▾ ») en quatre gros
  boutons sur deux lignes au téléphone (`AchatsTableau`, `achats-colis.css`).
- **Notifications** (feuille) : le titre « Notifications » écrit deux fois (barre de la feuille + grand titre) à l'ordinateur.
- **Annonces (ordinateur)** : la ligne « Tous les comptes » + « Mis à jour » au-dessus de la barre d'outils (deux lignes
  pour un seul sélecteur).

## En attente d'une décision (3 déc., soir)

Une autre direction pour toute l'app (« Île dynamique » : surfaces noires en pilule, grands rayons, ressort, vignettes
rondes, vert seulement pour l'argent gagné) est maquettée pour que Julien la valide. Tant qu'il n'a pas tranché, cette PR
n'ajoute plus rien aux surfaces, aux cartes ni à la barre d'onglets. Ce qui en touche déjà (cartes au ton, barre d'onglets
et barre latérale calmées) reste à décider avec la maquette. Ce qui ne dépend pas du style (aucun dessin de chaussure,
bande vide du haut retirée à l'ordinateur) peut être pris seul : le retrait des chaussures tient dans un seul commit.

## Geste de Julien

Aucun.
