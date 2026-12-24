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

## 2e partie (24 déc., précisions successives de Julien, transmises par le coordinateur) — REMPLACE ce qui précède là où ça diffère
1. **Stock revient** (« on peut mettre Stock, et là on met le filtre eBay, Leboncoin… pour les deux plateformes ») : racine =
   Ma journée · sites · Stock · Argent, 5 places au plus (au-delà, les sites en trop au groupe « Sites » du Menu ; Stock et Argent
   restent). `N1_MELANGES` ne contient plus `garage`. Filtre « Tous · Vinted · eBay » en tête du Stock **au téléphone**
   (src/stockV2/StockV4.jsx, `filtrerLignesSite`) : il filtre la liste « À ranger » par `scSites` (les annonces LUES de l'article,
   par identité) ; les fiches à poster (aucune annonce) sont sous « Tous » seulement. ⚠️ Pas fait : le filtre sur les meubles
   (cases) et sur le Stock de l'ordinateur (StockV2) — aucune donnée « site » par case aujourd'hui.
2. **La barre = les sites de SON offre** (« pour les personnes qui n'ont que Vinted, il y aura que Vinted en bas ; tu mettras eBay
   pour ceux qui ont eBay ») : `sitesDeLOffreIci` (src/abonnement/plateformeOffre.js, `plateformeDansOffre` du serveur) puis
   `sitesBarreOffre` (espaces.js) ; offre pas sue, plan null, propriétaire ⇒ la règle d'avant (sites prouvés).
3. **Les autres sites floutés au Menu** (« dans le Plus, tous les autres floutés … eBay ⇒ offre supérieure … les autres, ça arrive
   bientôt ») : `sitesAutres` ⇒ 'offre' (ouvert, hors offre ⇒ groupe « Avec l'offre supérieure », feuille `MonteeSite.jsx` :
   LA proposition raison « sites », 24,99 € lu de la grille, bouton ⇒ `ouvrirOffres('illimite')` — ajouté à `OFFRES_DEMANDABLES`, il
   retombait sur 19,99 € —, « Changer plutôt de site » ⇒ l'écran des offres sur SON offre, « Une fois tous les 30 jours. ») ;
   'bientot' (fermé ⇒ « Arrive bientôt », l'écran Bientôt ; eBay aussi tant qu'il est fermé aux clients). Logo flouté
   (`.vrm-site-floute`), nom lisible, aucune donnée. Mention TVA : pas fournie ici (branche abonnement-montee non lue).
4. **Pastilles rouges des nouveautés** (« comme sur iPhone, des pastilles rouges avec un 1 ») : UNE pastille par onglet (barre du bas,
   tête de la colonne, onglets d'un espace) = le nombre du registre unique des nouveautés (`DiodeNouveaux` / `DiodeEspace`), rouge
   `#FF3B30`, « 9+ » au-delà ; le nombre « à faire » (À envoyer, Messages non lus) **ne va plus sur l'onglet**, il reste dans l'écran.
   Exception au rouge nommée : src/CLAUDE.md + `audit-rouge-doublon` R8 (une ligne de src/vu/nouveaute.css, mutation rouge).
5. **La visite d'un onglet** (src/vu/nouveaute.js « LA VISITE D'UN ONGLET », posée par la coque `poserVisiteOnglet`) : entrée ⇒
   pastille 0 (et la somme du site parent baisse d'autant) ; surbrillance tenue toute la visite (la note « vu après 1 s » et
   « touché » suspendues pour ses genres) ; sortie ⇒ TOUT est vu, arrivées pendant la visite comprises (correction de Julien) ;
   une capture pour un AUTRE onglet incrémente sa pastille en direct (journal de l'extension, déjà lu en direct).

### Inventaire des sortes de nouveautés (sorte → genre → onglet où elle brille)
| sorte (journal de l'extension / écran) | genre | onglet |
|---|---|---|
| vente Vinted | `ventes` | Vinted · Ventes (écran Ventes) |
| bordereau prêt | `expedier` | Vinted · Ventes |
| vente Leboncoin / Vestiaire | `leboncoin` / `vestiaire` | leur espace · Ventes |
| achat | `achats` | Vinted · Achats |
| code de retrait / colis à retirer | `retraits` | Vinted · Achats |
| message, offre reçue | `messages` (`offres`) | Vinted · Messages |
| message aux favoris envoyé | `favenvois` | Vinted · Messages |
| nouveau favori | `favoris` | Vinted · Favoris |
| annonce | `annonces` | Vinted · Annonces |
| commande eBay | `ebay` | eBay · Commandes |
| e-mail rangé | `emails` | E-mails (Menu : pastille sur sa tuile, pas d'onglet de barre) |
| litige | `litiges` | écran Litiges (aucun onglet d'espace ne le porte : eBay · Retours ne lit pas ce genre) |
| **sans genre aujourd'hui** : nouveau compte relié, avis/évaluation, versement eBay, message/offre/retour eBay | — | aucun écran ne les marque « Nouveau » : à brancher (chaque écran doit poser `useNouveautes` + `MarqueNouveau` sur SA liste) |

Contrôles : `audit-barre-racine` R1–R7 (79 contrôles, 21 mutations ; rouge sur d4755cac0), banc `barre-offre` (O1–O5),
`audit-sites-bientot` rejugé (13/13), `audit-rouge-doublon` R8.

## 3e partie — plus de page intermédiaire d'un site (24 déc., Julien après essai)
« Quand je clique sur l'onglet Vinted, ça me met, sur le même onglet, les 11 articles, Vinted, compte, extension, machin. Ça, tu
dégages et tu fais bien ce qu'on a dit. » ⇒ `espace_<site>` (lien, notification, ancien geste) part TOUJOURS sur l'onglet d'entrée
de l'espace — règle : **le dernier onglet ouvert de cet espace, sinon le premier de SA barre (Annonces)** — prouvé ou non ; seul un
site FERMÉ garde « Arrive bientôt ». La page `src/ecrans/EspaceSite.jsx` (et `EspaceEbayChoix`) n'est plus montée par la coque (le
squelette tient la place le temps d'un rendu) ; le compte et l'extension du site sont dans le « ⋯ » de l'espace (Comptes, Réglages
<site>). audit-barre-racine R4 (+ mutation), banc barre-offre O7 (toucher Vinted et `?tab=espace_vinted`), 22/0.
⚠️ Les bancs qui jugeaient cette page (espace-site-carre, espace-tuiles-uniques, identite-sites, aposter-pas-su, photo-compte-vinted,
vinted-menu-journee, rendu-sites, clic-partout, doublons-actions — ceux qui ouvrent `?tab=espace_…`) mesurent une page retirée : à
retirer ou à réécrire sur l'espace (pas fait ici).
