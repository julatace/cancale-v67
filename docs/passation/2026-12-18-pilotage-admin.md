# 18 déc. 2026 — « Pilotage » : comment VRM est utilisé (propriétaire seul)

Demande de Julien : « une vue globale de mon application … les heures de connexion, le temps moyen qu'un
utilisateur passe, la satisfaction, s'il utilise plus Vinted, les messages aux favoris, combien de ventes il
fait après avoir envoyé un message au favori grâce à VRM … est-ce que plus de boutons sont utilisés ou pas »,
puis « pas un tableau de bord de base … inspire-toi de Ma journée ». Branche `claude/pilotage-admin-18dec`.

## Ce qui est mesuré

Chaque vendeur (pas le propriétaire, exclu deux fois : l'envoi rend « compte: false », la lecture retire son
pseudonyme) envoie un paquet du jour, rangé sous un **pseudonyme** (HMAC du serveur, `api/_lib/usage-pilotage.js`
`pseudoUsage`) dans `vrm_usage_jour (pseudo, jour, d)`, additionné côté base (`vrm_usage_ajouter`).

| mesure | clé du paquet | d'où | écran |
|---|---|---|---|
| minutes actives par heure de Paris (≤ 60) | `m` | activité (toucher, clavier, défilement) dans les 3 dernières minutes, comptée une fois par minute pour tous les onglets | carte de chaleur jour × heure, « par session », « par vendeur et par jour » |
| sessions (> 30 min sans activité = nouvelle) | `s` | idem | « Par session », « Sessions · 30 jours » |
| écrans ouverts | `f` | `noterEcranUsage(tab)` (liste fermée `ECRANS`) | fonctions, sites, parcours |
| boutons touchés | `b` | `cleBouton(el)` : `data-geste`, `data-n-plus-entree`, `data-reglage-*`, clés d'`<Actions>` — liste FERMÉE `src/usage/boutons.js` (186, refaite par `node scripts/usage-boutons.cjs --ecrire`) | plus touchés · jamais touchés (n sur 186) |
| étapes de parcours | `e` | `noterUsage` : `fav-ouvert`, `fav-lance`, `repub-lance`, `scan-ouvert`, `scan-lu`, `satisfaction-vue`, `satisfaction-repondue` | Parcours (favoris, republier, premiers pas, satisfaction) |
| erreurs de l'app | `r` | `error` / `unhandledrejection` (un nombre) | « Erreurs dans l'app » |
| appareil, langue, version de l'extension | `a`, `l`, `x` | largeur + toucher ; `vrm_langue` ; extension (ordinateur seul, « aucune » sinon) | feuille « Temps passé », Extension |
| favoris → vente | — (rien de nouveau ne part) | calculé à la LECTURE sur les données déjà au serveur : la file des messages (`favoris_file_*`, `itemId`, `envoyeLe`) et les transactions (`meta->>item_id`, vente du côté vendeur, état non vide, pas annulée), **par identité** (même n° d'annonce, vendue dans les 30 jours après le message), jamais par ressemblance ; le taux ne compte que les messages de plus de 30 jours (sinon il serait biaisé) | case « Favoris → vente » + feuille |
| satisfaction | — (existante) | `vrm_satisfaction` (note 1–5 après 14 jours, une fois, `src/satisfaction.js`), agrégée par `agregerNotes` | case « Satisfaction » + feuille |

**Jamais** : un titre, un prix, un pseudo, un message, une adresse, une URL, un texte de bouton. Le corps est
borné (6 000 octets, 80 boutons, minutes ≤ 60) et refait par `normaliserUsage` des deux côtés.

## Le choix du consentement : allumé par défaut, coupable d'un toucher

Défendable comme **mesure d'audience exemptée** (art. 82 loi Informatique et Libertés, lignes directrices
CNIL 2020 et sa fiche « solutions de mesure d'audience ») : finalité limitée à la mesure d'audience de VRM et à
son amélioration ; premier tiers (aucun outil extérieur) ; seulement des **statistiques agrégées** montrées
(le propriétaire ne voit jamais une ligne par personne) ; pseudonyme, aucun recoupement du traceur avec
d'autres traitements (la conversion favoris → vente est calculée sur des données déjà au serveur, sans le
pseudonyme) ; conservation **13 mois** (purge chaque nuit, `vrm_usage_purger`, pg_cron) ; information
(politique de confidentialité + cookies, « Quoi de neuf ») ; **opposition simple** : Réglages → « Aider à
améliorer VRM » (`vrm_usage_aide` = `{ on: false }`, synchronisé entre appareils ; couper efface aussi le
paquet en attente). Un choix illisible vaut « coupé ». Si Julien préfère un accord explicite, il suffit de
rendre `usageAutorise()` faux sans choix posé (`src/usage/collecte.js`) — rien d'autre ne change.

## Coût

Un paquet par appareil au plus toutes les 5 minutes (et à la fermeture, `sendBeacon`), jamais une écriture
par toucher ; 30 paquets / heure / pseudonyme au plus côté serveur (429) ; la collecte est chargée à la
demande 4 s après l'ouverture (`import('./usage/collecte.js')`), ne démarre pas en démo ni sous un robot
(`navigator.webdriver`). Lecture du tableau : une requête projetée par source, 3 min en mémoire derrière la porte.

## Les fichiers

`src/usage/regle.js` (règle pure) · `src/usage/collecte.js` (navigateur) · `src/usage/noter.js` ·
`src/usage/boutons.js` (généré) · `api/_lib/usage-pilotage.js` · `api/compte.js` (`mode=usage` POST,
`mode=pilotage&quoi=usage`, effacement à la suppression du compte) · `supabase/migrations/062-usage-pilotage.sql`
(PROPOSÉE) · `src/composants/PilotageUsage.jsx` (écran) · `src/natif/v4.css` (fin : chaleur, barres) ·
`src/ecrans/Reglages.jsx` (entrée « Pilotage » propriétaire seul, interrupteur) · `src/i18n/langues/*/pilotage.js` ·
`public/legal/confidentialite.html`, `cookies.html`.

## L'écran

Le langage de Ma journée, tel quel (`GrandChiffre`, `DuoCases`, `Lab`, `ListeChiffres`, bâtons
`n-v4-ind-*`, `Feuille`) : le grand chiffre « Actifs aujourd'hui » (+ écart avec il y a 7 jours, 7 j / 30 j
dessous), 30 bâtons à toucher (aujourd'hui à l'encre), quatre cases (Par session · Fonctions utilisées n/17 ·
Favoris → vente % · Satisfaction x/5), chacune ouvre sa feuille ; Parcours (« n % au bout ») ; Extension
(versions, erreurs). « Pas su » = « — » et la raison (« Migration 062 pas encore appliquée »).

## Les preuves

- `node scripts/audit-pilotage-usage.cjs` : exécute la VRAIE collecte dans un faux navigateur (aucun contenu
  ne part, clés fermées, paquet borné, 5 min d'écart, interrupteur coupé ⇒ rien et paquet effacé, illisible
  ⇒ coupé, sans session ⇒ rien, robot ⇒ pas démarrée, liste de boutons à jour) puis lance
  `node --test scripts/tests/usage-pilotage.test.mjs` (route d'envoi, porte du propriétaire AVANT toute
  lecture, assemblage, conversion par identité, purge).
- Mutations, toutes rouges : boutons hors liste acceptés (R2) ; interrupteur ignoré (C4) ; porte ouverte (L1) ;
  identité ignorée dans la conversion (L3).
- Migration 062 essayée sur un Postgres 16 local : somme des paquets, purge à 395 jours, refus d'un pseudo
  invalide, `anon` refusé en lecture, `authenticated` refusé à l'exécution, `service_role` autorisé.
- Banc `scripts/bancs/pilotage-usage.cjs` (données INVENTÉES) : U1 écran lu (grand chiffre servi, 30 bâtons,
  4 cases, chaque feuille), U2 table absente ⇒ « — », U3 route refusée ⇒ « — », V1 vendeur : pas d'entrée,
  interrupteur allumé puis coupé d'un toucher ; 390 et 1512, clair et sombre.

## Ce que Julien fait

1. **Appliquer la migration 062** : Supabase → SQL Editor → coller tout
   `supabase/migrations/062-usage-pilotage.sql` → Run. Elle crée la table (RLS fermée, service seul), les
   trois fonctions et la purge de nuit. Annulation : en tête du fichier. Tant qu'elle n'est pas appliquée,
   les envois répondent 503 (rien n'est perdu côté vendeur, le paquet est rejeté puis effacé) et l'écran dit
   « Migration 062 pas encore appliquée » ; favoris → vente et satisfaction marchent déjà.
2. (Facultatif) poser `VRM_USAGE_SEL` sur Vercel (une longue chaîne au hasard) : le sel des pseudonymes ;
   sans lui, il est dérivé de la clé de service. Le changer plus tard recommence les pseudonymes (les
   « actifs » repartent de zéro, rien d'autre).
3. Regarder : Réglages → Pilotage.
