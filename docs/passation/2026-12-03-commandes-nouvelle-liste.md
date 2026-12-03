# 3 déc. 2026 — Ventes et achats relus par la nouvelle liste de Vinted (ext. 5.510.0, `commandesnouvelle`)

Suite de `2026-12-01-commandes-panne.md` et de `2026-12-03-dossier/03-suite-exacte.md` §1. Branche
`claude/commandes-nouvelle-liste`.

## Ce qui a été mesuré (production, lecture seule, faite par la session principale)

`panel_formes_suivi.listecmd` et `harvest_*_forme_escrow_orders`, extension 5.501.0, page « Mes commandes » ouverte par
Julien :

- adresse appelée par la page (200) : `GET /escrow-orders/api/v2/current-user/escrow-orders`, paramètres `page=1`,
  `per_page=20`, `type=purchased` (et sans doute `type=sold` pour « Vendus » : la forme ne garde que la dernière), `status=…`
  (valeur masquée par la capture de la 5.477) ;
- forme (noms et types) : `my_orders[]` { `transaction_id` number, `escrow_order_id` number, `escrow_order_uuid` string,
  `conversation_id` string, `title`, `status` (texte), `transaction_user_status`, `kind`, `date`, `photo_url` string|null,
  `price.amount` string, `price.currency_code` }, `order_details_enabled` boolean, `pagination` { `current_page`,
  `per_page`, `total_entries`, `total_pages`, `time` }.

## Correspondance ancienne ↔ nouvelle forme

L'ancienne `my_orders` (ce que lisent `toutesCommandes`, `commandeMaigre`, l'app, `api/_lib/commandes-leger.js`) :

| ancienne `my_orders[]` | nouvelle liste | ce que fait 5.510 |
|---|---|---|
| `transaction_id` (identité, §5) | `transaction_id` number | recopié ; absent ou pas un n° ⇒ ligne ÉCARTÉE |
| `status` (TEXTE, lu par `classifyOrderStatus`, `AT_RELAY`) | `status` string | recopié ; vide ⇒ ligne écartée |
| `transaction_user_status` (`aExpedier`) | idem | recopié |
| `title` | idem | recopié (jamais une identité) |
| `date` | idem | recopié (format pas comparé à l'ancien : voir « incertain ») |
| `price` `{amount, currency_code}` | `price.amount` string, `currency_code` | recopié en OBJET ; autre forme ⇒ pas de prix (« — ») |
| `conversation_id` | `conversation_id` string | recopié tel quel |
| `photo` (objet, par `photoUtile`) | `photo_url` string\|null | `photo_url` ⇒ `photo.url` (`commandeMaigre`) |
| `item_id` | — | **jamais fabriqué** ; l'ancienne ne le portait pas non plus (0 sur 58, 29 nov.) — identité : transaction → détail → `item_id` |
| — | `escrow_order_id`, `escrow_order_uuid`, `kind` | pas gardés (aucune règle ne les lit ; sens de `kind` pas su) |
| `pagination` (`total_entries` ⇒ « complète ») | `pagination` | `total_entries` NON recopié : une lecture de la nouvelle liste n'est jamais « complète » ⇒ toujours FUSIONNÉE par n° de transaction |

NB : le texte du statut s'appelait déjà `status` dans `my_orders` ; `status_title` est le champ du DÉTAIL de transaction
(`/api/v2/transactions/{id}`), pas de la liste. Rien n'est donc renommé.

## Ce que fait 5.510.0

- `pageActiveFetch` (moisson DANS la page vinted.fr, une place de la file Vinted, frein sur 429/403, compte de l'onglet
  relu après la série) : `toutesCommandes` est d'abord essayée comme avant ; si `my_orders` est absente (404 sur sa 1re
  page, ou en pause 24 h après un 404 — `fin[type]` = `absente` | `saute`), `nouvelleListe(type)` lit la nouvelle adresse
  avec les paramètres que la page envoie (`page`, `per_page` appris sinon 20, `type=sold|purchased`, chaque `status` APPRIS
  — aucun appris ⇒ sans filtre), toutes les pages annoncées (10 au plus par type et par filtre, 20 requêtes au plus par
  moisson), arrêt dès qu'une page ne porte que du connu (même règle que `assez`). Plafond inchangé : `MOISSONS_MAX_HEURE`.
- Le fond ramène la réponse à la forme `my_orders` (`commandesDeLaNouvelleListe` / `commandeDeLaNouvelleListe`) et la range
  par `storeHarvestRow` ⇒ envoi léger / fusion par n° de transaction (`commandes-leger`, `fusionnerCommandes`) : une capture
  partielle n'efface jamais la liste rangée (loi 2) ; aucune ligne lue ⇒ rien d'écrit (« rien lu ≠ rien »).
- Diagnostic daté par jour (`ext_appareil_{id}.diag`) : `lecture_commandes_nouvelle_lue_{sold|purchased}`,
  `…_vide_…`, `…_ratee_{type}_{statut}`.
- Repli : la nouvelle adresse en échec ⇒ rien n'est écrit, la pause de `my_orders` (5.485) continue, son essai quotidien
  aussi (si Vinted la rend, tout repart comme avant).
- Capture passive (`rangerEscrowOrders`, quand SA page charge la liste) : n'exige plus `item_id` ; chaque élément passe par
  la même règle, côté pris dans `type=` de l'adresse ; le `status` et le `per_page` envoyés par la page sont APPRIS
  (`chrome.storage.local.vrmCmdNouvelleParams`, 60 j, mots seulement) ; la valeur de `status` est maintenant gardée dans
  `harvest_*_forme_escrow_orders.parametres` (un mot, jamais une personne).

## Ce qui reste incertain

1. **`status=`** : la valeur que la page envoie n'a jamais été vue (masquée). Sans valeur apprise, la moisson appelle SANS
   filtre : rien ne dit que Vinted répond 200 sans `status`, ni que la liste sans filtre contient tout (en cours ET
   terminées). À mesurer après installation : `ext_appareil_*.diag.auj.n` (`lecture_commandes_nouvelle_*`) et
   `harvest_{uid}_forme_escrow_orders.parametres` (le `status` vu). Si la page n'envoie qu'un filtre « en cours », les
   ventes terminées ne seront relues que quand il ouvre l'onglet correspondant (capture passive + filtre appris).
2. **`type=sold`** : supposé (l'ancienne API l'employait, et `type=purchased` est vu) ; un 4xx est noté, rien n'est écrit.
3. **`date`** : même nom et même type, format pas comparé à l'ancien.
4. **`conversation_id`** : texte (l'ancienne liste portait un nombre ?) — recopié tel quel ; les lecteurs qui comparent par
   `String()` ne voient pas de différence, un `===` sur un nombre en verrait une.
5. **`kind`** : sens inconnu (lot ? autre type de commande ?) — pas utilisé.
6. **La photo** : une copie relue remplace la rangée (fusion) ; `photo_url` sans miniatures ⇒ `photo.mini` disparaît sur
   les commandes relues.
7. **Décision du 1er déc. (« aucune requête directe »)** : la moisson `pageActiveFetch` est encore une lecture par `fetch`
   DANS la page (ligne 1 de la phase 2 de `2026-12-01-lecture-par-page.md`, pas encore convertie) ; 5.510 y ajoute la
   nouvelle adresse sous les mêmes bornes. La conversion en « onglet de travail ouvert sur Mes commandes » reste à faire
   avec le reste de la ligne 1.

## Preuves

- `scripts/audit-commandes-nouvelle-liste.cjs` (EXÉCUTE le vrai `background.js`, forme mesurée, valeurs factices) :
  28 verts ; sur `origin/main` (`--src`) 21 rouges ; mutations `nouvelle` 16, `complete` 1, `itemid` 2, `statut` 1,
  `identite` 1 rouges.
- `scripts/audit-commandes-absentes.cjs` : 16 verts, ses 4 mutations rouges comme avant.
- Banc `scripts/bancs/commandes-nouvelle-liste.cjs` (vrai fond + vrai `dist/`, 390 et 1512) : 12 verts ; Ventes montre la
  vente neuve (« À envoyer », 65 €) et l'ancienne (« Vendue ») ; `BANC_FOND=` le fond d'origin/main : 3 rouges.
- `audit-extension-zip`, `audit-coherence` verts ; `npm run build` passe.

## Geste de Julien

Installer 5.510.0 (remplacer le dossier, ⟳ dans chaque Chrome), puis sur vinted.fr ouvrir une fois « Mes commandes » →
Vendus puis Achetés (le `status` envoyé par la page est appris). Ensuite rien : la moisson relit seule.

## Lecture de contrôle à faire (lecture seule, projection)

```sql
select id, data->>'capturedAt' as lu, data->'parametres' as params, data->>'rangee' as rangee
from app_data where id like 'harvest_%_forme_escrow_orders';
select id, data->>'capturedAt' as lu, data->>'nItems' as n from app_data
where id like 'harvest_%_orders_sold' or id like 'harvest_%_orders_purchased' order by 2 desc;
select id, data->'diag'->'auj' as auj from app_data where id like 'ext_appareil_%';
```
