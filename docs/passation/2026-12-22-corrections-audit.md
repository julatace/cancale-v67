# 22 déc. 2026 — Corrections de l'audit complet (branche `claude/corrections-audit-22dec`)

Suite de `2026-12-22-audit-complet.md` (branche `claude/audit-complet-22dec`). Julien : « je veux que tu améliores tout ».
Seuls les points de l'audit qu'AUCUN chantier en cours ne prenait (Stripe, offres, Administration, parrainage, IA,
publication, filigrane, bordereaux, retraits, guides, hors ligne, Stock, recherche, accessibilité et parcours d'un
inconnu ont leur branche). Rien n'a été écrit dans la base de production ; aucune migration appliquée.

## 1. Limites ajoutées côté serveur (actives dès la fusion, rien de visible pour un usage normal)

| quoi | où | limite |
|---|---|---|
| Taille d'une ligne `app_data` écrite par le serveur | `api/_lib/fetch-delai.js` (`ligneAppDataTropGrosse`, au seul `fetch` du serveur) | 20 Mo de `data` par ligne (la plus grosse mesurée le 18 déc. : 3,47 Mo). Au-delà : rien n'est envoyé, réponse 413 `PT413` + une phrase en français (la même que celle du brouillon de la base). Un corps sous le plafond n'est jamais relu. |
| Photo d'une annonce relue pour la page (`mode=photo`) | `api/compte.js`, `api/_lib/debit-vendeur.js` (`photo`) | 120 par minute, 1 500 par heure, par vendeur. Une photo refusée est comptée « pas lue » par la recherche par photo. |
| Route eBay de l'app (`/api/ebay`) | `api/ebay.js`, `debit-vendeur.js` (`ebay`) | 120 actions par minute, 2 400 par heure, par vendeur (le quota d'appels d'eBay est celui de VRM, partagé). 429 + `Retry-After` + la phrase dans `error`. |

Contrôle : `scripts/audit-anti-abus.cjs` (F1-F2, E1-E2, T1-T5) — vert ici, **5 rouges sur `origin/main`**,
`--prouve` : toutes les mutations rouges (débit retiré, débit élargi, plafond retiré, plafond jugé sur le corps entier,
plafond relevé).

## 2. Le brouillon de la base : `supabase/brouillons/071-anti-abus.sql` (ex-062, NON appliqué)

Renuméroté : 062 est pris par une migration appliquée (`062-usage-pilotage.sql`), 064-067 par les trains, 068-070 par
d'autres brouillons. Contenu inchangé (plafond par ligne 20 Mo = celui du serveur, T5 le vérifie). `audit-anti-abus-base`
10/10 sur PostgreSQL jetable. Pas à pas pour Julien : `2026-12-18-anti-abus.md` §5 (remplacer 062 par 071).

## 3. Racine du dépôt propre (audit C4)

`dbg.png` (capture vide) et `.colisprobe.cjs` (essai ponctuel) retirés. `scripts/audit-racine-propre.cjs` : aucune image
ni fichier de travail à la racine (`achat_qr.png` permis, traité à part) — rouge sur `origin/main`, 2/2 mutations.

## 4. Ce qui reste (voir le rapport de la session)

Questions à Julien (B5, B6, B16, B17, C5, C6), numéros de migration des trains (A10, au moment du train), visuels B12-B14
(chantier design en cours), poids de l'app (C1), relecture des 1 300 images de `docs/` (C3).
