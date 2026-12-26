# 23 déc. — eBay utilisable : les 20 bases (lot ebay-bases, branche `claude/ebay-bases-23dec`)

Julien : « eBay n'était pas utilisable ; fais tout, ça doit être incroyable ». Inventaire d'abord (existe / manquait), puis ce qui
manquait. Plusieurs agents eBay travaillaient en parallèle : un seul module par sujet (voir « Partage »).

## Inventaire des 20 bases

| # | base | état avant ce lot | ce lot |
|---|---|---|---|
| 1 | premier lancement en 3 étapes | « Pour bien réussir » (8 points) + « Relier » ; aucune étape « importer » | **fait** : `src/ebay/Demarrage.jsx` + règles `src/ebay/demarrage.js` (relier · règles de vente · importer annonces ET ventes, chaque compte) sur l'accueil de l'onglet eBay ; relier et règles ne sont plus redits dans « Pour bien réussir » (`DEPART_REUSSIR`) |
| 2 | import de TOUTES les annonces | **manquait** : `listeVendeur` s'arrête à 5 pages × 200 ⇒ un vendeur à 1 200 annonces en voyait 1 000, `complet:false` pour toujours | **fait** : `api/_lib/ebay-import-annonces.js`, action `importannonces` (pages reprises d'un appel à l'autre, `ebay_listings` écrite une fois toutes les pages lues, « complète » prouvée par `TotalNumberOfEntries` et un total stable) ; la synchro tronquée n'écrase plus la liste complète (`fusionListePartielle`) |
| 2b | un N° à chaque annonce importée | existe (`src/articles/numerosSites.js`, `numEbayLu` : SKU `VRM-{n}` = identité ; `numeroExterne` pour un N° d'avant la coupure) | branché : l'import émet `vrm:ext {maj, ebay}` ; la règle (et `DEPUIS_AUTO_EBAY` de l'agent ebay-complet : anciennes annonces d'un vendeur qui a aussi Vinted = « à relier ») est la leur, inchangée |
| 3 | historique des ventes | existe (`api/_lib/ebay-historique.js`, fenêtres de 90 j, borne lue) | la couverture est DITE sur la carte : « depuis le … » (borne la plus récente des comptes) |
| 4 | « Aujourd'hui » eBay | existe (accueil de l'onglet : à envoyer, offres, messages, observateurs, retours dans Ventes) | — |
| 5 | fiche Vinted + eBay côte à côte | existe (`src/ficheSites.js`, `annoncesRetirees.js`) | — |
| 6 | mêmes lignes et boutons que Vinted | en cours chez d'autres lots (parité, `src/ebayParite.js`) | — |
| 7 | commande en mots simples + frise | existe (`ventesEtats.js`, frise dans Ventes) | — |
| 8 | site et devise sur chaque annonce | existe (`marcheEbayDeRef`, `argentDevise.js`, devise lue par annonce) | — |
| 9 | recherche unique | existe (`src/rechercheUnique.js` : SKU, n° de commande eBay, acheteur, suivi, titre) | — |
| 10 | filtres | existe (en ligne, brouillons, terminées ; programmées `ebay_programmees`) | — |
| 11 | modifier en ligne avec avant/après, prix relu | existe (`modifierannonce`, prix et stock ATTENDUS relus chez eBay) | — |
| 12 | actions groupées | existe en partie (séries, retrait/remise) — chez les agents gestion/offres | — |
| 13 | annuler dans les secondes | **manquait** | **fait** : `src/ebay/annulerModif.js` — « Annuler » 10 s après un prix/stock changé (renvoie l'avant, l'après ATTENDU chez eBay : changé entre-temps ⇒ refus, rien écrasé). Ce qu'eBay ne défait pas est dit : une annonce terminée ne se rouvre pas (le geste qui existe : « Remettre en vente », une nouvelle annonce) ; un texte changé n'a pas d'« Annuler » |
| 14 | « Voir sur eBay » | existe (`lienItemEbay`) | — |
| 15 | « eBay à jour il y a 2 min » + actualiser | existait sur l'écran Compte seulement | **fait** sur l'accueil de l'onglet (`FraicheurEbay` : la lecture la plus ANCIENNE des comptes ; Actualiser = synchro de chaque compte, > 1 000 annonces ⇒ l'import complet repart) |
| 16 | annonce refusée en clair + correction | table code → phrase + geste : agent ae29 (`src/ebay/erreursClaires.js`, sha 110e742c15 sur `claude/ebay-gestion-23dec`) | pas de seconde table ici (à brancher sur la fiche refusée une fois sa branche fusionnée) |
| 17 | plusieurs comptes | existe (sélecteur, `nomCompteEbay`) ; l'import et la carte parcourent CHAQUE compte du registre | — |
| 18 | mots d'eBay sous « Pourquoi ? » | existe par écran (`Pourquoi`) | la carte de départ a le sien |
| 19 | notifications par type | agent a66a (notifications instantanées) | — |
| 20 | onglet < 1 s avec des milliers d'annonces | liste paginée (`annMax`, « Voir plus ») ; lectures projetées | l'état d'import est lu PROJETÉ (jamais les annonces) ; la ligne d'import fini ne garde pas de copie |

Offres : `importannonces` passe la porte du plan comme toute action eBay à 9,99 € quand eBay est SA plateforme (`decisionEbayPlan`) ;
ajouté à `ACTIONS_EBAY_EXTENSION` (gardée pour mémoire).

## Preuves

- `node scripts/audit-ebay-import-annonces.cjs` — la VRAIE route `api/ebay.js`, faux eBay Trading à la forme de la documentation
  (ActiveList, ItemArray, PaginationResult), 1 200 et 2 500 annonces servies en pages : 18 contrôles ; `--prouve` 9/9 mutations
  rougies ; `--avant` (arbre 4b540ca2f5) : 16 rouges. Lecture de la ligne d'import ratée ⇒ aucun appel à eBay, rien d'écrit (I3).
- `node scripts/audit-ebay-demarrage.cjs` — 24 contrôles, `--prouve` 9/9.
- `node scripts/audit-ebay-annuler-modif.cjs` — 6 contrôles, `--prouve` 4/4.

## Partage (agents eBay parallèles)

- ebay-complet (a58f) : numérotation, filigrane, `DEPUIS_AUTO_EBAY` — ce lot n'y touche pas, il émet `vrm:ext {maj, ebay}`.
- gestion (ae29) : erreurs en clair (`erreursClaires.js`) — point 16.

## Ce qui reste

- 16 : brancher `erreurEbayClaire` + son geste sur les annonces refusées quand `claude/ebay-gestion-23dec` est fusionnée.
- Le lien « Voir sur eBay » ouvre l'URL de l'annonce ; l'app eBay du téléphone la prend seule (lien universel) — non mesuré ici.
