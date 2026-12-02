# 2 déc. 2026 — la marque des photos, version 2 (« irréprochable », extension 5.490.0, capacité `marqueforte`)

Julien (2 déc.) : « Le filigrane doit être irréprochable. » Puis : « pas reconnu à part la photo quand elle est modifiée » ;
« on ne doit pas retoucher nous, c'est l'app qui doit faire, et ça ne doit pas gâcher la photo » ; « on sélectionne les
modifications que quand on republie ». Branche `claude/marque-irreprochable`, partie de `claude/marque-cle-extension`
(#1600) : **à fusionner APRÈS #1600**.

## Ce qui a été mesuré AVANT (la règle de main, `filigraneCle.js` du 1er déc.)
Banc `scripts/bancs/marque-stress.cjs` (12 photos inventées, 60+ chaînes, vrai Chromium + Pillow) : 68,6 % de lectures sur
les chaînes de base. Tombait à 0 % : recadrage ≥ 15 %, toute rotation (même 1°), miroir, quart de tour, réglage photo de
Republier, fond changé ; 8 % sur la vignette carrée de Vestiaire ; 50 % sur WebP 500–640 px. Sa somme de 20 bits (10 essais
par image) laissait une lecture fausse possible d'environ 10⁻⁵ par image passant la synchro.

## Ce qui change
- **La règle** (`src/enAttente/filigraneCle.js`, version 2 ; la version 1 reste LUE) :
  tuile de G × G cases (G 16–19, case 6 ou 7 px normés, tirés de SA clé) ; chaque case = synchro (±1, clé) + un bit codé,
  brouillé et placé par la clé ; contenu = identifiant (20 bits) + somme À CLÉ de 40 bits ; code convolutif (K = 7,
  rendement 1/3, 133/171/165) décodé par Viterbi sur les valeurs souples. Lecture : autocorrélation (la tuile se répète ⇒
  période et angle), chaque grille candidate repliée et TRIÉE par la synchro de la clé (le décor périodique ne trompe plus),
  8 orientations (miroir, quart de tour), affinage ±0,4 % / ±0,15°, zone centrale en second essai. Masque de texture :
  plus d'énergie dans la texture, plancher des aplats proportionnel à leur luminance (loi de Weber).
- **Lectures fausses** : rendue seulement si la somme de 40 bits est juste ET la synchro ≥ 0,2 ; au plus 32 décodages par
  image ⇒ borne 32 × 2⁻⁴⁰ ≈ 2,9 × 10⁻¹¹ par image sans SA marque (photo sans marque ou d'un autre vendeur). Sinon « pas su ».
- **Version 1** : relue SEULEMENT pour l'identifiant d'un de SES dossiers marqués en v1 (`marquees`, `marqueId`, sans
  `marqueV`) — option `anciens`. Mesuré le 2 déc. en base : aucune clé `vrm_cle_marque`, aucun `marqueId` : aucune photo
  n'a été marquée en v1 ; la porte reste pour la sûreté. Les nouvelles fiches portent `marqueV: 2`.
- **L'app marque EN DERNIER** : `src/enAttente/marqueDossier.js` (pur, audité) — une photo AJOUTÉE dans le studio à un N°
  dont le dossier est marqué reçoit SA marque ; une photo REFAITE par l'app (Améliorer en un geste, détourage local,
  Photoroom) reçoit la marque en dernier (`toujours`) ; portant l'identifiant d'un AUTRE dossier ⇒ rangée telle quelle et
  dit (« Cette photo porte la marque d'un autre dossier. »), jamais une deuxième marque. Branché dans `StudioPhoto.jsx`.
- **Republier** (extension, `marqueApresReglage`) : le réglage photo unique de l'atelier (rotation, zoom, lumière,
  contraste, saturation) s'applique, PUIS la marque du dossier lue sur la photo d'origine est reposée sur les pixels réglés
  et RELUE avant l'envoi ; relue fausse ⇒ rien ne part (dit). Origine sans marque ⇒ rien n'est posé. Réglage neutre ⇒ la
  photo part telle quelle (déjà marquée). Aucun réglage par annonce ni « Varier » (§3, retirés).
- **Deux dossiers sur une annonce** : l'extension lit les photos 1 à 3 jusqu'à deux lectures ; deux codes différents ⇒
  « x » dans `photo_marque_*` ; l'app ne relie rien (pas su).
- **Une annonce sans marque** (photos prises hors de VRM) : aucune liaison par la marque ; la numérotation classique
  s'applique (« une annonce sans numéro en reçoit un »). Les autres identités (lien posé par SON toucher, référence écrite,
  transaction, SKU, suivi) restent inchangées.
- **Republiée** : la nouvelle annonce (nouvel identifiant) porte la même marque ⇒ `identiteEnAttente` rend le MÊME dossier
  et le MÊME N° ; l'ancienne encore en ligne ⇒ conflit, rien n'est relié (et `repriseNumero` garde son chemin par identité).

## Le tableau (banc `marque-stress.cjs`, avant = règle de main, après = version 2)
TABLEAU

## Valeurs servies par les sites (pas de téléchargement possible depuis cette machine : hôtes d'images refusés par le
## réseau du conteneur ; mesuré en base : 1 139 photos Vinted en `.jpeg`, vignettes 310 × 430, 468 × 624…, f800)
- Vinted : JPEG, grand côté 800 (`f800`), vignettes 70 × 100 à 624 × 428 — **mesuré en base** (formes seulement).
- eBay : `s-l1600` (1600 px), `s-l960`, `s-l500` ; JPEG ou WebP selon le navigateur — documenté (forums eBay, développeurs).
- Leboncoin : règles `ad-thumb`, `ad-image`, `ad-large` (tailles NON mesurées : 640 et 1200 px pris par hypothèse).
- Vestiaire : `/resized/w=1024` (lu par l'extension), `w=255`, `w=100` ; qualité non mesurée (WebP 75 pris par hypothèse).
- AVIF : servi par des CDN modernes ; aucune mesure propre aux sites (chaînes AVIF 35 et 50 en stress).

## Preuves
- `scripts/audit-marque-irreprochable.cjs` : G1 grille (recadrage 13 % décentré, 3°, zoom 1,4), O1 miroir et quart de
  tour, E1 correction d'erreurs (au niveau du code : ≥ 270/300 mots justes à σ = 1 ; une répétition seule ≈ 7 %), F1 aucune
  lecture sur 30 photos sans SA marque, F2 borne < 10⁻⁹, I1 20 photos identiques / 20 identifiants, V1 version 1 pour SES
  dossiers seulement, C1 copie de l'extension identique, S1 studio (ajoutée, déjà marquée, refaite, autre dossier, deux
  fiches), R1/R2 republiée, « x », annonce sans marque, Q1 invisibilité. `--mutation` : six mutations, toutes rouges.
- `scripts/audit-marque-cle-lue.cjs` : K1–K7 inchangés, **K8** (deux photos d'accord ⇒ code ; deux dossiers ⇒ « x ») ;
  mutation `desaccord-ignore` rouge.
- `scripts/bancs/marque-cle.cjs` (banc du 1er déc.) vert sur la version 2 ; mutations `cle` et `somme` rouges. Seuil S
  relevé de 0,05 à 0,15 : la tuile répète D ≥ 256 cases, deux signaux INDÉPENDANTS ont |r| d'écart-type 1/√D ≈ 0,06.
- `audit-identite` §23, `audit-coherence`, `audit-quoi-de-neuf`, `audit-traduction`, `npm run build` verts.

## Limites (ce qui ne peut pas être garanti, et pourquoi)
- **Une photo entièrement nouvelle** (prise hors de VRM, jamais passée par le studio) ne porte aucune marque : rien à
  lire ⇒ numérotation classique.
- **Fond changé par une autre application** après la marque : la marque ne reste que sur l'objet ; lecture rare (0–25 %).
  Dans VRM, une photo refaite est remarquée en dernier.
- **Photos très sombres sur fond uni** et **WebP très compressé ≤ 640 px** : la marque y est volontairement faible (on ne
  gâche pas un fond sombre) ⇒ lecture partielle.
- **Rotations libres** hors Republier (redresser à la main de 3–5°) : au mieux (66–75 % selon la photo).
- Valeurs exactes de Leboncoin / Vestiaire (taille, qualité, WebP/AVIF servis) non mesurées : hôtes d'images injoignables
  depuis la machine de travail.
- Ce n'est pas une signature cryptographique : la somme de 40 bits (mélange murmur3 de SA clé) protège contre le hasard,
  pas contre quelqu'un qui aurait SA clé.
- §3 tenu : aucune modification « anti-doublon » ; la marque identifie SES photos, rien d'autre.

## Gestes de Julien
- Installer l'extension **5.490.0** (après la fusion de #1600 puis de cette branche).
