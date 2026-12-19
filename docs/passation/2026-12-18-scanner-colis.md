# 18 déc. 2026 — Le scanner de colis (Aujourd'hui → « Code-barres du colis »)

Julien (vidéo iPhone) : « c'est moche et ça ne reconnaît pas les codes de retrait et les numéros de suivi » ;
« ça fait un zoom, un petit cadre et après ça zoome » ; « la caméra rouge en haut » ; « j'ai scanné toutes mes
ventes (Mondial Relay, Chronopost) : aucune reconnue, alors que les bordereaux sont dans l'app » ; « je prends un
colis retiré, je scanne, je vois ce qui est censé être dedans ».

## Causes mesurées
1. `maxNumberOfSymbols: 1` : une étiquette qui porte un code de tri 2D à côté du Code 128 du suivi rendait
   toujours le 2D ⇒ le suivi jamais lu. Maintenant 4 codes par image, le code reconnu choisi (`codeAPrendre`).
2. `tryInvert: false` : un QR clair sur fond sombre (code de retrait en mode sombre) jamais lu. Maintenant essayé.
3. La caméra se ROUVRAIT à chaque rendu de l'hôte (`traiter` recréé) : 3 à 5 `getUserMedia` par ouverture ⇒
   image noire, mise au point et zoom repartis de zéro (« petit cadre puis zoom »), témoin caméra. Maintenant :
   ouverte une fois, rendue (pistes arrêtées, `srcObject = null`) au résultat, en arrière-plan, à la fermeture.
   Plus de zoom posé seul (« 2× » sur son toucher) ; tout l'écran est lu.
4. Ventes : mesuré en lecture seule (formes seulement) — sur ~300 bordereaux `email_bord_*`, ~140 n'ont AUCUN
   n° de suivi rangé ; les étiquettes captées par l'extension (`harvest_*_label_*`) n'en ont jamais. La
   recherche dans le TEXTE du PDF ne trouve pas la valeur d'un code-barres (pas écrite en clair, ou autrement).
   Maintenant : la page du PDF des ventes À EXPÉDIER est rendue et lue par le même lecteur
   (`codesEtiquettePdf`, `OPTIONS_PAGE`) ; une valeur de code-barres ÉGALE (entière, ≥ 8 signes) au code scanné,
   ou le même n° de suivi tiré des deux par `lireCodeColis`, désigne CETTE vente (`codesPortent`,
   src/etiquettesScan.js). Deux étiquettes ⇒ la liste, jamais l'une seule ; un nombre court ⇒ rien.

## Achats
Le n° de suivi (e-mail du transporteur, suivi de l'extension), le n° de transaction et le code de retrait (code
ou QR, aussi en négatif) ouvrent CET achat ; deux achats au même code ⇒ aucun choisi. Ne peut pas marcher : un
achat dont ni le suivi ni le code de retrait n'ont été lus (aucun e-mail du transporteur relié, extension pas
passée sur la commande) — il se tape alors par son n° de transaction. La fiche montre d'abord l'article (photo
en grand, titre, taille, prix, vendeur, compte, statut), puis le code de retrait et la suite.

## Le témoin rouge de l'iPhone
C'est iOS qui l'affiche tant qu'une page web tient la caméra ; on ne peut pas le cacher, seulement rendre la
caméra au plus tôt (fait : résultat, arrière-plan, fermeture).

## Preuves
- `scripts/audit-scanner-reconnaissance.cjs` (exécute zxing-cpp sur des étiquettes INVENTÉES, sosies d'un
  chiffre) : R1–R8 et P (Mondial Relay, Chronopost, Colissimo, Relais Colis, Vinted Go/InPost, DPD par les codes
  du PDF, unicité, nombre court). Rouge sur origin/main (10) et sous `MUTATION=un-symbole|sans-negatif|premier|
  texte-seul|sans-unicite`.
- `scripts/bancs/scanner-lecture.cjs` (caméra simulée, 390 tactile et 1512, clair et sombre) : un seul
  `getUserMedia`, 0 piste vivante après arrière-plan, résultat et fermeture ; rouge sur main (19). En CI, part 1.
- Hors CI et déjà rouges sur main : `scanner-colis-achats` (bouton `[data-colis-scanner]` caché), `scanner-retour`.
