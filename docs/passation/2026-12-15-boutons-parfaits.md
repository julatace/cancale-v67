# 15 déc. 2026 — Les boutons parfaits (chantier `boutons-parfaits`)

Julien, 15 déc. : « Chaque bouton doit être méticuleusement bien travaillé, parce qu'après je vais rendre
l'application, on va être plutôt sur la version finale. » Puis : « Tout doit être fait parfaitement… je veux que tout
soit nickel. »

## Le banc : `scripts/bancs/boutons-parfaits.cjs`

Le vrai `dist/`, base INVENTÉE (`ecrans-verre-2.baseFiches()`, garde réseau), 390 tactile et 1512, clair et sombre.
Écrans : Aujourd'hui, Annonces, Ventes, Achats, Argent, Messages, Stock, Paramètres (+ ses premières sous-pages),
Republier (`?tab=cat_annonces&vue=republier`), Publier sur… (`vrm:publier-ailleurs`), la fiche d'un article,
Changer le prix, Compléter. Il reprend `mesurer` de `boutons-inventaire.cjs` et juge, sur le DOM rendu (classes, boîtes,
styles calculés — jamais un libellé) :

| défaut | quoi |
|---|---|
| B1 recouvrement | deux touchables visibles de la MÊME couche (premier ancêtre fixe, collant ou qui défile) dont les boîtes se croisent de plus de 2 px — la coque comprise |
| B2 / B3 | des boutons dessinés côte à côte (même parent, même ligne) de hauteurs ou d'arrondis différents |
| B4 retour au toucher | `:active` + `:hover` forcés par le protocole du navigateur ne changent rien de visible (fond, image, transformation, `scale`, `translate`, filtre, opacité, ombre, couleur, contour, pseudo-éléments) |
| B5 | deux pleins sur un écran |
| B14 | un bouton indisponible qui porte le fond d'un plein allumé (sonde `.n-bouton[data-n-variante="plein"]` glissée dans son parent), sans être pâli |
| B6–B13 | cible < 44 au doigt (32 à la souris), contraste (sauf indisponible : WCAG 1.4.3), libellé coupé (hors lignes de liste), icône désalignée, focus clavier invisible (lu sans focus préalable), indisponible muet, doublon (hors choix : segments, pilules, onglets), sans nom |

Robustesse : l'écran est mesuré quand le nombre de touchables ne bouge plus depuis 1,5 s ; une feuille est rouverte tant
qu'elle n'est pas ouverte (rouge sinon) ; un écran principal attend qu'aucune feuille passagère ne le couvre ; la capture
est prise AVANT la mesure. `MUTATION=recouvre|hauteur|retour|plein` pose un défaut dans la page (le banc doit rougir) ; une mutation qui ne trouve
rien à poser sur les écrans choisis le dit et sort en erreur (code 2), jamais « vert ».

## Ce qu'il a trouvé sur origin/main, et la correction

Toutes les corrections sont dans `src/natif/boutons-parfaits.css` (couche `vrm-v3`, importée par `src/natif/index.js`
après `v4.css`), sauf la poignée (`src/natif/Feuille.jsx`, une clé `natif.feuille.poignee` en fr/en/es/it/de).

1. **Aucun retour au toucher (B4)** — « Tout › » d'Aujourd'hui (1512), les barres du graphique d'Argent (1512), les
   cellules de prix et d'achat du tableau d'Annonces et de Republier (1512), « Relier un achat » de Ventes (1512 ; vu sur un build de la veille, main a depuis un survol — la règle reste, sans effet de plus), les
   cases d'Aujourd'hui / du Stock / de la fiche (390), les rangées « Vinted · Leboncoin · eBay » de la fiche (390),
   « Choisir une action » de la fiche (1512), les pilules « Tous les sites », « Ta marge +10 % » (1512), la rangée de
   Compléter (1512), la poignée des feuilles. Les cases, pilules et barres s'enfoncent à 0,97 (`scale`, le geste de
   `mouvements.css`) ; rangées et cellules prennent le gris d'appui de la v3 (`--n-v3-trait`) ; « Tout › » pâlit.
2. **La poignée d'une feuille sous la croix (B1)** — au téléphone, la poignée (bouton invisible « Fermer » de 374 × 60)
   couvrait toute la tête, croix comprise : deux « Fermer » l'un dans l'autre. Elle garde le centre (52 px laissés à
   chaque coin) et s'appelle « Glisser vers le bas pour fermer » (plus de doublon avec la croix).
3. **Stock à l'ordinateur (B1)** — la pilule « Comptes : Tous » (44 au doigt dans une rangée de 32) montait de 6 px sous
   « Aide du stock », « Plus d'options » et la cloche : 6 px d'air sous la tête.
4. **Fiche à l'ordinateur (B1)** — la proposition « EU 40 » (« Lue dans l'annonce, touche pour la poser ») débordait de
   6 px sous la rangée « Pointure » : la ligne des propositions prend la hauteur d'une cible (44).
5. **Gestes de la fiche au clair** — Prix, Écrire, Retirer, Republier et le bandeau « Leboncoin : compte pas relié »
   restaient en ardoise bleutée #2E3339 « jour comme nuit » (fiche.css) : seuls blocs sombres d'un écran clair, et
   l'ardoise est refusée. Au clair : surface v3 et encre, mêmes formes (la nuit était déjà corrigée par v4-ordinateur.css).

6. **Un plein éteint qui avait l'air prêt (B14, apparu avec `ordi-sobre.css` de main le 15 déc.)** — à l'ordinateur,
   « Republier · 0 » (rien de coché, aria-disabled) était peint à l'encre comme un bouton prêt : la règle d'ordi-sobre
   (six `:root`) écrasait l'état éteint de la v3. L'état éteint repasse devant (surface 2, gris faible ; un plein
   « occupé » garde son encre). `MUTATION=eteint` ⇒ B14 (Republier 390) ; sur un écran où rien ne peut être posé, le banc le dit (code 2).

Le banc corrigé de ses propres faux positifs avant de juger : une rangée qui défile sous la barre d'onglets fixe n'est pas
un recouvrement (couches) ; un bouton plein indisponible n'a pas d'exigence de contraste ; « Année » de la navigation
d'Argent et « Année » de la période d'un graphique ne sont pas un doublon ; la croix qui prend le focus à l'ouverture
n'est pas « focus invisible ».

## Preuves

- **Rouge sur origin/main** (23885b6249 reconstruit, banc final copié dans l'arbre, sombre ; Aujourd'hui, Argent, Stock,
  fiche, Changer le prix, Compléter, Ventes) : 390 ⇒ 8 défauts (B4 ×7, B1 ×1 : poignée ⟂ croix) ; 1512 ⇒ 12 défauts
  (B4 ×9, B1 ×3 : « Comptes : Tous » sous Aide, Plus et la cloche). « EU 40 » sous « Pointure » : rouge sur main dans
  les passes précédentes (la proposition arrive après coup, elle n'est pas là à chaque passe).
- **Vert sur la branche** : 390 et 1512, clair et sombre, les 18 écrans (sous-pages comprises) — 0 défaut, aucune
  erreur JS ; chaque capture regardée.
- **Mutations** (Annonces 390 sombre ; « retour » sur Aujourd'hui) : `recouvre` ⇒ B1, `hauteur` ⇒ B2, `plein` ⇒ B5,
  `retour` ⇒ B4 ×8 — rouge (code 1) chaque fois.
- **Gardes inchangées** : audit-boutons, audit-style-vintex, audit-icones, audit-traduction, audit-boutons-natifs,
  audit-vocabulaire-article, audit-quoi-de-neuf ; budget-vitesse 112 contrôles verts, aucun plafond relevé (le CSS
  ajouté pèse 0,6 Ko compressé).

## Ce qui reste (dit, pas corrigé ici)

- La fiche à l'ordinateur (`.nf`, src/natif/ecrans/Fiche.jsx) reste l'ancienne mise en page à côté de la fiche v4 du
  téléphone — un chantier de mise en page, pas de boutons (et Fiche.jsx est dans une PR ouverte, #2080).
- Republier à l'ordinateur : la barre du bas répète le choix « Republier ⌄ » déjà en haut (un doublon d'entrée, pas
  un bouton cassé ; fichier dans une PR ouverte).
- Aujourd'hui à l'ordinateur : trois entrées pour imprimer (le plein « Imprimer 8 bordereaux », l'action rapide
  « Imprimer », la rangée « Imprimer les bordereaux ») — à trancher par Julien.
- Le banc ne tourne pas en CI (≈ 15 min par largeur et thème).
