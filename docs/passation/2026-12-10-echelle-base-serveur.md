# 10 déc. 2026 — Des milliers de vendeurs : la base et le serveur (lot `echelle-base-serveur`)

Julien : « Je dois pouvoir accueillir des milliers d'utilisateurs sans qu'il y ait aucun souci. »
Ce lot **prolonge sans les refaire** : `2026-12-05-echelle-{base,serveur,client}.md` (plan, index `famille`, registre
d'e-mails par adresse, sauvegarde incrémentale, crons tournants), `2026-12-07-charge-milliers.md` (banc des milliers,
`scripts/charge/banc-milliers.cjs`), `2026-12-07-couts-limites.md` (coûts à 1 000 / 3 000 / 10 000, migration 057),
`2026-12-07-serveur.md` (8 défauts serveur). Tout a été **lu** sur la vraie base et sur Vercel le 10 déc. (≈ 17 h UTC) ;
**aucune ligne écrite** (la preuve de cloisonnement s'est jouée dans une transaction annulée : 0 ligne restée, vérifié).

Ce qui est livré : la **migration 060** (purge nocturne du journal des écritures, pas appliquée) et son appel par le
serveur, l'audit `scripts/audit-journal-purge.cjs` (exécute la fonction SQL ET la vraie route), le **test de charge
k6** prêt (`scripts/charge/k6-montee.js` + `k6-preparer.mjs`, jamais lancé, la production est refusée), et ce document.

### Mise à jour du 11 déc. (fusion de `main`, PR #1937)

- **La 060 EST APPLIQUÉE en production** (10 déc. au soir, avec l'accord de Julien ; registre des migrations :
  `060_journal_purge_nuit`). Relu le 11 déc. en lecture seule : le corps de `public.vrm_purger_journal_nuit()` est
  identique à `supabase/migrations/060-journal-purge-nuit.sql`, droit d'exécution au seul `service_role` (et au
  propriétaire), index `journal_ecritures_at` présent. **Ne pas la réappliquer.** Partout plus bas où ce récit dit
  « pas appliquée / à appliquer » pour la 060, c'est l'état du 10 déc. après-midi, gardé tel quel.
- Le geste restant de ce lot : 057 (non vue dans le registre des migrations le 11 déc.) et Vercel Pro.

### Reprise du 10 déc. soir (un second agent a repris le lot)

- **Renumérotée 058 → 060** : la revue `securite-milliers` (branche `claude/securite-milliers`) a pris **058**
  (jetons eBay côté serveur) et **059** (brouillon double vérification). Migration, essai annulé (refabriqué par
  `scripts/essai-annule.cjs`, `--verifie` vert), contrôles, route, audit et ce récit disent désormais **060**.
  `node scripts/audit-journal-purge.cjs` : **21/21 verts** après la renumérotation.
- **`SECURITE.md` retiré de ce lot** : `securite-milliers` réécrit le même §1 sur l'état réel ; deux réécritures du
  même paragraphe = un conflit à la fusion. La preuve de cloisonnement reste ici (§3.1).
- **Correction pour la revue `securite-milliers`** (son M2 dit « 048 pas appliquée ») : relu le 10 déc. 17 h 40 UTC,
  la 048 **est appliquée** — `sauvegarde.vrm_purger_journal` existe et l'index BRIN `journal_ecritures_at_brin`
  (24 Ko) aussi. Ce qui manque est l'**appel** (schéma `sauvegarde` non exposé, pas de pg_cron) : c'est ce que fait la
  060. Le geste « `select sauvegarde.vrm_purger_journal(90);` une fois par mois » de cette revue est donc remplacé par :
  appliquer la 060 (la nuit s'en charge). Le BRIN apparaît « jamais utilisé » dans les conseils : normal, rien ne purge.
- **Conseils de performance relus** (17 h 37 UTC) : 4 tables sans clé (les 3 copies d'octobre de `sauvegarde`,
  geste M3 de la revue sécurité, et le journal), 14 index jamais utilisés (petits : gardés — l'un sert dès que la
  fonction correspondante tourne), **Auth à 10 connexions fixes** (geste n° 2 du §7). Rien d'autre.
- **Prix Supabase VÉRIFIÉS** dans la documentation officielle le 10 déc. (pages « Manage Compute usage »,
  « About billing », « Realtime Pricing », « Manage Egress usage ») : Micro ≈ 10 $, Small ≈ 15 $, Medium ≈ 60 $,
  Large ≈ 111 $, XL ≈ 210 $, 2XL ≈ 410 $, 4XL ≈ 960 $ par mois (crédit de 10 $ inclus au Pro) ; disque 8 Go puis
  0,125 $/Go ; égress 250 Go puis 0,09 $/Go (0,03 $ en cache) ; temps réel 500 connexions de pointe puis 10 $/1 000,
  5 M de messages puis 2,50 $/M ; Auth 100 000 actifs puis 0,00325 $. **Prix Vercel NON vérifiés** : vercel.com
  n'est pas joignable depuis cette session et la recherche de documentation ne rend pas la grille ; les chiffres
  Vercel du §2 restent « à revérifier sur vercel.com/pricing ».
- Serveur relu à nouveau sur l'anti-abus (taille des corps, débit) : les routes acceptant un corps exigent une
  session (`vendeurExige`) ou un secret, bornent les champs (ex. `vinted-connect` 413 au-delà de 8 000 signes) ;
  Vercel borne de toute façon un corps à 4,5 Mo. Le reste (débit par IP au pare-feu, Turnstile à l'inscription,
  limites d'Auth) est un **geste de Julien** (§7) — aucune correction de code jugée sûre en plus.

---

## 1. État des lieux chiffré (10 déc., lecture seule)

### 1.1 La base (Supabase)

| quoi | 10 déc. | rappel 7 déc. |
|---|---|---|
| Offre / serveur | **Pro**, serveur **Micro** (Postgres 17.6, eu-west-1), `max_connections` 60, **35 ouvertes** | Pro, Micro, 37/60 |
| Base entière | **193 Mo** | 194 Mo |
| `app_data` | **101 Mo**, 16 901 lignes, 10 propriétaires | 97 Mo, 16 600 |
| `sauvegarde.journal_ecritures` | **60 Mo, 399 962 lignes**, plus ancienne le 30 sept., **jamais purgée** ; 5 600 lignes le dernier jour, 61 000 la dernière semaine | 60 Mo, 372 000 |
| `realtime.messages` | 4 000 à 8 600 lignes **par jour** (partitions quotidiennes, retirées par Supabase après quelques jours) | — |
| Comptes (Auth) | 10 inscrits, **4 actifs sur 30 jours** | 10 / 6 |
| Extensions Postgres | `pg_stat_statements`, `pgcrypto`, `uuid-ossp`, vault — **pas de pg_cron** | — |

**Par vendeur** (taille du JSON, `pg_column_size`) : Julien 16 194 lignes / **52 Mo** (96 % de la base) ; les neuf
autres de 4 Ko à 0,6 Mo (≤ 278 lignes). Un vendeur actif « réel » se situe donc entre 1 et 50 Mo ; on prend **10 Mo**
comme vendeur moyen pour les projections (prudent : les nouveaux arrivent sans historique, puis grossissent).

**Les familles qui pèsent** (> 0,5 Mo) : `harvest_txn` 1 507 lignes / 10 Mo · `email_bord` 273 / 9,2 Mo (PDF, max
541 Ko) · `email_inconnu` 2 141 / 5,2 Mo · `studio_photos` **2 lignes / 3,8 Mo** (une seule ligne de **3,4 Mo** : les
photos du studio rangées en data-URL DANS le JSON) · `harvest_conv` 3,4 Mo · `harvest_label` 2,7 Mo (PDF) ·
`email_invoice` 2,2 Mo · `email_html` 1,9 Mo · `email_texte` 1,8 Mo · `coffre` 1,7 Mo · `email_reception` 1,5 Mo ·
`lbc_catalogue` 1 ligne / 1,2 Mo. **`main`** : 238 Ko compressée chez Julien (≈ 1 Mo ouverte ; `vinted_annonce_numeros`
285 Ko, `vrm_benefice_jours` 110 Ko, `vinted_sale_overrides` 47 Ko).

**Le trafic** (journaux de l'API de la base, 24 h glissantes jusqu'au 10 déc. 17 h UTC) :

| | 24 h |
|---|---|
| requêtes à l'API (tous chemins) | **45 269** — ≈ **11 300 par vendeur actif** (le 7 déc. on comptait 5 000) |
| `GET app_data` | 34 400 : Chrome 16 976 (extension + app ordinateur), **serveur 10 534**, autres (iPhone, Safari) 6 905 |
| écritures `app_data` | `POST` (upsert) 4 731, `PATCH` (comparer-échanger) 775 — p95 du PATCH venu du navigateur **0,94 à 1,1 s** |
| `rpc/vrm_ebay_cibles` | 1 542 (notifications de suppression eBay : ne grandit pas avec les vendeurs) |
| `auth/v1/user` (le serveur vérifie un jeton) | 777 |
| heure la plus chargée | **8 060 requêtes** (14 h UTC) = **2,2 /s** ; moyenne 0,5 /s ; **pointe / moyenne ≈ 4,3** |
| refus | 59 × `rpc/vrm_commandes_lire` **404** et 21 × `rpc/vrm_equipe_lister` **404** (migrations **042** et **016** pas appliquées : le serveur retombe sur la lecture d'avant, rien de perdu) ; 32 × 401 |

Pendant l'heure de pointe, la boucle de l'**extension** fait l'essentiel : par extension ouverte ≈ **100 lectures par
heure de chaque** ligne qu'elle surveille (`vrm_reglages_auto`, `cmd_dist|relais|prix_*` en attente,
`vrm_repub_programme`, deux projections de `main`, `vrm_aussi_file`) — **≈ 700 à 1 000 requêtes par heure et par
extension**, même au repos.

**Les requêtes les plus coûteuses depuis le 19 sept.** (`pg_stat_statements`, cumulé ; une partie vient d'un code
déjà corrigé) : (1) le **comparer-échanger sur une grosse ligne** (`PATCH … data->>rev=eq.`) : 10 788 appels,
**318 ms** en moyenne, 57 min de base au total — c'est `main` réécrite entière ; (2) l'ancienne lecture des e-mails de
litige (881 appels, 1,8 s) — **déjà corrigée le 4 déc.** (`src/litiges.js`, filtre sur `meta`) ; (3) la lecture d'une
clé par `id = … and owner = …` : 950 819 appels à 0,5 ms — saine.

**Index** (`app_data`) : `id text_pattern_ops` (1,45 M de passages), `(owner, id text_pattern_ops)` (794 000), clé
`(owner, id)` (675 000), `owner` (428 000), preuve d'adresse (33 500), les trois `famille` de la 054 (99 / 36 / 2),
GIN eBay (0). **Aucune requête fréquente n'est sans index** : chaque lecture du vendeur passe par `owner` (RLS) +
`id`, chaque balayage serveur par `id like 'préfixe%'` (index `text_pattern_ops`) ou par `famille`. Rien à ajouter.

**Les conseils de Supabase** (10 déc.) : identiques au 7 déc. — 37 « RLS sans politique » (voulu), 47 « SECURITY
DEFINER exécutable par un connecté » (voulu, revus par `scripts/audit-securite-base.cjs`), `famille` sans
`search_path` (voulu : sinon l'index ne sert plus), 15 index jamais utilisés (petits, gardés), 4 tables sans clé dans
`sauvegarde`, **connexions de l'Auth en nombre fixe (10)**. **La 057 n'est toujours pas appliquée** : `anon` peut
encore exécuter les 8 fonctions (vérifié ce jour).

### 1.2 Vercel

| quoi | 10 déc. |
|---|---|
| Offre | **Hobby** (usage NON commercial — contrat) ; région `dub1` |
| Fonctions | **12 / 12** (`audit-fonctions-api` vert) ; `ship-reminders` 300 s, `compte` et `ebay` 60 s |
| Mises en production | **16 sur les dernières 24 h**, 100 en 4 jours (≈ 25 / jour) ; plafond Hobby 100 / 24 h |
| Crons Vercel | 2 (05:00, 18:00) ; le reste passe par **GitHub Actions** (≈ 20 workflows planifiés : colis toutes les 15 min, notifications groupées, eBay, sauvegarde, relances…) |
| Invocations, durées, trafic | **pas lisibles** (l'observabilité détaillée est payante : refusée en 402 le 7 déc.) |

---

## 2. Projection à 1 000 / 5 000 / 20 000 vendeurs

Hypothèses (dites, à revoir avec la vraie courbe d'inscriptions) : **60 % actifs** sur un mois ; **≈ 10 000 requêtes
de base par vendeur actif et par jour** (mesure du jour, Julien compris : prudent) ; pointe = **4,3 × la moyenne** ;
**≈ 1 400 écritures par vendeur actif et par jour** (5 600 lignes de journal / 4 actifs) ; **10 Mo** de données par
vendeur ; **50 %** des actifs ont Chrome (donc l'extension) ouvert aux heures de bureau.

| poste | aujourd'hui | 1 000 vendeurs (600 actifs) | 5 000 (3 000 actifs) | 20 000 (12 000 actifs) |
|---|---|---|---|---|
| requêtes de base / jour | 45 000 | **6 M** | **30 M** | **120 M** |
| requêtes / s : moyenne → pointe | 0,5 → 2,2 | **70 → 300** | **350 → 1 500** | **1 400 → 6 000** |
| écritures / jour (chacune = 1 ligne `app_data` + 1 ligne de journal + 1 message temps réel) | 5 500 | 840 000 | 4,2 M | 17 M |
| taille de la base (données) | 0,19 Go | **≈ 6 Go** | **≈ 30 Go** | **≈ 120 Go** |
| journal des écritures SANS purge (+ par mois) | 60 Mo (+ 25 Mo) | **+ 3,8 Go / mois** | + 19 Go / mois | + 75 Go / mois |
| journal AVEC la 060 (90 jours gardés) | 60 Mo | ≈ 11 Go | ≈ 57 Go | ≈ 230 Go |
| connexions temps réel simultanées (app + extension) | une poignée | **≈ 300 – 600** | ≈ 1 500 – 3 000 | ≈ 6 000 – 12 000 |
| messages temps réel / mois | ≈ 200 000 | **≈ 25 M** | ≈ 125 M | ≈ 500 M |
| égress de la base / mois (≈ 4 Ko par requête en moyenne, comprimé) | pas lisible | ≈ 0,7 To | ≈ 3,6 To | ≈ 14 To |
| invocations Vercel / mois (pilote des favoris 16/h/extension + widget + crons) | pas lisible | ≈ 4 – 7 M | ≈ 20 – 35 M | ≈ 80 – 140 M |
| mises en production / jour | ≈ 25 | idem | idem | idem (ne dépend que du train de fusion) |

**L'égress** est l'estimation la plus fragile : le 7 déc. on prenait ≈ 120 Go / mois à 1 000 (≈ 0,4 Ko par requête,
lectures projetées) ; ici une borne haute (4 Ko). La vérité est entre les deux et **se mesure** par le test k6 (§6)
ou par la page « Usage » de Supabase dès les premiers centaines d'inscrits.

### Les limites des offres actuelles (prix publics connus — **à revérifier sur supabase.com/pricing et vercel.com/pricing avant d'acheter**)

| limite | offre actuelle | ce qu'il y a au-dessus |
|---|---|---|
| Supabase — calcul | Micro : 1 Go de RAM, 2 cœurs ARM partagés, 60 connexions directes (≈ 10 $/mois, couverts par le crédit du Pro) | Small 2 Go ≈ 15 $ · Medium 4 Go ≈ 60 $ · **Large 8 Go, 2 cœurs dédiés ≈ 110 $** · XL 16 Go, 4 cœurs ≈ 210 $ · 2XL 32 Go, 8 cœurs ≈ 410 $ · 4XL ≈ 960 $ |
| Supabase — disque | 8 Go compris | ≈ 0,125 $ / Go / mois |
| Supabase — égress | 250 Go compris | ≈ 0,09 $ / Go |
| Supabase — temps réel | 500 connexions simultanées, 5 M de messages / mois compris | ≈ 10 $ / 1 000 connexions de plus ; ≈ 2,50 $ / million de messages |
| Supabase — Auth | 100 000 actifs / mois | ≈ 0,00325 $ / actif |
| Vercel Hobby | **non commercial** ; 12 fonctions ; 100 déploiements / 24 h ; ≈ 1 M d'invocations et 100 Go de trafic / mois ; 300 s par fonction (Fluid) | **Pro 20 $ / membre / mois** : pas de plafond de 12 fonctions, 6 000 déploiements / jour, 1 To de trafic et 1 M d'invocations compris puis à l'usage, crons à la minute, 800 s |

### Ce qui casse en premier, et à combien

1. **Le contrat Vercel Hobby — au premier client payant** (pas une affaire de charge : Hobby interdit l'usage
   commercial). Geste : Vercel Pro (20 $/mois).
2. **Le serveur de base Micro — vers 300 à 500 vendeurs inscrits** (≈ 200–300 actifs, pointes ≈ 100–150 req/s avec
   des PATCH de `main` à 0,3–1 s qui tiennent chacun une connexion) : files d'attente dans PostgREST, puis 504/délais
   dépassés (8 s). Geste : **Small dès 200 inscrits, Large avant 1 000** (≈ 110 $), XL/2XL vers 5 000 (210–410 $) ;
   **au préalable** passer l'Auth en connexions « pourcentage » (sinon l'Auth reste à 10 connexions).
3. **Le journal des écritures — vers 600 actifs il ajoute ≈ 125 Mo PAR JOUR** et dépasse à lui seul les 8 Go
   compris en ≈ 2 mois. **Corrigé ici dans le code (060 + l'appel de la nuit), à appliquer** ; même purgé à 90 jours il
   pèse ≈ 11 Go à 1 000 vendeurs ⇒ **décision** : garder 90 jours, ou 30 jours (le minimum de la 048), ou ne journaliser
   que `main` et les lignes critiques (§7).
4. **Le temps réel — 500 connexions simultanées vers 1 000 vendeurs**, 5 M messages/mois dépassés dès ≈ 120 vendeurs
   actifs (coût faible : ≈ 50 $ à 1 000, ≈ 300 $ à 5 000) ; **au-delà de 10 000 connexions** (≈ 15 000–20 000
   vendeurs), plafond de l'offre Pro à négocier (Team/Enterprise).
5. **Vercel Hobby — invocations et trafic vers 150 à 300 vendeurs** (l'app retéléchargée à chaque mise en production
   ≈ 25 fois/jour, et le pilote des favoris de l'extension à 16 appels/h même au repos) : levé par Vercel Pro (point 1).
6. **L'égress de la base — entre 1 000 et 2 000 vendeurs** selon la taille réelle des réponses : ≈ 0 à 40 $/mois à
   1 000, 300 $ à 5 000, 1 200 $ à 20 000 si rien ne change ; leviers : moins de relectures de l'extension (§4),
   `main` découpée.
7. **Le disque — vers 800 vendeurs** (8 Go) ; coût faible (≈ 0,125 $/Go : ≈ 3 $ à 1 000, ≈ 10 $ à 5 000, ≈ 30 $ à
   20 000 hors journal).
8. **Les crons « tous les vendeurs »** — matin et soir servent ≈ 1 700 gros vendeurs par jour (10 passages de 240 s,
   relances GitHub, 7 déc.) ; au-delà, un vendeur n'est plus vu chaque jour. Levé par Vercel Pro (crons à la minute,
   800 s) ou en répartissant par tranches horaires.

**Ordre de grandeur du coût mensuel** (hébergement seul) : aujourd'hui ≈ 25 $ ; **1 000 vendeurs ≈ 200 – 300 $**
(Vercel Pro 20, Supabase Pro 25 + Large 110 + temps réel ≈ 50 + disque ≈ 5 + égress 0–40) ; **5 000 ≈ 800 – 1 200 $** ;
**20 000 ≈ 3 000 – 5 000 $** (dont l'égress et le temps réel, réductibles par le code). À 16,99 €/mois et par vendeur,
l'hébergement reste sous 2 % du chiffre d'affaires à chaque palier.

---

## 3. La base : cloisonnement, index, lignes géantes, contention, tâches, purge

### 3.1 Aucune fuite entre vendeurs — PROUVÉ sur la vraie base (lecture, transaction annulée)

Un bloc `DO` joué comme le rôle `authenticated` avec deux identités **inventées** (A `aaaaaaaa-…-00000000000a`, B
`bbbbbbbb-…-00000000000b`), terminé par une **exception** (toute la transaction est annulée ; vérifié après : 0 ligne
`__essai_rls%` dans la base). Résultat (16 908 lignes dans `app_data` à ce moment) :

| essai | résultat |
|---|---|
| A lit `app_data`, `vinted_accounts`, `abonnements`, `vrm_agent_journal` | **0, 0, 0, 0** |
| A modifie / supprime les lignes d'un vrai vendeur | **0 ligne** touchée (RLS les rend invisibles) |
| A crée une ligne au nom d'un vrai vendeur | **refus 42501** |
| A lit `email_adresses` (table sans droit) | **refus 42501** |
| B crée SA ligne, puis la relit | ok, 1 |
| A cherche la ligne de B | **0** |
| `anon` lit `app_data`, `vinted_accounts` | **0, 0** |
| `anon` appelle `vrm_acces_pour` (SECURITY DEFINER) | **refus 42501** |

Et par l'analyse des politiques : 44 tables dans `public`, **44 avec RLS** ; 7 avec politiques (`owner = (select
auth.uid())` partout, une permissive par rôle, les autres restrictives ; `anon` fermé par une restrictive `false`) ;
37 sans aucun droit de table pour `anon`/`authenticated`. Temps réel : `realtime.messages` n'est lisible que sur le
sujet `vrm-lignes:<son uid>` (politique `vrm_lignes_recevoir`) ; le déclencheur `vrm_signal_ligne` diffuse en **privé**
et **par vendeur** (jamais de diffusion globale). Les 47 RPC SECURITY DEFINER ouvertes aux connectés : `search_path`
figé, revues et attaquées par `scripts/audit-securite-base.cjs`.

### 3.2 Lignes géantes et contention

- **`main`** (≈ 1 Mo ouverte chez Julien) est réécrite **entière** à chaque comparer-échanger : 318 ms en moyenne sur
  10 788 PATCH, p95 navigateur ≈ 1 s. Deux appareils qui écrivent en même temps ⇒ l'un relit et recommence (pas de
  perte, mais une seconde de base à chaque fois). C'est la **principale contention** et elle grandit avec la taille
  du vendeur, pas avec leur nombre. Leviers (lot à décider, §7) : sortir de `main` les cartes qui grossissent
  (`vinted_annonce_numeros`, `vrm_benefice_jours`, `vinted_sale_overrides` — 440 Ko des 1 Mo) dans des lignes à elles ;
  ou appliquer la **042** (écritures atomiques côté base) déjà écrite.
- **`studio_photos_*`** : des photos en data-URL dans le JSON (une ligne de 3,4 Mo). Un vendeur qui photographie 500
  paires = 200 Mo de JSON relus à chaque lecture de la ligne et copiés chaque nuit. **À déplacer dans Storage** (le seau
  `detourage` existe) — lot à part, avec son banc.
- PDF des bordereaux (`email_bord`, `harvest_label`) : déjà retirés après usage par la 044 (`vrm_bordereau_retirer_pdf`)
  et jamais copiés par la sauvegarde ; croissance bornée.

### 3.3 Tâches planifiées qui parcourent tous les vendeurs

Pas de pg_cron : tout passe par Vercel (2 crons) et GitHub Actions. Les passages « tous les vendeurs » sont déjà
paginés (`fetchPaginated` / `lireTout`), à ordre tournant, avec curseur et bail (lots du 5 et du 7 déc.). Le registre
des e-mails est lu par adresse (055 appliquée, marqueur posé). Restent : la couverture du matin/soir au-delà de
≈ 1 700 gros vendeurs (§2 point 8) et les créneaux `reveil` / `soir-heure` au-delà de ≈ 4 000 (décision du 5 déc.,
toujours ouverte).

### 3.4 Purge et rétention

| quoi | règle | état |
|---|---|---|
| journal des écritures | > 90 jours | **060 écrite ici** (fonction + appel de la nuit) — à appliquer |
| sauvegardes (Storage) | 14 jours, jamais sous 7 jours complets | en place |
| `realtime.messages` | partitions quotidiennes retirées par Supabase | en place |
| files `cmd_*` | retirées une fois faites (2 lignes en tout) | en place |
| e-mails (`email_*`) | **on ne jette aucun e-mail** (règle de Julien, §5) | à garder ; ≈ 15 Mo chez Julien, croissance linéaire |
| PDF | retirés après usage (044) | en place |

### 3.5 La migration 060 (`supabase/migrations/060-journal-purge-nuit.sql`) — PAS appliquée

> **Note du 12 déc.** : la 060 EST appliquée depuis le 10 déc. au soir (registre `20261210223620`, fonction et index relus en lecture seule) ; « PAS appliquée » ci-dessous est l'état du 10 déc. après-midi, gardé tel quel.

- **Fait** : un index b-tree `sauvegarde.journal_ecritures (at)` (`concurrently`) ; la fonction
  `public.vrm_purger_journal_nuit()` (clé de service seule) qui retire les lignes de **plus de 90 jours** par
  **tranches d'une heure** à partir de la plus ancienne, s'arrête à **4 s** (sous les 8 s de `statement_timeout`) et
  dit `{ retires, reste }`. Le serveur l'appelle après l'export de la nuit (`api/ship-reminders.js ?moment=sauvegarde`,
  `api/_lib/purge-journal.js`), au plus 12 fois tant qu'il en reste ; 404 (060 absente) ⇒ `journal: { installee: false }`
  sans faire échouer l'export ; une erreur ⇒ arrêt immédiat. Le workflow `sauvegarde.yml` affiche `journal`.
- **Ne fait pas** : ne touche aucune donnée de vendeur ; 90 jours écrits en dur (aucun réglage ne les raccourcit ; le
  réglage de session `vrm.purge_budget_ms` ne peut que raccourcir les 4 s, pour les bancs).
- **Pourquoi pas la purge de la 048 telle quelle** : elle vit dans `sauvegarde` (non exposé par l'API) et retire par
  `ctid in (select … limit n)` — chaque tour relit les lignes mortes des tours d'avant (quadratique) ; à 1,4 M de
  lignes par jour elle dépasserait les 8 s.
- **Appliquer** : coller `supabase/essais/060-essai-annule.sql` (attendu `true / false / false / true` ; ⚠️ dans l'essai
  l'index se crée SANS `concurrently` : les écritures attendent ≈ 1 s), puis `060-journal-purge-nuit.sql` (si
  l'éditeur refuse `concurrently` dans une transaction, coller la ligne `create index concurrently …` seule).
- **Annuler** : `drop function if exists public.vrm_purger_journal_nuit(); drop index concurrently if exists
  sauvegarde.journal_ecritures_at;`
- **Preuve** : `node scripts/audit-journal-purge.cjs` — **21 verts** (S : la fonction sur PostgreSQL 16 jetable,
  60 000 lignes inventées sur 200 jours + une heure serrée juste après la borne ; R : la VRAIE route exécutée, la RPC
  traduite en SQL sous `service_role`). `--prouve` : **9/9 mutations rougissent** (plus de budget, 30 jours, anon
  autorisé, budget allongeable, tranche qui déborde la borne, un seul appel, boucle sur erreur, 404 qui lève, route
  qui ne purge plus). Sur `origin/main` e712bd45f : **rouge** (migration absente ; et avec la seule migration copiée,
  5 rouges R : la route n'appelle rien).

---

## 4. Le serveur (`api/`) face à la charge

Relu fonction par fonction sur ce qui grandit avec le nombre de vendeurs (le détail des corrections passées est dans
les documents du 5 et du 7 déc.) :

| sujet | état |
|---|---|
| lectures « tous les vendeurs » | paginées (`fetchPaginated`, `lireTout`, `Range`), « pas su » au-delà du plafond |
| `select=data` sur des lignes lourdes | aucun balayage global ; les `select=data` restants visent UNE ligne d'UN vendeur (`pourCeVendeur`, `owner=eq.`) |
| N+1 | le cron du matin mutualise ses lectures par vendeur (`lectureCommune`, 7 déc.) ; le widget lit un résumé eBay |
| clé de service | utilisée par les crons et les routes qui doivent lire le neutre/registre ; les routes du vendeur vérifient sa session (`api/_lib/session.js`) puis filtrent `owner=eq.` |
| débit par vendeur / par IP | `api/_lib/debit-vendeur.js` (widget, commandes, liens publics à jeton) ; **PostgREST lui-même n'a aucun plafond par vendeur** : une extension qui s'emballe charge la base directement (§7, décision) |
| webhooks idempotents | Stripe : garde « plus-ancien » + écritures provisoires (7 déc.) ; e-mails entrants : 503 tant que rien n'est rangé, Message-ID ; eBay : `vrm_ebay_cibles` |
| durées | `ship-reminders` 300 s avec échéances communes (240 s) ; une RPC ≤ 8 s (`statement_timeout`) |
| vérification des jetons | `auth/v1/user` à chaque appel serveur authentifié (777/jour) : à 5 000 vendeurs ≈ 0,6 M/jour sur l’Auth (10 connexions fixes) — **passer l'Auth en pourcentage** ; à terme vérifier la signature localement (JWKS) |
| 12 fonctions | 12/12 : toute nouvelle route passe par un `?mode=` existant tant que Vercel est en Hobby |

**Corrigé ici** : la purge du journal (060 + `api/_lib/purge-journal.js` + l'appel de la nuit), prouvée par
`audit-journal-purge` (loi 10 : la route est EXÉCUTÉE). Aucune autre correction serveur n'a été jugée **sûre** sans
décision (les leviers restants changent un comportement : §7).

## 5. Le client

- **Temps réel** : UN canal privé par vendeur (`vrm-lignes:<uid>`, `src/tempsReel.js`, l'extension aussi) ; aucune
  diffusion globale ; onglet caché ⇒ pas d'abonnement (banc `charge-navigateur`, 5 déc.).
- **Caches** : commandes par `/api/compte?mode=commandes-lire` (ETag / 304, `api/_lib/commandes-lecture.js`) ; la RPC
  `vrm_commandes_lire` répond 404 (042 pas appliquée) ⇒ repli sur la lecture d'avant (59 fois / jour).
- **Aucun écran ne lit plus que SES données** : toutes les lectures de l'app et de l'extension passent par la clé
  publique + le jeton du vendeur ⇒ RLS (§3.1) ; le serveur ajoute `owner=eq.` et ne rend que le vendeur de la session.
- **Ce qui grossit par vendeur** côté client : la boucle de l'extension (≈ 700–1 000 lectures/heure au repos), et
  `main` relue/réécrite entière. Ce sont les deux leviers d'égress et de calcul (§7).

## 6. Le test de charge — PRÊT, pas lancé

- `scripts/charge/k6-preparer.mjs` : crée N vendeurs **inventés** (`k6-<n>@exemple.test`) dans un **projet Supabase de
  TEST**, leur sème une base à la forme de la prod (`main` ≈ 240 Ko, 300 ventes, files de l'extension), ouvre leurs
  sessions, écrit les jetons **hors du dépôt**. Refuse le projet de production et vrm.center.
- `scripts/charge/k6-montee.js` : chaque vendeur virtuel joue la boucle **mesurée** de l'extension (72 %) ou une
  ouverture de l'app (28 %, avec un comparer-échanger de `main` de ≈ 240 Ko une fois sur dix) ; paliers
  `PALIER=1000` (200 simultanés), `5000` (1 000), `20000` (4 000) ; seuils : p95 lecture < 400 ms, p95 écriture
  < 800 ms, < 1 % d'erreurs, **0 réponse 5xx**, **0 ligne d'un autre vendeur** (contrôle de cloisonnement à chaque
  lecture). Refuse de partir contre la production.
- **Lancer** (machine hors conteneur, k6 installé ; projet de TEST de la même taille de serveur que celle à mesurer) :
  `SUPABASE_URL=… SUPABASE_SERVICE_KEY=… SUPABASE_ANON_KEY=… N=200 SORTIE=/tmp/jetons-test.json node scripts/charge/k6-preparer.mjs`
  puis `SUPABASE_URL=… SUPABASE_ANON_KEY=… JETONS=/tmp/jetons-test.json PALIER=1000 k6 run scripts/charge/k6-montee.js`.
  Un projet de test coûte ≈ 10 $/mois en Micro (au prorata de l'heure ; le supprimer après).
- Complémentaires, déjà dans le dépôt : `scripts/charge/banc-milliers.cjs` (les ROUTES à 2 000 / 5 000 vendeurs sur
  une fausse base), `scripts/charge/banc-base.cjs` (Postgres jetable à 1 000 / 5 000 vendeurs, modèle cible).

## 7. Plan de montée en charge (3 paliers)

### Maintenant (avant le premier client payant)
1. **Vercel Pro** (20 $/mois) — le contrat Hobby l'impose ; lève aussi 12 fonctions, 100 déploiements, invocations.
2. Supabase → Auth → **connexions en pourcentage** (aucun SQL).
3. Appliquer **057** puis **060** (essais annulés d'abord) ; et décider de **042** (écritures atomiques, supprime les
   404 et allège `main`) et **016** (mode équipe).
4. Supabase → **alertes de consommation** (Usage) et plafond de dépense allumé pendant la montée.

### Avant 1 000 vendeurs
1. Serveur **Small dès ≈ 200 inscrits**, **Large (≈ 110 $) avant 1 000** ; lancer le **k6 `PALIER=1000`** sur un projet
   de test de taille Large pour le confirmer.
2. Décisions (lots à ouvrir) : (a) **journal** — 90 jours, 30 jours, ou seulement `main` et les lignes critiques ;
   (b) **`main` découpée** (les trois cartes qui grossissent) ; (c) **photos du studio dans Storage** ; (d) la **boucle
   de l'extension** : relire sur signal temps réel au lieu de toutes les 30–60 s (÷ 10 attendu sur 70 % du trafic) ;
   (e) un plafond de débit par vendeur pour PostgREST (côté extension : budget de lecture déjà à 20/h pour Vinted, pas
   pour la base).
3. Brevo payant si les e-mails de VRM passent 300/jour.

### Avant 5 000 vendeurs
1. Serveur **XL / 2XL** (210–410 $) selon le k6 `PALIER=5000` ; **réplique de lecture** si les balayages serveur
   pèsent (Supabase, payante).
2. Temps réel : vérifier le plafond de connexions simultanées de l'offre (≈ 3 000 attendues ; au-delà de 10 000,
   Team/Enterprise).
3. Crons : répartir matin/soir par tranches horaires (Vercel Pro, crons à la minute) — couverture de tous les vendeurs
   chaque jour.
4. Égress : mesurer ; si > 1 To/mois, réponses plus petites (projections) avant tout achat.

## 8. Les 10 risques classés (probabilité × gravité)

| # | risque | probabilité | gravité | état |
|---|---|---|---|---|
| 1 | Vercel Hobby interdit l'usage commercial : compte suspendu au 1er client payant | certaine | site coupé | **geste de Julien** (Pro) |
| 2 | Serveur Micro saturé vers 300–500 inscrits (PATCH de `main` à 0,3–1 s, 60 connexions) | haute | lenteurs puis erreurs pour TOUS | **paiement** (Small → Large) + k6 |
| 3 | Journal des écritures jamais purgé : + 125 Mo/jour à 600 actifs, disque et sauvegardes | certaine dès la croissance | coût + lenteur des écritures | **corrigé dans le code (060)**, à appliquer |
| 4 | Auth à 10 connexions fixes : vérifications de jetons en file aux pointes | moyenne | connexions refusées | **geste de Julien** (pourcentage) |
| 5 | Boucle de l'extension (≈ 1 000 lectures/h même au repos) : 70 % du trafic, égress | haute | coût, charge | **décision** (relecture sur signal) |
| 6 | `main` réécrite entière : contention des comparer-échanger, gros vendeurs lents | moyenne | lenteur, conflits | **décision** (découpage ou 042) |
| 7 | Temps réel : 500 connexions simultanées vers 1 000 vendeurs ; 10 000 au plus en Pro | moyenne | mises à jour en direct perdues (l'app retombe sur la relecture) | **paiement** à l'usage |
| 8 | Photos du studio en JSON (3,4 Mo par ligne) | moyenne | égress, sauvegardes lourdes | **décision** (Storage) |
| 9 | Crons matin/soir : au-delà de ≈ 1 700 gros vendeurs, un vendeur n'est plus vu chaque jour | basse avant 2 000 | rappels en retard | Vercel Pro (crons à la minute) |
| 10 | 057 pas appliquée : `anon` exécute 8 fonctions inutiles (aucune fuite aujourd'hui) | basse | durcissement | **geste de Julien** (coller 057) |

## 9. Ce qui n'a PAS pu être vérifié

- L'**égress** réel et les **invocations** Vercel (pas lisibles sans l'observabilité payante ; les journaux de la base
  n'ont la taille que de ≈ 40 % des réponses, comprimées).
- Le **seuil exact** du serveur Micro : seul le k6 contre un projet de test le dira (aucun test de charge contre la
  production, par règle).
- Les **prix** : connus à la date de rédaction, à revérifier sur les pages officielles avant d'acheter.
- La 060 n'a **pas** été jouée sur la vraie base (pas d'écriture en production) ; prouvée sur PostgreSQL 16 jetable
  (la production est en 17.6 : rien de propre à une version n'est utilisé).
