# 19 déc. — Sans doublons (`claude/sans-doublons-19dec`)

Julien : « à gauche, tu peux créer un groupe au niveau de la carte, et à droite, dans l'onglet groupe, tu peux créer un groupe.
C'est ce genre de choses en fait qui sont débiles. » Communauté est traitée par un autre chantier (`claude/communaute-separee-19dec`) ;
ici : **le reste de l'app**, chaque geste à UN seul endroit.

## Le banc : `scripts/bancs/doublons-actions.cjs`

Ouvre chaque écran et chaque panneau de Réglages (la liste de `clic-partout.cjs`, Communauté exclue sauf `AUSSI=communaute`)
à 390 px tactile sombre et 1512 px sombre, base inventée (`_base-messages-stock.cjs` + Leboncoin/eBay/Vestiaire), puis les
menus « ⋯ » et les feuilles de filtres de l'en-tête (`FEUILLES=tout` : toutes les commandes sans risque). Il signale :

| code | quoi |
|---|---|
| D1 | le même geste deux fois dans une vue : même NOM (normalisé : synonymes « ajouter = créer », « Imprimer » ⊂ « Imprimer 6 bordereaux » si le mot de tête est un verbe) ou même CIBLE (`href`, `data-tab`, `data-*-ouvrir`…) ; dans une feuille : un geste de la feuille déjà sur l'écran derrière |
| D2 | le même nombre écrit deux fois (hors N°, dates, durées, tailles, nombres < 2 sans devise ; une même notion exigée pour les petits nombres) |
| D3 | la même phrase de l'APP (le dictionnaire `fr`) sur 3 lignes ou plus — §7 : c'est UNE phrase, dans l'en-tête du groupe |
| D4 | deux systèmes de filtres qui proposent la même option ; une feuille de filtres qui redit ceux de l'écran |
| D5 | une carte qui répète une ligne déjà montrée (même texte de donnée hors liste et dans la liste) |

Ce qui se répète PAR ARTICLE (un « Imprimer » par ligne, un titre par carte) n'est pas un doublon : lignes et cartes sœurs sont
reconnues (`ligneDe`, `itemDe`, `parLigne`). Liste blanche `ADMIS` (chaque entrée porte sa raison, rapportée par le banc) :
« Pourquoi ? » par bloc · fermer/retour par couche · « Voir tout » par groupe · « Copier » par valeur · deux zéros d'argent ·
« Modifier » par réglage · « Créer une facture » ≠ « Ajouter une facture reçue » · deux pannes de lecture différentes.
Les doublons d'écrans tenus par un AUTRE chantier y sont aussi, marqués « SIGNALÉ » (le banc reste vert sur ce chantier-ci et
les nomme dans son rapport).

Lancer : `node scripts/bancs/doublons-actions.cjs` (variables : `CONFIGS=390s,1512s`, `ECRANS=<regex>`, `FEUILLES=0|entete|tout`,
`SHOTS=<dossier>` — chaque doublon entouré sur sa capture, `RAPPORT=<fichier.json>`, `BANC_DIST`). Long (~30 min par largeur
sous charge) : pas dans la CI, le morceau rapide est `ECRANS='^(menu|ventes\.ebay\.agent|stock|plat_vestiaire|compta\.factures|emails)$'`.

## Ce qui est réglé ici

| écran | doublon | réglé |
|---|---|---|
| Menu (390 et 1512) | « Modifier » d'« Autres écrans » et la rangée « Onglets de la barre » ouvrent la même feuille | la rangée n'est plus posée quand « Autres écrans » est là (`App.jsx`, Menu) ; banc `onglets-choix` K2 : une seule entrée |
| eBay › Ventes › À traiter | 4 « Actualiser » (retours, réclamations, agent, évaluations) | UN « Actualiser » en tête (`EbayATraiter`, `src/ebayGestion.jsx`) qui relit les quatre ; chaque bloc garde le sien ailleurs (`actualiserIci`) |
| Stock, téléphone sans meuble | « ⋯ » › « Ajouter un meuble » = « Créer un meuble » de l'état vide | la rangée du « ⋯ » se tait quand l'état vide la porte |
| Stock, ordinateur | « ⋯ » › « Trouver par photo », « Ajouter un meuble », « Assistant de rangement » déjà sur l'écran (appareil photo du champ « Où est… », état vide, carte « Assistant ») | les trois rangées ne sont plus dans le « ⋯ » à l'ordinateur ; l'appareil photo du champ porte `data-stock-recherche-photo` (banc `recherche-photo`) |
| Vestiaire › Publier, Leboncoin › à publier | « Extension pas connectée sur ce compte » sous CHAQUE article (×12, ×40) | dite UNE fois en tête de la liste, chaque bouton reste éteint, la raison en infobulle (`sansRaison`) |
| Argent › Factures | « ⋯ » › « + Nouvelle facture » alors que l'écran porte le plein « Nouvelle facture » ou « Créer une facture » (état vide) | la rangée du « ⋯ » seulement si l'écran n'en porte aucune |
| Messages, téléphone | « ⋯ » › « Chercher » alors que la loupe de la barre du haut ouvre la même recherche | la rangée seulement quand la barre n'a pas de loupe |
| Argent (vue v4) | la rangée « Comptes · 3 » dans le groupe des pages du « ⋯ » ET redite sous le panneau de la question | le panneau ne la redit plus dans cette feuille |
| E-mails, ordinateur | « ⋯ » › le choix du compte et « Relier ma boîte », déjà sur la rangée des outils | la règle CSS « ≥ 600 px : caché » était annulée par un `display: block` plus bas (corrigé) ; « Relier ma boîte » seulement au téléphone dans le « ⋯ » |

## Signalé aux autres chantiers (pas touché ici)

- **Achats / Colis › À retirer** (`claude/achats-refonte-19dec`) : « Code pas encore lu · à vérifier » sur chaque ligne (×60) — UNE
  phrase dans l'en-tête du groupe ; « 120 » écrit trois fois (deux tuiles + « 120 à relier à une vente ») ; à 1512, « Relier » en
  haut ET « 120 à relier à une vente » en bas ouvrent le même geste.
- **Argent › Statistiques** (`StatsQuestions`, chantiers style / clic-partout) : la réponse en tête redit la 1re ligne (« Où je vends ?
  Vinted » + la ligne « Vinted » ; « Quel compte vend le mieux ? vendeur_2 · 13 ventes » + la ligne « vendeur_2 · 13 ventes »).
  À 1512, l'état « pas su » est redit par chaque carte (« ouvre Ventes une fois » ×4, « bénéfice : ouvre Ventes pour le calculer » ×4).
- **Annonces / Ventes** (onglets de sites, `claude/onglets-sites-19dec` ; lignes de Ventes, `claude/clic-partout-19dec`) : au téléphone,
  la rangée des sites (« Vinted 1 024 ») et les statuts (« En ligne 1 024 », « Toutes 1 024 ») écrivent le même nombre trois fois ;
  Ventes porte trois commandes de filtre (sites, statuts, compte).
- **Communauté** (`claude/communaute-separee-19dec`) : « Créer un groupe » à la carte ET dans l'onglet Groupes (le cas de Julien).

## Preuves

- Rouge sur le code d'avant (`git archive origin/main`, construit à part) : menu, eBay À traiter, Stock, Vestiaire, Factures, E-mails.
- Rouge sur une mutation qui remet la rangée « Onglets de la barre » à côté de « Autres écrans ».
- Vert sur la branche (tous écrans, 390 et 1512), captures regardées.
