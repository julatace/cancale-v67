# Stripe, pas à pas : les offres à 10, 20 et 25 € et l'offre de lancement (22 décembre 2026)

À faire par Julien, d'abord en mode **Test**, puis à refaire en mode réel. Aucune session ne crée ni ne
modifie rien chez Stripe : VRM vérifie seulement, et garde le paiement fermé tant qu'un prix ou un coupon
ne correspond pas exactement.

## 1. Les six prix

Ouvre **Catalogue de produits**. Crée un prix par ligne. Dans **Options avancées**, saisis la **Clé de recherche**
EXACTE et coche **« Transférer la clé de recherche »**.

| produit | montant | rythme | clé de recherche |
|---|---|---|---|
| VRM, une plateforme, l'essentiel | **9,99 €** | Mensuel | `vrm_extension_mensuel` |
| VRM, une plateforme, l'essentiel | **99,99 €** | Annuel | `vrm_extension_annuel` |
| VRM, une plateforme, tout VRM | **19,99 €** | Mensuel | `vrm_toutes_mensuel` |
| VRM, une plateforme, tout VRM | **199,99 €** | Annuel | `vrm_toutes_annuel` |
| VRM, Vinted et eBay | **24,99 €** | Mensuel | `vrm_illimite_mensuel` |
| VRM, Vinted et eBay | **249,99 €** | Annuel | `vrm_illimite_annuel` |

- (22 déc., 19 h 45) Prix à un centime de moins (décision de Julien), DÉJÀ créés chez Stripe. Un prix rond (20,00 €) est refusé par VRM (« prix différent »).
- La clé `vrm_toutes_*` reste celle de l'offre à 19,99 €, même si son nom a changé. VRM sait qu'un abonnement
  `vrm_toutes_*` souscrit **avant le 22 décembre 2026** gardait toutes les plateformes : il est lu comme l'offre à 24,99 €
  et garde son prix.
- **Archive** les prix `vrm_solo_*` (15 €, l'ancienne offre « Une plateforme ») : ils ne sont plus vendus.
  Les abonnés existants gardent leur prix.
- **Portail client** (Paramètres → Facturation → Portail client) : dans « Produits », mets les **trois**
  produits ci-dessus. Sinon, un abonné ne peut pas passer d'une offre à l'autre.

## 2. Les trois coupons

Ouvre **Coupons** → **Créer un coupon**. Saisis l'**ID** à la main, exactement comme ci-dessous :

| ID | réduction | durée | à qui |
|---|---|---|---|
| `vrm_premiers_vie` | **30 %** | **Pour toujours** (forever) | les 20 premiers abonnés qui paient |
| `vrm_lancement_vie` | **10 %** | **Pour toujours** (forever) | les abonnés qui paient, du 21e au 100e |
| `vrm_bienvenue_mois` | 10 % | **Une fois** (once) | les suivants, sur leur premier mois (inchangé) |

Ne mets ni montant fixe, ni date de fin, ni limite d'utilisations : c'est VRM qui compte les places.

**Ce que VRM fait seul :**
- Le rang est pris au **premier paiement réellement réussi** (facture payée, montant supérieur à 0 €). Un essai
  gratuit ne prend pas de place. La base compte sous verrou : il n'y a jamais deux rangs 20.
- Rangs 1 à 20 : `vrm_premiers_vie` (10 € → 7 €, 20 € → 14 €, 25 € → 17,50 €). Rangs 21 à 100 : `vrm_lancement_vie`.
- Un abonnement porte **un seul** coupon : celui du lancement **remplace** tout autre coupon (premier mois,
  filleul, code partenaire). Les remises ne s'additionnent jamais.
- Une personne qui résilie puis revient garde son rang : il est rangé dans la base (`offre_lancement`), pas
  sur son appareil.
- Si un des deux coupons « Pour toujours » manque, ou ne correspond pas (autre pourcentage, autre durée),
  l'offre de lancement reste fermée : aucune place n'est prise et rien ne s'affiche.

## 3. Le webhook

Adresse : `https://vrm.center/api/stripe-webhook`. Les 12 événements (liste du serveur, `EVENEMENTS_WEBHOOK` dans
`api/_lib/ouverture-paiements.js`) :

- `checkout.session.completed`
- `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
- `invoice.paid`, `invoice.payment_failed`, `invoice.created`
- `charge.refunded`, `refund.created`, `charge.refund.updated`, `charge.dispute.created`, `credit_note.created`

Sur Vercel : `STRIPE_SECRET_KEY` et `STRIPE_WEBHOOK_SECRET` (obligatoires). `STRIPE_PRIX_PRO` est facultatif : vide,
le serveur prend `vrm_toutes_mensuel`. `STRIPE_PRICE_LOOKUP` est un ancien nom : ne pas le poser.

Le coupon du parrainage `VRM_PARRAINAGE_10` (10 %, 1 mois) est créé par VRM s'il n'existe pas : ne pas le créer à la main. VRM lit l'abonnement d'une facture sous la forme récente de Stripe
(`parent.subscription_details.subscription`) comme sous l'ancienne (`subscription`).

## 4. Vérifier (mode test)

1. VRM → Paramètres → **Ouvrir les paiements** : chaque ligne doit être ✓ (les prix à 10, 20 et 25 €).
2. La page **vrm.center/tarifs** affiche « −30 % à vie pour les 20 premiers, il en reste 20 ».
3. Avec un compte VRM d'essai (pas le tien), abonne-toi avec la carte de test `4242 4242 4242 4242`. Dans Stripe,
   l'abonnement doit porter `vrm_premiers_vie`, et la ligne de la page des prix doit dire « il en reste 19 ».
4. Webhooks : chaque envoi doit répondre **200**.

Ensuite, passe en mode réel et refais les étapes 1 à 3.
