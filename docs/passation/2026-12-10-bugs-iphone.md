# 10 déc. 2026 — Chasse aux bugs du téléphone (390 px tactile, sombre puis clair)

Branche `claude/bugs-iphone-10dec`, partie de `claude/train-10dec-b`. Bases de banc seulement
(`_base-demo-v4.cjs` inventée, `_base-volume.cjs` 1 000 articles, base vide « nouveau vendeur »),
garde réseau, jamais la production. Banc : `node scripts/bancs/bugs-iphone-10dec.cjs`
(`BANC_DIST=…` pour un autre build, `THEMES=sombre`, `SHOTS=…` les captures).
Preuve : sur le build d'avant les 6 corrections, **14 contrôles rouges sur 14** (sombre + clair) ;
sur le build d'après, **tout vert** dans les deux thèmes.

Parcouru : Ma journée, Ventes (En cours, Terminées, Annulées, Toutes), Achats (chaque case),
Annonces, Stock, Messages, Argent (Mois, Année, Déclarer, le « ⋯ »), Menu et ses pages,
Paramètres, le « + », feuilles et fiches, base vide, base de 1 000 articles.

## Corrigés (un commit chacun)

| # | gravité | écran | symptôme | cause | commit |
|---|---|---|---|---|---|
| B4 | haute | Argent | « À régler · 1 » arrivait APRÈS le premier rendu au-dessus de l'écran et poussait tout de 72 px (barre Mois · Année de y=82 à 154) | `ARegler` posé en tête de `ComptaPro`, lu après la publication de Ma journée | `6ad2299739` — au téléphone, il vit dans la feuille « ⋯ » d'Argent (tête de la feuille) |
| B3 | haute | Achats · En cours | le squelette était peint à 44 px du bord, la liste arrivait à 22 : le bloc sautait au chargement | l'attente portait `n-v4-col` en plus de la gouttière de son groupe | `8550cfd630` |
| B1 | moyenne | Messages | le pseudo seul (sans « · paire ») coupé à 60 % de la ligne (« acheteur_de… ») sur 14 fils sur 14 | `max-width: 60%` posé pour le cas pseudo + paire, appliqué aussi au pseudo seul | `f1377bd611` |
| B2 | moyenne | Ventes · En cours | sous « En route · N », chaque rangée redisait « En route · vendue il y a 17 j » : la date était coupée | `sousEnvoye` (Comptabilite.jsx) préfixe « En route · », repris tel quel par `RangeeV3Vente` | `890c818c43` |
| B5 | moyenne | toutes les feuilles (Préparer mes photos, etc.) | bouton plein à l'ardoise d'avant la v4 la nuit (`#C9D6E3`), noir pur le jour | la règle v4 du bouton plein visait `.vrm-main` ; les feuilles sont en portail, hors de `.vrm-main` | `a501455273` |
| B6 | basse | fiche d'un achat | une barre « Actions » vide, à l'ardoise d'avant | `Herite` rendu avec une ligne d'actions vide (`FichePaire.jsx`) ; `:empty` ne la voyait pas | `a6a91f371f` |

Captures avant/après : `scratchpad/captures-10dec/bugs-iphone/{avant,apres}/390-{sombre,clair}-*.png`
(hors dépôt).

## Trouvés, PAS corrigés (demandent un lot ou une décision)

### Décisions de Julien
1. **Ventes « Toutes · N »** ouvre encore la liste de l'ANCIEN design (rangées `n-rangee`, « taille 43 »,
   chevron bleu, « Tous les statuts », « Vestiaire : pas encore lu », « Litiges et retours » en double).
   La refaire en v4 est un lot ; ou retirer « Toutes » au téléphone ?
2. **Base vide (nouveau vendeur sans compte relié)** : Ma journée « Vendu cette semaine », « En attente /
   Disponible » et Argent « Bénéfice » restent en squelette pour toujours ; Argent montre une puce de
   l'ancien design « Ce calcul part de tes ventes Vinted : aucun compte Vinted n'est encore relié. »
   (13 mots, `data-compta-pas-calcule`, Compta.jsx). Quel état vide veut-il (« — » + un geste ?) ?
3. **Stock à 0 meuble** : rien sous les deux cases (ni état vide ni geste). Quel geste proposer ?
4. **Textes longs** (> 12 mots) des pages Menu → Distance, Extension, Photos : formulation produit.
5. **Feuille « ⋯ » d'une vente** (ancienne feuille) : « taille 42 », « Reliée » en vert, « Relier un achat »
   à 135 × 30 px. À refaire en v4 avec la fiche d'une vente.
6. Format des prix : Achats « 28,00 € », Ventes « 53 € » ; Argent · Année « 605,90 € » sur le graphique.

### Bugs sûrs non faits (manque de temps, à reprendre)
- Ventes (1 000 articles) : cases 48 + 912 + 30 + 0 = 990 contre « Toutes · 1 002 » : 12 ventes dans
  aucune case — à vérifier (« vendue » sans état ?).
- Fiche d'un achat « Sans N° » : Prix « — » et Achat « — » alors que la liste dit 28,00 € (capture
  `apres/390-sombre-fiche-achat.png`).
- Argent : replis « Gains et versements / Dépenses et frais / Rapports à partager » en anciens boutons
  bordés ; sous-titre « Annulées et retours » décalé de 8 px ; l'axe « 31 » du graphique du mois dépasse
  la gouttière ; texte « ouvre Ventes une fois pour le calculer » sur Bénéfice quand Ventes n'a pas
  encore publié.
- Annonces : le segmenté « Toutes » finit à 371,5 px (gouttière 368) ; plaques de N° de largeurs inégales.
- Cibles < 44 px : poignée des feuilles (390 × 23), champ de Menu → Une question (26 px de haut),
  « Relier un achat » (30 px).
- Scanner : bouton fermer carré en verre (ancien style). Menu « Une question ? » : le « ? » passe seul à
  la ligne. Achats : feuille « Carnet et liste de recher… » coupée. Trois styles de titre de feuille.
- « Toutes · N » : texte de la pastille à x≈30 au lieu de 22.

### Faux positifs écartés
- « Gel - 1130 » espacé : police du banc (Inter tabulaire sous Chromium) ; l'iPhone dessine en SF.
- « Voir » du bandeau de fraîcheur : réservé au lecteur d'écran.
- Vignettes vides de « Dernières ventes » au premier rendu : chargement des images, puis peintes.

## Ce qui ne se vérifie pas sans le vrai compte
Le rendu réel sur Safari iOS (SF, zone sûre, clavier), les vraies photos, les vrais délais de la base.
