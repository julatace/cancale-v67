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

## Deuxième passe (10–11 déc., « fais tout, tout ce que tu peux améliorer »)

Même branche, un commit par point ; banc `bugs-iphone-10dec.cjs` étendu (B7 à B15), rouge sur le
build d'avant, vert après. Captures : `scratchpad/captures-10dec/bugs-iphone/apres-2/` (hors dépôt).

| # | point | cause / geste | preuve |
|---|---|---|---|
| B7 | Ventes (1 000 articles) : 48 + 912 + 30 + 0 = 990 contre « Toutes · 1 002 » | la liste En route s'arrête à 45 jours (`LIMITE_ENVOYES_J`) : 12 ventes « en acheminement » plus anciennes n'étaient dans aucune case. « En cours » compte maintenant à envoyer + en route + TOUTES les autres en cours (par identité `site:n°` ; à la fusion du train du 11 déc., la règle de #1932 — `NL.autres` moins ce que Ventes montre, src/natif/ecrans/Ventes.jsx — a remplacé `autresEnCours`, même résultat) | avant 990 ≠ 1 002, après 60 + 912 + 30 + 0 = 1 002 ; Achats 240 = 240 avant et après ; audit-ventes-quatre-cases (B4/B5 de #1932) |
| B8 | fiche d'un achat « Sans N° » : « — » à côté des 28,00 € de la liste | la fiche ne lisait que l'achat relié ; elle prend le prix de LA LIGNE (même source que la liste) | B8 |
| B9 | nouveau vendeur sans compte : Ma journée et Argent en squelette pour toujours | `src/aucunCompte.js` (les quatre sites LUS et aucun compte) ⇒ `VideV4` : titre, une ligne, « Relier un compte » ; les rapports vides d'Argent cachés | B9 |
| B10 | « Toutes · N » de Ventes : l'ancienne liste | `RangeeToutesV4` : les mêmes rangées que À envoyer / En route, filtre et replis à la gouttière | B10 |
| B11 | feuille « ⋯ » d'une vente : l'ancienne feuille | `DetailVentePlusV4` : listes groupées v4 ; « Relier un achat » est une rangée de 64 px (30 avant) | B11 |
| — | cibles < 44 px | poignée des feuilles v4a 44 (23) ; champ de « Une question ? » 44 (26) | B11, B14 |
| B12 | Stock sans étagère : rien | `VideV4` + « Créer une étagère » (ouvre la création, type étagère) | B12 |
| B13 | textes longs de Menu → Photos, À distance, Extension | déjà derrière « Pourquoi ? » sur le code actuel : aucun bloc visible de plus de 12 mots ; le banc le garde | B13 (vert avant aussi : rien à corriger) |
| B15 | prix « 53 € » à côté de « 28,00 € » | `montant()` (src/format.js) écrit TOUJOURS les centimes ; `centimes: 'auto'` / `'jamais'` restent demandables (axes, anneaux d'objectif, sommes ≥ 1 000 €) ; `prixCourt` aussi | B15, audit-composants mis à jour |
| — | « ≥ » devant l'argent de Ma journée ; « au moins » sur « Vendu cette semaine » | la couverture est NOMMÉE : « En attente · 2/3 comptes », « Vendu cette semaine · pas tout lu » | — |
| — | mineurs | « Une question ? » : le « ? » ne passe plus seul ; segments d'Annonces dans la gouttière ; « Toutes · N » à 22 | B14 |
| — | après la CI (11 déc.) | rangée v4 de Toutes : identité (`data-toutes-vente/-id/-compte`), prix et état dans leurs éléments, le COMPTE de la vente écrit ; « Autres en cours » : à l'ordinateur le groupe arrive avec le tableau (layout-shift 0,045) — le train du 11 déc. avait la même correction, gardée ; le calcul des « autres » est celui de #1932 ; Argent : l'état vide seulement dans la vue v2/v4 | onglets-v3, comptes-securite A, nouveau-vendeur, navigation-tache, ventes-e2 |

### Restent (ici, pas faits)
- « Litiges et retours » (l'entrée) reste sous « Toutes » alors que la case « Retours et litiges » existe : le banc
  `litiges-ecran` attend l'entrée à 390 px ; la retirer est une décision (garder l'entrée ou la case).
- Scanner (bouton fermer en verre), titre coupé de la feuille « Carnet et liste de recherche » d'Achats, trois
  styles de titre de feuille, « Annulées et retours » d'Argent (pas reproduit sur la base de démo).
- Sommes ≥ 1 000 € et anneaux d'objectif restent arrondis à l'euro (`centimes: 'jamais'`, appels explicites) :
  à trancher (« partout » ou pas sur les grands chiffres).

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
