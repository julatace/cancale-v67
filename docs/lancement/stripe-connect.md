# Activer les versements automatiques aux partenaires (Stripe Connect)

> Pour Julien. 22 décembre 2026. Rien ne part tant que ces étapes ne sont pas faites **et** que
> l'interrupteur « Versement automatique » (Réglages → Abonnement → Partenaires) est allumé.
> Tant que ce n'est pas fait, ce qui est dû aux créateurs s'affiche et reste dû ; tu peux toujours
> noter « Versé » à la main après un virement.

## Ce que fait VRM (pour comprendre)

- Chaque créateur (ou parrain en mode virement) ouvre **son propre compte Stripe « Express »** depuis sa
  page privée : Stripe lui demande son identité et son IBAN. VRM ne voit jamais ces informations.
- Chaque matin, si le dû d'un créateur atteint **le seuil (50 € par défaut)**, que son compte est prêt et
  que l'interrupteur est allumé, VRM fait **un virement Stripe** (« transfer ») de ton solde Stripe vers
  son compte, avec une **clé d'idempotence** : la même commission ne peut jamais partir deux fois.
- Un virement refusé ou pas sûr n'est **jamais retenté tout seul** : il apparaît dans la fiche du
  partenaire avec « Régler ».

Sources Stripe :
- Comptes Express : https://docs.stripe.com/connect/express-accounts
- Lien d'ouverture de compte (Account Links) : https://docs.stripe.com/connect/account-links
- Virements vers un compte connecté : https://docs.stripe.com/connect/separate-charges-and-transfers
- API « Create a transfer » : https://docs.stripe.com/api/transfers/create
- Idempotence : https://docs.stripe.com/api/idempotent_requests

## Étapes (une fois)

1. **Appliquer la migration 069** (`supabase/migrations/069-partenaires-createurs.sql`) dans Supabase →
   SQL Editor. Elle contient deux `DROP CONSTRAINT` (remplacées aussitôt par des versions plus larges) :
   l'outil demandera une confirmation, c'est normal.
2. Ouvrir https://dashboard.stripe.com/connect → **Get started** (Commencer). Choisir **Plateforme**
   (« platform »), comptes **Express**, pays **France**. Remplir le profil de la plateforme (nom VRM,
   site https://vrm.center, description : « programme partenaire de VRM »).
3. Dans **Settings → Connect → Branding**, poser le nom et le logo VRM (ils s'affichent au créateur
   pendant l'ouverture de son compte).
4. Dans **Settings → Connect → Onboarding options**, laisser la capacité **Transfers** seule (VRM ne
   fait encaisser rien aux créateurs).
5. Vérifier que ton **solde Stripe** est suffisant : un virement part de ton solde disponible. S'il manque,
   Stripe refuse (`balance_insufficient`), VRM le dit dans la fiche et ne réessaie pas.
6. Faire un essai **en mode test** d'abord : clé `sk_test_…`, un compte créateur de test, un dû ≥ seuil,
   interrupteur allumé, attendre le passage du matin (ou lancer `/api/ship-reminders`).
7. Passer en **mode réel** : `STRIPE_SECRET_KEY` = `sk_live_…` sur Vercel (déjà nécessaire pour
   l'abonnement). Aucune autre clé n'est nécessaire pour Connect.
8. Dans VRM : Réglages → Abonnement → Partenaires → **Versement automatique → Allumer** (une confirmation).

## Les réglages (Réglages → Abonnement → Partenaires)

| réglage | défaut | ce qu'il fait |
|---|---|---|
| Commission | 20 % | pourcentage de chaque paiement (1 à 50) ; une commission garde son taux |
| Mois pour un 1er abonné payant | 1 | sans abonné payant à l'échéance, l'accès offert se ferme, le code se met en pause |
| Seuil de versement | 50 € | rien ne part en dessous |
| Versement automatique | éteint | rien ne part tant qu'il est éteint |

## Si quelque chose part de travers

- « versement refusé par Stripe » : lire la raison affichée, régler chez Stripe, puis « Régler » (la somme
  redevient due et repartira au prochain passage avec une **nouvelle** clé).
- « versement à vérifier » : la réponse de Stripe n'est pas arrivée. « Régler » cherche le virement chez
  Stripe (par son groupe) : trouvé ⇒ noté versé ; absent ⇒ la somme redevient due.
- Éteindre l'interrupteur arrête tout dès le passage suivant.
