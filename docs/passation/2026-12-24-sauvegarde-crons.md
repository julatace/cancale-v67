# 24 déc. 2026 — La sauvegarde et les tâches planifiées (propositions 35 et 36)

Accord de Julien : « balance les 50 ». Tout ce qui suit est **mesuré en lecture seule** le 24 déc. vers 09:40 UTC :
API GitHub Actions (passages, jobs, journaux publics, artefacts) et, dans la base, `cron.job`,
`cron.job_run_details`, `net._http_response`, `storage.objects` (comptes seulement, aucun contenu, aucun
identifiant de vendeur). **Rien n'a été écrit en base, aucune migration appliquée, aucun réglage Vercel ni
Supabase touché.**

Fichiers de ce lot :
- `supabase/migrations/077-sauvegarde-cron.sql` — **PAS APPLIQUÉE** (Julien la colle lui-même) ;
- `scripts/audit-cron-sauvegarde.cjs` — vert ; `--prouve` : 8 mutations, toutes rouges.

---

## 1. En une phrase

- **La sauvegarde tourne, chaque jour.** L'export par vendeur (job `export-serveur`) a réussi **tous les jours
  du 5 au 24 déc.** (11 vendeurs sur 11, 0 échec) ; la copie complète chiffrée (`pg_dump`) ne tourne que
  **depuis le 20 déc. au soir** (avant, 58 passages ratés : secrets GitHub absents). **Mais l'heure n'est pas
  tenue** : prévue à 02:23 UTC, elle part entre 08:00 et 11:00 UTC.
- **GitHub ne tient ni les heures ni les cadences** : 6 à 7 h de retard sur les tâches d'une fois par jour,
  **81 % des passages sautés** sur la tâche horaire, 23 % sur celle des 6 h.
- **pg_cron (061) tient tout** : 3 290 appels sur 7 jours, **0 manqué, 0 échec, retard max 2,6 s**, réponses
  HTTP 200.
- **Proposition** : la seule tâche importante encore sur GitHub et qui peut aller dans la base est l'export du
  jour ⇒ migration **077** (`vrm-sauvegarde`, 01:29 et 02:29 UTC). La route existe en production (vérifié).

---

## 2. La sauvegarde

Il y en a **deux**, dans le même workflow `.github/workflows/sauvegarde.yml` (prévu `23 2 * * *` et
`23 3 * * *`, la seconde est une reprise) :

| | quoi | où c'est rangé | combien de temps |
|---|---|---|---|
| **export-serveur** | GitHub appelle `https://vrm.center/api/ship-reminders?moment=sauvegarde` ; la route copie les lignes `app_data` de chaque vendeur (sans les captures lourdes ni les PDF) et ses comptes Vinted **sans jeton**, chiffrées AES-256-GCM (`api/_lib/sauvegarde-quotidienne.js`) | seau Supabase Storage **privé** `sauvegardes`, un dossier par jour (heure de Paris), un `.vrms` par vendeur + un manifeste | 14 jours (+ le jour en cours) |
| **sauvegarde** (pg_dump) | copie complète du schéma `public` (structure + données) par `pg_dump`, chiffrée gpg AES-256 avec `SAUVEGARDE_PHRASE` (`scripts/sauvegarde/sauvegarder.sh`) | **artefact GitHub** `vrm-sauvegarde-AAAA-MM-JJTHHMMZ` du run (≈ 38 Mo) | 30 jours |
| **essai-restauration** | le dimanche (et à chaque lancement à la main) : la copie du jour restaurée dans un Postgres **jetable** de la machine GitHub, comptée famille par famille | — | — |

### 2.1 Ce qui a vraiment tourné (API GitHub, 67 passages du 7 nov. au 24 déc.)

- **Un passage planifié chaque jour sauf un** : 47 jours sur 48 ont au moins un passage (le **2 déc.** n'en a aucun).
- **58 échecs, 9 réussites.** Les 58 échecs ont **tous** la même cause : l'étape « Vérifier que les deux secrets
  sont posés » (`SUPABASE_DB_URL`, `SAUVEGARDE_PHRASE` absents) — du 7 nov. au 20 déc. 09:31 UTC.
  Les secrets ont été posés le 20 déc. : deux lancements à la main à 22:55 et 22:56 UTC, essai de restauration
  compris, **réussis** (« 114 comptes (tables et familles d'id) relus, tous dans la fourchette avant/après la
  copie »). Depuis, les 7 passages planifiés (21 → 24 déc.) sont verts.
- **export-serveur : vert à chaque passage lu du 5 au 24 déc.** (31 passages). Chaque jour : un passage dit
  `"copies":10` (jusqu'au 11 déc.) puis `"copies":11` (11 vendeurs sur 11, `"echecs":0`, `"complet":true`), le
  second dit `"copies":0` (tout était fait : le manifeste empêche de refaire). La purge du journal (060)
  passe au même appel (`"journal":{"fait":true}`).
- **Seau `sauvegardes`** (lu dans `storage.objects`) : **privé**, 15 dossiers du 10 au 24 déc., chacun avec
  son manifeste, 11 à 12 fichiers, 6,2 → 8,2 Mo.
- **Artefacts pg_dump** : 9 copies présentes (20 → 24 déc.), aucune expirée ; la plus ancienne expire le 19 janv.
- **L'heure** : prévue 02:23 / 03:23 UTC, la sauvegarde part **6 h 30 (médiane) à 7 h 30 après**, vers
  08:00–11:00 UTC. Une panne de la base le matin tombe donc avant la copie du jour ; la dernière copie sûre
  a alors 22 à 26 h.
- ⚠️ L'essai de restauration du **dimanche** n'a jamais tourné sur un passage **planifié** (le dimanche 20 déc.
  à 08:17 et 09:31 : secrets pas encore posés). Le premier sera le **27 déc.** (vers 09:00–10:00 UTC).

### 2.2 Essai de restauration sur un projet Supabase de TEST — marche à suivre

> Le dimanche, GitHub restaure déjà dans un Postgres **nu** (pas Supabase). Cet essai-ci prouve en plus que la
> copie remonte dans un **vrai Supabase** (rôles, schéma `auth`, extensions de Supabase). Personne d'autre
> que Julien ne peut créer le projet de test, et **la production n'est jamais une cible**.

**Ce qu'il faut savoir avant**
- La copie contient les **vraies données des vendeurs** : le projet de test reste privé, on n'en donne
  aucune clé à personne, on ne branche **ni vrm.center ni l'extension** dessus, et on le **supprime** après.
- La copie n'a que le schéma `public` : ni `auth.users` (personne ne pourra s'y connecter : normal, on
  vérifie par SQL), ni `cron` (aucune tâche pg_cron n'appellera vrm.center depuis le test), ni le Vault.

**Étape 1 — Julien crée le projet de test (2 min, gratuit)**
1. supabase.com → **New project** → nom `vrm-essai-restauration`, même région que la production
   (eu-west-1), offre **Free**, un mot de passe de base neuf (gardé hors du chat).
2. Vérifier que la version de Postgres est la même que la production (**17**) : Settings → Infrastructure.
3. Connect → **Session pooler** → copier l'URL (port 5432). C'est `CIBLE_TEST` ci-dessous.

**Étape 2 — reprendre la copie**
1. GitHub → Actions → « Sauvegarde quotidienne de la base » → le dernier run vert → **Artifacts** →
   télécharger `vrm-sauvegarde-…` (un zip qui contient le `.tar.gpg`).
2. Sur un ordinateur avec `gpg` et les outils PostgreSQL **17** (ou une session Claude, la phrase tapée dans
   le terminal, **jamais dans le chat**) :
   ```bash
   unzip vrm-sauvegarde-*.zip
   gpg --decrypt vrm-sauvegarde-*.tar.gpg > copie.tar     # demande SAUVEGARDE_PHRASE
   tar -xf copie.tar && cd vrm-sauvegarde-*/
   grep sha256_dump fiche.txt; sha256sum public.dump        # les deux empreintes doivent être égales
   ```

**Étape 3 — trois garde-fous AVANT d'écrire quoi que ce soit**
```bash
export DEPOT="$HOME/cancale-v67"   # le dépôt cloné (pour scripts/sauvegarde/)
export CIBLE_TEST='postgresql://postgres.<REF_DU_TEST>:<mot de passe>@aws-…pooler.supabase.com:5432/postgres'
# a) la cible n'est PAS la production : la référence du projet de production (celle de SUPABASE_URL sur
#    Vercel) ne doit PAS apparaître dans l'URL
echo "$CIBLE_TEST" | grep -q '<REF_DE_LA_PRODUCTION>' && echo 'STOP : c’est la production'
# b) la cible est un projet NEUF : aucune table dans public
psql "$CIBLE_TEST" -X -Atc "select count(*) from pg_class where relnamespace='public'::regnamespace and relkind='r'"   # doit dire 0
# c) même version majeure
psql "$CIBLE_TEST" -X -Atc 'show server_version_num' | cut -c1-2; grep serveur_majeur fiche.txt
```
Si a) dit STOP, ou si b) ne dit pas 0 : **on s'arrête**.

**Étape 4 — restaurer**
⚠️ Ne PAS passer `scripts/sauvegarde/stub-supabase.sql` en entier sur Supabase : il **remplace**
`auth.uid()` et compagnie (utile dans un Postgres nu, faux dans Supabase). Il ne faut que les fonctions
du schéma `sauvegarde` appelées par 5 déclencheurs de `public` :
```bash
# le schéma « sauvegarde » et ses fonctions vides, SEULEMENT (lignes « create schema … sauvegarde » et
# « create or replace function sauvegarde.… » de stub-supabase.sql)
grep -E '^(create schema if not exists sauvegarde|create or replace function sauvegarde\.|  \$\$ begin return)' \
  "$DEPOT"/scripts/sauvegarde/stub-supabase.sql > stub-sauvegarde.sql       # relire le fichier avant de le passer
psql "$CIBLE_TEST" -X -v ON_ERROR_STOP=1 -f stub-sauvegarde.sql
# la table des matières sans « CREATE SCHEMA public » (Supabase l'a déjà)
pg_restore --list public.dump | grep -v -E '^[0-9]+; [0-9]+ [0-9]+ SCHEMA - public ' > liste.txt
pg_restore --dbname="$CIBLE_TEST" --no-owner --no-acl --exit-on-error --use-list=liste.txt \
  --section=pre-data --section=data public.dump
# les propriétaires cités par les tables (la clé étrangère abonnements → auth.users)
psql "$CIBLE_TEST" -X -v ON_ERROR_STOP=1 -f "$DEPOT"/scripts/sauvegarde/proprietaires.sql
pg_restore --dbname="$CIBLE_TEST" --no-owner --no-acl --exit-on-error --use-list=liste.txt \
  --section=post-data public.dump
```
Si `proprietaires.sql` est refusé (une colonne obligatoire de `auth.users` sur Supabase), le noter : c'est
une trouvaille de l'essai (pour une vraie restauration, les comptes viendraient de la sauvegarde de Supabase).

**Étape 5 — compter, comparer (la même règle que l'essai du dimanche)**
```bash
psql "$CIBLE_TEST" -X -q -f "$DEPOT"/scripts/sauvegarde/compter.sql | sed '/^$/d' | sort > restaure.txt
awk -F'|' 'FILENAME==ARGV[1]{k=$1"|"$2;av[k]=$3;c[k]=1;next} FILENAME==ARGV[2]{k=$1"|"$2;ap[k]=$3;c[k]=1;next}
  {k=$1"|"$2;re[k]=$3;c[k]=1} END{for(k in c){a=av[k]+0;b=ap[k]+0;r=re[k]+0;lo=a<b?a:b;hi=a<b?b:a;if(r<lo||r>hi)print "HORS FOURCHETTE",k}}' \
  comptes-avant.txt comptes-apres.txt restaure.txt
```
Rien d'affiché = **réussi** (chaque table et chaque famille d'id entre le compte d'avant et celui d'après la
copie). Vérifier aussi à l'œil : `select count(*) from public.app_data where id = 'main'` > 0, les
politiques RLS présentes (`select count(*) from pg_policies where schemaname='public'`), les déclencheurs
(`select count(*) from pg_trigger t join pg_class c on c.oid=t.tgrelid where c.relnamespace='public'::regnamespace and not t.tgisinternal`).

**Étape 6 — l'export par vendeur (facultatif)** : un `.vrms` du seau `sauvegardes` se relit avec
`scripts/sauvegarde/restaurer-export.mjs --liste` (rien n'est écrit) ; ce script **refuse** toute cible qui
n'est pas sur l'ordinateur ou qui contient « supabase » : il se rejoue dans un Postgres local, pas dans le
projet de test (pas-à-pas : `docs/passation/2026-11-12-guide-fiabilite-julien.md`).

**Étape 7 — effacer** : `rm -rf vrm-sauvegarde-* copie.tar *.zip`, puis Supabase → le projet de test →
Settings → General → **Delete project**.

À écrire dans ce fichier après l'essai : date, copie utilisée, durée, résultat de l'étape 5, ce qui a coincé.

---

## 3. Les tâches planifiées

### 3.1 GitHub (7 jours : 17 déc. 09:40 → 24 déc. 09:40 UTC, passages `schedule` seulement)

Retard = heure réelle du passage − heure prévue (chaque passage rattaché au plus ancien créneau libre
avant lui). « Manquants » : créneaux de plus de 12 h sans passage.

| workflow | cron (UTC) | prévus | passages | manquants | retard médian | retard max |
|---|---|---|---|---|---|---|
| sauvegarde | `23 2` ; `23 3` | 12 | 14 | 0 | **6,5 h** | 7,5 h |
| surveillance | `17 * * * *` (chaque heure) | 156 | **30** | **≈ 126 (81 %)** | — | trou de **10,6 h** |
| disponibilite | `17 */6 * * *` | 26 | **20** | **≈ 6 (23 %)** | 3,5 h (au créneau précédent) | trou de 13,5 h |
| controle-prod-quotidien | `10 5` ; `10 6` | 12 | 14 | 0 | 7,0 h | 8,7 h |
| controle-nuit-iphone | `37 1` | 6 | 7 | 0 | 6,2 h | 6,3 h |
| cache-facturx | `17 4 * * 1` | 1 | 1 | 0 | 7,6 h | 7,6 h |
| alertes-ebay (garde) | `41 12` | 7 | 7 | 0 | 5,3 h | 8,6 h |
| colis-frais (garde) | `6 12` | 7 | 7 | 0 | 5,8 h | 8,9 h |
| ebay-automatismes (garde) | `23 13` | 7 | 7 | 0 | 5,1 h | 8,4 h |
| ebay-veille-rapide (garde) | `8 13` | 7 | 7 | 0 | 5,2 h | 8,5 h |
| notifs-groupees (garde) | `4 12` | 7 | 7 | 0 | 5,8 h | 8,9 h |
| relances-matin (garde) | `37 5` | 6 | 7 | 0 | 7,0 h | 7,9 h |
| relances-soir (garde) | `37 18` | 7 | 7 | 0 | 3,8 h | 6,4 h |
| resume-soir-heure (garde) | `13 19` | 7 | 7 | 0 | 3,6 h | 6,1 h |
| reveil-notifs (garde) | `37 7` | 6 | 7 | 0 | 7,5 h | 9,5 h |
| sondes-statut (garde) | `3 11` | 7 | 7 | 0 | 6,0 h | 9,0 h |

Lecture : GitHub lance **un** passage par jour et par workflow, avec **3,5 à 9,5 h** de retard ; dès qu'on
demande plus d'un passage par jour, il en saute (surveillance : 1 à 5 passages par jour au lieu de 24).
Les « gardes » (les 10 workflows passés à pg_cron le 12 déc.) arrivent si tard qu'ils tombent presque
toujours hors de la fenêtre de leur route (relances du matin vers 12:30 UTC ⇒ `saute: hors-fenetre`) : ils
ne font rien, ce qui est voulu (un appel en double ne refait rien).

### 3.2 pg_cron (migration 061, appliquée) — même fenêtre

`cron.job` : 12 tâches ; `vrm-factures` **inactive** (désactivée le 18 déc., ne jamais la replanifier).

| tâche | prévus en 7 j | passages | échecs | retard max |
|---|---|---|---|---|
| vrm-sondes (10 min) | 1 008 | 1 008 | 0 | 1,0 s |
| vrm-groupe (15 min) | 672 | 672 | 0 | 0,5 s |
| vrm-ebayveille | 504 | 504 | 0 | 0,3 s |
| vrm-colis | 476 | 476 | 0 | 2,6 s |
| vrm-alertes | 168 | 168 | 0 | 0,2 s |
| vrm-ebayauto | 168 | 168 | 0 | 1,0 s |
| vrm-reveil | 126 | 126 | 0 | 0,2 s |
| vrm-relances-matin | 70 | 70 | 0 | 0,1 s |
| vrm-relances-soir | 56 | 56 | 0 | 0,2 s |
| vrm-soir-heure | 42 | 42 | 0 | 0,3 s |
| vrm-purge-historique-cron | 7 | 7 | 0 | 0,1 s |

« succeeded » dans `cron.job_run_details` veut seulement dire que la requête est partie ; la réponse se lit
dans `net._http_response` (gardée 6 h) : **130 réponses de 03:37 à 09:36 UTC, toutes HTTP 200**, aucun
délai dépassé.

### 3.3 Qu'est-ce qui reste sur GitHub, et peut-il aller dans la base ?

| tâche | va dans pg_cron ? | pourquoi |
|---|---|---|
| **export du jour** (`?moment=sauvegarde`, job `export-serveur`) | **OUI ⇒ 077** | un simple appel HTTPS à vrm.center, comme les 11 de la 061 ; c'est la seule tâche importante dont l'heure compte encore |
| copie chiffrée `pg_dump` + essai du dimanche | non | il faut `pg_dump`, `gpg`, Docker : une machine. Son retard compte peu : l'export du jour couvre la nuit |
| surveillance (issue « vrm.center ne répond pas ») | non | elle ouvre une issue GitHub, et une base ne peut pas surveiller le site qui l'héberge ; les sondes de /statut tournent déjà dans la base (`vrm-sondes`) ; la surveillance à la minute reste UptimeRobot (guide du 12 nov.) |
| disponibilite, contrôle quotidien, contrôle de nuit iPhone | non | Node / Chromium / WebKit sur une machine ; ce sont des contrôles, pas du service |
| cache-facturx | non | CI |
| `ebayprevues` (migration **075**, branche `claude/ebay-port-24dec`) | ⚠️ **pas encore** | voir 3.5 |

### 3.4 La migration 077 (proposée, NON appliquée)

`supabase/migrations/077-sauvegarde-cron.sql`, au format de la 075 :
- arrêt dit si `vrm_cron.appeler` n'existe pas (061 absente) ;
- idempotente : retire puis replanifie **la seule** tâche `vrm-sauvegarde` ;
- `cron.schedule('vrm-sauvegarde', '29 1,2 * * *', … vrm_cron.appeler('/api/ship-reminders?moment=sauvegarde', 300000))`
  — 02:29 et 03:29 à Paris en hiver : le jour de Paris a changé (le manifeste est rangé par jour de Paris),
  loin des passages des vendeurs ; la minute 29 n'est prise ni par la 061 ni par la 075 (`2-59/5`).
- aucun secret (la clé est lue dans le Vault au moment de l'appel par la fonction de la 061), aucune table,
  aucun droit, aucune écriture.

**La route existe en production — vérifié** :
1. `api/ship-reminders.js` de `main` (8ea1d7d, auto-déployé) : `if (moment === 'sauvegarde')`, placé **après**
   le contrôle de la clé (`cronAutorise` accepte la clé de pg_cron par son empreinte `CRON_SECRET_PG_SHA256`)
   et **avant** le passage du matin ;
2. la réponse de **production** du 24 déc. à 08:57 UTC (journal public du run 51550334759) porte `jour`,
   `copies`, `vendeurs`, `journal` — des clés que seul ce chemin rend.

Le chemin passe le filtre de `vrm_cron.appeler` (`^/api/ship-reminders\?[a-z0-9=&]+$`).

**Pas de double copie** : la route ne refait que les vendeurs absents du manifeste du jour (mesuré : le second
passage rend chaque jour `copies: 0`). GitHub reste en garde : il passera vers 09:00 UTC et ne copiera rien.
Seul cas théorique : un passage GitHub **exactement** en même temps que celui de la base (la route
`sauvegarde` n'a pas de bail) — mesuré, aucun passage GitHub entre 01:00 et 07:59 UTC depuis le 5 déc. ; et
au pire le dernier manifeste écrit oublie des vendeurs déjà copiés, que la reprise suivante recopie.

**Geste de Julien** : Supabase → SQL Editor → coller `077-sauvegarde-cron.sql` → Run. Le lendemain matin,
les requêtes « VÉRIFIER » de l'en-tête. Annuler : `select cron.unschedule('vrm-sauvegarde');`.
⚠️ Rejouer la 061 retire cette tâche (et `vrm-ebayprevues`) : recoller la 077 (et la 075) ensuite.

### 3.5 ⚠️ La 075 ne doit PAS être appliquée avant que sa route soit en production

La 075 (`vrm-ebayprevues`, toutes les 5 min) appelle `?moment=ebayprevues`. Ce chemin n'existe que sur la
branche `claude/ebay-port-24dec` : **il n'est pas dans `main`, donc pas en production** (vérifié le 24 déc.).
Appliquée aujourd'hui, la route ne reconnaîtrait pas ce `moment` et lancerait le **passage du MATIN**
(rappels à tous les vendeurs) toutes les 5 minutes — le bail par `moment` n'empêche que deux passages
simultanés. Ordre sûr : fusionner la branche, attendre le déploiement, vérifier
(`git show origin/main:api/ship-reminders.js | grep "moment === 'ebayprevues'"`), puis seulement appliquer
la 075. `node scripts/audit-cron-sauvegarde.cjs` le dit : avec la 075 dans `supabase/migrations/` et la
route d'aujourd'hui, il est **rouge** (« moment « ebayprevues » inconnu de api/ship-reminders.js ⇒ passage
du MATIN à chaque tâche ») — essayé.

### 3.6 Le contrôle

`node scripts/audit-cron-sauvegarde.cjs` :
- **A** — pour **toute** migration de `supabase/migrations/`, chaque `vrm_cron.appeler('/api/ship-reminders?…')`
  a un `moment` que la route connaît (`moment === '…'`, commentaires retirés), ou bien aucun `moment` et
  `relance=1` (le seul passage du matin voulu) ; délai entre 5 et 300 s ;
- **B** — la 077 : une seule tâche `vrm-sauvegarde`, ce chemin, ces heures, l'arrêt sans la 061,
  l'idempotence, aucune écriture, aucun secret.

Il ne lit que le dépôt : pour la production, la vérification de la route se fait sur `main` (déployé).
`--prouve` : 8 mutations (077 absente, moment mal écrit, route sans le chemin, chemin sans moment, heure
changée, garde retirée, délai 900 s, `delete` glissé) ⇒ toutes rouges.

---

## 4. Ce qui reste à décider (Julien)

1. Appliquer la **077** (2 min, SQL Editor).
2. Faire l'essai de restauration sur un projet de test (§2.2), une fois ; puis le noter ici.
3. Ne pas appliquer la **075** avant que `ebayprevues` soit en production (§3.5).
4. (Facultatif) Retirer le `schedule` des 10 workflows « garde » : ils ne font rien (hors fenêtre) et coûteraient
   des minutes d'Actions si le dépôt redevenait privé. À ne faire qu'après quelques semaines de pg_cron sans
   accroc ; `scripts/audit-crons-supabase.cjs` vérifie aujourd'hui que chaque route garde un appelant GitHub.
