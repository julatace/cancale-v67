# 14 déc. 2026 — Filigrane « 0/4 » sur iPhone, et « Mes articles » (lot filigrane-dossiers)

Branche `claude/filigrane-dossiers-14dec` (base `claude/integration-14dec`).

## 1. « Filigrane 0/4 » alors que les photos étaient marquées
Photo de Julien : « Dossier N° 316 · 4 photos », « Filigrane 0/4 photos », « Sans marque : VRM ne les reconnaîtra pas seul ».

**Cause (mesurée)** : `save` d'App.jsx n'écrit le stockage qu'au bout de 500 ms (`_saveTimers[k] = setTimeout(executer, 500)`).
`creerArticleEnAttente` posait la fiche par `save`, marquait les photos, puis relisait la fiche par `load` (le stockage d'AVANT)
pour y écrire `marquees: true` — `if (t2[id])`. Quatre photos marquées en moins de 500 ms (un iPhone récent, Chromium et WebKit
du banc) ⇒ fiche « introuvable » ⇒ jamais `marquees` ⇒ la frise disait 0/4 et « Sans marque ». Les photos, elles, portaient
la marque (relue sur chaque image du dossier). Le registre (SHA-256, empreintes) était perdu de la même façon quand la création
allait vite. Ni Safari, ni HEIC, ni canvas : la chaîne de marquage a été exécutée telle quelle dans WebKit et se relit.
Les bancs d'avant remplaçaient `creerArticleEnAttente` par une copie : ils ne pouvaient pas le voir.

**Correction** : toutes les relectures de `creerArticleEnAttente` (et `modifierArticleEnAttente`) passent par `chargerPublie`
(la valeur en attente de `save`). La frise dit « Éteint dans Réglages » quand SON réglage « Marquer mes photos » est éteint
(avant : « 0/4 », un faux échec), « Pas posé sur ces photos » si le marquage a vraiment raté.

**Preuve** : `scripts/bancs/atelier-filigrane-reel.cjs` — le VRAI atelier, le VRAI `creerArticleEnAttente` tiré d'App.jsx, la
vraie marque à clé, un magasin qui écrit comme `save` (modèle vérifié sur App.jsx, contrôles M). Chromium ET WebKit. Sur l'arbre
d'avant (git archive) : 6 rouges, l'écran exact de Julien (0/4 + « Sans marque », images relues = l'identifiant de la fiche) ;
après : 17 verts.

**Les dossiers déjà touchés (dont le N° 316)** : « Mes articles » relit, une fois, les photos des dossiers qui ont un
`marqueId` sans `marquees` avec SA clé ; toutes relues avec SON identifiant ⇒ la fiche dit « marquées » (et redevient
reconnaissable), sinon rien n'est écrit (`marqueProuvee`).

## 2. « Mes articles » (le « + »)
Julien : « Je veux aussi un dossier où on peut voir les articles qu'on a publiés, parce qu'il y a juste photo. »
Le « + » → « Mes articles » : une rangée par dossier du studio (couverture, N°, titre, prix), une pastille par site (logo + état),
filtres Publiés / À publier / Tous ; toucher ⇒ SA publication. Règle pure `src/atelier/articles.js` ; écran
`src/atelier/Articles.jsx`. Identité seulement : N° des annonces (`vinted_annonce_numeros`) et ventes (`vinted_sale_overrides`),
`lienLbc.adId`, `lienVc.productId`, SKU / marque eBay (`etatsSitesFiche`). « Vendu » = une vente porte le N° ET il n'est plus
parmi les présents (`vinted_nums_physiques`) ; liste pas connue ⇒ « Vente reliée ». Lecture en cours / ratée ⇒ « Lecture… » /
« Pas su ». Aucune source nouvelle. `audit-articles-dossiers` (--prouve : 5 mutations rougissent), banc `atelier-articles`.

Geste de Julien : aucun (ouvrir « + » → « Mes articles » une fois répare le N° 316 s'il est prouvé).
