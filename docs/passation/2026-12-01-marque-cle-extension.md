# 1er déc. 2026 — l'extension lit la marque À CLÉ (5.482.0, capacité `marquecle`)

Julien (1er déc.) : « la reconnaissance d'image doit être fiable, les dossiers avec N° doivent être reconnus quand ils
sont publiés ». Suite de #1581 (`claude/marque-cle`, marque tirée de SA clé, contenu = identifiant opaque de 20 bits par
dossier). Branche `claude/marque-cle-extension`, à fusionner APRÈS #1572 puis #1581.

## Ce qui change
- `background.js` : bloc `<filigrane-cle-regle>` = copie EXACTE (sans `export`) de `src/enAttente/filigraneCle.js`,
  enfermé dans `const FILIGRANE_CLE = (() => { … })()` (la règle a un `formeDe` qui aurait remplacé en silence celui du
  fond). Recopie : `node scripts/audit-marque-cle-lue.cjs --recopie`.
- `cleMarqueVendeurLue()` : SA clé par une projection de `main` (`select=cle:data->vrm_cle_marque->>cle`, jamais
  `select=data`). Chaîne · `''` (aucune clé : l'ancienne marque seule) · `null` (lecture ratée).
- `marquesUnTour` : la clé est relue AVANT de télécharger l'image ; `null` ⇒ aucune image ce tour (sinon une photo marquée
  serait notée « sans marque » au mémo et jamais relue). Mêmes bornes qu'avant (une image par tour, budget de LECTURE,
  compte de l'onglet, sans cookie).
- `marqueDeBlob(blob, cle)` : `lireMarqueCle` d'abord (2 orientations × 5 échelles = 10 essais au plus, seuil + somme
  tirée de la clé) ⇒ `'k' + id` ; sinon l'ancienne `lireFiligraneImage` (le N°). Mesuré en node : ~40 ms marquée,
  ~0,7 s sans marque (480×600).
- `photosStudioToutes(N°)` : la ligne `studio_photos_{N°}` puis `_s2`, `_s3`… (nom exact : le N°120 jamais mêlé au N°12) ;
  utilisée par le dépôt Vinted (`depotTick`, jusqu'à 20 photos, SON ordre via `photosDepot`), « Autres sites »
  (`aussiFileTick`) et le panneau Vestiaire (`photosStudioFiche`). Avant : une photo de la 2e page faisait arrêter le
  dépôt (« la photo 13 n'est plus dans le studio »).
- App (`src/enAttente.js` `liaisonsParMarque`) : un code « k… » ne relie que si l'identifiant est porté par UNE seule
  fiche ouverte (deux fiches au même `marqueId` ⇒ rien ; avant : les deux étaient reliées à la même annonce Leboncoin /
  Vestiaire). `identiteEnAttente` le faisait déjà. `audit-identite` §23 étendu.

## Preuves
- `scripts/audit-marque-cle-lue.cjs` (vrai `background.js` par `_fond-vm.cjs`, images inventées) : 20 verts ; sur l'arbre
  de base 8 rouges ; `--mutation` (clé ignorée, pages ignorées, clé pas lue prise pour « pas de clé ») : les 3 rougissent.
- `audit-identite` (rouge sur l'ancienne `liaisonsParMarque` : jumLbc 2), `audit-marque-lue`, `audit-dossier-photos`,
  `audit-coherence`, `audit-quoi-de-neuf` verts.

## Limites
- Le panneau Vestiaire garde 10 photos dans l'ordre du studio (pas l'ordre de SA fiche).
- #1599 (`claude/importer-photos-vinted`) relie par l'onglet d'import ; cette lecture couvre le reste (téléphone, autre
  appareil, Leboncoin, Vestiaire). Les deux ont leur lecteur de pages (`photosDossierLues` / `photosStudioToutes`) : à
  fondre en un seul après les deux fusions.
- Geste de Julien : installer 5.482.0.
