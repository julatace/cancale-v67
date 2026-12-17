# 17 déc. 2026 — Annonce publiée sans filigrane : « N° posé tout seul »

## La décision

Le 17 déc., on a posé directement la question à Julien. Le 13 déc., VRM proposait un N° (« VRM propose le N° 281 / Oui / Non, je
choisis ») ; le 11 déc., il avait demandé « aucune suggestion d'écrire un N° ». On lui a demandé comment trancher. Sa réponse,
mot pour mot : **« N° posé tout seul »**.

Donc une annonce lue SANS filigrane (l'extension a lu toutes ses photos, aucune ne porte la marque) et qui n'a pas de N°
reçoit le prochain N° libre, comme toute annonce neuve :

- règle (a) de CLAUDE.md §5 : `prochainLibre`, en partant du plus haut, jamais un trou ;
- aucune question, aucune feuille, aucune rangée « À régler » ;
- le N° se lit dans la fiche de l'article, où Julien le change à la main s'il veut.

## Ce qui ne change pas

- **Un N° déjà posé ne change jamais.** Une annonce sans filigrane qui porte déjà un N° le garde. Le N° posé tout seul est
  marqué `sansFiligrane: true` : `reprenableParMarque` (src/reconnu/regle.js) ne le reprend donc jamais ensuite.
- **L'identité passe toujours avant un N° neuf** : vente, même photo, référence, N° écrit, republication, filigrane reconnu.
  « Pas su » reste « pas su » sur l'IDENTITÉ : on ne devine jamais de quelle annonce il s'agit.
- **Une réponse donnée à l'ancienne question reste sa saisie.** Elle est dans `vrm_sans_filigrane_reponses` (par exemple
  « oui, le 300 »). Elle est posée si ce N° est encore libre ; sinon, c'est le N° neuf, et rien n'est demandé.

## Ce qui a été retiré

- `src/FeuilleSansFiligrane.jsx`, ses styles (`.n-sf-*`) et ses textes (`sf.*`, dans les 5 langues).
- La rangée « Publiée sans filigrane : un N° ? » et sa publication pour Annonces · À régler.
- La nouveauté du 13 déc. « Publiée sans filigrane : VRM propose un N° », remplacée par « Sans filigrane : le N° se pose seul ».
- L'attente ajoutée dans #2203 (D4, ci-vrai-design) : pas de N° neuf tant que la lecture des marques n'était pas arrivée. Elle
  n'a plus de raison d'être : le N° est le même, avec ou sans filigrane.

## La règle et ses preuves

| où | quoi |
|---|---|
| `src/sansFiligrane.js` `decisionSansFiligrane` | sans réponse ⇒ `neuf` ; « oui, N » encore libre ⇒ `poser` ; sinon `neuf` |
| `src/ecrans/Comptabilite.jsx` `<numerotation-passage>` | le N° neuf, `sansFiligrane: true` |
| `scripts/tests/sans-filigrane.test.mjs` | la règle |
| `scripts/bancs/sans-filigrane.cjs` | dans la vraie app, à 390 et 1512, en clair et en sombre (S1 à S6 ci-dessous) |

Ce que vérifie le banc :

- **S1** : 281 est posé tout seul.
- **S2** : 150 et 127 ne bougent pas.
- **S3** : aucune question.
- **S4** : le N° n'est posé qu'une fois (rechargement, pool).
- **S5** : la rangée d'Annonces dit 281.
- **S6** : l'ancienne réponse « oui, le 300 » est respectée.

C'est un changement de produit décidé par Julien, pas un banc affaibli. Sur le code d'avant, le banc est rouge : il y avait une
question et aucun N° n'était posé.

Sans rapport avec ce changement : `src/republierMain.js` garde sa proposition « republiée ? », une question d'IDENTITÉ (quelle
ancienne annonce), pas une invitation à écrire un N°.
