# 11 déc. 2026 — Les N° existent, pas la suggestion de les écrire (`claude/numeros-sans-suggestion`)

## La décision de Julien (mot pour mot)

1. « je ne veux plus que tu proposes de numéros des articles, la numérotation doit être toujours faite par l'app mais on ne doit pas avoir des suggestions pour écrire les numéros, c'est bête »
2. (sur une capture du Stock à l'ordinateur : la carte « 34 N° à écrire », « Écris N° 252 à sa place · … · nouvelle annonce », « C'est fait », « Voir les 29 autres N° », « Tout est fait ») « je veux plus surtout que ça me suggère des articles déjà vendus »
3. « les numéros existent toujours bien sûr mais pas la suggestion de les écrire »

Traduction : l'app ATTRIBUE toujours seule (§5 a annonce sans N°, b doublons réglés seuls, c republiée garde son N° : rien ne change) ; elle n'INVITE plus jamais à écrire un N°, et ne PROPOSE plus de valeur. Le N° s'affiche (plaque) là où il sert. Le rouge « deux articles présents sous le même N° » reste.

## Mesure sur la vraie base (lecture seule, 11 déc.)

`main.vrm_numeros_a_ecrire` de Julien : **44 lignes** (N°252 à 306, posées du 22 nov. au 5 déc.). 11 d'entre elles (258, 259, 260, 262, 264, 270, 272, 279, 280, 297, 300) ne sont plus dans sa lecture « en ligne » (seulement dans d'anciennes lectures) : vendues ou parties.
Cause : la carte se filtrait sur `numsPresents()` = `vinted_nums_physiques`, une clé de l'APPAREIL (jamais au nuage, absente de `main`). Sur l'ordinateur où Annonces ne l'a pas publiée, `null` ⇒ « pas su » ⇒ aucun filtre ⇒ les vendus s'affichaient. Reproduit par le banc (N°9 « Nike Dunk Low panda », vendu, dans « 3 N° à écrire »).
« Ranger N » : `aRanger` du Stock exclut déjà les vendus (`estVendu`, 4 déc.) ; sur le banc, « À ranger 3 » = N°7, 8, 10, jamais le N°9 vendu. ⚠️ `vrm_stock_vendus` est lui aussi une clé de l'appareil : un article « à poster » (vendu, pas encore parti) reste « à ranger » si cette clé n'a jamais été publiée sur l'appareil — non changé ici (règle « etagere-a-poster » du 1er déc.), à trancher si Julien le voit.

## Inventaire

| où | ce que ça montrait | fait |
|---|---|---|
| `src/App.jsx` `NumerosAEcrire`, `useNumerosAEcrire`, `lignesNumerosAEcrire`, `RangeeNumeroAEcrire` (rendu par Garage) | la carte du Stock « N N° à écrire », « Écris N° x à sa place », « C'est fait », « Tout est fait », « Voir les N autres N° », « Pourquoi ? » | **retiré** (doublons compris) |
| `src/ecrans/Stock.jsx` bande de chiffres, « À faire » | compteur « N à écrire », la liste dans la feuille « À faire » | **retiré** |
| `src/stockV2/StockV2.jsx` `s.aEcrire` | la même carte sous le titre (nouveau design) | **retiré** |
| `src/ecrans/Comptabilite.jsx` tâche `numeros-nouveaux` de Ma journée | « N nouveaux articles numérotés · N°… · Écrire » | **retiré** |
| `src/App.jsx` `NouveauxNumerosHost` | la feuille « Nouveaux N° à écrire sur tes rangements », « C'est écrit » | **retiré** |
| `src/ecrans/AnnoncesEgalite.jsx` + `src/natif/ecrans/Annonces.jsx` | rangée « Nouveaux N° à écrire » du « ⋯ » | **retiré** |
| `src/ecrans/Comptabilite.jsx` `blocAEcrire` (Annonces, Ventes) | carte « Nouveau N° à écrire » des N° changés (barrer l'ancien, « C'est écrit », copier l'étiquette) | **retiré** |
| `src/App.jsx` `confirmerNumerosAVerifier` | avant d'imprimer : « As-tu écrit le N° … là où l'article est rangé ? » | **retiré** (restent : deux fiches au même N°, « à vérifier ») |
| `src/ecrans/Comptabilite.jsx` colis `etatNum` | « à vérifier » tant qu'un N° changé n'était pas « écrit » | **retiré** (`ficheAVerifier` seul) |
| `direNouveauxNumeros` | toast + notification « … · à écrire là où ils sont rangés » ; remplissait `vrm_numeros_a_ecrire` | **gardé l'information** (« 2 nouveaux articles numérotés · N°8, 9 », une fois) ; plus « à écrire », plus de liste |
| `src/aTrancher.js`, `src/santeDonnees.js` | « Nouveaux N° à écrire » (À trancher, Tout va bien ?) | **retiré** |
| champs de N° (Annonces, carte du N°) | `placeholder` = le prochain N° libre | **retiré** (placeholder « — ») |
| atelier « Compléter » | « Prochain libre : N » et OK qui le posait | **retiré** (`numeroPropose` plus passé ; la saisie reste, vide) |
| doublon (rouge) « Passer au N°x » | le N° libre dans le bouton | **libellé sans valeur** (« Donner un N° neuf ») ; le geste et sa confirmation restent |
| textes (5 langues) `pn.numeros.vrm.desc`, `nd.choix.vrm.consequence`, `etq.qui.vrm.sous`, `nn.reglage.vrm.phrase`, `acc.numero.donne.apres`, `acc.numero.demande.apres`, `egalite.numerosDonnes`, `rg.num.archive`, `atv.reserve(s)`, `lia.fait.propreNumero`, `cj.1`, `arv.fait.ecris(N)`, `ru.rep.ecris` | « … à écrire sur son rangement », « écris-le … », « Écris N° … » | **reformulés** (l'information seule) |
| `src/aideEtapes.js`, `src/aideEcrans.js` | « Écris le N° là où tu ranges l'article », « … jusqu'à C'est écrit » | **reformulés** |
| `src/bordereauVenteEmail.js` | « Sans N° : à écrire à la main », « écris N° x sur l'étiquette » | « Sans N° », « Imprimé sans N° — c'est le N° x » |
| extension `vinted-capture.js` (pastille à côté de « Publier ») | « N°x — écris-le sur le carton » | « N°x réservé » — **ext. 5.601.0**, zips refaits |
| `src/nouveautes.js` anciennes lignes, `src/historiqueNumero.js` (« C'est écrit » passé) | historique | gardés (passé, pas une invitation) |
| mode « Je numérote moi-même » (`prochainGesteAnnonces.js`, `numeroEcrit.js`, extension `verifAnnonce` « Écris le N° à la fin de la description ») | lire le N° écrit dans l'annonce : c'est le mécanisme de ce mode, choisi par le vendeur | **gardé — à trancher** (voir plus bas) |
| `fiab.ctl.d.numeros-double` (« écris un autre N° sur l'un des cartons ») | le cas ROUGE, deux articles sous un N° quand la règle n'a pas pu trancher | **gardé** (le rouge reste) |

## Ce qui est gardé pour le doublon réglé (§5 b), et pourquoi

Julien a tranché : plus de carte. Seule reste une **information passive** : dans l'histoire de la fiche de l'article, la ligne « N° changé : 5 → 10 » (`src/paireHistoire/LigneDeTemps.jsx`, l'événement de `src/histoireArticle.js` porte `de`/`vers`) ; à l'ordinateur elle est visible sur la fiche, au téléphone derrière « ⋯ » → Histoire. L'ancienne fiche du Stock montre la même ligne (`changementNumeroPresent`, `src/numerosNouvelles.js`) seulement pour un article PRÉSENT et PAS VENDU. Ni bouton, ni compteur, ni rappel.

## À trancher par Julien

- Le mode « Je numérote moi-même » (Réglages → Qui numérote ? → Moi) demande encore d'écrire le N° dans l'annonce : c'est son principe. « La numérotation doit être toujours faite par l'app » pourrait vouloir dire : retirer ce mode. Non fait (une règle de numérotation, pas une suggestion).
- Un article « à poster » sans case reste dans « À ranger » si l'appareil n'a jamais publié `vrm_stock_vendus` (voir Mesure).

## Preuves

- `scripts/audit-numeros-sans-suggestion.cjs` : A (aucun motif d'invitation), B (17 textes), C (`changementNumeroPresent` exécuté : vendu, « pas su », absent ⇒ rien), D (la numérotation EXÉCUTÉE donne toujours le N°8 à l'annonce sans N°), M (9 mutations, dont l’attribution cassée ⇒ rouge). **35 rouges sur `origin/main`**, vert ici.
- `scripts/audit-numeros-a-ecrire-presents.cjs` (1er déc.) : sa fonction n'existe plus ; il délègue au nouvel audit (carte absente, jamais un vendu).
- Mis à jour : `audit-numeros-nouvelles` (plus de tâche ni de feuille), `audit-sante-donnees`, `audit-vocabulaire-article` (la clé `numeros-a-ecrire` n'existe plus), banc `numeros-nouvelles` (scénario A : N° posés, aucune tâche, aucune feuille).
- Banc `scripts/bancs/numeros-sans-suggestion.cjs` (1512 et 390, Stock et Ma journée) : rouge sur le build d'avant (« 3 à écrire », la carte avec le N°9 vendu, la tâche), vert après, fiche N°10 « N° changé : 5 → 10 ».
- Non mis à jour (hors CI, ils exigent encore l'ancienne carte et tomberont rouges) : bancs `numeros-doublons`, `debutant-2`, `style-clarte`, `a-trancher`, `sante-donnees`, `revue-ux`, `aujourdhui-moins-texte`, `onglets-menu`, `audit-reel-20oct`, `bugs-captures-16nov`, `studio-reste-inventaire`, `numeros-masquees` (leurs passages « à écrire »).
