# 16 décembre 2026 — Le filigrane version 3 : irrégulier, plus sûr, invisible (lot filigrane-irregulier)

Julien : « fais tout parfaitement », « chaque article reconnu, pour chaque utilisateur ». La marque sert à **VRM pour
reconnaître SES articles** (photo republiée, e-mail de vente) ; elle n'est **pas** un moyen de déjouer la détection des
doublons de Vinted (CLAUDE.md §3 le refuse) — le commentaire de `src/enAttente/filigraneCle.js` le dit.

## Ce qui change

- **`src/enAttente/filigraneCle.js`, version 3 (posée par défaut, `VERSION_MARQUE = 3`)** ; la 2 et la 1 restent posables
  et lisibles. Lecture : v3 d'abord, puis v2, puis v1 (`lireMarqueCle`).
  - **Aucune tuile, aucune grille** : 97 directions tirées de la clé, case par case, sur une grille absolue (1 synchro +
    96 éléments du mot de code de l'identifiant), bosses cos² sans bord. Masque perceptuel : fort dans la matière, presque
    rien sur les aplats et le ciel.
  - **Couche « vignette »** (cases = 1/50 de la largeur, 3 px dans la vignette 150 × 210 de l'e-mail) posée en *informée* :
    le contenu de la photo est compensé (système de Gram pondéré), l'amplitude τ cherchée pour tenir 43,5 dB. Quand même
    τ minimal dépasse la cible (contenu très brouilleur, mesuré 1 photo sur 36), elle prend tout le budget jusqu'au plancher.
  - **Couche fine** (cases 3 fois plus petites, même mot de code, sans compensation) : elle se lit sur une photo
    **recadrée** (recherche d'échelle et de décalage). Sur un fond noir pur ou blanc pur, l'article porte d'autant plus
    (renfort 1/√part, au plus ×2,5, toujours dans le budget).
  - **Ombres** : rampe d'amplitude, décalage par bande pour que la moyenne ne monte jamais (le noir reste noir).
  - **Décision** : décodage parmi les 2^20 identifiants ; lu seulement si la borne de Chernoff (2^20 identifiants × 2^12
    choix de signes) est ≤ 10⁻¹⁰, l'écart du second et la porte de synchro tenus. Faux positif théorique : ≤ 10⁻¹⁰ par
    géométrie essayée, ≤ 3 × 10⁻⁹ par photo (≤ 30 géométries), et le serveur exige en plus UNE fiche ouverte marquée qui
    porte cet identifiant (`dossierDeLaMarque`). C'est mieux qu'une somme de contrôle (CRC) : le mot de code entier est
    une empreinte à clé de l'identifiant (76 éléments de redondance) ; une lecture abîmée ne ressemble à aucun mot et rend
    « rien » (banc : 64 photos corrompues, 15 encore lues justes, 0 fausse).
  - **Accord des photos d'une annonce** (`accordMarques` → `accordV3`) : quand aucune photo ne se lit seule, leurs
    coefficients s'additionnent (tables |Σ ± y| par octet, la borne comptant 2^(20 + 12 n) hypothèses). Banc : vignettes
    JPEG 30, aucune photo lue seule, 8/8 annonces par l'accord, 0 faux. Deux photos qui disent deux identifiants ⇒ rien.
  - **Photo de 12 Mpx** : calculée sur une copie réduite (≤ 2 Mpx) et rendue à sa taille (bornes et PSNR de la vraie photo).
- **Clé par vendeur** : la même `vrm_cle_marque` qu'avant, aucun nouveau secret. Une photo marquée par A ne se lit
  jamais avec la clé de B (366 essais, même photo, même identifiant).
- **`src/enAttente/photos.js`** : `marquerPhotosCle` pose dans un Web Worker (le geste `marquer` de
  `src/republierMainTravail.js`, inchangé) ; sans Worker, ici entre deux photos.
- **Extension 5.668.0** : la règle recopiée (`<filigrane-cle-regle>`, `audit-marque-cle-lue --recopie`), `soft3` passé à
  l'accord des photos ; lecture dans le service worker (hors de toute page).

## Mesures (photos INVENTÉES dans le dépôt ; deux vraies photos restées hors dépôt)

| | v2 (avant) | v3 |
|---|---|---|
| vignette d'e-mail, 36 photos, JPEG 90 / 80 / 70 (chaîne Vinted) | 31 / 26 / 20 | **36 / 36 / 36** (inventées) ; 36 / 35 / 35 avec les 2 vraies |
| pleine taille | 36/36 | 36/36 |
| lectures fausses | 0 / 216 | **0 / 1 138** |
| spectre du résidu : raie / médiane de l'anneau | 53 à 280 | 21 à 31 (aucune raie) |
| écho d'autocorrélation (tuile répétée) | 0,62 à 0,76 | 0,05 à 0,08 |
| PSNR min | ≥ 40 | 42,2 à 42,5 |
| luminance moyenne | | −0,03 niveau |
| netteté (variance du laplacien) | | ≥ 0,999 |
| `audit-numeros-filigrane` L (3 photos, 7 chaînes, 2 clés) | 96/98 + noir0 6 % toléré | **98/98** |

**Vitesse (mesurée, Chromium, processeur ralenti ×4)** : 1200 × 1600 : v2 0,45 s, v3 1,9 s par photo ⇒ **+29 s pour 20
photos** ; 12 Mpx : v2 2,4 s, v3 7,5 s par photo. Hors de l'écran (Worker) : l'interface ne gèle pas, mais c'est plus long
que la cible (~5 s pour 20). La pose est déjà faite une fois, à la taille finale. Pistes non faites : plusieurs Workers en
parallèle dans Republier (photos indépendantes), ou poser pendant que la photo suivante se règle.

**Limites mesurées, dites** :
- L'e-mail ne donne que la vignette 150 × 210 signée ; une autre taille du même fichier n'est **pas** demandable : la
  signature `?s=` est liée à la taille (mesuré : la même adresse en `f800` ou `150x210` avec la signature de `310x430` ⇒
  404). Rien n'est fabriqué.
- Une capture d'écran très haute (1206 × 2622) ne se lit plus en JPEG 80/70 sur la vignette (97 × 210 px).
- Un contenu de synthèse très lisse à 12 Mpx (sinusoïde pure) : la marque ne s'y lit pas (rien de faux, « pas su »).
- La 1re photo filigranée d'une annonce décide toujours (règle de Julien, 11 déc., `marquePremiere`) ; « lire toutes les
  photos et exiger qu'elles disent toutes la même chose » coûterait 20 lectures par annonce sur un budget de 20/h : pas fait.

## Bancs

- `scripts/audit-filigrane-v3.cjs` (nouveau, dans les audits lourds) : R irrégularité, V invisibilité, L lectures (dont
  12 Mpx), A accord, F 1 138 témoins, C compatibilité v1/v2, E e-mail. Rouge sur main (la v3 n'existe pas) ; `--prouve` :
  7 mutations (porte de synchro et écart du second : ceintures, la borne décide seule — non listées).
- `audit-numeros-filigrane`, `audit-marque-cle-lue`, `audit-vente-email-marque`, `audit-republier-main`, `audit-identite`,
  `audit-attente-photos`, `audit-reglages-donnees` : verts.

Geste de Julien : installer l'extension 5.668.0.
