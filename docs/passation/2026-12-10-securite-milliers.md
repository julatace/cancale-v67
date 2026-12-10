# Sécurité avant des milliers de vendeurs — revue défensive du 10 décembre 2026

Lot `securite-milliers`, branche `claude/securite-milliers` (depuis `origin/main` `e712bd45`).
Demande : avant d'ouvrir VRM à des milliers de vendeurs, relire le cloisonnement, l'authentification,
le serveur, le client et l'extension, le RGPD ; corriger ce qui est sûr, écrire les migrations sans
les appliquer. Le dépôt est PUBLIC : ce document décrit les faiblesses en termes généraux.

Méthode : lecture des politiques et fonctions de la VRAIE base (outil Supabase, lecture seule :
`pg_policies`, `pg_proc`, droits, déclencheurs, schémas, compartiments, conseiller de sécurité ;
aucune valeur de jeton lue), lecture du code des routes `api/`, de `api/_lib`, du manifeste et des
insertions HTML de l'extension, de la CSP (`vercel.json`), des 24 workflows, `npm audit`, recherche
de motifs de clés dans les fichiers suivis. Les revues précédentes ont été relues pour ne pas refaire
ce qui est fermé : `2026-11-09-securite.md`, `2026-11-09-securite-2.md`, `2026-11-11-securite-revue.md`,
`2026-11-11-cloisonnement.md`, `2026-11-15-securite-base.md`, `historique-securite-base-serveur.md`.

## 1. Ce qui tient (vérifié aujourd'hui, pas supposé)

| point | preuve |
|---|---|
| RLS active sur les 44 tables de `public` ; `app_data` et `vinted_accounts` : une permissive `owner = auth.uid()` + des RESTRICTIVES (lecture, écriture, suppression, abonnement, anon fermé) | `pg_policies` (colonne `permissive`) |
| Clé primaire de `app_data` = `(owner, id)` : un vendeur ne peut ni lire, ni écraser, ni « réserver » l'identifiant d'un autre (`harvest_<id>_…`, `cmd_*`, `presence_*`, `favoris_file_*` sont des ids DANS sa boutique) | `pg_constraint` |
| Lignes partagées (preuves d'adresse, QR, liens à jeton, quarantaine) : sous le propriétaire NEUTRE, écrites et lues par la clé de service seulement ; une preuve écrite chez un vendeur ne compte jamais (055) | migration 055, `api/_lib/preuve-adresse.js` |
| 37 tables « serveur seul » (RLS sans politique) ; aucune table, fonction ou schéma lisible par `anon` hors fonctions pures ; `sauvegarde` et `vault` fermés ; compartiments `detourage` et `sauvegardes` privés | conseiller Supabase, `has_schema_privilege`, `storage.buckets` |
| 47 fonctions `SECURITY DEFINER` exécutables par un vendeur connecté : toutes à `search_path = ''`, toutes lues au 15 nov. (`2026-11-15-securite-base.md`) ; les fonctions qui prennent un `p_owner` ne sont PAS exécutables par `authenticated` | `pg_proc`, `has_function_privilege` |
| Temps réel : diffusion privée `vrm-lignes:<owner>`, abonnement limité à SON sujet | politique `realtime.messages` `vrm_lignes_recevoir` |
| Routes : session exigée et identité lue chez Supabase (`vendeurExige`), jamais un `owner` venu du navigateur ; liens publics par jeton de 192–256 bits avec débit ; webhooks signés (Stripe, eBay suppression, Discord) ; e-mails entrants par secret comparé en temps constant ; relais/photos/push limités à des hôtes fixes (pas de SSRF) | `api/_lib/session.js`, `photos.js`, `abonnement-push.js`, `relais.js`, `vinted-connect.js` |
| CSP EN VIGUEUR (plus en Report-Only) : `script-src 'self'` + CDN à chemin versionné, aucun `unsafe-inline` pour les scripts, `frame-ancestors 'none'`, HSTS 2 ans, `nosniff` | `vercel.json` |
| E-mails HTML affichés dans un cadre `sandbox` SANS `allow-scripts` ; aucun `dangerouslySetInnerHTML` sur un texte d'acheteur | `src/CadreEmail.jsx` |
| Workflows : `permissions:` posées partout, aucun `pull_request_target`, aucune interpolation `github.event.*` dans un `run:` ; écriture seulement pour 3 workflows à la main / planifiés | `.github/workflows/*.yml` |
| Secrets : aucun motif de clé privée dans les fichiers suivis ; le seul JWT est la clé `anon` (voulue) | recherche par motifs (Stripe, Supabase `sb_secret_`, AWS, Google, GitHub, Slack, Anthropic, PEM) |
| Journaux : aucun `console.*` avec adresse, sujet, jeton ou nom d'acheteur | recherche dans `api/` |
| Suppression de compte : app_data, comptes Vinted, équipe, communauté, groupes, favoris, preuves d'adresse, index de jetons, photos détourées, compte de connexion ; factures Pro gardées 10 ans (loi) | `api/_lib/effacer-compte.js`, `audit-supprimer-compte.cjs` |

## 2. Failles et faiblesses, classées

Aucune faille CRITIQUE (lecture ou écriture des données d'un AUTRE vendeur) n'a été trouvée dans le
code ni dans les politiques de la base de ce jour.

| # | gravité | quoi (termes généraux) | preuve | impact | correctif | état |
|---|---|---|---|---|---|---|
| H1 | **haute** | Un compte Vinted se relie sans preuve par l'API de la base (connu depuis le 9 nov., #5) | aucun déclencheur sur `vinted_accounts` en prod ; `vrm_vinted_relier` absente | un inscrit peut déclarer l'identifiant Vinted (public) d'un autre : essai gratuit brûlé, « déjà pris », file des favoris partagée par identifiant ; aucune donnée de la victime lue | migration **029** (prête) APRÈS l'extension ≥ 5.332 partout | **ouvert** — à appliquer avant d'ouvrir les inscriptions |
| H2 | **haute** | Le jeton de renouvellement eBay (18 mois, droits de vente) est rangé en clair et LISIBLE par le navigateur du vendeur | lignes `ebay_tokens*` (clés `refresh_token`, `access`) ; RLS `owner = auth.uid()` les sert à sa session ; l'app ne les lit jamais | une faille d'affichage, une extension tierce ou un jeton VRM volé emporte l'accès vendeur eBay | migration **058** : politique restrictive, les lignes `ebay_tokens*` n'existent plus pour les rôles du client ; le serveur (clé de service) inchangé | **corrigé dans le dépôt, PAS appliqué** ; `scripts/audit-jetons-ebay-sql.cjs` |
| H3 | **haute** | La double vérification (TOTP) n'est tenue que par l'écran, pas par la base | aucune politique ne lit `aal` ; jeton `aal1` d'un compte à facteur vérifié = accès complet par l'API | le mot de passe seul suffit à tout lire et écrire hors de l'app ; 0 facteur vérifié en prod aujourd'hui | brouillon **059** (`supabase/brouillons/`) : restrictive `aal2` si facteur vérifié ; ⛔ préalable : session de l'extension en `aal2` | **brouillon**, ne pas appliquer avant l'extension ; `scripts/audit-mfa-base-sql.cjs` |
| M1 | moyenne | `fast-xml-parser` 5.11.2 (2 avis : consommation CPU quadratique) — lit les réponses XML d'eBay | `npm audit --omit=dev` | une réponse piégée bloque une fonction | **5.12.1** épinglée | **corrigé** (`npm audit` prod : 0) |
| M2 | moyenne (RGPD) | Le journal des écritures (`sauvegarde.journal_ecritures`) n'est jamais purgé | 400 066 lignes depuis le 30 sept. ; uid, id de ligne, agent ; pas effacé à la suppression d'un compte | conservation sans fin de traces par vendeur | fonction de purge déjà écrite dans la **048** (pas appliquée) ; ajouter à la suppression d'un compte ; durée à fixer (90 j proposé) | **ouvert** (geste) |
| M3 | moyenne (RGPD) | Deux copies d'octobre de `vinted_accounts` AVEC jetons de session Vinted, et une copie de compte, dorment dans `sauvegarde` | `sauvegarde.vinted_accounts_20260930` (9), `_20261002` (9), `copie_compte_20261115` (10) | secrets périmés probablement, mais gardés sans raison | les supprimer (outil SQL : `DROP` demande une confirmation humaine) | **ouvert** (geste) |
| M4 | moyenne | Débit des liens publics à jeton et des routes coûteuses tenu en mémoire par instance | `prendreDebitPublic`, `freinFork` | contournable par la concurrence ; jetons longs (pas de devinette possible) | pare-feu Vercel (règle de débit) le jour de l'ouverture | **ouvert**, faible urgence |
| B1 | basse | Connexion par QR : le nom de l'ordinateur affiché au téléphone est écrit par l'ordinateur qui demande | `api/_lib/qr-connexion.js` (`nomAppareilPropre`) | hameçonnage « approuve ce QR » ; il faut le clic de la victime, aal2 si double vérification | afficher aussi ville/navigateur déduits côté serveur | ouvert |
| B2 | basse | `vinted-pris` dit à tout inscrit si un identifiant Vinted est relié à un compte VRM | `api/compte.js` `vintedPris` | savoir qu'un vendeur Vinted utilise VRM | répondre seulement pour un compte que la session vient de prouver | ouvert |
| B3 | basse | Extension : droit d'hôte `https://*.amazonaws.com/*` (avec `cookies`) pour un seul seau de bordereaux | manifeste 5.592.0 ; usage : `svc-shipping-labels.s3.eu-central-1.amazonaws.com` | droit plus large que nécessaire | réduire à l'hôte exact à la prochaine version d'extension (pas touché ici : versions réservées par d'autres PR) | ouvert |
| B4 | basse | Actions GitHub épinglées par étiquette (`@v4`), pas par empreinte ; scripts CDN sans `integrity` (CSP limitée au chemin versionné) | workflows ; `vercel.json` | chaîne d'approvisionnement | épingler par SHA ; SRI là où le chargeur le permet | ouvert |
| B5 | basse | `SECURITE.md` décrivait l'état de septembre (« RLS désactivé ») | le fichier | document trompeur pour un client | réécrit (§1) | **corrigé** |

## 3. Ce qui a été corrigé dans cette branche

1. **Migration 058** `supabase/migrations/058-jetons-ebay-serveur.sql` (H2) — rejouable, rien d'effacé.
   Contrôle `node scripts/audit-jetons-ebay-sql.cjs` (PostgreSQL jetable, deux vendeurs inventés) :
   **20/20 verts** ; le défaut est d'abord REPRODUIT (A lit son `refresh_token` avant la 058, sinon le
   banc s'arrête) ; migration vide ⇒ **12 rouges** ; préfixe faux ⇒ **12 rouges** ; politique
   permissive au lieu de restrictive ⇒ **17 rouges**.
2. **Brouillon 059** `supabase/brouillons/059-double-verification-cote-base.sql` (H3) et
   `node scripts/audit-mfa-base-sql.cjs` : **15/15 verts** ; défaut reproduit avant ; brouillon vide
   ⇒ **8 rouges** ; `aal1` accepté ⇒ **8 rouges** ; facteur non vérifié compté ⇒ **1 rouge**.
3. **`fast-xml-parser` 5.12.1** (M1) : `npm audit --omit=dev` 1 → 0. Audits eBay qui exécutent le
   lecteur XML relancés avec 5.12.1 : `audit-ebay-gestes` 30/30, `audit-ebay-lecture` 46/46,
   `audit-ebay-livraison` 43/43, `audit-ebay-suppression` vert, `audit-litiges` 46/46,
   `audit-questions-ebay` 22/22. (`audit-offres-auto` ne démarre pas dans un arbre de travail sans
   `node_modules` propre — `@babel/parser` cherché par chemin absolu — même échec avec 5.11.2.)
4. **`SECURITE.md`** §1 réécrit sur l'état réel.

## 4. Gestes de Julien (dans l'ordre)

1. **Avant d'ouvrir les inscriptions** : installer l'extension à jour partout, puis appliquer **029**
   (H1), puis **023** si les doublons sont tranchés.
2. Appliquer **058** (H2) : coller le fichier dans Supabase → SQL Editor. Aucun préalable. Vérifier
   avec la requête en fin de fichier.
3. **048** (purge du journal, index) puis `select sauvegarde.vrm_purger_journal(90);` une fois par mois
   (ou demander qu'un passage du cron le fasse) — M2.
4. Supprimer les trois copies d'octobre du schéma `sauvegarde` (M3) — dans l'éditeur SQL :
   `drop table sauvegarde.vinted_accounts_20260930, sauvegarde.vinted_accounts_20261002,
   sauvegarde.copie_compte_20261115;` (après avoir vérifié qu'on n'en a plus besoin).
5. Supabase → Authentication : confirmation d'e-mail obligatoire, mot de passe ≥ 10 signes, protection
   des mots de passe divulgués, limites de débit d'auth, Site URL `https://vrm.center` ; Turnstile dans
   l'ordre déjà écrit (historique sécurité, 20 oct.).
6. Rotation de clés : aucune clé n'a fuité (rien trouvé). À faire quand même avant l'ouverture : passer
   aux clés Supabase `sb_publishable_` / `sb_secret_` et retirer l'ancienne `service_role` (le code
   accepte les deux formats : `api/_lib/cle.js`) ; poser `VRM_COFFRE_CLE` et `SAUVEGARDE_CLE` distinctes
   de la clé de service (sinon tourner la clé de service rend illisibles le coffre et les sauvegardes :
   à faire AVANT la rotation).
7. Vercel → Firewall : une règle de débit sur `/api/*` (M4).
8. 059 seulement quand l'extension saura recevoir la session `aal2` de l'app (lot à ouvrir).

## 5. Ce qui n'a pas pu être vérifié

- Les réglages d'authentification Supabase (confirmation d'e-mail, longueur du mot de passe, limites) :
  pas lisibles par l'outil ; mesuré seulement que les 10 comptes ont une adresse confirmée.
- Le comportement réel de PostgREST avec la 058 (le banc reproduit RLS sur PostgreSQL 16, pas la
  passerelle Supabase).
- La revue complète de `background.js` (42 000 lignes) : seuls le manifeste, `onMessageExternal` et
  les insertions HTML des panneaux ont été relus ; les revues du 4 oct., du 9 et du 11 nov. couvrent
  le pont et l'origine.
