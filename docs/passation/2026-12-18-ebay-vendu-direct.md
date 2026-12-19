# 18 déc. 2026 — La vente eBay « en direct » n'arrivait plus dans VRM (RLS 058)

Branche `claude/ebay-vendu-direct-18dec`.

## Le défaut

- Le serveur (`api/_lib/ebay-vente-direct.js`), sur la notification signée d'eBay et la commande relue, range dans la
  ligne `ebay_tokens_vendu_direct` du vendeur les annonces Vinted / Leboncoin à masquer ou retirer (par identité).
- Le 10 déc., la migration **058** (`vrm_jetons_ebay_serveur`, politique RESTRICTIVE en lecture pour `authenticated` et
  `anon`) a caché au navigateur **toute ligne dont l'id commence par `ebay_tokens`** — voulu pour les jetons eBay.
- Le 11 déc. (eBay sans extension), l'app s'est mise à lire `ebay_tokens_vendu_direct` elle-même par `lireTout`
  (`src/ecrans/Comptabilite.jsx`). La RLS lui rendait `[]` **sans erreur** : la vente eBay vue en secondes n'entrait
  jamais dans « vendue ailleurs » (`vinted_masquer_ailleurs`, `vrm_retirer_partout`), et rien ne le disait.
  Ce lecteur n'a donc jamais marché en production.

## Mesuré sur la vraie base (lecture seule, 18 déc.)

- Politique `vrm_jetons_ebay_serveur` présente (RESTRICTIVE, SELECT, `anon, authenticated`).
- Aucune ligne `ebay_tokens_vendu_direct` à cette date (aucune vente directe rangée depuis) : rien n'a été perdu en base,
  le défaut était côté lecture.

## La correction (aucune migration)

- La politique 058 reste telle quelle (elle protège les jetons). Le préfixe `ebay_tokens` de la ligne reste aussi
  (migration 014 §6 : un navigateur ne peut pas l'écrire).
- **`/api/ebay`, action `vendudirect`** (aucune fonction de plus) : session exigée, abonnement vérifié, lecture par la
  clé de service **filtrée sur le vendeur de la session** (`portee`) et **projetée** (`masquer`, `retirer` — jamais un
  jeton, jamais `select=data`). Trois états : ligne · `direct:null` (rien rangé) · **503 `pas-su`**.
- App : `lireVenduDirect` puis `appliquerVenduDirect` (`src/ebay/venduDirect.js`). Pas su ⇒ les deux listes sont
  publiées **incomplètes** (`complet:false`, `pasSu` = la raison) : l'extension ne démasque rien et Leboncoin dit
  « pas su » ; la feuille des automatismes dit « — : ventes eBay en direct pas relues » (`ac.f.effet.pasSu`).

## Contrôles

- ⚠️ La demande `fetch('/api/ebay', …)` porte `vrmEcritLignes: ['ebay_tokens_vendu_direct']` : sans elle, le retour d'une route
  vide TOUTES les lectures partagées (`src/lecturesPartagees.js`) et Annonces, Achats relisaient leurs sites une 2e fois
  (banc `budget-vitesse` rouge, mesuré puis vert). Le banc `vitesse.cjs` sert `vendudirect` dans sa forme (`direct:null`).

- `scripts/audit-ebay-vendu-direct-serveur.cjs` : S1 (préfixes cachés LUS dans les migrations ⇒ aucune lecture du
  navigateur ne les vise), S2 (la vraie route exécutée : sa ligne, filtrée, projetée, 503 en panne, 401 sans session),
  S3 (pas su ⇒ incomplet + raison), S4 (câblage), 5 mutations rouges. Rouge sur `origin/main` d'avant (10 KO, dont S1 :
  `Comptabilite.jsx : id=eq.${LIGNE_VENDU_DIRECT}`).
- `scripts/audit-ebay-vendu-direct.cjs` V5/V6 suivent le nouveau chemin (demande au serveur, jamais lue par le navigateur).

## Geste de Julien

Aucun (pas de migration à appliquer).
