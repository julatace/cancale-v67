# 3 déc. 2026 — Photos d'un article en attente : fin du lot (#1662, `claude/attente-photos`)

Récit des deux premières passes : `2026-12-02-attente-photos.md`. Demande de Julien (2 déc.) reprise : c'est L'APP qui
prépare (aucun réglage à la main), avec l'animation de « Préparer mes photos » (#1578 : `PreparerPhotos.jsx` → `Creer` ; le
composant `Preparation` en est extrait et partagé), « Préparée / Original » par photo, l'original toujours gardé ; plus de
6 photos, jusqu'à 20.

## Ce qui était déjà fait (2e passe, vérifié ce matin)
- Préparation automatique prudente (lumière seule, gardes mesurées), original gardé et marqué, « Garder l'original ».
- La même animation pas à pas que « Préparer mes photos » (composant `Preparation`).
- Marque invisible : posée en dernier sur la préparée ET l'original, relue avant d'écrire — règle de `filigraneCle.js` inchangée.

## Ajouté le 3 déc. : 20 photos au plus par article
- `src/enAttente/dossierPhotos.js` : `PHOTOS_ARTICLE_MAX` = `PHOTOS_DEPOT_MAX` (20, le plafond du dépôt Vinted, un seul chiffre) ;
  un ajout qui ferait dépasser est refusé ENTIER sur la liste RELUE (une photo ajoutée ailleurs compte) ⇒ rien écrit.
- `src/enAttente/PhotosArticle.jsx` : la place se compte (dossier affiché sans la photo retirée + ajouts en cours) ; la
  Photothèque ne prend que ce qui tient, c'est dit (« 20 photos au plus… ») ; à 20, Rafale et Photothèque éteintes,
  « 20 photos : le maximum. » ; la Rafale s'arrête à la place restante.
- Textes par `tr()` (5 langues) ; « Quoi de neuf » mis à jour (date 3 déc.).

## Preuves
- `node scripts/audit-attente-photos.cjs` : vert, R11 neuf (6 → 20 en ajoutant ; 21e refusée ; 18 + 3 refusé entier, 0 écriture) ;
  `--mutation=plafond` ⇒ rouge.
- `node scripts/bancs/attente-photos.cjs` : 85 verts (scénario P sur 390 et 1512 sombres : 18 photos, 4 offertes ⇒ 2 préparées et
  écrites, 20 en base et dans la bande, boutons éteints, rien de plus écrit) ; sur le code d'avant : P rouge (3) ; `--prouve` :
  7 mutations rouges dont `sans-plafond`.
- Captures 390 et 1512 sombres regardées (fiche, photo ouverte Préparée/Original, préparation, plafond).
- Voisins : `rafale-plus` 87 verts, `en-attente` 120 verts ; audits traduction, quoi-de-neuf, photos-un-geste, style-vintex,
  icones, coherence verts ; `npm run build` vert.

## Fusion
Voir la fin de ce fichier (complétée à la fusion).
