# Ce qu'il reste à faire — passation du 2 décembre 2026 (après-midi)

> Dossier pour les prochaines sessions. Lis d'abord `CLAUDE.md` en entier, puis ce fichier.
> État pris le 2 déc. vers 14 h 30 UTC. Main : `a166aed68`. Extension servie : **5.492.0**.
> Tout ce qui suit est vérifié dans les PR ouvertes et les rapports des agents de la session
> du 1er–2 déc. Rien n'est deviné : quand une chose n'a pas été mesurée, c'est écrit.

---

## 0. En une minute

- **Ce qui est en ligne depuis le 1er déc. (session du train)** :
  - #1565 litige reçu par e-mail notifié ;
  - #1643 (10 PR) : « Achetés, pas en ligne » juste (#1620), tout compter tous sites (#1627),
    étagère « À poster » (#1572), plusieurs articles par case (#1597), marque par vendeur (#1581),
    rafale + un seul « + » (#1578), stock « — » au lieu de 0 (#1579), fiabilité 1er déc. (#1574),
    bilan semaine (#1566), bancs réparés (#1607) ;
  - #1630 achats eBay stockés et comptés, « vendu » au Stock tous sites par identité ;
  - #1575 factures traduites selon la destination, refaites ;
  - #1658 = extension 5.487.0 (#1568 ventes expédiées relues, #1573 panneau refait,
    #1582 dates de versement rattrapées).
- **L'autre session de Julien** a aussi publié beaucoup (5.488 → 5.492, #1619, #1618, #1646–#1656,
  #1663…), parfois **sans attendre un CI vert** et en **relevant le budget de démarrage**
  (2008→2010 Ko Ma journée, 1966→1968 Ventes) — voir §6.
- **Le blocage principal** : `budget-vitesse`. Main dépasse même le budget relevé
  (≈ 2013/2010 et 1973/1968). La PR #1659 (−65 Ko) est la clé de tout le reste de l'app.

---

## 1. La file de mise en ligne (ordre conseillé)

Règles du train (jamais négociables) : vrai `git merge origin/main` ; **CI complet** sur la tête
fusionnée ; **aucun rouge nouveau par rapport à main, comparé par nom** ; jamais de CI annulé ;
jamais de budget relevé ; jamais de contrôle affaibli ; production vérifiée après chaque fusion
(`/api/sante` via l'outil Vercel — le proxy de la session bloque vrm.center en `curl`).
Paquets d'app de 4 à 6 PR au plus ; extensions par petits lots servis sous **un** numéro neuf,
au-dessus de tout ce qui a jamais été servi.

### 1.1 D'abord
| PR | quoi | état | à faire |
|---|---|---|---|
| **#1659** `claude/budget-demarrage` | −65 Ko au démarrage (loupe, 14 feuilles de Comptabilité, 5 panneaux de Paramètres, Factur-X à la demande) | 4 rouges nouveaux en CI : `audit-memo-court` (§7), `audit-parcours-arrivee` (R8), `audit-politique-hotes`, test `guide-reception-isolation` (`c.useReceptionEmails is not a function`) | Les contrôles lisent du code déplacé dans des morceaux paresseux : apprendre aux audits (et à `scripts/_source-app.cjs`) à lire les fichiers déplacés, **sans affaiblir** ; garder `useReceptionEmails` exporté là où le test l'attend. Refusionner main (l'autre session l'a alourdie). Mesurer contre le budget **d'origine** (2008/1966) aussi. |

### 1.2 App — prêtes, attendent #1659
| PR | quoi | remarques |
|---|---|---|
| #1649 `claude/ebay-parite-2` | eBay comme Vinted : annonces en ligne/terminées/vendues dans Annonces, Ventes « À envoyer », montant reçu | Remplace #1608. Code eBay chargé à la demande. Bancs verts ; `achats-sourcing` corrigé (attente de l'enregistrement, pas un délai fixe). |
| #1661 `claude/ebay-envoi-2` | étiquette eBay déposée → Imprimer, « Livrée » lue chez eBay (GetOrders `ActualDeliveryTime`), prix reçu | Après #1649. Posée sur #1659. Aucune vente eBay réelle en base : rien vérifié sur une vraie commande. |
| #1576 `claude/vestiaire-nickel` | argent Vestiaire par la frise, date écrite lue, tuiles en tête | +110 o gzip au démarrage. |
| #1577 `claude/garde-fraicheur` | chien de garde de la fraîcheur (un flux cassé dit une fois) | DonneesDu chargé à la demande. Dates Paris. |
| #1570 `claude/ia-messages-favoris` | « Écrire avec l'IA » (clé du vendeur : Claude/ChatGPT/Gemini) | **Renvoyée** : `audit-centre-aide` rouge. L'IA reste avec SA clé (jamais celle de Julien pour les autres). `api.openai.com` non joignable depuis la session — Vercel pas vérifié. |
| #1606 `claude/fiche-frise-heros` | fiche d'une paire en frise prouvée + la Une d'Aujourd'hui | À relancer sur main ; lancer `fiche-directe`, `aujourdhui-propre`, `journee-stats`, `bugs-totale-journee` avant fusion. |
| #1660 `claude/relier-attente` | Relier depuis « Article en attente » (filtre « Pas encore en ligne », article choisi), deux colonnes au téléphone, Grille/Liste | Débloquée : #1618 est sur main. Refusionner main. |
| #1612 `claude/coque-logo-nom` | logo sans carré (`<svg><use>`), notifications à droite, E-mails à pastilles | Contient #1567 (Favoris dans le menu). Le train doit y fusionner main lui-même. |
| #1662 `claude/attente-photos` | photos dans « Article en attente » : ajouter (Rafale/Photothèque), ranger, couverture, retirer + Annuler | **En reprise** : Julien veut que **l'app** prépare (pas de réglages à la main), avec l'animation de préparation de #1578 (`PreparerPhotos.jsx`), « Original/Préparée », sans abîmer la photo. |

### 1.3 App — renvoyées à leurs auteurs (rouges nouveaux)
| PR | rouges | note |
|---|---|---|
| #1580 Communauté pro | `audit-style-vintex` (bleu vif `#3366B8`, `#5E92E3` dans `src/communaute/groupes.css`), `audit-vendeur-neutre`, `audit-safari` (`navigator.share` sans test, `CreerGroupePro.jsx:76`), `audit-photos-vinted` | La migration **051 est appliquée en prod** et vérifiée fermée (anon/PUBLIC sans `execute`). Les `revoke` statiques ont été ajoutés pour le test. |
| #1595 Achats complets | `audit-suivi-commandes` (1/59) | Base ancienne : refusionner main, lancer **tous** les audits. |
| #1569 Agir si connecté | `audit-baisse-conseillee`, `audit-contre-offre-page`, `audit-essoufflement` | Garder la porte `peutAgir` ET leurs règles. |
| #1591 Liens d'achat enregistrés | `audit-compta-donnees`, `audit-liaison-sites`, `audit-numerotation-lecteurs` | `save` doit rester autonome (les tests l'extraient en texte). |
| #1592 Paramètres pro | `audit-boutons-natifs`, `audit-photos-vinted` | Photos de profil Vinted par `PhotoVinted`. |
| #1642 Tout supprimer (compte Vinted) | `audit-chrome-en-dur`, `audit-config-facture`, `audit-vendeur-generaliste` | Après #1592. Garde N°, déclarations URSSAF, factures émises ; ventes/achats gardés par défaut. |

### 1.4 Extension
Main sert **5.492.0** (autre session). Tout lot à nous prend **≥ 5.493.0** (revérifier les PR
ouvertes juste avant ; l'autre session a ouvert #1664 en **5.495.0**).
| PR | quoi | état |
|---|---|---|
| #1596 onglet de travail tenu | un envoi aux favoris ne s'arrête plus « onglet fermé » | refaite sur #1573 ; lot B |
| #1599 « VRM · Importer » sur la page Vendre | import des photos d'un dossier, annonce reconnue, « publier aussi ailleurs ? » | `vrm-importer.js` déclaré pour Orion ; lot B |
| #1622 pause sur 429/403 (cloche, page article) | pause posée, favori remis en attente | lot B |
| #1601 IA favoris + date de versement Vestiaire + compteur 404 | **conflit** avec main dans `background.js` (`dernierStatut` de l'autre session vs compteur `casse`) | en refonte |
| #1635 achats d'un autre outil Vinted, phase 1 | voir §3 | lot C |
| #1600 lecture de la marque par vendeur | **déjà dans main** par #1619 — à fermer comme fusionnée | — |

---

## 2. Les données — ce qui reste faux ou pas lu

1. **Liste des ventes et achats Vinted** : `/api/v2/my_orders` répond **404 depuis ~23 nov.** sur
   tous les comptes. La 5.477+ capte passivement la forme de la nouvelle liste
   (`/escrow-orders/api/v2/current-user/escrow-orders`) dans `harvest_{uid}_forme_escrow_orders`
   (clés seulement). **Le parseur n'est pas écrit** : il faut d'abord que Julien ouvre « Mes ventes »
   et « Mes achats » sur vinted.fr avec l'extension ≥ 5.487, puis lire la forme (lecture seule)
   et écrire la fusion (n° de transaction, statut texte, id d'article, côté acheteur/vendeur — sinon rien).
2. **Dates de versement** : 1 825 ventes finalisées sans date (1 732 sur le compte principal). Seule
   source fiable : le détail de chaque transaction, lu un par un par la page (5.487+, ~18/h, plus
   récentes d'abord — décision du 15 nov.). Compta affiche « Dates de versement : N / 1 825 ».
3. **Leboncoin pro** : jamais lu en entier. Leboncoin n'affiche les annonces pro qu'après
   « Changer de compte ». Geste de Julien : Changer de compte → pro → Mes annonces (jusqu'en bas)
   → Mes transactions. Puis vérifier `lbc_listings.lectures` ; sinon élargir `requeteTableau`
   (filtre `store_id` ?) sur la forme vue dans `lbc_recon.envois`.
4. **Vestiaire** : messages aux « J'aime » (5.459) jamais exécutés chez lui ; offres : geste jamais
   appris (`vc_offres_ui` absent) ; achats Vestiaire jamais lus ; date de versement → #1601.
5. **eBay** : 0 commande, 0 achat en base au 1er déc. Tout le code eBay récent n'a tourné que sur
   des exemples documentés.
6. **Marque invisible** : clé `vrm_cle_marque` et `marqueId` **absents en production** au 2 déc.
   (rien n'a encore été marqué avec la règle par vendeur).

---

## 3. Kops et V-Tools — achats des comptes d'achat via un autre outil Vinted

### 3.1 L'idée de Julien (1er déc.)
Ses **comptes d'achat** ne sont pas connectés à VRM. S'ils sont connectés à un outil tiers
multi-comptes (« Cops »/Kops, ou VTools/V-Tools), l'extension pourrait, quand Julien ouvre cet
outil, récupérer **tous les achats** de ces comptes, leurs **n° de suivi**, transporteurs, états,
et tout ce qu'il faut pour que VRM marche (Achats, retraits, prix d'achat, Relier).
Captures envoyées : une app web (mobile) avec « Pro », barre « Flux · Filtres · Comptes · Achats ·
Messages · Plus » ; messages par compte (ex. `kenellecancale35`) ; commande « Payé » avec la boîte
Vinted « Vérifie ta commande avant le … » ; « Suivi du colis » (BRT, n°, « Completed », frise
datée) ; « Détails du produit » (ITEM ID, ID vendeur, prix + frais, total, catégorie, marque,
taille, état, pays).
⚠️ Une de ces captures montrait un message Vinted « **Compte bloqué : Activité frauduleuse** » au
compte `kenellecancale35` (2 jours avant le 1er déc.) — signalé à Julien.

### 3.2 Ce qui est fait : PR #1635 (phase 1, extension 5.486.0 → à renuméroter ≥ 5.493)
- **Domaines trouvés par recherche, non confirmés** : Kops = `getkops.com` (Trustpilot, Apify,
  extension « Kops Filter Exporter ») ; V-Tools = `v-tools.com` (`custom.v-tools.com`,
  `dashboard.v-tools.com`). On ne sait pas lequel est celui des captures ni l'adresse exacte de
  l'app web. La session ne pouvait joindre aucun des deux sites.
- **Éteint par défaut**. Aucune permission fixe : 4 motifs en permissions **optionnelles**
  (`*.getkops.com`, `getkops.com`, `*.v-tools.com`, `v-tools.com`). Allumer = panneau →
  Paramètres → « Achats d'un autre outil » → Allumer → page `tiers.html` → « Autoriser » (Chrome
  ne demande une permission que depuis une page d'extension). Éteindre rend la permission.
- **Ce qui est lu** : seulement la **forme** des JSON que la page de l'outil charge elle-même
  (noms de champs, types), jamais les valeurs. Clés à chiffres et listes indexées par pseudo → `#` ;
  chemins : mots en minuscules seulement, ids → `:x`, paramètres sans valeurs. Aucune requête de
  l'extension vers l'outil, aucun cookie ni en-tête lu, rien écrit chez l'outil.
- Rangé dans `harvest_{owner VRM}_forme_tiers_{t1|t2}` (`t1` = Kops, `t2` = V-Tools ; les noms
  n'apparaissent **jamais** dans un texte visible — règle du 1er déc. : pas de noms de concurrents).
- Orion (iPhone) : « Ce navigateur ne sait pas le faire ».
- Preuves : `scripts/audit-achats-outil-tiers.cjs --mutations` (16/16), banc
  `scripts/bancs/achats-outil-tiers.cjs` (40 verts). Passation : `docs/passation/2026-12-01-achats-outil-tiers.md`.

### 3.3 Ce qui reste : phase 2 (l'import)
`achatsTiersCertains()` rend `null` (« pas su ») tant que la forme n'est pas relevée. Règles fixées :
- un achat n'est gardé que s'il a le **n° de transaction Vinted et/ou l'id d'article**, un **n° de
  suivi + transporteur**, et un **montant en EUR** (autre devise ⇒ écarté et dit) ;
- il devient un achat d'un « compte d'achat » non connecté à VRM, **dédoublonné** par n° de
  transaction / id d'article avec les achats Vinted déjà captés ; **jamais par titre** ;
- pseudos et messages des autres personnes **jamais** stockés ;
- il nourrit les mêmes structures que les achats Vinted : Achats (onglets, transporteur, frise,
  « à retirer », codes de retrait), Relier, prix d'achat du **reçu** (`src/prixAchatRecu.js`),
  registre/livre de police, « Achetés, pas en ligne ».

### 3.4 Ce que Julien doit faire pour débloquer la phase 2
1. Installer l'extension qui contient #1635.
2. Panneau → Paramètres → « Achats d'un autre outil » → Allumer → Autoriser.
3. Dans le même Chrome, connecté à l'outil, pour **un** compte d'achat : Achats (jusqu'en bas),
   une commande, « Suivi du colis », « Détails du produit ». Puis pareil pour un **2ᵉ** compte, dont
   une commande « Completed ».
4. Dire « forme relevée » ; la session suivante lit les lignes `forme_tiers_*` (lecture seule) et
   écrit l'import.
5. **Répondre** : quel outil (Kops ou V-Tools) et quelle adresse exacte il ouvre.

### 3.5 Points d'attention
- **Conditions d'utilisation** : lire les pages d'un autre service, même pour ses propres données,
  peut aller contre ses CGU ; et ces outils multi-comptes vont eux-mêmes contre la règle Vinted
  « un compte personnel par personne ». La phase 1 ne lit que ce que son navigateur affiche, après
  son autorisation explicite, sans requête. C'est **son** choix de l'allumer — le lui redire.
- **Ce que la capture ne voit pas** : données arrivant par WebSocket, Server-Sent Events, ou HTML
  rendu côté serveur.
- **Coordination** : l'autre session a ouvert **#1664 « Achats comme Kops »** (onglets de statut,
  code de retrait, délai, suivi en frise, extension 5.495.0). C'est une refonte **visuelle**
  d'Achats inspirée de Kops, distincte de l'import ; vérifier qu'elle ne duplique pas les règles
  de #1595 (transporteurs, argent à revenir, points relais) ni la frise de #1606.

---

## 4. Le filigrane (marque invisible par vendeur)

- **En ligne** : règle v1 (#1581, `src/enAttente/filigraneCle.js`) ; lecture par l'extension
  (5.489 via #1619). Ancienne marque par N° (29 nov.) toujours lue.
- **En cours** : `claude/marque-irreprochable` (pas encore de PR). Mesuré : 694/768 lectures
  (90,4 %) contre 516/768 (67,2 %) en v1 ; **0 fausse lecture sur 496** témoins ; PSNR mini
  37,9 dB, SSIM ≥ 0,9952. Faiblesse : après « Améliorer », 7/12 (marque reposée) — anormal si la
  marque est posée en dernier, à expliquer.
- **Exigences de Julien (2 déc.)** — irréprochable :
  - c'est **l'app** qui retouche (préparation automatique, réglage de Republier), jamais lui ;
  - la marque est posée **en dernier**, juste avant l'envoi, puis **relue** ; une photo dont la
    marque ne se relit pas ne part pas sans le dire ;
  - les modifications se choisissent **seulement en republiant** (un réglage pour toutes ; le
    réglage par annonce et « Varier » restent retirés — §3) ; la republication garde le N° ;
  - une annonce publiée **hors VRM**, sans marque ⇒ **N° classique**, jamais relié par ressemblance ;
  - jamais de point visible / motif commun / numéro qui se suit ; jamais de modification pour
    tromper la détection de doublons de Vinted (§3).
  - Objectifs : ≥ 99 % sur le vrai chemin (app → marque → recompression des sites), 0 fausse
    lecture, invisibilité mesurée (zooms 100 %/200 %).
- **E-mails de vente** (#1666, après la marque v2) : la vignette Vinted fait **150×200 px** (taille
  dans le chemin signé). Lecture v2 : 31/36 à q90, 26/36 à q80, 20/36 à q70 (qualité réelle de
  Vinted **inconnue** — image non téléchargeable depuis la session). 0 fausse lecture sur 248.
  `marqueEtat` stocké par vente : la production donnera le vrai taux. Dépendance `jpeg-js` ajoutée.
  Non fait : marquer à « Importer » des photos hors VRM (l'extension n'écrit jamais `main` ni les
  N°) — proposition à Julien : bouton « Préparer dans VRM » dans l'onglet (sans réponse).

---

## 5. Gestes attendus de Julien (au 2 déc.)
1. Installer **5.489.0** (fournie) puis la suivante ; ⟳ dans **chaque** Chrome (un était en 5.474).
2. Ouvrir « Mes ventes » et « Mes achats » sur vinted.fr (forme escrow-orders) ; laisser un onglet
   vinted.fr ouvert sur le compte principal (dates de versement).
3. Leboncoin pro : Changer de compte → Mes annonces → Mes transactions.
4. Vestiaire (extension à jour) : ouvrir Mes ventes et ses messages ; Favoris → « Relire la
   cloche » ; envoyer à **une** personne ; faire une fois Accepter/Refuser + une contre-offre.
5. Filigrane : publier une paire préparée dans VRM, renvoyer la 1ʳᵉ photo telle que Vinted
   l'affiche (appui long → Enregistrer) pour un test réel.
6. Clé IA (si #1570 en ligne) : Paramètres → Messages aux favoris → Écrire avec l'IA → coller SA
   clé → Tester.
7. Kops / V-Tools : §3.4.
8. Décisions en attente : bouton « Préparer dans VRM » ; outil (Kops/V-Tools) et adresse ; idée de
   design n° 8 ; maquette d'extension A/B/C (défaut A) ; logo (défaut B, remplacé par « VRM. »).
9. Les anciens gestes de `CLAUDE.md` §9 (Stripe, éditeur, Supabase, migration 016…) restent.

---

## 6. Les deux sessions qui publient en même temps
- Le 2 déc., l'autre session a fusionné dans main **sans CI vert** (#1650, #1652, #1653, #1619 :
  `regles` en échec ou CI pas commencé) et **relevé le budget** de démarrage. Production vérifiée
  OK à 13 h 22 UTC (`/api/sante` 200, tous composants ok), mais main n'a plus de CI vert connu
  après `cf191ca4c`.
- Le train compare donc au **dernier main vert connu** (`433f24778` / `cf191ca4c`), par nom.
- À obtenir de Julien pour l'autre session : « ne fusionne rien sans CI complet vert » et « ne relève
  plus les budgets sans me demander ».
- Chaque fusion de l'autre session relance le CI du train : 1 à 2 h par CI quand GitHub sature.

---

## 7. La machine de travail (leçons du 1er–2 déc.)
- **Disque** : quota par session (~2 Go libres affichés sur 252 Go). Il a été plein deux fois
  (ENOSPC, Chromium tué). Un seul build à la fois ; `NODE_OPTIONS=--max-old-space-size=3072` ;
  supprimer `dist/` et les worktrees dès qu'un pas est fini ; profils Chromium dans `/dev/shm`.
- **Worktrees** : la caisse principale est en sparse-checkout (exclut `docs/`, `public/*.zip`,
  `public/aide`). Toujours `git add --sparse` pour les zips et la doc, et vérifier qu'un fichier de
  `docs/` n'a pas été **vidé** par le sparse (arrivé une fois : `historique-divers.md` réduit à 2 lignes).
- **Pousser** sur une branche `-wip` sans PR pendant le travail, la branche de la PR **une seule
  fois** quand tout est vert (chaque poussée sur une PR ouverte ajoute ~19 jobs au CI saturé).
- **Limite d'utilisation 5 h** : elle a arrêté tous les agents deux fois ; reprendre chacun par
  message, jamais en recréant.
- `toucher-webkit` « Context is stopped » : rendu sûr par `scripts/bancs/_erreur-coupee.cjs` (#1607).
- `CLAUDE.md` est à ~59,99 Ko : chaque fusion déplace la plus ancienne ligne de §9, telle quelle,
  dans `historique-divers.md`.

---

## 8. PR anciennes encore ouvertes (à trier, ne pas fusionner sans relecture)
#1547 Style A « Velours » (5.476.1 dépassée — à renuméroter ou fermer ; scintillement corrigé,
« toucher-webkit » réglé par #1607) · #1379 · #1368 · #1359 · #1356 · #1343 · #1333 · #1330 (codex) ·
#1324 · #1320 · #1318 · #1316 · #1269 (codex) · #1268 · #1241 · #1238 · #1235 · #1234 · #1233 ·
#1231 · #1229 · #1228 · #1227 · #1225 · #1224 · #1222 · #1219 · #1218 · #1215 · #1212 · #1191 ·
#1189 · #1186 · #514 · #488 · #487 · #2. Et celles de l'autre session : #1665, #1664, #1640, #1639,
#1637, #1636, #1634, #1632, #1631, #1625, #1613, #1610, #1609, #1605, #1598, #1594, #1593, #1590,
#1589, #1588. Pour chacune : est-elle encore voulue ? dépassée par main ? à refaire sur main ?
