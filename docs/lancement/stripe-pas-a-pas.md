# Stripe, pas à pas (pour Julien)

> Écrit le 22 déc. 2026. Tu fais tout toi-même dans Stripe et Vercel. Aucune session ne voit tes clés.
> ⛔ **Ne colle jamais une clé** (`sk_…`, `rk_…`, `whsec_…`) dans une conversation, un e-mail ou un fichier du dépôt
> (il est public). Elles vont **seulement** dans Vercel.
> Les autres listes : `liste-test-stripe.md` (les essais à cliquer), `jour-j.md` (le jour du lancement).

## Les sources, et ce qui a été vérifié

| affirmation | source | vérifié le |
|---|---|---|
| Un prix Stripe ne change pas de montant : on en crée un nouveau. Un prix archivé n'est plus proposé aux nouveaux clients ; les abonnés déjà dessus gardent leur prix. | [Manage products and prices](https://docs.stripe.com/products-prices/manage-prices) | 22 déc. 2026, par une recherche sur la doc officielle (la page n'a pas pu être ouverte d'ici) |
| « Transférer la clé de recherche » (`transfer_lookup_key`) enlève la clé de l'ancien prix et la pose sur le nouveau, en une seule fois. | [Update a price](https://docs.stripe.com/api/prices/update) | 22 déc. 2026, même méthode |
| Le mode Test et le mode réel ont chacun leurs clés, leurs webhooks (un secret `whsec_` par mode) et leur portail client. | [Webhooks](https://docs.stripe.com/webhooks), [API keys](https://docs.stripe.com/keys), [Portail client](https://docs.stripe.com/customer-management/integrate-customer-portal) | 22 déc. 2026, même méthode |
| Un lien de paiement se désactive dans son menu « ⋯ » ; un paiement se rembourse par « ⋯ » → Rembourser (total par défaut). | [Payment Links](https://docs.stripe.com/payment-links/share), [Refunds](https://docs.stripe.com/refunds) | 22 déc. 2026, même méthode |
| Frais en France : 1,5 % + 0,25 € par carte européenne standard (2,8 % + 0,25 € carte premium, 2,5 % + 0,25 € carte du Royaume-Uni). | [stripe.com/fr/pricing](https://stripe.com/en-FR/pricing) | 22 déc. 2026, même méthode — **à relire le jour J** |
| Une variable ajoutée dans Vercel n'est lue qu'au déploiement suivant (il faut « Redeploy »). | [Vercel, Environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables) (recherche dans la doc Vercel) | 22 déc. 2026 |
| Les noms exacts des menus du tableau de bord Stripe (en français) | — | **pas vérifié** (ils changent souvent ; cherche le mot le plus proche) |
| Ce que le code attend (clés de recherche, montants, 12 événements) | lu dans `api/_lib/plan-regle.js`, `api/_lib/plan-offres.js`, `api/compte.js`, `api/_lib/ouverture-paiements.js`, `api/_lib/offres-serveur.js` | 22 déc. 2026, sur `main` et sur la branche `claude/pack-ia-22dec` |

---

## 0. Avant de commencer — ce qui doit être vrai

- [ ] **Les infos légales sont remplies** (`public/legal/editeur.js` et `src/contact.js`) : sans elles, VRM refuse d'ouvrir le paiement.
- [ ] **La migration 063 est appliquée** (offre Extension, essai sans carte, offre de lancement) — voir `jour-j.md` §3.
- [ ] **Pour Illimité seulement** : la branche `claude/pack-ia-22dec` est sur `main` **et** la migration **067** est appliquée.
  Aujourd'hui (22 déc.) ce n'est **pas** le cas : sur `main`, le code ne connaît pas encore Illimité. Tu peux créer ses
  deux prix plus tard ; **ne les crée pas avant la 067** (sinon un abonné Illimité ne peut pas être enregistré en base).

## 1. Les 6 prix à créer (d'abord en mode **Test**)

Stripe → **Catalogue de produits** → **Ajouter un produit** (un produit par offre), puis un prix par ligne.
Pour chaque prix : **Récurrent**, la bonne période, **EUR**, et dans **Options avancées** :
**Clé de recherche** = exactement la valeur ci-dessous, et **« Transférer la clé de recherche »** coché.

| produit | montant | période | clé de recherche (copier telle quelle) |
|---|---|---|---|
| VRM Extension | **10,00 €** | Mensuel | `vrm_extension_mensuel` |
| VRM Extension | **100,00 €** | Annuel | `vrm_extension_annuel` |
| VRM Tout VRM | **20,00 €** | Mensuel | `vrm_toutes_mensuel` |
| VRM Tout VRM | **200,00 €** | Annuel | `vrm_toutes_annuel` |
| VRM Illimité | **25,00 €** | Mensuel | `vrm_illimite_mensuel` *(après la 067)* |
| VRM Illimité | **250,00 €** | Annuel | `vrm_illimite_annuel` *(après la 067 ; le 250 € annuel est « à confirmer » par toi dans la passation de l'IA en ligne)* |

Pourquoi c'est important : VRM cherche chaque prix **par sa clé** et vérifie qu'il vaut **exactement** le montant des CGV,
en euros, au bon rythme (une fois par mois, ou une fois par an = 10 mois). Un centime de différence, une autre devise,
« tous les 3 mois » ⇒ le paiement reste fermé et ta carte « Mon compte » te montre le prix lu chez Stripe.

**Ne crée PAS** :
- de prix « Une plateforme » 15 € / 150 € (`vrm_solo_mensuel`, `vrm_solo_annuel`) : cette offre est retirée (décision du
  21 déc.). Sans son prix, elle reste fermée toute seule.
- de prix pour le **Gratuit** : il n'en a pas besoin.
- de prix « essai » : l'essai de 3 jours est **sans carte**, géré par VRM (pas par Stripe).

**Archive** les anciens prix s'ils existent (16,99 €, 19,99 €, 169,90 €, 199,90 €, `vrm_mensuel`, `vrm_pro_mensuel`,
`vrm_pro_annuel`, `vrm_compte_sup`, et 15 € / 150 € s'ils ont été créés). Ceux qui y sont abonnés gardent leur prix.

### Les 2 coupons de l'offre de lancement

Stripe → **Coupons** (ou Catalogue → Coupons) → **Nouveau**, l'**ID saisi à la main** :

| ID du coupon | remise | durée |
|---|---|---|
| `vrm_lancement_vie` | 10 % | Pour toujours (« forever ») — les 100 premiers payants |
| `vrm_bienvenue_mois` | 10 % | Une fois (« once ») — le 1er mois d'un nouvel abonné mensuel |

Un coupon absent ou différent (autre pourcentage, autre durée) : VRM ne l'applique pas, sans rien casser.

## 2. Les réglages Stripe que VRM utilise

- [ ] **Paramètres → Détails publics → Conditions d'utilisation** : `https://vrm.center/legal/cgv.html`
  (VRM fait cocher les CGV sur la page de paiement : Stripe exige cette adresse pour afficher la case).
- [ ] **Paramètres → Facturation → Portail client** : activé (changer de carte, voir ses factures, résilier).
  Résiliation : **à la fin de la période** (c'est ce que fait aussi le bouton « Résilier » de VRM).
  Changement d'offre : VRM le fait lui-même (Paramètres → Abonnement), avec prorata ; tu peux laisser « changer d'offre »
  éteint dans le portail.
- [ ] **Apple Pay / Google Pay** : Paramètres → Moyens de paiement → les activer (facultatif). **Pas vérifié** d'ici
  quels moyens sont allumés sur ton compte.

## 3. Le webhook (le message que Stripe envoie à VRM après chaque paiement)

Stripe → **Développeurs → Webhooks → Ajouter une destination** :
- URL : `https://vrm.center/api/stripe-webhook`
- version d'API : `2026-08-26.dahlia` (celle écrite dans `api/_lib/stripe.js`)
- les **12 événements** (un oublié ⇒ son effet n'arrive jamais ; Paramètres → « Ouvrir les paiements » nomme ceux qui manquent) :
  `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`,
  `customer.subscription.deleted`, `invoice.paid`, `invoice.payment_failed`, `invoice.created`,
  `charge.refunded`, `refund.created`, `charge.refund.updated`, `charge.dispute.created`, `credit_note.created`.

Puis ouvre ce webhook → **Secret de signature** → **Révéler** → copie le `whsec_…` **directement dans Vercel** (étape 4).

## 4. Poser les deux clés dans Vercel (jamais dans le chat)

1. Stripe → **Développeurs → Clés API** → *Clé secrète* → **Copier** (`sk_test_…` en mode Test).
2. vercel.com → projet VRM → **Settings → Environment Variables → Add** :
   - `STRIPE_SECRET_KEY` = la clé secrète, environnement **Production** (coche « Sensitive » si proposé) ;
   - `STRIPE_WEBHOOK_SECRET` = le `whsec_…` du webhook, **Production**.
3. **Deployments** → le dernier déploiement de production → **⋯ → Redeploy**. Sans ça, VRM ne voit pas les clés.
4. **Vérifier** : connecté à TON compte, Paramètres → « Ouvrir les paiements » : Stripe, webhook et prix passent au vert
   (les prix Illimité restent « fermés » tant que la 067 et la branche ne sont pas là : normal).

`STRIPE_PRIX_PRO` : **ne le pose pas** (facultatif ; vide, VRM trouve Tout VRM par sa clé `vrm_toutes_mensuel`).

## 5. Les essais en mode Test

Fais **toute** la liste `liste-test-stripe.md` en mode Test, avec un compte VRM d'essai (pas le tien : le propriétaire ne
paie jamais). Quand tout est conforme, passe en réel.

## 6. Passer en mode réel

1. Stripe → **Activer le compte** : entreprise (les mêmes infos que `editeur.js`), IBAN, pièce d'identité. La validation
   peut prendre un ou deux jours : **à lancer tôt**.
2. Bascule le tableau de bord en **mode réel**. Le mode réel a **son propre** catalogue, ses clés, ses webhooks et son
   portail : **refais** les étapes 1 (6 prix — ou 4 si Illimité n'est pas prêt — et 2 coupons), 2 et 3 (nouveau `whsec_…`).
3. Vercel : **remplace** `STRIPE_SECRET_KEY` par la `sk_live_…` et `STRIPE_WEBHOOK_SECRET` par le secret du webhook
   **réel** → **Redeploy**.
4. Paramètres → « Ouvrir les paiements » : tout au vert.

## 7. Le paiement test de 1 € remboursé (en réel)

But : prouver, pour presque rien, que ton compte Stripe **réel** encaisse et rembourse. VRM ne vend jamais à 1 € (le prix
doit être celui des CGV), donc ce paiement se fait **hors de VRM**, par un lien de paiement.

- [ ] Stripe (mode **réel**) → **Liens de paiement → Nouveau** → produit « Test VRM », **1,00 €**, paiement **unique**.
  (Option : limite d'utilisation à 1, le lien se désactive seul après.)
- [ ] Ouvre le lien, paie avec **ta vraie carte**.
- [ ] Stripe → **Paiements** : 1,00 € « Réussi ». Note les frais retenus (attendu ≈ 0,27 € : 1,5 % + 0,25 €).
- [ ] Le paiement → **⋯ → Rembourser** → montant total → il passe « Remboursé ». (Les frais Stripe du paiement ne sont en
  général pas rendus : **pas vérifié** aujourd'hui, regarde la ligne « frais » après remboursement.)
- [ ] **Désactive** le lien (Liens de paiement → le lien → ⋯ → Désactiver) s'il ne s'est pas désactivé seul.
- [ ] Ensuite le **vrai parcours VRM** : scénario « Paiement réel » de `liste-test-stripe.md` (Extension 10 €, puis
  remboursement et annulation immédiate).

## Si quelque chose ne va pas

| ce que tu vois | ce que ça veut dire | quoi faire |
|---|---|---|
| « Paiement pas encore ouvert » sur une offre | prix absent, archivé, mauvaise clé ou mauvais montant | Paramètres → « Ouvrir les paiements » montre le prix lu chez Stripe ; recrée le prix avec la bonne clé |
| Webhook en rouge (erreurs 400) chez Stripe | `STRIPE_WEBHOOK_SECRET` faux, ou secret du mauvais mode | recopie le `whsec_` du webhook **du même mode**, Redeploy |
| Webhook en 503 | base injoignable ou clé de service absente | attends, Stripe rejoue seul ; si ça dure, dis-le à une session |
| L'abonnement payé n'apparaît pas dans VRM | événement non coché, ou webhook désactivé | coche les 12 événements, renvoie l'événement depuis Stripe (« Renvoyer ») |
