# 22 déc. 2026 — « Administration » visible pour le propriétaire (`claude/admin-visible-22dec`)

## Le constat
Julien (propriétaire) ne voyait ni l'Administration ni la section « Propriétaire » de Paramètres. Mesuré en base (lecture
seule) : `vrm_reglages.proprietaire` = son compte, `public.vrm_acces()` rend `proprietaire` = `auth.uid()`. **La base est juste.**

## La cause (côté app)
`lireProprietaire` (src/App.jsx) lisait `/api/compte?mode=abonnement` **une seule fois**. Une réponse pas lue — 503
« Je n'ai pas pu lire ton abonnement » (`accesDe` ou `ligneDe` muets), 401 pendant un renouvellement de session, route lente
qui coupe (celle du propriétaire est la plus lourde : offres, mentions, webhooks Stripe, ouverture des paiements), réseau du
téléphone — rendait `null`, retombait sur la mémoire de l'appareil (vide là où la base n'avait jamais répondu) donc `false`.
`useEstProprietaire` gardait ce `false` tant que l'écran restait monté : aucun réessai, aucun autre écran prévenu.

## Ce qui change
- **Route légère** `GET /api/compte?mode=proprietaire` (api/compte.js `proprietaireSeul`) : `vrm_acces` seul, avec le jeton
  du vendeur ; pas su ⇒ 503, sans session ⇒ 401. Aucune fonction serverless de plus (12).
- **`lireProprietaire`** : route légère, puis celle de l'abonnement en secours ; **3 essais** (0, 1,5 s, 4 s,
  `PROPRIO_ESSAIS_MS`) tant que rien n'est LU ; la réponse prévient tous les écrans montés (`_ecoutesProprio`) ; « pas su »
  au bout ⇒ `null` et relecture au retour du réseau ou de l'app au premier plan ; `relireProprietaire` (« Réessayer »).
- **`useEstProprietaire` = `useProprietaireLu() === true`** : « propriétaire » seulement sur une réponse LUE de la base. La
  mémoire de l'appareil ne sert plus qu'aux consignes de panne (`proprioTri`, écran de panne) et au repli des parcours
  d'accueil (inchangés).
- **Entrée « Administration »** (sa demande : « plutôt dans les 3 petits points pour moi ») : en tête des Outils du Menu « ⋯ »
  au téléphone (tuile « Admin », un mot qui tient), en tête des Outils de la colonne de gauche à l'ordinateur
  (« Administration ») — `data-admin-menu`, propriétaire seul.
- **Écran `?tab=administration`** (src/admin/EcranAdministration.jsx, chargé à la demande) : onglets Pilotage
  (TableauProprietaire, sans son titre répété) · Usage (VueEnsemble + PilotageUsage) · Technique (AdminTechnique) ·
  Paiements (OuvrirPaiements) ; « Autres outils » ouvre Paramètres › Aide › Administration (signalements, demandes, avis,
  démo, galerie). En cours ⇒ « Je vérifie ton accès… » ; pas su ⇒ « Réessayer » ; pas propriétaire ⇒ « Réservé ».
- L'entrée « Administration » d'Aide dans Paramètres **reste** : elle porte les autres outils et les bancs
  `espace-demo` / `admin-animations` y passent. `allerAuReglage` sait rejoindre une sous-page v4.

## Preuves
Banc `scripts/bancs/admin-visible.cjs` (390 tactile et 1512, sombre) : A `true` ⇒ visible, ouvre l'écran, 4 onglets ;
B `false` ⇒ absente, l'écran dit « réservé » ; C 503 puis `true` ⇒ visible après réessai sans rouvrir ; D base muette +
mémoire « propriétaire » ⇒ absente. Rouge sur origin/main et par mutation `PROPRIO_ESSAIS_MS = [0]` (C rouge).

## Geste de Julien
Aucun (après la mise en ligne).
