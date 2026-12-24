# 23 déc. 2026 — finitions eBay (branche `claude/finitions-ebay-23dec`)

Décisions de Julien du 23 déc. (« oui fais tout »). Branche partie de `claude/ebay-complet-23dec`, avec un vrai
`git merge` de `claude/ebay-gestion-23dec` et de `claude/ebay-innov-23dec`.

## 1. Numéros eBay : la coupure du 24 déc.
Déjà codée dans ebay-complet (`DEPUIS_AUTO_EBAY`, `src/ebay/numeroEbay.js`) : pour un vendeur qui a aussi Vinted, seules
les annonces eBay mises en ligne à partir du 24 déc. 2026 à 0 h (heure de Paris) reçoivent un N° automatiquement ; les
plus anciennes restent « à relier ». `scripts/audit-ebay-numero.cjs` la couvrait (E6) ; ajouté E6b (23 h 59 la veille ⇒
« à relier », minuit pile ⇒ N° neuf, la constante = 23 déc. 23:00 UTC) et deux mutations (`coupureDeplacee`,
`coupureIncluseAvant`).

## 2. L'horloge serveur des annonces « Prévues »
- **Avant** : une annonce « Prévue » (VRM la publie lui-même à l'heure, quand la programmation d'eBay est payante, pas sue
  ou au-delà de 3 semaines) ne partait que si l'app était ouverte sur eBay.
- **Maintenant** : `GET /api/ship-reminders?moment=ebayprevues` (route EXISTANTE, protégée par `cronAutorise` : le secret
  `CRON_SECRET` ou la clé `vrm_cron_secret` du Vault, jamais dans le dépôt). Règles : `api/_lib/ebay-prevues.js`
  (`passagePrevuesEbay`) ; règles partagées app/serveur : `src/ebay/prevuesHorloge.js`. Appel eBay sans HTTP interne :
  `actionEbayServeur` exportée par `api/ebay.js` (mêmes portes que la route : « Bientôt », accès vendeur, offre, marché,
  `gardeCreation`). Aucune 13e fonction.
- **Idempotent** : un identifiant d'envoi (UUID 32 hex) est RANGÉ par comparer-et-échanger AVANT l'envoi, eBay refuse un
  UUID déjà vu (488 ⇒ « déjà en ligne » relu) ; « déjà en ligne » n'est pris pour le nôtre que si l'identifiant était
  déjà rangé ; une lecture ratée (`lireDonnee` = undefined) n'écrit RIEN et compte un échec (la route répond 500) ;
  réponse muette ⇒ réessai, 6 au plus puis « incertain » (jamais une boucle).
- **Frais** : des frais > 0 sans SON accord rangé (`prevu.fraisOk`) ⇒ rien publié, « Pas publiée · frais ».
- **Notifications** (préférences existantes, catégorie `enligne`) : « En ligne sur eBay · titre (N° 12) » à la mise en ligne
  d'une prévue ET d'une programmée chez eBay (relue `Active` d'abord) ; « Pas publiée sur eBay · titre · raison ·
  Réessayer » UNE fois (`errNotifie`). Lien : eBay → Annonces, carte « Pas publiées » (Réessayer, Annuler).
- **Sélection** : l'app écrit `data.prochaine` (prochaine échéance, ms) sur `ebay_brouillons` ; le serveur ne lit que les
  lignes dues (`data->>prochaine=lte.<ms>`, projection `owner`).
- **Migration `supabase/migrations/075-prevues-ebay-cron.sql` — PAS APPLIQUÉE** (Julien la relit et l'applique) : tâche
  `vrm-ebayprevues`, `2-59/5 * * * *`, par `vrm_cron.appeler` de la 061 (prérequis ; erreur claire si absente). Aucun
  secret dans le fichier. Rejouable (ne retire que sa propre tâche).
- Audit : `scripts/audit-prevues-ebay-serveur.cjs` (49 verts ; rouge sur l'avant ; `--prouve` : 20 mutations).

## 3. « Délai de vente par site » retiré
`src/vitesseSites.js`, `src/VitesseSites.jsx`, `src/vitesse-sites.css`, les textes `vit.*`, la carte de Statistiques, le
bloc de la fiche et de « Publier ailleurs », l'audit et le banc d'origine, le « Quoi de neuf ». Garde :
`scripts/audit-sans-vitesse-sites.cjs` (rouge sur l'avant, 9 mutations). La calculette « Où vendre cet article ? »
(`src/ouVendre.js`, net après frais au prix qu'il saisit) n'est PAS touchée : c'est un calcul de frais, pas un classement
tiré des ventes — à retirer aussi si Julien l'entend comme « où ça se vend le mieux ».

## 4. « Meilleure heure » de la republication retirée
`src/meilleureHeure/` (MeilleureHeure, heures par compte de « Republier », publication de `vrm_heures_vente`),
`src/iaConseils/meilleuresHeures.js` (« Au meilleur moment », mode « meilleur » de Publier un groupe), textes `mh.*`,
`mhc.*`, `ia3.mm.*`, « Quoi de neuf ». Le champ date et heure (SON choix) reste. Garde :
`scripts/audit-sans-meilleure-heure.cjs` (rouge sur l'avant, 10 mutations). Audits adaptés : ext-conseils (H), idees-paires
(T), ia-trois-idees (H, G).
**Extension** : elle porte la même suggestion (5.777 `heuresvente` : `heuresVenteCarte`, « Choisir » sous Programmer) —
l'agent du train ext 18 la retire ; la ligne `vrm_heures_vente` reste en base telle quelle (l'extension servie la lit
encore, figée, jusqu'au train 18).

## 5. eBay → Gérer : plus de `window.prompt`
`src/ebay/gerer/FeuilleSaisie.jsx` (Feuille natif : portail, FermeAuRetour, Échap ; champ et boutons ≥ 44 px ; tr() en 5
langues) pour répondre à un avis (80 caractères, `LONGUEUR_EVALUATION`), nommer/renommer un rayon (35, `RAYON_MAX`),
proposer un prix sous une question (prix vérifié). Le bouton est éteint tant que la saisie n'est pas valable, avec la
raison ; la réponse publique garde SA confirmation. Audit : `scripts/audit-ebay-saisies.cjs` (11 mutations). Banc :
`scripts/bancs/ebay-gerer.cjs` (section S).

## Gestes de Julien
- Relire puis appliquer `supabase/migrations/075-prevues-ebay-cron.sql` (après la 061).

## Bancs (lancés en `BANC_PROPRIETAIRE=1` : eBay est « Bientôt » pour un client)
- `ebay-prevues-echouees` (nouveau) : 28 verts à 390 clair/sombre, 360×780, 1512. Il a trouvé un vrai défaut : Réessayer et
  Annuler coupés (« Rée », « Ann ») dans le pied aligné à droite, à toutes les largeurs. Corrigé dans
  `src/ebay/conseil-ebay.css` (pleine largeur, l'un sous l'autre si trop étroit) ; le contrôle M3 était rouge avant.
- `ebay-gerer` : 79 verts. Le banc d'ebay-gestion ne tournait pas : `rows()` absent, aucun compte relié, et des
  sélecteurs de confirmation qui ne correspondaient pas à la confirmation v4 (`data-confirmer-ok`, `data-v4d-secondaire`).
  Boutons de la feuille de saisie : 40 px à la souris, maintenant 44 px (`n-actions-cible`).
