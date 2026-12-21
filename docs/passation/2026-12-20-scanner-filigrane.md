# 20 déc. 2026 · « Scanner une photo » (lot scanner-filigrane)

Julien : « un endroit où on peut scanner une photo et VRM te dit s'il y a un filigrane avec un numéro ».

## Ce qui est livré

- **Où** : Menu « Plus » › Outils, tuile « Scanner photo » (téléphone) ; colonne de l'ordinateur › Outils, même entrée.
  Pas dans l'île du « + » : sa grille 3 × 2 tient six gestes fixes (src/enAttente/Nouveau.jsx), un septième la casserait.
- **La feuille** (`src/scanner/ScannerFiligrane.jsx`, montée à la demande par `HoteScannerFiligrane` dans `src/App.jsx`,
  ouverte par `vrm:scanner-filigrane`, `src/scanner/ouvrir.js`) : « Choisir une photo » (un `input type=file accept=image/*
  multiple` : sur iPhone, l'appareil ou la photothèque ; 6 photos au plus), une phase « lecture » (barre fine, « Photo 2 sur 3… »),
  puis le verdict.
- **La lecture** se fait DANS le navigateur, sans serveur, sans IA, sans clé (§2.9) : `src/scanner/scanner.worker.js` (Web
  Worker module, OffscreenCanvas) ; sans Worker, la même règle sur la page entre deux images. Aucune donnée écrite.
- **La règle** (`src/scanner/regle.js`, pure) réutilise les décodeurs existants, aucun neuf :
  1. la marque À CLÉ (`lireMarqueCle` de `src/enAttente/filigraneCle.js` : v2 puis v1, rotations, échelles) avec SA clé
     `vrm_cle_marque` (lue seulement, jamais tirée ici) ; plusieurs photos ⇒ `accordMarques` ;
  2. sinon l'ANCIENNE marque du 29 nov. (`lireFiligraneImage`, qui porte le N°).
  L'identifiant se résout par `marqueId` sur les fiches `vrm_fiches_neuves` filigranées (`marquees`, pas retirées), comme
  `identiteEnAttente` / `registreDe`.
- **Trois états, jamais deviné** :
  - `trouve` : « Filigrane trouvé · N° 152 », la rangée de l'article (la photo scannée en vignette, son titre, ses sites par
    identité — `etatArticle` d'`src/atelier/articles.js` —, sinon « Pas encore publié »). Un toucher ferme la feuille et ouvre
    SA fiche (l'atelier sur ce dossier, `ouvrirAtelierVente({ ficheId, vue: 'publier' })`).
    Sous-cas `introuvable` : marque lue (seuil et somme justes), aucun dossier ⇒ « Filigrane lu, article introuvable » + le code
    (`k601572`, ou « N° 152 lu » pour l'ancienne marque).
  - `rien` : « Aucun filigrane lu » + « Pas une preuve : un recadrage l'efface. »
  - `passu` : « Pas su » + la raison (deux filigranes différents, photo illisible, deux dossiers au même filigrane).
  Quelle marque a parlé, le nombre de photos lues/illisibles, l'absence de clé : sous « Pourquoi ? » seulement.
- Textes : `fgs.*` dans les cinq langues (`src/i18n/langues/*/scannerFiligrane.js`) ; « Quoi de neuf » : `scanner-filigrane`
  (cible `[data-fgs-menu]`). Styles : fin de `src/enAttente/en-attente.css` (encre seule, mouvement réduit respecté).

## Preuves

Banc `scripts/bancs/scanner-filigrane.cjs` (réglage « comme Julien », vrai `dist/`, 390 tactile et 1512, sombre ; capture claire
390 avec `SHOTS`). Photos fabriquées par le navigateur, marquées par les VRAIS `poserMarqueCle` / `poserFiligrane`, JPEG q 0,8 ;
clé et dossiers inventés.

| arbre | résultat |
|---|---|
| après (cette branche) | **24 verts, 0 rouge** |
| `origin/main` (5535ce8, `BANC_DIST`) | **0 vert, 2 rouges** (aucune entrée « Scanner photo » rendue) |
| mutation : `decisionV2` sans seuil ni écart (la vérification d'intégrité retirée) | **18 verts, 6 rouges** (photo vierge et ancienne marque lues comme un identifiant « introuvable ») |

Audits verts : `audit-traduction`, `audit-quoi-de-neuf`, `audit-boutons`, `audit-icones`, `audit-article-pas-paire`,
`audit-studio` ; `npm run build`.

## Geste de Julien

Aucun. Une photo du studio postée depuis le 1er déc. se lit avec SA clé ; une capture d'écran ou un fort recadrage peut
effacer la marque (c'est dit : « pas une preuve »).
