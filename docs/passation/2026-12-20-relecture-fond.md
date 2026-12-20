# Relu sans naviguer — 20 décembre 2026 (ext. 5.732.0, `relecturefond`)

Branche `claude/lecture-seule-20dec` (ligne 9 du tableau des trains de la passation du 20 déc.).
Julien : « il faut que je navigue sur Vinted pour que ça lise, alors que ce n'est pas normal », puis
« ça doit marcher sur tous les sites ».

## La cause (mesurée dans le code 5.706 et 5.724)
La seule relecture de FOND du dressing Vinted était la moisson complète (alarme 20 min : profil, dressing,
ventes, achats, boîte, porte-monnaie), coupée à 4 min, le dressing rangé seulement à la FIN. Tout arrêt en
route (série trop longue, sas des favoris, 403 sur une liste de commandes, plafond de 4 moissons/h, premier
onglet seulement) jetait aussi le dressing, sans un mot. En naviguant, c'était la capture passive qui rangeait.

## Ce qui est fait (le récit complet est dans le bloc `<relecture-fond>` de `background.js`)
- Une RELECTURE DES ANNONCES à part, réveillée par `vrm-relais` (minuterie sans `alarms`, Orion) :
  - Vinted : chaque domaine ouvert dans un onglet pas endormi, un compte par réveil, le dressing seul par
    `dressingParLaPage` (les requêtes de SA page : `/api/v2/users/current` puis `/api/v2/wardrobe/{id}/items`,
    adresses intégrées, une requête à la fois, 403/429 ⇒ pause), rangé aussitôt ; toutes les 10 à 15 min au hasard ;
  - Vestiaire : « Mes articles » par `lireAnnoncesVcFav` (l'adresse que SA page a demandée, apprise), 20 à 30 min ;
  - Leboncoin : « Mes annonces » par `relireLbcEnFond` au plus une fois par heure tant qu'un onglet est ouvert.
- **Budget de lecture (20/h, §3)** : la classe `enligne` (sous la réserve de l'argent et des colis), aucun
  plafond ni défaut changé. Une relecture = UNE lecture du budget, la règle déjà décidée pour un dressing
  (`audit-enligne` B1, 5.709/5.710 : le budget demandé à chaque page coupait les dressings au milieu). À 10–15 min,
  c'est 4 à 6 lectures par heure et par compte au plus.
- L'heure suivante est rangée dans `chrome.storage.local` AVANT de lire (un fond tué ne relit pas en rafale).
- **Une lecture ratée ne range rien** : partielle, muette, refusée ⇒ le code de la raison, jamais une liste
  vide ; l'état illisible ⇒ `null` (`lireRelectureFond`, `relecturePourPresence`, `annoncesJamaisVues`).
- La présence porte `relecture` (heures et codes, jamais un titre) ⇒ l'app (`src/etatExtension/relecture.js`,
  règle pure) : dans la feuille du voyant, « Relu il y a … » (la plus récente des deux sources) et « Relecture
  auto vers 14:32 », ou la raison (« Pas relu : Vinted demande une pause jusqu'à 14:32 », « aucun onglet
  ouvert », « extension pas connectée »). Une extension d'avant la 5.732 ⇒ rien n'est dit.
- Les NOUVELLES annonces (jamais vues par ce navigateur pour ce compte ; la 1re relecture est le point de départ)
  sont rangées et données aux écouteurs (`ecouterAnnoncesNouvelles`) — la lecture du filigrane s'y branche.

## Preuves
- `scripts/audit-relecture-fond.cjs` (vrai `background.js`) : 42 verts ; `--prouve` 7/7 mutations rouges ;
  rouge sur 5.724 et 5.706.
- `scripts/bancs/voyant-extension.cjs` V5 : la feuille du voyant dit « Relecture auto vers HH:MM » pour le compte
  relu et « Pas relu : l'onglet est sur un autre compte » pour l'autre (390 tactile et 1512).
- `audit-enligne`, `audit-coherence`, `audit-extension-zip`, `audit-traduction`, `audit-quoi-de-neuf` verts.

## Geste de Julien
Installer la 5.732.0 quand elle est servie, garder un onglet vinted.fr (et leboncoin.fr / Vestiaire) ouvert.

## Preuve de couverture (20 déc., « le plus important »)

`node scripts/audit-couverture-lectures.cjs` exécute, pour chaque site et chaque sorte, l’audit qui prouve la lecture complète, puis les mutations « page manquée » (elles doivent rougir) ; `--vite` saute les mutations. Résultat au 20 déc. :

| site | annonces | ventes | achats |
|---|---|---|---|
| Vinted | PROUVÉ (pages jusqu’au bout, mutations `pages` et `passive` rouges) | PROUVÉ (mutations `complete` et `nouvelle` rouges) | PROUVÉ (mutation `complete` rouge) |
| Leboncoin | PROUVÉ (`--prouve`) | règle vérifiée, page manquée NON prouvée | TROU : relais passif seulement |
| Vestiaire | PROUVÉ (`--prouve`) | PROUVÉ (`--prouve`) | TROU : liste jamais vue (ouvrir une fois « Mes achats ») |
| eBay (serveur) | TROU : aucune preuve ici | règle vérifiée (90 j), page manquée NON prouvée | TROU : pas lus |

## Relu sans naviguer, par sorte (5.732)

- Annonces Vinted, Leboncoin, Vestiaire : relecture légère sans naviguer (ce lot).
- Ventes, achats, messages, porte-monnaie Vinted : moisson complète toutes les 20 min (onglet ouvert), pas encore la relecture légère.
- Avis, abonnés, notifications, favoris : lus quand la page les charge ou à la moisson ; aucune relecture légère.
- L’app montre « Annonces / Ventes / Achats / Messages / Avis / Notifications il y a … » par compte (feuille de l’extension, banc `voyant-extension` V6).

## Le robot ne se répète plus (20 déc., bug vu par Julien en 5.720)

« 49 annonces lues, dans VRM » redit toutes les quelques secondes sur vinted.fr. Cause : la seule garde était dans la page (`LUS_REDIT` de `vrm-capte.js`, mémoire de l’onglet), perdue à chaque nouvelle page et propre à chaque onglet. Correction dans le fond (`robotLu`, `vrmRobotLusDits` dans chrome.storage.local, §4.9) : la même lecture (site, compte, sorte, même nombre, aucun nouveau) est dite une fois par visite (30 min sans lecture de cette sorte = nouvelle visite) ; un nombre qui bouge (+N, −N) ou des nouveaux se disent aussitôt. Vaut pour les trois sites (même fonction : messages Leboncoin, j’aime Vestiaire). Banc `audit-robot-lu-redit` (10 contrôles, 8 rouges sur le code d’avant, `--prouve` 3/3).

## Les ventes et achats finis : seulement les dernières (20 déc., Julien)

Après « ne relis pas tout » puis « fais quelque chose d’intelligent », sa règle finale : « les ventes finalisées, si, ça doit être relu, mais simplement les dernières ». La 5.719 s’arrêtait déjà à la première page portant UNE transaction connue dans le même état (et toutes les ventes en cours connues revues). 5.732 : il faut une SUITE de 20 transactions connues dans le même état, d’affilée (`CMD_RECOUVREMENT`, les trois copies de la règle) — une vente apparue plus bas que la 1re page, sous des connues, est lue ; aucune date plancher. Tour complet de sûreté : chaque semaine (30 j avant), 10 pages anciennes par visite, dans le budget. Les annonces et les ventes et achats en cours : relus en entier, comme avant. Les détails d’une vente finie (date de versement) ne sont relus que tant qu’elle n’est pas datée (déjà le cas, 5.376). Banc `audit-lecture-incrementale` L8 : 1 200 finies connues ⇒ 1 requête de liste par visite (60 pour tout relire) ; 3 neuves ⇒ 1 203 rangées ; une neuve insérée en page 2 sous des connues ⇒ lue (rouge sur le code d’avant et sous la mutation `recouvrement`) ; une finie devenue annulée dans les dernières ⇒ nouvel état. `--prouve` 10/10.
