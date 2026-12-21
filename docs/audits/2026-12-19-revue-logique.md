# Revue logique de tous les écrans — 19 décembre 2026

Julien : « arrête de me faire des trucs comme ça, tu dois regarder toute l'application pour pas qu'il y
ait de bugs comme ça » (le même geste deux fois, les chiffres de l'app dans un groupe, un « 0 colis »
au-dessus d'une carte de colis, une rue en guise de nom de point relais).

Les bancs d'avant cherchaient les plantages et les clics morts. Celle-ci est une revue **à l'œil**,
comme un vendeur exigeant qui ouvre VRM pour la première fois : chaque écran, chaque feuille, avec
une question par élément — *est-ce à sa place ? est-ce dit deux fois ? deux éléments se
contredisent-ils ? un libellé est-il vague, technique, un bouche-trou ? un vide dit-il quoi faire ?
un nombre dit-il ce qu'il compte ?* (grilles `design-critique`, `impeccable`, `ux-copy`, CLAUDE.md §5 et §7).

## Méthode

- `origin/main` du 19 déc. (8ecf8b2f68), construit, servi avec une base **inventée** (le dépôt est public) :
  les mondes de `scripts/bancs/clic-partout.cjs` (branche `claude/clic-partout-19dec`) — 3 comptes Vinted,
  1 000 annonces, 1 000 conversations, ventes, achats, bordereaux, un compte Leboncoin, un eBay, Vestiaire.
- Profils : **tous** (4 sites, 3 comptes Vinted, Solo), **nouveau** (essai, aucune donnée), **un** (1 compte
  Vinted), **lbc** (Leboncoin seul), **en** (anglais). Le monde à 5 comptes n'existe pas dans les bancs : le
  profil à 3 comptes en tient lieu.
- 29 écrans (liens profonds) × 390 sombre et 1512 sombre pour « tous », 390 pour les autres. Une capture
  par écran (hauteur de la page entière, ≤ 1 900 px) et un relevé (titres, boutons, boutons pleins, libellés
  en double, phrases > 12 mots, bouche-trous) : script `revue.cjs` et captures dans le dossier de travail de
  la session (`…/scratchpad/revue/` et `…/scratchpad/revue2/`, **jamais commitées**).
- La machine était surchargée (charge 26 à 40) : des pages ont planté sous la charge (« Page crashed »),
  rejouées ; quelques écrans du profil « nouveau / lbc / en » n'ont pas pu être capturés, ils sont dits
  comme tels plus bas.
- ⚠️ **Artefacts du banc écartés** : ce qui ne vient que du monde inventé (les API servies `{}` : « eBay : pas
  pu lire » sur Messages d'un nouveau vendeur — le serveur réel répond `not-connected` et l'app le tait
  depuis le 16 déc. ; la carte de la Communauté « chargement impossible » ; Achats en squelette) n'est
  **pas** compté comme défaut.

## Comptes

| gravité | nombre |
|---|---|
| bloquant | 5 |
| gênant | 41 |
| détail | 16 |
| **total** | **62** |

## Les constats

Profils : **T** = tous les sites, 3 comptes · **N** = nouveau vendeur · **1** = un compte Vinted · **L** =
Leboncoin seul · **EN** = anglais. Propriétaire : la branche qui tient l'écran (§ « Par propriétaire »),
« — » = personne.

| # | écran | profil | ce qui ne va pas | pourquoi c'est faux | correction proposée | gravité | propriétaire |
|---|---|---|---|---|---|---|---|
| 1 | Aujourd'hui · « Ventes de la semaine par site » | T 390 | **eBay 0, Vestiaire 0** alors que l'Argent du même monde dit « il manque 2 sites » et que Ventes montre une vente eBay de la semaine | « pas su » affiché 0 (§5) : la case additionnait les seules lignes au nombre connu | un site pas lu ⇒ « — » (`src/aujourdhui/parSite.js`) | **bloquant** | **corrigé ici** |
| 2 | Statistiques · « Où je vends ? » | T 390 | « eBay 0,00 € · Vestiaire 0,00 € » sous un total « incomplet » | même défaut que n° 1 : un site pas lu devient 0,00 € | « — · pas lu » pour un site du `venduManque` | **bloquant** | style-mes-chiffres / clic-partout (`statsPanorama`) |
| 3 | Ventes · Leboncoin, Ventes · Tous | T 390, L 390 | la vente « Paiement en attente » est rangée dans **À envoyer** (« à générer » dans la vue Leboncoin, « En attente » + horloge dans « Tous ») | dire d'envoyer un colis pas encore payé ; deux écrans se contredisent sur la même vente | une vente au paiement en attente n'est jamais « à envoyer » (la règle de « Tous ») | **bloquant** | onglets-sites |
| 4 | Annonces · eBay | T 390 | « 1 article vendu sur eBay — **retire-la** de Vinted » | « article » est masculin depuis le 11 déc. (« retire-le ») ; texte en dur, sans `tr()` (anglais en français) | `retire-le`, clé `tr()` | gênant | clic-partout (`Ebay.jsx`) |
| 5 | Annonces · Tous | T 390 | puce Vinted « — » et « VRM n'a pas pu lire tes annonces — rien n'est perdu » alors qu'Aujourd'hui dit **En ligne 1 024** et Stock **1 024 articles** | deux écrans se contredisent ; l'alerte ne dit ni quel site ni quoi faire (§2.7) | une seule source pour « en ligne » ; l'alerte nomme le site et le geste (« Ouvre vinted.fr »). Vu sur une passe sur deux (la passe anglaise lit bien 1 024) : la contradiction naît d'une lecture ratée, l'alerte muette sur le geste est constante | gênant | onglets-sites |
| 6 | Favoris | T 390 / 1512 | trois états à la fois : « Extension pas connectée », « Favoris pas lus — Ouvre vinted.fr », « Favoris en cours de lecture » (+ « Extension pas joignable · Installer » à 1512) | trois phrases pour un seul état, dont deux se contredisent (pas lus / en cours) | UN état, une phrase, un geste | **bloquant** | app-intelligente (état de l'extension) |
| 7 | Brancher VRM ↔ Favoris, Automatismes, Annonces | T 390 | « Prêt · 7 comptes branchés · Extension : Fait » ici, « Extension pas connectée sur ce compte » ailleurs | les deux sont vrais (le compte / CE navigateur) mais disent l'inverse en mots | dire « pas dans ce navigateur » au lieu de « pas connectée » | gênant | app-intelligente |
| 8 | Brancher VRM | T 390 | « Compte non identifié » (Vestiaire) a une coche verte et compte dans les « 7 comptes branchés », mais l'état dit « Pas su » | une coche sur un compte qu'on ne connaît pas | ne pas compter ni cocher un compte non identifié ; le dire à part | gênant | — |
| 9 | Mes sites ↔ Mes comptes | T 390 | « Vestiaire Collective · 2 comptes » d'un côté, 1 compte Vestiaire de l'autre | le même nombre change d'un écran à l'autre (le « non identifié » compté ici) | même règle de comptage des deux côtés | gênant | onglets-sites (`MesSites`) |
| 10 | Mes comptes, Brancher VRM | T 390 | « n° compteVc » comme nom de compte | un identifiant technique en guise de nom | « Compte Vestiaire » + l'identifiant sous « Pourquoi ? » | détail | — |
| 11 | Partout (coque) | N 390, 1 390, L 390 | « Ton offre Solo : choisis le compte qui vend » montré à un vendeur **sans aucun compte** | rien à choisir ; reproche récurrent (§2.10) | ne demander qu'à partir de 2 comptes | gênant | clic-partout (déjà corrigé sur sa branche, `plateformesAChoisir`) |
| 12 | Partout (coque) | T, EN | le même bandeau Solo (2 phrases, 18 mots) en tête de **chaque** écran, en français dans l'anglais | > 8 mots visibles (§7) ; pas de `tr()` | « Choisis le compte qui vend » + Choisir ; `tr()` | gênant | clic-partout (`PlansSoloPro.jsx`) |
| 13 | Partout (coque) | N 390 | deux bandeaux empilés (essai + Solo) avant tout contenu, sur chaque écran | l'écran vide est poussé sous deux messages qui n'ont rien à voir | un seul bandeau à la fois, l'essai d'abord | gênant | clic-partout |
| 14 | Ventes, Messages, Achats (vides) | N 390 | « Aucune vente lue pour l'instant » d'un côté, « Relie ton premier compte » de l'autre, pour la même cause | trois vides, deux voix | la même phrase et le même geste partout (« Relier un compte ») | détail | clic-partout (Ventes) |
| 15 | Ventes · Tous | T 390 / 1512 | puces « V 30 · LBC 1 · eBay 1 » sous « En cours 63 · Terminées 91 » | les nombres des puces comptent les ventes **à envoyer**, sans le dire ; à côté d'un autre compte | la puce compte ce que montre l'onglet choisi, ou dit « à envoyer » | gênant | onglets-sites |
| 16 | Ventes · Tous | T 390 | « Toutes · 184 » en ligne de texte orpheline sous les onglets, alors que « Toutes 184 » est aussi un onglet (1512) | le même nombre deux fois (§7) | une seule entrée « Toutes » | détail | onglets-sites |
| 17 | Ventes · Tous | T 1512 | deux rangées de statuts sélectionnées en même temps : « En cours 63 » **et** « À envoyer 32 » | deux filtres qui se recouvrent (À envoyer ⊂ En cours) | une seule rangée, ou la 2ᵉ en sous-choix de « En cours » | gênant | clic-partout |
| 18 | Ventes (lignes) | T 390 | « Transporteur inconnu » sur **chaque** ligne | la même phrase sur chaque ligne (§7) ; ne dit pas quoi faire | une phrase dans l'en-tête du groupe, rien sur la ligne | gênant | clic-partout |
| 19 | Ventes (ligne eBay) | T 390 | logo eBay **et** « Sur eBay » côte à côte | dit deux fois | le logo seul | détail | clic-partout |
| 20 | Ventes (ligne Leboncoin) | T 390 / 1512 | « N° à poser » au téléphone, « N° ? » à l'ordinateur | deux mots pour le même état ; « N° ? » est un bouche-trou ; et le 11 déc. : plus d'invitation à écrire un N° | « — » sans invitation | gênant | clic-partout |
| 21 | Ventes | T 390 | « 27 dates limites à vérifier » | vague : quoi vérifier, où ? | « 27 sans date limite lue » + Pourquoi | détail | clic-partout |
| 22 | Ventes · eBay | T 390 | la vue eBay n'a pas la même forme que la vue Leboncoin (puces « En cours / Terminées / Annulées / Toutes » d'un côté, segments « À envoyer / En route / Terminées » de l'autre) | §2.11 : chaque site a les mêmes gestes | une seule forme de vue de site | gênant | onglets-sites |
| 23 | Ventes · eBay | T 390 | une puce « eBay 1 » seule sous le titre « eBay » | un filtre à un seul choix, déjà dit par le titre | pas de puce de site dans la vue d'un site | détail | onglets-sites |
| 24 | Ventes · Leboncoin | T 390 | « Bordereau à générer · 1 » (en-tête) + pastille « à générer » + phrase « Le bordereau se génère sur leboncoin.fr » | la même chose trois fois | l'en-tête et le geste (« Ouvrir sur Leboncoin »), pas la pastille | détail | onglets-sites |
| 25 | Lien `?tab=ventes&site=vinted` | T | ouvre « Tous » (eBay compris) au lieu de Vinted | un lien de site qui ne filtre pas (Leboncoin/eBay le font) | appliquer le site Vinted comme la puce | détail | onglets-sites |
| 26 | Annonces · Leboncoin | T 390 | « 70,00 € CA finalisé · 55,00 € En attente » en tête des **annonces** | de l'argent des ventes sur l'écran des annonces (hors de sa place) | le montrer dans Ventes · Leboncoin | gênant | onglets-sites |
| 27 | Annonces · Leboncoin | T 390 | « 1 lien à vérifier », « À faire · 3 », « 1 reçue ⓘ », « Données — Voir le détail » | quatre lignes vagues d'affilée | une seule rangée « À faire » qui nomme chaque chose | gênant | onglets-sites |
| 28 | Annonces · Leboncoin / Vestiaire | T 390 | « 999 à publier sur Leboncoin », chaque carte avec un bouton éteint + « Extension pas connectée sur ce compte » | la même raison sur chaque carte ; 999 boutons morts | la raison une fois en tête, les boutons cachés | gênant | onglets-sites |
| 29 | Annonces · Vestiaire | T 390 | « Boost : aucune boostée · 1 dont Vestiaire ne dit pas le boost » ; « 2 manquent · 8 à vérifier » | technique et illisible | « Boost — pas su » ; « Photos : 2 à ajouter » | gênant | onglets-sites |
| 30 | Annonces · Vestiaire | T 390 | « 4 favoris sur 1 annonce (N°1212 · 4) » | le même 4 deux fois dans la phrase | « 4 favoris · N°1212 » | détail | onglets-sites |
| 31 | Annonces · eBay | T 390 | un onglet « Annonces » à l'intérieur de l'écran « Annonces » | le titre redit par un onglet (doublon de navigation) | renommer « En ligne » | gênant | onglets-sites |
| 32 | Annonces · eBay | T 390 | « Programmées sur eBay — Lecture… » sans fin ; « Règle d'offre · à relire · 1 pas encore lue » | une attente sans fin ; libellé technique | « — · pas lu » + Pourquoi | gênant | onglets-sites |
| 33 | Annonces · Tous | T 390 | 1212 (vendue sur eBay) toujours « En ligne » avec le logo eBay | un logo de site où l'article n'est plus en vente | le logo seulement là où il est en ligne | gênant | clic-partout / sans-doublons |
| 34 | Messages · Vinted, Ventes | T 390 / 1512, 1 390 | en-tête de groupe « vendeur_1 » puis « vendeur_1 » sur **chaque** ligne — même avec UN seul compte (Messages et lignes de Ventes) | la même phrase sur chaque ligne (§7) | le compte une fois, dans l'en-tête | gênant | clic-partout (`FilsTous.jsx`) |
| 35 | Messages, Favoris | T 390 | une rangée « À vérifier » en tête, sans dire quoi | libellé vague | « 3 messages à vérifier » ou rien | gênant | clic-partout |
| 36 | Messages | T 1512 | une seule puce « V 1 000 » alors que Leboncoin, eBay, Vestiaire sont reliés | le filtre de sites ment par omission | toutes les puces de sites reliés, « — » si pas lu | gênant | onglets-sites |
| 37 | Favoris · autres sites | T 390 | « eBay 0 · Qui : pas fourni » ; « Vestiaire 0 · Pseudos dans ton navigateur » | un 0 sur des favoris jamais lus (eBay) ; deux sous-titres techniques | « — » ; « eBay ne dit pas qui » | gênant | relances-offres |
| 38 | Favoris | T 1512 | « Pause · Tout arrêter · Messages » au-dessus d'une liste vide ; « Messages » double l'onglet « Conversations » | gestes sans objet ; même navigation deux fois | pas de commande sans favori ; retirer « Messages » | gênant | relances-offres |
| 39 | Favoris | T 1512 | filtre « Compte : vendeur_1 » (Vinted) **et** « Site : Tous les sites » cochés ensemble | un compte Vinted ne vend pas sur les autres sites : les deux filtres se contredisent | le choix d'un compte Vinted coche Vinted | gênant | relances-offres |
| 40 | Menu | T 1512 | à l'ordinateur, le Menu redit la colonne de gauche (Argent, Stock, Favoris, E-mails, Automatismes deux fois à l'écran) | doublon de navigation | à l'ordinateur, Menu ne montre que ce que la colonne n'a pas | gênant | — |
| 41 | Menu | T 1512 | « Onglets de la barre » à l'ordinateur, où il n'y a pas de barre | un réglage hors de sa place | le cacher à l'ordinateur | gênant | — |
| 42 | Menu | T 390 | « Autres écrans » ne contient qu'« Argent » ; « À distance » rangé sous « Aide » | une section d'un seul élément ; « À distance » n'est pas de l'aide | ranger Argent dans Outils, « À distance » dans Outils | détail | — |
| 43 | Colonne (ordinateur) | T 1512 | « État des actions » | vague (de quelles actions ?) | « Ce que fait VRM » | détail | — |
| 44 | Achats (lien « à retirer ») | T 390 | « En cours 120 · Finalisés 120 » | le même nombre dans deux onglets exclusifs : l'un des deux compte faux | chaque achat dans un seul onglet | gênant | achats-refonte |
| 45 | Achats | T 390 | « Point relais inconnu » comme en-tête de 120 lignes « Code pas encore lu · à vérifier » | un groupe nommé par ce qu'on ignore ; la même phrase sur chaque ligne | grouper par point lu, le reste dans « À vérifier », la phrase une fois | gênant | achats-refonte |
| 46 | Statistiques | T 390 | trois cartes « — · pas encore calculé » d'affilée | trois vides sans raison ni geste | une ligne « Calculé après la lecture des ventes » | gênant | style-mes-chiffres |
| 47 | Argent | T 390 | « Ouvre Ventes une fois : le graphique s'y calcule » | un graphique qui exige d'aller sur un autre écran | le calculer ici (même règle) | **bloquant** | style-mes-chiffres |
| 48 | Argent · Statistiques | T 390 | le lien `tab=dashboard` s'appelle « Statistiques », `tab=compta` « Argent » ; Menu dit « Argent » pour l'un, la colonne pour l'autre | deux noms qui se croisent | un nom par écran, le même partout | détail | style-mes-chiffres |
| 49 | Aujourd'hui · Achats | T 390 | « Part du CA — dépensé ÷ CA », « Écart de panier — vente − achat » | des formules en guise de libellé | « Part des achats dans le vendu » ; la formule sous Pourquoi | gênant | — |
| 50 | Aujourd'hui · Achats | T 390 | anneau « Par marque » : 3 achats, 100 % « Marque non renseignée » | un graphique qui ne montre que l'absence de donnée | pas d'anneau sans au moins une marque connue | gênant | — |
| 51 | Aujourd'hui | T 390 | « En attente — » et « Disponible — » sans raison | « — » doit porter sa raison (§5) | « — · pas lu » + Pourquoi | gênant | — |
| 52 | Aujourd'hui | T 390 | « Coefficient, marques, sites — Voir » | trois mots techniques pour une porte | « Plus de chiffres » | détail | — |
| 53 | Automatismes | T 390 | « Allumé sur 0 / 3 comptes » sur 8 lignes, à côté d'un interrupteur éteint ; « Masquer sur Vinted · Toujours · Toujours actif » | dit deux fois par ligne ; la même phrase sur chaque ligne | l'interrupteur seul ; le détail quand c'est partiel | détail | relances-offres |
| 54 | Automatismes | T 390 | « Journal pas encore lu — L'extension 5.670 ou plus le publie » alors que la 5.709 est branchée | un numéro de version au vendeur, et faux ici | « Pas encore lu — ouvre vinted.fr » | gênant | app-intelligente |
| 55 | Annonces (vide) | N 390 | recherche, filtre, puce « Tous », choix de compte et trois onglets à 0 au-dessus de « Aucune annonce en ligne » | des outils de tri sur une liste vide | sans annonce : le vide et son geste seuls | détail | onglets-sites |
| 56 | Aujourd'hui | L 390 | grand bouton éteint « Aucun bordereau à imprimer » au-dessus de « À envoyer 1 » | un bouton mort en place d'honneur ; et il semble contredire « 1 à envoyer » (le bordereau Leboncoin se fait sur leboncoin.fr) | pas de bouton sans bordereau ; « 1 à envoyer sur Leboncoin › » | gênant | clic-partout (`Aujourdhui.jsx`) |
| 57 | Aujourd'hui · Achats | L 390 | un bloc entier « Dépensé — · Panier moyen — · Achats — · Part du CA — · Écart de panier — » et un graphique vide pour un vendeur sans achat relevé | un bloc de tirets ne dit rien (§5 : « — » avec sa raison) | une ligne « Achats pas encore lus » + le geste, ou rien | gênant | — |
| 58 | Mes sites | L 390 | Vinted et Vestiaire « À ouvrir sur l'ordinateur », eBay « Pas relié · Relier » pour un vendeur qui n'utilise aucun des trois | deux mots pour le même état (pas relié) ; une invitation à ouvrir un site qu'il n'utilise pas | « Pas relié » + Relier pour les trois | gênant | onglets-sites (`MesSites`) |
| 59 | Fiche d'un article (depuis Annonces) | T 1512 (audit design) | « Prix — » dans la fiche alors que sa ligne dit 30 € | « — » veut dire « pas su » (§5) ; ici le prix est connu, il n'est simplement pas encore chargé | pendant le chargement, un squelette (état `undefined`), « — » seulement si la lecture a raté. Revérifié ici : la fiche de « Nike Samba OG · 36 · 1200 » montre « 30,00 € Prix » après 4 s — c'est un « — » transitoire, pas un faux prix | détail | clic-partout (fiches) |
| 60 | Messages, ouvert par un lien `?tab=messages&site=leboncoin` | T 390 / 1512 (audit design) | les conversations Vinted (logo « V ») en tête, le filtre reste « Tous » | le lien est celui des notifications captées (`src/capteNotif/regle.js`, `arrivee.js`) et de Ma journée : « nouveau message Leboncoin » ouvre les messages Vinted. Le logo est juste, c'est le filtre qui n'est pas suivi : `FilsTous` ne lit que le choix rangé (`useFiltreSites('messages')`, que seul SON toucher écrit) et ignore le `site` du lien ; le commentaire de `src/liensEcrans.js` (« la liste unifiée garde déjà le site d'un lien ») est faux | un filtre PASSAGER pris du lien (sans écrire le choix rangé), avec « Tous » pour en sortir ; banc : lien `site=leboncoin` ⇒ aucune ligne `data-site` d'un autre site | gênant | clic-partout (`FilsTous.jsx`) ; onglets-sites pour la règle de lien |
| 61 | Annonces · Tous | T 1512 (audit design) | « 1027 annonces » sous des puces qui disent « 1 024 » | deux nombres pour la même notion sur un écran (§7) : l'un somme les puces par site (un article sur deux sites compte deux fois), l'autre compte les articles | un seul nombre (les articles), la note « un article sur deux sites compte sur chacun » sous Pourquoi ; et le même format (1 024) partout | gênant | onglets-sites |
| 62 | Coque (badge) | T 390 / 1512 (audit design) | « Hors ligne » + Wi-Fi barré quand le réseau marche mais que la base ne répond pas | une affirmation fausse : le vendeur vérifie son Wi-Fi pour rien. Voulu le 17 déc. (« hors-ligne-pareil » : `useBadgeHorsLigne`, `src/App.jsx`, une coupure de la base de moins d'une heure se dit comme le hors ligne) ; et `PorteConfidentialite.jsx` passe hors ligne sur toute erreur du `fetch` de la sonde | même badge, mais « Données injoignables » quand `navigator.onLine` est vrai (Wi-Fi non barré) ; « Hors ligne » seulement sans réseau | gênant | — (choix du 17 déc. à retrancher, pas corrigé ici) |

Le n° 17 (deux statuts « choisis » à la fois dans Ventes à 1512) est aussi relevé par l'audit design
(`docs/audits/2026-12-19-audit-design.md`, branche `claude/audit-design-19dec`) : même constat, même propriétaire.

**Pas vu dans cette revue** (pages plantées sous la charge, à refaire au calme) : Semaine (390 et 1512),
Annonces · Leboncoin à 1512, et les écrans secondaires (Stock, Compta, Colis, Paramètres en détail) des profils « 1 compte », « Leboncoin seul » et
« anglais » (captures prises : `…/scratchpad/revue/`). Les feuilles (fiches de vente,
d'annonce, d'achat) n'ont été ouvertes que par le banc `clic-partout` de leur propriétaire.

## Les 15 premiers (par gravité, puis par portée)

1. n° 1 — eBay et Vestiaire « 0 » dans « Ventes de la semaine par site » (corrigé ici).
2. n° 2 — « Où je vends ? » : eBay / Vestiaire 0,00 € sous un total incomplet.
3. n° 3 — une vente Leboncoin au paiement en attente rangée « À envoyer ».
4. n° 7 — « Prêt » ici, « Extension pas connectée » ailleurs.
5. n° 6 — Favoris : trois états contradictoires de l'extension.
6. n° 47 — un graphique d'Argent qui exige d'ouvrir Ventes.
7. n° 5 — Annonces « pas pu lire » sans geste (et, ce jour-là, contre « En ligne 1 024 »).
8. n° 44 — Achats : En cours 120 = Finalisés 120.
9. n° 11/12/13 — le bandeau Solo partout (même sans compte, en français dans l'anglais, empilé avec l'essai).
10. n° 15 — des nombres de puces qui ne disent pas ce qu'ils comptent.
11. n° 18/34 — la même phrase sur chaque ligne (« Transporteur inconnu », « vendeur_1 »).
12. n° 22 — Ventes · eBay et Ventes · Leboncoin n'ont pas la même forme.
13. n° 26 — de l'argent des ventes en tête des annonces Leboncoin.
14. n° 60 — une notification « message Leboncoin » ouvre les messages Vinted (le site du lien n'est pas suivi).
15. n° 62 — « Hors ligne » dit quand c'est la base qui ne répond pas.

## Par propriétaire (à transmettre)

- **onglets-sites** (`claude/onglets-sites-19dec`) : 3, 5, 9, 15, 16, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 36, 55, 58, 61 ; 60 (la règle d'un lien de site).
- **clic-partout** (`claude/clic-partout-19dec`, lignes de Ventes, et aussi `PlansSoloPro.jsx`, `FilsTous.jsx`, `Ebay.jsx`
  qu'il retouche) : 4, 11 (fait chez lui), 12, 13, 14, 17, 18, 19, 20, 21, 33, 34, 35, 56, 59, 60 ; 2 avec style-mes-chiffres.
- **style-mes-chiffres** (`claude/style-mes-chiffres-19dec`) : 2, 46, 47, 48.
- **achats-refonte** (`claude/achats-refonte-19dec`) : 44, 45.
- **relances-offres** (`claude/relances-offres-19dec`) : 37, 38, 39, 53.
- **app-intelligente** (`claude/app-intelligente-19dec`) : 6, 7, 54.
- **sans-doublons** (`claude/sans-doublons-19dec`) : 33 (une annonce vendue ailleurs et encore « en ligne » avec le logo du site vendu).
- **communaute-separee** : rien de nouveau dans ce monde (la carte n'y charge pas : artefact) — à revoir sur sa branche.
- **Personne** : 1 (corrigé), 8, 10, 40, 41, 42, 43, 49, 50, 51, 52, 57, 62.

## Ce qui est corrigé sur cette branche (`claude/revue-logique-19dec`)

- **n° 1** : « Ventes de la semaine par site » passe par `ventesParSite` (`src/aujourdhui/parSite.js`) : un site
  dans `venduManque` (pas lu), une ligne au nombre pas su, ou une lecture en cours sans ligne ⇒ « — ». Et la
  vraie cause du « eBay 0 » de ce monde : eBay est LU, mais sa vente de la semaine n'a pas de montant lisible ;
  elle tombait dans `venduNonComptees` (hors des lignes au montant) et disparaissait du NOMBRE. Une vente sans
  montant reste une vente : elle compte dans sa case (`sansMontant`, filtré sur la semaine). Branche
  (`src/aujourdhui/Branche.jsx`) porte `comptes.manque` / `comptes.enAttente` / `comptes.sansMontant` jusqu'à la
  case ; un vrai zéro lu reste 0.

## Ce qui est gardé pour toujours — `scripts/audit-logique-ecrans.cjs`

Lancé avec tous les audits (`scripts/lancer-audits.cjs`, CI « Audits », dist/ fourni par le job Construire).
- **A1** la règle par site (6 cas : lu, pas lu, vrai zéro, compte Vinted pas su, login Vinted pas lu, vente sans montant comptée) et son
  branchement (Aujourd'hui passe par elle, Branche lui passe ce qui manque).
- **A2** aucun libellé-bouche-trou « Paire {n} », « Relais {n} », « Colis {n} »… dans le catalogue français
  (3 exceptions nommées : un article de lot sans nom, une ligne d'atelier, un compte en mode présentation).
- **B0** auto-contrôle : chaque règle rendue est d'abord jouée sur une page fabriquée où son défaut est posé
  (et son contraire propre) — une règle aveugle fait rougir l'audit.
- **B1** aucun bouche-trou visible (« Transporteur », « Relais 0 », « Paire 7 », `undefined`…).
- **B2** aucun « 0 » / « Aucun » en tête d'une liste non vide de la même chose.
- **B3** un écran filtré sur un site (Ventes · Leboncoin, Ventes · eBay, Ventes filtré sur Vinted par sa puce)
  ne montre aucune ligne d'un autre site.
- **B4** le même geste (même libellé) n'est pas offert deux fois sur un écran, hors listes.
- **B5** Aujourd'hui : la vente eBay de la semaine (montant pas lu) compte : la case eBay ne dit pas « 0 ».

Preuves :
- **Rouge sur le code d'avant** : l'audit lancé sur le dist d'`origin/main` (8ecf8b2f68) : B5 ✗
  (`vinted:13,leboncoin:1,vestiaire:0,ebay:0`) ; sur le dist de cette branche : B5 ✓.
- **Mutations** (`--mutation=parsite|placeholder|zero|scope|double`) : chacune réaffaiblit une règle et fait
  rougir au moins un contrôle (relevé dans la PR).
