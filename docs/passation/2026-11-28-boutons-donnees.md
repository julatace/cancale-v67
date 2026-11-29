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

---

# Suite — 28–29 nov., lot `boutons-donnees-2` (branche `claude/boutons-donnees-2`)

## F. « Chaque bouton, chaque chiffre » : le banc aboutit, puis juge

**`scripts/bancs/boutons-inventaire.cjs` n'aboutissait jamais** : le navigateur tombait vers la 60e page et tout le reste
échouait derrière lui (planche comprise). Il est maintenant relancé toutes les `RELANCE` ouvertures (12) et dès qu'il
tombe ; un écran tombé est rejoué une fois ; chaque écran est écrit dès qu'il est mesuré. Les 10 écrans × 390/1512 ×
clair/sombre + sous-pages de Paramètres passent en ≈ 25 min (≈ 10 s par écran seul : `ECRANS=ventes LARGEURS=390`).

Ce qu'il mesurait de travers (corrigé, chaque fois parce qu'un vrai écran le montrait) :
- **L'échelle** : il jugeait l'ancienne (13·15·17, 400/600/700, « Verre dépoli ») — CHAQUE bouton natif (14/500, le libellé
  d'un contrôle de NATIF.md) était un défaut. Il juge maintenant le contrat natif (NATIF.md §1, le SEUL design) : textes
  10,5 · 12 · 13 · 14 · 15 · 17 · 22 · 30 (+ 48 d'affiche) ; graisses 400 · 500 · 600 · 700 ; rayons 5 · 6 · 8 · 10 · 12 · 14,
  celui des cartes (`--n-r-carte`, 16 au téléphone), ou rond. Il lit TOUS les textes d'un bouton (pas le 1er nœud).
- Cibles **recouvertes** (actions de balayage sous leur rangée d'Annonces) écartées, y compris hors de la fenêtre.
- **Fond vu** = la pile sous le texte (`elementsFromPoint`) : le « 7 j » choisi du héros sombre était jugé 1,14:1 sur le
  héros alors qu'il est écrit à l'encre sur le curseur blanc.
- Textes rognés pour le lecteur d'écran (`clip`, 1 px) et pastilles/initiales (≤ 2 caractères, compteurs) non jugés ;
  icône d'un libellé à deux lignes non jugée « désalignée » ; un filet d'un seul côté n'est pas un cadre.
- **D16 « aucun retour au toucher »** (nouveau) : `:active` forcé par le protocole du navigateur doit changer quelque chose
  de visible (fond, transformation, filtre, opacité, ombre, couleur, `::before/::after`).
- **`STRICT=1`** : rouge au premier défaut visible (tout sauf D7 diagnostic et D13 style en ligne), la liste dite.
- Outil `scripts/bancs/_origine-style.cjs` : d'où vient un style rendu (règles de la cascade, couche, `!important`).

**Défauts trouvés et corrigés, par écran** (STRICT=1 — avant, build d’origin/main : 110 défauts visibles sur les 10 écrans × 390/1512 en clair ; après : 0 sur 50 écrans, 390/1512, clair et sombre, sous-pages de Paramètres comprises) :
- **Aujourd'hui** : « — 14 prix manquants » (héros, 390) passait PAR-DESSUS « Bénéfice » (une règle d'avant donne 44 px à
  tout bouton) ⇒ hauteur du texte, zone de toucher en `::after` ; plus souligné (NATIF : aucun lien souligné), chevron ;
  22 px de haut à l'ordinateur ⇒ cible de 34. Cases chiffrées : 12,5/26/750 ⇒ 12/22/700 ; une case SANS geste n'est plus un
  bouton grisé muet mais un `<div>` (`data-n-cc-seul`). Actions rondes 11,5 ⇒ 12, pastille 10 ⇒ 10,5 ; tuiles 20 ⇒ 22.
- **Annonces** : segmenté 12,5 ⇒ 12 ; N° des rangées 11 ⇒ 12 (le N° est écrit sur le carton : plus lisible) ; tri de
  tableau « Site » 26 px ⇒ 32.
- **Ventes** : rien de visible (les « Relier » coupés étaient des textes cachés exprès).
- **Achats** : segmentés d'avant rayon 7 ⇒ 8 ; « Reçus d'achat par e-mail » sans appui visible.
- **Argent** : « Transporteurs » coupé dans son segment (80 px) ⇒ « Livreurs » (de « Versand », es « Envíos ») ;
  Statistiques 11 ⇒ 12, records 20 ⇒ 22 ; « L'argent depuis le début », « Comment c'est calculé », « Plus de chiffres »,
  « Pourquoi ? », lignes d'annulation : aucun retour au toucher.
- **Stock, Messages, E-mails, Paramètres** : le « ? » d'aide sans retour au toucher ; boutons natifs teinte rayon 11 ⇒ 12.
- **Fiche** : prix 44/750 ⇒ 48/700 ; pastilles de taille/étiquette 36 px ⇒ zone de 44 au doigt ; photo, prix, valeurs sans
  appui visible.
- **Partout** : graisse 750 ⇒ 700 (67 règles), rayon 11 ⇒ 12 (boutons teinte, champ de recherche).
- Retour au toucher : `src/natif/complements.css` (fin) — boutons sans classe et `<summary>` s'estompent à l'appui
  (`:where`, un bouton qui a son propre appui garde la main), cases, fiche, aide, barre de tableau.
- Boutons en double (D14) et sans nom (D15) : les « doublons » relevés étaient les rangées répétées (« Baisser » de chaque
  annonce) — plus aucun après la détection des rangées répétées. Plus d'un plein par écran (D11) : aucun.
- Double envoi : le `Bouton` natif bloque déjà le 2e toucher (`enCoursRef`) ; non mesuré sur les boutons d'avant.

**Texte rendu** (`donnees-texte`, bases volume · vide · panne) : vert avant et après, rien à corriger.

## E. Accessibilité (la suite)

- **25 anciennes fenêtres faites main** (Comptabilité ×17, Stock ×2, App, Studio photo, Achats, Leboncoin, Feuilles2…)
  passent par `ModaleAccessible` (`src/natif/modaleAccessible.js`, le comportement de `Feuille` : role=dialog, aria-modal,
  nom, focus qui entre et revient, Tab piégé, Échap) — remplacement par l'arbre (Babel), dessin inchangé. Le voile du chat
  de Messages est une région quand il est en ligne, une boîte de dialogue sinon. **Il n'en reste aucune** (banc F10).
- Croix « × » / « ✕ » sans nom : 7 dans Comptabilité (+ 44 px), 4 dans Compta (« Effacer la recherche », « Supprimer cette
  ligne », clé `bd.supprimerLigne` en 5 langues). Il n'en reste aucune.
- Déjà livré par la 1re PR et vérifié ici : contours ≥ 3:1, interrupteur « non », MFA `role=alert`, titres, volet, segmenté.
- `accessibilite-constats` : F10 (code, tout `src/`), F11 (<nav> d'Argent nommés et distincts), F12 (segmenté au clavier),
  F13 (limite des champs de connexion ≥ 3:1, clair et sombre).

## natif-coque : ses 15 rouges

- **11 étaient des attentes périmées** (décisions écrites dans le code) : le Menu du téléphone ne répète plus Messages (bulle
  du haut), « Tout va bien ? » ni « Mon profil » (dans Paramètres) — 21 nov., `groupesMenu`/`EcranMenu` ; le champ de
  recherche sous le titre est retiré (21 nov.) et le scanner est dans la barre du haut de chaque écran (24 nov.,
  `TeteNative`, `data-n-tete-scanner`). Le banc juge maintenant le scanner, Messages et la photo (chacun ≥ 44), ouvre
  Messages par sa bulle, et la barre latérale sans « Tout va bien ? ».
- **K8b** (2 rouges, « retour sur un écran visité » : une tâche de style de 66 ms) relève de la vitesse (lot vitesse en
  parallèle), pas des boutons : laissé.

## Preuves (build de la branche contre le build d'origin/main, mêmes bancs)

| banc / audit | origin/main | après |
|---|---|---|
| `boutons-inventaire` `STRICT=1` (10 écrans, 390/1512, clair) | ❌ 110 défauts visibles | ✅ 0 (50 écrans : + sombre, sous-pages) |
| `accessibilite-constats` (F1–F13) | ❌ 15/19 (F10 : 26 voiles, 11 croix ; F12 focus perdu ; F13 1,14/1,28:1) | ✅ 19/19 |
| `natif-coque` | ❌ 15 rouges | ❌ 2 (K8b, vitesse) |
| `donnees-texte` (volume, vide, panne ; 98 écrans) | ✅ | ✅ |
| `accessibilite`, `accessibilite-clavier` | ✅ | ✅ |
| `accessibilite-feuilles` | ❌ 11 (Republier, fiche, « Imprimante et bordereaux ») | ❌ les MÊMES 11 (rien de ce lot) |
| `natif-galerie` | ❌ 9 (règles statiques de natif.css, esbuild) | ❌ les MÊMES 9 |
| `design-passe` (ancienne échelle) | ❌ 5 318 | ❌ 5 225 |
| `aujourdhui-moins-texte` M (mots) | ❌ 198 > 139 (la carte des cartons du lot D) | ❌ idem |
| audits (tous, `lancer-audits`) | — | 892/893 (facturx : validateurs absents ici) |

Captures : `docs/design/avant-apres/boutons2-aujourdhui-heros.png` (« 14 prix manquants » ne couvre plus « Bénéfice »),
`boutons2-argent-stats.png` (« Transporte… » ⇒ « Livreurs », filet du choix).

## Reste

- `accessibilite-feuilles` (11), `natif-galerie` (9), `aujourdhui-moins-texte` M : rouges sur origin/main, à reprendre.
- K8b de natif-coque (vitesse) ; les 35 boutons d'avant à style en ligne (D13, invisibles) ; le passage des fenêtres
  `ModaleAccessible` au dessin de `Feuille`, écran par écran.
- L'extension (`orders_sold` plus écrit depuis le 23 nov.) : inchangé, hors de ce lot.
