# 23 déc. 2026 — « Voir comme » (branche `claude/voir-comme-23dec`, partie de `claude/achats-sans-kops-23dec`)

## Les mots de Julien
« J'aimerais bien, dans l'extension ou dans mon application, mettre un mode gratuit, 9,99, 19,99 et 24,99. Comme ça, en
gros, je vois comment le site est en fonction de toutes les offres. Pour voir s'il y a pas de bug. » — « On est que sur
mon compte administrateur. »

## Ce qui est fait
- **Serveur** (`api/_lib/voir-comme.js`) : la vue voyage dans l'en-tête `x-vrm-voir-comme` (gratuit · extension ·
  pro · illimite · createur · ancien). **Guichet** en tête de `api/compte.js` : `vrm_acces` lu au nom de la session doit
  dire propriétaire (le contrôle de l'Administration) ; sinon **403 `voir-comme`**, vue inconnue 400, base muette 503.
- Pendant la vue, `accesDe` / `accesDeRequete` rendent l'accès d'un client (`proprietaire: false`, `voirComme`) ;
  `planServeur(…, { simule })` rend le plan de la vue sans rien lire ; `mode=abonnement` répond avec une ligne
  d'abonnement simulée (payante : vivante 30 j ; ancien : résiliée il y a 10 j), quotas `quotasSimules` (0, `simule`),
  `voirComme` ; `decisionServeur` applique le plan (un geste hors offre est refusé pour de vrai) mais ne prend **ni
  place de compte ni quota**. Aucune écriture Stripe (route GET, `client_stripe: null`). L'Administration se ferme pendant
  la vue (comme pour un client).
- **App** (`src/abonnement/voirComme.js`, `VoirComme.jsx`) : vue rangée sur l'appareil (`vrm_voir_comme`), liée à
  l'uid de la session (autre session ou déconnexion ⇒ effacée), **2 h** puis arrêt seul ; l'en-tête ne part que vers
  `/api/` de la même origine ; un 403 `voir-comme` l'efface. Bande fixe en haut de chaque écran « Vue : client 9,99 € —
  Revenir à mon compte ». Choix dans l'Administration et Paramètres → Réglages avancés (propriétaire seul). `tr()` 5 langues.
- Les montants de l'app viennent de la base (Supabase) et sont fermés par le plan que le serveur répond : avec la vue
  9,99 €, Argent est remplacé par la carte d'offre et les sommes ne sont jamais rendues (lot achats-sans-kops).

## Vérifications
- `scripts/audit-voir-comme.cjs` : exécute la vraie route contre un faux Supabase — client qui force ⇒ 403 (abonnement,
  proprietaire, permis) ; propriétaire en 9,99 ⇒ plan extension, calculs et bots fermés ; 19,99 ⇒ ouverts ; ancien,
  créateur ; geste de bot refusé en 9,99, permis en 19,99 ; quota simulé ; aucune écriture en base ni Stripe.
  4 mutations (guichet retiré, propriétaire non vérifié, vue ignorée par planServeur, quota décompté) ⇒ rouges.
- `scripts/bancs/voir-comme.cjs` (390 sombre) : bande, en-tête, Argent fermé, vrai « Vendu » nulle part (DOM, réseau),
  retour ⇒ tout revient, expiration, une capture par vue.

## Ce qui reste
- **Extension** : le même choix dans le panneau n'est PAS fait. Il faut, dans `background.js`, poser l'en-tête sur
  `ABONNEMENT_API` et `mode=permis` depuis `chrome.storage.local.vrm_voir_comme` (+ vider le mémo `PERMIS_CLE` au
  changement) et un sélecteur dans le panneau, visible si `mode=abonnement` dit propriétaire ; version à demander au
  train extension. Le serveur l'accepte déjà (même guichet).
- Le widget iPhone (`api/widget.js`) et `api/ebay.js` ne lisent pas la vue.
- 24,99 € (`illimite`) est simulable même si l'offre est « Bientôt » à la vente.
