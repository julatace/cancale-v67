# 22 déc. 2026 — Le filigrane lu APRÈS un N° neuf (branche `claude/filigrane-reconnu-22dec`)

Julien : « dans l'application elle reconnaît bien les filigranes, mais j'ai posté une annonce sur Vinted et elle n'a pas
dit "c'est l'annonce que tu as republiée" : elle a attribué d'office un nouveau numéro ». Il avait publié, dans l'app
Vinted, les photos filigranées par « Republier à la main ».

## Ce qui s'est passé (mesuré en lecture seule sur la vraie base ; aucune donnée réelle ici)

1. L'extension installée ce jour-là était antérieure à 5.735 (`marquesrelevees`) : elle ne lisait la marque d'une
   NOUVELLE annonce que s'il restait sur un onglet vinted.fr calme. La marque n'a pas été lue pendant plus d'un jour.
2. L'app attendait la lecture 24 h au plus (`echuQ`, règle des questions). À 24 h pile, un N° neuf a été posé.
3. La nouvelle extension (5.743) a lu la marque quelques heures après : la reprise a remis le bon N° (journal
   « reprise »), puis une fusion entre copies (appareil / nuage) a ramené le N° neuf tout en gardant les traces de la
   reprise (`recreeDe`, `numeroRendu`). **Le chemin exact (trouvé ensuite, commit 38bc851)** : la reprise 407 → 267 faite
   sur l'appareil n'est pas arrivée au nuage (envoi des numéros refusé) ; « Recharger » (`memoriserSaisies` /
   `rejouerSaisies`, App.jsx) a remis la copie du nuage (407) puis rejoué les saisies de l'écran — ses traces de reprise
   (`recreeDe`, `numeroRendu`, `relie`) mais PAS son N° (une saisie de numéro n'est jamais rejouée). Résultat : une fiche
   « reprise » sous le N° neuf rendu, que plus aucune règle ne revoyait.
4. Une fiche marquée `recreeDe` n'était plus jamais revue (ni `repriseNumerosRecreation`, ni le filet
   `reprenableParMarque`) : elle restait bloquée sur le N° neuf. L'hypothèse de Julien (« plus de recherche après le
   N° d'office ») était vraie pour cet état.

## Ce qui change (src/republierMain.js, src/repriseNumero.js, Comptabilite.jsx, App.jsx `RepublieeHost`)

- **`attenteRepubEchue`** : la nouvelle d'un suivi « Republier à la main » attend 24 h si l'extension de CE navigateur
  sait lire la marque (`extSait('marquesrelevees') === 'ok'`), sinon jusqu'à la fenêtre du suivi (72 h) : « pas su » ne
  vaut pas « lu sans marque ». Sans date de mise en ligne ⇒ échue (comme avant). Remplace `!echuQ(it)` dans
  `<repub-main-attente>`.
- **`reprisesSansToucher`** : un lien seulement DÉRIVÉ de la marque ne change plus un N° déjà posé ; l'extension
  (brouillon, coffre) et SON clic (`nouvelId` rangé dans le suivi) restent des identités prouvées. Une nouvelle sans N°
  garde la reprise automatique (cas normal, B1–B4, S4 inchangés).
- **`marqueTardive`** (`<marque-tardive>`) : N° posé tout seul (pas à la main, pas en attente, pas vendu), marque lue =
  celle d'UN suivi ouvert de CE compte, N° différent ⇒ proposition `raison: 'marque-tardive'` dans la feuille des
  republiées et Ma journée : « Cette annonce est la N° X republiée » · « Remettre le N° X » · « Non, garder N° Y ».
  Jamais si l'ancienne est encore présente, si le N° est porté par une autre annonce présente ou pris par une vente,
  si deux suivis portent la marque, ou après SON « Non » (`vrm_republie_reponses`). `cleNum` partout.
- SON « Oui » écrit le lien (`vrm_repub_main[ancien].nouvelId`, `origine: 'marque'`) ; la reprise remet le N°. Le N°
  neuf reste brûlé (jamais redonné).
- `repriseNumerosRecreation` : une fiche `recreeDe` = CETTE ancienne dont le N° a été recouvert se reprend quand le
  lien est prouvé (avant : jamais revue).

## Le retour 267 → 407 (reprise du 22 déc.)

- **Corrigé à la source** : `memoriserSaisies` garde le N° de la reprise à part (`__reprise`) ; `rejouerSaisies` ne le pose
  QUE si le nuage porte exactement le N° neuf rendu, sinon les traces de la reprise ne sont pas rejouées (jamais une fiche
  qui se contredit).
- **Filet** : `reprisesRecouvertes` (src/repriseNumero.js, appelé par la numérotation de Comptabilite.jsx) — une fiche
  `recreeDe` qui porte de nouveau `numeroRendu.de` revient au N° de l'ancienne (mêmes gardes que la reprise : posé à la main,
  ancienne en ligne, N° pris par une autre annonce ou une vente, N° d'archive ⇒ rien). Le N° neuf reste brûlé.
- **Deux appareils** (B12) : A reprend 407 → 267 et le nuage l'a reçu ; B, resté sur la copie à 407, recharge : le vrai
  `fusionNumerosAuChargement` garde 267 (le nuage gagne quand les deux portent un N° ; la reprise de la file d'envoi passe
  par la même fonction) ; « Recharger » sur B sans saisie ne rejoue rien ; la numérotation de B laisse 267 ; le pool garde 407.

## Ce que Vinted fait aux photos — MESURÉ (banc `scripts/bancs/filigrane-vinted-chaine.cjs`)

60 photos INVENTÉES (procédurales, 1080 à 2000 px), 20 annonces de 3 photos, chacune SA clé et SON identifiant, marquées par
la vraie règle (version 3), puis chaque transformation, puis la vraie lecture (`lireMarqueCle`, celle de l'extension) ;
« annonce » = la décision de l'extension sur ses 3 photos (`accordMarques`). WebP encodé et décodé par le Chromium du banc.

| transformation | photo lue juste | annonce reconnue | lue fausse |
|---|---|---|---|
| référence (JPEG 92) · EXIF ajouté puis retiré · JPEG 85 et 70 pleine taille | 59/60 (98 %) | 20/20 | 0 |
| JPEG 85 largeur 1600 · JPEG 80 largeur 1024 · JPEG 75 et 70 largeur 800 | 59/60 (98 %) | 20/20 | 0 |
| WebP 75 largeur 800 (la forme servie par Vinted), 1024, 1600 · app téléphone puis f800 WebP | 59/60 (98 %) | 20/20 | 0 |
| recadrage 3 % ou 8 % puis f800 JPEG 75 | 55/60 (92 %) | 19/20 (95 %) | 0 |
| cadre 3:4 imposé (recadrage fort d'une photo paysage/carrée) puis f800 WebP | 35/60 (58 %) | 14/20 (70 %) | 0 |
| miniature 310 px · miniature 150 × 210 | 59/60 · 58/60 | 20/20 | 0 |

Témoins sans marque : 0/20 lus. **Aucune lecture fausse sur 1 020 lectures.**
- **Vinted n'abîme pas la marque** : recompression JPEG 70 à 85, réduction à 1600 / 1024 / 800 px, WebP, EXIF retiré
  (la marque est dans les pixels), miniatures : la lecture ne bouge pas. La photo jamais lue (1/60, aussi sans transformation)
  est une photo presque unie, où la marque reste faible pour rester invisible ; son annonce est reconnue par les deux autres.
- **À quelle taille l'extension lit** : l'image telle que Vinted la sert (f800 : 800 × 1067 pour une photo 3:4), ramenée en
  interne à 512 px sur le petit côté ; même une miniature de 150 × 210 se lit.
- **La seule faiblesse mesurée est un recadrage FORT** (changer le cadre d'une photo paysage en 3:4) : il n'arrive que si le
  vendeur recadre lui-même dans l'app. Rien n'a été changé dans la lecture (la rendre plus tolérante demanderait de chercher
  plus d'échelles et de décalages, donc plus de temps et plus de risque de lecture fausse, et une nouvelle extension) ; la
  marque n'a pas été rendue plus visible ; aucun lien par ressemblance d'image n'existe ni n'a été ajouté.
- Le banc dure ~25 min sur une machine chargée (`N=` pour moins de photos) ; il relance le navigateur si un onglet est tué
  sous la pression mémoire.

## Preuves

`audit-numeros-filigrane.cjs` (SEULEMENT=B) : B4b (question après N° neuf, Oui, Non), B9 (extension sans la lecture :
aucun N° neuf à 27 h, puis le bon N° ; N° neuf au-delà de 72 h), B10 (fiche « reprise » recouverte ; garde-fous).
Rouge sur origin/main (5 rouges) ; 4 mutations nouvelles attrapées (`lecturePasSue`, `repriseSeule`,
`questionTardive`, `recreeBloque`). Reprise du 22 déc. : B11 (« Recharger » après une reprise refusée), B12 (deux appareils),
B13 (deux suivis à la même marque ⇒ collision — la mutation `collision` passait inaperçue avant B13) ; mutations
`rejouerReprise`, `recouverte`, `nuageGagne`.
`--mutation=toutes` : 19/21 au premier passage — `source` et `renfort` passaient. Cause : **B5 à B8 avaient disparu de l'audit**
dans la découpe de la session d'avant (dont B6, qui exécutait `marqueDeLaSource`) ; ils sont rétablis tels quels, plus B14
(l'identifiant suit l'article, disputé ⇒ null) et un contrôle L (marque VERSION 2 sur fond noir pur lue après Vinted 800 px
JPEG 70 : 4/4 ; sans `renfortV2`, 3/4). Les deux rougissent maintenant ⇒ 21/21. (Sur origin/main, `renfort` n'était
attrapé que par la copie app ≠ extension, pas par une lecture.)
Feuille « marque tardive » : banc `accompagnement` (`numero.marque-tardive`, `numero.republie`), 390 et 1512, clair et
sombre : vert, 7 moments, captures regardées (avant/maintenant, « Remettre le N°892 », « Plus tard », « Non, garder N°903 »).

## Geste de Julien

Aucune nouvelle extension (5.735 et plus lisent déjà la marque des nouvelles annonces). Après la mise en ligne de l'app :
Ma journée → « N° X republiée ? » → « Remettre le N° X ». Si le N° neuf revient encore après ce « Oui », le dire à une
session (les chemins connus sont fermés et prouvés par B11, B12 et le filet `reprisesRecouvertes`).
