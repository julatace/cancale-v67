# 2 déc. 2026 — Imprimante classique : la vraie feuille A4 ; thermique : une étiquette 10×15 ; le N° lisible

Branche `claude/bordereau-format`.

## Le retour de Julien
Capture de l'aperçu avant impression (9 bordereaux, à l'ordinateur), réglage « Normale · A4 » :
« Pourquoi ici j'ai un bordereau d'imprimante thermique alors que j'ai sélectionné classique ? Je veux que ce soit mieux. »
L'aperçu montrait une étiquette Colissimo seule au format 10×15, au centre d'un grand cadre, un tampon N° minuscule ; le
ruban mêlait les formats ; 6 vignettes sur 9 disaient « — ».

## Causes (lues dans le code)
1. **Le réglage était bien lu** (`imprimanteChoisie()` → `vrm_imprimante`, `composerBordereaux` → `poserBordereau`). Mais en
   imprimante classique, `poserBordereau` recopiait la page d'origine TELLE QUELLE. Un PDF que le transporteur livre DÉJÀ au
   format étiquette (Colissimo 10×15, Mondial Relay 103×153, Relais Colis 150×100) partait donc en page 10×15 — exactement
   la page d'une thermique ; l'imprimante A4 l'agrandissait ou la posait au hasard.
2. **L'aperçu refait le 1er déc. (#1632) cadrait chaque diapositive sur l'étiquette** (`cadreMontre(pose, 'etiquette')`) :
   même une A4 apparaissait en étiquette nue.
3. **Le tampon** : cartouche de 12 à 18 pt (chiffre de 3 à 4,5 mm imprimé).
4. **Les « — »** : le ruban affiche `it.numero` = `l.num` de la ligne du lot (`numForBord(b) || effEntry(o).numero`), le MÊME
   N° que la rangée de Ventes : rien n'est calculé par l'aperçu. Un « — » = une vente Vinted sans N° dans VRM (identité de
   l'annonce pas encore donnée, ou « il numérote lui-même » sans N° dans le titre). Pas un bug de l'aperçu ; le libellé l'est.

## Ce qui est livré
- **Classique (A4)** : une page au format étiquette (petit côté 60–130 mm, grand côté ≤ 185 mm, `estPageEtiquette`) est
  posée sur une feuille A4 595×842 pt (`poserEtiquetteSurA4`) : l'étiquette à sa TAILLE RÉELLE (1:1, jamais réduite ni
  rognée), en haut à gauche (12 mm), un pointillé de découpe gris à 4 mm autour, des ciseaux (ZapfDingbats). Une page
  suivante au format étiquette (consignes, 2ᵉ étiquette) a SA feuille A4 posée pareil ; une page plus grande part telle
  quelle. Les A4 d'origine (Mondial Relay, Vinted Go, Chronopost couchée) restent des A4.
- **Le N° lisible** (`TAMPON_LISIBLE`, `CARTOUCHES_LISIBLES`) : en imprimante classique, le tampon automatique a un N° de
  50 pt (≈ 12,3 mm de chiffre mesuré 12,5 mm sur le rendu), titre 11–12 pt. Il va dans un blanc de l'étiquette s'il y tient
  (passe ①, inchangée), sinon dans le blanc le plus proche d'ELLE (`versCadre` : la marge de la feuille à côté de
  l'étiquette), toujours hors de tout texte, code, QR, adresse (règles de #1632 intactes). Le réglage S/M/L peut l'agrandir,
  jamais le réduire. Déplacé au doigt, il garde sa variante (`v` 10/11, gardées par `src/impression/tampons.js`) : il ne
  retombe pas au petit cartouche.
  ⚠️ Repli : une A4 d'origine sans aucun blanc pour 12 mm (un scan, une page couverte) reçoit le cartouche de toujours,
  plus petit, sur la même feuille (`petit: true`) plutôt qu'une page de plus ; sans aucun blanc, la fiche colis (inchangée).
- **Thermique** : inchangée — une étiquette 100×150 mm par page (vérifié sur les mêmes formes).
- **L'aperçu** (`ApercuAvantImpression.jsx`) montre EXACTEMENT la feuille qui sortira : la page entière, toujours ; la
  bascule « Étiquette / Page entière » est retirée. Une pastille rappelle le papier (« Classique · A4 », « Thermique · 10×15 »,
  « 4 par page A4 » : les libellés de Colis) ; touchée, le choix du papier s'ouvre (le même `ChoixPapier`) et l'aperçu est
  refait sur le nouveau papier, avec la même sélection (fermer sans choisir rend l'aperçu). Pour un bordereau seul
  (`ApercuUnFeuille`), la pastille passe d'A4 à 10×15 et retour, et l'impression suit le papier montré.
- **Ruban** : une vente Vinted sans N° dit « Attente Vinted » (`vl.attenteVinted`, le libellé de Ventes) ; ailleurs « Sans N° ».
- « Pourquoi ? » dit (5 langues) qu'on voit la feuille telle qu'elle sortira. « Quoi de neuf » : `bordereau-a4`.

## Non fait (dit)
- **2 étiquettes par A4** : aucun réglage n'existe ; rien d'inventé. Il existe « 4 par page A4 » (`planche4`) : son aperçu
  montre encore les étiquettes isolées, pas la planche imposée (`imposerPlanche` après coup) — à faire si Julien l'utilise.
- La thermique garde ses tailles de tampon (l'étiquette est toute la page ; sans place, la fiche de préparation porte le N°
  en très grand).
- Non mesuré : un vrai bordereau de Julien, une vraie impression A4 (marges non imprimables du pilote : l'étiquette est à
  12 mm du bord, le pointillé à 8 mm).

## Preuves
- `scripts/bancs/bordereau-format.cjs` (NOUVEAU) — le vrai `poserBordereau` dans Chromium + pdf.js, PDF inventés
  (`_bordereaux-inventes.cjs` → `fabriquerFormats` : Colissimo 10×15, Chronopost 10×15, Mondial Relay 103×153, Relais Colis
  150×100, Colissimo à 2 pages, Mondial Relay A4 avec consignes), classique puis thermique. Juge le PDF imprimé : F1 chaque
  page A4 · F2 l'encre de l'étiquette sur la feuille = celle d'origine (± 1,5 pt) · F3 pointillé sur les 4 côtés · F4 N° ≥ 12 mm
  mesuré sur le rendu · F5 0 pixel et 0 texte de la feuille sans tampon sous le tampon · F6 sur l'étiquette ou ≤ 25 mm d'elle
  · F7 2ᵉ page sur sa feuille A4 · T1 chaque page 100×150 · T2 une étiquette par page : **48 verts**. Code d'avant
  (origin/main, banc copié dans l'arbre) : **22 rouges** (pages 283×425, N° 2,9–4,5 mm). Mutations : `sansA4` 22 rouges,
  `petit` 7 rouges.
- `apercu-bordereaux.cjs` porté et étendu : A3 chaque diapositive = la feuille entière, pas de bascule, pastille
  « Classique · A4 » ; A5 PDF de 5 pages toutes A4 (Colissimo comprise) ; C1 vente sans identité ⇒ « Attente Vinted » ;
  C2 pastille ⇒ choix ⇒ « Thermique » ⇒ aperçu refait, PDF en 100×150 : **50 verts**, 1512 et 390.
- `tampon-sans-texte.cjs` porté : la page d'origine d'une 10×15 est sa feuille A4 ; S4 « sur l'étiquette, sinon à côté
  d'elle » ; une forme de plus (consignes jaune pâle collées au-dessus de l'étiquette) pour que `sansBoites` morde encore ;
  `sansCadre` retire aussi `versCadre`. 25 verts ; mutations : 2, 2, 4 rouges.
- `tampon-bordereau.cjs` : `pleine-10x15` et `tournee-90-pleine` en classique ⇒ « blanc » (sur la feuille A4) au lieu de
  la fiche : 186 verts. Voisins verts : `tampon-qr` 301, `thermique` 401, `audit-impression`, `audit-tampons` 20,
  `audit-selection-bordereaux` 14/14, `audit-impression-retours`, `audit-traduction`, `audit-style-vintex`,
  `audit-quoi-de-neuf`. `tampons-apercu` : les MÊMES 8 rouges B0–B3 que sur origin/main (passation du 1er déc.). `imprimante` :
  tous ses contrôles verts au 2ᵉ passage (2 rouges « panneau absent » au 1er, machine chargée par 4 bancs en parallèle ; le
  banc finit sur un « Fetch response has been disposed » de son harnais `_vercel.cjs`, sans contrôle rouge).
- Captures (données inventées) : `img/2026-12-02-bordereau-format/`.

| | |
|---|---|
| Classique, 1512 — Colissimo 10×15 posée sur sa feuille A4, N° 264 à côté | ![](img/2026-12-02-bordereau-format/apercu-1512-classique-colissimo.png) |
| Classique, 1512 — A4 Vinted Go d'origine | ![](img/2026-12-02-bordereau-format/apercu-1512-classique-vintedgo.png) |
| Thermique, 1512 | ![](img/2026-12-02-bordereau-format/apercu-1512-thermique.png) |
| Classique, 1512 sombre | ![](img/2026-12-02-bordereau-format/apercu-1512-classique-sombre.png) |
| Thermique, 1512 sombre | ![](img/2026-12-02-bordereau-format/apercu-1512-thermique-sombre.png) |
| Classique, 390 | ![](img/2026-12-02-bordereau-format/apercu-390-classique-colissimo.png) |
| Thermique, 390 | ![](img/2026-12-02-bordereau-format/apercu-390-thermique.png) |
| « Attente Vinted » dans le ruban, 390 | ![](img/2026-12-02-bordereau-format/apercu-390-attente-vinted.png) |
| Le PDF imprimé, classique (A4) | ![](img/2026-12-02-bordereau-format/pdf-colissimo-classique-a4.png) |
| Le PDF imprimé, thermique (10×15) | ![](img/2026-12-02-bordereau-format/pdf-colissimo-thermique.png) |
