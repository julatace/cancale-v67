# 1er déc. 2026 — Ventes expédiées (branche `claude/ventes-expediees`, ext. 5.477.0)

Julien (1er déc., capture de Ventes à l'ordinateur, 12 h 15) : « corrige les bugs, j'ai expédié les P-6000 et les Autry ».
La capture : « À envoyer 6 », trois ventes « à expédier » (deux Vinted, une autre plateforme), la note « 3 ventes à confirmer ·
Vinted pas relu sur 2 comptes depuis 9 jours », dans le détail « À confirmer · Vinted pas relu … depuis 238 h », « Bordereau … »
coupé, « Déposé » sans coche, « Retours à imprimer : Autry donna » coché, « Imprimer 2 bordereaux ».

## Mesuré (lecture seule, sa base — aucune valeur personnelle ici)
- **La liste des ventes ne se relit plus depuis le 23 nov., sur TOUS ses comptes.** `harvest_*_orders_sold` et
  `harvest_*_orders_purchased` : dernière capture entre le 21 et le 23 nov. ; profil, dressing, boîte, transactions : capturés
  aujourd'hui. Le relevé des chemins vus (`harvest_*_seen_urls.reponses`) le dit : `GET /api/v2/my_orders` → **404** sur chaque
  compte (dernier 200 le 19 nov.), `GET /api/v2/transactions/{id}` → **200** (aujourd'hui), et la page de Vinted charge
  désormais `GET /escrow-orders/api/v2/current-user/escrow-orders` (200, forme jamais captée). Diagnostic cumulé de
  l'extension : `ventes_lecture_ratee_401` 770, `_404` 168. Aucune des ventes annoncées par e-mail depuis le 22 nov. n'est dans
  une liste ni dans une ligne `txn`.
- **La P-6000 au bordereau prêt** : la ligne `depart_mondialrelay_…` existe (le serveur lit bien Mondial Relay depuis #1556) et
  dit, relue à 11 h 32 UTC, « Colis en préparation chez l'expéditeur » (`etat en_route`, `detail prepare`, aucune prise en
  charge). Le transporteur n'avait pas encore scanné le dépôt ; Vinted, lui, aurait pu le dire, mais la vente n'était plus relue.
- **La capture est celle d'avant #1556** : sa note dit « 3 ventes à confirmer » (le libellé d'avant ; #1556 dit « sans suivi
  lisible »). #1559 est passé en production à 10 h 35 UTC, la capture date de 11 h 15 UTC : l'ancien code était encore chargé.
- **La vente Autry (Mondial Relay)** : `depart_` en `cp-inconnu`, codes de l'étiquette `cpsPdf` = deux codes, tous deux
  refusés ⇒ `mrSansCodePostal` ⇒ plus JAMAIS lue. Le texte de l'étiquette (lu dans le PDF, chiffres seuls regardés) : le point
  relais de l'acheteur est aux Pays-Bas, son code s'écrit « dddd LL » — la règle ne gardait que 5 chiffres.
- **« Retours à imprimer : Autry donna »** n'est pas une vente : c'est le bon de RETOUR d'un ACHAT (`email_bordretour_*`, reçu
  le 15 nov., date limite le 23 nov.). Ni remboursement lu, ni statut d'achat (la liste des achats n'est plus relue), ni suivi
  du transporteur ⇒ l'étape restait « à déposer », imprimable huit jours après la date limite.
- **Pourquoi pas relu sans lui** : l'extension ne lit que le compte connecté dans l'onglet (garde-fou §3) ; le compte principal
  est ouvert chaque jour (extension 5.455.5 sur ce navigateur), mais la lecture de la liste échouait (404) — ouvrir « Mes
  ventes » n'y changeait rien.

## Ce qui change
- **Extension 5.477.0 (`ventesdetail`, `relireVentesParDetail`)** — sa décision du jour : « ça peut envoyer des requêtes,
  mais pas pour les favoris, c'est de la lecture ». Quand la liste des ventes ne répond pas (404, ou rien lu sans frein de
  Vinted), l'extension relit le DÉTAIL de chaque vente de CE compte au bordereau récent (`email_bord_*` du compte, 21 jours),
  une à une, par la page vinted.fr du compte (`vintedPage` GET : cookies, csrf, anon-id — la forme de la page), dans le budget
  de LECTURE (`gardeLecture` 'suivi' : 20/h, réserve argent/colis, prudence, pause 429/403), 4 au plus par passage, chaque
  détail au plus toutes les 2 h, jamais une vente déjà partie ou finie, jamais un détail rendu sous un autre n°. Une liste en
  404 n'est plus redemandée pendant 6 h. Le détail est rangé comme ailleurs (`harvest_{uid}_txn_{n°}`).
- **La nouvelle liste de la page, captée en passant (5.477, `rangerEscrowOrders`)** : quand SA page vinted.fr charge
  `GET /escrow-orders/api/v2/current-user/escrow-orders` (« Mes ventes », « Mes achats »), aucune requête de plus : sa FORME
  est rangée dans `harvest_{uid}_forme_escrow_orders` (chemins, types, longueurs des listes, noms des paramètres — jamais une
  valeur) ; elle n'est fusionnée dans les ventes/achats (par n° de transaction, jamais « complète », rien d'effacé) que si
  CHAQUE élément porte `transaction_id`, `status` en texte, `item_id` et un côté connu (`type=sold|purchased` ou
  `current_user_side`). Sinon la forme seule : la session suivante lit cette ligne et finit le lecteur. Geste : ouvrir une
  fois « Mes ventes » et « Mes achats » sur vinted.fr avec 5.477.0.
- **La règle du départ (api/_lib/depart-vente.js)** : `expedieesParVinted` + type `vinted` dans `raisonDepartVente` — le détail
  lu côté VENDEUR à `shipment.status` 300/310/350/400/600 (formes relevées dans sa base) ⇒ la vente est partie (« Expédiée
  d'après Vinted le … »), hors de « à envoyer », « à imprimer », du compte du bouton ; la frise coche « Déposé ». 200/230
  (bordereau), 500, côté acheteur ⇒ rien. `stockSortie` : la preuve `vinted` sort aussi la paire du stock.
- **L'app (src/expedieesVinted.js)** : lit ces détails en scalaires, par le n° de transaction de SON bordereau ; un détail relu
  il y a moins de 24 h n'est plus « Vinted pas relu ». « depuis 238 h » ⇒ « depuis 9 jours » (`envois.aConfirmer` prend
  `{depuis}`, 5 langues).
- **Mondial Relay (api/_lib/depart-colis.js)** : codes postaux 4 chiffres (BE, LU, AT) et 4 chiffres + 2 lettres (Pays-Bas) lus
  sur l'étiquette (`RE_CP_MR`, `cpsDeLEtiquette`), chacun valable seulement sur l'ÉCHO de Mondial Relay ; une étiquette lue par
  l'ancienne règle (`cpsV` < 2) se relit une fois — la vente Autry sera relue au prochain passage du serveur.
- **Bons de retour** : un bon dont la date limite LUE est passée ne s'imprime plus (`lignesRetoursLot`) ; la carte reste dans
  « Retours et litiges ».
- **Détail d'une vente (src/natif/ecrans/Ventes.jsx)** : la note « à confirmer » n'est plus en ambre ; une valeur longue
  (« Mondial Relay · n° ») passe sous « Bordereau », plus coupée.

## Preuves
- `node scripts/audit-ventes-expediees.cjs` : 25 verts (dont S1–S5 : la liste `escrow-orders` plausible, forme sans aucune valeur personnelle, fusion certaine sans effacer, forme incertaine ⇒ forme seule) ; 18/18 mutations (les 4 dernières par une copie légère, disque plein). Avant : 20 verts (vrai background.js, liste 404 ⇒ détail par la page ; identité ; 429 ;
  règle ; app ; codes postaux ; retours ; détail) ; sur `git archive origin/main` : 10 rouges ; `--prouve` : 14/14 mutations.
- Verts : audit-suivi-ventes-mr, audit-ventes-a-imprimer-juste, audit-impression-retours, audit-traduction,
  audit-calcul-par-version, audit-coherence, audit-extension-zip, audit-quoi-de-neuf ; `npm run build`.

## Restes
- La liste des ventes et des achats ne revient pas : seules les ventes au bordereau récent sont relues (le détail). Les ACHATS
  (« À retirer », Achats) restent sans liste fraîche. La nouvelle liste de la page (`escrow-orders/api/v2/current-user/
  escrow-orders`) n'a jamais été captée : à mesurer (sa forme) avant de la lire.
- Le bon de retour Chronopost n'a jamais été lu chez le transporteur (aucune ligne `depart_`), sans cause trouvée dans le code
  (le choix des n° le prend) : à mesurer dans les journaux du serveur.

## Geste de Julien
Installer l'extension **5.477.0** sur le navigateur où ses comptes Vinted sont ouverts.
