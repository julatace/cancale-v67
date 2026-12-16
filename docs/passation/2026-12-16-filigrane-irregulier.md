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
  - **Toute photo de plus d'1 Mpx** (`PIX_TRAVAIL_V3`) : masque et pose informée calculés sur une copie réduite (≤ 1 Mpx),
    puis rendus à sa taille (bornes « le noir reste noir » calculées à la volée, ombres, PSNR de la vraie photo) ; le budget
    restant à pleine taille va à la couche fine (×1,6 au plus, plancher tenu).
- **Clé par vendeur** : la même `vrm_cle_marque` qu'avant, aucun nouveau secret. Une photo marquée par A ne se lit
  jamais avec la clé de B (366 essais, même photo, même identifiant).
- **Vitesse** : `src/travailPool.js` — plusieurs Workers (cœurs − 1, 4 au plus, 2 sur iPhone/iPad), un budget de pixels en
  cours (iPhone 13 Mpx : une photo de 12 Mpx à la fois ; ailleurs 40 Mpx) ; `Republier.jsx` (préparation) et
  `photos.js` (`marquerPhotosCle`, « n sur N » à chaque photo) préparent les photos EN MÊME TEMPS, rangées dans leur ordre ;
  toile rendue (`width = 0`) après chaque photo. Ce qui ne dépend que de la clé et de l'identifiant est gardé (forme de la
  clé, directions fines, motif fin d'un identifiant : les 4 derniers). Boucles : tableaux typés, champ évalué ligne par
  ligne sans tableau plein, `decaler` et l'estimation du PSNR sur des points de mesure, UNE écriture de l'image.
- **Extension 5.671.0** : la règle recopiée (`<filigrane-cle-regle>`, `audit-marque-cle-lue --recopie`), `soft3` passé à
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

**Vitesse (mesurée)** — 20 photos inventées 1200 × 1600, pose + relecture dans des Workers, Chromium sur 4 cœurs
(`scratchpad`, hors dépôt) :

| | v2 aujourd'hui (1 Worker) | v3, 1 Worker | v3, 3 Workers | v3, 2 Workers (iPhone) |
|---|---|---|---|---|
| CPU ×1 | 4,0 s | 7,7 s | **4,5 s (+0,5 s)** | |
| CPU ×4 (CDP) | 5,4 s | 9,3 s | **8,7 s (+3,3 s)** | 8,5 s (+3,1 s) |

Le ralenti ×4 de Chromium ne ralentit pas pleinement les Workers : sur un téléphone vraiment 4 × plus lent, compter
≈ ×4 sur la ligne ×1 (v2 ≈ 16 s, v3 en parallèle ≈ 18 s) ; sur un seul cœur, v3 reste ≈ 2 × v2. Node, une photo :
1200 × 1600 v3 0,22 s (v2 0,09 s), 12 Mpx v3 0,8 s (v2 0,57 s). Mémoire 12 Mpx (pic du Worker) : photo + copie + ombres
≈ 110 Mo + ≈ 45 Mo de calcul réduit (les bornes et la luminance à pleine taille, 96 Mo, ne sont plus gardées) ; pic du
processeur de rendu mesuré, 4 photos de 12 Mpx : v2 1 Worker 1,7–2,3 Go, v3 1 Worker 1,5 Go, v3 2 Workers 1,0–2,4 Go
(mesure bruitée par le ramasse-miettes) ; sur iPhone une seule 12 Mpx à la fois (budget), aucun plantage attendu de plus
qu'avec la v2 — pas mesuré sur un vrai iPhone.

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

Geste de Julien : installer l'extension 5.671.0.
