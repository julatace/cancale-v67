# 29 nov. 2026 — Audit du programme d'affiliation (branche `claude/affiliation-29`)

Demande de Julien : « je veux que tu regardes aussi le programme d'affiliation » et « il ne doit pas y
avoir de bug ».

## Ce qui existe (deux programmes, un seul webhook)

| programme | règle | code | tables | récit |
|---|---|---|---|---|
| **Parrainage** (tout vendeur) | filleul : −10 % le 1er mois + 1 semaine offerte ; parrain : 1 semaine offerte + **20 % de chaque facture payée** du filleul, due 14 j après, crédit sur son abonnement (défaut) ou virement noté par Julien (seuil 20 €) | `api/_lib/parrainage.js` (rattacher, semaine, anti-abus), `parrainage-regle.js` (pur), `parrainage-gains.js` ; écran `src/parrainage/EcranParrainage.jsx` (`?tab=parrainage`) | 027 `parrainage_codes`, `parrainages` ; 037 `refus` ; **049** `parrainage_gains`, `_annulations`, `_choix`, `_iban`, `_versements` | `2026-11-25-parrainage-20.md` |
| **Partenaires** (influenceur) | 3 € par mois et par client payant, à vie, dû 14 j après, versé à la main par Julien | `api/_lib/partenaires.js`, `partenaires-regle.js` ; `src/partenaires/Partenaires.jsx`, `src/VuePartenaire.jsx` (`/p/CODE`, `/pa/<jeton>`) | **043** `partenaires`, `partenaire_filleuls`, `_commissions`, `_annulations`, `_versements` | `2026-11-15-partenaires.md` |

Tout passe par `api/compte.js` (webhook Stripe `invoice.paid` / `invoice.created` / remboursements,
`mode=parrainage`, `mode=partenaire(s)`, `mode=checkout`) : aucune fonction `api/` de plus (12).

## L'état réel mesuré (lecture seule, nombres seulement)

- Base : `vrm_reglages.parrainage = '1'` — **le parrainage est OUVERT**. 027 et 037 passées
  (`parrainage_codes` 1 ligne, `parrainages` 0, `essais_gratuits` 0) ; **049 PAS passée** ; **043 PAS
  passée** (aucun partenaire). RLS active sur les trois tables présentes, aucun droit `anon` /
  `authenticated`. 9 comptes, aucun ne porte `parrain` ni `partenaire` dans ses métadonnées.
- Stripe (seul compte visible : le mode TEST) : webhook `/api/stripe-webhook` abonné à
  `checkout.session.completed`, `customer.subscription.*`, `invoice.paid`, `invoice.payment_failed` —
  **ni `invoice.created`, ni les remboursements / litiges / avoirs**. Aucun coupon (le
  `VRM_PARRAINAGE_10` se crée au premier paiement d'un filleul).
- Bancs et audits du programme sur `origin/main` : tous verts (serveur 77, partenaires 97, écran 94…).

## Le bug prouvé et corrigé

**Programme ouvert + 049 absente ⇒ les 20 % du parrain se perdaient en silence.** La facture payée d'un
filleul arrivait au webhook ; `gainFacturePayee` trouvait la table absente et répondait « rien à faire »
(200). Stripe ne rejoue jamais un 200 : le gain était perdu pour toujours, alors que l'écran du parrain
promettait « Tu touches 20 % chaque mois » et « Tes gains s'afficheront ici ». (Le choix « 049 absente ⇒
200 » datait du 25 nov., quand le programme devait rester éteint jusqu'à la 049 ; il était déjà ouvert
depuis le mois offert du 8 nov.) Aucun euro perdu à ce jour : 0 filleul.

- `api/_lib/parrainage-gains.js` : la facture d'un **filleul**, programme ouvert, 049 absente ⇒
  `{ ok:false }` ⇒ **503** : Stripe la garde, la rejoue 3 jours, et elle reste visible et **renvoyable**
  dans Stripe → Webhooks. Un client qui n'est pas filleul, ou programme fermé ⇒ toujours 200.
  Un remboursement / litige / avoir, 049 absente : 200 tant qu'aucun filleul n'existe (rien à perdre),
  503 dès qu'il en existe un (sinon une facture rejouée après la 049 naîtrait « due » alors qu'elle a été
  remboursée). La semaine offerte et la commission partenaire de la même facture sont idempotentes : le
  rejeu ne les double pas (banc).
- Écran (Julien seul, « Parrains à verser ») : « Migration 049 pas encore passée. » dit maintenant la
  conséquence et le geste (« Stripe garde 3 jours la facture d'un filleul… renvoie-la depuis Stripe →
  Webhooks »), cinq langues, sur deux lignes (plus de « … »).

### Preuves
- `scripts/bancs/parrainage-20-serveur.cjs` Q9 : sans filleul ⇒ remboursement 200 ; abonné non filleul
  ⇒ 200 ; facture d'un filleul ⇒ **503** ; remboursement avec un filleul ⇒ **503** ; puis 049 passée,
  facture rejouée ⇒ 3,39 € rangés une seule fois. **Rouge sur `origin/main`** (2 rouges : 200 au lieu de
  503). `--prouve` : 27/27 mutations attrapées (2 nouvelles : `sans049-acquitte`,
  `sans049-remboursement-acquitte`). 81 verts.
- `scripts/bancs/parrainage-ecran.cjs` : cas « 049 absente » (propriétaire, clair + sombre) — le geste
  lu, la phrase pas coupée ; captures regardées. 96 verts.
- `audit-abonnement-propre`, `audit-parrainage-lot54` : leurs fausses bases servaient la 049 comme
  absente pour juger la SEMAINE ; elles la servent maintenant vide (sinon 503, à raison).
- Verts : `audit-partenaires`, `audit-argent-parrainage`, `audit-fonctions-api`, `audit-export-rgpd`,
  `audit-cloisonnement`, `audit-ouverture-paiements`, `audit-robustesse-serveur`, `audit-comptes-sup`,
  `audit-plans-solo-pro`, `audit-traduction`, `audit-quoi-de-neuf`, `audit-tdz`, `audit-variables`,
  `audit-icones`, `audit-revue-fin`, bancs `partenaires-serveur`.

## Vérifié sans défaut

Rattachement une fois (clé primaire `filleul`), par identité du compte connecté (jamais du corps) ;
pas soi-même : même compte, e-mail canonique, compte Vinted en commun ou déjà vu, même carte (empreinte
Stripe) ; compte < 30 j, jamais client, jamais d'essai ; parrain XOR partenaire ; un gain par facture
(clé `facture`), rien avant le rattachement, 0 € d'essai exclu, remboursement au prorata, litige ⇒
annulé ; crédit Stripe marqué + clé d'idempotence ; le parrain ne voit que « Filleul N » (prénom
seulement si le filleul l'a coché, revalidé) ; IBAN jamais relu par le navigateur ; vue de Julien 403
pour tout autre ; tables 049/043 en RLS forcée sans droits ; estimations rendues à part du gagné.

## Ce qui demande une décision de Julien (rien inventé)

1. **Passer la 049 tout de suite** (SQL Editor, `supabase/migrations/049-parrainage-20.sql`) : le
   programme est ouvert. Puis, dans Stripe → Webhooks, **ajouter `invoice.created`** et les cinq
   événements de remboursement (`charge.refunded`, `refund.created`, `charge.refund.updated`,
   `charge.dispute.created`, `credit_note.created`) — absents aujourd'hui (mesuré en mode test ; le mode
   réel n'est pas visible d'ici). Sans eux un gain remboursé resterait dû.
2. **Gain déjà crédité puis remboursé / contesté** (un litige peut arriver jusqu'à 120 j) : VRM l'annule
   chez lui mais ne reprend pas le crédit déjà posé sur le solde Stripe du parrain ; l'écran affiche
   alors « Crédité » plus bas que ce que Stripe a réellement donné. Reprendre (débit du solde) ou laisser ?
3. **Parrain en mode « crédit » qui n'est plus abonné** : ses crédits s'accumulent sur un solde Stripe
   qu'aucune facture ne consommera. Le basculer en virement, le lui dire, ou laisser ?
4. **Coupon `VRM_PARRAINAGE_10` modifié à la main chez Stripe** : aujourd'hui tout filleul est bloqué
   au paiement (503 « parrainage pas vérifié ») tant qu'il n'est pas conforme. Bloquer, ou laisser
   payer sans la remise ?
5. La ligne « Quoi de neuf » `parrainage-20` est encore `pour: 'proprietaire'` alors que le programme
   est ouvert : la passer à `'tous'` quand la 049 est passée.
6. Toujours en attente du 25 nov. : CGV (article 2) et politique de confidentialité à faire relire ;
   IBAN collecté ou demandé par e-mail ; un paiement test d'un filleul en mode test (−10 % sur la
   première facture payée après l'essai).

## À savoir
- `crediter` ne relit que les 100 dernières opérations du solde Stripe pour retrouver sa marque ; une
  double inscription n'arriverait que si l'écriture `credite_le` échouait ET que le parrain avait plus de
  100 opérations (des années) — la clé d'idempotence couvre les 24 premières heures. Non corrigé (aucun
  cas possible aujourd'hui), noté.

---

## Suite du 29 nov. (branche `claude/affiliation-29b`) — les réponses de Julien

### 1. Migration 049 : appliquée en production (« Oui, installe »)
- **Avant** : les cinq tables `parrainage_gains`, `_annulations`, `_choix`, `_iban`, `_versements` n'existaient pas
  (0 sur 5) ; la 049 ne contient que des `create … if not exists`, `alter … enable/force row level security`,
  `revoke`/`grant` — aucun `drop`, `delete`, `update` de données : rien ne pouvait être écrasé (pas d'export
  nécessaire). Appliquée telle quelle (commentaires retirés) par l'outil de migration de Supabase.
- **Après (mesuré)** : les 5 tables présentes, RLS activée ET forcée, aucune policy, aucun droit pour `anon` ni
  `authenticated` ; `service_role` lit et écrit, ne supprime pas. Aucune ligne écrite (0 partout).
- Le chemin « filleul ⇒ 503 » de la veille ne se déclenche donc plus : banc Q9 (049 passée ⇒ la facture d'un
  filleul SIMULÉ donne 3,39 €, une fois). Aucune ligne de test en production.
- **La 043 (partenaires) n'est PAS requise** : sans elle, le code dit « pas installé », le webhook acquitte
  (aucun partenaire ne peut exister) et un code partenaire est refusé. Pas appliquée (à décider par Julien quand
  il crée son premier partenaire).
- « Quoi de neuf » `parrainage-20` passé à `pour: 'tous'`.

### 2. Un gain réglé n'est jamais repris
Julien, mot pour mot : « quand une personne annule l'abonnement elle le garde jusqu'à la fin du mois mais le
versement a déjà été fait, juste les prochains mois pas de paiement pas de versement ».
- Un gain **crédité** (chez Stripe) ou **versé** (couvert par un « Versé » noté) n'est plus annulé ni réduit par un
  remboursement, un litige, un avoir ou l'anti-abus venus après (`annulerGains`, `reglerGains` :
  `facturesReglees`, filtres `credite_le=is.null`). Seul ce qui n'est pas encore réglé l'est.
- « Crédité » à l'écran = le montant réellement crédité chez Stripe (`credit_centimes`, lu désormais), même pour
  une ligne d'avant crédité-puis-annulée (`etatsGains` : crédité d'abord). Plus d'écart, plus de « trop versé »
  pour un gain versé puis remboursé.

### 3. Seuil du virement : 50 € ; plus abonné ⇒ virement
- `SEUIL_VIREMENT_CENTIMES = 5000` (règle, écran, CGV ; les textes prennent `{seuil}`).
- Un parrain **sans abonnement en cours** (statut autre que `active` / `past_due` / `trialing`, ou aucun) : rien
  n'est crédité sur un solde qui ne servirait plus ; ses gains passent en virement. Le choix « virement » lui est
  AJOUTÉ (`basculeVirement`, daté au plus tôt de l'échéance de son plus ancien gain en attente, jamais avant son
  dernier choix) : réabonné ensuite, un gain passé en virement ne part pas aussi en crédit. « Crédit » est refusé
  tant qu'il n'est pas abonné (409 `pas-abonne`, dit). L'écran le dit : « Plus d'abonnement en cours : tes gains
  partent par virement, dès 50,00 € » (sans le choix inutile). Julien le voit dans « Parrains à verser ».
  Interprétation : vaut aussi pour un parrain qui n'a jamais été abonné (rien ne pourrait lui être crédité).
- CGV, article 2 « Parrainage » : 50 €, « un gain déjà crédité ou versé reste acquis », « un parrain sans
  abonnement en cours reçoit ses gains par virement » ; `CGV_VERSION = '2026-11-29'` (à faire relire).

### 4. Coupon −10 % modifié à la main : comportement gardé (Julien le réexplique).

### Preuves
- `parrainage-20-serveur` Q11 (crédité puis remboursé et contesté ⇒ jamais repris ; « Crédité » = Stripe ; ligne
  d'avant crédité-annulée ; pas encore réglé ⇒ annulé ; versé puis remboursé ⇒ reste versé ; plus abonné ⇒
  virement, choix ajouté, crédit refusé, Julien le voit sous 50 € ; réabonné ⇒ jamais deux fois) et Q6 à 50 € :
  **10 rouges sur `origin/main`**, 95 verts ici ; `--prouve` **33/33** (nouvelles : `seuil-20`, `credite-repris`,
  `plus-abonne-credite`, `annule-verse`, `bascule-oubliee`, `credit-sans-abonnement`).
- `parrainage-ecran` : cas « plus abonné » clair + sombre (phrase, aucun choix « crédit »), captures regardées ;
  98 verts.
- Audits verts : comptes-sup, plans-solo-pro (CGV du 29 nov.), lancement, mentions-paiement, abonnement-propre,
  parrainage-lot54, argent-parrainage, export-rgpd, partenaires, ouverture-paiements, robustesse-serveur,
  fonctions-api, traduction, quoi-de-neuf, tdz, variables.

### Reste pour Julien
- Stripe → Webhooks : ajouter `invoice.created`, `charge.refunded`, `refund.created`, `charge.refund.updated`,
  `charge.dispute.created`, `credit_note.created` (absents en mode test ; mode réel pas visible d'ici).
- CGV (article 2) et politique de confidentialité : à faire relire.
