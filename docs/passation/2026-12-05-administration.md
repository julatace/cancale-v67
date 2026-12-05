# 5 déc. 2026 · Administration (demande de Julien) — lot 1 : les comptes et la santé

Julien : « sur mon compte administrateur je veux vraiment énormément d'informations, comme un vrai SaaS,
pour savoir le trafic, comment ça se comporte, comment tout fonctionne ».

## Ce qui existait déjà (repris, pas refait)
- `/api/compte?mode=pilotage` (`api/_lib/pilotage.js`) et l'écran « Ton entreprise »
  (`src/composants/TableauProprietaire.jsx`, Réglages, entrée visible du seul propriétaire) : inscrits,
  actifs, essais, abonnés, revenus (Stripe), départs, conversion, incidents, plantages, usage par vendeur
  anonymisé, satisfaction, courbes 90 jours.
- Les mesures de terrain par écran (`src/mesuresTerrain.js`) : temps du premier écran utile, interaction
  la plus lente, décalage, morceaux non chargés — agrégats anonymes. (Le lot 2 s'appuiera dessus.)

## Lot 1 (livré)
- **Route** `/api/compte?mode=pilotage&quoi=admin` (`api/_lib/admin-comptes.js`), même porte serveur
  que le tableau : jeton vérifié, propriétaire de l'installation (`VRM_OWNER_UID`, sinon
  `vrm_reglages.proprietaire`), 403 sinon sans rien lire avec la clé de service ; `Cache-Control: no-store`.
- **Liste des comptes** : e-mail, inscription, dernière connexion, adresse confirmée, comptes Vinted /
  Leboncoin / eBay / Vestiaire reliés, version d'extension vue (lignes `presence_*`), dernière visite
  (`vrm_vu`), parrainage (filleuls, parrainé), taille de ses données (RPC `vrm_usage_vendeurs`, 041).
- **Santé** : e-mails des 14 derniers jours (reçus, rangés, à vérifier, erreurs, mis de côté), passages
  planifiés (curseurs et baux du cron), parrainage en totaux, taille de la base.
- **Écran** : « Ton entreprise » devient « Administration » (5 langues) ; la liste en cartes (390 px :
  une colonne ; ordinateur : grille), le tableau des e-mails défile dans sa carte.
- ⚠️ **Règle changée, décision de Julien** : la liste porte l'E-MAIL des comptes (avant : « jamais une
  adresse »). Elle ne va que vers lui (porte serveur), n'est rangée nulle part, et ne contient aucun
  contenu de vendeur (ni annonce, ni vente, ni message). Le tableau `mode=pilotage` reste sans adresse.

## Preuves
- `scripts/tests/admin-comptes.test.mjs` (route exécutée, faux Supabase) : 403 sans aucune lecture,
  liste et santé exactes, « pas su » ⇒ `null` + raison ; mutation « porte ouverte » ⇒ rouge.
- `scripts/bancs/tableau-proprietaire.cjs` A1-A5 (390 et 1512 px, clair et sombre) : comptes, extension,
  « — » pour un site pas lu, santé, adresse longue qui ne déborde pas ; les adresses n'apparaissent QUE
  dans la liste des comptes ; un vendeur ne voit pas l'entrée.

## À venir
- Lot 2 : usage anonyme (`vrm_mesures` : jour, écran ou bouton, compte ; ni uid, ni IP, ni texte) par une
  fonction existante, et l'accueil public (pages vues, provenance par domaine, « Essayer », conversion).
- Lot 3 : graphiques (courbes, entonnoir).
