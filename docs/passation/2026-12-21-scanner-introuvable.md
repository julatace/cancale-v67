# 21 déc. 2026 — « Scanner une photo » : « Filigrane lu, article introuvable · Code k604622 »

**Constat (Julien, iPhone, Plus → Outils → Scanner une photo)** : la marque à clé était lue et juste (identifiant 604622),
la feuille disait pourtant « article introuvable » et le code brut.

**Cause** : `verdictScan` (src/scanner/regle.js) ne cherchait l'identifiant que dans les fiches de `vrm_fiches_neuves`
marquées (`marquees`), pas retirées ET numérotées. Or « Republier à la main » (src/ecrans/Comptabilite.jsx `ecrireM`,
`onMarque` du kit) pose la marque sur les photos et range l'identifiant dans le SUIVI `vrm_repub_main[ancienId].marqueId`,
sans créer de fiche : toute photo republiée à la main était « introuvable ». Même chose pour un dossier sans N°, retiré,
ou dont `marquees` n'avait pas été écrit.

**Les chemins d'écriture vérifiés** : studio (`marquerSortieStudio`, fiche « studio » écrite après la marque relue),
sorties de dossier (`marquerSortiesDossier`), atelier/En attente (src/ecrans/GestesDifferes.js : fiche avec `marqueId`
avant la marque, `marquees` après), Republier à la main (suivi écrit dès les photos marquées et relues, `onMarquees`).
Toutes ces clés sont dans SYNC_KEYS. Aucun chemin ne pose une marque sans rien enregistrer : rien à corriger côté écriture.

**Correction** :
- `articleDeMarque` : l'identifiant est cherché dans TOUTES les fiches (sans N°, retirées, sans `marquees`), puis dans les
  suivis de Republier à la main (une chaîne de suivis = un article : l'ouvert, sinon le plus récent), puis dans les annonces
  où l'extension a lu la marque (`photo_marque_{uid}`, lu seulement si rien d'autre). Deux fiches, deux suivis ouverts,
  fiche et suivi aux N° différents, deux annonces aux N° différents ⇒ « pas su » (double), jamais l'une des deux.
- Ancienne marque (le N°) : la fiche présente d'abord, une retirée seulement si elle est seule.
- Trouvé sans N° ⇒ « Pas encore de N° » (aucune invitation à écrire un N°, règle du 11 déc.) ; retiré ⇒ « Dossier retiré
  le JJ/MM » + « Remettre » (son toucher, `modifierArticleEnAttente(id, { retireeAt: null })`) ; republié à la main ⇒ son
  N°, son titre, son compte ; le toucher ouvre l'annonce.
- Personne ⇒ « Aucun de tes articles ne porte ce filigrane » + « Articles lus il y a … » (dernière lecture réussie du nuage,
  `nuageVuAt`), le code et les causes sous « Pourquoi ? ».
- Avant le verdict, la feuille relit le nuage (`relireNuage({ force: true })`, 6 s au plus), pendant la lecture des photos.
- La lecture se voit (Julien : « il y a pas d'animation ») : la photo lue balayée par une ligne, « Lecture du filigrane… »
  puis « Recherche de l'article… », « Photo 2 sur 3 » ; le résultat arrive en glissant ; mouvement réduit ⇒ rien ne bouge.

**Preuves** : `scripts/audit-scanner-introuvable.cjs` (28 verts ; 18 rouges sur origin/main ; mutations `fiches-strictes`,
`sans-suivis`, `double-premier` ⇒ rouge) ; banc `scripts/bancs/scanner-filigrane.cjs` (K, S, X, I, L ajoutés ; 390 et 1512
sombre, captures de la lecture et des résultats regardées).
