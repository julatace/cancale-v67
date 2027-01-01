# La caisse — un interrupteur, fermé par défaut (1er janv. 2027)

**Décision de Julien** : le paiement reste fermé tant qu'il n'a pas écrit « ouvre les paiements ».
**Mesuré le matin même** : en production la clé Stripe réelle, les mentions et les prix étaient prêts, `mode=places-lancement`
rendait `paiementOuvert: true` : un visiteur pouvait payer. `ACCES_OFFERT` dit que rien n'est bloqué, il ne ferme pas la caisse.

**L'interrupteur** : `paiementsOuverts(env)` dans `api/_lib/ouverture-paiements.js`, vrai seulement si `VRM_PAIEMENTS_OUVERTS` vaut `1`
(Vercel, Production, puis Redeploy). Absent ou autre ⇒ fermé. Refus : code `ferme`, « Le paiement n'est pas encore ouvert : VRM reste
gratuit pour l'instant, rien n'a été prélevé. » (5 langues). Preuves : `scripts/audit-interrupteur-paiements.cjs [--prouve]` (28 mutations) et, à l'écran,
`scripts/bancs/caisse-fermee.cjs`. Un contrôle qui juge la caisse OUVERTE pose `VRM_PAIEMENTS_OUVERTS = '1'` dans son environnement.

| fonction | visiteur / Gratuit | Starter Vinted | Starter eBay | Pro | Elite | où c'est tenu | caisse fermée |
|---|---|---|---|---|---|---|---|
| Voir les offres et leurs prix | oui | oui | oui | oui | oui | `/tarifs`, accueil, Réglages, panneau | visibles, « pas encore ouvert » |
| Payer (mois ou année) | oui | — | — | — | — | `checkout` | refusé, aucun appel à Stripe |
| Essai de 3 jours sans carte | une fois | — | — | — | — | `routeEssaiSansCarte` | refusé, rien écrit : l'essai n'est pas brûlé |
| Essai de l'offre du dessus | — | une fois | une fois | une fois | — | `routeEssaiDessus` | refusé, rien écrit |
| Changer d'offre ou de rythme | — | oui | oui | oui | oui | `changer-plan` | refusé ; « Garder mon offre » permis |
| Remise de lancement, prix garanti à un nouveau | annoncés | — | — | — | — | `abonnement`, `places-lancement` | rien d'annoncé à l'abonnement ; la phrase « prix garanti » de /tarifs reste |
| Portail (carte, factures) | — | oui | oui | oui | oui | `portail` | ouvert, sans changement d'offre |
| Résilier, reprendre, pause, rétractation | — | oui | oui | oui | oui | leurs routes | inchangé |
| Webhook, factures, remboursement | — | oui | oui | oui | oui | `webhook`, Stripe | inchangé |
| E-mails qui vendent (ins-j3/j7/j30, bvn-j2/j2r, essai fini, parti) | oui | oui | oui | oui | oui | `mailPermis` (passage ET file) | aucun ne part |
| E-mails d'un abonné (reçu, rappel, impayé, carte, résiliation) | — | oui | oui | oui | oui | `cycle-mails.js` | partent |

**Comment les écrans suivent** : `places-lancement.paiementOuvert` (accueil, /tarifs, /combien-je-declare) ; `abonnement` rend
`paiementsOuverts: false`, `prixConforme: false` et `offres.*.ouvert: false` — `prixConforme: false` est le mot que l'app et l'extension
DÉJÀ publiée (5.824.0) lisent comme « paiement fermé », sans nouvelle version. Le propriétaire : Administration → Paiements et
Réglages → Mon compte disent que c'est cet interrupteur, avec le geste.

**L'extension (rien changé ici)** : à sa prochaine version, lire `paiementsOuverts` en clair dans `paiementOuvert` (`offresCompteLire`).

**Ouvrir** : voir `docs/ouvrir-aux-clients.md`, « 4z ». Une page de paiement Stripe ouverte AVANT la fermeture reste payable jusqu'à
24 h : si elle est payée, le webhook range l'abonnement normalement.

**Textes sans interrupteur** (parrainage, aide « Combien coûte VRM ? », description de /tarifs) : écrits pour être vrais dans les deux
états (« dès l'ouverture », « premier mois payé »). Les e-mails n3 et n7 gardent leurs mots : ils ne partent que caisse ouverte.

**À trancher par Julien** : un créateur partenaire perd son accès offert s'il n'amène aucun client PAYANT dans le mois — impossible
tant que la caisse est fermée. Conseil : suspendre ce délai jusqu'à l'ouverture (rien n'est changé ici).
