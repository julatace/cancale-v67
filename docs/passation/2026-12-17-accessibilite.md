# 17 déc. — Accessibilité : corriger l'audit du 17 déc. (branche `claude/accessibilite-17dec`)

Rapport d'origine : `docs/audits/2026-12-17-accessibilite.md` sur la branche `claude/audit-accessibilite-17dec` (17 constats, A-1 à A-17).
Captures de ce lot (données inventées) : `docs/audits/captures-accessibilite-17dec/`.

## D'abord : revérifier sur le DOM que voit le vendeur

Tous les bancs ont tourné avec **`BANC_DESIGN_V2=defaut`**. Sans lui, `scripts/bancs/_garde-reseau.cjs` rend le DOM d'avant le
17 nov. (`vrm_banc_dom_ancien`), qu'aucun vendeur ne voit. Builds jugés : origin/main `e5c80b40` (« avant ») et la branche (« après »).

| constat | sur le DOM actuel | suite |
|---|---|---|
| A-1 connexion, limite des champs | **tient** : 1,00:1 sombre, 1,15:1 clair (constats F13) | corrigé |
| A-2 Leboncoin au clavier | **tient** : aucun arrêt de Tab sur une annonce | corrigé |
| A-3 Vestiaire au clavier | **tient** : le seul arrêt (« Relier à Vinted ») ouvre une autre feuille | corrigé |
| A-4 `--n-v3-faible` sombre | **tient** : #5C5C63, 2,70:1 carte / 2,96:1 page (F14 neuf) | corrigé |
| A-5 interrupteur « non » | tient (F3 1,48 / 1,25:1) | **sauté** : PR #2150 (`src/natif/Interrupteur.jsx`) |
| A-6 Extension | **tient** : axe `aria-prohibited-attr` serious ×6 (Extension ajoutée à `_a11y.cjs`) | corrigé |
| A-7 espace eBay | — | sauté : en cours ailleurs (accompagnement) |
| A-8 interrupteur « pas su » | plausible (seul usage : `reg.rodage`, toujours booléen) | garde posée |
| A-9 icônes pâles | factures : **artefact** — l'icône « ⋯ » est à l'encre pleine (#16181D, ~17:1) ; le 1,44:1 vient de l'échantillonnage de trois points fins. « Comptes : Tous » : filtres en cours ailleurs. Photo « Sans titre » : pas traité | écarté / sauté |
| A-10 rétrospective | tient (lecture du code) | corrigé |
| A-11 petits gris et verts | vert d'Argent **tient** (3,9:1) ; « Tout va bien ? » **pas reproduit au repos** (#555, opacité 1 : le 2,3:1 est une image prise pendant le chargement) ; E-mails / Messages : non retouchés | vert corrigé |
| A-12 bancs qui ne trouvent plus | **tient** : constats F2 et F4 (`null`), feuilles « Imprimante et bordereaux », lisible-partout 18 états à 390. **F12 passe déjà** sous `defaut` (artefact de l'ancien DOM) ; « Republier » des feuilles : en cours ailleurs | réparé |
| A-13 Stock 3D | plausible, non rendu | pas traité |
| A-14 sous la barre du bas | **artefact** : le conteneur qui défile (`.vrm-main`) s'arrête à 790 px, pile au bord de la barre (790 px) ; tout en bas, rien n'est dessous (Argent, E-mails). lisible-partout compte un texte rogné par le conteneur comme « sous la barre » | écarté |
| A-15 « Contenu pas encore lu » rogné | tient (1512) | corrigé |
| A-16 anneau de la recherche des Paramètres | **pas un défaut** : au clavier, la pilule porte un anneau 2 px #F5F5F7 | écarté |
| A-17 noms d'interrupteurs | « …par e-mail : activé » tient | corrigé (Réglages) ; filtres et Statistiques en cours ailleurs ; ventes manuelles pas traitées |

## Ce qui change

- **A-1** `src/design/studio-reste.css` : la règle du filet perdait contre « champs de saisie : creux » (`:259`, même couche, même
  poids, plus loin). `html` + une classe de plus ; couleur `--cx-limite` (#8A8A8A clair 3,45:1, #6E6E76 sombre 3,54:1).
- **A-2/A-3** `src/AnnoncesLeboncoin.jsx`, `src/ecrans/Vestiaire.jsx` : le titre de la rangée est un `<button class="vrm-pf-titre-ouvrir"
  data-fiche-ligne-ouvre>` — Entrée ouvre LA fiche par le même chemin que le toucher (`src/ficheLigne.js`, `toucheLeCorps`). Allure du
  titre gardée, zone de toucher 44 px (`::after`), titre Vestiaire toujours sur 2 lignes (3 à l'ordinateur) — `src/plateformes/plateformes.css`.
- **A-4** `src/natif/v3.css` sombre : `--n-v3-faible` #86868D (4,95:1 carte, 5,44:1 page), `--n-v3-gt` #6E6E76 (3,54:1) ;
  `src/natif/v4-ordinateur.css` et `src/declare/declare.css` : `--n-bord-controle` sombre #6E6E76. Gris, sobres, aucune couleur neuve.
- **F2** (révélé par la réparation du banc) : la pilule `.n-recherche` du v4 n'avait aucune limite (1,1:1). Filet `--n-v3-gt`
  (`src/natif/v4.css`, `v4-annonces.css`, `complements.css`) : 3,89:1 sombre, 3,28:1 clair. Toujours UN seul contour au focus.
- **A-6** `src/brancher/Brancher.jsx` : pastille `role="img"` ; étapes sans `aria-label` (le texte affiché fait le nom, WCAG 2.5.3).
- **A-8** `src/composants/Ios.jsx` : état pas lu ⇒ « … : pas encore lu » + `aria-disabled`, aucun basculement (ARIA ne connaît pas
  « mixed » pour un interrupteur).
- **A-10** `src/ecrans/Comptabilite.jsx` (rétrospective) : `role="dialog"`, Échap, ← →, deux vrais boutons, textes par `tr()`.
- **A-11** `--n-v3-vert` clair #17784A (4,9:1 sur #F2F2F4), vert = écart positif seulement (§7).
- **A-15** `src/natif/v3.css` + `title` : « Contenu pas encore lu » finit par « … ».
- **A-17** `src/ecrans/Reglages.jsx` : noms fixes (`…titre`) ; l'état est dit par `aria-checked`.
- Textes neufs : `a11y.interrupteur.pasSu`, `retro.nom`, `retro.toucheContinuer`, `retro.toucheFermer` (fr/en/es/it/de) ; Quoi de neuf
  `accessibilite-17dec`.

## Bancs (aucun contrôle affaibli)

- `accessibilite-constats.cjs` : F2 ouvre la loupe de Ventes (v4) et accepte une bordure comme limite (comme F13) ; F4 vise aussi
  `.n-v3-tuile[aria-pressed="true"]` ; message « introuvable » distinct de « aucun filet » ; **F14 neuf** (gris faibles contre carte ET
  page, 390/1512 sombre, 390 clair).
- `accessibilite-contrat.cjs` partie I : **Leboncoin et Vestiaire** (« ouvrir une annonce au clavier », fiche de CETTE rangée,
  focus dedans) ; `BANC_GESTES=id,id` pour n'en jouer que quelques-uns (défaut : tous).
- `_a11y.cjs` : `extension` dans `ECRANS` (accessibilite.cjs l'axe à 390/1512, clair/sombre).
- `accessibilite-feuilles.cjs` : le sous-écran Imprimante par `data-sous-ouvrir="imprimante"`.
- `lisible-partout.cjs` : 14 états de 390 retrouvés (sélecteurs v4 ajoutés en `ou:`, anciens gardés) ; capture de chaque
  « pas joignable » dans `SHOTS/injoignables/`. Restent injoignables, dit : `annonces-plateformes`, `annonces-republier` (en cours
  ailleurs), `messages-offre` (aucune offre dans la base légère), `param-adresses` (la rangée est devenue un lien vers E-mails).

## Preuves (rouge avant, vert après — `BANC_DESIGN_V2=defaut`)

| contrôle | origin/main | branche |
|---|---|---|
| constats F13 (connexion) | ❌ 1,15:1 / 1,00:1 | ✅ 3,45 / 3,54:1 |
| constats F14 (gris faibles) | ❌ 2,70:1 (390 et 1512 sombre) | ✅ 4,95:1 |
| constats F2 (recherche) | ❌ aucun filet | ✅ 3,28 / 3,89:1 |
| contrat I Leboncoin | ❌ pas atteint en 120 Tab | ✅ atteint, Entrée ouvre la fiche, focus dedans |
| contrat I Vestiaire | ❌ Entrée ouvre une autre feuille | ✅ |
| accessibilite A Extension (axe) | ❌ ×4 (aria-prohibited-attr) | ✅ 27/27 (Extension, Leboncoin, Vestiaire, cibles 44 px comprises) |
| feuilles « Imprimante » | ❌ fin du délai | ✅ s'ouvre, axe et erreurs verts (390 et 1512, clair et sombre) |
| lisible-partout (HORS=aucun, BASES=leger) : texte #5C5C63 (`--n-v3-faible`) | 55 relevés | 0 |
| lisible-partout : « Contenu pas encore lu » rogné | 20 | 0 |
| lisible-partout : « +5 % vs nov. » 3,9:1 | 4 | 0 |

Restent rouges, hors de ce lot : constats **F3** (interrupteur « non », PR #2150) ; feuilles « Republier » (en cours ailleurs).
lisible-partout à 1512, hors de ce lot (pas dans la liste de l'audit) : `achats-menu`, `achats-plateformes`, `annonces-dorment`,
`annonces-a-publier`, `coque-etat-extension` restent « pas joignable » sur origin/main comme sur la branche.

Relevés neufs des bancs réparés, **pas corrigés ici** : « 10 j » et favoris des rangées d'Annonces 2,52:1 en clair (#A3A3A8 mesuré,
alors que la règle pose `--n-v3-gris` : sans doute pris pendant l'apparition, à revoir) ; libellé « Dorment » du segmenté 1,29:1
(même doute) ; « Valeur par référence » 4,19:1 (Argent, clair).

## Geste de Julien

Aucun.

## Suite (même jour) : A-16 Achats, A-18 à A-21, extras du mode clair, bancs `accessibilite` et `clavier` verts sous `defaut`

Demandé par la session qui a lancé l'audit (relance sous `defaut`, `claude/audit-accessibilite-17dec` 0880f405, et l'audit clair
`claude/audit-clair-17dec`).

- **A-16 Achats (confirmé)** : la recherche (`.av3-cherche`) n'avait qu'un bord de 1 px qui fonçait au focus ⇒ anneau de 2 px
  (`outline`) sur la pilule, rien sur la zone de saisie (`achats-v3.css`). Le `<select>` « Priorité », transparent, ne couvrait que
  36 px de sa pilule de 44 : focalisé, il était « invisible » (clavier K2) ⇒ il la couvre (`inset: -4px 0`).
- **Feuille fermée encore « modale »** : `MenuPlateforme` garde sa feuille montée (cachée) ; elle portait `role="dialog"
  aria-modal="true"` même fermée, et le banc croyait une fenêtre ouverte sur Achats ⇒ le rôle seulement quand elle est ouverte.
- **A-18** : plus aucun `<button role="listitem">` (`Jeu.jsx` `CaseInventaire`, `v4.jsx` `PhotosQuatre` / `RangeeSites`,
  `Vignettes.jsx`, `CarteVentes.jsx`, `ArgentMois.jsx`, `ImpressionSimple.jsx`, `ChoixPhotosVrm.jsx`, `JourneeStudio.jsx` `RangeeJ`).
  Un conteneur fait de boutons devient un groupe nommé ; une liste mêlée (ArgentMois, RangeeJ) enveloppe le bouton dans un élément de
  liste sans boîte (`display: contents`, filet entre rangées reposé : `argent-v2.css`).
- **A-19** : rangées « à ranger » du Stock sans `aria-label` (le texte affiché fait le nom) ; « Aucune étagère » en `<h2>` (`VideV4`).
- **A-20** : S / M / L à 44 px (règle dans la couche `vrm-v3`, sinon battue par `min-width: 0 !important` des pilules) ; « Je dessine… »
  en `--n-v3-gris`. « Thermique · 10 × 15 cm » ne déborde plus sur le DOM actuel (le libellé est « Thermique »).
- **A-21** : Statistiques sans marge négative ni retrait (son parent n'a pas de gouttière) : même rendu, rien ne sort au zoom 200 %.
- **Barres du CA** (« 7 derniers jours », audit clair) : `--n-v4-ind-ca` à 50 % de l'encre (24 % : 1,66:1 clair, 2,01:1 sombre ⇒
  3,32:1 et 5,02:1), toujours un gris, ≥ 3,6:1 contre le bénéfice.
- **Panne, squelettes blancs** (audit clair S3-1, **confirmé**) : base injoignable ⇒ Ma journée reçoit `baseKO`, « en cours » devient
  « pas su » : le héros dit « — » au lieu de deux plaques blanches sans fin.
- **Trouvé en réparant les bancs** (deux vrais défauts, pas des artefacts) :
  - au téléphone, « ⋯ › Ajouter un achat » et `?achat=1` (raccourci Siri, touche N) **n'ouvraient rien** : le formulaire vit dans la
    feuille « hors plateforme », fermée ⇒ la demande est posée (`raccourcisSiri.js`), la feuille s'ouvre dépliée ;
  - le lien « À trancher » (`?tab=trancher`, SMS, notifications ⇒ `vrm:trancher-ouvrir`) n'ouvrait que la feuille de l'ancienne Ma
    journée, que le v4 ne rend plus ⇒ il ouvre la feuille de ce qui est à régler (`FeuilleAlertes`, vrai design seulement) ;
  - la feuille v4 (`natif/Feuille.jsx`) laissait le focus tomber sur `<body>` quand son contenu change sous lui (clavier K4) ⇒ elle le
    reprend (même garde que `SheetShell` depuis le 1er déc.).

### Bancs neufs ou réparés (aucun affaibli)
- `accessibilite-constats` **F15** : bâtons du CA ≥ 3:1 contre leur fond, clair et sombre, 390 et 1512.
- `accessibilite-feuilles` : 44 px dans le sous-écran Imprimante, mesuré en haut puis défilé jusqu'au tampon (à ~2 500 px).
- `pannes-balayage` : Aujourd'hui sous la panne, aucun héros resté squelette.

### Preuves (`BANC_DESIGN_V2=defaut`)
| contrôle | origin/main | branche |
|---|---|---|
| `accessibilite.cjs` (A, B, C, E, 390 et 1512) | 327 ✅ · **19 ❌** (A-18, A-19, A-6, A-16, « Nouvel achat ») | **348 ✅ · 0 ❌** |
| `accessibilite-clavier.cjs` | 220 ✅ · **13 ❌** (A-21, Achats K2, K3/K4) | **233 ✅ · 0 ❌** |
| constats F15 | ❌ 1,66 / 2,01:1 | ✅ 3,32 / 5,02:1 |
| feuilles : 44 px d'Imprimante | ❌ S 40 px, L 38 px | ✅ |
| pannes p500 : héros squelette | ❌ 1 | ✅ 0 |
| constats (tous) | 14/26 | 24/26 (reste F3, PR #2150) |

Captures 11 à 17 dans `docs/audits/captures-accessibilite-17dec/`.
