# 20 déc. 2026 — Republier dans l'app : SES photos et le panneau complet (ext. 5.730.0)

Branche `claude/repub-photos-20dec`. Ligne 7 de la passation du 20 déc.

## Ce que Julien a décidé (20 déc.)

- « Je retouche moi-même chaque photo » : tourner, recadrer aux formats de Vinted, zoomer, déplacer, réordonner, retirer,
  remettre l'originale. Par défaut une photo part **intacte** ; rien ne change sans lui.
- « Le panneau complet, comme celui de l'extension » : dans l'app, avant de lancer, les mêmes réglages que l'atelier du
  panneau (titre, prix − / + %, délai avant la mise en ligne).
- Ces décisions remplacent les anciennes lignes de CLAUDE.md §3 qui interdisaient le réglage photo **par annonce** :
  c'est LUI qui retouche, article par article.

## Ce qui est livré

| morceau | fichier | rôle |
|---|---|---|
| éditeur | `src/republier/EditeurRetouche.jsx` | plein écran ; photo par photo ; « Annuler » / « OK » |
| bande d'un article | `src/republier/PhotosArticles.jsx` | les photos de chaque article dans la confirmation ; tuile retirée / retouchée |
| règle du rendu | `src/republier/retouchePhoto.js` | `planPhotos`, `appliquerPlanPhotos`, `cleDePhoto` — la MÊME dans l'aperçu et l'extension (`GARDES_APP`) |
| plan d'un article | `src/republier/photosRepub.js` | `planDe` (rien si rien n'a changé), `reconcilier` |
| réglages | `src/republier/reglagesRepub.js` + `ReglagesRepub.jsx` | titre (inchangé · au début · à la fin · remplacer), prix (− 20 … + 10 %), délai (5 · 15 · 30 · 60 · 120 min, voie « brouillon puis en ligne » seule) |
| commande | `src/aDistance.js` `adistPlanPhotos`, `adistOptionsRepub` | bornes refabriquées dans l'extension (`audit-a-distance --recopie`) |
| porte | `src/agir/peutAgir.js` `republierPhotos`, `republierReglages` ; `porte.js` `republierDansApp` | chaque article passe TOUTES ses portes (voie + photos + réglages) |
| extension | `background.js` `appliquerPlanPhotos`, `optionsRepubDist` | photos : liste relue ≠ liste vue ⇒ rien n'est touché ; baisse : plancher relu dans `main` (prix mini, sinon achat + 10 %), `main` illisible ⇒ **rien ne part** (`plancher-pas-su`) |

« Sait-elle ? » (photos, réglages) se juge par **la porte de ses comptes** (`useJugerCibles(…, ['file'])` dans
`ChoixRepublier.jsx`), comme les voies automatiques : ce Chrome OU son ordinateur allumé à la bonne version. Jamais par la
seule extension de CE navigateur — sur l'iPhone il n'y en a pas, et la section aurait été éteinte à tort.

## Preuves

- `node scripts/audit-repub-panneau.cjs` — 26 verts (règle R, commande C, extension exécutée E, porte P). Mutations : plancher
  retiré, `main` illisible accepté, options jetées, délai accepté avec un mode, règle du délai ⇒ chacune rouge. Sur l'arbre de
  21b35d2fc1 (avant les réglages) : rouge.
- `node scripts/bancs/republier-reglages.cjs` — 390 / 1512, clair / sombre, ordinateur allumé en 5.730 puis en 5.705, AUCUNE
  extension dans le navigateur du banc : G1 à G7 (voir l'en-tête du banc).
- Audits accordés au nouveau code, sans rien affaiblir : `audit-actions-app` G (la garde citée est la nouvelle ligne de la porte,
  même mutation `const ok = l0;`), `audit-republier-modes` M7 (l'aiguillage `c.geste === 'republier'` reste littéral, les
  réglages passent avant), `audit-republier-choix` R2 (accepte `(mode, plans, options)` et rien d'autre),
  `audit-agir-si-connecte` (les deux capacités dans le jeu de faits, comme les précédentes).

## Les 4 sites — ce qui est vrai aujourd'hui

- **Vinted** : tout ce qui précède.
- **eBay** : la remise en vente (`RelistFixedPriceItem`) ne prend qu'un identifiant — elle ne peut pas changer les photos.
  Le prix passe par « Changer le prix » (route serveur `revise`).
- **Leboncoin** : la republication reste dans le panneau de l'extension ; le plan de photos n'y est pas branché.
- **Vestiaire** : aucune voie de republication.

## Ce qui reste

- Brancher le plan de photos sur la republication Leboncoin du panneau (si Julien le veut).
- `audit-coherence` rouge hérité du train 4 (`routesadaptatives 5.718.0 ≤ 5.720.0`), pas de cette branche.

## Geste de Julien

Installer l'extension qui portera ce lot (le numéro est donné au merge par l'intendant des trains), puis : Annonces →
Republier → « Brouillon, puis en ligne » → toucher une photo pour la retoucher, poser les réglages, « Oui ».
