# 24 déc. 2026 — La barre racine : un onglet par site, rien de mélangé

Branche `claude/barre-sites-24dec` (part de `claude/train-app-7-23dec`, d4755cac0). Pas de PR (consigne du coordinateur).

## La décision de Julien (24 déc., mot pour mot)
- « Quand je clique sur Vinted, ça m'ouvre une page avec des onglets qui changent, avec annonces, ventes, achats, tout sur Vinted. Et
  pareil pour eBay, avec une flèche en haut pour pouvoir revenir en arrière. Mais je ne fais pas, par exemple, les annonces mélangées.
  Tout ce qui est mélangé, à part Argent, tu ne le mets pas dans la barre en bas. »
- (précision, elle tranche) « Tu fais un onglet Vinted en bas. Quand on clique dessus, ça réouvre d'autres onglets, ça remplace ceux
  actuels. Et en haut à gauche, on peut revenir en arrière. »

## Écart avec le train 7 (ce qui existait déjà)
Le train 7 avait déjà les espaces (23 déc., `2026-12-23-navigation-sites.md`) : barre racine Ma journée · sites prouvés · **Stock** ·
Argent, la barre d'un espace remplace la racine, « ‹ » en haut à gauche, liens profonds déduits de l'écran. La production (main) a
encore l'ancienne barre Aujourd'hui · Annonces · Ventes · Achats · Argent (la capture de Julien).

Écarts corrigés ici :
1. **Stock** est mélangé (les articles de tous les sites) ⇒ il quitte la barre racine ET le catalogue de « Modifier la barre »
   (une barre rangée qui le portait le perd). Il reste au Menu (Outils au téléphone, Gestion à l'ordinateur). Choix : le Menu, pas
   chaque espace (le stock est physique, un carton ne dépend pas du site ; le recopier dans chaque espace le dupliquerait).
2. **Messages** (tous sites) n'est plus proposable au niveau 1 (`N1_AJOUTABLES` vide). Téléphone : le rond du haut (inchangé ; il se
   retire dans un espace qui a son onglet Messages). Ordinateur : il était ajouté d'office en tête de la colonne (décision du 23 déc.
   « un onglet qui reste tout le temps en haut, avec les messages ») ; il devient la **1re entrée de « Gestion »**, juste dessous —
   toujours en haut de la colonne, plus parmi les onglets de site. ⚠️ À faire confirmer par Julien (les deux phrases se croisent).
3. **Le nombre de l'onglet d'un site** : ce qui est à faire sur CE site (`aFaireSite`, src/ecrans/espaceNombres.js) — la part du site
   dans `vrm_colis_aposter` (+ `vrm_colis_retirer.total` pour Vinted), mêmes publications et même fraîcheur que les pastilles de
   Ventes et Achats ; une part pas sue ⇒ aucune pastille (jamais un total partiel, jamais 0). Barre du bas et tête de la colonne.
   Conséquence : au téléphone, tant que la publication des retraits n'est pas là (écran des retraits pas encore monté depuis 12 h),
   l'onglet Vinted n'a pas de nombre (vu sur la base inventée : 390 sans nombre, 1512 « 20 »).

Résultat : Ma journée · Vinted · eBay · Argent (Vinted seul : Ma journée · Vinted · Argent ; aucun site prouvé : Ma journée · Argent ;
quatre sites : Vestiaire au groupe « Sites » du Menu, Argent jamais perdu).

## Liens, notifications, île, widget, « Imprimer N bordereaux »
Aucun écran n'est retiré (64 `tab === '…'` avant et après, §4.11) : tout lien reste joignable. L'espace se déduit de l'écran
(`espaceCourant`) : `?tab=ventes&site=vinted` (notification de vente de l'extension), `?tab=plat_ebay&section=achats`,
`?tab=ebay_agent`, `?tab=annonces&site=vinted&vue=…` ouvrent l'espace du site ; un lien sans site (`?tab=achats&achat=1`) ouvre
Achats sur Vinted (son défaut) ; « Toutes les ventes » avec deux sites reste l'écran mélangé, sans onglet allumé, joignable par
Aujourd'hui (« Imprimer N bordereaux »), la recherche et le Menu. Rien recâblé.

## Porte 9,99 € (branche `claude/essentiel-extension-24dec`, NON fusionnée)
La porte est dans `setTab` (`porteEcranApp` ⇒ île « Passer à 19,99 € ») : toucher Vinted passe par `NAV_ESPACE.aller` ⇒ `setTab`, donc
la porte s'applique sans rien ajouter ici. Points de conflit à la fusion : `src/App.jsx` AppCoeur (imports en tête, bloc `setTab`
vers 33 900, rendu des écrans vers 38 900) — aucune ligne commune avec ce lot ; `src/nouveautes.js` et `src/nouveautesLangues.js`
(une ligne chacun en tête : union).

## Contrôles
- `scripts/audit-barre-racine.cjs` (nouveau) : R1 règle exécutée (8 cas de sites × propriétaire ou non), R2 barre rangée d'avant,
  R3 onglets d'espace sur l'écran du site, R4 coque (barre, espace, ‹, colonne, Messages joignable, nombre), R5 `aFaireSite` ;
  `--prouve` : 9 mutations rouges ; **rouge sur d4755cac0** (34 rouges : Stock dans la barre, Messages ajouté, aucun nombre).
- Rejugés sur la décision : audit-espaces (A1, `--prouve` vert), audit-onglets-sites, audit-barre-achats ; bancs navigation-sites
  (+ N0 : aucun onglet mélangé à la racine ni en tête de colonne ; 75/0), onglets-choix (K2 : rien de mélangé proposé ; K3 avec eBay),
  barre-sites-prouves, natif-coque, ebay-seul-parcours, messages-partout.

## Bonus non fait
Les rangées de sites « comme les comptes d'une banque » sur Aujourd'hui (proposées par le coordinateur comme bonus) : pas faites —
l'onglet du bas est l'entrée principale (dernière précision de Julien).
