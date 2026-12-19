# Sauvegarde et restauration — la procédure vérifiée (9 nov. 2026, mise à jour le 18 déc. 2026)

> ⚠️ **18 déc. (revue de lancement n°11)** : le projet est en **Pro** ; la base fait tourner
> **12 tâches pg_cron** qui appellent `https://vrm.center` (migration 061) — une copie restaurée
> les relance contre la PRODUCTION : **les couper dans la copie avant tout** (§2, étape 3) ;
> le Storage est utilisé (seaux `sauvegardes` et `detourage`) et n'est pas dans la sauvegarde ;
> restaurer **un seul client** : §2 bis. Aucun secret ici : les clés se tapent dans le terminal.

Ce qui est écrit ici a été lu le 9 novembre 2026 dans la documentation de Supabase
(supabase.com/pricing, /docs/guides/platform/backups, /docs/guides/platform/clone-project).
Le script de vérification a été essayé sur deux bases inventées (jamais la production).

## 1. Ce que Supabase garde, selon l'offre

| offre | sauvegardes | ce qu'on peut récupérer |
|---|---|---|
| **Gratuite** | **aucune** sauvegarde automatique | rien : seulement un export fait à la main (`supabase db dump`) |
| **Pro** (25 $/mois, **le projet VRM depuis novembre**) | **une par jour, gardées 7 jours** (sauvegarde physique, Postgres ≥ 15.8.1.079) | l'état d'un des 7 derniers jours |
| **Pro + PITR** (≈ +100 $/mois pour 7 jours) | journal envoyé toutes les ~2 minutes ; remplace les sauvegardes du jour | n'importe quelle seconde des 7 derniers jours (perte maximale ≈ 2 min) |

À savoir :
- La sauvegarde contient **la base** (tables, index, rôles, comptes de connexion
  `auth.users`). Elle ne contient **pas** les fichiers du Storage, les réglages
  d'authentification (Site URL, SMTP, fournisseurs Google/Discord), les clés d'API,
  les Edge Functions. ⚠️ (18 déc.) VRM range maintenant des fichiers dans le Storage :
  le seau privé `sauvegardes` (l'export quotidien par vendeur, 14 jours) et le seau
  `detourage`. Ils ne sont **pas** dans la sauvegarde de la base, et l'export quotidien vit
  dans le MÊME projet : si le projet est perdu, il l'est aussi. La copie hors site est la
  copie chiffrée de GitHub (§2 bis, source C).
- Restaurer **sur place** remplace la base actuelle et la rend indisponible pendant
  la restauration. **On ne restaure jamais sur place sans avoir d'abord restauré dans
  un projet NEUF** (« Restore to a New Project ») et vérifié la copie.

Le projet est en **Pro** (lu le 18 déc. : 7 sauvegardes quotidiennes). Le PITR n'est pas
vérifiable d'ici : supabase.com → le projet → **Database → Backups** dit s'il est actif.

## 2. Restaurer dans un projet COPIE (jamais sur place d'abord)

1. supabase.com → le projet VRM → **Database → Backups** → onglet
   **« Restore to a New Project »**.
2. Choisir la sauvegarde (ou, avec PITR, la date et l'heure), lire le coût mensuel
   estimé du nouveau projet, confirmer. Supabase crée le projet dans la même région
   avec la même taille de machine.
3. ⚠️⚠️ **Couper pg_cron dans la copie, avant tout le reste.** VRM fait tourner
   **12 tâches pg_cron** (migrations 061 et suivantes) ; restaurées, elles repartent seules
   dès la fin de la restauration et appellent **la production** (`https://vrm.center`, adresse
   écrite en dur, avec le secret du coffre copié lui aussi) : relances, factures, rappels,
   sondes partiraient en double. Les plus fréquentes tournent toutes les 10 à 15 minutes :
   le faire dans la première minute. Dans la copie : **SQL Editor** →
   ```sql
   update cron.job set active = false;
   select jobname, schedule, active from cron.job order by jobname;
   ```
   La liste doit montrer les 12 tâches avec `active = false` : `vrm-alertes`, `vrm-colis`,
   `vrm-ebayauto`, `vrm-ebayveille`, `vrm-factures`, `vrm-groupe`,
   `vrm-purge-historique-cron`, `vrm-relances-matin`, `vrm-relances-soir`, `vrm-reveil`,
   `vrm-soir-heure`, `vrm-sondes` (une tâche ajoutée depuis apparaît aussi : elle est
   coupée par la même ligne). Puis vérifier que rien n'est parti :
   `select jobid, status, start_time from cron.job_run_details order by start_time desc limit 20;`
   — une exécution datée d'après la restauration ⇒ le dire à Julien (un e-mail a pu partir
   en double). **Ne jamais exécuter cette ligne sur la VRAIE base** : elle couperait les
   rappels, les factures et les sondes de tout le monde.
4. ⚠️ La copie n'est **branchée sur rien** : ni Vercel, ni l'extension, ni le Worker
   des e-mails ne la connaissent. Ne pas lui donner ces adresses. Elle ne sert qu'à
   être comparée.
5. Dans la copie : Project Settings → API → noter l'URL et la clé **service_role**
   (ou `sb_secret_…`). Faire de même pour le projet de production.

## 2 bis. Restaurer UN client (sans toucher aux autres)

Le cas courant : un vendeur a perdu des données (fausse manipulation, bug), les autres non.
On ne restaure **jamais** toute la base pour un seul client. Trois sources, de la plus simple
à la plus lourde :

| source | où | gardée | ce qu'il faut |
|---|---|---|---|
| **A. export quotidien du vendeur** | Supabase → Storage → seau privé `sauvegardes` → dossier du jour → `<owner>.vrms` | 14 jours | la clé du fichier (« cle-dediee » = `SAUVEGARDE_CLE` de Vercel, sinon la clé de service) |
| **B. sauvegarde Supabase du jour** | §2 : projet COPIE, puis lire ses lignes | 7 jours | un projet copie (payant tant qu'il existe) |
| **C. copie chiffrée hors site** | GitHub → Actions → « Sauvegarde quotidienne de la base » → artefact `vrm-sauvegarde-*.tar.gpg` | 30 jours | `SAUVEGARDE_PHRASE` (gardée hors de GitHub par Julien) |

Toujours dans une base **jetable sur l'ordinateur** (127.0.0.1), jamais sur Supabase :
- A : `FICHIER=… CLE=… node scripts/sauvegarde/restaurer-export.mjs --liste` (voir le contenu),
  puis avec `CIBLE_URL=postgresql://…@127.0.0.1:…/…` (restaurer et comparer ligne à ligne) ;
- C : `FICHIER=… SAUVEGARDE_PHRASE=… CIBLE_URL=… bash scripts/sauvegarde/essai-restauration.sh`
  (déchiffre, restaure toute la base dans la base jetable, compte famille par famille).

Puis, dans une session Claude avec Julien : faire d'abord un export FRAIS de l'état actuel du
vendeur, et recopier vers la vraie base **seulement les lignes perdues de CE vendeur**
(`owner = …`), jamais un écrasement, jamais une ligne d'un autre. Les numéros de rangement
(`vinted_annonce_numeros`, `vinted_used_nums`) se fusionnent, ils ne se remplacent pas
(CLAUDE.md §5 : un numéro n'est jamais réattribué). Les secrets (clé de service, phrase) se
tapent dans le terminal, **jamais dans le chat ni dans un fichier du dépôt**.

Avant le jour J, vérifier que la source C existe vraiment : GitHub → Actions → le dernier
« Sauvegarde quotidienne de la base » est vert et porte un artefact. Rouge avec « secret(s)
GitHub absent(s) » ⇒ les deux secrets `SUPABASE_DB_URL` et `SAUVEGARDE_PHRASE` sont à poser
(geste de Julien, pas-à-pas dans `docs/passation/2026-11-06-sauvegarde-prix.md`).

## 3. Vérifier la copie — `scripts/sauvegarde/verifier-restauration.mjs`

Sur un ordinateur (jamais dans le dépôt, jamais dans une conversation) :

```
SOURCE_URL=https://<projet-prod>.supabase.co  SOURCE_CLE=<clé service prod> \
COPIE_URL=https://<projet-copie>.supabase.co  COPIE_CLE=<clé service copie> \
node scripts/sauvegarde/verifier-restauration.mjs
```

Ce qu'il fait, **en lecture seule** (le code n'envoie que des GET ; toute autre
méthode est refusée avant le réseau) :
- pour chaque vendeur : nombre de comptes Vinted liés, nombre de lignes `app_data`,
  nombre par famille (main, `harvest_*_orders_sold`, `email_bord_*`…), empreinte de
  la liste des identifiants (aucune ligne perdue ni en trop) ;
- empreinte de la ligne `main` entière, et à part **celle des numéros de rangement**
  (`vinted_annonce_numeros`, `vinted_used_nums`, `vrm_numerotation`) ;
- il n'affiche **aucun contenu** : des nombres, des empreintes de 12 caractères, les
  8 premiers caractères de l'identifiant du vendeur.

Réponses : **0** identiques · **1** écarts (listés, ceux des NUMÉROS marqués ⚠️) ·
**2** « pas su » (une base n'a pas répondu ou une page est incohérente — on ne
conclut rien, on relance).

Lire le résultat :
- La copie est l'état d'**hier** (ou de l'heure choisie). La production a bougé
  depuis : des écarts sur `harvest_*` (captures de l'extension), `email_*`,
  `mesures_*`, `cron_curseur_*` sont **normaux** s'ils vont dans le sens « la
  production en a plus ». Pour une comparaison nette, la faire juste après la
  restauration, un moment calme.
- Un écart sur les **NUMÉROS** ou sur `main` d'un vendeur qui n'a rien modifié
  depuis la sauvegarde est **anormal** : ne pas restaurer cette sauvegarde sur place.
- Un vendeur « absent de la copie » est anormal (sauf s'il s'est inscrit depuis).
- En plus, vérifier dans le tableau de bord de la copie : Authentication → Users,
  le même nombre de comptes que la production (à l'écart des inscriptions du jour).
- Coût : chaque base relit ~70 octets par ligne plus la ligne `main` de chaque
  vendeur (~100 Ko) — ≈ 0,4 Go d'égress par base à 1 000 vendeurs.

Supprimer le projet copie une fois vérifié (il coûte tant qu'il existe).

## 4. Le rythme conseillé

- **Une fois par mois** (et avant toute migration SQL) : restaurer la sauvegarde de
  la nuit dans un projet copie, lancer le script, noter le résultat (date, code, nombre
  d'écarts) dans `docs/passation/`, supprimer la copie. Sans oublier l'étape 3 du §2
  (pg_cron coupé dans la copie).
- **Une fois par mois aussi** : restaurer UN export quotidien (§2 bis, source A) et une copie
  chiffrée (source C) dans une base jetable — une sauvegarde jamais relue n'est pas une
  sauvegarde.
- Avant une migration lourde (013, 016…) : en Pro sans PITR, attendre la sauvegarde
  de la nuit ou faire un `supabase db dump` (Database → connexion « Session pooler »)
  gardé hors du dépôt.

## 5. Ce qui a été essayé (preuve)

`node scripts/audit-sauvegarde-verifier.cjs` lance le vrai script contre deux faux
PostgREST locaux (3 vendeurs inventés, ~3 700 lignes chacun) : copie identique ⇒ 0 ;
une ligne effacée ⇒ 1 avec le vendeur et la famille ; un numéro changé ⇒ 1 « NUMÉROS » ;
un vendeur manquant ⇒ 1 ; base injoignable ou page en 500 ⇒ 2 ; aucune écriture
reçue par les bases ; rien de lisible dans la sortie ; même URL des deux côtés ⇒ refusé.
`--prouve` : 5 mutations du script, toutes attrapées.
