# Factures de VRM — abonnement vendu par un entrepreneur individuel français en franchise (293 B)

Recherche du **22 décembre 2026**. Hypothèse : VRM = service en ligne fourni par voie électronique
(abonnement à un logiciel, sans intervention humaine notable), prix **9,99 / 19,99 / 24,99 €/mois**,
vendeur **EI en micro-entreprise, franchise en base de TVA**, établi en France seulement, Stripe.

⚠️ Méthode : legifrance, bofip, impots.gouv, eur-lex, docs.stripe.com ont été lus **par les
extraits du moteur de recherche** (l'ouverture directe des pages est fermée dans cette session).
Chaque point porte sa source ; non trouvé = **NON VÉRIFIÉ**. Ce document n'est pas un avis
d'expert-comptable ; les points marqués ⚠️ demandent une confirmation avant facturation réelle.

---

## 0. Trois changements qui tombent maintenant

1. **Recodification de la TVA au 1er janvier 2027** (dans 10 jours) : l'ordonnance n° 2025-1247
   du 17/12/2025 déplace la TVA du CGI vers le **livre II du CIBS** ; date d'entrée en vigueur
   reportée du 1/9/2026 au **1/1/2027** par l'ordonnance n° 2026-671 du 27/07/2026 (Légifrance,
   art. 49 consolidé). Les articles 293 B, 259 D, etc. du CGI sont abrogés à cette date.
   - Les références au CGI dans les actes et contrats se lisent de plein droit vers le CIBS (art. 46).
   - **Les factures peuvent encore citer le CGI jusqu'au 31 décembre 2027** (art. 46, II).
   - Nouvelle mention donnée par impots.gouv.fr : « **TVA non applicable, article L. 223-3 du
     CIBS** » (une autre page d'impots.gouv dit L. 233-3 : coquille probable ; ⚠️ vérifier le
     numéro dans la table de concordance Légifrance avant de l'imprimer).
   - **Conseil** : garder « TVA non applicable, art. 293 B du CGI » sur les factures jusqu'au
     31/12/2027 (expressément permis), puis passer à la référence CIBS confirmée.
2. **Seuils de la franchise en base** : la baisse à 25 000 € (LF 2025, puis LF 2026) **n'est pas
   entrée en vigueur** ; la loi n° 2025-1044 du 3/11/2025 maintient les seuils. Prestations de
   services : **37 500 €** (année précédente) / **41 250 €** (année en cours) — economie.gouv.fr,
   BOI-TVA-DECLA-40-10-10-20260701, fiche impots.gouv « régimes réservés aux petites entreprises
   2026 ». Dépassement de 41 250 € ⇒ TVA due dès l'opération qui fait dépasser.
3. **Facturation électronique** : pour une micro-entreprise, **réception** obligatoire au
   1/9/2026, **émission + e-reporting au 1er septembre 2027**, via une plateforme agréée ; le
   **e-reporting couvre les ventes aux particuliers (B2C), en France et à l'étranger, et les
   opérations internationales**, même sans TVA facturée (impots.gouv, dépliant micro-entreprises ;
   FAQ « Je découvre la facturation électronique » ; economie.gouv.fr). Les nouvelles mentions
   obligatoires (SIREN, catégorie d'opération…) : liste exacte **NON VÉRIFIÉ** ici ; elles
   s'appliquent aux factures émises à partir du 1/9/2027 pour les PME/micro (décret
   n° 2024-1195 du 21/12/2024 modifiant l'art. 242 nonies A ann. II).

---

## Cas 1 — Particulier français

- **TVA** : lieu = France (le prestataire y est établi). Franchise ⇒ **aucune TVA facturée**,
  tant que le CA de services reste ≤ 37 500 € / 41 250 €.
- **Facture** : pour un particulier, la facture n'est **pas exigée par le droit de la TVA**
  (art. 289 CGI vise les assujettis) ; la note obligatoire des prestations de services ≥ 25 € TTC
  (règle de droit commercial/consommation) : **NON VÉRIFIÉ** dans cette session ; à remettre sur
  demande. Stripe en émet une de toute façon : la rendre correcte.
- **Mentions à porter** (recommandé, à valider) : nom + prénom suivi de « EI » ou « entrepreneur
  individuel » (⚠️ obligation de la loi du 14/02/2022 : **NON VÉRIFIÉ** ici), adresse, **SIREN**,
  numéro unique et chronologique, date, désignation (« Abonnement VRM — formule X, période du … au
  … »), prix, **« TVA non applicable, art. 293 B du CGI »**, conditions de paiement (et, pour un
  pro, pénalités de retard + indemnité forfaitaire de 40 €).
- **Stripe** : adresse facultative pour la TVA ; la demander quand même (pays = preuve pour le
  cas 2).

## Cas 2 — Particulier d'un autre pays de l'UE

**Règle du lieu** (art. 259 D CGI, devenu CIBS au 1/1/2027 ; art. 58 de la directive 2006/112) :

- Services électroniques à des **non-assujettis d'autres États membres** : le lieu **reste en
  France** tant que le total de ces prestations (tous pays UE **hors France** cumulés) est
  **≤ 10 000 € HT** sur l'année civile précédente **et** sur l'année en cours (Légifrance 259 D ;
  BOI-TVA-CHAMP-20-50-40-20). Réservé à un prestataire établi dans **un seul** État membre (c'est
  le cas). Dépassement ⇒ lieu = État du client **dès l'opération qui fait dépasser**. Option
  possible pour taxer dans l'État du client dès le 1er euro.
- **Sous 10 000 €** : l'opération est française ⇒ la **franchise 293 B s'applique** ⇒ facture
  identique au cas 1 (« TVA non applicable, art. 293 B du CGI »). **C'est le cas réel de VRM
  aujourd'hui** (≈ 70 abonnés UE hors France à 12 €/mois de moyenne pour atteindre 10 000 €/an).
- **Au-delà de 10 000 €** : la vente est taxable **dans le pays du client** ; la franchise
  française **ne la couvre plus**. Deux voies :
  1. **Guichet unique OSS (régime Union)** en France : facturer la TVA du pays du client (BE, NL,
     DE…) et la déclarer chaque trimestre (Stripe docs « Tax in the EU »). ⚠️ L'articulation
     « franchisé en base + inscription OSS » n'est **pas tranchée** dans les pages BOFiP lues :
     **NON VÉRIFIÉ**, question à poser au SIE.
  2. **Franchise transfrontalière de l'UE** (directive 2020/285, art. 284 nouveau ; en France
     art. 293 B bis / 293 B ter CGI, BOI-TVA-DECLA-40-15-20260701, page impots.gouv « Je souhaite
     adhérer à la franchise en base TVA européenne ») — **en vigueur depuis le 1/1/2025** :
     - conditions : **CA total dans l'UE ≤ 100 000 €** l'année précédente **et** l'année en cours,
       **et** CA dans l'État du client ≤ **son** seuil national (benchmark DGFiP déc. 2025 :
       **BE 25 000 €**, **NL 20 000 €**, **DE 25 000 €**, **IT 85 000 €**, **ES : aucune
       franchise** ⇒ voie fermée pour l'Espagne) ; être établi en France métropolitaine ; ne pas
       être inscrit à l'OSS non-UE ni à l'IOSS ;
     - démarche : **notification préalable** dans l'espace professionnel (service « Franchise en
       base TVA UE ») ⇒ **numéro d'exemption** individuel (la directive parle d'un suffixe « EX » :
       **NON VÉRIFIÉ** dans les pages françaises) ;
     - obligation : **rapport trimestriel** du CA réalisé dans chaque État membre (zéro compris) ;
       dépassement des 100 000 € ⇒ perte immédiate dans les autres États (fiche focus 4
       impots.gouv, janv. 2026) ;
     - facture : mention de franchise **de l'État du client** (ex. BE « Régime particulier de la
       franchise de taxe ») + numéro d'exemption : formule exacte **NON VÉRIFIÉ**.
- **Ce qui change pour VRM tout de suite** : rien sur la facture ; **compter** le CA B2C UE hors
  France par année civile, et **garder la preuve du pays** du client. Pour un prestataire dont les
  services électroniques UE ne dépassent pas 100 000 €, **un seul élément de preuve** du pays
  (adresse de facturation, pays de la carte, IP…) suffit (règlement d'exécution 282/2011,
  art. 24 ter, tel que modifié en 2017 ; **non relu** ici sur eur-lex).
- **Stripe** : `billing_address_collection: required` (pays du client = preuve) ; le pays de la
  carte est visible sur le paiement.

## Cas 3 — Professionnel de l'UE avec un numéro de TVA

- **TVA** : lieu = **État du client** (règle générale B2B, art. 259-1° CGI / art. 44 directive) ;
  la TVA est **autoliquidée par le client** (art. 196 directive). Aucune TVA française, que VRM
  soit franchisé ou non.
- **Mentions obligatoires** (art. 242 nonies A, ann. II CGI ; BOI-TVA-DECLA-30-20-20-30) :
  - **numéro de TVA de VRM** et **numéro de TVA fourni par le client** (4°) ;
  - mention « **Autoliquidation** » (13°) ; citer l'article n'est pas exigé ;
  - les mentions générales (n°, date, identité et adresse des deux parties, désignation, prix HT).
  - Ne pas mettre « TVA non applicable, art. 293 B » comme justification : la vraie raison est
    l'autoliquidation (les deux peuvent coexister, ⚠️ usage à confirmer).
- **Conséquences pour VRM** :
  - il lui faut un **numéro de TVA intracommunautaire** (un franchisé qui rend des services
    autoliquidés dans un autre État doit être identifié — art. 286 ter CGI, ⚠️ alinéa exact
    **NON VÉRIFIÉ**) ;
  - **déclaration européenne de services (DES)** chaque mois où il y a une telle vente, dans les
    **10 jours** du mois suivant (impots.gouv « Prestations entre assujettis » ;
    BOI-TVA-DECLA-20-20-40) ; papier admis pour un franchisé (version ancienne du BOFiP) ;
  - ces ventes comptent dans le **CA UE** des 100 000 € de la franchise transfrontalière ; leur
    prise en compte dans les seuils 37 500/41 250 € : **NON VÉRIFIÉ**.
- **Contrôle VIES** : vérifier le numéro sur le service VIES de la Commission
  (ec.europa.eu/taxation_customs/vies) **avant** de traiter en autoliquidation, et garder la
  preuve (numéro de consultation, date). Numéro invalide ⇒ traiter comme un particulier (cas 2).
- **Stripe** (docs.stripe.com/tax/checkout/tax-ids ; /tax/invoicing/tax-ids ; /billing/customer) :
  - `tax_id_collection: {enabled: true}` sur Checkout : champ numéro + raison sociale montré selon
    le pays ; **contrôle de format seulement** pendant le paiement ; vérification **asynchrone**
    auprès des bases (VIES pour l'UE) : `pending` / `verified` / `unverified` / `unavailable` ;
    le résultat n'existe que si le numéro est rattaché à un **Customer** (pas en invité) ;
  - Stripe Tax applique l'autoliquidation dès que le **format** est bon, même non vérifié : **à
    ne pas suivre aveuglément** ;
  - sans Stripe Tax : `customer.tax_exempt = "reverse"` ⇒ le PDF affiche « Reverse charge » (en
    anglais) ; ajouter le mot « Autoliquidation » en pied ou champ personnalisé ;
  - le numéro de TVA de VRM se pose dans les réglages de facture du compte (identifiant fiscal du
    compte) ; celui du client apparaît sur la facture quand il est enregistré sur le Customer.

## Cas 4 — Royaume-Uni, Suisse, États-Unis

### Côté français (les trois pays)
- **Professionnel** : lieu hors de France (art. 259-1°) ⇒ pas de TVA française ; mention
  « **TVA non applicable – art. 259-1 du CGI** » (impots.gouv « Prestations entre assujettis »).
- **Particulier** : services électroniques à un non-assujetti **établi hors UE** ⇒ lieu **hors de
  France** (art. 259 B, 12° ; BOI-TVA-CHAMP-20-50-50) ⇒ pas de TVA française ; la facture suit les
  règles françaises (art. 289-0, II-2°). Mention suggérée « TVA non applicable, art. 259 B du
  CGI » : formule **non trouvée** sur une page officielle (⚠️).
- Ces ventes relèvent du **e-reporting** à partir du 1/9/2027.

### Royaume-Uni (gov.uk, VAT Notice 741A ; HMRC manuals ; Revenue and Customs Brief 17/2026)
- **Particulier** : une entreprise **non établie** au Royaume-Uni n'a **aucun seuil** ⇒
  **immatriculation à la TVA britannique dès la première vente** de service numérique à un
  consommateur britannique (ou dans les 30 jours qui précèdent la première vente prévue), TVA
  britannique à facturer (taux : **NON VÉRIFIÉ** ici). ⚠️ **Décision à prendre par Julien** :
  s'immatriculer, ou ne pas vendre aux particuliers du Royaume-Uni.
- **Professionnel** : aujourd'hui autoliquidation par le client ; ⚠️ **à partir du 1er avril
  2027**, le fournisseur étranger devra **facturer la TVA britannique** aux clients professionnels
  britanniques **non immatriculés** (RCB 17/2026, déc. 2026). Le client immatriculé reste en
  autoliquidation.
### Suisse (estv.admin.ch, LTVA art. 10)
- Entreprise étrangère assujettie si son **CA mondial** (Suisse + étranger) atteint **100 000 CHF** ;
  les services informatiques/électroniques à des particuliers suisses peuvent fonder cet
  assujettissement. Sous 100 000 CHF de CA mondial : **pas de TVA suisse**.
- **Professionnel** : impôt sur les acquisitions payé par le client suisse : **NON VÉRIFIÉ** au
  texte près.
### États-Unis (stripe.com, guides « economic nexus » — source fournisseur, pas officielle)
- Pas de TVA fédérale ; **sales tax par État** sur le logiciel en abonnement, imposable dans
  certains États (ex. New York, Texas à 80 %), pas dans d'autres (ex. Californie, Floride).
- Obligation seulement au-delà d'un **seuil de nexus économique** par État (souvent 100 000 $ de
  ventes ou 200 transactions ; 500 000 $ en Californie et au Texas). Pour VRM : très loin,
  **rien à collecter** ; surveiller.
- Particulier ou pro : même traitement côté américain à ce stade.

---

## Récapitulatif

| client | TVA française | autre TVA | mention facture | à collecter |
|---|---|---|---|---|
| Particulier FR | non (franchise) | — | « TVA non applicable, art. 293 B du CGI » | adresse (pays) |
| Particulier UE, total UE hors FR ≤ 10 000 € | non (franchise, lieu FR) | — | idem | adresse (pays) = preuve |
| Particulier UE, au-delà | non | TVA du pays : OSS **ou** franchise UE (BE/NL/DE…, pas ES) | TVA du pays, ou franchise du pays + n° d'exemption | adresse, preuve du pays |
| Pro UE, n° TVA vérifié VIES | non | autoliquidée par le client | n° TVA VRM + n° TVA client + « Autoliquidation » ; DES | n° TVA, raison sociale, adresse |
| Pro UE, n° non vérifié | traiter comme particulier UE | — | comme particulier | — |
| Particulier UK | non | **TVA UK dès la 1re vente** (immatriculation) | — | adresse |
| Pro UK | non | autoliquidation ; **dès le 1/4/2027** TVA UK si client non immatriculé | « TVA non applicable – art. 259-1 du CGI » | n° TVA UK (GB…) |
| Suisse (part./pro) | non | rien sous 100 000 CHF de CA mondial | 259 B (part.) / 259-1 (pro) | adresse |
| États-Unis (part./pro) | non | sales tax seulement au-delà du nexus | 259 B / 259-1 | adresse (État) |

---

## Réglage Stripe proposé — **à NE PAS appliquer, proposition seulement**

| réglage | valeur proposée | pourquoi |
|---|---|---|
| Checkout `billing_address_collection` | `required` | pays du client = preuve du lieu, compteur des 10 000 € UE, repérage UK/US |
| Checkout `tax_id_collection.enabled` | `true` | recueillir n° de TVA + raison sociale des pros |
| Checkout `customer_creation` / Customer obligatoire | Customer toujours créé (pas d'invité) | sans Customer, aucun résultat de vérification du n° de TVA |
| Checkout `customer_update` | `{address: "auto", name: "auto"}` | ranger adresse et raison sociale sur le Customer |
| `automatic_tax` (Stripe Tax) | **désactivé** tant que franchise + sous 10 000 € UE | aucune immatriculation à déclarer ; Stripe Tax appliquerait l'autoliquidation sur le seul format |
| Stripe Tax, surveillance « petit vendeur UE » (seuil 10 000 €) | à **envisager** (option payante, tarif NON VÉRIFIÉ) — sinon compteur VRM | alerte à 90 % du seuil |
| Pied de facture par défaut (modèle de facture du compte / `invoice_settings.footer` de l'abonnement) | « TVA non applicable, art. 293 B du CGI » (jusqu'au 31/12/2027 ; puis référence CIBS confirmée) | mention de franchise |
| Champs personnalisés de facture (`invoice_settings.custom_fields`, 4 max) | « SIREN : … » ; « Entrepreneur individuel (EI) » | identité du vendeur (⚠️ mentions à confirmer) |
| Identifiant fiscal du compte (n° TVA FR) | à poser **seulement une fois obtenu** | requis sur les factures en autoliquidation |
| Customer pro UE | `tax_exempt: "reverse"` **seulement quand** la vérification du n° = `verified` ; pied ou champ « Autoliquidation » ajouté sur ces factures | autoliquidation prouvée ; le PDF Stripe dit « Reverse charge » en anglais |
| Customer pro UE non vérifié | `tax_exempt: "none"`, facture comme un particulier | pas d'autoliquidation sans preuve |
| Pays **GB** (particuliers) | ⚠️ décision Julien : bloquer à l'achat ou s'immatriculer à la TVA UK | pas de seuil pour un non-établi |
| Pays CH, US | aucun réglage ; surveillance des seuils (100 000 CHF mondial ; nexus par État) | rien à collecter aujourd'hui |
| Export mensuel des factures UE pro | n° TVA client + montant HT ⇒ DES avant le 10 du mois suivant | obligation déclarative |

### Questions ouvertes à faire confirmer (SIE ou expert-comptable)
1. Numéro exact de l'article CIBS de la mention de franchise (L. 223-3 ?).
2. Un franchisé en base peut-il s'inscrire à l'OSS pour ses seules ventes B2C UE au-delà de 10 000 € ?
3. Mention exacte d'une facture en franchise transfrontalière (n° d'exemption, suffixe « EX »).
4. Prise en compte des ventes B2B UE (autoliquidées) dans les seuils 37 500 / 41 250 €.
5. Mentions « EI » et note obligatoire ≥ 25 € pour les particuliers.
