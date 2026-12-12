# 4 déc. 2026 — C1 « capture fiable », PR 1 : les commandes relues par la requête de SA page (ext. 5.533.0)

## Ce que Julien a vu
« Elle n'a pas capté depuis le 27 novembre, les infos sont fausses. » Ventes, achats et Argent figés.

## Mesuré en base (lecture seule, 4 déc. ~13 h UTC)
- `harvest_{uid}_orders_sold` (17 comptes) et `_orders_purchased` (18) : plus récente écriture le 23 nov. 07:13 ;
  profil, dressing, boîte, porte-monnaie du 4 déc. (le coordinateur).
- Diagnostic de son appareil en 5.520 (`ext_appareil_*.diag`, aujourd'hui) :
  `lecture_commandes_nouvelle_ratee_sold_404` = 10, `…_purchased_404` = 10, `…_200` = 2 chacun.
  Son appareil en 5.521 : `lecture_commandes_absentes_sold`.
- Au même moment, SA page chargeait `GET /escrow-orders/api/v2/current-user/escrow-orders` avec 200
  (`harvest_3900000010_seen_urls.reponses`, 36 fois).
- `harvest_3900000010_forme_escrow_orders` (5.501, 3 déc.) : paramètres `page=1, per_page=20, type=purchased, status=…`
  — la valeur de `status` n'est pas un simple mot.

## La cause
La 5.510 n'apprenait la valeur de `status` que si c'était un mot (`/^[a-z][a-z_]{0,29}$/i`). Sinon rien n'était appris,
et la moisson appelait la liste **sans filtre** — une requête que sa page n'envoie jamais. Vinted répond 404.
Aucune vente ni aucun achat rangé depuis le 23 nov.

## La correction (5.533.0)
- `modeleDeRequete` / `apprendreParametresNouvelleListe` : la requête ENTIÈRE de sa page (chemin, tous les paramètres sauf
  `page`, valeurs comprises, dans leur ordre) est apprise quand Vinted rend une vraie liste (`my_orders`). Jusqu'à 4
  modèles par côté (les onglets de sa page), 60 jours, dans `chrome.storage.local` (jamais envoyés ailleurs).
- La moisson (`nouvelleListe`, dans la page) REJOUE ces modèles, seule `page` change ; 25 pages par modèle, 50 requêtes
  au plus ; frein 429/403, une requête à la fois, compte de l'onglet : inchangés.
- Aucun modèle appris ⇒ AUCUNE requête (jamais deviner une adresse), noté `lecture_commandes_modele_absent_{type}`.
- `commandesEscrowCertaines` : une ligne incertaine de la page captée est écartée sans jeter les autres (avant : une seule
  ligne sans n° de transaction faisait jeter toute la page).
- App : `lecture.panne.ventes|achats` dit le geste (« Ouvre « Mes commandes » sur Vinted ») au lieu de « On s'en occupe »,
  en fr/en/es/it/de. Capacité `commandesmodele: '5.533.0'`.
- Si Vinted change encore la liste, sa page charge la nouvelle requête et le modèle suit seul.

## La preuve
`scripts/audit-commandes-nouvelle-liste.cjs` : le faux Vinted ne répond QU'À la requête que sa page envoie (un `status`
qui n'est pas un simple mot, `per_page=20`), 404 à toute autre — comme le vrai. 35 contrôles verts.
- Sur `origin/main` (git archive) : 19 rouges, dont exactement le diagnostic mesuré chez lui (`…_ratee_sold_404`).
- Mutations rouges : `nouvelle`, `complete`, `itemid`, `statut`, `devine`, `toutourien`, `identite`.

## Geste de Julien
Installer l'extension 5.533.0, puis ouvrir UNE fois « Mes commandes » (Ventes, puis Achats) sur vinted.fr pour chaque
compte : la suite se fait seule.

## Reste (C1, PR suivante)
Messagerie plafonnée à 300 (`INBOX_MAX`), favoris figés, annonces relues seulement à l'ouverture du compte, ligne de
fraîcheur par compte. Une ouverture de « Mes commandes » sans geste (l'extension qui charge elle-même la page) reste à
étudier.
