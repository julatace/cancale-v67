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
