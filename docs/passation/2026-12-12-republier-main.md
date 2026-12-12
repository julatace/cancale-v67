# 12 déc. 2026 — Republier : une entrée, deux façons, un rendu exact, la marque qui relie (republier-main-12dec)

## La demande

Julien : « Qu'est-ce que tu as fait de la republication à la main qui était mise en place avant, dans laquelle je viens
modifier absolument toutes les photos de l'annonce ? Soit elle republie elle-même, soit elle te renvoie les photos dans
ta galerie. Il faut un rendu pour les photos, vraiment quelque chose de parfait. » Puis : « je veux que l'application
attribue un filigrane […] pour reconnaître directement l'article qui a été republié ». Son scénario : publié sur le
compte A ; deux mois plus tard, republié « à la main » avec SES filtres, peut-être sur le compte B ; l'ancienne
supprimée (par lui, ou par VRM sur son clic) ⇒ VRM relie tout seul : même article, même N°, l'ancienne sue supprimée,
la nouvelle sue en ligne sur B.

## Mesuré avant (origin/main 7f74d388b7, données de démo)

- **390 (v4)** : « ⋯ » → Republier et le glissement « Republier » d'une rangée menaient à l'atelier seul (le panneau de
  l'extension), et ce geste était **grisé sans extension** (« Extension pas connectée sur ce compte ») alors que la voie
  à la main marche sans elle. « Republier à la main » : seulement glisser → Plus → « Republier à la main », ou
  ⋯ → Sélectionner → Avancé. La fiche d'article (⋯ → Republier) ouvrait la voie à la main directement, sans choix.
- **1512** : case + « Republier » ⇒ atelier ; « à la main » sous « Plus d'actions ».
- L'atelier lancé depuis l'app n'envoyait **aucun** réglage photo (photos telles quelles).
- Les aperçus des photos étaient en CSS (`cssApercuPhoto` : recadrage `cover` + rotation CSS) : coins gris en sombre,
  cadrage différent de la photo enregistrée. Sur Safari (`ctx.filter` absent), le repli en pixels appliquait les
  couleurs à toute la toile ⇒ coins découverts par la rotation **gris** (244–245 mesuré).
- « rgm.prep.recapNum » s'affichait brut sous les photos préparées (clé bâtie en gabarit sans séparateur : le
  français différé du build ne la livrait pas).
- Le doute « deux annonces portent ce code » était rendu par la règle (`liensParMarque`) mais jamais dit à l'écran.
- PR ouvertes (lecture du code) : #2035 ajoute `recreer` aux gestes du « ⋯ » de la ligne à 1512 (passe par
  `onAction` ⇒ le choix, compatible) ; #2013 redessine le panneau de l'extension (l'atelier `atelierHtml6`, où ce lot
  pose le lien « Photos dans ma galerie » : à fusionner avec soin).

## Ce qui change

1. **Une entrée.** `lancerActionSel('recreer')`, `DEMANDE_REPUB_MAIN` (tuile de la fiche), « Republier » d'une paire qui
   dort, `?tab=annonces&republier=<ids>` (lien du panneau de l'extension) ouvrent **`ChoixRepublier`**
   (src/ecrans/Republier.jsx) : l'article (N°, ‹ i/n ›), Avant/Après de **toutes** ses photos, « Réglage des photos »
   (les curseurs communs, `CurseursPresentation`), puis deux rangées :
   - **VRM republie** : l'atelier inchangé (coffre → brouillon → suppression → en ligne), SES réglages photo envoyés
     avec la commande `republier` (`photoCommande`, src/agir/porte.js → src/aDistance.js → `reglagesRepubDist` →
     `recreerVinted` avec `reglagesPhotoSurs`). Extension sans `repubphoto` (< 5.632.0) : la rangée dit « photos
     telles quelles ». Porte refusée : rangée éteinte, SA raison dessous (la galerie reste touchable).
   - **Photos dans ma galerie** : la feuille à la main existante (inchangée : compte de destination, préparation,
     marque obligatoire relue, « Enregistrer les photos d'abord », suppression différée sur SA confirmation).
   Le geste « Republier » n'est plus grisé par la porte (`AnnoncesEgalite.jsx`) : la porte juge la seule façon qui
   en a besoin.
2. **Un rendu.** `rendrePhotoReglee` (src/republierReglages.js) : la toile de l'aperçu ET de l'enregistrement
   (sRGB, lissage haut, filtre de la toile sinon pixels sur l'image SOURCE puis géométrie : coins blancs partout) ;
   `QUALITE_JPEG_REGLEE` = 0,92. Les aperçus (`ImgReglee`, `apercuRegle`) sont des JPEG faits par cette fonction,
   pleine taille ; l'enregistrement marque APRÈS le réglage, un seul JPEG, relu.
3. **Le doute dit.** `douteMarque` (feuille à la main, étape Fini) : « deux annonces portent ce code » / « code donné
   deux fois » ; rien n'est relié.
4. **Extension 5.632.0** (`repubphoto`) : la commande `republier` à distance porte les réglages photo ; l'atelier du
   panneau a un lien « Photos dans ma galerie » vers l'app.

## Les sorties photo et la marque (demande du coordinateur)

| sortie | marque avant | marque après |
|---|---|---|
| Republier à la main / Photos dans ma galerie | oui (posée après le réglage, relue) | oui, prouvée sur les octets partagés (banc M1) |
| Studio de l'app, `src/StudioPhoto.jsx` (main) | **non** : « Télécharger » donne `detoure/ameliore/img` brut | non changé ici |
| Atelier/dossier (`src/atelier/Studio.jsx` → `marquerPhotosCle`) | seulement si « Marquer mes photos » (éteint par défaut) | non changé |
| #2024 studio-qualite | même chose (qualité 0,9) | autre session |
| #2042 extension « Nouvel article » | `marquerDataUrl` si permis, pas de relecture, repli SANS marque en silence | autre session |

Non corrigé ici : les deux studios demandent une identité d'article et un registre de `marqueId` (où la lire pour
relier ?) — un chantier à part ; les branches #2024/#2042 appartiennent à d'autres sessions.

## Preuves

- **Banc** `scripts/bancs/republier-choix.cjs` (CI part 2) — 390, 390 sans `ctx.filter` (Safari), 1512 ; démo, sans
  extension : R1 deux touchers (glisser + Republier ; case + Republier) ⇒ le choix ; R2 deux façons ; R3 VRM éteint
  avec raison ; A1 6 aperçus rendus 600×750 ; G2 6/6 marquées relues ; G3 6 JPEG partagés ; M1 la marque relue sur
  chaque fichier = celle du suivi ; P1 aperçu = fichier (PSNR 41,4–41,6 dB) ; P2 600×750 ; P3 table de quantification
  ≤ 3 (q ≥ 0,92) ; P4 coins ≥ 250 ; D1 une commande `supprimer`, compte A, confirmée ; L1 deux annonces au même code ⇒
  ni lien ni N°127 ; L2 ancienne partie ⇒ la nouvelle (B) seule reprend le N°127. Rouge sur origin/main (R1, pas de
  choix) ; mutation « vieux repli en pixels » (build dédié) ⇒ P4 rouge (244–245).
  Rapporté sans compter : la phrase du doute ne s'est pas affichée dans ce banc (le dressing du compte B n'arrive pas
  dans `listings.items` de Comptabilite avec cette fausse base — même cause que P6 du banc `republier-main-parcours`,
  rouge aussi sur origin/main) ; la règle et son branchement sont jugés par l'audit ci-dessous.
- **Audit** `scripts/audit-marque-republier.cjs` : E1 réglage → marque → JPEG 0,92 → relue (toile filtrée et pixels),
  coins blancs ; E2 la chaîne `liensParMarque` → `suivisAvecMarques` → `liensRepubMain` → `fusionLiensRecrees` →
  `repriseNumerosRecreation` (A→B N°127 repris ; ancienne encore là ⇒ attend ; masquée ⇒ rien ; deux au même code ⇒
  doute, rien ; autre compte ⇒ rien) ; E3 branchement. `--prouve` : 5/5 mutations attrapées.
- Audits portés (ancres `rendrePhotoReglee`) : republier-main (+ mutation `apercu_css_main`), republier-guide (D6 lit
  `useLectureAnnonce`), republier-kit.
- Captures (clair, sombre, 390, 1512, avant/après) : dossier de captures de la session, `republier-main/`.

## Gardé

Ordre coffre → brouillon → suppression → en ligne ; suppression seulement sur SON clic ; « photos enregistrées
d'abord » ; suppression différée 24 h ; aucun « Varier », aucun réglage par annonce, aucune lettre au hasard, ni
`completionSecoursPhotos`, `photosNeuvesBrouillon`, `secoursTaille`.
