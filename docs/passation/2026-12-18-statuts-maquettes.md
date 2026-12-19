# 18 déc. — Statuts d'Annonces, Ventes et Achats : trois maquettes à choisir

Julien (17 déc.) : « j'aime pas trop le design des boutons et la configuration des boutons, par exemple pour Annonces avec
En cours, Annulé… pour les achats annulés ». Les trois maquettes ont été posées côte à côte (branches `claude/statuts-{a,b,c}-18dec`). Puis, sur « lance tout »,
**B est livrée par défaut** (`claude/filtres-statut-18dec`) : une ligne, tous les statuts visibles avec leur nombre — sa
demande du 13 déc. (« sur une seule ligne », comme Kops), et la seule qui garde chaque choix à l'écran (aucun filtre caché
derrière une feuille, les bancs des cases inchangés). A et C restent essayables : `localStorage.vrm_statuts_forme` = `a` | `c`
(`aucune` = l'ancien dessin).

## Défauts relevés sur main (390 tactile sombre, réglage « comme Julien », données inventées)
1. Trois dessins pour la même chose : Annonces = pilules (nombre à côté), Ventes = pilules à pastille-compteur qui
   débordent (« Annulées » coupé, « Retours et litiges » hors écran), Achats = quatre tuiles chiffre-au-dessus.
2. Ventes : une 2e rangée « Toutes · au moins 95 · Pourquoi ? » sous les pilules ; à 1512, deux segmentés sur une
   ligne (En cours… Toutes + À envoyer · En route) ET un menu « Statut ▾ » : doublon.
3. Zéros et nombres répétés : « Brouillons 0 », « Annulés 0 », « Retours 0 » ; Annonces « En ligne 262 » =
   « Toutes 262 » = la puce de site « 262 » (§7 : un nombre une fois).
4. Trop de rangées avant la liste (Annonces : recherche, sites/comptes, statuts, tri) ; la puce « Tous » des sites montre
   un carré noir au lieu d'un logo.
5. Libellés incohérents d'un écran à l'autre (Terminées / Finalisés, « Retours et litiges » / « Retours »), et à
   l'ordinateur trois composants différents (pilules + segmenté, segmenté encadré, menus « Statut · 4 ▾ »).

## Le code
`src/natif/StatutsChoix.jsx` (un composant pour les trois écrans, au téléphone) ; CSS en fin de `src/natif/v3.css`
(`.stc-*`) ; clés `stc.*`, `a3.statuts` (5 langues, `filtreSitesComptes.js`). Branchements : `Ventes.jsx` (`segTel`),
`AchatsV3.jsx` (`AchatsV3Tel`), `Annonces.jsx` (`teteV4`). Mêmes clés, même `onChange`, mêmes repères `data-*` sur chaque
choix rendu : les filtres donnent les mêmes résultats.

| branche | défaut | disposition |
|---|---|---|
| `claude/statuts-18dec` | `''` (rien ne change) | le composant, `localStorage.vrm_statuts_forme` = a/b/c pour essayer |
| `claude/statuts-a-18dec` | `a` | segmenté de 3 statuts (nombre sur le choisi) + rond « ⋯ » ⇒ feuille « Autres statuts » |
| `claude/statuts-b-18dec` | `b` | une ligne de puces qui défile, chaque statut avec son nombre (zéro tu) |
| `claude/statuts-c-18dec` | `c` | titre-menu « En cours 48 ⌄ » ⇒ feuille « Statut », une rangée par statut |

Ordinateur (≥ 760) non touché. À faire une fois choisi : passer la forme à l'ordinateur, adapter les bancs qui touchent
une case cachée (A et C : `ventes-quatre-cases`, `onglets-v3`, `achats-filtres*` visent des cases qui passent dans la
feuille), ligne dans `src/nouveautes.js`, une ligne dans CLAUDE.md §9.

## 19 déc. — B livrée, ajustée aux bancs (rien d'affaibli)

- `onglets-v3` V1 (« rien ne bouge au chargement », dans la CI) était rouge sur Ventes et Achats : les nombres arrivés
  élargissaient les puces et poussaient leurs voisines. La case du nombre garde sa place pendant la lecture (largeur vue
  la dernière fois, `localStorage.vrm_stc_chiffres`, sinon 3 chiffres ; lue une fois au montage) ⇒ vert.
- `annonces-finition` P1/P2 (chaque pilule d'Annonces porte SON nombre, « 0 » compris ; pas de case vide) : en B,
  Annonces garde ses pilules telles quelles (déjà une ligne, nombre tenu par `vrm_annonces_pilules_ch`) ; un zéro su
  s'écrit partout (« Brouillons 0 »). ⇒ vert.
- Hors CI, rouges AUSSI avec l'ancien dessin (même build, `FORME_DEFAUT=''`) : voir le rapport de la session
  (`ventes-quatre-cases` Q1 ⇒ « Retours et litiges » au-delà du bord, `achats-filtres*` visent l'ancienne rangée
  `[data-ac-filtres-n]`, `ventes-annulees-filtres` la rangée Sites · Comptes).
- `ligne-transport` T3 (dans la CI : « les QUATRE statuts sur une ligne », repère `.n-cases4.vq-une-ligne`) : en B, Ventes
  garde ses quatre statuts sur la ligne (`ligneClasse`) et « Toutes » reste le lien dessous (`toutesLigneV`) ⇒ vert.
