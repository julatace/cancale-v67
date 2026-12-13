# 13 déc. 2026 — Publiée sans le filigrane VRM : VRM le dit et propose un N° (lot sans-filigrane)

Julien, 13 déc. : « quand VRM reconnaît qu'on a publié une annonce sans qu'elle passe par le filigrane VRM, je veux
qu'elle le dise et qu'elle propose un numéro attribué pour l'annonce. La personne dit oui ou non. Et après, du coup,
elle peut attribuer. Si par exemple elle met un numéro, par exemple 280 et qu'il est déjà pris, VRM lui dit et lui
propose autre chose. »

## ⚠️ Ce que ça remplace
SA décision du 13 déc. remplace, POUR CE CAS SEULEMENT :
- le N° neuf posé sans rien dire à une annonce dont aucune photo ne porte le filigrane (11 déc., studio-photo) ;
- la règle « aucune suggestion de N° » du 11 déc. (§5) : ici VRM PROPOSE un N°, et c'est SON « Oui » qui le pose.
Partout ailleurs, la règle du 11 déc. tient (aucune invitation à écrire un N°, aucun « C'est écrit »).

## La règle (`src/sansFiligrane.js`, pure)
- « Sans filigrane » se PROUVE : l'extension a lu toutes les photos (`photo_marque_{uid}.payload.sans`,
  `lireAnnoncesSansMarque`). Pas lu ⇒ rien n'est dit.
- La question ne vient que là où VRM aurait donné un N° NEUF : vente de la même annonce, même photo, N° réservé,
  article en attente, N° écrit, republication passent AVANT (bloc `<sans-filigrane>` dans `<numerotation-passage>`,
  après le bloc de la republication, helper `sansFiligraneDe`).
- Proposé : `prochainLibre` (le plus haut + 1, jamais un trou).
- SON N° : refusé s'il est déjà pris (pool, fiche, vente, garage, réservation) ⇒ « Le N° 280 est déjà pris » +
  « Prendre le N° 281 » ; refusé s'il est d'archive (« B… » toujours, ou un ancien N° de la coupure) ; vide ou mal
  formé ⇒ dit.
- Sa réponse est rangée (`vrm_sans_filigrane_reponses`, synchronisée, écrite tout de suite par `saveTout`) ; la
  numérotation la pose si le N° est encore libre (`auto:false`, `sansFiligrane:true`, jamais « à écrire ») ; pris
  entre-temps ⇒ redemandé en le disant.

## L'écran
- Ma journée : la tâche « Publiée sans filigrane : un N° ? » (`data-job="sans-filigrane"`, → Annonces).
- `src/FeuilleSansFiligrane.jsx` : l'article (photo, titre), « Publiée sans le filigrane VRM », « VRM propose le
  N° X » ; un plein « Oui, N° X » ; « Non, je choisis » ouvre le champ et le plein devient « Attribuer ».

## Preuves
- `scripts/bancs/sans-filigrane.cjs` (CI part 3) : 390/1512 clair/sombre, parcours « Oui » et « choisir »
  (280 pris ⇒ 281 proposé, B12 ⇒ archive, 300 ⇒ posé), la tâche disparaît ; rouge sur le code d'avant.
  Rouge sur le code d'avant (281 posé sans rien dire, aucune question) ; mutation « un N° pris accepté » ⇒ S3 rouge
  sur les 4 combinaisons.
- Cause d'un rouge trouvée au banc : `save` est différé, la numérotation relancée relisait l'ancienne réponse ⇒
  `saveTout`.
- `scripts/tests/sans-filigrane.test.mjs` : 6 tests (B12 refusé par la règle même).
- Audits de la numérotation verts : identite, numero-ecrit, numeros-a-ecrire-presents, numeros-masquees,
  numeros-sans-suggestion, numeros-nouvelles, lecteurs.

## Finition du design (13 déc., après « tu peux encore améliorer un peu le design »)

- Feuille : l'article et la raison sur UNE carte (le titre de la feuille dit déjà « sans filigrane », plus de bloc
  qui le répète) ; le N° proposé en PLAQUE GRAVÉE (`.n-sf-plaque`, la matière des N°, §7), arrivée 180 ms en
  échelle, rien si mouvement réduit. Banc S2 : la raison se juge sur `data-sf-dit` (plus sur un libellé) — vert.
- Tuto : cinq cases symétriques (une case vide à gauche répond au bouton de voix) ; voix en anneau fin.
- Banc `tuto-boite` : le décor pose `vrm_local_owner` (le navigateur est déjà à ce compte). Sans lui,
  `ensureLocalOwner` efface tout au démarrage et Bienvenue couvre l'écran à 390 px (rouge aussi sur fb179a1613 :
  un défaut du décor, pas de l'app). 84 verts.
