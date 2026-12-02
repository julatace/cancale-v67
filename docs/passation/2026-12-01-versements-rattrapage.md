# 1er déc. 2026 — Dates de versement rattrapées (branche `claude/versements-rattrapage`, ext. 5.478.0)

Demande (audit des données du 1er déc.) : 1 825 ventes « finalisées » sans date de versement (« à dater » : URSSAF et « Reçu »
par mois faussés) ; des détails de transaction périmés ; des colis et des retours jamais relus. Julien : « les dates de
versement, c'est quand la vente est finalisée » (§5 : le CA déclaré est daté au jour de la 450).

## Mesuré (lecture seule, sa base — aucune valeur personnelle ici)
- 2 278 ventes « finalisées » dans les listes de ses comptes ; 453 datées par leur détail 450 ; **1 825 sans date**, dont 1 732
  sur le grand compte.
- **Les sources d'une date de finalisation, pour ces 1 825 :**
  - le détail 450 (`status_updated_at`) : 0 (c'est la définition du manque) ;
  - l'e-mail « finalisée » relié par SON n° de transaction : **1** (278 e-mails de finalisation, 29 portent un n° ; les autres
    ne se relient que par le titre — interdit, §5 ; et ils commencent en juillet 2026, la plupart des ventes sont plus vieilles) ;
  - un horodatage de la liste : **0** — un élément de `my_orders` porte huit clés (`conversation_id, date, photo, price,
    status, title, transaction_id, transaction_user_status`), aucune date d'état ; `date` est la date de VENTE, jamais utilisée ;
  - le relevé du porte-monnaie (`wallet/invoices/current`) : **0** — sur le grand compte `invoice_lines: []`, `history: []`
    (aucune ligne `harvest_*_releve_*` n'existe pour cette raison ; la ligne `forme_releve` vue chez lui est celle d'un autre
    chemin, `payments/public/api/payouts/new`, sans mouvement).
  ⇒ Le détail de la transaction, vente par vente, reste la seule date prouvée pour 1 824 d'entre elles.
- **Pourquoi le rattrapage n'avançait plus** : le grand compte n'a reçu qu'UN détail depuis le 21 nov. alors que son onglet est
  ouvert chaque jour. Les détails partaient par le jeton, sans cookie (`vintedGet`) — la même famille de requêtes compte
  `ventes_lecture_ratee_401` ×770 ; un refus marque la vente pour 24 h et arrête le passage.
- Détails périmés : finalisée dans la liste, détail 230/440 ; remboursée, détail 230 ; livrée/expédiée, détail 230 ; des 230
  jamais relus depuis plus de 14 jours. Bons de retour d'achats passés sans dépôt lu.

## Ce qui change (extension 5.478.0, `versementspage`)
- **Par la page** : chaque détail (et la conversation de repli) part de la page vinted.fr du compte (`vintedPage` GET : cookies,
  csrf, anon-id — la forme de la page) ; sans onglet de ce compte, l'ancien chemin seulement (`lireParPage`).
- **L'ordre (`detailsPrioritaires`)** : 1) les détails que la liste, plus fraîche, contredit (un état final du détail ne recule
  jamais) ; 2) les bons de retour de ses achats (30 jours) sans état final ni lecture de moins de 6 h ; 3) les détails 230 de
  plus de 14 jours ; 4) les dates de versement, la plus récente d'abord (règle du 15 nov., inchangée). Le détail relu remplace
  l'ancien (l'état le plus frais gagne, §5).
- **Mêmes bornes** : budget de lecture 20/h (classe argent, réserve des codes et preuves), 20 par visite, une à la fois, pause
  2–5 s, 429/403 ⇒ pause et arrêt, prudence, compte de l'onglet.
- **Mesurable** : tous les `versement_*` sont comptés par navigateur (`ext_appareil_*.diag`) : refus, sans page, priorités.
- **L'écran** (Compta) : « Dates de versement : 400 / 1 825 · environ N h avec vinted.fr ouvert » (5 langues) — le total
  vient du calcul de Compta (datées + à dater).
- Une vente sans date prouvée reste « à dater » ; la date de vente n'est jamais prise pour une date de versement.

## Colis jamais relus (point 3)
- Ventes « à expédier » au bordereau de 8–9 jours : couvertes par #1568 (le détail de chaque vente au bordereau de moins de
  21 jours, `relireVentesParDetail`).
- Bons de retour passés : couverts ici (priorité 2) — le détail de l'achat est relu.

## Preuves
- `node scripts/audit-versements-rattrapage.cjs` : 8 verts (vrai background.js : ordre, page, remplacement, diagnostic, 429 ;
  progression) ; sur `origin/main` : 7 rouges ; `--prouve` : 8/8 mutations rouges.
- Verts : audit-versement (ancre mise à jour), audit-versements-auto, audit-versement-rapide, audit-versement-sources,
  audit-dates-versement, audit-budget-lectures, audit-frein-vinted, audit-suivi-vinted, audit-suivi-colis-ext, audit-urssaf,
  audit-coherence, audit-traduction, audit-quoi-de-neuf, audit-extension-zip ; `npm run build`.

## Geste de Julien
Installer l'extension 5.478.0, puis laisser vinted.fr ouvert sur son grand compte (≈ 18 dates par heure).
