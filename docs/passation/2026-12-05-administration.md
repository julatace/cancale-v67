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

## Lot 2 — le trafic et l'usage, anonymes (5 déc., sans migration)

Décision du coordinateur : réutiliser `mode=mesures` (clés FERMÉES) + `mode=visite` sans session,
lecture dans l'Administration, ligne de confidentialité, aucune migration.

- **Accueil et Tarifs** (`src/accueil/visite.js`, chargé à part : le fichier d'entrée ne grossit pas) :
  une vue par chargement, « Essayer » et « Se connecter » au toucher. Corps `{ e, p, d }` aux valeurs
  des listes de `src/visitesAccueil.js` ; la provenance est le NOM d'un site connu (moteur, réseau,
  plateforme), sinon « autre », « direct » sans provenance ; venu du site lui-même ⇒ la vue n'est pas
  recomptée. Ni cookie, ni stockage, ni identifiant (`credentials: 'omit'`).
- **Serveur** (`api/_lib/visites-accueil.js`, `POST /api/compte?mode=visite`) : repasse par la même
  règle (hors liste ⇒ 400, rien rangé), anti-abus EN MÉMOIRE (300/min, rien écrit), un compte de
  plus dans `visites_jour_AAAA-MM-JJ` du PROPRIÉTAIRE (comparer-échanger sur `rev`, lecture ratée ⇒ 503).
  Aucune IP, aucun en-tête n'est lu ni rangé.
- **Gestes** : `BOUTONS` (18 valeurs de `data-geste`, `src/mesuresTerrain.js`) comptés au clic par
  `src/mesuresCollecte.js` dans le lot des mesures (`b`), plafonnés (50 par clé, 200 par lot), une clé
  inconnue est jetée ; additionnés dans l'agrégat du jour.
- **Administration** : section « Usage » — accueil sur 14 jours (vues, essayer, connexion, inscrits par
  date de création des comptes), conversion inscrits/vues, provenances, boutons les plus touchés,
  écrans les plus ouverts (médiane du premier affichage). « Pas su » ⇒ « — » et sa raison.
- **Textes** : `cookies.html` (nouveau paragraphe), `confidentialite.html` (une ligne du tableau),
  pied de l'accueil « Audience comptée sans cookie ni identifiant. » en 5 langues ; « Quoi de neuf »
  `admin-usage` (propriétaire).

Preuves : `node scripts/audit-visites-accueil.cjs` (V1–V5, dont `node --test scripts/tests/admin-usage.test.mjs`)
rouge sur origin/main (modules absents) et par mutation (provenance non fermée, serveur sans
normalisation, porte ouverte, adresse envoyée, écriture dans le stockage, clé de geste libre ⇒ rouge) ;
banc `accueil` (le trafic n'envoie que trois mots des listes ; une vue par chargement ; mutation
« adresse en plus » ⇒ rouge) ; banc `tableau-proprietaire` A7–A8 à 390/1512, clair/sombre, captures regardées.
Rouges déjà présents sur origin/main, pas de ce lot : `accueil` « fichier d'entrée ≤ 26 Ko » (35,7 → 35,9 Ko)
et « le film est une fonction pure du temps » ; `audit-coherence` (historique court du conteneur).

**Correctif CI (#1771, « Audits part 3/3 »)** : `audit-controle-prod-quotidien` S3 voyait UNE écriture bloquée — le
contrôle de prod ouvre l'accueil dans un navigateur piloté, et la vue y partait. Cause racine : un robot était
compté comme visiteur. Désormais `navigator.webdriver` ⇒ rien n'est envoyé, aucun écouteur posé
(`audit-visites-accueil` V6, mutation ⇒ rouge) ; le banc `accueil` joue un vrai visiteur (webdriver faux).
Le contrôle de prod n'est pas affaibli : il bloque toujours toute écriture.
