# 1er déc. 2026 · Lot C — Formule annuelle « 2 mois offerts » (`claude/formule-annuelle`)

Julien (validé le 1er déc.) : Solo et Pro annuels = 10 × le mensuel ; choix Mensuel/Annuel à l'abonnement et dans
Paramètres ; passage de l'un à l'autre par le portail Stripe ; le code prêt même sans prix Stripe : sans prix annuel,
l'option reste CACHÉE (jamais un bouton mort).

## Ce qui est fait
- **Une seule valeur** : l'année = prix du mois × `MOIS_PAYES_ANNUEL` (10, `api/_lib/plan-regle.js`) — Solo 169,90 € / an,
  Pro 199,90 € / an (`PRIX_SOLO_ANNUEL_CGV`, `PRIX_PRO_ANNUEL_CGV`, `api/compte.js`).
- **Serveur** (`api/compte.js`, aucune 13ᵉ fonction) : `offreAnnuelle(plan)` lit le prix Stripe par clé de recherche ; ouvert
  seulement s'il existe, est actif, en euros, par an, et vaut exactement 10 × le mois — ET si le mensuel du même plan est
  ouvert. `mode=abonnement` rend `offres.solo.annuel` / `offres.pro.annuel` ({ ouvert, texte, moisOfferts } ; raison et
  prix de Stripe au propriétaire seul). `mode=checkout` accepte `intervalle: 'annuel'` (fermé ⇒ 503, jamais un mensuel à
  la place ; autre valeur ⇒ 400). `mode=changer-plan` garde l'année (Solo annuel → Pro annuel). Le supplément « compte
  Vinted de plus » (mensuel) est refusé sur un Solo annuel (Stripe ne mêle pas deux rythmes). `mode=portail` +
  `flux: 'formule'` ouvre la page de gestion directement sur le changement d'offre (`flow_data.subscription_update`), repli
  sur la page ordinaire si le portail n'est pas réglé. `pilotage` nomme « Solo annuel » / « Pro annuel ».
- ⚠️ **Décision prise pour ne changer aucune règle de gain** : à l'année, NI le −10 % du filleul NI un coupon partenaire
  (ils sont écrits « sur le 1er mois » ; posés sur une facture annuelle ils retireraient 10 % d'une année entière). L'app le
  dit sous « Annuel » au filleul (« La remise de ton parrain vaut pour le mensuel »). Le parrain garde ses 20 % de chaque
  facture payée (règle inchangée). **À faire valider par Julien.**
- **App** : `ChoixFormule` (Mensuel | Annuel + « À l'année : 169,90 €, soit 2 mois offerts ») avant « S'abonner » (pas
  d'abonnement, abonnement terminé) ; abonné au mois ⇒ groupe « Formule » « Passer à l'année · 169,90 € / an · 2 mois
  offerts » ; à l'année ⇒ « Formule annuelle · Changer de formule » (les deux ouvrent la page de gestion Stripe).
- **CGV du 1er décembre** (`CGV_VERSION = '2026-12-01'`) : paragraphe « Formule annuelle ». Audits qui lisaient la date
  du 29 nov. portés sur la nouvelle (`audit-lancement` accepte « 1er »).
- Quoi de neuf `formule-annuelle-prete` (propriétaire seul tant que les prix n'existent pas).

## GESTE DE JULIEN — Stripe (aucun secret)
1. Stripe → Produits → produit « VRM » (Solo) → Ajouter un prix : **169,90 €**, récurrent, **annuel**, clé de recherche
   **`vrm_solo_annuel`**.
2. Produit « VRM Pro » → Ajouter un prix : **199,90 €**, récurrent, **annuel**, clé de recherche **`vrm_pro_annuel`**.
3. Stripe → Paramètres → Facturation → Portail client → « Changement d'abonnement » activé, avec les 4 prix (Solo mensuel,
   Solo annuel, Pro mensuel, Pro annuel), prorata activé.
Dès que (1) existe, l'option annuelle Solo apparaît ; rien d'autre à poser sur Vercel.

## Preuves
- `node scripts/audit-formule-annuelle.cjs` : 30 verts (exécute `api/compte.js` avec un faux Stripe) ; **25 rouges sur
  `origin/main`** ; `--prouve` **8/8** mutations rougissent (12 mois, annuel mensuel accepté, repli sur le mensuel, coupon
  sur l'année, annuel montré mensuel fermé, changement qui bascule au mois, choix sans ouverture, flux portail oublié).
- `audit-abonnement` 103, `audit-lancement` 33, `audit-plans-solo-pro` 109, `audit-comptes-sup` 48, `audit-mentions-paiement` 19 : verts.
- Banc `scripts/bancs/formule-annuelle.cjs` : 18 verts (390 clair/sombre, 1512). Captures `formule-*.png` regardées.

## ÉTAT À LA REPRISE
- PR ouverte par REST ; fusion selon la règle. Gestes de Julien : les 3 ci-dessus + valider « pas de remise à l'année ».
