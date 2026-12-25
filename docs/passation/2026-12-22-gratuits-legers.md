# 22 décembre 2026 — Grille 9,99 / 19,99 / 24,99 €, gratuits légers, essai sur toutes les offres, offre de lancement

> ⚠️ **23 déc. : la 063 et la 068 sont APPLIQUÉES en production** (par Julien). Ce qui suit dit « pas appliquée » : c'est l'état du 22 déc.


Branche `claude/gratuits-legers-22dec`, **pas fusionnée dans `main`** (la session qui l'a lancée décide).

## Les décisions de Julien (22 déc.)

| offre | clé du plan | quoi |
|---|---|---|
| **Gratuit** | `gratuit` | 1 compte Vinted ; 5 republications et 10 messages aux favoris par MOIS ; 2 offres acceptées par jour. Seulement les annonces ACTUELLES, lues à l'ouverture de l'app ou du panneau. Ni historique, ni lecture en arrière-plan, ni IA. Bordereaux imprimables. |
| **9,99 €** | `extension` | UNE plateforme (Vinted, ou eBay quand il sera ouvert aux clients). Elle est rangée côté serveur et se change par SON toucher confirmé. Pas d'IA. L'extension sans limite. Dans l'app : ventes sans totaux, annonces, colis et bordereaux, comptes. |
| **19,99 €** | `pro` | UNE plateforme, tout VRM (IA, CRM, Kops, compta, numéros VRM). |
| **24,99 €** | `illimite` | Vinted ET eBay (puis Leboncoin et Vestiaire), tout VRM. C'est l'ancien « Illimité ». |

- Au mois ou à l'an : 99,99 / 199,99 / 249,99 € (19 h 45 : « tous les prix un centime de moins »). Montants dans `api/_lib/plan-offres.js` seulement ; une remise s'écrit par `prixRemise` (arrondi comme Stripe : 19,99 € −30 % = 13,99 €). CGV version `2026-12-22.2`.
- Clés Stripe : `vrm_extension_*`, `vrm_toutes_*`, `vrm_illimite_*`. Solo n'est plus vendu.
- Un abonnement `vrm_toutes` souscrit avant les CGV du 22 déc. (`CGV_GRILLE_DEPUIS`) est lu comme `illimite`, à son prix : rien ne se perd.
- Le propriétaire de l'installation est lu comme `illimite`.
- **17 h 53 : essai de 3 jours sur les TROIS offres payantes**, sans carte. Un seul essai par compte, toutes offres confondues, décidé par le serveur.
  - Même compte, même e-mail ou même compte Vinted ⇒ 409, pas de second essai.
  - À la fin, retour au Gratuit, rien d'effacé.
  - `PLANS_ESSAI` dans `api/_lib/plan-regle.js`.
- **17 h 55 : offre de lancement.**
  - Les 20 premiers abonnés qui PAIENT ont −30 % à vie sur l'offre choisie (6,99 / 13,99 / 17,49 €).
  - Du 21e au 100e : −10 % à vie. Les deux remises ne s'additionnent jamais.
  - Le rang est compté par le serveur, au premier paiement réussi après l'essai. Le compteur est atomique (`vrm_lancement_place`, migration 063), donc jamais deux rangs 20.
  - Un abonné qui résilie puis revient garde son rang.
  - Coupons « forever » : `vrm_premiers_vie` (30 %) et `vrm_lancement_vie` (10 %). Le serveur vérifie leur pourcentage et leur durée ; un coupon absent ou faux ⇒ aucune remise, et c'est dit.
  - Facture Stripe lue sous la forme actuelle `parent.subscription_details.subscription` (l'ancienne `subscription` reste lue).
  - Route publique `GET /api/compte?mode=places-lancement` : deux nombres, en cache 60 s. /tarifs et l'écran Abonnement affichent « −30 % à vie pour les 20 premiers, il en reste N » seulement si N est lu.

## Où est la règle

- `api/_lib/plan-offres.js` : `LIMITES_OFFRES` (dont `ia`), prix, `OFFRES_VENDUES`.
- `api/_lib/plan-regle.js` : `planEffectif`, `regleVentes`, `plateformeDansOffre`, `PLANS_UNE_PLATEFORME`, `PLATEFORMES_EXTENSION`, `iaPermise`, `PLANS_ESSAI`.
- `api/_lib/gratuits-legers.js` : familles de lignes par plan, fenêtre de lecture, plafonds, effacement.
- `api/_lib/offres-serveur.js` : essai sans carte, `planServeur`, `couponDuRang`, `remiseLancement`, `placesLancement`.
- `src/abonnement/porteIa.js` : la porte de l'IA dans l'app. `src/abonnement/plateformeOffre.js` lit `plateformeSolo`.
- CGV du 22 déc. : `public/legal/cgv.html`.

## Migration 068 — ÉCRITE, PAS APPLIQUÉE

`supabase/migrations/068-gratuits-legers.sql` contient :
- `activite_gratuits` ;
- le compteur d'écritures par heure ;
- le déclencheur des plafonds sur `app_data` ;
- l'effacement des Gratuits inactifs depuis 3 mois, **éteint** (`effacement_gratuits = '0'`) ;
- le plan `illimite` et l'essai `extension` acceptés ;
- `vrm_acces_pour` redéfinie : un essai à 10 € n'ouvre PAS la RLS, l'Extension écrit par `lignes-geste`.

## L'extension

`background.js` et `vrm-badge.js` ont changé **sans changement de version** (le train ext s'en charge) :
- pause sur 429 de `lignes-geste` ;
- `illimite` lu comme offre (Kops et panneau) ;
- l'offre à 25 € porte pour l'instant le nom de la plus haute offre (`of_pro`) dans le panneau, en attendant sa clé.

## Gestes de Julien

1. Appliquer la 063 si ce n'est pas fait, puis la 068 (SQL Editor).
2. Stripe : suivre `docs/lancement/stripe-pas-a-pas.md` (6 prix, 3 coupons, portail avec 3 produits, archiver Solo).

## Preuves

Audits verts, avec mutations (`--prouve`) :
- `audit-offres-serveur` (bloc L1 : vraie forme de facture, 21e sans −30 %, pas de cumul, rien avant un paiement réussi, 10 € avec essai, pas de second essai) ;
- `audit-plans-solo-pro`, `audit-gratuits-legers`, `audit-lignes-geste` ;
- `audit-lancement`, `audit-ouverture-paiements`, `audit-offres-finales`, `audit-formule-annuelle`, `audit-acces-payeur`.

Simulation des coûts : sections F à I de la simulation remise à la session qui a lancé la branche.

## 22 déc. soir — l'offre à 9,99 € n'est plus floutée (grille du 22 déc.)

Relevé par le chantier « regard revendeur » : à 9,99 €, VRM s'ouvrait flouté (9 gestes sur 12 fermés, carte « Dans l'offre
Tout VRM »). La grille de Julien : **Gratuit · 9,99 € une plateforme, tout VRM illimité sans IA · 19,99 € une plateforme
avec l'IA · 24,99 € Vinted + eBay**.

- `api/_lib/plan-offres.js` `LIMITES_OFFRES.extension` : `app: 'complete'`, N° VRM, achats reliés, filigrane ; `kops`/`crm`
  restent à 19,99 € (Julien : « 20 € … plus le CRM ») — **à confirmer par Julien** ; 5 comptes Vinted gardés (CGV).
- `api/_lib/plan-regle.js` `OFFRE_MINIMALE` : stock, compta, achats reliés, N°, filigrane dès `extension` ; IA et CRM dès
  `pro`. `decisionEbayPlan` : à 9,99 € toutes les actions eBay de SA plateforme (le CRM garde sa porte `crm*`).
  `decisionGeste` : le bordereau d'une vente faite ailleurs permis comme à 19,99 €.
- `src/abonnement/offresApp.js` : abonnement vivant à 9,99 € ⇒ aucun écran en aperçu ; `PLANS_APERCU = ['gratuit']`
  (ses automatismes s'écrivent en direct).
- `supabase/migrations/068-gratuits-legers.sql` (écrite, PAS appliquée) : `vrm_acces_pour` n'exclut plus l'offre à 9,99 €
  ni son essai. ⚠️ Appliquer la 063 SANS la 068 laisserait un abonné à 9,99 € sans accès en base (lecture seule) : les deux
  ensemble.
- CGV version 3 (`CGV_VERSION` 2026-12-22.3) : l'article 9,99 € dit tout VRM sauf IA, CRM et Kops.
- Audits : `audit-gratuits-legers` (mutations « 9,99 € : Ventes floutée », « compta fermée », « CRM ouvert », « eBay bridé »,
  « la base fermée »), `audit-offres-serveur`, `audit-offres-finales`, banc `parcours-offres` (Ventes nette à 9,99 €,
  390/1512).
