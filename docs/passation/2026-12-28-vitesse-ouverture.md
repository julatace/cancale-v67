# 28 déc. 2026 — Vitesse d'ouverture (lot `vitesse-ouverture`, branche `claude/v18-vitesse-ouverture-28dec`)

Julien, 28 déc. : « l'application doit être beaucoup plus rapide… hier c'était un problème énorme, beaucoup, beaucoup trop
lent ». Périmètre de ce lot : de l'ouverture de vrm.center à un écran utilisable (poids, découpe, chargement à la demande,
ce qui bloque la première image, polices, images, service worker, travail au montage). Hors périmètre : le moteur de ventes
(lot `fluidite`) et les lectures de la base (lot `vitesse-reseau`).

## Mesuré d'abord (build de départ 37c728d07a, rien changé)

Lot fixe d'ouverture (index.html : entrée + `data-js` + `data-css`, gzip niveau 6) :

| part | fichiers | brut | gzip |
|---|---|---|---|
| entrée (index.js + react) | 2 | 477 Ko | 160 Ko |
| feuille d'entrée (index.css, bloque la 1re image) | 1 | 663 Ko | 95 Ko |
| `data-js` (App.js 3 258 Ko brut / 1 050 Ko gz + 36 petits) | 37 | 3 657 Ko | 1 194 Ko |
| `data-css` (App.css 2 224 / 314) | 8 | 2 354 Ko | 338 Ko |
| **lot fixe** | | | **1 789 Ko** |
| `data-js-ensuite` (Comptabilite 977 / 319 + 72) | 73 | 1 476 Ko | 516 Ko |

- Les pistes classiques sont déjà faites par les sessions d'avant (`2026-12-24-vitesse.md`, `2026-12-19-ventes-rapide.md`,
  `2026-12-17-demarrage-leger.md`) : aucune bibliothèque dans l'ouverture, une seule langue, polices système (Inter plus
  préchargée), écrans `src/ecrans/*` à la demande (vérifié : ils sont bien des morceaux à part, demandés par écran),
  préchargements de basse priorité APRÈS le morceau App, lectures d'avance.
- Ce qui reste lourd : `App.jsx` lui-même (≈ 1,15 Mo minifié sur les 1,97 Mo du morceau App, esbuild + carte des sources) ;
  le reste est une longue traîne (`AppCoeur` ≈ 226 Ko minifiés, puis aucune fonction au-dessus de 35 Ko). Les feuilles
  d'entrée (index.css) sont le système de dessin (`src/natif/*`), nécessaires au premier rendu. Rien de gros et de sûr à sortir.
- **Ce qui coûtait vraiment après une mise en ligne** (13 à 21 par jour) : la page ouverte voit la nouvelle version
  (`autoUpdate`, chaque minute) et propose « Mettre à jour » ; au retour au premier plan elle recharge
  (`decisionMaj`, 5 déc.) — et ce rechargement téléchargeait TOUS les fichiers changés (≈ 1,8 Mo compressés, App + feuille +
  Comptabilite…) pendant l'écran de démarrage. Le service worker ne rangeait la nouvelle version qu'APRÈS l'avoir servie.

## Corrigé

**La nouvelle version est rangée avant d'être ouverte** (`public/sw.js` `prechaufferVersion`, message
`VRM_PRECHAUFFER_VERSION` ; `src/miseAJour.js` `doitPrechauffer` ; `src/main.jsx` `check`).
- Vue sans recharger (« proposer », ou « rien » pour une version refusée, ou un rechargement qui n'a pas pu partir), la page
  demande au service worker qui la contrôle de ranger les fichiers d'ouverture de cette version, une fois par version.
- Le service worker relit `/` (sans cache), vérifie que c'est ENCORE cette version, range un par un l'entrée, les feuilles,
  `data-js`, `data-css`, `data-js-ensuite`, `data-js-ouverture` (jamais `data-js-accueil`, la page publique), puis les
  scripts de démarrage et la coquille ENSEMBLE, en dernier.
- Un fichier qui manque, un réseau coupé, une autre version en ligne ⇒ la coquille n'est pas rangée (l'ouverture suivante
  passe au réseau, comme avant). Une navigation arrête le préchauffage (elle télécharge elle-même). Rien n'est purgé ici.
- Jamais quand la page recharge tout de suite : la navigation télécharge, une fois.
- Les mêmes octets que l'ouverture suivante aurait téléchargés, plus tôt (le service worker range de toute façon toute
  l'application 15 s après chaque ouverture, `rechaufferMorceaux`).

Preuves : `scripts/audit-prechauffer-version.cjs` (vrai sw.js en VM, P1–P8) — rouge sur le sw.js d'avant (5 rouges) et sur
5 mutations (contrôle de version retiré, coquille rangée avant ses fichiers, arrêt retiré, page d'accueil comprise, 404
ignoré). Banc réel : `scripts/bancs/ouverture.cjs` scénario 14 (`SEUL=14`, A = un build qui préchauffe, B = un autre build).

Mesuré (banc `ouverture` 14, 390 px, réseau local, machine chargée : les temps sont indicatifs, les fichiers non ;
A = le build de départ ou le même + ce lot, B = une mise en ligne où TOUS les fichiers changent) :

| au retour au premier plan après la mise en ligne | avant | après |
|---|---|---|
| fichiers d'ouverture de B demandés au serveur | **144 / 152** (8,9 Mo bruts) | **0 / 152** |
| rangés en arrière-plan pendant que l'app était ouverte | 0 | 152 (coquille de B rangée en 2,9 s) |
| écran prêt sur B (temps local, indicatif) | 10,3 s | 7,1 s |

⚠️ Le banc attend que A ait rangé ses 1 144 morceaux avant la mise en ligne de B : sans cette attente, le réchauffage de A
(15 s après l'ouverture) lisait la liste de B et la rangeait par hasard (152/152 mesurés sur le code d'avant) — un faux vert.

## Pas fait, et pourquoi

- Découper `App.jsx` en profondeur (le seul levier qui reste pour la première ouverture) : chantier à part, risque TDZ et
  cascade CSS (§4.6, `2026-12-17-demarrage-leger.md` §4).
- Sortir `accueil.css` (67 Ko bruts, ≈ 10 Ko gz) de la feuille d'entrée : ses classes `.av`/`.fl-` servent aussi dans l'app
  (Administration → Animations, `automatisations/cles.js`) ; gain faible pour un risque de cascade.
- La machine de ce jour (charge 25 à 80 sur 4 cœurs, 15 sessions, mémoire pleine : navigateurs et builds tués par le noyau)
  n'a pas permis de mesures de temps fiables ; voir le tableau du rapport.

## Suite (28 déc., lot decoupe) : App.jsx découpé encore

Ce qui a bougé : rien de ce qu'App dessine lui-même ni du mode hors ligne. Seulement ce que des écrans chargés à la demande
dessinent, sorti par `scripts/decouper-app.cjs` :
- `src/ecrans/FeuillesRares.jsx` (`--feuille`) : saisie de texte, aperçu d'un article, remise des soldes, écarts de prix,
  argent à venir, prix d'achat, configuration du départ, porte de la communauté, panneau de synchro.
- `src/ecrans/EcransRares.jsx` : Menu, statistiques d'un compte neuf et pilotage, e-mails, achats Vestiaire,
  porte de l'abonnement, invitations et accès de l'équipe.
- `src/ecrans/PiecesEcrans.jsx` (`--exporte`) : 28 pièces (lignes de ventes, conversations, fil, répartitions,
  Bien démarrer, parrainage, QR de colis…). Les écrans qui les importaient d'App.jsx les prennent là. « Créer sur Vinted »
  est maintenant une feuille.
- Écartées exprès, parce qu'App les rend en ligne ou hors ligne : CarteColisVc, BlocCodesHorsLigne, BlocInventaireHorsLigne,
  ListeComptes, BoutonBordereau et BoutonToutGenerer (ils réassignent `__vmrRates`), et les autres.
- `decouper-app.cjs` : une déclaration `export` que seules les racines lisent reste dans App (un écran peut l'importer).

Résultat :

| | avant (5d1ff0d8fb) | après |
|---|---|---|
| lot d'ouverture (gz6) | 1 799 Ko | 1 763 Ko (−36, −2 %) |
| App (gz) | 1 059 Ko | 1 027 Ko |
| JS reçu avant « Aujourd'hui prêt » (CDP) | 1 438 Ko | 1 399 Ko |
| écrans montés (`tab===` dans App.jsx) | 74 | 74 |

Les temps ont été mesurés en alternant avant et après (ouverture.cjs, scénario 11). La machine était chargée entre 8 et 22.
À 390 × CPU ×4 en 4G lente : 16,9 s contre 17,3 s. À 1512 : 4,2 s contre 3,6 s. L'écart reste dans le bruit.

Audits : ceux qui lisaient `src/App.jsx` comme du texte lisent maintenant l'app entière (`_source-app` `sourceAppCode`).
Une mutation se pose sur le même texte, dans le fichier qui le porte (`fichierQuiPorte`, `_mutations-audit`). Les règles
n'ont pas changé, et chaque mutation rougit comme sur l'arbre d'avant.

Ce qui reste vraiment, et c'est le prochain levier : **la CSS**.
- App.css fait 314 Ko gz (2,2 Mo bruts).
- Environ 100 Ko de ses règles servent à Aujourd'hui.
- Le recalcul de style coûte 2 à 2,8 s à 390 CPU ×4.
- Les grosses feuilles inutiles à l'ouverture : design/fusion.css 242 Ko, refonte-onglets 159, v4-argent 154,
  ui.css 103, studio-paires 96, styles-premium 96.

La différer garderait la cascade en place à une condition : des `<link>` réservés à la même position. C'est un chantier à
part (§4.6 et le risque de cascade). Ensuite viennent les lectures (12 vagues avant « prêt ») et le calcul.

Ce qui part à l'ouverture, vérifié :
- Aucun dictionnaire d'une autre langue n'est préchargé ni demandé. Chacun pèse ≈ 0,6 Mo gz parce qu'il porte toute l'app
  dans un seul fichier.
- La scène 3D du Stock (`Scenes`, 0,6 Mo gz) n'est pas préchargée non plus.
- Le service worker range Scenes, fr-reste et vrm-ui 30 à 50 s APRÈS l'ouverture (réchauffage, pour le hors-ligne). Ce
  n'est pas avant « prêt », mais ça coûte de la donnée sur un téléphone.
- Découper chaque langue par écran, comme fr-reste, est un chantier à part.

budget-vitesse (ici, à la même heure, `VITESSE_DIST`) : le JS « appareil neuf » est rouge sur l'arbre parent (1c753e963c)
comme sur la découpe. Ma journée : 2 765 contre 2 758 Ko, pour un plafond de 2 600. Messages : 2 729 contre 2 722 Ko, pour un
plafond de 2 550. Les autres écrans sont rouges de 3 à 8 % des deux côtés. Aucun plafond n'est monté. Aucun n'est baissé non
plus, puisque la mesure est déjà au-dessus.

## Suite (28–29 déc., lot budget-vitesse) — ce qui a été gagné, ce qui ne peut pas l'être sans chantier

Mesuré « appareil neuf », 390 px, JS+CSS gz, même méthode que le banc (`VITESSE_HONNETE=1`), avant → après les commits du lot
(54a55737ea, 3d4491c918, 3754304692) sur l'arbre fusionné avec `claude/v18-suite-28dec` :

| écran | plafond | avant (fusion) | après |
|---|---|---|---|
| Ma journée | 2 600 | 2 712 | 2 710 |
| Ventes | 2 690 | 2 784 | 2 754 |
| Annonces | 2 680 | 2 861 | 2 814 |
| Achats | 2 690 | 2 844 | 2 842 |
| Garage | 2 130 | 2 176 | 2 174 |
| Messages | 2 550 | 2 678 | 2 676 |
| Argent | 2 300 | 1 997 | 1 995 |
| E-mails | 2 050 | 2 133 | 2 108 |

(Avant la fusion, les deux premiers commits avaient fait passer Ma journée de 2 760 à 2 713.)

Gestes du lot : les pièces d'animation passent par le morceau App ; « En attente » ne charge plus la lecture des couvertures sans
article qui attend ; le tuto « Relier ma boîte » (≈ 28 Ko) arrive à sa première ouverture ; RetraitsPoints / RienARetirer ne sont
plus préchargés avec Ventes et Annonces (ils ne se dessinent que dans Achats). Captures 390 et 1512, clair et sombre : identiques
(les seuls écarts à 1512 se retrouvent entre deux prises du MÊME arbre — chargement inégal de la machine).

Essayé et écarté :
- `output.experimentalMinChunkSize` (20 000) de Rollup : +400 à +520 Ko par écran (des morceaux à la demande sont fusionnés dans le
  démarrage). Ne pas le remettre.
- Différer une partie de App.css (≈ 317 Ko gz, 2,2 Mo brut, ≈ 4 % des règles servent Ma journée) : une analyse par règle (classes
  nommées seulement hors des morceaux de démarrage) trouve ≈ 100 Ko gz « différables », mais dès qu'on exige que l'ordre de la
  cascade ne change rien (même couche, même spécificité, même famille de propriété plus loin), il en reste 2 Ko. Une feuille
  critique + la feuille entière plus tard compte dans la fenêtre du banc (25–50 s) ou fait un éclair de style. Rien de livré.
- Le gros du socle commun (≈ 1 950 Ko sur chaque écran) est le morceau App (≈ 1 090 Ko gz, dont App.jsx ≈ 1,9 Mo rendu) et
  App.css : les modules lourds (importAchatsCsv, accompagnement, suggestionsAchat, aDistance…) sont importés par 5 à 30 autres
  modules du démarrage. Les sortir est un chantier de découpe (plusieurs jours), pas un réglage.

Conclusion : le banc reste rouge de 2 à 5 % (Ma journée +110, Annonces +134, Achats +152, Messages +126) ; aucun plafond n'a été
monté. Pour le passer au vert sans relever : découper App.jsx (morceaux par écran) et App.css avec lui, en gardant l'ordre de la
cascade — à planifier comme un lot à part.
