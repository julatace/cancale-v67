# 22 décembre 2026 — Pays et TVA du client qui s'abonne

Décision du coordinateur (choix sûr en attendant Julien sur la TVA britannique), précisée par la fiche
« factures-vrm » du 22 déc. (recherche fiscale, copie hors dépôt).

## Ce qui est en place

- **Paiement Stripe** (`api/compte.js`, mode `checkout`) : `billing_address_collection: 'required'` (le pays du client,
  preuve de la règle de TVA) et `tax_id_collection: { enabled: true }` (n° de TVA facultatif) ; client déjà connu ⇒
  `customer_update: { name: 'auto', address: 'auto' }`.
- **Particulier du Royaume-Uni : pas encore.** Le webhook `checkout.session.completed` lit
  `customer_details.address.country` et `customer_details.tax_ids`. Pays GB sans n° `gb_vat` ⇒ métadonnée
  `vrm_refus=pays-particulier` sur l'abonnement, remboursement de la 1re facture (`invoice_payments` → `refunds`,
  clé d'idempotence par intention), annulation (`DELETE subscriptions/{id}`). Chaque étape ratée ⇒ 503, Stripe rejoue.
  La ligne `abonnements` garde `comptes_vendeurs.refus` ; `mode=abonnement` rend `refusPays` ; l'écran Abonnement
  affiche `abo.refusPays` (5 langues) au retour de Stripe. Un pro britannique (n° `gb_vat`) passe.
  ⚠️ Entre le paiement et le webhook, `customer.subscription.created` peut ouvrir l'accès quelques secondes : l'annulation
  le referme.
- **Factures** : pied « TVA non applicable, art. 293 B du CGI » par défaut. « Autoliquidation » (avec les deux n°, client
  `tax_exempt=reverse`) SEULEMENT si (a) `tvaIntracom` de `public/legal/editeur.js` est posé (null aujourd'hui) ET (b) le
  client est un pro d'un autre pays de l'UE dont le n° `eu_vat` est **vérifié VIES** chez Stripe. Posé sur le client à
  la souscription et relu sur chaque facture brouillon (`invoice.created`, événement déjà coché).
- Règles pures : `api/_lib/fiscalite-client.js`. Audit : `scripts/audit-tva-clients.cjs` (30 contrôles, 7 mutations).
- CGV : une phrase (adresse demandée, particuliers du Royaume-Uni pas encore, remboursés).

## Gestes de Julien

- Stripe → Paramètres → Factures : pied par défaut « TVA non applicable, art. 293 B du CGI » (la 1re facture est
  finalisée au paiement, avant que VRM pose le pied du client).
- Le jour où VRM a un n° de TVA intracommunautaire (et dépose la DES) : le poser dans `tvaIntracom` et dans Stripe
  (identifiant fiscal du compte). Pas avant.
- Décider la TVA britannique (immatriculation dès la 1re vente à un particulier) pour rouvrir le Royaume-Uni.
