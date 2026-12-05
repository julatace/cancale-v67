# 5 déc. 2026 — La base prête pour des milliers de vendeurs (plan, mesures, banc)

Chantier « VRM prêt pour des milliers de vendeurs », périmètre **LA BASE**. Décision de Julien (5 déc. matin) :
« structure et architecture absolument parfaites et irréprochables, pour ne pas y revenir ; pas Vercel Pro tout de
suite ». **Rien n'est appliqué, rien n'est écrit en prod** : ce document est le plan à valider avant les lots.
Il prolonge — sans le refaire — le travail du 11 nov. (`docs/passation/2026-11-11-base-tables.md`, migration
**038** livrée, pas appliquée) et du 19 nov. (`docs/capacite-3000.md`, migration **048**, pas appliquée).

### État d'application (le plus récent d'abord)

- **5 déc. · 054 appliquée** sur la vraie base par la coordinatrice (#1756 fusionnée) : essai annulé d'abord
  (`seulement_ancien = 0`, `seulement_famille = 0`, `sans_famille = 1`, plan `harvest_txn` par
  `app_data_famille_meta_status`), puis les fonctions et les 3 index `concurrently`, un par un, tous `indisvalid`.
  Une ligne a une famille vide (id qui commence par un chiffre ou une majuscule) : sa forme est à regarder (requête
  de forme ci-dessous, §3.12), rien n'est deviné. La 048 était déjà posée. Suite : R6 passe ses routes à
  `famille=eq.`, une par une, avec le contrôle d'égalité. 055 (après #1753) et 056 (après #1754) : prêtes, pas
  appliquées. 053 : brouillon (`supabase/brouillons/`).
- **5 déc. · la ligne sans famille : aucune règle à ajouter.** Sa forme (requête §3.12) : longueur 23, forme
  `__aaaaa_aaaaaaa_aaaaa__`, propriétaire non neutre — un marqueur ou une sonde entre doubles soulignés. Aucun code
  du dépôt ne fabrique cette forme (recherche dans `src/`, `api/`, l'extension, `scripts/`, les migrations ; la seule
  sonde voisine, `__sonde_droits_ecriture__` de Réglages, est plus longue et n'est jamais écrite : refusée par
  conception, 409/401). Aucun balayage ne vise un id qui commence par `__` (aucun `id=like.__`, aucun `like '__…'`) :
  elle n'est dans aucune famille balayée, elle reste lisible par son id exact. La 054 ne change pas.

Outils livrés avec ce document :

| outil | quoi |
|---|---|
| `scripts/charge/inventaire-familles.cjs` | les familles de clés d'`app_data` lues dans le code : qui les nomme (app · extension · serveur), lecture entière ou projetée |
| `scripts/charge/banc-charge.cjs` (9 nov., existant, inchangé) | le banc des ROUTES `api/` (cron, widget, e-mails, démarrage de l'app) sur un faux PostgREST : complémentaire de `banc-base.cjs`, qui mesure la BASE elle-même |
| `scripts/charge/banc-base.cjs` | Postgres **jetable** dans le conteneur, `app_data` rebâtie comme en prod (vraie `vrm_meta` de la 004, RLS de la 036), vendeurs inventés à queue lourde, requêtes réelles de l'app sous le rôle `authenticated` ; puis le modèle cible bâti à côté ; temps p50/p95 et octets rendus, contrôle d'égalité ancien/nouveau |

---

## 1. Ce qui a été mesuré

### 1.1 La base de prod (5 déc., mesures de la coordinatrice, lecture seule)

| quoi | mesure |
|---|---|
| Base entière | 189 Mo (Supabase Pro, disque compris 8 Go) |
| `app_data` | 96 Mo, 16 486 lignes, 10 propriétaires |
| Un seul vendeur (Julien) | 15 820 lignes, 52 Mo — 96 % des lignes |
| Plus grosse ligne | 3,4 Mo |
| Index | clé `(owner, id)`, `owner`, `(owner, id text_pattern_ops)`, `id text_pattern_ops`, GIN eBay, preuve d'adresse |

Ce qui pèse chez Julien (mesure du 19 nov., `capacite-3000.md` §1) : transactions 10,3 Mo (1 422 lignes),
e-mails de bordereau avec PDF 7 Mo (248), étiquettes PDF 3,4 Mo (160), conversations 3,3 Mo (1 376), catalogue
Leboncoin 1,2 Mo en UNE ligne (3,4 Mo ouverte), `main` 188 Ko (471 Ko ouverte).

### 1.2 Le trafic réel par famille (journaux de la base, 4 → 5 déc., 24 h, agrégats seulement)

Les journaux ne portent la taille de la réponse que pour ~20 % des requêtes (les autres sont compressées à la
volée) : seuls le **nombre** et le **temps p95** sont fiables ici.

| famille (premier mot de l'`id`) | GET / 24 h | p95 | remarque |
|---|---|---|---|
| `vrm_*` (dont `vrm_reglages_auto`) | 65 074 | 50 ms | **la boucle du panneau** corrigée par R8 (extension 5.540, #1716) : ≈ 2 000/jour attendus une fois installée |
| `main` | 53 215 | 84 ms | dont 56 000 `main → vinted_bleam` (même boucle, R8) |
| `harvest_*` | 15 745 | **299 ms** | transactions, conversations, listes — les lignes lourdes |
| `cmd_*` | 10 314 | 88 ms | files de commandes de l'extension (3 lectures par tour, `meta->>etat`) |
| `email_*` | 6 452 | **363 ms** | e-mails ; la lecture « litiges » tombait en délai dépassé (500) avant R8 |
| `actions_*` | 4 659 | 68 ms | jauges d'actions par compte |
| `ebay_*` | 3 186 | 202 ms | |
| `moderation_*`, `presence_*`, `panel_*` | ≈ 2 300 chacune | 50–195 ms | petites lignes, lues souvent |
| écritures `POST` (upsert) | 6 414 | 91 ms | ≈ 6 800/jour mesurées le 19 nov. |
| `main` `PATCH` | 317 | **1 254 ms** | comparer-échanger sur la grosse ligne `main` |

Lecture : la base ne souffre pas du **nombre** de vendeurs (la RLS par `owner` + l'index `(owner, id)` isolent
chacun) ; elle souffre de **lignes trop grosses relues ou réécrites en entier** (listes, `main`, PDF) et de
**boucles de lecture** côté extension (R8 en a supprimé la plus grosse).

### 1.3 Les familles de clés, lues dans le code

`node scripts/charge/inventaire-familles.cjs` (5 déc.) : **190 familles, 997 mentions** comme identifiant de ligne.
Les plus nommées, avec l'endroit qui les lit (`ext` = extension, `api` = serveur) :

| famille | app | ext | api | lectures entières `select=data` | projetées |
|---|---|---|---|---|---|
| `lbc_listings` | 8 | 40 | 0 | **11** | 24 |
| `vc_listings` | 30 | 16 | 0 | 1 | 42 |
| `main` | 2 | 5 | 27 | 0 | 23 |
| `lbc_ventes` | 22 | 7 | 1 | 2 | 23 |
| `coffre_{}` | 5 | 25 | 0 | **7** | 15 |
| `harvest_{}_listings` | 3 | 22 | 4 | 0 | 22 |
| `harvest_{}_orders_sold` | 8 | 14 | 7 | 1 | 20 |
| `lbc_accounts` | 17 | 10 | 1 | **8** | 16 |
| `email_bord_{}` | 3 | 8 | 13 | 0 | 16 |
| `vc_ventes` | 14 | 7 | 3 | 2 | 17 |
| `harvest_{}_txn_{}` | 2 | 16 | 5 | 0 | 17 |
| `vinted_item_details` | 4 | 15 | 0 | **12** | 3 |
| `harvest_{}_label_{}` | 1 | 12 | 4 | 0 | 14 |
| `harvest_{}_conv_{}` | 4 | 7 | 5 | 1 | 13 |
| `email_track_{}` | 1 | 3 | 9 | 0 | 5 |
| `panel_*` (num_reserves, colis_relais, accounts_off…) | | | | **19** | |

Les lectures **entières** restantes (`lbc_listings`, `vinted_item_details`, `lbc_accounts`, `coffre_*`,
`panel_*`) sont la première cible des lots : elles ne grandissent pas avec le nombre de vendeurs mais avec la taille
de CHAQUE vendeur — c'est elles qui coûteront cher pour un gros vendeur. (La colonne « écrit » de l'outil est faible :
la plupart des écritures passent par un identifiant variable ; l'outil dit où regarder, il ne remplace pas la mesure.)

---

## 2. Le banc de charge (local, données inventées)

`node scripts/charge/banc-base.cjs` (1 000 vendeurs) · `VENDEURS=5000 …` (5 000).
Vendeurs à queue lourde : 70 % petits (≈ 1 Mo), 25 % moyens (≈ 6 Mo), 5 % gros (≈ 25 Mo, la forme de Julien :
2 000 ventes, 700 annonces, 1 400 transactions, 1 400 conversations, 8 000 e-mails, 160 bordereaux PDF). Les gros
ouvrent l'app 10 fois plus que les petits (tirage pondéré). Machine : 4 cœurs, **256 Mo de tampons**
(≈ instance Supabase « Small ») ; le cache disque du conteneur n'est pas bridé — les temps absolus sont donc
optimistes, **les rapports avant/après comptent, pas l'absolu**.

### 2.1 Ce que le banc a rendu (5 déc.)

| | 1 000 vendeurs | 5 000 vendeurs |
|---|---|---|
| `app_data` | 1 510 000 lignes, 4,5 Go | 7 550 000 lignes, 21,9 Go |
| modèle cible (tables, index compris) | ventes 118 Mo, annonces 82 Mo, transactions 848 Mo, conversations 618 Mo, e-mails 1,6 Go, colis 8 Mo (PDF sortis) | ventes 588 Mo, annonces 412 Mo, transactions 4,2 Go, conversations 3,1 Go, e-mails 7,9 Go, colis 40 Mo |
| contrôle d'égalité ancien / nouveau | ✅ mêmes identités (ventes, annonces, transactions), mêmes sommes au centime | ✅ idem |

**Une requête, un vendeur** (300 ouvertures tirées au hasard, gros vendeurs ×10 ; sous le rôle `authenticated`,
RLS active ; « octets » = la réponse avant compression) :

| requête de l'app | app_data · 1 000 | cible · 1 000 | app_data · 5 000 | cible · 5 000 | octets app_data → cible |
|---|---|---|---|---|---|
| ouverture · `main` projetée | 0,27 / 0,58 ms | 0,36 / 1,73 ms | 0,67 / 1,57 ms | 0,64 / 1,49 ms | 24 Ko → 25 Ko (inchangé : `main` reste) |
| Ventes · la liste | 4,1 / **19,1** ms | 0,21 / 0,45 ms | 10,8 / **110,9** ms | 0,43 / 0,74 ms | **572 Ko** (max 1,7 Mo) → **8,7 Ko** (page de 50) |
| Ventes · une vente par son n° | 0,74 / 2,71 ms | 0,11 / 0,26 ms | 0,88 / 3,45 ms | 0,32 / 0,55 ms | 0,8 → 0,2 Ko |
| Ventes · combien ce mois | 1,76 / 6,4 ms | 0,09 / 0,22 ms | 1,69 / 6,71 ms | 0,14 / 0,31 ms | (calculé par la base dans les deux cas) |
| Annonces · la liste | 1,58 / 6,19 ms | 0,25 / 0,83 ms | 1,77 / 6,68 ms | 0,95 / 4,61 ms | **187 Ko** (max 543 Ko) → **5,7 Ko** |
| À expédier (transactions) | 0,9 / 3,42 ms | 0,1 / 0,27 ms | 0,87 / 3,38 ms | 0,31 / 0,47 ms | 0,9 → 0,6 Ko |
| Messages · 40 conversations | 2,82 / 10,69 ms | 0,12 / 0,29 ms | 3,15 / 12,77 ms | 0,28 / 0,52 ms | 31 → 8,5 Ko |
| Litiges · e-mails 90 j | 1,59 / 5,52 ms | 0,85 / 1,61 ms | 1,54 / 5,55 ms | **3,92 / 6,72 ms** | ≈ 10 Ko des deux côtés |
| Colis · bordereaux prêts | 0,62 / 2,33 ms | 0,19 / 0,4 ms | 0,57 / 2,28 ms | 0,36 / 0,74 ms | 3,6 → 7,9 Ko (chemin du fichier en plus) |
| **Écrire · une vente de plus** | 8,78 / **36,85** ms | 0,13 / 0,25 ms | 9,16 / **44,4** ms | 0,33 / 0,47 ms | (une liste réécrite → une ligne insérée) |

(p50 / p95 ; 5 000 vendeurs : première série ; la seconde, lancée avec le débit, rend les mêmes ordres de grandeur — Ventes liste 11,8 / 104 ms → 0,36 / 0,59 ms, écrire 9,4 / 39 ms → 0,27 / 0,38 ms.)

**Le débit en parallèle** (pgbench, 16 clients, 30 s ; une « ouverture » = `main` + ventes + annonces + à expédier
+ 40 conversations, pour un vendeur tiré au hasard, RLS active) :

| | ouvertures / s | lectures / s | ouverture p50 | p95 | p99 |
|---|---|---|---|---|---|
| app_data · 1 000 vendeurs | 525 | 2 625 | 16,5 ms | 89,6 ms | 229 ms |
| **cible · 1 000 vendeurs** | **5 520** | **27 602** | **2,7 ms** | **5,1 ms** | **6,9 ms** |
| app_data · 5 000 vendeurs | 441 | 2 206 | 19,3 ms | 149,8 ms | 262 ms |
| **cible · 5 000 vendeurs** | **3 889** | **19 447** | **3,7 ms** | **7,4 ms** | **10,9 ms** |

**Le déclencheur `updated_at = now()`** (lot 0-M, 1 000 vendeurs, écriture mesurée puis annulée) : petite ligne
0,102 → 0,117 ms (p50) ; grosse ligne (une vente de plus dans une liste de 2 000) 33,6 → 36,7 ms (p50) — le coût du
déclencheur est négligeable devant celui de réécrire la liste, qui est le vrai problème.

**La RLS** : avec un index qui commence par `owner`, `owner = auth.uid()` et `owner = (select auth.uid())` ne se
distinguent pas au banc (p50 ≈ 0,9–1,1 ms des deux côtés, p95 bruités) : `auth.uid()` est évalué une fois pour
chercher dans l'index. La forme `(select …)` reste la règle (036) : elle protège les requêtes qui ne passent pas par
l'index (balayages), où la forme nue coûterait un appel par ligne.

### 2.2 Ce que ça dit

1. **Le nombre de vendeurs ne fait presque rien ; la taille de CHAQUE ligne fait tout.** Entre 1 000 et 5 000 vendeurs,
   les requêtes de la cible bougent de quelques dixièmes de ms. Côté `app_data`, ce qui explose est la liste entière
   (p95 19 → 111 ms : à 22 Go, les grosses listes ne tiennent plus en mémoire et se relisent du disque).
2. **Le gain est sur les octets et les écritures** : une ouverture de Ventes passe de ≈ 570 Ko (1,7 Mo pour un gros
   vendeur) à 9 Ko ; une écriture de vente de 37–44 ms (p95) à 0,25–0,5 ms. C'est ce qui décide du coût d'égress, du
   nombre de connexions occupées et de la taille de serveur (§3.10).
3. **Un débit ×9 à ×10 à machine égale** : 525 → 5 520 ouvertures/s (1 000 vendeurs), 441 → 3 889 (5 000). Les ~800 requêtes/s visées sont atteintes avec
   la cible sur une petite machine ; avec `app_data`, 2 625 lectures/s au mieux, et une queue (p99 229 ms) qui
   s'allonge dès qu'un gros vendeur ouvre l'app.
4. **Une exception, les litiges** (e-mails, 5 000 vendeurs : 3,9 ms contre 1,5) : le filtre sur le texte du sujet
   (`~ 'probl'`) parcourt les e-mails de 90 jours du vendeur. Correction dans la cible : une colonne `litige boolean`
   posée à la réception par `email-inbound` (la règle « sujet d'abord » existe déjà côté serveur) et un index partiel
   `(owner, recu_le desc) where litige`. Ajouté au lot 1.
5. **Les PDF pèsent** : sortis de la base, la table `colis` fait 8 Mo pour 1 000 vendeurs, pour ≈ 23 600 bordereaux
   dont le texte PDF (base64, 20 Ko chacun) pèse ≈ 470 Mo avant compression dans `app_data` (lot 2).


---

## 3. Le modèle cible

### 3.1 Ce qui devient une vraie table, ce qui reste clé-valeur

Règle : **une ligne par chose qui a une identité** (§5 du dossier : jamais par titre) dès qu'une famille est une
LISTE qui grandit avec l'activité du vendeur ; **clé-valeur** pour les réglages, les petits états et tout ce qui se
lit en un bloc et reste borné.

| table cible | identité (clé primaire) | remplace | index (requêtes réelles) |
|---|---|---|---|
| `ventes` | owner, plateforme, compte, **transaction_id** | `harvest_{uid}_orders_sold`, `lbc_ventes`, `vc_ventes`, `ebay_orders*` | (owner, vendu_le desc) · (owner, item_id) · partiel `a_expedier` |
| `achats` | owner, plateforme, compte, **transaction_id** | `harvest_{uid}_orders_purchased`, `vc_achats` | (owner, achete_le desc) · partiel « à retirer » |
| `annonces` | owner, plateforme, compte, **annonce_id** | `harvest_{uid}_listings`, `lbc_listings`, `vc_listings`, `ebay_listings*` | (owner, statut) · (owner, plateforme, compte) |
| `transactions` | owner, compte, **transaction_id** | `harvest_{uid}_txn_{tx}` | (owner, statut) · (owner, item_id) |
| `conversations` | owner, plateforme, compte, **conversation_id** | `harvest_{uid}_conv_*`, `lbc_fil_*`, `vc_fil_*`, `harvest_{uid}_inbox` | (owner, maj desc) |
| `emails` | owner, **source** (l'`id` d'origine) | `email_*` | (owner, recu_le desc) · (owner, sorte, recu_le desc) · `sujet` en colonne |
| `colis` | owner, **source** + index n° de transaction, n° de suivi | `harvest_{uid}_label_{tx}`, `email_bord_*`, `email_track_*`, `transp_*` | (owner, transaction_id) · (owner, suivi) ; **PDF hors base** |
| `numeros` | owner, **cle_num** — APPEND-ONLY | `main.vinted_used_numeros` | — (la 038 l'a déjà, garde de la 017) |
| `numeros_fiches` | owner, cle_fiche | `main.vinted_annonce_numeros` | (owner, cle_num) : « deux paires sous un N° » |
| `comptes` | owner, plateforme, compte_id | `vinted_accounts`, `lbc_accounts`, `vc_session` | — (jamais un jeton) |
| **reste `app_data`** | (owner, id) | `main` (réglages, ~60 clés), `vrm_*` réglages, `panel_*`, `presence_*`, `cmd_*` (files), `actions_*`, `moderation_*`, `coffre_*`, catalogues | inchangés |

Ce qui change par rapport à la 038 : **Leboncoin, Vestiaire et eBay** entrent dans les mêmes tables (colonne
`plateforme`, contrainte élargie) ; **`conversations`** et **`achats`** s'ajoutent ; **`colis.pdf`** devient un
chemin de fichier. La 038 elle-même (déclencheurs APRÈS écriture, recopie, couverture, effacement vendeur) est
gardée telle quelle comme socle du lot 1.

### 3.2 La sécurité par vendeur (RLS) et ce qu'elle coûte

- **Une** politique permissive par table et par commande, `owner = (select auth.uid())` (la forme de la 036) ;
  le `(select …)` fait évaluer `auth.uid()` UNE fois par requête au lieu d'une fois par ligne.
- **Chaque table commence son index par `owner`** : une requête d'un vendeur ne touche que SES pages, quel que soit le
  nombre de vendeurs (mesuré au banc : le temps ne bouge pas entre 1 000 et 5 000 vendeurs, voir §2).
- Aucune politique qui fait une jointure ou une sous-requête par ligne. Le mode équipe (016 : un membre voit les
  colis d'un vendeur) passe par une fonction `security definer` qui lit l'appartenance UNE fois (index
  `(membre, vendeur)`), jamais par une jointure dans la politique.
- Les tables typées ne s'écrivent **que** par le déclencheur de recopie (lots 1–4), puis par l'extension avec
  `with check (owner = (select auth.uid()))` (lot 5). Les fonctions de recopie ne sont exécutables ni par `anon` ni
  par `authenticated` (elles prennent un `owner`).

### 3.3 Les lignes lourdes : les PDF hors de la base

Bordereaux (`harvest_{uid}_label_{tx}`, `email_bord_*`) : chez Julien ≈ 10 Mo sur 52 (20 %). Cible : un fichier
par bordereau dans le **stockage de fichiers Supabase** (seau privé `bordereaux`, chemin `{owner}/{source}.pdf`,
RLS sur `storage.objects` : le premier dossier = `auth.uid()`), la ligne `colis` ne garde que le chemin et la taille.
L'impression lit le fichier par une URL signée courte (60 s). Gain : la base ne porte plus d'octets de PDF (ni dans
les sauvegardes quotidiennes, ni dans le journal des écritures, ni dans le cache) ; le trafic de stockage est compté à
part (250 Go compris dans Pro).

Listes entières encore en une ligne et qui n'ont pas d'identité par élément (catalogue Leboncoin 3,4 Mo,
`vinted_item_details`) : découpe en une ligne par annonce (`annonce_details`, identité = l'id d'annonce) au lot 6.

### 3.4 Grandir sans s'alourdir : archivage et partitionnement

- **Archivage** (lot 7) : `emails` et `conversations` de plus de **18 mois** passent dans `emails_archive` /
  `conversations_archive` (même forme, même RLS, pas d'index de tri) ; les écrans ne les lisent que sur demande
  (« plus ancien »). **Jamais** les ventes, achats, transactions (la compta et l'URSSAF en ont besoin) ni les numéros
  (append-only, écrits sur des cartons).
- **Partitionnement** (lot 8, seulement au seuil) : quand une table dépasse ≈ 50 Go, partition **par hachage de
  `owner`** (16 parts). Toutes les clés primaires commencent déjà par `owner` : la partition se pose sans changer une
  seule identité. Pas de partition par date (elle obligerait la date dans la clé primaire, donc deux lignes pour
  une même vente si sa date change).

### 3.5 Les écritures concurrentes

Aujourd'hui une liste est UNE ligne : deux écrivains (l'extension sur deux navigateurs, l'app, `commandes-leger`)
se battent par comparer-échanger sur `data.rev` et réécrivent la liste entière (mesuré en prod : **1 254 ms p95**
pour un `PATCH` de `main`, 358 ms en moyenne pour une grosse ligne le 19 nov.). Cible : une vente = une ligne,
`insert … on conflict (identité) do update` **seulement si la valeur lue est plus fraîche** (`capture_at` croissant) —
deux écrivains ne se gênent plus que s'ils écrivent la MÊME vente, et le plus récent gagne sans relire la liste.
`rev` reste pour les lignes clé-valeur (`main`, réglages) : elles sont petites.

### 3.6 Le trafic par ouverture de l'app

Aujourd'hui l'app relit des listes entières (ventes, annonces) puis trie et compte dans le téléphone. Cible : pages
de 50 triées par la base, compteurs calculés par la base (`count` sur index). Voir §2 pour les octets mesurés.
Le temps réel ne change pas (040 : un signal de ~200 octets par écriture, jamais la ligne).

### 3.7 Le dimensionnement à 5 000 vendeurs × 50 Mo

| poste | aujourd'hui (app_data) | cible |
|---|---|---|
| Données | 5 000 × 50 Mo = **250 Go** dans `app_data` | ≈ 5 000 × 40 Mo = 200 Go en base (sans PDF) + ≈ 50 Go de PDF dans le stockage de fichiers |
| Ce qui doit tenir en mémoire | les grosses lignes relues entières (listes, `main`) de tous les vendeurs actifs | les pages récentes des vendeurs actifs (index `(owner, date desc)`) |
| Disque Supabase | 250 Go ⇒ ≈ 30 $/mois | ≈ 25 $/mois base + stockage de fichiers ≈ 1 $/mois |
| Taille de serveur | XL ou plus (listes de plusieurs Mo relues à chaque ouverture) | Large à 5 000 vendeurs actifs, à confirmer par le banc sur copie (`capacite-3000.md` §6.9) |

### 3.8 Ce que la base fournit au client pour relire « seulement ce qui a changé » (demande F8, échelle client)

**a. `updated_at` posé par la BASE à chaque écriture (lot 0-M, prioritaire : il débloque R6 — sauvegarde
incrémentale — et F8 — veille incrémentale).** Déclencheur AVANT `insert or update` sur `app_data` :
`new.updated_at := now()` ; index `(owner, updated_at)` ; marqueur `app_data_maj_fiable` (propriétaire neutre,
`data = { depuis }`) écrit APRÈS la pose du déclencheur. Les consommateurs ne lisent « depuis » que si le marqueur est
là ; sans lui, comportement d'aujourd'hui. (J'avais d'abord proposé une colonne neuve `ecrit_seq` pour ne pas toucher
au sens d'`updated_at` ; le recensement ci-dessous montre que poser `updated_at` le rend plus juste pour tous ses
lecteurs, sauf un à corriger avant : une seule colonne vaut mieux que deux.)

Recensement des lecteurs de la COLONNE `app_data.updated_at` (5 déc., 28 lectures ; `status_updated_at` est un
champ de Vinted, hors sujet) :

| lecteur | ce qu'il en fait | avec la date posée par la base |
|---|---|---|
| `harvestTs` (`src/App.jsx`), Réglages 6175, Compta 7964, extension 4460 (listes) | **secours** quand `data.capturedAt` / `meta->>capturedAt` manque | `capturedAt` reste prioritaire (inchangé) ; le secours devient « dernière écriture » au lieu de « création » : plus juste. ⚠️ À vérifier au lot 0 (agrégat en lecture seule) : le nombre de lignes `harvest_*` SANS `capturedAt` — une écriture qui n'est pas une capture (purge, `supprime`) les ferait paraître fraîches |
| sonde de `main` (`src/App.jsx` 5732) et chargement (5039, 5225 → `_majChargee`, `nuagePlusRecent`) | version de `main` : relit `main` si `updated_at` a changé ; « le nuage est-il plus récent que mon changement en attente ? » | **casse sans perte** : après une écriture, l'app garde l'heure qu'ELLE a posée (`withOwner`, horloge du navigateur) ; la base en posera une autre ⇒ la sonde relit `main` entière (≈ 470 Ko chez Julien) après CHAQUE écriture. **À corriger AVANT** (F8) : l'écriture de `main` demande `Prefer: return=representation` + `select=updated_at` et garde la valeur rendue par la base. `nuagePlusRecent` compare désormais l'heure du serveur à celle du navigateur (comme aujourd'hui entre deux appareils) : inchangé en pratique |
| sauvegarde (`src/sauvegardeDonnees.js`, `api/_lib/sauvegarde-quotidienne.js`), export RGPD (`api/_lib/export-rgpd.js`) | recopié tel quel dans le fichier | aucune règle n'en dépend ; plus juste |
| avis clients (`api/_lib/avis-clients.js`) | `order=updated_at.desc&limit=1000` | les plus récemment écrits d'abord : ce qui est voulu |

Lire « depuis » sans rien rater : `now()` est l'heure du DÉBUT de la transaction ; une écriture longue peut être
validée après une plus courte portant une heure plus récente. La lecture incrémentale relit donc avec un
**chevauchement** (`updated_at=gte.<dernière vue − 10 s>`) et dédoublonne par (`id`, `updated_at`). Coût du
déclencheur mesuré au banc (§2, « Déclencheur updated_at »).

**b. `main` : savoir QUELLES clés ont changé.** `main` reste une ligne (≈ 60 clés de réglages, petites sauf
`vinted_annonce_numeros` et `vinted_buyprice_by_num` qui partent dans `numeros_fiches` au lot 4). En attendant, la
base tient un **registre de versions par clé** : un déclencheur AVANT écriture de `main` compare chaque clé
(`old.data->k is distinct from new.data->k`) et pose `meta.v_{clé} = extract(epoch from now())` (ou un compteur par clé) pour celles qui ont changé (la
colonne `meta` existe déjà, 004 : elle est petite et lue sans `data`). Le client lit `select=meta` (quelques Ko),
compare à ses versions et ne relit en projection (`k:data->k`) que les clés changées. Coût mesuré à faire au lot 1 sur
le banc (comparaison de ~60 clés à chaque écriture de `main` : de l'ordre de la dizaine de µs).

**c. Le signal de travail par vendeur (au lieu de ~30 files relues toutes les 30 s).** Une table à part,
`signaux_travail (owner uuid, file text, rev bigint, maj timestamptz, primary key (owner, file))`, une ligne par
file (`cmd_dist`, `cmd_prix`, `cmd_relais`, `vrm_aussi_file`, `vrm_repub_programme`…). Un déclencheur APRÈS
écriture sur `app_data` incrémente `rev` de la file concernée (préfixe de l'`id`), une ligne par file : aucun point
chaud (pas une seule ligne JSON pour tout le vendeur, qui ferait se battre les écritures). **RLS** : lecture seule,
`owner = (select auth.uid())` ; aucune écriture par `anon`/`authenticated` (seul le déclencheur écrit, fonction
fermée comme celles de la 038). L'extension lit `signaux_travail?select=file,rev` (≈ 30 lignes de 40 octets) et ne
relit une file que si sa `rev` a bougé ; le temps réel (040) peut porter le même signal. F8 code la lecture ; la base
pose la table et le déclencheur au lot 1.

### 3.9 Les connexions « temps réel » : rester sous le quota

Aujourd'hui (`src/tempsReel.js`, `background.js` : `distCanal`) : **une socket par onglet de l'app** ouvert, plus une
par extension (service worker), chacune sur le canal privé `vrm-lignes:{uid}` (040). Un vendeur actif ouvre 2 à 4
sockets (téléphone, ordinateur, une extension par profil Chrome). Supabase Pro en compte ≈ **500 simultanées**
incluses ; au-delà, facturé par tranche, ou **refusé** si le plafond de dépense est allumé. 2 000 vendeurs dont 30 %
en ligne au même moment × 3 sockets ≈ 1 800 : au-dessus.

Ce qu'on change (côté client, F8 ; la base ne change pas) :
1. **Une socket par APPAREIL, pas par onglet** : un seul onglet « meneur » (verrou `navigator.locks`) ouvre la
   socket et relaie les signaux aux autres onglets par `BroadcastChannel` ; si le meneur se ferme, un autre prend le
   verrou. Dans un navigateur où l'extension tourne, l'app reçoit déjà les signaux par le pont de l'extension
   (`vrm:ext`) : elle n'ouvre pas de socket du tout.
2. **Socket fermée quand personne ne regarde** : onglet caché depuis 2 min ⇒ fermeture ; au retour, rattrapage par
   UNE lecture `updated_at=gte.<vue − 10 s>` (§3.8 a) puis réouverture. L'extension garde sa socket (elle agit sans écran) mais
   une seule par navigateur.
3. **Un canal par vendeur** (déjà : `vrm-lignes:{uid}`) : jamais un canal global, la base n'envoie à chacun que SES
   signaux (~200 octets).
4. **Repli sans socket** : connexion refusée (quota, plafond de dépense) ⇒ relecture espacée `updated_at=gte.<vue − 10 s>`
   (30 s onglet visible, jamais caché), déjà le « sondage en filet » de `tempsReel.js`. Une socket refusée ne casse
   rien : elle retarde de quelques secondes.
Estimation après changement : ≈ 1,2 socket par vendeur en ligne ⇒ 2 000 vendeurs × 30 % × 1,2 ≈ **720** au pire
moment ; 5 000 ⇒ ≈ 1 800. Décision de Julien : laisser le plafond de dépense allumé (le repli prend le relais au-delà
de 500) ou acheter la tranche suivante (coût faible, `capacite-3000.md` §4).

### 3.10 La taille du serveur de base et le pool de connexions pour ~800 requêtes/s

Calcul (loi de Little) : connexions occupées en moyenne = débit × temps de service. Le temps de service est ce que le
modèle cible change :
- **aujourd'hui** : ≈ 5 ms en moyenne par requête en prod (19 nov.), et des requêtes longues qui tiennent une
  connexion (listes entières : p95 20–40 ms au banc ; comparer-échanger de `main` : 1,25 s p95 en prod). À 800 req/s :
  ≈ 4 connexions occupées en moyenne, des pointes à plusieurs dizaines quand les écritures longues s'empilent, et ≈ 4
  cœurs de calcul occupés en continu ⇒ instance **XL (4 cœurs)** au minimum, sans marge.
- **cible** : < 1 ms de service par lecture paginée et < 0,2 ms par écriture d'une ligne (banc §2) ⇒ < 1 connexion
  occupée en moyenne, ≈ 1 cœur ⇒ **Large** suffit à 800 req/s avec marge ; Medium tient jusqu'à ≈ 300 req/s.
- **Pool** : PostgREST passe par le pooler de Supabase (mode transaction). Régler le pool de l'API à **20–30
  connexions** (cible) : assez pour absorber une pointe ×20, loin des 90–200 connexions directes des tailles
  Medium/Large. Les tâches planifiées et `api/` passent par le MÊME pooler (jamais de connexion directe), en lots
  bornés (`capacite-3000.md` §6.7).
- Le banc mesure le débit réel en parallèle (pgbench, 16 clients, §2) avant/après ; la taille définitive se choisit
  sur une **copie de préproduction** (jamais vrm.center) au lot 0, avec les vrais temps de Supabase.

### 3.11 Les adresses e-mail : UNE lecture indexée par e-mail reçu (lot 0-E, contrat R6 validé avec corrections)

Aujourd'hui `email-inbound` relit, pour un e-mail qui n'arrive pas sur l'adresse unique, **toutes** les preuves
d'adresse (`vrm_email_preuve_*` sous le propriétaire neutre, pages de 500) puis **tout** le registre
(`vrm_email_owners`, une ligne par vendeur) : un coût qui grandit avec le nombre de vendeurs, payé à chaque e-mail
(`capacite-3000.md` §3, n° 2 : le seul poste qui grandit au carré).

**Contrat (proposé par R6, validé ici)** : `public.email_adresses (adresse text, owner uuid, prouvee boolean default
false, maj timestamptz default now(), primary key (adresse, owner))`, **RLS activée sans aucune politique** (clé de
service seule, côté `api/`). Remplie par déclencheurs APRÈS écriture sur `app_data` :
- registre `vrm_email_owners` : `owner` = la **colonne** `owner` de la ligne (jamais le JSON) ; une ligne par adresse
  de `data->'adresses'` (ou `data`), normalisée comme `normAdresse` (`api/_lib/proprietaire-email.js` : `lower(btrim)`,
  « Nom <x> » ⇒ x, `mailto:` retiré) ; à chaque écriture le déclencheur recalcule l'ensemble du vendeur dans la même
  transaction (adresse retirée ⇒ ligne supprimée) ;
- preuves (`PREFIXE_PREUVE` de `api/_lib/preuve-adresse.js`) : `prouvee = (etat = 'prouvee')` pour (adresse
  normalisée, `data->>owner`) ; une preuve retirée ou repassée « en attente » remet `prouvee = false`.
- Clé (adresse, owner) : deux vendeurs sur la même adresse = deux lignes ; la route garde la règle d'aujourd'hui
  (plusieurs propriétaires prouvés ⇒ **quarantaine au propriétaire neutre**). La base range, elle ne tranche rien.

**Corrections apportées au contrat** (à respecter dans le SQL) :
1. **Une preuve ne compte que sous le propriétaire NEUTRE** : le déclencheur des preuves exige
   `new.owner = '00000000-0000-0000-0000-000000000000'`. Sans cette condition, un vendeur pourrait écrire chez lui
   (la RLS le permet) une ligne `vrm_email_preuve_…` avec `etat = 'prouvee'` et s'attribuer l'adresse d'un autre.
2. **Le `_` de `LIKE` est un joker** (chantier R9) : la clause `WHEN` du déclencheur s'écrit
   `new.id = 'vrm_email_owners' or new.id like 'vrm\_email\_preuve\_%'` (échappé), plus la même chose sur `old` pour
   les suppressions et les renommages d'`id`. Le déclencheur ne s'exécute pour AUCUNE autre ligne (coût nul ailleurs).
3. **L'exception « installation »** (le propriétaire de l'installation garde ses adresses déclarées sans preuve,
   variable `VRM_OWNER_UID`) reste **dans la route** : la base ne connaît pas cette variable ; elle donne `prouvee` vrai
   ou faux, la route applique la même règle `retenue` qu'aujourd'hui.
4. **Le marqueur `email_adresses_pret`** (propriétaire neutre) est écrit APRÈS le remplissage initial et porte une
   `version` ; le **retour arrière commence par l'effacer** (puis désactive les déclencheurs) : une table qui n'est
   plus tenue à jour n'est jamais lue. Le remplissage tourne avec les déclencheurs déjà actifs et s'écrit
   `on conflict do update` : une écriture concurrente n'est jamais perdue.
5. **Normalisation identique** SQL/JS : la fonction SQL est accompagnée d'un banc d'équivalence (corpus d'adresses
   piégeuses : majuscules, espaces, « Nom <x> », `mailto:`, `+étiquette`, caractères accentués, point final) qui
   exécute `normAdresse` (JS) et la fonction SQL (Postgres jetable) et exige les mêmes sorties ; une mutation de l'une
   rend le banc rouge.
6. Sauvegarde (point de restauration 033) avant le remplissage ; contrôle d'égalité après : pour chaque adresse, les
   propriétaires retenus par l'ancienne lecture (registre + preuves) = ceux de la table.

Lecture côté route (R6) : marqueur présent et à la bonne version ⇒ `email_adresses?adresse=in.(…)&select=owner,prouvee`
(une lecture par clé primaire, ≈ 1 ms quel que soit le nombre de vendeurs) ; sinon l'ancienne lecture ; lecture ratée
⇒ 503 (le service de réception rejoue). L'index de la 048 reste utile tant que le marqueur n'est pas posé.

### 3.12 Les balayages de colis et le travail du matin (demande R6)

Le passage `colis` (toutes les 15 min) fait 13 requêtes **globales** sur `app_data` filtrées par `id like
'harvest_%_txn_%'`, `'email_track_%'`, `'email_bord_%'`, `'harvest_%_suivi_%'`, `'colis_suivi_%'`, `'harvest_%'`
(captures), `'plantage_%'`… puis `meta->>…`. L'index `id text_pattern_ops` ne sert que le début de l'`id` : pour
`harvest_%_txn_%` il lit TOUTES les lignes `harvest_` de tous les vendeurs (≈ 50 pages par requête aujourd'hui, ×N
demain).

Cible (lot 0, index seulement — aucune donnée changée) :
- la **famille** d'une ligne calculée par la base, **sans colonne ni réécriture de la table** : une fonction pure
  `vrm_famille(id)` (`harvest_123_txn_456` → `harvest_txn`, `email_track_colissimo_X` → `email_track`…), exposée à
  PostgREST comme colonne calculée `famille(app_data)` (une route filtre `famille=eq.harvest_txn`), et l'index
  **`(vrm_famille(id), owner)`** posé `concurrently` (aucune écriture bloquée) — livré : migration **054**, essai annulé
  `supabase/essais/054-essai-annule.sql`, audit `scripts/audit-lot0-famille-sql.cjs` ;
- deux index `meta` pour les balayages chauds de `api/ship-reminders.js` : `(famille, meta->>'id')` (transactions par
  leur n°) et `(famille, meta->>'status')` (suivis à tel état) ; les autres seulement si `pg_stat_statements` les montre
  chauds (un index inutile ralentit chaque écriture) ;
- R6 remplace `id=like.harvest_%25_txn_%25` par `famille=eq.harvest_txn` dans ses routes.
(Une colonne `generated … stored` aurait réécrit toute la table sous verrou ; l'index sur expression l'évite, et se
pose sans arrêt même à 250 Go.)

Les **résumés par vendeur** posés par l'extension pour le travail du matin (ventes à envoyer, colis à retirer) : une
petite ligne `app_data` par vendeur (`vrm_resume_travail`, quelques Ko, projetée), lue par `famille=eq.vrm_resume`
(index ci-dessus) ; le passage ne relit plus `harvest_%_orders_sold` ni `listings.items` entiers. Une fois le lot 4
fait, les passages lisent les tables (`ventes where a_expedier`, index partiel) et le résumé devient inutile.


**Les lignes sans famille (après la 054).** `vrm_famille(id)` rend `''` pour un id qui commence par un chiffre, une
majuscule ou un mot de 16 caractères ou plus : jamais une famille inventée. Pour décider s'il faut une règle, on
regarde leur FORME seulement (lecture seule, aucun contenu : lettres → `a`/`A`, chiffres → `9`) :

```sql
select length(id) as longueur,
       case when id ~ '^[0-9]' then 'chiffre' when id ~ '^[A-Z]' then 'majuscule' else 'autre' end as debut,
       regexp_replace(regexp_replace(regexp_replace(id, '[a-z]', 'a', 'g'), '[A-Z]', 'A', 'g'), '[0-9]', '9', 'g') as forme,
       owner = '00000000-0000-0000-0000-000000000000' as neutre
  from public.app_data where public.vrm_famille(id) = '';
```

---

## 4. Le plan de migration — sans perte, sans arrêt, réversible

Règles tenues à CHAQUE lot (§5 du dossier) : **un N° n'est jamais réattribué** (table `numeros` append-only, aucun
`update`/`delete` possible par un rôle de l'app) ; **identité seule** (clés primaires = identités, un élément sans
identité est sauté et compté, jamais rangé par ressemblance) ; **`null` ≠ `[]`** (une table pas encore remplie pour
ce vendeur répond « pas su », jamais une liste vide) ; **une lecture ratée n'écrit rien** ; **aucune migration armée
par un drapeau `localStorage`** : le serveur fait la recopie UNE fois, avec un point de restauration (033) avant.

| lot | quoi | qui | retour arrière | contrôle d'égalité |
|---|---|---|---|---|
| **0** | Appliquer la **048** (index preuve d'adresse, purge du journal) ; activer `pg_stat_statements` en lecture ; relevé de référence (temps, octets, taille par famille) ; famille calculée (054 : fonction + index `(famille, owner)`, `(famille, meta->>id)`, `(famille, meta->>status)`, §3.12) ; copie de préproduction pour choisir la taille de serveur (§3.10) | Julien (éditeur SQL) + code (R6 : routes `email-inbound`, `ship-reminders`) | `drop index concurrently` ×3, `drop function` ×2 (bloc « ANNULER » de la 054) | les routes rendent les mêmes lignes par `famille=eq.` que par `id=like.` (banc sur copie) |
| **0-M** | **`updated_at` posé par la base** (§3.8 a) : AVANT tout, F8 corrige la sonde de `main` (garder l'heure rendue par la base) ; puis déclencheur + index `(owner, updated_at)` + marqueur `app_data_maj_fiable` | code (base : R8 ; app : F8) ; Julien colle le SQL | effacer le marqueur, `drop trigger` (la colonne reste, comme aujourd'hui) | lignes `harvest_*` sans `capturedAt` comptées avant ; après pose, une écriture de `main` n'entraîne plus de relecture (banc F8) |
| **0-E** | **`email_adresses`** (§3.11) : table + déclencheurs + banc d'équivalence de la normalisation, remplissage avec sauvegarde, marqueur posé après ; R6 bascule la route derrière le marqueur | code (base : R8 ; route : R6) ; Julien colle le SQL | effacer le marqueur, puis désactiver les déclencheurs (la route relit l'ancien registre) | mêmes propriétaires par adresse, ancien registre vs table |
| **1** | **Tables + recopie** : 038 renumérotée (053, BROUILLON dans `supabase/brouillons/` tant que le lot 0 n’est pas posé : `audit-base-essai` rejoue tout `migrations/`), élargie à Leboncoin, Vestiaire, eBay, `achats`, `conversations` ; colonne `emails.litige` + index partiel (§2.2, n° 4) ; versions par clé de `main`, table `signaux_travail` (§3.8) ; déclencheurs APRÈS écriture sur `app_data` (une erreur de recopie n'empêche JAMAIS l'écriture) ; **remplissage serveur une fois**, par lots, avec point de restauration avant ; `vrm_tables_couverture()` | code ; Julien colle le SQL (essai annulé d'abord, comme le 11 nov. §6) | désactiver les 4 déclencheurs ; `drop` des tables (rien d'autre n'est touché) | couverture par famille ; identités et sommes au centime égales (la requête du banc, `egalite()`) ; 7 jours sans écart |
| **2** | **PDF vers le stockage de fichiers** : double écriture (email-inbound et l'extension écrivent le PDF ET le fichier), recopie serveur des anciens, l'impression lit le fichier puis le PDF en base si absent | code (+ version d'extension) | lire seulement `pdfB64` (toujours là) | taille et empreinte SHA-256 identiques fichier / base, pour 100 % des bordereaux |
| **3** | **Lectures en ombre** : drapeau serveur `vrm_lecture_tables` (ligne écrite par le serveur seul, par vendeur : `off` · `ombre` · `on`) ; en `ombre`, le serveur d'abord (`widget`, `ship-reminders`, bilan) puis chaque écran lit les DEUX et compare, affiche toujours l'ancien, note les écarts (`vrm_ombre_{date}`) | code | `off` | 7 jours d'ombre sans écart chez Julien par famille |
| **4** | **Bascule des lectures, famille par famille** : Ventes → Achats → Transactions → Colis → Annonces → Conversations → E-mails ; `on` par vendeur (Julien d'abord, puis 10 %, puis tous) | code + décision de Julien par famille | `off` en un geste, par vendeur | l'ombre continue une semaine après chaque `on` |
| **5** | **Écritures directes** : l'extension écrit les lignes typées (`upsert` par identité, `with check owner`) — nouvelle version, capacité dans `EXT_CAPACITES` ; les listes d'`app_data` deviennent des résumés (compteurs, `capturedAt`) | code (extension) | l'ancienne version écrit toujours `app_data`, le déclencheur recopie | même contrôle qu'au lot 1, dans l'autre sens |
| **6** | Découpe des dernières lignes entières (`lbc_listings`, `vinted_item_details`, `coffre_*`, `panel_*`) ; retrait des PDF en base après 30 jours sans lecture de secours | code | fichiers et lignes gardés jusqu'à la fin du lot | lecture entière = somme des lignes |
| **7** | Archivage 18 mois (`emails`, `conversations`) | code, sur geste de Julien (une fonction, comme `vrm_purger_journal`) | les lignes archivées restent lisibles | comptes avant = actives + archivées |
| **8** | Partitionnement par hachage de `owner`, **seulement** quand une table dépasse ≈ 50 Go | code | — | comptes et sommes identiques |

Ordre : 0 → 1 → 2 peuvent avancer ensemble ; 3 attend 1 ; 4 attend 3 (famille par famille) ; 5 attend 4 ; 6–8 après.
Aucun lot n'exige d'arrêter l'app : les déclencheurs et les lectures en ombre s'ajoutent à côté.

---

## 5. Les risques (et ce qui les tient)

| risque | ce qui le tient |
|---|---|
| Une recopie fausse affichée comme vraie | ombre 7 jours sans écart AVANT chaque `on` ; contrôle d'égalité identités + sommes au centime |
| Une table pas encore remplie lue comme « 0 vente » | `vrm_tables_couverture()` par vendeur : couverture incomplète ⇒ l'écran lit `app_data` (« pas su » ≠ 0) |
| Un N° modifié par la recopie | `numeros` append-only : aucune politique d'`update`/`delete`, déclencheur `do nothing` sur conflit, banc (6 mutations rouges le 11 nov.) |
| Un élément rangé par ressemblance | clés primaires = identités ; sans identité ⇒ sauté et compté (`sans_identite`) |
| Le déclencheur ralentit chaque écriture | mesuré le 11 nov. : +40 ms pour une liste de 2 000 ventes ; une erreur de recopie est rattrapée (jamais d'échec d'écriture) |
| Deux versions d'extension écrivent en même temps (lot 5) | les anciennes écrivent `app_data` (recopiées), les nouvelles les tables ; même identité ⇒ même ligne ; le plus frais gagne (`capture_at`) |
| Un PDF perdu au passage vers le stockage | double écriture + empreinte SHA-256 comparée ; retrait des PDF en base seulement après 30 jours sans lecture de secours |
| Le coût du stockage de fichiers / trafic | compté à part (Pro : 100 Go de fichiers, 250 Go de trafic compris) ; une URL signée = une lecture |
| Le mode équipe (016) pas appliqué | ses politiques passent par une fonction d'appartenance ; rien ne dépend de la 016 pour les lots 0–5 |
| Le banc local est plus rapide que Supabase | cache disque non bridé : on compare avant/après, et le lot 0 relève les temps réels en prod pour recaler |
