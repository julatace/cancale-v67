# Les offres : un seul dessin, des promesses tenues, le montant exact (26 déc. 2026, claude/ro-offres)

**Noms** : Starter 9,99 €, Pro 19,99 €, Elite 24,99 € (`NOMS_OFFRES`, api/_lib/plan-offres.js). Les clés techniques et celles de Stripe n'ont pas changé.
**IA** : 10 / 25 / 300 annonces par mois (`IA_EN_LIGNE`). CGV version 11, cinq langues ; les acceptations déjà données restent telles quelles.

## Où sont les cartes
`src/abonnement/CartesOffres.jsx` : accueil, /tarifs, Paramètres, inscription. Le panneau de l'extension a sa version (`vrm-badge.js`, `lignes8`),
mot pour mot la même : `scripts/audit-promesses-offres.cjs` P4 compare les deux, 5 langues × 4 offres × 2 états.
Au téléphone, quatre lignes par carte, puis « Tout voir ».

## Le texte suit l'état du serveur
`GET /api/compte?mode=places-lancement` rend `iaEnLigne` (clé, palier payant, banc PRÊT : `iaOuverteAuxClients`). Fermée ou pas lue : « Négociation par paliers »,
« Annonces et réponses IA sur Chrome », « Bientôt » au comparatif. Ouverte : les nombres. « Par l'IA » demande aussi la porte `negociation` de plan-regle.js (claude/ro-prix).

## Venir d'un endroit précis
- App : `ouvrirOffres('pro', { tuto: 'stock' })` ou `?offre=pro&tuto=stock`. Extension : `data-offres-ouvrir`, `data-offres-sujet`, `data-offres-article`.
- `[data-tuto]` n'existe qu'avec un sujet. Le panneau le garde d'un dessin à l'autre, sinon le tuto recommencerait à chaque toucher.
- Un abonné Pro va toujours vers Elite, dans l'app comme dans l'extension.

## Changer d'offre
Aperçu lu chez Stripe, phrase « Tu paies X aujourd'hui, puis Y le … », puis le changement à la date et au montant montrés
(`src/abonnement/apercuProrata.js` ; panneau : `changerOffreExt`). Un montant changé est redemandé.

## Piège rencontré
`copieMutee` (scripts/_banc-abonnements.cjs) écrivait à travers des dossiers liés : une preuve par mutation hors d'`api/` changeait le VRAI fichier.
Le code du prorata était resté muté dans un commit. Réparé ; un audit rouge juste après une preuve doit faire regarder `git diff`.
