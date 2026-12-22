# Les essais Stripe à cliquer (pour Julien)

> Écrit le 22 déc. 2026. Tout se fait d'abord en **mode Test** de Stripe (aucun vrai argent), avec un **compte VRM
> d'essai** créé pour l'occasion (une adresse à toi jamais utilisée). Jamais avec ton compte : le propriétaire ne paie pas
> et l'app répond « Ton compte a déjà tout ».
> Avant : les étapes 1 à 4 de `stripe-pas-a-pas.md` faites en mode Test. Aucune session n'écrit dans la base pour ces essais.
> Pour chaque scénario, coche ✅ si le résultat est celui attendu, sinon note ce que tu vois + une capture, et donne-les à
> une session.

## Les cartes de test (mode Test seulement)

| carte | ce qu'elle fait | source |
|---|---|---|
| `4242 4242 4242 4242` | paiement accepté | [Stripe, Testing](https://docs.stripe.com/testing) |
| `4000 0000 0000 0002` | refusée tout de suite (« carte refusée ») | même page |
| `4000 0000 0000 0341` | s'enregistre bien, mais **chaque prélèvement suivant échoue** (pour simuler un renouvellement raté) | même page — vérifié le 22 déc. 2026 par recherche sur la doc officielle |

Pour toutes : n'importe quelle date future, n'importe quel code à 3 chiffres, n'importe quel code postal.

## Où regarder

- **Dans VRM** : Paramètres → Compte et abonnement → **Abonnement** (l'offre, l'état, la date de fin, les factures).
- **Dans Stripe** : Clients → le client (son e-mail) → son abonnement ; Développeurs → **Webhooks** → le webhook →
  les derniers envois (ils doivent être en **200**).

---

## 1. L'essai de 3 jours (sans carte)

L'essai est géré par **VRM**, pas par Stripe : aucune carte n'est demandée, rien n'apparaît chez Stripe.

| # | geste | résultat attendu | ✅ |
|---|---|---|---|
| 1.1 | Compte d'essai neuf, **sans** avoir cliqué le lien de confirmation de l'e-mail → « Essayer 3 jours » | Refus poli : « Confirme ton adresse e-mail… ». Rien ne démarre. | |
| 1.2 | Confirmer l'e-mail, puis « Essayer 3 jours » sur **Tout VRM** | Aucune page Stripe, aucune carte. L'abonnement dit « Essai » avec une **date de fin = dans 3 jours**. Toute l'app est ouverte. Stripe → Clients : **rien** de nouveau. | |
| 1.3 | Recommencer « Essayer 3 jours » avec le même compte | « Tu as déjà eu ton essai gratuit. » | |
| 1.4 | Après la date de fin (repasser dans 3 jours, ne rien trafiquer) | Le compte revient au **Gratuit** : l'app est floutée sauf l'extrait, rien n'est supprimé, rien n'a été prélevé. | |
| 1.5 | La veille de la fin | **Si** le lot des e-mails du cycle de vie est sur `main` : un e-mail « ton essai se termine demain », **une seule fois**. Sinon : rien (ce n'est pas une erreur). | |

## 2. Le paiement (Extension 10 €, puis Tout VRM 20 €)

| # | geste | résultat attendu | ✅ |
|---|---|---|---|
| 2.1 | Paramètres → Abonnement → **Extension, mensuel** | La page Stripe s'ouvre **en français**, montre **10,00 € / mois** (ou 9,00 € le 1er mois si le coupon `vrm_bienvenue_mois` existe), et une **case CGV obligatoire** qui mène à `vrm.center/legal/cgv.html`. | |
| 2.2 | Payer avec `4242 4242 4242 4242` | Retour sur VRM avec « merci ». L'abonnement dit **Extension, actif**, avec la prochaine date de prélèvement. Stripe : abonnement « Actif », facture « Payée ». Webhooks : `checkout.session.completed`, `customer.subscription.created`, `invoice.paid` en **200**. | |
| 2.3 | Revenir sur Paramètres → Abonnement | La facture est listée (PDF). Pas de bouton « s'abonner » en double. | |
| 2.4 | Essayer de payer une 2e fois (autre onglet, même compte) | Refus : « Tu es déjà abonné » ou la session de paiement expire. **Jamais** deux abonnements. | |
| 2.5 | Avec un **2e** compte d'essai : **Tout VRM, annuel** | La page Stripe montre **200,00 € / an**. Après paiement : « Tout VRM, actif », renouvellement dans un an. | |
| 2.6 | **Illimité** (seulement si la branche IA en ligne et la 067 sont en place) | 25,00 € / mois ; sinon la carte Illimité dit « Paiement pas encore ouvert » et **rien** n'est prélevé. | |

## 3. L'échec de paiement

| # | geste | résultat attendu | ✅ |
|---|---|---|---|
| 3.1 | 3e compte d'essai : Extension, carte `4000 0000 0000 0002` | Stripe affiche « carte refusée » sur sa page. Dans VRM : **aucun** abonnement, rien prélevé. On peut réessayer avec une autre carte. | |
| 3.2 | Sur le compte de 2.2 : « Gérer mon abonnement » (portail Stripe) → **remplacer la carte** par `4000 0000 0000 0341` | La carte est acceptée comme carte enregistrée (c'est normal). | |
| 3.3 | Forcer un prélèvement : Stripe → l'abonnement → **Mettre à jour** → « réinitialiser le cycle de facturation maintenant » (le libellé exact n'est **pas vérifié**) — ou attendre la date de renouvellement | La facture échoue. Stripe passe l'abonnement **« En retard » (past_due)** et relance selon tes réglages de relance. Webhook `invoice.payment_failed` en **200**. | |
| 3.4 | Dans VRM pendant ce temps | Le compte **garde son offre** pendant que Stripe relance (décision du 21 déc.) ; l'écran Abonnement dit que le paiement a échoué et propose de changer de carte. **Si** le lot e-mails est sur `main` : un e-mail « paiement refusé », une fois. | |
| 3.5 | Remettre `4242…` dans le portail, puis Stripe → la facture → **Relancer le paiement** | Facture « Payée », abonnement de nouveau « Actif » dans Stripe **et** dans VRM. | |

## 4. La résiliation

| # | geste | résultat attendu | ✅ |
|---|---|---|---|
| 4.1 | VRM → Abonnement → **Résilier** | Une confirmation, puis : « Résilié, accès jusqu'au JJ/MM » (la fin de la période payée). **Aucun** remboursement automatique, aucun autre prélèvement prévu. Stripe : « Annulation prévue le … ». | |
| 4.2 | **Reprendre** (avant la date) | L'abonnement redevient normal, la date de renouvellement revient. | |
| 4.3 | Résilier par le **portail Stripe** à la place | Même résultat que 4.1 (fin de période), et VRM l'affiche après le webhook `customer.subscription.updated`. | |
| 4.4 | Stripe → l'abonnement → **Annuler immédiatement** | Webhook `customer.subscription.deleted` en 200 ; VRM revient au **Gratuit** (aperçu flouté), **les données restent**. | |

## 5. Le changement d'offre

| # | geste | résultat attendu | ✅ |
|---|---|---|---|
| 5.1 | Compte Extension actif → VRM → Abonnement → **passer à Tout VRM** (case CGV cochée) | VRM affiche **Tout VRM** tout de suite. Stripe : même abonnement, nouveau prix 20 €, **prorata** (le reste du mois à 10 € crédité, le reste à 20 € dû) sur la prochaine facture. Webhook `customer.subscription.updated` en 200. | |
| 5.2 | Sans cocher la case CGV | Refus : « Coche J'accepte les conditions… ». Rien ne change. | |
| 5.3 | Tout VRM → **revenir à Extension** | VRM affiche Extension ; Stripe : crédit au prorata. Rien n'est supprimé : les données de Tout VRM (compta, numéros…) restent dans la base. | |
| 5.4 | Changer d'offre pendant l'**essai sans carte** | Pas de changement d'offre possible (pas d'abonnement Stripe) : il faut **s'abonner**. | |

## 6. Le paiement réel (une fois, en mode réel, après le 1 € de `stripe-pas-a-pas.md` §7)

| # | geste | résultat attendu | ✅ |
|---|---|---|---|
| 6.1 | Compte VRM d'essai, **ta vraie carte**, Extension mensuel | Prélèvement réel (10 € ou 9 € avec le coupon). Facture « Payée », abonnement actif dans VRM. | |
| 6.2 | Stripe → ce paiement → **Rembourser** (total), puis l'abonnement → **Annuler immédiatement** | Paiement « Remboursé » ; VRM revient au Gratuit. **Si** le parrainage ou un code partenaire était en jeu : la commission/le gain de cette facture est annulé (événements `charge.refunded`, `refund.created`). | |

---

## Ce qui n'a pas pu être vérifié d'ici (22 déc. 2026)

- Les libellés exacts des menus de Stripe en français (ils changent souvent).
- Le délai et le nombre de relances après un échec : ils dépendent de **tes** réglages Stripe (Paramètres → Facturation →
  Relances) ; la doc dit seulement que la première relance peut attendre un jour ou plus
  ([Stripe, tester la facturation](https://docs.stripe.com/billing/testing)).
- Les e-mails du cycle de vie dépendent d'un lot pas encore sur `main` au moment de l'écriture.
- Pour simuler un renouvellement sans attendre un mois, Stripe propose des « horloges de test »
  ([Test clocks](https://docs.stripe.com/billing/testing/test-clocks)) ; elles ne s'appliquent qu'à un client **créé avec
  l'horloge**, pas à un client créé par la page de paiement de VRM. Pas utilisées ici.
