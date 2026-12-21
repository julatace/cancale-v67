# 21 décembre 2026 — les offres finales : Gratuit · Extension 10 € · Tout VRM 20 €

Branche `claude/offres-finales-21dec` (partie de `claude/train7-21dec`), PR « pour le prochain train app ».
Remplace les offres du 20 déc. (Gratuit / 10 / 15 / 20 €, `2026-12-20-offres-10-15-20.md`) et du 19 déc. (20 / 25 €).

## Ce que Julien a dit (21 déc., mot pour mot)

> « Après, du coup, sur la version gratuite, du coup, c'est un seul compte Vinted que l'on peut connecter sur
> l'extension gratuite. Après, c'est 5 comptes Vinted pour 10 €. Et après […] c'est autant qu'on veut. […] Après, pour
> Kops, c'est que dans la version à 15 €. »

Puis, à la question « l'offre à 20 € existe-t-elle encore ? » :

> « Non, on a l'offre gratuite, donc avec 5 republications, 10 messages aux favoris par mois. On a ensuite la version à
> 10 € où c'est l'extension avec absolument tout, avec une petite partie de l'application, mais du coup aucune
> fonctionnalité CRM. Et après l'option à 20 € où il y a absolument tout. On n'a pas d'option à 15 €, tu vois. J'ai
> oublié de te dire ça. Donc pour l'option à 15 €, du coup, prends les informations que je t'ai dit tout à l'heure, tu
> prends tout en compte dans l'abonnement à 20 €. »

## Les trois offres (la source : `api/_lib/plan-offres.js`)

| | Gratuit (0 €) | Extension (10 €/mois, `extension`) | Tout VRM (20 €/mois, `pro`) |
|---|---|---|---|
| comptes Vinted servis par l'extension | **1** | **5** | sans limite |
| republications | **5 par mois** | sans limite | sans limite |
| messages aux favoris | **10 par mois** | sans limite | sans limite |
| offres acceptées | 2 par jour (gardé du 20 déc., voir « à trancher ») | sans limite | sans limite |
| Kops | non | **non** | **oui (cette offre seule)** |
| CRM (fiches acheteurs eBay…) | non | **non** | oui |
| VRM (l'app) | aperçu flouté ; ses nouvelles ventes Vinted s'enregistrent | une petite partie, en lecture (liste ci-dessous) | tout |
| autres plateformes (Leboncoin, eBay, Vestiaire) | non | non | oui |
| essai 3 jours sans carte | — | non | oui |

L'année = 10 × le mois : 100 € et 200 €. L'id `pro` reste celui de la base (`abonnements.plan`) ; seul le nom
affiché change (« Tout VRM »). L'id `solo` (15 €) n'est plus vendu, ni essayé, ni affiché ; un ancien abonnement à ce
prix reste reconnu par sa clé Stripe (rien d'autre).

### Ce que comprend l'offre Extension (10 €), exactement
- **L'extension avec absolument tout**, sur **jusqu'à 5 comptes Vinted** : republier, messages aux favoris, offres
  (accepter, refuser, contre-offre), baisses de prix par règle, masquer ailleurs, bordereaux, relances, automatismes —
  sans quota. Seuls les plafonds de sécurité de CLAUDE.md §3 s'appliquent (50 actions/h, 15 favoris/h, pauses 403/429,
  arrêt au captcha…).
- **Dans VRM, en lecture** : Ventes, Achats, Colis (à envoyer) et Retraits, Annonces, Comptes Vinted
  (`ECRANS_EXTENSION`, `src/abonnement/offresApp.js`) ; Automatismes et Paramètres modifiables.
- **Pas compris** : CRM, Kops, compta / URSSAF / bénéfice / statistiques, export, Messages, Stock, Aujourd'hui (Ma
  journée), Leboncoin, eBay, Vestiaire. Ces écrans restent en aperçu flouté.

## Ce qui est tenu, et où

- **Une seule source** : `api/_lib/plan-offres.js` (`PRIX_EXTENSION_CENTIMES` 1000, `PRIX_PRO_CENTIMES` 2000,
  `OFFRES_VENDUES`, `LIMITES_OFFRES`, `OFFRES`) ; la règle `api/_lib/plan-regle.js` en dérive `QUOTAS_GRATUIT`,
  `droitsDuPlan` (`comptesVinted`, `kops`, `crm`, `app`), `PLANS_PAYANTS` = [extension, pro], `PLANS_ESSAI` = [pro],
  et la porte `kops`.
- **Le serveur décide** (`api/_lib/offres-serveur.js` `decisionServeur`, route `POST /api/compte?mode=permis`) :
  - accès pas lu ⇒ « pas su » (503), jamais libre (avant : libre) ;
  - le COMPTE Vinted du geste : l'extension le dit (`permisGeste(…, { compte })`) ; Gratuit et Extension : un compte
    non dit ⇒ refusé (« mets l'extension à jour ») ; les premiers comptes vus prennent les places, une fois pour
    toutes (table `comptes_offre`, rpc `vrm_compte_offre_prendre`, migration **064**, sous verrou) ; au-delà ⇒
    refusé, une phrase et le bouton d'offre ; registre muet ⇒ 503 ;
  - Kops : `permisGeste('kops')` avant chaque lecture de Kops (`tiersKopsPermis`, background.js) ⇒ refusé hors Tout VRM ;
  - CRM eBay : `api/ebay.js`, actions `crm*` ⇒ 403 `offre-crm` hors Tout VRM, 503 si pas su ;
  - les lignes écrites pour Gratuit/Extension (`api/_lib/lignes-geste.js`) : Extension range aussi ses achats ; une
    ligne d'un compte Vinted au-delà des places est refusée ; `vinted_brouillon_{n}` n'est PAS un compte (corrigé).
  - Paiement : une offre qui ne se vend plus (`solo`) ⇒ 400 **avant** tout le reste ; la référence des CGV = Tout VRM
    20 € (`PRIX_CGV`).
- **Les écrans** : `/tarifs` (`src/tarifs/Tarifs.jsx`), l'accueil (`src/Accueil.jsx`), Paramètres → Abonnement
  (`src/abonnement/OffresVitrine.jsx`, `src/ecrans/Reglages.jsx`) lisent `src/abonnement/offresInclus.js` (nombres de
  la source, mots de `tr()`, clés `offres.*` dans les 5 langues). Trois offres, rayon 12, aucune pastille, un seul
  bouton plein, pas d'orange. Une limite atteinte : une ligne courte + « Passer à … ».
- **CGV** `public/legal/cgv.html` : version `2026-12-21` (`CGV_VERSION`), Extension 10,00 €, Tout VRM 20,00 €, annuel
  100/200 €, plus de 15,00 €.
- **Quoi de neuf** : `offres-finales`.

## Preuves

- `node scripts/audit-offres-finales.cjs` (nouveau) : 32 verts ; **30 rouges sur l'ancien code** (`git archive` de
  `origin/claude/train7-21dec`) ; `--prouve` : 15/15 mutations attrapées.
- `audit-offres-serveur` 69 verts (`--prouve` 27/27, dont : favoris par semaine, Extension comptes illimités, compte
  non dit = permis, Kops ouvert) ; `audit-lignes-geste` 35 verts (`--prouve` 13/13) ; `audit-plans-solo-pro` 74 ;
  `audit-formule-annuelle` 34 (`--prouve` 8/8) ; `audit-ouverture-paiements` 32 (`--prouve` 7/7) ; `audit-abonnement`
  105 ; `audit-abonnement-extension` 57 ; `audit-traduction` 56 ; les audits eBay (mock `vrm_acces` à la vraie forme).

## Gestes de Julien

1. **Appliquer la 063 puis la 064** (dans cet ordre, SQL Editor de Supabase). La 064 crée `comptes_offre` et
   `vrm_compte_offre_prendre`. Sans elle, Gratuit et Extension voient leurs gestes Vinted refusés (« réessaie ») dès
   que l'abonnement est obligatoire — rien ne change tant que `abonnement_obligatoire` = 0.
   Vérifier : `select to_regprocedure('public.vrm_compte_offre_prendre(uuid,text,text,integer)') is not null as ok;` ⇒ true.
2. **Stripe** (mode Test d'abord) — quatre prix, clé de recherche EXACTE, « Transférer la clé » coché :

   | produit | montant | rythme | clé de recherche |
   |---|---|---|---|
   | VRM Extension | **10,00 €** | Mensuel | `vrm_extension_mensuel` |
   | VRM Extension | **100,00 €** | Annuel | `vrm_extension_annuel` |
   | VRM Tout VRM | **20,00 €** | Mensuel | `vrm_toutes_mensuel` |
   | VRM Tout VRM | **200,00 €** | Annuel | `vrm_toutes_annuel` |

   **Ne PAS créer** `vrm_solo_mensuel` / `vrm_solo_annuel` (15 € / 150 €) : s'ils existent, les **archiver**
   (les abonnés existants gardent leur prix). Archiver aussi les anciens (16,99 €, 19,99 €, 169,90 €, 199,90 €,
   `vrm_compte_sup`, `vrm_mensuel` 20,00 €, `vrm_pro_mensuel` 25,00 €, `vrm_pro_annuel` 250,00 €).
   Coupons inchangés : `vrm_lancement_vie` (10 %, pour toujours), `vrm_bienvenue_mois` (10 %, une fois).
   Le reste (webhook, clés, CGV publiques, portail) : `2026-12-20-offres-10-15-20.md` §3–4.
3. Faire relire les CGV du 21 déc.

## À trancher / ouvert

- **Gratuit : « 2 offres acceptées par jour »** (décidé le 20 déc.) est GARDÉ ; Julien ne l'a pas redit le 21. À
  confirmer (retirer = `offresJour: null` dans `plan-offres.js`).
- **« Même 10 €, il n'y a pas les ventes, il n'y a pas les achats »** (dit plus tôt) contredit « une petite partie
  de l'application » (le 21) : on a suivi la dernière parole (Ventes, Achats, Colis, Annonces, Comptes en lecture). À
  confirmer ; changer = `ECRANS_EXTENSION` dans `src/abonnement/offresApp.js`.
- **Libérer une place de compte** : aucun geste encore (un compte Vinted qui a pris une place la garde). À construire
  si un vendeur change de compte (Paramètres → Abonnement → « Comptes Vinted »).
- Extension (10 €) : les colis dépendent des lignes que l'extension range ; certaines données de colis (emails,
  bordereaux) peuvent manquer à l'écran.
- **Extension** : `background.js` a changé (compte dans `permis`, Kops, achats rangés) **sans** monter la version ni
  refaire le zip — c'est l'intendant des versions du train qui le fait (`audit-extension-zip`).
- Bancs de rendu qui servent encore une offre `solo` simulée (`plans-solo-pro`, `solo-plateformes`,
  `formule-annuelle`, `comptes-sup`, `clic-partout`…) : pas relancés ici (disque) ; à refaire au train.
