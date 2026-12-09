# 9 déc. 2026 — L'onglet eBay (`src/ecrans/EspaceEbay.jsx`)

Branche `claude/espace-ebay`. Un écran dédié à eBay, `tab=ebay`, chargé à la demande. On y arrive par `?tab=ebay`, par
Annonces → « Tout eBay au même endroit » (sans la barre du bas), et plus tard par l'entrée `ebay` de la barre
(chantier `claude/onglets-au-choix`, qui n'était pas encore poussé).

## Ce que l'écran montre — et à qui il prend chaque chiffre

Le principe : **rien n'est recopié**. L'onglet range des écrans qui existent déjà, par `rendreEbay(sec, opts)` d'App.jsx. Les
sections et les règles restent celles de leurs propriétaires.

| bloc | propriétaire | ce qui est neuf |
|---|---|---|
| Tableau du jour | `TableauEbay` (`src/ebay/EspaceEbay.jsx`) | En mode onglet, le 4ᵉ chiffre est le nombre d'**observateurs** (`observateursDe`) ; « versé » est laissé à l'Argent pour qu'un nombre ne soit jamais écrit deux fois. Les rubriques viennent sous la bande. |
| Annonces | `EbayAnnonces` (prix, observateurs, seuil d'offre auto natif) + `relance` (invendus) | `observateursAnnonce` sort la règle d'Ebay.jsx (une seule règle). |
| Offres | `EbayOffres` (`src/ebayGestion.jsx`) | Le **N° par identité** apparaît à côté de chaque offre, avec le mini et l'achat (`numEbayLu(null, itemId)` puis `planchersAPublier`). Une annonce sans lien affiche « pas de N° ». Accepter sous le mini AVERTIT dans la confirmation et ne bloque rien. Accept, Counter et Decline restent SON toucher, après `confirm`, par la route existante `repondreoffre`. |
| Commandes | `EbayVentes` | Rien de neuf. L'étiquette est celle qu'eBay a déjà prépayée (§2.8). |
| Argent | `ArgentEbay` | Une liste **« Reçu par commande »** : `recuParCommande(commandes, RECU_EBAY, ledger)`. Le montant vient de **`montantRecuEbay`** d'App, passé en fonction et jamais copié. Les commandes retenues sont celles du CA (payées et engagées). On voit les frais de chaque commande et la date de versement lue dans les finances. Une commande dans une autre devise, aux frais inconnus ou remboursée est écartée, avec sa raison. Le total est « au moins ». |
| Acheteurs | `ClientsEbay` (fiche par identifiant, exclusions) | — |
| Retours et litiges | `EbayRetours` + une rangée « Litiges eBay » | Elle ouvre Retours et litiges filtré sur eBay (`litigesDuSite`, par `plateforme`). Si eBay n'est pas lu, l'écran dit « pas su ». Les retours d'achat Vinted sont exclus du filtre. « Tout voir » enlève le filtre. L'assistant litige (`claude/litige-assistant`) s'y branchera. |
| Automatismes | `AutomatismesEbay` (le même que dans Paramètres, éteint par défaut) | Paramètres garde son lien. |
| Plus | messages, santé, trafic, promotion | — |

États : si la base ou le registre des comptes est illisible, l'écran affiche « — » et la raison. Pendant la lecture, il
montre un squelette. Sans compte, il affiche « Relier mon compte eBay ».

## Preuves

- `scripts/audit-espace-ebay.cjs` : 37 contrôles. Il exécute `src/ebay/espace.js`, `litigesDuSite`, et `montantRecuEbay` et
  `commandeEbayEngagee` extraits d'App.jsx. `--mutations` en applique 11 et toutes rendent l'audit rouge : obs-zero,
  obs-illisible, obs-compte, recu-total (le total de l'acheteur à la place), recu-ecarte, recu-rembourse, reperes-titre,
  etiquette (un appel d'achat d'étiquette injecté), accept-auto (un effet qui accepte), litige-tout, rubrique-perdue.
  Lancé sur origin/main, l'audit est rouge, avec 11 contrôles rouges même quand on y ajoute `espace.js`. Il tourne dans
  la CI (`reprise-chantiers.yml`).
- Le banc `scripts/bancs/espace-ebay.cjs` travaille sur des données inventées. Il passe à 390 px en clair et en sombre,
  et à 1512 px en sombre. Il vérifie : les observateurs « 8+ », les repères du N° 12 (80 € / 45 €) à côté d'une jumelle
  sans N°, le reçu 85,40 € × 2 avec la commande GBP écartée, l'ouverture des litiges filtrés, et qu'aucune
  `repondreoffre`, étiquette ou port offert n'est envoyé.
- `audit-litiges-tous-sites` B1 accepte désormais `ra={siteLitiges ? null : litigesTousSites}`. Sans filtre, la règle ne
  change pas.

## Ce qui n'est pas fait

- Le **design v4** (`src/natif/v4.jsx`, `CompteV4`) n'est pas sur main : il est sur `claude/design-v4`, PR #1877, encore
  ouverte. L'onglet est construit avec les pièces natives de main (`Groupe`, `Rangee`, `Glyphe`, `Bouton`, `Attente`).
  Quand la v4 sera fusionnée, il suffira de passer `Rubriques` et l'en-tête aux composants v4 ; les sections suivront
  leurs propres écrans.
- L'entrée `ebay` de la barre du bas appartient au chantier `claude/onglets-au-choix`. `ebay` est déjà dans
  `ONGLETS_LIENS` et il a un titre.
