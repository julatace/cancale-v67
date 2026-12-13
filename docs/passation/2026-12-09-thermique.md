# 9 déc. 2026 — Imprimante thermique : réglée une fois, page test, 203 / 300 dpi, le vrai papier, images vers l'app

Branche `claude/thermique-imprimante`.

## La demande
Julien : « fais bien les bordereaux pour les personnes qui ont des imprimantes thermiques, regarde comment font les autres ».

## Comment font les autres (relevé)
- **Pirate Ship, ShipStation, Shippo** : un choix « 4×6 thermique » vs « 8,5×11 », puis une aide « règle ton pilote une
  fois » : taille de papier **4×6 in dans le pilote** (Windows : Préférences d'impression ; Mac : taille personnalisée
  101,6 × 152,4 mm, marges 0), **échelle 100 % / taille réelle** (jamais « ajuster à la page »), **marges aucune**.
  Pirate Ship fait imprimer une **étiquette test** avant le premier envoi.
- **Rollo, Munbyn, Phomemo** (fabricants) : mêmes trois réglages, une page test avec règle ; sur téléphone, leurs
  **apps** reçoivent une **image** par le partage (Bluetooth, sans AirPrint) ; Rollo Wireless fait de l'AirPrint.
- **Zebra** : têtes **203 dpi** (GK420d, ZD220) ou **300 dpi** (ZD421-300) — une barre de code fine ne se lit que sur
  au moins 2 points de la tête.
- **Sendcloud, Boxtal** : papiers 4×6 pouces exacts (pas 100 × 150) et **DHL 103 × 199**.

## Ce qui existait (non refait)
`src/impression/thermique.js` (papiers, placement, noir pur, module mini 0,25 mm), `poserBordereau` & co dans
`src/App.jsx`, `ImpressionBordereaux` dans `src/ecrans/Reglages.jsx`, l'aperçu avant impression (refait en parallèle par
un autre agent : touché d'une ligne), `public/sw.js`. Historique : `2026-11-11-thermique.md`, `2026-12-02-bordereau-format.md`.

## Ce qui est livré
1. **Carte « Régler ton imprimante, une fois »** (`src/impression/ReglerImprimante.jsx`, `CarteReglerImprimante`) dans
   Réglages → Imprimante et bordereaux → Impression des bordereaux (thermique seulement) : onglets **Windows / Mac /
   iPhone** (l'appareil de celui qui regarde ouvert d'abord), trois réglages numérotés — **papier** (le papier choisi
   nommé : « Taille du papier : Dymo 4XL »), **échelle 100 %**, **marges aucune** — une phrase ≤ 8 mots chacun, le
   chemin exact dans le pilote sous « Pourquoi ? » (dimensions du papier comprises). Repliée par défaut ; ouverte par
   « Non » à la page test ou par le lien de l'aperçu.
   **Lien discret depuis l'aperçu avant impression** : « Régler l'imprimante » à côté de la pastille, en thermique
   seulement (`data-impr-apercu-regler`) : ferme l'aperçu, ouvre Réglages → imprimante, carte ouverte (drapeau de séance
   `vrm_regler_imprimante_ouvrir`, lu une fois).
2. **« Imprimer une page test »** (`PageTestImprimante`, règles `src/impression/pageTest.js`) : PDF fait dans le navigateur
   (pdf-lib), au papier choisi (rouleau continu : 130 mm), **aucune donnée réelle** : règle de **10 cm** graduée au mm
   (5 cm si le papier est trop petit pour 10 cm + 2 × 5 mm, ex. 10 × 10), un **repère à 2 mm de chacun des 4 bords** et
   un coin en L dans chaque angle, une bande de **barres de 2 points** au dpi choisi. Préparé D'AVANCE (Safari d'iPhone
   n'ouvre un onglet que dans le geste) ; ordinateur : la visionneuse de VRM qui lance l'impression ; iPhone : un lien.
   Puis **« La règle mesure 10 cm ? Oui / Non »** ; Non ⇒ la carte 1 s'ouvre (« Suis les trois réglages, puis réimprime »).
3. **Finesse de la tête 203 / 300 dpi** dans le réglage du papier (`reg.dpi`) : **203 pour un réglage neuf** ; un réglage
   déjà posé sans ce champ garde `null` = **le comportement d'avant** (noir pur rendu à 300 dpi, barres jugées à 0,25 mm),
   l'écran le dit (« Pas choisie : rendu à 300 dpi, comme avant ») ; rien ne change sans SON choix. Le **noir pur est
   rendu au dpi exact** (`noircirPage(…, reg.dpi)` : l'image fait ⌈W × dpi / 72⌉ px, un pixel = un point) ; le contrôle
   des barres trop fines utilise ce dpi (`moduleMinMm` : 2 points = 0,25 mm à 203, 0,17 mm à 300 ;
   `codeAssezGros(mm, reg.dpi)`).
   ⚠️ « Tramé » dans la demande : le noir pur reste un SEUIL (aucun gris, les codes ne doivent pas être tramés en
   pointillés) ; la photo de la fiche de préparation reste tramée (Floyd–Steinberg) comme avant.
4. **La pastille dit le VRAI papier** : `impr.format.thermique` = « Thermique · {papier} » (5 langues) ;
   `src/impression/nomFormat.js` (`nomFormatImpression`) lit `vrm_impression` et `nomCourtPapier` : « 10×15 »,
   « Dymo 4XL », « 62 mm », « 4×6 in », « DHL 103×199 », « 80×120 mm »… Les 9 endroits qui nommaient le format (aperçu,
   Colis, Ventes natif, ChoixPapier) passent par lui ; l'audit refuse un `impr.format.${…}` écrit à la main.
5. **iPhone (et Android) : « Envoyer à l'app de mon imprimante »** dans la feuille d'après impression, à côté
   d'AirPrint, en thermique : une **image PNG par page**, au dpi choisi, noir ou blanc pur (`pagesEnPng`, App.jsx),
   préparée d'avance, partagée par `navigator.share({ files })` ; sans partage de fichiers ⇒ bouton **éteint** +
   « Ce navigateur ne partage pas d'images. » ; échec ⇒ « Images pas préparées : imprime le PDF. ».
6. **Papiers ajoutés** : « 4 × 6 pouces » = **101,6 × 152,4 mm exacts** (288 × 432 pt) et « DHL 103 × 199 » (5 langues).

Direction v4 : aucune couleur neuve, aucun bouton plein ajouté (touches `vrm-impr-touche`, liens `vrm-impr-lien`,
`Bouton` secondaire), cibles ≥ 44 px, une phrase visible par bloc. « Quoi de neuf » : `thermique-imprimante`.

## Preuves
- `node scripts/audit-thermique-imprimante.cjs` : 28 verts / 0 ; `--prouve` : 10/10 mutations rougissent ;
  sur un arbre `git archive origin/main` : 4 verts / 24 rouges.
- `node scripts/bancs/thermique-imprimante.cjs` (sans dist, code réel extrait) : 91 verts / 0 ; mutations
  `dpiFige` `moduleFige` `sansDhl` `pastilleFigee` `regleCourte` `sansBords` `pngGris` : toutes rouges (2 à 25) ;
  sur origin/main : 1 vert / 51 rouges. Pages test rendues et regardées pour les 8 papiers (10×15, 10×10, ql62, DHL…).
- `scripts/bancs/imprimante.cjs` étendu (sur dist, 1512 et 390 px) : tous les contrôles du lot verts (papiers,
  203 d'avant, 300 écrit, carte repliée, page test prête « 10 cm », question, « Non » ouvre la carte, 3 réglages ×
  3 systèmes, ≤ 8 mots, cibles 44 px, aucun débordement). Captures regardées (`regler-390/1512`,
  `impression-*-thermique-regler`). ⚠️ 5 rouges **antérieurs** au lot : le faux serveur du banc attend encore
  `data->>pdfB64=not.is.null` et `like.email_bord_*` alors que l'app lit `meta->>_pdf=eq.true` et `prefixeLike`
  (224c968f7) ⇒ « aperçus » vides ; banc hors CI, à porter dans un lot à part. `window.print` neutralisé dans le
  banc (le Chromium en émulation téléphone plantait sur l'impression seule de la visionneuse).
- CI de la PR #1883 : seul rouge « Vitesse d'ouverture » (déjà rouge sur main) ; `audit-safari` avait relevé un
  `navigator.share` sans test au moment du geste, corrigé.

## Non fait / à savoir
- Non mesuré sur une vraie imprimante (aucune ici) : la page test est faite pour que Julien (ou un utilisateur) le fasse.
- Les chemins de menus des pilotes (Windows 11, macOS 14/15, iOS 17/18) sont ceux de la doc publique des fabricants ;
  un pilote de marque peut nommer autrement (« Stock », « Media »).
- L'envoi d'images se fait depuis la feuille d'après impression (Colis → Imprimer), pas depuis « Imprimer » d'une seule
  vente.
