# 5 déc. 2026 · VRM prêt pour des milliers de vendeurs — LE SERVEUR

Chantier en trois sessions (R8 la base, F8 le client, celle-ci le serveur : `api/*.js`, `api/_lib`,
crons, e-mails, push, eBay, Stripe). Vercel reste en Hobby (12 fonctions, 300 s avec Fluid).
Aucune écriture en production : tout est mesuré dans le code et par des bancs qui EXÉCUTENT les routes.

## 1. Ce qui est corrigé (sûr, local, prouvé)

| correctif | où | preuve |
|---|---|---|
| Les passages de 15 min (résumés groupés, veille eBay, « Vendu ! » des sites, remises, republication programmée) **tournent** : l'ordre change à chaque créneau, une **file** de 8 ouvriers remplace les paquets de 8 (un vendeur lent ne tient plus les 7 autres). Avant : ordre de la base + arrêt au budget ⇒ toujours les mêmes derniers vendeurs jamais servis. | `api/_lib/cron-lots.js` (`passerTour`, `creneauPassage`), `api/ship-reminders.js` | `scripts/audit-passages-tournants.cjs` P, S, R1-R2 (route `?moment=groupe`, 40 vendeurs, horloge simulée : sur `origin/main` 2 des 10 derniers servis en 4 passages, après 10/10) |
| `?moment=groupe` tient dans sa fonction : **échéance commune** de 240 s pour les quatre passages (avant 240 + 120 + 60 + 90 = 510 s dans une fonction coupée à 300 s), résumés ≤ 120 s pour laisser leur part aux remises, à la republication et aux ventes des sites. | `api/ship-reminders.js` (`GROUPE_ECHEANCE_MS`, `GROUPE_BUDGET_MS`) | même banc, R3 (avant : un vendeur commençait à 302 s) |
| Factures automatiques, alertes eBay, automatismes eBay : toujours un vendeur à la fois (plafonds d'eBay et d'envoi), mais l'ordre **tourne** à chaque passage (30 min / 1 h). | `api/_lib/factures-auto.js`, `ebay-alertes.js`, `ebay-automatismes.js` | même banc, T1-T3 (avant : 11/30 servis en une journée de passages coupés, après 30/30) |
| `/api/compte?mode=discord-deja` lit **toutes les pages** (avant `limit=1000` : au-delà de 1 000 vendeurs vérifiés, un Discord déjà porté répondait « pas trouvé »). Page ratée ⇒ « pas su ». | `api/compte.js` (`lireTout` de `pilotage.js`) | `scripts/tests/echelle-serveur.test.mjs` (fausse base qui coupe à 1 000 comme Supabase) |

Aucune règle métier changée : chaque passage garde ses mémos (aucun doublon), ses budgets et ses gardes.

## 2. Ce qui casse à 1 000 et 5 000 vendeurs (méthode : lecture du code, temps mesurés aux bancs, hypothèses dites)

Hypothèses : 10 s par vendeur au cron du matin avec de vraies données (60 à 100 requêtes Supabase,
eBay, transporteurs), 8 en parallèle ; 0,4 s par vendeur pour les passages légers ; 1 à 2 Ko par
ligne de registre d'e-mails ; 0,3 à 1 Mo par vendeur pour la sauvegarde.

| entrée | aujourd'hui | à 1 000 vendeurs | à 5 000 vendeurs |
|---|---|---|---|
| Cron du **matin** (Vercel 05:00, une fois par jour, curseur `cron_curseur_matin_{jour}`) | tâches globales 60-150 s, puis budget jusqu'à 240 s depuis le DÉBUT de la fonction | ≈ 8 × 120 s / 10 s ≈ **100-400 vendeurs par jour** : chacun servi tous les 3 à 8 jours (le curseur reprend le lendemain, rien n'est perdu, mais le rappel « à expédier » du matin arrive en retard) | tous les 12 à 40 jours |
| Cron du **soir** (18:00) | idem, et la sauvegarde (90 s) passe AVANT | pire que le matin | idem |
| `soir&passage=heure`, `reveil` (curseur par heure / demi-heure) | ≈ 20 vendeurs/s | ≈ 50 s, tient | ≈ 250 s : dépasse le budget ; le reste est perdu (curseur du créneau) |
| `groupe` (15 min) | corrigé (échéance commune, ordre tournant) | « Vendu ! » des sites ≈ 700 vendeurs par passage en 90 s | 2 000 vendeurs ayant une vente ailleurs × 6 lectures × 96 passages ≈ **1,15 M requêtes/jour** |
| `colis` (15 min) | 13 requêtes globales filtrées sur `meta->>` puis ≤ 200 vendeurs, 4 en parallèle, 100 s | ≈ 80 vendeurs utiles par passage | les 13 balayages de `app_data` (≈ 50 pages chacun) — à indexer (R8) |
| `sauvegarde` (02:23, 200 s, et 90 s le soir) | un vendeur à la fois, `select=id,data` (lignes entières, `main` compris) | ≈ 150-290 vendeurs par jour : jamais complète | **1,5 à 5 Go d'égress par jour** (plan gratuit : 5 Go par MOIS) |
| `email-inbound` : `lireRegistreEmails` à CHAQUE e-mail de la boîte collective | toutes les lignes `vrm_email_owners` (`select=owner,data`, pages de 500) + les preuves | ≈ 1-2 Mo par e-mail | **5-10 Mo par e-mail** ; à 20 000 e-mails/jour ≈ 100-200 Go/jour d'égress, et le délai de 20 s ⇒ tout part en quarantaine |
| automatismes / alertes eBay, factures | un vendeur à la fois, 100 s, ordre tournant (corrigé) | ≈ 20-100 vendeurs par passage | idem : la couverture se compte en heures |

## 3. Ce qui demande une décision (proposé, PAS fait)

1. **Relancer le matin et le soir dans la journée.** Le curseur et le bail rendent une relance sûre
   (un vendeur fait ne repasse pas, deux passages ne se chevauchent pas). Proposition : un workflow
   GitHub qui appelle `/api/ship-reminders` (matin) toutes les 30 min de 05:00 à 08:00, et `?moment=soir`
   de 18:00 à 20:00 ⇒ ×7 la capacité sans changer de plan. À décider : l'heure limite d'un rappel
   « du matin » (au-delà, il n'a plus de sens).
2. **Sortir la sauvegarde du cron du soir** (elle mange 90 s des 240) et la rendre **incrémentale**
   (seulement les lignes dont `data.capturedAt`/`rev` a changé depuis le manifeste d'hier) : diviserait
   l'égress par 10 à 50. Décision : format de la sauvegarde (aujourd'hui une photo complète chiffrée par
   jour) et plan Supabase (Pro : 250 Go d'égress).
3. **Le registre des e-mails par adresse.** Aujourd'hui `lireRegistreEmails` lit le registre de TOUS
   les vendeurs à chaque e-mail. Deux voies : (a) une table `email_adresses(adresse PK, owner, prouvee)`
   remplie par la base (déclencheur sur `vrm_email_owners` et les preuves) — une lecture par e-mail,
   indexée ; (b) un cache en mémoire de 60 s dans la fonction (simple, mais une adresse prouvée il y a
   moins d'une minute part en quarantaine réclamable). Recommandation : (a), avec R8.
4. **Les créneaux `reveil` et `soir-heure` au-delà de 4 000 vendeurs** : un curseur qui survit au
   créneau (reprendre en tête au créneau suivant ceux qui n'ont pas été vus) — à décider avec la règle
   « un rappel personnel en retard d'une demi-heure vaut-il mieux que pas de rappel ? ».
5. **Un vendeur abandonné à 60 s continue de tourner** (`borne` de `cron-lots.js` n'annule pas son
   travail) : la concurrence réelle contre Supabase et les transporteurs dépasse 8. Proposition : passer un
   `AbortSignal` à `traiter` et le relayer jusqu'à `fetchAvecDelai` (gros changement transversal, à faire
   en un lot dédié).
6. **Plan Vercel.** En Hobby, la seule marge est le nombre d'appels (GitHub Actions) et les 300 s par
   appel. Passer en Pro (crons toutes les minutes, 800 s, 40 crons) rendrait inutiles les points 1 et 4 ;
   à décider avec le coût.
7. **Le travail du matin par vendeur** (60-100 requêtes, dont listes de commandes complètes
   `harvest_%_orders_sold` et `listings.items`) : à projeter davantage (résumés posés par l'extension),
   avec R8 pour les index `meta->>`.

## 4. Ce qui est déjà solide (vérifié dans le code)

- Toutes les lectures « de tous les vendeurs » du serveur passent par `fetchPaginated`/`lireTout`
  (`Range`, ordre stable, « pas su » au-delà du plafond) — sauf `discord-deja`, corrigé ici.
- Cron du matin/soir : curseur par jour (reprise sans doublon ni trou), bail `cron_bail_{moment}`
  (deux exécutions ne se chevauchent pas), temps borné par vendeur, ordre tournant chaque jour.
- Envois : mémos réservés par comparer-et-échanger AVANT l'envoi (`reserverDedup`), une écriture ratée
  ⇒ rien n'est envoyé.

## 5. Les décisions du 5 déc. (Julien, par la coordinatrice) — ce qui est livré

| lot | décision | livré | preuve |
|---|---|---|---|
| 3 | registre e-mail par adresse, table `email_adresses` remplie par la base (R8, contrat validé §3.11 de `2026-12-05-echelle-base.md`) | route : UNE lecture indexée quand le marqueur `email_adresses_pret` (version 1) est posé ; sinon l'ancienne lecture ; lecture ratée ⇒ 503 | `scripts/audit-registre-indexe.cjs` : 5 000 vendeurs inventés, équivalence exacte sur 906 adresses, une lecture < 2 Ko par e-mail, replis (marqueur absent, autre version, 404, 503) |
| 2 | sauvegarde sortie du soir, incrémentale, photo complète hebdomadaire répartie | `api/_lib/sauvegarde-quotidienne.js` : incrément = lignes `updated_at >` dernière lecture − 10 min + liste des ids ; seulement si le marqueur `app_data_maj_fiable` (déclencheur de R8) est posé, sinon photo complète ; `restaurerVendeur` ; GitHub 02:23 + reprise 03:23 | `scripts/audit-sauvegarde-incrementale.cjs` : 12 jours × 21 vendeurs, restauration = état réel (modifs, suppressions, créations, transaction validée en retard) |
| 1 | relances GitHub matin 05:00-08:30 et soir 18:00-20:30, rappel du matin sauté et noté après 9 h | `?relance=1` (aucune tâche globale, fenêtre à l'heure de Paris : matin 5 h-10 h, soir 18 h-21 h 30), `relances-matin.yml`, `relances-soir.yml` | `audit-colis-heure` §1b |
| 4 | curseur qui survit au créneau ; rappel perso > 30 min de retard DÛ AU SERVEUR sauté et noté | `passerVendeurs({ precedent })` : les oubliés du créneau d'avant en tête ; `partagerRetardServeur` (heures calmes et rattrapage après panne : règle d'avant) | `audit-cron-lots` L5, `audit-rappels-perso` B20-B24 |

| 5 | concurrence réelle ≤ 8, sans annulation dure (variante validée) | `passerVendeurs` : un ouvrier dont le vendeur est abandonné ne prend pas le suivant tant que ce travail n'a pas fini (dans le budget) | `audit-cron-lots` L6 (50 en vol avant, ≤ 8 après) ; `audit-colis-heure` §1c (rien deux fois, lecture coincée libérée par son délai) |
| 7 (balayages) | `famille` de la 054 (R8) derrière une garde | `colis-frequent.js` : `famille=like.<préfixe échappé>*` AJOUTÉ à l'`id=like.` d'origine, seulement si la colonne répond | `audit-colis-famille` : mêmes lignes sur 67 formes d'identifiants ; seule différence possible = un artefact du joker `_` qu'aucun code n'écrit |

Restent : lot 7 (résumés par vendeur posés par l'extension, après R8) ;
côté base (R8) : la table `email_adresses` + son marqueur, le déclencheur `updated_at` + le marqueur `app_data_maj_fiable`.
Tant qu'ils ne sont pas posés, la route et la sauvegarde font exactement comme avant.
⚠️ Constaté, pas de ce chantier : la mutation « échec noté fait » d'`audit-cron-lots --prouve` a une ancre périmée (déjà sur `main`).
