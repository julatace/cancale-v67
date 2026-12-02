# 1er déc. 2026 — Un client à deux comptes : favoris, argent, le reste (`claude/client-complet`, ext. 5.486.0)

Un vrai client (deux comptes Vinted reliés le 1er déc., aucun abonnement) : « il ne voit pas ses achats, ses ventes, son
argent, et pas tous ses favoris ». Ventes et achats : chantier à part (Vinted répond 404 sur `my_orders` depuis le 23 nov.,
PR #1623, ext. 5.485.0) — pas touché ici.

## Mesuré en base (lecture seule, projections scalaires, `capturedAt`)

- Les deux comptes sont vus par l'extension (5.476.0) ce soir-là : dressings (418 et 30 annonces), boîtes, porte-monnaie,
  profils, tous captés ; `my_orders` 404 sur les deux (`seen_urls`).
- **Favoris** : compte A — `harvest_A_notifications` = la cloche seule (`per_page=5`) : 5 notifications captées sur
  **1 475** (`pagination.total_entries`), dont 4 favoris ; l'historique (`favoris_archive`) en a 5. Compte B — aucune ligne
  de notifications : sur ce compte, la page n'a reçu que `notifications/unread_count` (la cloche jamais ouverte).
- **Argent** : `billing` des deux comptes, forme `{balance, pending_balance, invoice_lines: []}` (objets `{amount,
  currency_code}`) : disponible et en attente LUS sur les deux comptes.

## Causes

1. **Favoris** : depuis 5.476 (aucune requête directe à Vinted), plus RIEN ne lisait la suite de la liste des
   notifications. Seule la cloche ouverte à la main la remplissait (5 lignes). Le « compléter la liste » de l'app
   (`lirePageFavoris`, par requêtes) n'est plus appelé par aucun écran depuis le passage des favoris au panneau. Sur le
   2e compte, rien parce que la cloche n'y a jamais été ouverte. Ce n'est pas une affaire de compte de l'onglet ni de
   pagination mal suivie : la capture passive range bien chaque page que la page reçoit, mais aucune page n'était reçue.
2. **Argent** (design en production, `ArgentMoisV2`) : « En attente » se calcule sur les ventes en cours (`aVenir`) ⇒ « — »
   sans ventes, alors que l'attente de son porte-monnaie (4 452 € sur ses deux comptes, inventé dans le banc) était LUE.
   Le « Reçu » disait « ouvre Ventes » (un geste qui ne sert à rien : les ventes ne sont pas lisibles).
   « Disponible » s'affichait déjà (porte-monnaie). Aucun « 0 € » présenté comme su (vérifié).
3. **Le reste** : annonces des deux comptes avec « Tous les comptes », messages des deux comptes : justes. Plan « pas su »
   ⇒ rien n'est bridé (`src/abonnement/apercu.js` ne floute que sur un plan connu sans abonnement).

## Corrections

- **Ext. 5.486.0 (`lirecloche`)** : panneau → Favoris → **« Lire tous mes favoris »** (SON toucher). Le fond
  (`lireClocheParPage`) : budget de LECTURE (`gardeLecture`, une lecture par passage), compte de l'onglet (`gardeStricte`),
  puis UNE étape de page `lireNotifs` (file Vinted, onglet de travail) : la page complète des notifications ouverte et
  chargée en défilant jusqu'à sa DERNIÈRE page (la pagination que la page a reçue), ou jusqu'au bout, ou 2 min. Aucune
  requête de VRM : chaque page que Vinted rend à la page est rangée par la capture passive (`storeHarvest` ⇒
  `archiveNotifications`). Liste plus longue que 2 min ⇒ « N pages lues sur M : touche encore pour la suite ».
- **Argent** : « En attente » sans ventes lues ⇒ **« En attente chez Vinted »** = le `pending_balance` lu (son nom à lui,
  jamais l'argent à venir des ventes), toucher ⇒ le porte-monnaie compte par compte ; « Reçu » sans aucune vente lue ⇒
  « ventes pas encore lues » (`RAISON_COURTE.ventesPasLues`), plus « ouvre Ventes ».

## Preuves

- `scripts/audit-lire-cloche.cjs` : 14 vérifs (le fond exécuté avec ses gardes ; la VRAIE étape `lireNotifs` dans Chromium
  sur une page qui charge la suite en bas) ; **14 rouges sur origin/main** (`--racine`) ; 5 mutations rouges (budget,
  compte, « fin » sans lire, sans défilement, sans garde d'adresse).
- `scripts/bancs/client-sans-commandes.cjs` : un client inventé à deux comptes, forme de base mesurée, aucune commande,
  relais `my_orders` 404 ; Argent, Annonces, Messages, Ventes, Achats.

## ÉTAT À LA REPRISE

- PR ouverte, **non fusionnée** (consigne de Julien du 1er déc. au soir : attendre la fin de l'autre session, #1623). La
  version 5.486.0 suit la 5.485.0 de #1623 : au merge, vrai `git merge origin/main`, garder 5.486.0 partout (CODE_VERSION,
  manifeste, `EXT_ATTENDUE`, `EXT_CAPACITES`), régénérer les paquets (`node scripts/zip-extension.cjs`).
- **Supposé, jamais vu chez lui** : que la page des notifications de Vinted charge sa suite dans un onglet de travail en
  arrière-plan (même limite que `favoriListe`, 5.440.2). Si « 1 page lue sur N » revient toujours, mesurer chez lui.
- Geste du client : installer 5.486.0 ; sur CHAQUE compte, ouvrir vinted.fr, logo VRM → Favoris → « Lire tous mes favoris ».
