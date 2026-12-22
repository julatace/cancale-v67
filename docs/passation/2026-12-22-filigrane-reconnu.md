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
   reprise (`recreeDe`, `numeroRendu`). Le chemin exact de ce retour n'est pas établi (aucune ligne de journal : ce n'est
   pas une décision de numérotation ; le seul code qui recopie `numero` d'une autre copie est
   `fusionNumerosAuChargement`, quand la fiche du nuage n'a pas de N°).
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

## Preuves

`audit-numeros-filigrane.cjs` (SEULEMENT=B) : B4b (question après N° neuf, Oui, Non), B9 (extension sans la lecture :
aucun N° neuf à 27 h, puis le bon N° ; N° neuf au-delà de 72 h), B10 (fiche « reprise » recouverte ; garde-fous).
Rouge sur origin/main (5 rouges) ; 4 mutations nouvelles attrapées (`lecturePasSue`, `repriseSeule`,
`questionTardive`, `recreeBloque`).

## Geste de Julien

Aucune nouvelle extension (5.735 et plus lisent déjà la marque des nouvelles annonces). Après la mise en ligne de l'app :
Ma journée → « N° X republiée ? » → « Remettre le N° X ». Si le N° neuf revient encore après ce « Oui », le dire à une
session : le retour par fusion entre copies reste à prendre sur le fait.
