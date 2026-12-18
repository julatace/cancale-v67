# 18 déc. 2026 — Republier : le choix au lancement (ext. 5.705.0, `repubchoix`)

## La demande

Julien, 18 déc. :

> « Republication, ça marche, mais par exemple, tu vois, ça prend 12 minutes à mettre en brouillon. Donc, je pense qu'au moment
> de la publication, on peut demander à la personne si elle veut que VRM publie tout de suite ou alors que passe de brouillon à
> en ligne ou simplement qu'elle veut republier directement brouillon. »
> « et qu'après c'est elle qui le fasse manuellement, tu vois. Et là du coup c'est de en ligne à brouillon et pas de en ligne à
> en ligne, donc republier. »

## Ce qui est livré

**L'app** (`src/agir/ChoixRepublier.jsx`) : « Republier » ouvre toujours la même feuille. Sous « Automatique », trois rangées, UN
toucher :

| rangée | mode de la commande | ce que fait l'extension |
|---|---|---|
| « Publier tout de suite » (`auto-vite`) | `vite` | coffre → brouillon → suppression → mise en ligne après **45–75 s tirées au hasard** (`delaiPublicationMs(0)`, jamais fixe) |
| « Brouillon, puis en ligne » (`auto-enligne`) | aucun | la séquence de toujours, mise en ligne après SON délai (15 min par défaut, tiré autour) |
| « Laisser en brouillon » (`auto-horsligne`) | `horsligne` | coffre → brouillon → suppression, **rien en ligne** (`versBrouillon`) ; il publie lui-même le brouillon |

- Les trois suppriment l'ancienne : chacune passe par l'écran de confirmation (l'ordre dessiné ; trois pas pour « laisser en
  brouillon », sans « en ligne »). Rien ne part avant SON « oui ».
- « Laisser en brouillon » dit sur la rangée ET à la confirmation : « Hors ligne jusqu'à ce que tu publies. »
- Le dernier choix est retenu (`vrm_republier_mode`) : la rangée porte la coche, la feuille s'ouvre quand même.
- « Tout de suite » et « laisser en brouillon » demandent la 5.705 (geste `republierChoix`, `peutAgir.js`) : une extension plus
  ancienne ignorerait le mode (et publierait). Elles sont alors éteintes, avec « Mets l'extension à jour ».
- Textes ≤ 8 mots, `tr()` dans les 5 langues ; ligne « Quoi de neuf » `republier-choix`.

**L'extension 5.705.0** :
- `modeRepubLancement` (background.js) traduit le mode pour `recreerVinted` ; `adistCommande` (même règle dans `src/aDistance.js`)
  accepte `vite` et `horsligne`, refuse tout autre mode.
- Le panneau « Republier » (vrm-badge.js) : la même question en UNE rangée de pilules (« Tout de suite · Brouillon, puis en ligne ·
  Laisser en brouillon »), retenue dans `vrm_repub_choix` avec SON délai.
- Aucun garde-fou touché : ordre coffre → brouillon → suppression → mise en ligne, gardes, plafonds, pauses, compte de l'onglet.

## Ce qui a changé de sens

L'ancienne voie « En ligne → brouillon, tu valides ensuite » (15 déc., `repubmodes` : le brouillon seul, l'ancienne restait en
ligne) n'est **plus proposée dans la feuille** : Julien veut trois choix, et « laisser en brouillon » retire l'ancienne. Les
brouillons qui attendaient déjà se valident toujours (« Brouillons à valider », mode `valider`, inchangé).

Les contrôles qui jugeaient cette voie ont été **remplacés**, pas retirés :
- `audit-republier-choix` C2–C4 : les trois voies, chacune par SA confirmation, avec SON mode (+ C4b l'ordre sans mise en ligne) ;
- `audit-republier-modes` M8–M9 : mêmes intentions sur les nouvelles voies ; ses mutations visent les nouvelles lignes ; M1–M7
  (extension : brouillon qui attend, valider) inchangés ;
- banc `republier-modes` M2–M7 : sans extension tout éteint ; connecté les trois permises dans l'ordre ; « laisser en brouillon »
  confirmé ⇒ UNE commande `horsligne` ; retenu et coché à la réouverture ; « brouillon puis en ligne » ⇒ commande sans mode ;
  « tout de suite » ⇒ commande `vite` ; **M4b** : extension 5.663 ⇒ « tout de suite » et « laisser en brouillon » éteintes.

## Preuves

- `scripts/audit-republier-lancement.cjs` (nouveau) EXÉCUTE le vrai `background.js` : L1 délai 45–75 s, deux tirages différents ;
  L2 SON délai ; L3 aucune mise en ligne, rien de planifié ; L4 la commande à distance ; L5 la feuille ; L6 le panneau.
  26/26 ici ; **20 rouges sur `claude/train-18dec`** ; `--prouve` : 8 mutations, toutes rouges.
- `audit-republier-modes --prouve` : 10 mutations, toutes rouges.

## En plus : la nouvelle annonce retrouvée au RETOUR dans VRM (republier à la main, #2234)

Le banc `annonces-actions` (M « la nouvelle retrouvée SEULE par la marque ») était rouge en CI depuis #2234 : les marques
lues par l'extension (`photo_marque_{uid}`) n'étaient lues qu'à l'ouverture de l'écran. Il republie sur Vinted puis revient
dans VRM : rien ne se relisait. Désormais `src/ecrans/Comptabilite.jsx` relit les marques quand la page redevient visible
(20 s au moins entre deux lectures ; une lecture ratée garde les marques déjà lues). Rouge en CI sur 6403612388, vert ici.
`audit-agir-boutons` : la porte jugée est celle des nouvelles voies (`choixOk = autoOk && jC.ok`).
