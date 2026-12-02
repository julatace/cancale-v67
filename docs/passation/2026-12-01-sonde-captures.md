# 1er déc. 2026 — La sonde des captures : plus jamais 8 jours sans ventes sans alerte (lot sonde-captures)

Branche `claude/sonde-captures`. La réparation de la panne des commandes elle-même (PR #1623, puis l'adaptateur)
n'est PAS touchée ici.

## ÉTAT À LA REPRISE

- **Livré** : la sonde serveur (alerte au propriétaire), l'état public dans `/api/sante`, la ligne d'état des
  écrans Ventes / Achats / Argent / Messages, le panneau « Lectures de Vinted » du propriétaire.
- **PR ouverte, NON fusionnée** : consigne de Julien du 1er déc. au soir (« ne fusionne rien tant que l'autre
  session n'a pas fini »). La PR est prête : à fusionner sur son feu vert.
- **Aucun geste de Julien requis** pour la notification (elle passe par le journal des alertes existant). L'e-mail
  ne part que si `RELANCES_SMTP_*` + `RELANCES_EXPEDITEUR` sont posés (déjà dans ses gestes attendus).

## Ce qui a été mesuré (base de production, lecture seule, projections scalaires)

| type (`harvest_{uid}_…`) | comptes actifs qui l'ont | écrits < 24 h |
|---|---|---|
| `orders_sold` | 5 | **0** (dernier : 23 nov. 07:13) |
| `orders_purchased` | 5 | **0** |
| `billing` | 7 | 7 |
| `notifications` | 6 | 6 |
| `profile`, `listings`, `inbox` | 7 | 7 |
| `feedbacks` | 7 | 5 ⇒ **écarté de la règle** (pas relu à chaque visite) |

`seen_urls.reponses` sur 7 jours : `GET /api/v2/my_orders` = 404 sur 8 comptes sur 9 ; tout le reste en erreur
n'apparaît que sur UN compte (catalogue, `last_login`, `nearby_drop_off_points/{id}`). La règle ci-dessous sonne
donc sur la panne réelle, et sur rien d'autre.

## La règle (api/_lib/sonde-captures.js, pure, et son passage injecté)

- **Compte actif** : un de ses 7 types (ventes, achats, annonces, profil, boîte, porte-monnaie, favoris) écrit
  depuis moins de 24 h (`meta->>capturedAt`, sinon `updated_at` — la règle `harvestTs`).
- **Type muet** : au moins 2 comptes actifs qui ont DÉJÀ eu ce type, aucun ne l'a reçu depuis 24 h.
- **Adresse morte** : dernière réponse 404/410 sur au moins 2 comptes dans les 72 h ET plus de comptes en erreur
  qu'en succès — ou `lecture_commandes_absentes_*` (ext. 5.485.0, `ext_appareil_*.diag`) dans 2 navigateurs.
  Une adresse qui finit par `{id}` n'est jamais jugée (un objet parti, pas une adresse).
- **Pas su** : une lecture ratée (lignes, `seen_urls`, appareils, l'état lui-même) ⇒ rien jugé, rien écrit, rien
  envoyé ; moins de 2 comptes ⇒ « pas su » pour ce type.
- **Une fois par jour et par problème** : l'état `sonde_captures` (propriétaire NEUTRE, comparer-et-échanger sur
  `rev`) est écrit AVANT l'envoi ; pas écrit ⇒ rien envoyé. Un problème réglé qui revient se redit.
- **Envoi** : le journal des alertes de production (nouveau type `captures`, « Lectures de Vinted », avec son
  interrupteur dans Paramètres → Tout va bien ?), donc une notification `signalement` au propriétaire seul ;
  e-mail au propriétaire si l'envoi est configuré (`configurationRelances`, adresse confirmée).
- **Quand** : cron du matin ET du soir (`api/ship-reminders.js`, pas une 13ᵉ fonction).

Texte réel produit sur la forme du 1er déc. : « Lectures de Vinted en panne — Les ventes et les achats ne sont
plus lus depuis le 23 nov. : Vinted a changé une adresse (/api/v2/my_orders répond 404 sur 8 comptes). »

## Ce que voient les écrans (src/etatLecture.js, src/EtatLecture.jsx)

Au-dessus de Ventes, Achats, Argent (`compta`) et Messages, UNE ligne quand il y a quelque chose à dire :
- **panne connue** (la sonde, `/api/sante` → `captures.pannes`, pour TOUS les clients) : « Lecture des ventes
  indisponible depuis le 23 nov. On s'en occupe. » ;
- **jamais lu** (compte relié, ligne de ce type absente) : « Ventes en cours de lecture : ouvre Vinted sur
  compte_x. » ;
- rien sinon : tout lu, aucun compte (l'écran le dit déjà), ou « pas su » (l'écran dit déjà « pas lu »).
Projection périmée (> 36 h) ⇒ ne dit rien. Lectures : `id`, `meta->>capturedAt` seulement, gardées 60 s.
« Favoris » de la demande = la cloche (`notifications`) : il n'y a pas d'écran Favoris dans l'app (ils vivent dans
le panneau de l'extension) ; leur état est dit sur Messages (avec la boîte).

Le propriétaire voit en plus, dans Tout va bien ? → Alertes : « Lectures de Vinted », chaque type avec sa
dernière écriture ou « plus lues depuis le … », et les adresses en 404 (`?mode=alertes` → `captures`).

## Preuves

- `node scripts/audit-sonde-captures.cjs` : EXÉCUTE `_banc.sondeDesCaptures` d'`api/ship-reminders.js` (vrai
  journal des alertes, fausse base PostgREST, aucune vraie notification, aucun vrai e-mail, aucun réseau) :
  25 verts — une alerte la 1re fois, muet au 2e passage, redit le lendemain, muet si tout va bien / pas su
  (3 lectures + état) / un seul compte / 404 sur `{id}` / état pas écrit ; adresse seule et compteur des
  navigateurs sonnent ; projection publique sans compte ni adresse, muette si périmée.
- `--prouve` : **9/9 mutations rouges** (pas su jugé, chaque passage, envoi sans mémo, un seul compte, objet jugé,
  type ignoré, état illisible ignoré, périmé dit, cron débranché).
- Sur `origin/main` : le module et `_banc.sondeDesCaptures` n'existent pas ⇒ rouge.
- `scripts/audit-sante-publique.cjs` porté sur la règle : `captures` ajouté aux clés publiques (des types et des
  dates), 12 verts.
- Banc `scripts/bancs/compte-neuf-lectures.cjs` (390 tactile / 1512, clair / sombre ; N neuf, P panne, O tout lu,
  X pas su ; Ventes, Achats, Argent, Messages) : **184 verts, 0 rouge**. Sur `origin/main` (git archive, banc copié
  dedans) : **8 rouges** (aucune ligne d'état). Captures regardées : un double point « 23 nov.. » vu et corrigé
  (le banc le contrôle désormais). Sur un compte neuf, l'état vide de Ventes dessous dit encore « tes ventes n'ont pas
  pu être lues » (le repli du relais serveur, inchangé) : la ligne du haut donne la vraie raison et le geste.

## Audits portés sur la règle (2 déc.)

- `audit-memoire-locale` : `src/memoireLocale.js` reste le premier import d'App.jsx (la ligne d'état est chargée à la
  demande, `aLaDemandeDiscret`, hors du démarrage).
- `audit-signalement`, `audit-abonnement`, `audit-confiance`, `audit-sante-publique` : `/api/sante` lit AUSSI la ligne
  bornée `sonde_captures` (neutre, `limit=1`, PROJETÉE : `at`, `actifs`, `types`, `adresses`) et rend `captures` (types et
  dates, aucun secret). `captures` est écrit en abrégé (`captures,`) : `scripts/verifier-production.mjs` prend chaque
  `clé:` du corps pour un oui/non — sans ça, le contrôle de la production aurait rougi après la fusion.
- `audit-rappels-paire` : la sonde lit `harvest_*_orders_purchased` en scalaires (`cap:meta->>capturedAt`) ; elle est
  jugée à part (jamais `select=data`, jamais le corps), la lecture des achats d'un vendeur reste la projection `my_orders`.
- Budget de vitesse : Ma journée 2 007 ≤ 2 008 Ko (inchangé) ; Ventes appareil neuf relevé de 1 966 à 1 969 Ko
  (commit « budget-vitesse : relever ventes », raison dans `releves`).
- Rouges vus aussi sur `origin/main` (sans lien) : `audit-vc-accepter-offre` (intermittent), `audit-facturx`, `audit-safari`.

## Ce qui reste

- Le lendemain de la réparation (#1623 puis l'adaptateur), la sonde dira « ok » seule ; rien à défaire.
- Si Vinted change une AUTRE adresse de capture, ajouter son chemin à `ADRESSES_TYPES` pour que l'alerte la relie
  à son type (sans ça, elle sonne quand même, en « adresse morte »).
