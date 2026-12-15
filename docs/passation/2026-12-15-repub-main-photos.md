# 15 déc. 2026 — Republier à la main : plus de coins blancs, plusieurs articles guidés, les retouches montrées

Branche `claude/repub-main-photos-15dec`. Extension **5.658.0** (au-dessus de 5.656 = #2107 et 5.657 = #2100). Geste de Julien : installer la 5.658.0.

## La demande (mot pour mot)

1. Capture iPhone d'une photo enregistrée : « Regarde, c'est atroce quand ça modifie les photos, ça fait un gros blanc comme ça. »
   La photo était tournée de 1,5° dans son propre cadre : quatre triangles blancs dans les coins.
2. « Et pareil, j'ai sélectionné plusieurs annonces à republier, ça me propose que les photos pour celle-là, donc c'est un problème. »
3. Puis : « On doit vraiment avoir un super accompagnement quand on sélectionne plusieurs annonces pour republier […]. Et surtout,
   pour tout ce qui est recadrage et tout ça, je ne m'a même pas laissé le choix […]. Donc laisse-moi modifier avec mes filtres que
   je veux. Donc des rendus qui sont montrés, sans que ça soit abusé. »

## 1. Plus jamais de bord vide

Avant (`dessinerPhotoReglee`, src/republierReglages.js, et `photoReglee`, background.js) : fond blanc, rotation, zoom choisi (1 par
défaut). Une photo tournée ne couvrait plus son cadre.

Maintenant : `couvrirRotation(a, w, h)` = cos|a| + sin|a| × max(w/h, h/w), le facteur exact qui fait couvrir tout le cadre à
l'image tournée (le plus grand rectangle de rapport w/h inscrit), plus 1 px de marge contre le lissage du bord. Le zoom réel est
`max(zoom choisi, ce facteur)` (`zoomCouvrant`) : à 1,5° sur une photo 3:4, 1,035 (3,5 %). Le même facteur dans l'aperçu CSS
(`cssApercuPhoto`, cadre 4:5), la toile (« à la main », l'atelier) et l'extension (copie `couvrirRotation`, comparée par le banc).
Avec le cadre blanc de l'extension (SON choix, Vintex), l'intérieur du cadre est couvert de même (découpé au cadre).
Studio « Éditer la photo » (`PhotoEditor`) : le glisser est borné, la photo couvre toujours le cadre.

La marque à clé (filigrane du N°) est posée APRÈS le réglage, sur la photo finale : relue sur le JPEG 0,95 pour chaque format,
1,5° et 5° (banc ci-dessous).

## 2. Plusieurs articles : la file ne se perd plus, et se voit

Mesuré : la file (`repubMainFile`) existait, mais en mémoire seulement. iOS recharge l'onglet pendant l'enregistrement dans
Photos ou le passage sur Vinted ; la reprise (14 déc., src/reprise/) ne rouvrait que l'article en cours (`setRepubMainFile(null)`).
D'où « que les photos pour celle-là ».

- La file est notée avec l'article ouvert, par IDENTITÉS seules (`compte:id`, 2 à 50, champ `file` de `repub-main`, liste blanche) ;
  à la reprise, `fileDepuisIdentites` la rebâtit dans SON ordre (un article introuvable est sauté, jamais remplacé) et la remet.
  La file ACCOMPAGNE l'identité : l'étape notée de l'article revient avec ou sans elle.
- La feuille dit « Article 2/3 · N° 13 » et montre la file : un pas par article, par SON N°, l'état venu de SON suivi (republié ✓,
  photos enregistrées, à faire). Un toucher sur un pas ramène à cet article (retour possible). Au bout : « Article suivant · 3/3 »,
  et sur le dernier « 3 sur 3 republiés. ».
- Chaque article garde SA feuille (clé `compte:id`), SES photos, SA marque (identifiant tiré pour CET article) : aucune photo d'un
  article ne se mêle à un autre (banc : filigrane relu = identifiant de SON suivi, trois distincts).

## 3. Les retouches, montrées et choisies

`RETOUCHES_PHOTO` (src/republierReglages.js) : Aucune · Légère (1,5°, +2 % lumière, +3 % contraste) · Lumineuse (+5 %) · Nette
(+6 % contraste et couleurs) · Douce (−1°, couleurs −8 %). Bornes : rotation ≤ 1,5°, lumière ±5 %, contraste 1 à 1,08 (un contraste
sous 1 éclaircirait le noir), saturation 0,9–1,1, zoom 1. Rien que l'extension ne sache refaire (`reglagesPhotoSurs`).
`ChoixRetouche` (src/ecrans/Republier.jsx) : une rangée de 5 vignettes rendues sur SA photo par le VRAI dessin (canvas), la choisie
cochée ; les curseurs restent dessous, repliés (« Réglages fins »). Le choix est gardé (`vrm_republier_reglages`, synchronisé) : il
vaut pour les articles suivants de la série, modifiable sur chacun.

## Preuves

- `node scripts/bancs/repub-photos-bords.cjs` (Chromium) : B bords (7 angles × 4 formats, app ET extension, 0 pixel vide sur
  l'anneau de 2 px, coins pleins), B5 cadre, L pas éclaircie, Z « juste assez », M marque relue, A trois articles, P chaque
  retouche (modérée, bord plein, noir ≤ 2, filigrane relu). Rouge sur origin/main (`--src`), `--mutation=couvrir` rouge (68).
  Captures avant/après : `SHOTS/repub-photos-avant-apres-<format>.png`.
- `node scripts/audit-repub-main-file.cjs` : F1–F3 (la règle de la file exécutée), C1–C3 (câblage). Rouge sur origin/main
  (11 rouges) ; mutations `perdue`, `coeur`, `ordre`, `titre` rougissent.
- Banc `scripts/bancs/republier-main-file.cjs` (dist/, 390 tactile et 1512, clair et sombre) : 3 articles cochés ensemble ⇒
  « À la main » ; « Article i/3 · N° x », les retouches rendues, « Légère » gardée pour la série, SES 3 photos par article
  (filigrane relu par le vrai décodeur = SON identifiant), rechargement au milieu ⇒ « Article 2/3 » et la file reviennent.
- `audit-reprise-rechargement` : l'ancre de sa mutation `titre` suit la nouvelle liste blanche.

## Fichiers

src/republierReglages.js · src/ecrans/Republier.jsx · src/ecrans/Comptabilite.jsx · src/reprise/feuilles.js ·
src/ecrans/PhotoEditor.jsx · src/republier-feuille.css · src/i18n/langues/*/republierGuide.js · vinted-sync-extension/background.js
(5.658.0) · src/nouveautes.js · src/nouveautesLangues.js.

## Reste

- Le kit « Les N d'un coup » (`PreparerALaMain`) prépare encore ses photos SANS marque : la reconnaissance passe alors par la
  question « N° X republiée ? ». Le parcours article par article, lui, marque tout.
