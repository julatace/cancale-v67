# 12 déc. 2026 — Audit de prod : lectures lentes, CSP, en-têtes de migration (`prod-lent-csp-12dec`)

Lecture seule de la vraie base (pg_stat_statements, EXPLAIN, catalogues, journal des plantages). Aucune écriture.

⚠️ **pg_stat_statements cumule depuis le 19 sept. 2026** (`pg_stat_statements_info.stats_reset`) : ses chiffres ne
sont pas « sur 24 h ». Deux des requêtes signalées étaient d'ANCIENNES formes, déjà corrigées sur `main`.

## 1. Les e-mails gardés filtrés sur `data` (lent)

| requête | mesure (cumul) | état |
|---|---|---|
| litiges, 3 `id like` + `data->>receivedAt >=` + `data->>subject ~` | 881 appels, 1,8 s moy., 6,8 s max | **ancienne forme** : corrigée le 4 déc. (`src/litiges.js`, trois passes sur `meta`) ; ses passes actuelles : 164 appels, 118 ms / 44 ms |
| arrivées au point relais (`src/arriveesRelues.js`) | 2 280 appels, 295 ms moy., 3,5 s max | **corrigée ici** : sujet et date sur `meta`, le OU sur `brut` après (EXPLAIN : 122 → 89 ms, 33 000 → 20 000 blocs) |
| « a reçu sa commande » (`src/recuesAcheteur.js`) | 15 appels, 424 ms moy., 2,4 s max | **corrigée ici** : `meta` écrit avant `data->>brut` (EXPLAIN : 157 → 14 ms, 10 300 → 2 370 blocs) |
| reclassement des retours (`api/_lib/reclasser-retours.js`, serveur) | 469 appels, 429 ms moy., 3,2 s max | **corrigée ici** : `meta->>type`, `meta->>subject`, `meta->>reclasseEssaiLe`, tri `meta->>receivedAt` |
| factures Pro auto (`api/_lib/factures-auto.js`) | 49 appels, 9 ms | laissée : filtrée par vendeur (index `owner, id`), 260 lignes |

Règle d'ordre (mesurée par EXPLAIN) : Postgres range les conditions par COÛT, à coût égal dans l'ordre écrit ;
PostgREST écrit d'abord les `or=`/`and=`. Un filtre `data->>x` placé avant un filtre `meta->>y` de même coût fait
décompresser `data` sur toutes les lignes du préfixe.

Lignes sans `meta` : `vrm_meta` ne garde pas une chaîne de plus de 600 octets (un sujet très long). Chaque lecture a
une relecture À PART, bornée (`limit`), filtrée sur `meta` seul (`meta->>subject=is.null`), triée en JS par la même
règle. Relevé du 12 déc. : 0 e-mail gardé sans sujet ni date dans `meta`. Litiges : sa relecture « sans meta »
n'avait pas de borne ⇒ `limit=200`, pleine ⇒ `null` (« pas su »).

Aucun index ajouté (aucune migration).

## 2. `select=id,data` (égress)

La requête « `id, data, updated_at, cap` + `id like` », 15 784 appels : c'est l'ancienne `SEL_COMMANDES` /
`SEL_MOISSON` (`id,data,updated_at,cap:data->>capturedAt`), remplacée par une projection au commit `da9402d234`
(gardée par `audit-lectures-lourdes`). Aucun code du dépôt ne la produit plus. Compteur relu deux fois pendant la
session pour voir s'il monte encore (voir le rapport de PR).

Les trois lecteurs nommés, vérifiés :
- `vinted-sync-extension/background.js` `lireDressingsEnLigne` (`harvest_*_listings&select=id,data`) : `payload.items`
  fait 99,5 % de la ligne (932 Ko sur 937 Ko, 20 lignes) et la règle partagée `<enligne-regle>` rend les annonces
  entières ; PostgREST ne projette pas un champ DANS chaque élément d'un tableau. Rien à gagner : laissé.
- `src/App.jsx` `fetchBillingRows` (`harvest_*_billing&select=id,data`) : 16 lignes, 7 Ko en tout, `payload` = 74 % ;
  laissé (le commentaire du 15 sept. le disait déjà : le coût est le voyage, pas l'égress).
- `src/App.jsx` `_groupeLignesData` (`id=in.(…)&select=id,data`) : c'est le regroupement des petites lectures
  `id=eq.X&select=data` du montage, par identifiant ; il rend ce que chaque appelant a demandé (la ligne entière).
  Pas un `id like` : laissé.

Extension : non touchée (pas de montée de version).

## 3. CSP : `connect-src`

Journal des plantages (`plantage_*`, origine `csp`) : `img.leboncoin.fr` (10 déc., Ma journée),
`images.vestiairecollective.com` (4 déc., Annonces), `p.vintedgo.com` (25 nov., Achats),
`avisageng-colis-webexternal.pickup-services.com` (5 déc., Achats). La pile ne nomme que le chunk qui note le
plantage. Les lecteurs déjà gardés (`lisibleParLaPage` 24 nov., `qrLisibleParLaPage` 17 nov.) ne suffisaient pas :
d'autres lecteurs génériques reçoivent une adresse venue des données (FicheDepuisPhoto, Atelier, enAttente/photos,
FactureAchat…). Aucune de ces lectures n'est voulue (QR : service worker `/hl-qr` ; photos : l'extension).

Décision : **pas d'hôte ajouté**. `poserGardeConnexion` (src/lisibleParLaPage.js), posée par src/main.jsx, enveloppe
`fetch` : une adresse hors `CONNECT_SRC` (la copie exacte de vercel.json, `audit-lecture-csp`) rend tout de suite la
même `TypeError` que le navigateur, sans requête ni violation. Une adresse permise part telle quelle.

## 4. En-têtes de migration

058 (politique RESTRICTIVE `vrm_jetons_ebay_serveur`, registre `20261210223533`) et 060 (fonction
`vrm_purger_journal_nuit`, index `journal_ecritures_at`, registre `20261210223620`) sont appliquées depuis le 10 déc. :
en-têtes datés, SQL inchangé. Note ajoutée à `2026-12-10-echelle-base-serveur.md` §3.5.

## 5. Conseil Supabase : `public.famille` sans `search_path`

**Non corrigé, exprès** : une fonction SQL qui porte un `SET` n'est plus dépliée par le planificateur ; le filtre
`famille=like.` (api/_lib/colis-frequent.js) perdrait l'index `app_data_famille_owner`. Décision déjà prise par la 057,
prouvée par `audit-conseils-supabase` (C7 + mutation `famille-search-path`). EXPLAIN de la vraie base du 12 déc. :
dépliée. La correction demandée est écrite en BROUILLON, `supabase/brouillons/061-famille-search-path.sql`, ⛔ ne pas
appliquer.

## Preuve

`node scripts/audit-prod-12dec.cjs` : 20 verts ; sur `origin/main` (git archive) 14 rouges ; `--prouve` 12/12
mutations attrapées. Fausse base à la FORME de PostgREST/Postgres (`meta` = `vrm_meta`, ordre par coût, `limit`,
`order`, `in.(…)`), compte les lignes dont `data` est lu par un filtre.
