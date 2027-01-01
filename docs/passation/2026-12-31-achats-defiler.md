# 31 déc. 2026 — Achats (colis à défiler, carte des points, dépensé), graphique d'Aujourd'hui, détail d'Argent

Branche `claude/v19-achats` (partie de `claude/v19-pub`). Demandes écrites et captures de Julien du 31 déc. Rien n'est en ligne : à lui montrer d'abord.

## 1. Plusieurs colis au même point : on fait défiler
« Au lieu de les superposer, on fait défiler de gauche à droite. Si c'est pas le même point relais, tu laisses comme ça. » Les cartes sont celles de l'ancien
« En livraison » qu'il a choisies (photo, transporteur, titre, prix, compte), plus le code, le QR **fourni** (jamais fabriqué ; un toucher l'ouvre en grand), le dernier jour.
- `src/natif/ecrans/PilePoint.jsx` : plus de pile à dérouler ; accroche par carte ; dessous LA BARRE (part claire = le chemin, se tire, se pilote au clavier) et « 2 / 5 ».
- **Deux gestes, jamais la même surface** : à plusieurs, glisser = défiler, « Retiré » = le bouton de la carte (« Annuler » le rend). Un point qui a montré plusieurs colis garde
  ce bouton pour son dernier. Un seul colis : la carte d'avant, glisser à gauche = « Retiré » (décision du 27 déc., inchangée).

## 2. La carte des points relais — les bugs trouvés, leur cause
| ce qu'on voyait | cause | correction (`src/natif/CartePoints.jsx`) |
|---|---|---|
| elle clignote à l'ouverture et à chaque relecture | détruite et refaite à CHAQUE donnée (chaque adresse trouvée, chaque nombre) | une seule carte pour la vie de l'écran, ses repères mis à jour dessus |
| les repères sautent quand le fond arrive | l'attente les posait « à peu près » | même projection, même cadrage que la carte (`src/natif/placeCarte.js`) |
| pincer la fait tourner et basculer, sans retour | `dragRotate: false` n'éteint ni la rotation ni l'inclinaison à deux doigts | `disableRotation()`, `touchPitch: false` |
| carré noir au retour dans l'app | le téléphone reprend le contexte graphique ; personne n'écoutait | sa photo revient, elle se refait seule |
| ouverte hors ligne, elle ne se dessine plus jamais | ni le fond ni les adresses n'étaient redemandés | redemandés au retour du réseau ou de l'écran |
| la page ne défile pas en la touchant (au chargement) | les gestes n'étaient éteints qu'une fois le fond posé | éteints dès sa naissance |
| le défilement de la page accroche | le point regardé était un état de tout l'écran Achats, et la carte glissait hors de vue | seule la carte le lit ; elle ne se déplace seule qu'à l'ordinateur |
| contextes graphiques qui s'accumulent | `webglDispo()` en ouvrait un par essai | un seul essai, rendu |

La PR #2437 (`claude/v18-iphone-30dec`) est bien dans `v19-pub` (ancêtre vérifié).

## 3. Dépensé : aujourd'hui, cette semaine, ce mois
`src/natif/ecrans/DepensesBande.jsx` en tête d'Achats (62 px ; la carte passe de 210 à 180 px pour que les colis restent dans la première moitié de l'écran). L'écart est en euros, à
**durée égale** (`src/achats/depensesPeriodes.js`) : hier à la même heure, la semaine passée au même jour, le mois passé au même jour. Un prix manquant : « 2 sans prix », pas d'écart ;
lecture en cours : « pas tout lu ». Au toucher : la phrase entière, jour par jour, par compte. Même règle et même source que « Dépensé » ailleurs.

## 4. Le graphique d'Aujourd'hui (rien d'autre n'a changé sur l'écran, hauteur comprise : 133 px)
`src/natif/GrapheSemaine.jsx` + `graphe-semaine.css`, et **eux seuls** : le dessin n° 2 des trois montrés à Julien (1er janv., posé avant son choix). Les jets d'avant (barres fines, courbe, silhouette,
côte à côte) sont retirés. Passer au n° 1 ou au n° 3 = réécrire `DessinSemaine`, les mêmes entrées (la semaine passée y arrive déjà : `avant`, `avecAvant`).
- Une colonne pleine par jour (36 px, rayon 13, sa piste) ; le montant arrondi dedans, au-dessus si elle est courte ; « 12,5k » dès 10 000 €. Aujourd'hui en lumière ; à venir : la piste seule ;
  0 € lu : un trait et « 0 » ; pas lu : « — ». Au toucher : « mardi 29 · 37,50 € · 212 € la semaine passée », au centime, toujours entière.
- La semaine vient de `joursSemaine` (lundi → dimanche) : à cheval sur deux années elle garde ses jours de décembre, et la somme des colonnes est le grand chiffre.
- « € » est dans le texte sans être dessiné : sans lui, le mode présentation laissait les montants lisibles. Banc : `scripts/bancs/graphe-semaine.cjs`.

## 5. Argent (deux captures)
- Le rond « 71 % » sur le « € » : le montant ne rétrécit plus, le rond passe dessous. Même famille corrigée : « Modifier » coupé et « Tu en es à » en colonne à 320 px.
- Le « ⋯ » est un menu (à faire · le détail du mois · aussi dans Argent) ; une question s'ouvre dans sa feuille, à toute hauteur. Rien n'est retiré.
- Un seul écart, partout : « −7 % vs 1–30 nov. » ; il est sur la ligne du mois, la règle derrière le « ? » du titre.
- Le jour J, « Déclarer l'URSSAF » est en tête de l'écran (`EcheanceJour`, `src/ecrans/Compta.jsx`), même si Aujourd'hui n'a pas été ouvert ; notée déclarée, elle s'en va.

- « Objectif du mois », sous Vendu : « Encore 913 € » en grand, une phrase de rythme, « Modifier » ; le détail sous « ? ».
- Argent · Vendu : « Décembre » porte son montant ; le montant et l'objectif ne se disent qu'une fois (l'anneau, `dejaDit`) ; les mois d'avant l'historique tiennent en une phrase.

## 6. Au comptoir, après « Retiré »
- La suite (« Mettre en vente », « Tout est bon ») disparaissait pour un colis relié par sa conversation ou son code : une fois retiré, il sort de `pickupUnion` et le lien avec lui. L'achat déjà
  porté par sa carte (`contenu.tx`) est repris par son n° de transaction (`apresRetrait`, `src/ecrans/Comptabilite.jsx`).
- « Tout est bon » et « Un problème » restent liés à l'extension sur CE compte (décision du 27 déc.) ; sinon la raison est écrite, et ils apparaissent dès que l'ordinateur est vu.
- Trajet, position refusée : l'app l'ouvrait déjà (28 déc.) ; le banc G4 lisait l'ancienne façon d'ouvrir la fenêtre.

## Preuves
- `node scripts/audit-colis-defiler-carte.cjs --mutation` (21 contrôles, et ses mutations) · `node scripts/audit-depenses-periodes.cjs --mutation` (13, 7 mutations).
- `scripts/bancs/achats-defiler-carte.cjs` (colis + carte) · `scripts/bancs/argent-rond-detail.cjs` (320, 375, 390, 430 px, 4 et 6 chiffres, texte agrandi).
- Alignés sur les décisions du 31 déc., aussi stricts : `achats-gestes-retrait` G14, `_argent-question`, `_compta`, `compta-*`, `offres-objectif`, `aujourdhui-finitions` F4/F7, `vinted-menu-journee` J7 (la dernière colonne au lieu du bout du trait), `audit-stats-achats`, `audit-demarrage-titres` (la bande dans la forme d'attente).

## Mesuré (machine chargée)
- Cartes construites à l'ouverture d'Achats : 16 avant, 1 après. Le défilement de la page n'a PAS gagné : 34 à 44 images/s avant, 39 à 40 après (même paquet rapide). Carte glissée 17 → 22 images/s, pincée 31 → 57 : une seule mesure, et deux paquets différents (complet avant, rapide après), donc indicatif.

## Rouges hérités, pareils sur `v19-pub` avant ce travail (laissés tels quels)
- `achats-gestes-retrait` : G10 (`apt-geo-loin` 36 px, sa zone fait 44), G7 « pas prouvé » (la photo vient d'« Aussi à ce point, d'après Vinted »).
- `v18-achats-iphone` P2 ; `vinted-menu-journee` V1, V2, V4, J5 ; `aujourdhui-finitions` F6 à 1512.

## Pas prouvé
- Safari / WebKit : il ne s'installe pas ici. Tout est jugé sous Chromium tactile ; à regarder sur l'iPhone de Julien.
- Les bancs réalignés ci-dessus se jugent à la CI.
