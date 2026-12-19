# 19 déc. 2026 — « Technique et statistiques » (Réglages, propriétaire seul)

Demande de Julien (relayée) : « un vrai onglet statistique… l'utilisation de la base de données… le nombre
d'utilisations par utilisateur… absolument tout », puis : demande exceptionnelle attendue ⇒ entonnoir,
rétention, usage des fonctions, départs, revenus, et un panneau « Limites » qui dit ce qui casse en premier.

## Ce qui est livré

| pièce | fichier |
|---|---|
| Fonction SQL agrégée, propriétaire seul (brouillon, **pas appliquée**) | `supabase/brouillons/069-admin-technique.sql` |
| Route `GET /api/compte?mode=pilotage&quoi=technique` (pas de nouvelle fonction : 12/12) | `api/_lib/admin-technique.js`, `api/compte.js` |
| Écran Réglages → « Technique et statistiques » | `src/composants/AdminTechnique.jsx`, `admin-technique.css`, `src/i18n/langues/*/adminTechnique.js` |
| Audit EXÉCUTÉ (base jetable + vraie route) + `--prouve` (13 mutations) | `scripts/audit-admin-technique.cjs`, `scripts/_admin-technique-seed.sql` |
| Banc de rendu (390 / 1512, sombre / clair, base inventée) | `scripts/bancs/admin-technique.cjs` |

Cinq sections : **Limites** (10 plafonds : actuel / plafond, jauge, projection à 200 / 1 000 / 5 000 vendeurs,
« casse vers N », + les seuils déjà étudiés de `docs/capacite-3000.md`) · **Base** (taille, par espace,
familles de `app_data`, 15 plus grosses tables avec index et lignes mortes, connexions, requêtes les plus
coûteuses = opération + table seulement, tâches pg_cron = nom, horaire, dernier état, durée, échecs 7 j —
jamais la commande) · **Services** (Supabase : appels API/jour, sortie 7 j, offre ; Vercel : mises en ligne/jour
vs 100/24 h, appels serveur et transfert du mois ; e-mails reçus/jour, rangés, à vérifier, 503, mis de côté ;
notifications parties/refusées/silencieuses ; versions de l'extension, lectures/jour par site, budgets de
l'heure ; plantages/jour) · **Comptes** (une ligne par compte VRM, identifié par son e-mail comme dans
« Comptes » : poids en base, lignes, écritures et jours actifs 30 j avec courbe 14 j, lectures, actions du jour,
notifications, e-mails, sites reliés, extension, offre, dernière visite ; tri ; « Qui pèse le plus ») ·
**Produit** (entonnoir inscrit → extension → site relié → 1re lecture → 1re action → payant ; J1/J7/J30 ;
cohortes par semaine en carte de chaleur ; vendeurs actifs/jour ; appareils ; écrans et gestes (mesures de
terrain) ; ce qui s'écrit le plus ; argent : revenu mensuel, abonnés, essais, conversion, passages, départs,
comptes supprimés).

Le grand chiffre = **la première limite TECHNIQUE** (en vendeurs). Le contrat Vercel Hobby (gratuit = pas
d'usage commercial) est dit à part, sous le chiffre : il tombe au 1er abonné, quelle que soit la charge.

## Fiabilité des données (section « Fiabilité », ajoutée sur demande de Julien)
La section montre si les vendeurs ont vraiment des chiffres sûrs : la part de vendeurs aux chiffres sûrs par
notion, les raisons les plus fréquentes, un score par compte (colonne « Fiabilité » de la table des comptes,
avec ses notions faibles) et la tendance sur 30 jours. Les COMPTEURS sont produits côté app par le chantier
`claude/app-intelligente-19dec` ; cette route ne fait que lire et agréger.

**Format attendu de la ligne (v1)** : une ligne `app_data` par vendeur, `id = 'vrm_fiabilite'`, `owner` = le vendeur,
écrite comme les autres (withOwner) :
```
data = { v: 1, at: '<ISO>', jours: { 'AAAA-MM-JJ' (jour de Paris): { <notion>: { e: 'sur'|'partiel'|'perime'|'pas_su', r?: <raison> } } } }
```
- 30 jours au plus, la dernière photo du jour gagne ; `notion` et `raison` sont des CODES `/^[a-z][a-z0-9_]{0,40}$/`
  (ex. `ventes`, `benefice`, `colis`, `urssaf` ; `prix_achat_manquant`, `lecture_ancienne`) ; tout le reste est écarté,
  jamais un texte libre.
- Lu en projection `select=owner,jours:data->jours` ; le neutre et un compte inconnu sont écartés.
- Calcul (`assemblerFiabilite`) : par notion, le dernier jour de chaque vendeur ; score = sûr 1, partiel ½, périmé ou
  pas su 0 ; les 3 notions les plus faibles (pas su, puis périmé, puis partiel) ; tendance = moyenne du score des
  vendeurs mesurés ce jour-là (un jour sans mesure = « — », jamais 0). Aucune ligne ⇒ « — : pas encore mesurée ».
- Prouvé par `audit-admin-technique` D1–D5 (+ 2 mutations) et le banc (T1 fiabilité, T2 pas mesurée).

## Règles tenues
- La porte d'abord (`proprietaireInstallation`), 403 pour tout autre compte AVANT toute lecture ; la mémoire de
  5 min est derrière la porte (audit B1, B2b).
- Agrégats seuls : aucun titre, message, texte de requête, commande de tâche, agent utilisateur ; l'e-mail
  n'apparaît que dans la liste des comptes (déjà montré par « Comptes ») ; clés de compte FERMÉES (audit B5).
- Les jetons `SUPABASE_PAT` / `VERCEL_TOKEN` : côté serveur, chacun vers SON hôte, jamais renvoyés ni écrits
  au journal (audit C4–C6). Absents ⇒ « — » + le geste. 069 absente ⇒ « — : migration 069 à appliquer »,
  jamais 0 (audit C8 et banc T2).
- Projections scalaires, `lireTout`, aucun `select=data`, aucun `select=*`.

## Mesuré sur la vraie base (lecture seule, 19 déc.)
Base 258,7 Mo · 35 connexions / 60 · `public` 119 Mo (app_data 117,6 Mo, 19 050 lignes vivantes, 2 019 mortes) ·
`sauvegarde` 96 Mo (journal_ecritures 95,5 Mo, 498 856 lignes depuis le 30 sept., **jamais purgé**) ·
`realtime` 17,8 Mo · fichiers 184 (109,6 Mo) · familles : email 28,5 Mo (12 370), harvest_txn 11,2 Mo, studio 8 Mo
(5 lignes), harvest_conv 3,6 Mo, harvest_label 3,3 Mo, coffre 1,8 Mo · 12 tâches pg_cron toutes réussies
(8–114 ms) · requête la plus coûteuse : UPDATE app_data (11 628 appels, 296 ms en moyenne) · 11 comptes,
6 vendeurs actifs sur 30 j, 254 343 écritures sur 30 j · entonnoir 11 / 3 / 6 / 6 / 2 / 0 · Supabase Pro,
Postgres 17 · Vercel : 4 mises en ligne en 24 h, 0 erreur.

## Ce qui casse en premier (dit tel quel)
1. **Le contrat Vercel Hobby** : au **1er abonné payant** (usage commercial interdit en gratuit) — 20 $/mois.
2. **Le disque de la base** : 258,7 Mo pour 6 actifs ≈ 43 Mo par vendeur ⇒ les 8 Go inclus de Supabase Pro
   vers **≈ 200 vendeurs** (au-delà ça SE PAIE, rien ne s'arrête). Moteur : le journal des écritures (≈ 1,2 Mo
   par jour aujourd'hui, purge 048 pas appliquée) et les e-mails. Projection linéaire : un gros vendeur
   (Julien ≈ 5× la moyenne) la rend pessimiste.
3. **Le serveur Micro** : ≈ 300 vendeurs (étude `docs/capacite-3000.md`) — là, ça ralentit vraiment.
4. Appels serveur Vercel et sortie Supabase : **pas sus** tant que les jetons ne sont pas posés.

## Confidentialité — à décider par Julien
Les cohortes, J1/J7/J30, les vendeurs actifs par jour et « d'où ils écrivent » sont COMPTÉS dans
`sauvegarde.journal_ecritures` (le journal de sécurité/sauvegarde), en agrégats, sans jamais renvoyer un agent
ni un contenu. `public/legal/confidentialite.html` décrit ce journal pour la sécurité et la sauvegarde, pas
pour des statistiques d'audience : **une phrase est probablement à ajouter** (« des comptages agrégés
d'activité, sans contenu, pour le pilotage du service »). Aucun traceur tiers, aucun journal d'événements
nouveau : la 062 (`vrm_usage_jour`, déjà décrite) reste la voie pour l'usage fin des écrans.

## Gestes de Julien
1. Supabase → SQL Editor : coller `supabase/brouillons/069-admin-technique.sql`, Run (le bloc ESSAI dit
   « ESSAI OK »). Annuler : les deux `drop function` en tête du fichier.
2. Facultatif : Supabase → Account → Access Tokens, créer un jeton ; Vercel → Settings → Environment
   Variables : `SUPABASE_PAT`. Vercel → Account Settings → Tokens : `VERCEL_TOKEN` (et `VERCEL_PROJECT_ID` si le compte a plusieurs projets, `VERCEL_TEAM_ID` si le
   projet est dans une équipe). Ne jamais coller un jeton dans une conversation.
