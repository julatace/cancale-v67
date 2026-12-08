# 7 déc. 2026 — Administration, lot 3 : « tout ce qui se passe »

Julien, mot pour mot : « je devrais avoir un tableau de bord pour le compte administrateur sur tout ce
qui se passe dans l'application, avec toutes les statistiques des utilisateurs. Je veux absolument tout. »

## Ce qui existait déjà (et reste)
Réglages → catégorie Propriétaire → **Administration** (`TableauProprietaire`, entrée rendue seulement si
`useEstProprietaire()`), trois lectures serveur derrière la MÊME porte (`proprietaireInstallation` :
`VRM_OWNER_UID`, sinon `vrm_reglages.proprietaire`, jeton vérifié AVANT par `vendeurExige`, 403 sinon) :
- `mode=pilotage` (api/_lib/pilotage.js) : inscrits, actifs 7/30 j, essais, abonnés par plan, revenus
  (Stripe ou « au moins » d'après la base), passages/départs, impayés, incidents ouverts, plantages,
  usage de la base, satisfaction, courbes 90 j ;
- `quoi=admin` (lot 1-2, api/_lib/admin-comptes.js) : la liste nominative des comptes, e-mails par jour,
  passages planifiés, parrainage, taille de base, trafic de l'accueil, gestes, écrans.

## Ce que ce lot ajoute
1. **Résumé des utilisateurs et de l'extension** (`src/admin/resumeComptes.js`, pur, tiré de la liste du
   lot 1 — aucune nouvelle lecture ; le propriétaire exclu) : total, nouveaux jour/7/30, actifs
   jour/7/30 (connexion, visite ou signe de l'extension), rétention 7/30 j, sans extension, sans compte
   relié, jamais connectés ; comptes reliés par site ; versions installées, en retard sur la version
   servie (`/extension-version.json`), vues 24 h, dernière synchro.
2. **Recherche et tri** de la liste (e-mail ou pseudo, sans accents ; récents / activité / comptes reliés),
   30 cartes puis « Voir N de plus » ; chaque carte (la fiche, lecture seule) dit sa dernière activité et
   son nombre de comptes reliés.
3. **`quoi=tableau`** (`api/_lib/admin-tableau.js`, écran `src/composants/AdminActivite.jsx` chargé par
   `React.lazy` : son propre morceau, rien au démarrage) — que des agrégats :
   - transactions Vinted 30 j par jour de leur dernier état : ventes et achats (finalisées / en cours /
     annulées, `classifyOrderStatus`), argent des finalisées en euros (autre devise écartée et comptée),
     vendeurs qui vendent, conversations écartées ; annonces Vinted en ligne (`harvest_*_enligne`) ;
     dernière lecture eBay / Leboncoin / Vestiaire ;
   - garde de l'extension 7 j (carnet `ev` des lignes `actions_compte_*`) : captchas, 403, 429, pauses,
     prudence ; comptes en vérification maintenant ;
   - composants des sondes (`statut_sondes`) et incidents 30 j ;
   - comptes supprimés (`vrm_suppression_*`, journal anonyme), signalements (non traités), demandes d'aide ;
   - communauté : profils, conversations, messages, groupes, signalements (des nombres) ;
   - quotas : fonctions 12/12 (liste vérifiée égale au dossier `api/` par le test) ; egress et erreurs
     serveur « — » (Supabase / Vercel ne les donnent pas à VRM).
   Mémoire de 3 minutes dans la fonction (derrière la porte), « Relire » passe `frais=1`.

## Mesuré sur la vraie base (lecture seule, 7 déc.)
`harvest_{uid}_txn_{n}` : meta = status, status_title, status_updated_at, item_id ; le sens et le prix
sont dans `data.payload.transaction.user_side` / `.offer.price {amount, currency_code}` (1 482 lignes,
toutes de cette forme, toutes en EUR) — projetés en scalaires par PostgREST, **aucune migration**.
30 ventes finalisées sur 30 j (1 778,70 € de prix de vente). `actions_compte_*.data.ev` = `[{t,s}]`.

## Preuves
- `scripts/tests/admin-tableau.test.mjs` (vraie route, faux Supabase) : non-propriétaire ⇒ 403 et rien lu
  (même après une lecture du propriétaire en mémoire) ; aucune adresse, aucun uuid de vendeur, aucun
  n° de compte Vinted, aucun titre ; aucune colonne `data`/`*` lue ; pas su ⇒ null ; mémoire et `frais`.
  Mutations : porte retirée ⇒ 2 rouges ; liste des vendeurs ajoutée à la réponse ⇒ rouge ; `select=…,data` ⇒ rouge.
- `scripts/tests/admin-resume.test.mjs` (règles du résumé).
- `scripts/bancs/tableau-proprietaire.cjs` L1–L7 (390/1512, clair/sombre), captures `adm3-*`.

## Remarque sécurité (pas corrigée ici)
La colonne `meta` de la ligne `ebay_tokens` porte une copie du `refresh_token` eBay (vu en lisant les
formes). La ligne est sous RLS (son propriétaire), mais un secret ne devrait pas être dupliqué dans
`meta` : à regarder dans le déclencheur de `meta` (migration 004) ou dans l'écriture de `ebay_tokens`.
