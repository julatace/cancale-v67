# 29 nov. 2026 — Parcours d'une paire, recherche par code, retours et litiges par compte (branche `claude/parcours-recherche`)

Trois demandes de Julien (29 nov.). Aucune règle de calcul existante changée, extension non touchée, aucune donnée réelle.

## Mesuré en base avant de coder (lecture seule, nombres seulement)
- Journal des gestes de l'extension (`journal_vrm_*`) : 5 entrées, toutes `favori` (sans identifiant d'annonce) ; `vrm_repub_journal` : vide.
- E-mails du transporteur (`email_track_*`) : 243 `available`, 169 `transit`, 40 `delivered`, 48 `info` ; 123 bordereaux avec n° de suivi,
  31 e-mails `transit` portent le n° EXACT d'un bordereau de vente ⇒ le dépôt prouvé par le transporteur a de la matière.
- 10 transactions de vente à 440 (retour), 10 e-mails de litige (problème / annulation), 14 comptes Vinted.
- Leboncoin : `publieeLe` sur 9 annonces sur 194 ; Vestiaire : `misEnLigne` sur 4 sur 5.
- eBay : 4 annonces, 0 commande.

## 1. Le parcours d'une paire (la ligne de temps de la fiche, « Dans l'ordre »)
Elle existait (idée 154, `src/paireHistoire/ligneDeTemps.js` sur `histoireArticle`). Ajouté, chaque étape datée sur SA preuve et reliée par identité :
- **Dépôt prouvé par le transporteur** : `colisDesVentes` lit le `transit` du n° EXACT du bordereau de CETTE transaction ; la règle unique
  du départ (`preuveDeLigne`, api/_lib/depart-vente.js) écarte l'e-mail d'étiquette (« Ton bordereau… ») ; le 1er e-mail de dépôt date
  « Colis déposé » (une seule ligne : il passe devant l'ancien clic « Colis fait »). Sujet et sens ajoutés à la projection (`meta->>`).
- **Journal des gestes** (`journal_vrm_*`, projeté `id,e:data->e`) : baisse de prix (`de` → `vers`, « automatique » si `auto`),
  republication (ancienne `a` ou nouvelle `b` de CE N°), masquage / démasquage par l'extension, mise en ligne, offre acceptée / refusée.
  Seulement par l'identifiant d'annonce ; un geste sans identifiant (les `favori` mesurés) n'est donné à personne. Pas lu ⇒ « Pas encore lu ».
- **Journal des republications** (`vrm_repub_journal`, `entreesDe`) : par identifiant, si la fiche ne l'a pas déjà dite.
- **Leboncoin / Vestiaire** : la date de mise en ligne LUE (`publieeLe`, `misEnLigne` — jamais `vueDepuis`), sinon « Date inconnue ».

## 2. Recherche par code (la loupe)
- **Coller** (événement `paste`, jamais en tapant) un n° de suivi, un code de retrait, une transaction, une commande, un SKU ou un N° :
  `ouvertureDirecte` (src/rechercheUnique.js) ouvre l'objet si les correspondances EXACTES d'identité mènent à UN seul objet ; plusieurs ⇒
  la liste ; aucune ⇒ « Rien de lu ne porte exactement « … » » (`identiteSansReponse`, `data-recherche-aucune-identite`). Un N° ne s'ouvre seul
  que si UNE fiche le porte. Normalisation : lettres et chiffres, majuscules (« XW 300 000 007 FR » = « XW300000007FR »).
- **SKU `VRM-…`** : nouvelle identité (`cleSku`, égalité seulement : « VRM-12 » ne trouve pas « VRM-128 »), indexée sur les commandes eBay
  (SKU de leurs lignes) et les annonces eBay (`annoncesEbayPourRecherche`) ; le N° est celui de la règle d'identité (`numEbayLu`,
  remise à zéro du 11 oct.) — « VRM-230 » n'ouvre JAMAIS la fiche N°230 par lui-même, et n'est plus lu comme le N° « VRM230 ».
- Des mots (« nike ») ne sont jamais une identité (au moins un chiffre). La recherche texte est inchangée.

## 3. Retours et litiges par compte (Statistiques › Pilotage, sous « quel compte vend le mieux »)
- Source unique : le groupe « Retours et litiges » de Ventes. Ventes PUBLIE les lignes de `retoursEnCours` et `litigesEnCours`
  (`publicationRetours`, src/retoursParCompte.js, localStorage `vrm_pub_retours_litiges`, de CE compte VRM, seulement quand la valeur change ;
  une lecture ratée garde la publication d'avant) ; Statistiques compte (`retoursParCompte`) sur la période choisie (7/30/90 j).
- Un retour qui est aussi un litige (même transaction) = UN cas ; un litige d'ACHAT n'entre pas ; le compte est celui de la commande.
- Chaque compte : retours, litiges, la raison la plus fréquente LUE ; le toucher déplie ses cas (N°, date, site, raison), chacun ouvre SON fil
  sur le site (↗). « Au moins » toujours dit (Vinted ne garde pas les litiges clos ; cas sans date comptés à part ; sources pas lues nommées).
- Jamais publiée sur l'appareil ⇒ « Pas encore compté sur cet appareil · Ouvre Ventes une fois ».

## Preuves
- `node scripts/audit-parcours-recherche.cjs` : 36 verts ; `--prouve` : 13 mutations rougissent ; `--src` l'arbre d'origin/main : rouge.
- `scripts/bancs/parcours-recherche.cjs` (vrai `dist/`, base inventée, 1512/390 clair et sombre, `BANC_PORT` 4707) : collage de transaction,
  de code de retrait, de code inconnu, de N° ; ligne de temps (dépôt daté par le transporteur, baisse automatique, rien de la N°8 au même
  titre) ; carte des retours par compte. Rouge sur le build d'origin/main.
- Audits verts : identite, recherche-unique, -exacte, -universelle, -partout, -numero, -fiche, listes-recherche, idees-paires,
  historique-paire (regex élargie aux nouvelles clés), ebay-recherche, annonces-outils, traduction, quoi-de-neuf, coherence.

## Gestes de Julien
Aucun.
