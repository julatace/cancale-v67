# 28 nov. — Boutons et données (lot `boutons-donnees`, branche `claude/boutons-donnees`)

Captures de prod de Julien (28 nov., thème sombre). Ce lot en reprend un premier passage (accessibilité, bancs
`donnees-texte`, `boutons-inventaire` D14/D15, `accessibilite-constats`) et livre les priorités A à D.

## A. Ventes · « À envoyer » à l'ordinateur : la colonne « ⋯ » coupée

- La date limite passe sur deux lignes courtes (« avant le 3 déc. » / « dans 5 j »), le nom du transporteur se réduit à
  son logo quand la place manque (nom au survol), la colonne « Site » et les mots de « Achat » se replient sous 980 px de
  cadre, et la colonne ⋯ reste collée au bord droit (`position: sticky`) en dernier recours. `src/natif/tableau.css`,
  `src/natif/ecrans/Ventes.jsx`.
- Banc `scripts/bancs/ventes-largeur.cjs` : 1280 · 1440 · 1512, clair et sombre, À envoyer et En route, volet fermé et
  ouvert, avec les mots longs de la prod posés dans les cellules : aucun défilement horizontal, chaque ⋯ touchable. Vert.

## B. « 8 à envoyer » doit être vrai

Mesuré en lecture seule sur sa base (projections scalaires) :
- `harvest_*_orders_sold` : **dernière écriture le 23 nov. 07:13** pour tous les comptes, alors que dressings, messages,
  profil, porte-monnaie sont relus le 28 nov. ⇒ l'extension ne relit plus « Mes ventes » depuis 5 jours. « À confirmer :
  Vinted pas relu » est donc VRAI (règle `fraicheurVentesColis`, 24 h). Cause côté extension (hors de ce lot, extension
  non modifiée) ; geste pour Julien : ouvrir « Mes ventes » sur vinted.fr avec chaque compte.
- Les ventes d'après le 23 nov. ne sont connues que par l'e-mail du bordereau (`email_bord_*`) ; leurs départs sont
  prouvés par `depart_*` (transporteur) quand ils existent — la règle `toShip` les retire déjà (`partiParPreuve`).
- Corrigé :
  1. **Une seule source pour « bordereaux prêts »** : la tuile d'Aujourd'hui lit le nombre que le bouton « Imprimer N »
     de Ventes ferait partir (`resumeLot(lignesLotTous()).partent`, publié `vrm_colis_prets.lot`), sinon « pas su » —
     plus jamais « aucun bordereau prêt » sur une lecture absente. `src/ecrans/Comptabilite.jsx` (tuile `envoyer`).
  2. L'écran natif n'efface plus les prêts quand l'ancienne case « À envoyer » de la grille n'est pas posée (`!designV2`).
  3. « À confirmer : Vinted pas relu » n'est plus écrit sous chaque ligne (§7) : UNE note en tête de la liste, par compte,
     avec l'âge de la plus vieille lecture et le geste (`NoteAConfirmer`, `data-vn-note-a-confirmer`). Les rangées gardent
     `data-vn-a-confirmer`. `src/ventes/modeleVentes.js` porte désormais `{ compte, heures }`.

## C. Aujourd'hui

- « Dernières ventes » : la photo d'une vente Vinted vient des MÊMES sources que la liste de Ventes
  (`photosVenteVintedCandidates` par identité, puis `photoVenteParTx`, puis la photo publiée par Ventes) — la liste des
  ventes de Vinted n'a la photo que d'une vente sur quatre.
- Graphique : la valeur du jour s'affiche dans une bulle au-dessus de son point au survol, au toucher et aux flèches
  (`GrapheJours` : `bulle`, `actif`, `onQuitter`) ; un jour pas lu dit « pas lu », la courbe reste coupée (jamais 0).
- Bénéfice : `vrm_benefice_jours` est publié par le composant monté sur Aujourd'hui (mesuré : publication du 28 nov.
  16:05) ; « — 15 prix manquants » ouvre la saisie.

## D. La carte des numéros à écrire

`CarteNumerosAEcrire` (Aujourd'hui) et `NumerosAEcrire` (Stock) : un titre d'action (« 3 cartons à numéroter », « … à
renuméroter » quand tous sont des N° changés), une rangée par article (photo, « Écris N° 271 sur le carton », l'ancien N°
barré, la raison : nouvelle annonce · N° en double réglé · changé par toi · ancien N° rangé), « C'est fait » par rangée et
« Tout est fait ». Deux sources, aucune règle neuve : les N° neufs (`vrm_numeros_a_ecrire`) et les N° changés
(`reattribueAEcrire` ⇒ `reattribue.ecrit` + `cartonVerifie`, geste annulable). `src/App.jsx`.

## Reste (lot suivant)

- E : les constats restants de `accessibilite-constats` ; F : balayage complet des boutons et du texte rendu.
- L'extension : comprendre pourquoi `orders_sold` n'est plus écrit depuis le 23 nov. (agent de l'extension).
