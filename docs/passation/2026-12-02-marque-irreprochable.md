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
Mesuré le 2 déc. (vrai Chromium + Pillow, 12 photos inventées). Les lignes `app-*` et `*+remarque` viennent du passage d'avant le commit « marque reposée ALIGNÉE » (792008bf3) ; l'audit A1 (corrélation 0,91) mesure ce dernier point.

| chaîne | groupe | avant (règle de main) | après (v2) | lectures fausses après (autre id / sans marque / autre vendeur) |
|---|---|---|---|---|
| `vinted-f800` | sites | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `vinted-f800-q70` | sites | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `vinted-468x624` | sites | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `leboncoin-1200` | sites | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `leboncoin-640-webp` | sites | 6/12 (50 %) | 11/12 (91.7 %) | 0 / 0 / 0 |
| `vestiaire-w1024-webp` | sites | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `vestiaire-carre-cadre` | sites | 1/12 (8.3 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `ebay-s-l1600` | sites | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `ebay-s-l500-webp` | sites | 6/12 (50 %) | 7/12 (58.3 %) | 0 / 0 / 0 |
| `cdn-avif-1000` | sites | 11/12 (91.7 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `jpeg50-1280` | compression | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `jpeg60-1280` | compression | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `jpeg90-444` | compression | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `webp50-1280` | compression | 9/12 (75 %) | 11/12 (91.7 %) | 0 / 0 / 0 |
| `avif35-1000` | compression | 7/12 (58.3 %) | 10/12 (83.3 %) | 0 / 0 / 0 |
| `navigateur-webp70` | compression | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `double-1280-800` | compression | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `triple-1280-1000w-800` | compression | 7/12 (58.3 %) | 11/12 (91.7 %) | 0 / 0 / 0 |
| `rogne-4-asym` | retouche | 10/12 (83.3 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `rogne-10` | retouche | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `rogne-15` | retouche | 0/12 (0 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `rogne-20` | retouche | 0/12 (0 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `rogne-20-coin` | retouche | 0/12 (0 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `carre` | retouche | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `tourne+1` | retouche | 0/12 (0 %) | 11/12 (91.7 %) | 0 / 0 / 0 |
| `tourne-2` | retouche | 0/12 (0 %) | 10/12 (83.3 %) | 0 / 0 / 0 |
| `redresse+3` | retouche | 0/12 (0 %) | 10/12 (83.3 %) | 0 / 0 / 0 |
| `tourne+5` | retouche | 0/12 (0 %) | 11/12 (91.7 %) | 0 / 0 / 0 |
| `quart-de-tour` | retouche | 0/12 (0 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `miroir` | retouche | 0/12 (0 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `renverse` | retouche | 0/12 (0 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `miroir+rogne10+tourne2` | retouche | 0/12 (0 %) | 9/12 (75 %) | 0 / 0 / 0 |
| `lumiere+20` | couleur | 9/12 (75 %) | 10/12 (83.3 %) | 0 / 0 / 0 |
| `lumiere-20` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `contraste+25` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `contraste-20` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `noir-et-blanc` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `saturation+50` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `chaleur` | couleur | 11/12 (91.7 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `gamma-0.8` | couleur | 11/12 (91.7 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `gamma-1.25` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `filtre-vif` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `nettete` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `flou-0.8` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `debruitage` | couleur | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `texte-autocollant-5` | ajout | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `texte-autocollant-12` | ajout | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `fond-uni` | ajout | 0/12 (0 %) | 1/12 (8.3 %) | 0 / 0 / 0 |
| `fond-texture` | ajout | 0/12 (0 %) | 0/12 (0 %) | 0 / 0 / 0 |
| `iphone-heic-jpeg` | appareil | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `photos-reenregistre` | appareil | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `copie-ecran` | appareil | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `republier-neutre` | republier | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `republier-regle` | republier | 0/12 (0 %) | 8/12 (66.7 %) | 0 / 0 / 0 |
| `republier-max` | republier | 0/12 (0 %) | 1/12 (8.3 %) | 0 / 0 / 0 |
| `republier-regle+remarque` | republier | 10/12 (83.3 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `republier-max+remarque` | republier | 8/12 (66.7 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `app-ameliorer+remarque` | app | 3/12 (25 %) | 7/12 (58.3 %) | 0 / — / — |
| `app-ameliorer-sans-remarque` | app | 1/12 (8.3 %) | 2/12 (16.7 %) | 0 / — / — |
| `republier-deux-fois` | republier | 10/12 (83.3 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `court-480` | taille | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `court-400` | taille | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `vinted-310x430` | taille | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| `court-300` | taille | 12/12 (100 %) | 12/12 (100 %) | 0 / 0 / 0 |
| **total** | | **516/768 (67.2 %)** | **694/768 (90.4 %)** | 0 / 0 / 0 sur 496 contrôles |

| photo | PSNR avant | PSNR après | SSIM avant | SSIM après | grain aplats avant | après |
|---|---|---|---|---|---|---|
| studio-blanc | 47.6 | 47.0 | 0.9941 | 0.9962 | 1.05 | 1.02 |
| studio-degrade | 46.5 | 47.2 | 0.9929 | 0.9962 | 1.20 | 0.99 |
| beton | 39.8 | 38.1 | 0.9957 | 0.9959 | 1.10 | 1.10 |
| parquet | 44.1 | 45.4 | 0.9937 | 0.9968 | 1.07 | 1.11 |
| sombre | 46.6 | 51.5 | 0.9930 | 0.9982 | 1.16 | 0.58 |
| surexpose | 47.8 | 47.6 | 0.9943 | 0.9963 | 1.05 | 1.19 |
| tissu | 40.2 | 38.0 | 0.9946 | 0.9952 | 1.03 | 1.15 |
| herbe | 39.8 | 37.9 | 0.9957 | 0.9961 | 1.07 | 1.21 |
| produit-ombre | 48.9 | 48.0 | 0.9959 | 0.9972 | 1.08 | 1.13 |
| beton-paysage | 40.0 | 38.1 | 0.9955 | 0.9958 | 1.04 | 1.18 |
| carre-beton | 40.3 | 38.4 | 0.9965 | 0.9968 | 1.02 | 1.09 |
| bruit-capteur | 39.8 | 41.1 | 0.9911 | 0.9957 | 1.09 | 1.21 |

Studio (améliorée+marquée vs améliorée sans marque) : PSNR min 40.0 dB (avant 45.6 dB)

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
