# 14 déc. 2026 — La barre latérale de l'ordinateur (branche `claude/barre-laterale`)

Julien : « Même la barre en onglet à gauche sur ordinateur, améliore-la. » — « clair, net, précis ». Plan proposé par la
coordination et validé : onglets, Gestion, Outils, puis la carte du compte qui ouvre un menu.

## Mesuré avant (origin/main d8a81e07bb, 1512 × 950, base inventée `design-passe`)
- titres de groupe collés à l'entrée du dessus (2 px), rythme inégal ;
- « Dans l'extension » ne portait qu'UNE entrée (Automatismes) ; « Aide » mêlait comptes (Mes comptes, Brancher VRM, État des
  actions) et aide (Communauté) ;
- au pied, quatre icônes sans mot (Scanner, œil des montants, présentation, « ? ») ;
- l'actif et le survol de la même matière ; réduite : « 30 » posé SUR l'icône de Ventes, « Nouveau » et les outils disparus ;
- le nom du compte coupé sur deux lignes.

## Ce qui change
- **Groupes** (`groupesMenu`, branche ordinateur — le Menu du téléphone ne bouge pas) : les onglets · « Gestion » (Stock,
  Messages, Favoris, E-mails) · « Outils » (Automatismes, État des actions). « Dans l'extension » disparaît.
- **La carte du compte ouvre un menu** (`MenuCompteLateral`, portail, `role="menu"`, ↑ ↓ Début Fin par `clavierMenus.js`,
  Échap rend le focus à la carte, clic dehors ou Tab ferment) : Mes comptes · Brancher VRM · Paramètres · Communauté ·
  (Parrainage) · Aide, un filet, puis les outils d'hier NOMMÉS : Scanner · Mode stream / Cacher les montants · Mode
  présentation (`menuitemcheckbox`, coche ; le menu reste ouvert quand on bascule). Chaque destination : deux clics au plus.
  Les repères d'hier restent sur les lignes (`data-n-tete-scanner`, `data-scan-universel="tete"`, `data-bouton-montants`,
  `data-bouton-stream`, `data-bouton-presentation`, `data-question-ouvrir`, `data-nav-entree="settings"`) — un banc qui les
  cherchait à l'ordinateur doit d'abord ouvrir le menu (`[data-nav-compte]`). La carte se dit active (`aria-current`) quand
  l'écran ouvert est une destination du menu. Le nuage de synchronisation (seulement en cas de problème) reste dans le pied.
- **« Nouveau »** : pilule 44 de la famille des boutons (libellé 15/600), disque d'encre « + » ; pas un second plein à l'écran.
  ≤ 720 px de haut : compact sur la ligne de la marque. Réduite : le disque seul.
- **Un rythme** (v4-ordinateur.css §7) : bord 12, icônes à 24 du bord (titres, marque, disque alignés), nombres en colonne à
  droite ; 2 entre entrées, 6 sous un titre, 20 entre groupes, 16 sous la tête, un filet puis 12 au-dessus du compte ; un cran
  de moins à ≤ 900, ≤ 820, ≤ 720 px de haut. Actif = surface + 600 + icône à l'encre ; survol = voile d'encre 6 %.
- **Réduite (72)** : « Déplier », disque « + », icônes ; nombres en petite pastille au coin ; filet court entre groupes ; bulle
  d'encre immédiate au survol et au clavier (`BarreLaterale.jsx`, portail : la liste défile et rognait toute bulle posée dedans).

## Audits mis à la forme nouvelle (même règle)
`audit-une-question` (Q4 : la ligne « Aide » du menu), `audit-mode-stream` 5.3 et `audit-stream-photos` 4.2 (repères en
`attrs`), `audit-profil-oauth` (la carte ouvre le menu, Paramètres dedans), `audit-rafale-plus` P1 (la tuile `nouveauV4` de la
branche ordinateur était du code mort).

## Bancs
Voir le compte rendu de la PR (avant/après). Les bancs qui cliquaient un outil du pied à l'ordinateur doivent ouvrir le menu
d'abord.
