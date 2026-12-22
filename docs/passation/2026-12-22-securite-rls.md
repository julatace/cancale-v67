# 22 déc. 2026 — Les trois failles d'un SaaS codé avec une IA (branche `claude/securite-rls-22dec`)

Julien a envoyé une vidéo qui liste les trois failles les plus courantes des applications faites avec une IA :
**(1) la base Supabase ouverte (RLS)**, **(2) les routes serveur ouvertes**, **(3) l'abus de coût (pas de limite)**.
Chacune a été vérifiée pour VRM, de bout en bout, sur le CODE (aucun accès à la vraie base : rien lu, rien écrit en
production). Suite de `2026-12-21-securite-conformite.md` (branche `claude/securite-21dec` : les dix contrôles
« sécurité et légal », RGPD), `2026-12-18-anti-abus.md` (les freins), `2026-12-17-securite*.md`,
`2026-12-10-securite-milliers.md`. Dépôt PUBLIC : ce document reste en termes généraux.

## 1. La base (RLS) — `scripts/audit-rls-base.cjs`

**Méthode.** Les 55 migrations sont rejouées dans l'ordre, par le vrai script (`scripts/essai/appliquer-migrations.mjs`),
sur un Postgres JETABLE monté par l'audit, à la forme d'un projet Supabase neuf **avec ses droits par défaut** (Supabase
donne TOUT à `anon` et `authenticated` sur ce qui est créé dans `public` : c'est précisément ce qu'une migration oublie).
Puis le catalogue final est relu (13 contrôles B1–B13, détail en tête du script).

**Verdict : la base est fermée.**
- 80 tables dans `public`, **toutes** avec la RLS ; aucune vue, aucune vue matérialisée.
- 44 politiques : aucune permissive `using (true)` pour un client. Les `using (true)` qu'on voit dans le tableau de bord
  (`abonnement_requis` sur app_data, vinted_accounts, agent) sont **RESTRICTIVES** (elles ajoutent une condition, elles
  n'ouvrent rien) ; `vrm_jetons_ebay_serveur` (anon, authenticated) aussi — restrictive, elle cache les jetons eBay.
  Chaque politique permissive d'un client lit `auth.uid()` (ou la porte d'équipe `vrm_equipe_vendeur()`, qui la lit).
- 143 fonctions SECURITY DEFINER : toutes ont un `search_path` (vide le plus souvent). Une seule est appelable par
  `anon` (`vrm_form_page`, la page publique d'un formateur : nom, présentation, groupes montrés). Celles qu'un
  vendeur connecté peut appeler lisent `auth.uid()`, sauf cinq relues une à une qui délèguent la garde
  (`vrm_equipe_colis` → `vrm_equipe_actif`, `vrm_equipe_vendeur`, `vrm_communaute_classement`,
  `vrm_accomp_pro_apercu`, `vrm_form_page`).
- Stockage : un seau (`detourage`), privé ; sa politique lit `auth.uid()` (le dossier du vendeur).
- pg_cron : 11 tâches, chacune `select vrm_cron.appeler('/api/…')` ou la purge de son historique ; `vrm_cron` n'est
  appelable par aucun client. Aucun autre schéma (sauvegarde, cron, vault, net…) n'est utilisable par un client :
  l'exposer par erreur dans les réglages de l'API n'ouvrirait rien.
- `realtime.messages` : le canal `vrm-lignes:<uid>` de SON compte seulement.

**Ce qui restait (bas — la RLS les bloquait déjà) : migration `066-droits-restants.sql`, À APPLIQUER par Julien.**
1. `subscriptions` (table de mai 2026, plus lue par personne) gardait TOUS les droits par défaut pour `anon` et
   `authenticated`, y compris TRUNCATE, que la RLS ne filtre pas (inatteignable par l'API REST, mais rien ne doit
   pouvoir vider une table). Ne reste que la lecture de SA ligne.
2. `abonnements` : `authenticated` gardait REFERENCES et TRIGGER.
3. La séquence de `vinted_accounts` restait utilisable par `anon`.
4. `vrm_usage_ajouter`, `vrm_usage_purger` et `sauvegarde.vrm_purger_journal` (serveur seulement) : `search_path` sans
   `pg_temp` en dernier (Postgres cherche alors d'abord les tables temporaires). Précaution.
5. Pour l'avenir : une table ou une séquence créée plus tard dans `public` ne donne plus rien à `anon` par défaut.

Preuve : sur `origin/main` (arbre extrait par `git archive`, audit copié dedans) **5 rouges** (B4 subscriptions,
B5 abonnements/subscriptions, B6 trois fonctions, B10 séquence, B11 droits par défaut) ; sur la branche **18/18 vert** ;
`--prouve` **12/12 mutations rouges** (table sans RLS, `using (true)` pour anon, vue sans `security_invoker`, fonction
SECURITY DEFINER sans `search_path`, fonction ouverte à anon, seau public, 066 annulée, TRUNCATE rendu, schéma interne
ouvert, droits par défaut rendus, tâche cron qui lit tout, politique sans `auth.uid()`). La 066 passe deux fois de suite
sans rien changer la seconde (rejouable).

**Limite honnête.** L'audit juge l'état que les migrations FABRIQUENT. La vraie base a reçu des gestes à la main avant
les migrations (mai 2026 : `app_data`, `vinted_accounts`, des politiques) et peut avoir reçu d'autres choses dans le
tableau de bord : seul Julien peut le vérifier (§4).

## 2. Les routes — `scripts/audit-routes-auth.cjs`

**Méthode.** Chaque fonction de `api/` est EXÉCUTÉE (§4.10), pour chaque mot de mode que son code nomme (`mode=`,
`action=`, `moment=`, `quoi=`, `type=`…), en GET et en POST, sous trois identités : **aucun jeton**, **un JWT forgé**
(sub = A, role = service_role, fausse signature) et **le vrai jeton de A avec B partout ailleurs** (owner, uid, vendeur,
user_id, compte Vinted, e-mail, dans la requête et dans le corps). Contre une fausse base qui imite PostgREST : la clé de
service voit tout et ne filtre que ce que la route demande, le jeton de A ne voit que A, la clé publique rien, le jeton
forgé est refusé. Chaque ligne servie porte la MARQUE de son vendeur (A, B, ou P = le propriétaire). Règles :
R1 la réponse ne porte la marque de personne d'autre ; R2 aucun envoi extérieur ne la porte, et sans session aucun envoi
payant ni e-mail ne part ; R3 sans session, aucune écriture par la clé de service (hors compteurs anonymes déclarés) ;
R4 sous le jeton de A, aucune requête de la clé de service ne vise B ; R5 sans session, aucune lecture LOURDE par la clé
de service (§4.4).

**Verdict : aucune route ouverte.** 1 128 appels (12 fonctions, ~110 modes) : aucune fuite, aucun envoi, aucune
écriture anonyme, aucun accès à B sous le jeton de A. Les routes publiques ne rendent que du public : `sante`
(nombres et oui/non, mis en cache 30 s), `annonce` (le bandeau d'incident), `configuration-auth` (l'adresse et la clé
publique), `avis&vue=publics` (avis choisis ET acceptés), `formateur` (page publiée), `asset-absent` (404), eBay GET (« prêt
ou pas »), `deletion` (le défi d'eBay), `callback`/`discord`/`stripe-lien` (redirections signées). Les routes à secret
(`email-inbound`, `ship-reminders`, webhook Stripe, `direct` eBay) refusent une clé absente ou fausse ; aucune ne lit
le jeton elle-même au lieu de le faire vérifier par Supabase (les seuls décodages de jeton portent sur un jeton DÉJÀ
vérifié : identifiant de session, niveau de double vérification). `widget` : la transition « sans clé » ne sert qu'une
installation à UNE boutique (deux lignes au plus lues) — avec plusieurs vendeurs, 401.
Mutations (`--prouve`) : session qui croit le jeton, cron sans clé, e-mails entrants sans clé, widget qui prend le
premier `main` venu, plafond du jour de « Signaler » retiré, compte du jour non vérifié ⇒ chacune ROUGE.

**Limite honnête.** Le corps générique ne porte pas la forme exacte de chaque geste : beaucoup de modes s'arrêtent sur
un 400 APRÈS la vérification de session (ce que l'audit voulait juger), sans descendre dans tout le geste. Les gestes
profonds restent tenus par leurs audits dédiés (audit-securite-*, audit-routes-revue, audit-anti-abus, audit-export-rgpd…).

## 3. Les coûts

| geste qui coûte ou envoie | état |
|---|---|
| IA | **aucune** : `api/ai.js` répond 410 à tout ; aucun appel à un fournisseur d'IA dans `api/` (le seul nom est la table des délais) |
| E-mails (SMTP) | toujours vers SA propre adresse (suppression, essai 3/h), ou depuis SA boîte (facture Pro 300/j), ou preuve d'adresse (5/adresse/j, 15/vendeur/j) ; aucun sans session (R2) |
| Notifications push | ses appareils ; « test » 3/min, 20/h ; gratuites (services des navigateurs) |
| Stripe | session exigée, verrou anti-double paiement ; webhook signé |
| eBay | session + abonnement ; plafonds par vendeur (`_quotaEbay`) ; aucune étiquette achetée (§2.8) |
| Transporteurs / OpenStreetMap | session, 10/min et 60/h par vendeur |
| Vinted (relais de lecture) | session, compte À LUI, réserve par compte en base |
| **« Signaler un problème »** | **était 5/h (jusqu'à 120/jour pour un compte, chacun une ligne et une notification chez Julien) ; maintenant AUSSI 10/jour** (`SIGNALEMENTS_PAR_JOUR`, compté en base ; pas su compter ⇒ rien rangé, 503). Preuve : Q1–Q3 de `audit-routes-auth` rouges sur `origin/main` (2), verts ensuite ; deux mutations rouges |
| Lectures lourdes (quota d'égress) | sans session : aucune (R5) ; connecté : ses propres données, sous RLS ou par projection |

**Ce qui reste ouvert (décision de Julien, déjà écrit le 18 déc.)** : un vendeur CONNECTÉ peut toujours écrire des
lignes très grosses dans SA `app_data` puis les relire en boucle directement par l'API Supabase (rien dans le code ne
peut freiner ça : c'est la base). Le brouillon `supabase/brouillons/062-anti-abus.sql` (plafonds de taille) n'est pas
appliqué. Et aucun frein de débit devant Vercel (pare-feu, réglage du tableau de bord). La route `photo` (proxy des
photos Vinted, session exigée) n'a pas de débit par vendeur : la bande passante de Vercel, pas Supabase — laissé tel
quel pour ne pas casser une republication de 50 articles.

## 4. Ce que Julien vérifie dans le tableau de bord Supabase (5 minutes)

1. **Advisors → Security Advisor** → « Refresh ». Attendu : AUCUNE alerte rouge « RLS Disabled in Public »,
   « Policy Exists RLS Disabled », « Security Definer View », « Function Search Path Mutable ». Une alerte « RLS Enabled No Policy » (orange, « info ») est NORMALE : ce sont les tables que seul le
   serveur lit.
2. **SQL Editor** → coller `supabase/migrations/066-droits-restants.sql` en entier → Run. Attendu : un petit tableau
   (abonnements/subscriptions : SELECT ; trois lignes « search_path … pg_temp »).
3. **Storage** : chaque seau (`detourage`, et celui des sauvegardes) doit montrer **Private** (pas de badge « Public »).
4. **Table Editor** : en haut de la liste, aucune table marquée « Unrestricted » (badge rouge).
5. **Settings → API → Exposed schemas** : seulement `public` (et `graphql_public` s'il y est). Si `sauvegarde`,
   `vrm_cron` ou un autre y figure, le retirer.
6. **Settings → Billing / Usage** : poser une alerte sur l'égress (et garder le « Spend cap » allumé) : c'est la seule
   barrière contre la relecture en boucle par un compte connecté.
7. **Database → Cron Jobs** : 11 tâches `vrm-…` qui appellent toutes `vrm_cron.appeler('/api/ship-reminders…')`, plus
   la purge de l'historique. Une tâche inconnue ⇒ la signaler à une session.

## 5. Fichiers

- `supabase/migrations/066-droits-restants.sql` (pas appliquée)
- `scripts/audit-rls-base.cjs` (B1–B13, `--prouve`)
- `scripts/audit-routes-auth.cjs` (R1–R5, Q1–Q3, `--prouve`, `--detail`, `ROUTES=compte,push`)
- `api/_lib/signalement.js` (`SIGNALEMENTS_PAR_JOUR`, phrase « 10 signalements par jour au plus »)
