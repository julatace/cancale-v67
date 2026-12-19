# 19 déc. 2026 — Le style de « Mes chiffres » partout (branche `claude/style-mes-chiffres-19dec`)

## La demande
Julien, devant les captures de la page « Mes chiffres » (PR #2282, branche `claude/stats-vendeur-19dec`) :
« J'aime bien les nouvelles planches, c'est ça que je veux pour le site. » Phase 1 : une proposition (contrat, pièces
partagées, écrans rendus) montrée sur une planche avant / après. **Rien n'est fusionné sans son OK sur la planche.**

## Ce qui a été mesuré d'abord
Rendu « comme Julien » (`_comme-julien.cjs`, données inventées) d'Aujourd'hui, Annonces, Ventes, Colis (`cat_bord` = Ventes),
Messages, Argent à 390 sombre, 1512 sombre, 390 clair. Constat : l'app est DÉJÀ sur le v4 (fond #0B0B0D, cartes #17171A,
`GrandChiffre`) — Mes chiffres en est bâti. Les écarts visibles avec la planche :
1. les choix exclusifs (dont, à l'ordinateur, Mois · Année · Statistiques · Déclarer · Factures — banc ordi-sobre P : le même
   contrôle a le même dessin au téléphone et à l'ordinateur, d'où le rail jusqu'à 5 choix) (En ligne · Brouillons · Toutes ; Toutes · Offres · Non lues ; Mois · Année · Déclarer) en **pilules
   blanches** au lieu du **rail** de la période de Mes chiffres ;
2. les cases d'Aujourd'hui (En attente · Disponible) **valeur en haut, libellé dessous**, « € » de la même taille — la case de
   Mes chiffres met le libellé en haut et le « € » petit et gris ;
3. un défaut réel : Argent à 390, « Vendu en décembre · 2 106,00 € · une partie pas encore récupérée » **sortait de sa carte**
   (la piste de la grille `.n-v4-rep` se calait sur le contenu sans retour à la ligne).

## Ce qui est fait
- `docs/design/STYLE-MES-CHIFFRES.md` : jetons (tous existants, `--n-v3-*`), typo, formes, composants, ce que chaque écran prend.
- `src/natif/chiffres.jsx` + `chiffres.css` : `Tuile`, `Tuiles`, `SegmentPeriode`, `PuceFiltre`, `Rangs`, `Batons` SORTIS tels
  quels de `StatsVendeur.jsx` / `v4-argent.css` (même DOM, mêmes classes `svd-*`, mêmes data-*) ; Mes chiffres les importe.
  L'agent d'Achats (`claude/achats-refonte-19dec`) peut les prendre.
- `GrandChiffre` porte `data-mc-heros` / `data-mc-heros-val` ; `DuoCases` `data-mc-tuile*` et le « € » en `<small>` (le texte
  reste « 366,50 € » : « Cacher les montants » masque le nombre et son unité ensemble, `masquerSuite`).
- `Segmente` porte `data-n-seg-nb` (le nombre de choix).
- `src/natif/style-mc.css`, importé en tout dernier (couche `vrm-v3`, html + :root ×7, au-dessus d'ordi-sobre ×6) :
  §1 rail pour `Segmente` forme « pilules » de 2 à 5 choix (le rail défile s'il est plus large que l'écran ; au-delà de 5, la rangée de puces reste : c'est la rangée « Ce qui
  marche » de Mes chiffres) ; §2 anatomie de tuile pour `.n-v4-case` (hauteur fixe 97 gardée) ; §3 Argent dans sa carte (la
  couverture va à la ligne, rien n'est coupé, `.n-v4-rep` en `minmax(0, 1fr)`).
- Ligne « Quoi de neuf » `style-mes-chiffres` (5 langues).
- Banc `scripts/bancs/style-mes-chiffres.cjs` (S1–S6, voir le contrat §6) ; `SHOTS=<dossier>` écrit les captures.

## Ce qui n'est PAS fait (et pourquoi)
- Achats : refonte d'un autre agent, pas touché.
- Ventes : les rangées de vente (titre 17 sur deux lignes) restent celles du v4 validé le 9 déc. — un changement de rangée
  demande son avis sur la planche. (La rangée En cours · Terminées · … est déjà faite des puces `stc-puce` de Mes chiffres : inchangée.)
- Les grands titres (34/700) restent : Mes chiffres est une page poussée (titre 22 dans sa barre), les onglets gardent le grand titre iOS.
- Aucun nombre n'a changé de format (les centimes du héros d'Aujourd'hui restent).

## Bancs et conflits avec l'ancien dessin
- Verts : `style-mes-chiffres` (S7–S9 ROUGES sur le code d'avant : pastille blanche, libellé sous la valeur, « Vendu en
  décembre » qui sortait de sa carte à 390), `ordi-sobre`, `aujourdhui-reel`, `stats-vendeur`, `audit-style-vintex`,
  `audit-article-pas-paire`, `audit-traduction`, `audit-textes-courts`, `audit-quoi-de-neuf`.
- ⚠️ `onglets-v3` V7 « l'actif plein d'encre » (banc manuel du workflow iPhone WebKit) encode l'ANCIEN dessin : la pastille
  choisie pleine d'encre. Le rail de Mes chiffres la remplace (pastille grise près de la page) pour Argent « Mois » et
  Ventes 1512 « En cours · À envoyer ». Pas affaibli : si Julien valide la planche, V7 se réécrit pour les rails de 2 à 5
  choix ; sinon on retire le §1 de `style-mc.css`.
- `v3-derniers-ecrans` : 8 rouges (Achats C1/C2 au téléphone, Argent ordinateur A1/A2) — les MÊMES sur le code d'avant
  (`claude/stats-vendeur-19dec`), aucun n'est de cette branche.
- Il n'existe pas de banc `contraste-gris` : `contraste-clair` a été lancé à la place.

## Suite du 19 déc. — « le contour quand on sélectionne », « il est pas comme les autres »
- Mesuré (banc `scripts/bancs/puces-egales.cjs`, 390 tactile) : la règle de l'état choisi des puces de statut (`.stc-puce`,
  v3.css) posait `background:` en raccourci, qui remet `background-clip` à `border-box` : la choisie se peignait sur ses 5 px de
  bordures transparentes (44 px de haut), ses voisines sur 34 — plus haute, pas alignée. Même défaut pour la pilule « Tous »
  des sites (bulle blanche seule parmi des logos nus, 6 px de marge) ; la choisie passait en 600 et poussait ses voisines.
- Fait (partagé, `src/natif/style-mc.css` §4) : `background-clip: padding-box` gardé sur tout état choisi ; pilules des sites
  au dessin des puces de statut (puits pour toutes, encre inversée pour la choisie, 0 12px, 500 14px) ; même graisse choisie
  ou non (puces, rail) ; `scroll-padding-inline: 16px` ; appui 0,97 ; `-webkit-tap-highlight-color: transparent` à la racine ;
  `:focus:not(:focus-visible)` sans contour (le clavier garde le sien, discret).
- Annonces : la ligne « Un article sur deux sites compte pour chacun » se décide sur « Toutes » (choisir « Brouillons 0 » la
  retirait : la rangée des statuts remontait de 26 px sous le doigt — E6).
- Banc `puces-egales` (E1 boîte, E2 partie peinte, E3 rayon/texte/découpe, E4 première puce pas coupée, E5 aucun éclair,
  E6 un toucher ne fait rien bouger ni d'anneau, E7 jamais une bulle seule) sur 6 profils inventés (julien 4 sites, Leboncoin
  seul, Vestiaire seul, vendeur neuf, anglais, clair) : 15 rouges sur le code d'avant (ae4be8880c), 203 verts après.
  `NAVIGATEUR=webkit` pour le moteur de Safari (pas de WebKit dans ce conteneur : à lancer dans la CI iPhone).
- Badges de site (« le petit rond dégueulasse, mal centré ») : `MarqueSite forme="badge"` — un carré (14 · 16 · 20 · 24),
  rayon 30 %, la marque centrée à sa taille optique (`BADGE`, src/plateformes/marques.js ; eBay : sa lettre « e », dessinée
  pour VRM) ; `LogoSite` l'emploie jusqu'à 24 px. Deux styles à choisir : « tuile » (défaut, voile de l'encre à 11 %) ou « mono »
  (`localStorage.vrm_badges = 'mono'`). Dans une puce, la puce est la tuile (la marque à 140 %).
- Planches : `planche-puces.png` et `planche-badges.png` (scratchpad de la session, copies dans /home/user/style-mc-travail/).

## Planche
`scratchpad/style-mc/planche.png` de la session (avant / après par écran, 390 sombre, 1512 sombre, 390 clair) — non versionnée.

## Geste de Julien
Regarder la planche, dire OK (ou ce qui ne va pas) ; la PR ne se fusionne qu'après.
