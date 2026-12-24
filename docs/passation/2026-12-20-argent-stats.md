# 20 déc. 2026 — Argent · Statistiques : ventes | achats côte à côte, bâtons lisibles

Branche `claude/argent-stats-20dec`.

## Ce que Julien a demandé

> « Je voudrais bien les dépenses d'achat, au cours du mois, des jours, de la semaine, le panier moyen, la répartition
> par marque […] un camembert […] en achat, en vente […] une partie à gauche sur la vente, une partie à droite sur
> l'achat […] la provenance des colis, la provenance des ventes. »

Puis, sur sa photo de l'Aperçu (1512, sombre) :

> « des graphiques en bâton, mais beaux, bien lisibles, bien séparés, très clairs, très précis, avec toutes les
> statistiques autour »

Il fallait donc GARDER toutes les statistiques existantes (CA par mois, bénéfice par mois, rythme du mois, ventes,
prix moyen, marge, sites, comptes) et les reposer dans la mise en page Ventes | Achats.

## Ce qui est livré (Statistiques → Aperçu)

Chaque bloc a deux côtés. À l'ordinateur, Ventes est à gauche et Achats à droite. Au téléphone, l'Aperçu s'ouvre par
« Toutes les statistiques » ; un choix Ventes · Achats y montre un côté à la fois, dans la même mise en page.

1. **En bref** :
   - Ventes : ventes, prix moyen et marge, à la fenêtre 7/30/90 j.
   - Achats : achats, prix moyen « sur k achats au prix connu », et le montant dépensé, avec les achats sans prix NOMMÉS.
2. **Montants** :
   - Pas au choix : Jour (14 cases, 7 au téléphone), Semaine (12 ou 8) ou Mois (12 ou 6).
   - Les deux graphes ont les MÊMES cases et la MÊME échelle.
   - Ventes = `valeurSel('vendu')`, le propriétaire. Achats = `vrm_achats_stats` (`achatsFenetre`).
3. **Bénéfice** (`vraiBenefice`) :
   - La couverture est dite en UNE phrase (« Sur k des n ventes au prix d'achat connu »).
   - Chaque mois a la sienne dans sa bulle ; il n'y a plus de rangée de fractions.
4. **Rythme du mois** : inchangé.
5. **Par marque** :
   - Deux anneaux (`Donut`), au nombre ou au montant.
   - Côté achats, seule la marque du CHAMP compte (`partsMarques`).
6. **D'où ça vient, où ça part** :
   - Ventes : par site, par compte, et le pays de l'acheteur (`lieuxVentes`, détail de la transaction Vinted) ou « — » avec sa raison.
   - Achats : par site et par compte. La ville du vendeur n'est lue nulle part : « — · pas lue par VRM, jamais devinée ».

Les bâtons :
- Une ardoise sourde, et la période en cours en contour (elle n'est pas finie).
- Des repères pâles.
- DEUX montants écrits au plus, à la forme courte « 8,3 k€ » : le plus haut et la période en cours, jamais « 0 € ».
- Toutes les valeurs sont dans la bulle (survol, toucher, lecteur d'écran) ; une case pas sue n'a pas de barre et sa bulle dit « — ».

Choix (rubriques Aperçu · Pilotage · …, pas, mesure, côté) :
- Une tuile un peu plus claire, marquée d'une diode, rayon 10, jamais la pilule blanche.
- Les rubriques ne passent plus par `Segmente`, que `src/natif/ordi-sobre.css` repeint en pilule avec `!important`. Elles utilisent `Choix` (`StatsBatons.jsx`).

## Pièges trouvés

- La légende d'un `Donut` posé DANS une `.n-carte` retombait en boutons gris du navigateur. Le pont `src/coque-native.css` (`.n-carte button { all: revert-layer }`, sans couche) efface `donut.css`, qui est sans couche lui aussi. Le dessin est recopié dans la couche (`stats-compare.css`, `.n-st2-marques .n-donut-ligne`).
- Au doigt, toucher une barre la focalise (la bulle s'ouvre), puis le clic la refermait. Un repère posé au `pointerdown` corrige ça.
- Avec un seul site, son montant redisait le « Vendu » du haut. Il dit maintenant son nombre de ventes.

## Contrôles

- `scripts/bancs/argent-stats-comparees.cjs` (1512 sombre, 1512 clair, 390 tactile) : 9 familles de contrôles, publication d'achats INVENTÉE.
  - Il est ROUGE sur main (0 OK / 12 KO) et vert sur la branche.
- Contrôles retirés par décision, avec leur remplacement plus strict :
  - `argent-lisible` G « un montant au-dessus de chaque colonne ».
  - `vrai-benefice` V7 « 2/4 sous le mois » et « — » écrit à 0.

## 21 déc. : la revue du coordinateur (PR #2348)

1. **Une période, un compte.** Le haut disait 133 ventes, l'anneau des marques 84, le Bénéfice « 0 des 210 ».
   - L'anneau des marques vendues part maintenant des MÊMES ventes que la tuile (`ventesFaites().lignes`, la fenêtre de l'Aperçu) : `marquesVendues` (`src/statsComparees.js`). Une vente a sa marque seulement si c'est une vente Vinted dont le relevé (même n° de transaction) porte UNE seule marque et aucun article inconnu ; sinon elle est comptée dans « autre ». Jamais devinée.
   - Chaque bloc dit sa période dans son en-tête : En bref, Par marque, Provenance = « 30 derniers jours » ; Montants = « 12 dernières semaines » (selon le pas) ; Bénéfice = « N derniers mois » (N = ses colonnes).
   - Banc S10 : tuile « ventes » = centre de l'anneau = somme des sites ; pareil côté achats (= ce calcul) ; le Bénéfice nomme ses N mois.
2. **La barre d'Argent** (Mois · Année · Statistiques · Déclarer · Factures, et Mois · Année · Déclarer au téléphone) : tuiles rayon 10 sans contour, la page prise teintée et marquée d'une diode, aux deux largeurs (`src/natif/ordi-sobre.css` 5b). `onglets-v3` V7 « plein d'encre » est retiré pour cette barre seule, remplacé par : tuile ≤ 12, ni aplat blanc ni aplat d'encre, diode visible, graisse ≥ 600, texte ≥ 4,5:1 ; au repos ni diode ni aplat.
3. **Le téléphone s'ouvre directement sur Ventes | Achats** : `Dashboard` rend la page entière (Aperçu puis le reste), plus de page de questions (`StatsQuestions`) ni de feuille « Toutes les statistiques ». Mes chiffres, Ma semaine, Boost, Par compte, ce qui part vite restent dans la page. Banc S0.
4. **Au téléphone en clair**, la tuile prise n'est plus une plaque blanche (`--n-st2-tuile-on` teinté, sans ombre) ; banc S9b.
5. **« Quel compte vend le mieux »** (le doublon) reste dans #2348 : onze bancs le lisent. Il part avec le repli du mur dans la PR suivante (aide partagée qui ouvre le groupe ; seule l'ouverture des bancs change).

6. **Dernière revue (21 déc.)** :
   - La marque d'une vente vient d'abord de SON annonce (transaction → item_id → `brand_title` du dressing, `extras.items`), puis de la marque de l'article dans la transaction (`bt:data->payload->transaction->item->>brand_title`, projetée avec le pays dans `lireExtrasRepartitionNeuve`), puis du relevé. Jamais du titre ; un lot (plusieurs lignes du relevé sous une transaction) suit la règle du relevé seule. Banc S13, avec un relevé vide.
   - Au téléphone, les rubriques passent sur deux lignes et « 30 j » sur la sienne (S11). « 30 j » est une tuile.
   - « Compléter les prix d'achat » (bouton `teinte`, secondaire) passe à rayon 10 (`ordi-sobre.css` 5c, S12). Les boutons pleins ne sont pas touchés : une autre PR les règle tous à 12.
   - La barre d'Argent fait 44 px au doigt (36 peints) ; elle passe au-dessus de la pilule de la section 5 grâce à des sélecteurs à 9 `:root` (onglets-v3 V5/V7).
   - `stats-comme-journee` : A, R, C sont retirés avec la page de questions ; R0 les remplace (390 s'ouvre sur Ventes | Achats).

7. **Argent · Mois au téléphone** (« 1 623,00 € déborde de la rangée Vendu ») : sous 744 px, une rangée de chiffres grandit au lieu de rogner : le libellé passe à la ligne, le montant reste entier (espaces insécables), ses précisions passent sous lui. L'en-tête du graphique (« 4 186,00 € 63 ventes +33 % vs nov. ») ne s'abrège plus : le nombre et l'écart passent à la ligne (`v4-argent.css`, fin). Banc S14 à 390, 375 et 360 : chaque rangée et chaque ligne de montant reste entière, sans « … » ni débord.

## 21 déc. : la PR suivante (argent-tuiles)

Le coordinateur, après #2348 : « trois capsules arrondies restent », « Statistiques empile trois rangées de choix plus une période, allège ».
- **Tuiles** : le choix du mois d'Argent (« Décembre 2026 ⌄ ») et la porte « 63 prix manquants › » passent à rayon 10, sans anneau, aux deux largeurs (`v4-argent.css`, fin ; 9 `:root` pour passer au-dessus de la pilule d'`ordi-sobre.css`). « 30 j » l'était déjà. Banc S15.
- **Un seul style de choix** dans Statistiques : plus de rail sous les rangées (Aperçu…, Ventes | Achats, Jour | Semaine | Mois, Nombre | Montant) ; le choix pris = la tuile teintée + diode, partout le même fond (`stats-compare.css`). Banc S16.
- **« 30 j » sur la ligne Ventes | Achats** au téléphone (et à la tablette tactile), plus dans la barre des rubriques : elle règle tout l'Aperçu (En bref, marques, provenance). Elle n'est PAS posée à côté de Jour | Semaine | Mois : les Montants ont leur propre fenêtre (« 3 derniers mois »), la période y aurait fait croire le contraire. À l'ordinateur et sur les autres rubriques, elle reste dans la barre. `StatsPilotage` passe l'élément à `StatsApercu` (`periodeEl` : « fenetre » y est déjà la règle de la fenêtre — le premier essai a fait tomber l'écran sur « m is not a function »).
- **Revue des captures (21 déc.)** : au téléphone, les cinq rubriques en grille de trois colonnes égales (Gains sous Aperçu, Livreurs sous Pilotage) ; « En bref » ne redit plus « ces 30 derniers jours » (le héros et la tuile « 30 j » le disent) ; quand un seul côté est montré, l'en-tête « Ventes »/« Achats » de chaque carte se tait (`data-st2-un`). Bancs S11b, S17.
- **journee-stats** : J1, J1b, J2 et le clic qui attend 30 s sont rouges aussi sur origin/main (a2e08b77eb) : la partie Ma journée est périmée (Aujourd'hui a changé), pas touchée ici. Le banc comptait ce plantage comme fin de tout : une partie qui plante est maintenant comptée ROUGE avec son message et les suivantes tournent ; les Statistiques et les Livreurs sont jugés et verts (94 verts, 16 rouges tous Ma journée).
- **onglets-v3 V1 (CI de #2348)** : au téléphone, la boîte du montant de « Vendu en … » glissait de 59 px quand la valeur arrivait (la boîte au contenu) ; elle prend maintenant la place qui reste, texte calé à droite (`v4-argent.css`, fin).
- Piège : `audit-pluriels-croises` demande que les clés `st2.*` qui écrivent `{v}` soient vérifiées à la main (`{ n: X, v: nombre(X) }`) — ajoutées à sa liste dans #2348.

## 24 déc. : les 3 retouches du 21 déc. reprises sur le train app 7 (`claude/stats-retouches-24dec`)

Julien, le 21 déc. : Statistiques en grille 3 + 2, la phrase répétée à retirer, le titre « Ventes » en double. La passation
du 22 déc. (§2.2) les disait « pas faites » : en fait #2379 les avait posées (f8debb021) **au téléphone seulement**, et ni
#2348 ni #2379 n'étaient dans le train.
- **Fusion vraie** de `claude/argent-tuiles-21dec` (qui contient #2348) dans une branche partie du train app 7. Conflits relus :
  `Stats.jsx` (le téléphone rend la page entière, décision du 21 déc. ; la carte des répartitions du train y est déjà, sur
  `periodeVue` ; `audit-argent-verite` R6 accepte « même page » ou `fenV4`), `v4-argent.css`, `nouveautes.js`,
  `nouveautesLangues.js` (les deux côtés ; une accolade perdue à la fusion remise ; les deux lignes rangées à leur date),
  `CLAUDE.md` et `historique-divers.md` (le train : les lignes de la branche y étaient déjà).
- **Grille 3 + 2** (téléphone) : celle de #2379, trois colonnes égales alignées à gauche, Gains sous Aperçu, Livreurs sous
  Pilotage (banc S11b). À l'ordinateur les cinq rubriques tiennent sur une ligne.
- **La phrase répétée** : « ces 30 derniers jours » n'est plus sous « En bref » **à aucune largeur** (#2379 la gardait à
  l'ordinateur, juste sous le héros « Vendu · ces 30 derniers jours »). Banc S17 (téléphone) et **S17b** (ordinateur, nouveau).
- **« Ventes » en double** : quand un seul côté est montré (téléphone), l'en-tête de côté se tait (`data-st2-un`, S17) ; à
  l'ordinateur, chaque côté garde son nom une fois par carte (S17b).
- ⚠️ Vérifié SANS build ni banc (règle machine de l'orchestrateur, 24 déc. : 19 builds + 67 Chromium tués) : esbuild sur chaque
  fichier touché + paquet entier depuis `src/main.jsx` (aucune erreur dans Statistiques ; les 5 restantes sont propres à Vite :
  `crypto`, chemins de `public/`, `?raw`), audits verts. **Build, bancs et captures 390/1512 clair et sombre : à faire à
  l'intégration** — `npm run build && SHOTS=<dossier> node scripts/bancs/argent-stats-comparees.cjs`, puis
  `node scripts/bancs/argent-lisible.cjs`, `onglets-v3`, `journee-stats`, `argent-parrainage`, `ventes-e2@SCENARIOS=…`.

## Laissé tel quel (PR suivante)

- Le mur de cartes d'avant sous l'Aperçu, à replier en un groupe fermé « Plus » ; « Quel compte vend le mieux » y est retiré.
