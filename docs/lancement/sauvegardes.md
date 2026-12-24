# Les sauvegardes de VRM : vérifier, puis faire un essai de restauration (guide pour Julien)

> Écrit le 22 déc. 2026 pour le lancement. **Aucune session Claude n'a touché à la base** pour écrire ce guide.
> Tout ce qui suit se fait dans **un projet À PART** : le vrai projet n'est jamais restauré, jamais modifié.
> La version technique complète (scripts, restaurer un seul client) : `docs/sauvegarde-restauration.md`.

**Durée** : 15 min pour vérifier (partie 1), 45 min pour l'essai de restauration (partie 2).

## Vérifié le 22 déc. 2026 (doc officielle de Supabase + lecture seule de ton compte)

| fait | source |
|---|---|
| Ton organisation Supabase « cancale » est en offre **Pro** ; le projet est en Postgres **17.6** (donc sauvegardes « physiques », le mode qui permet « Restore to a New Project »). | lu en lecture seule sur ton compte (outil Supabase), 22 déc. 2026 |
| L'offre **Pro** garde **une sauvegarde par jour, les 7 derniers jours** (Team : 14 j ; Enterprise : jusqu'à 30 j). | [Database Backups](https://supabase.com/docs/guides/platform/backups) |
| Les sauvegardes de la base **ne contiennent pas les fichiers du Storage** (seulement leur fiche) ; les mots de passe des rôles personnalisés ne sont pas gardés. | même page |
| **Supprimer un projet efface aussi toutes ses sauvegardes**, sans retour possible. ⇒ on ne supprime **que la copie**. | même page |
| Restaurer **sur place** rend le projet **inaccessible** pendant l'opération (durée selon la taille). | même page |
| Option payante **PITR** (revenir à la seconde près) : ~100 $/mois pour 7 jours, demande au moins le calcul « Small » ; une fois allumée, Supabase **arrête** les sauvegardes quotidiennes (le PITR les remplace). Pas nécessaire pour le lancement. | même page |
| **Restore to a New Project** : réservé aux offres payantes avec sauvegardes physiques ; copie le schéma, les données, les rôles et les **comptes** (auth) ; **ne copie pas** les fichiers et réglages du Storage, les Edge Functions, les réglages d'authentification ni les clés d'API. Le coût du nouveau projet s'affiche avant de confirmer. Une copie ne peut pas servir de source à une autre copie. | [Restore to a new project](https://supabase.com/docs/guides/platform/clone-project) (« Beta ») |
| Après la copie, Supabase recommande de **couper `pg_cron`, `pg_net`** et les extensions qui agissent à l'extérieur, « pour éviter toute action non voulue » — c'est l'étape 2.4 ci-dessous. | même page |


**Coût** : le projet de copie est payant tant qu'il existe (quelques dizaines de centimes pour une heure). On le supprime à la fin.

---

## Pourquoi le faire avant d'ouvrir

Une sauvegarde qu'on n'a jamais relue n'est pas une sauvegarde. Le jour où un client perd ses données, il faut
savoir que la copie existe ET qu'elle se relit. On le vérifie une fois maintenant, puis une fois par mois.

## Ce qui est sauvegardé, en clair

| quoi | où | gardé |
|---|---|---|
| **Toute la base** (comptes, ventes, annonces, numéros…) | Supabase, une copie par nuit (offre Pro) | 7 jours |
| **Une copie chiffrée hors de Supabase** | GitHub → Actions → « Sauvegarde quotidienne de la base » | 30 jours |
| **Un export par vendeur** | Supabase → Storage → seau privé `sauvegardes` | 14 jours |

Ce qui n'est **pas** dans la sauvegarde de la base : les réglages d'authentification (adresse du site, SMTP,
modèles d'e-mails), les clés, les fichiers du Storage. Garde une note de tes réglages à part (une capture de chaque
page suffit).

---

## Partie 1 — Vérifier que les sauvegardes existent (15 min, sans rien changer)

- [ ] **1.1** supabase.com → ton projet VRM → menu de gauche **Database** → **Backups**.
  Tu dois voir **une sauvegarde par jour** sur les 7 derniers jours, la plus récente datée de cette nuit.
  - S'il n'y a rien : l'offre n'est peut-être plus Pro (Settings → Billing). Ne va pas plus loin, dis-le à une session.
  - Note en haut de la page si « Point in time recovery » est actif ou non (c'est une option payante, pas obligatoire).
- [ ] **1.2** github.com → dépôt `cancale-v67` → onglet **Actions** → à gauche **« Sauvegarde quotidienne de la base »**.
  La dernière exécution doit être **verte** et, en l'ouvrant, porter un **artefact** `vrm-sauvegarde-…` en bas de page.
  - Rouge avec « secret(s) GitHub absent(s) » : les deux secrets `SUPABASE_DB_URL` et `SAUVEGARDE_PHRASE` manquent
    (pas à pas : `docs/passation/2026-11-06-sauvegarde-prix.md`).
  - ⚠️ La phrase `SAUVEGARDE_PHRASE` doit être notée **chez toi, hors de GitHub** (gestionnaire de mots de passe) :
    sans elle, la copie chiffrée ne s'ouvre pas.
- [ ] **1.3** Supabase → **Storage** → seau **`sauvegardes`** : tu dois voir des dossiers datés des derniers jours.
  Ne télécharge rien, ne supprime rien : il suffit de voir qu'ils sont là.
- [ ] **1.4** Note le résultat (date, « 7 sauvegardes, GitHub vert, Storage ok ») dans un message à une session Claude :
  elle l'ajoutera à `docs/passation/`.

---

## Partie 2 — L'essai de restauration dans un projet À PART (45 min)

> ⚠️ **Règle d'or** : on ne clique **jamais** sur « Restore » du vrai projet. On choisit **« Restore to a New Project »**.
> Le vrai projet continue de tourner pendant tout l'essai, les clients ne voient rien.

- [ ] **2.1** supabase.com → projet VRM → **Database** → **Backups** → onglet **« Restore to a New Project »**.
- [ ] **2.2** Choisis la sauvegarde de **cette nuit**. Supabase affiche le prix mensuel du nouveau projet : c'est normal,
  tu le supprimeras dans une heure. Donne-lui un nom clair : **`vrm-copie-essai`**. Confirme.
- [ ] **2.3** Attends que la copie soit prête (5 à 20 min selon la taille). Tu reçois un e-mail ou le projet passe « Healthy ».
- [ ] **2.4** ⚠️⚠️ **Tout de suite, dans la COPIE** (vérifie le nom du projet en haut à gauche : `vrm-copie-essai`) :
  menu **SQL Editor** → **New query** → colle ceci → **Run** :

  ```sql
  update cron.job set active = false;
  select jobname, active from cron.job order by jobname;
  ```

  Toutes les lignes doivent dire `active = false`.
  **Pourquoi c'est urgent** : la base de VRM contient des tâches automatiques (rappels, factures, sondes) qui appellent
  vrm.center. Restaurées dans la copie, elles se réveillent seules et enverraient des e-mails **en double** aux vrais clients.
  ⛔ **Ne colle JAMAIS cette ligne dans le vrai projet** : elle couperait les rappels et les factures de tout le monde.
  Si `cron.job` n'existe pas dans la copie (erreur « relation does not exist ») : rien à couper, passe à 2.5.
- [ ] **2.5** Toujours dans la copie, **SQL Editor** → colle → **Run** (ces lignes ne font que **compter**, elles ne changent rien) :

  ```sql
  select
    (select count(*) from auth.users)            as comptes,
    (select count(*) from public.vinted_accounts) as comptes_vinted,
    (select count(*) from public.app_data)        as lignes;
  ```

  Note les trois nombres.
- [ ] **2.6** Va dans le **vrai** projet, **SQL Editor**, et colle **exactement la même requête** (elle ne fait que lire).
  Compare :
  - les nombres de la copie doivent être **proches** de ceux du vrai projet, un peu **plus petits** (la copie date de
    cette nuit : les inscriptions et lectures de l'extension d'aujourd'hui n'y sont pas) ;
  - une copie **vide**, ou très en dessous (moitié moins de lignes, des comptes en moins) : **anormal**. Ne supprime
    rien, garde la copie et dis-le à une session.
- [ ] **2.7** (facultatif, plus précis) Dans une session Claude, demande : « Lance la vérification de restauration entre
  la prod et `vrm-copie-essai` ». Elle te fera taper les clés **dans le terminal** (jamais dans le chat) et lancera
  `scripts/sauvegarde/verifier-restauration.mjs`, qui compare vendeur par vendeur **en lecture seule**, sans rien afficher
  de personnel, et vérifie à part les **numéros de rangement**.
- [ ] **2.8** La copie ne doit être branchée à rien : ne mets son adresse **ni dans Vercel, ni dans l'extension, ni dans
  le script Gmail**. Elle ne sert qu'à comparer.
- [ ] **2.9** **Supprime la copie** : projet `vrm-copie-essai` → **Settings** → **General** → tout en bas
  **Delete project** → tape son nom. ⚠️ Vérifie trois fois que c'est bien **`vrm-copie-essai`** et pas le vrai projet.
- [ ] **2.10** Envoie le résultat à une session (date, les trois nombres des deux côtés, « copie supprimée »).

---

## Si un jour il faut vraiment restaurer

- **Un seul client** a perdu des données : on ne restaure **jamais** toute la base. Une session Claude suit
  `docs/sauvegarde-restauration.md` §2 bis (l'export du vendeur, puis seulement SES lignes perdues, sans rien écraser).
- **Toute la base** est cassée : on refait d'abord la partie 2 (copie à part, vérifiée), et seulement ensuite on décide,
  avec une session, de restaurer sur place. Restaurer sur place rend VRM indisponible le temps de l'opération.

## Le rythme

- **Une fois par mois** et **avant chaque migration** (062, 063, 064…) : la partie 1 (15 min).
- **Une fois par trimestre** : la partie 2 complète.
