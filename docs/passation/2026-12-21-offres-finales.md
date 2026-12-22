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

1. **Migrations 063 et 064 : SA décision, pas un geste de routine.** Règle permanente : aucune session ne les
   applique sans son « oui » explicite pour CETTE migration (voir § Migrations, plus bas : ce qu'elles font, le risque).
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

## Migrations 063 et 064 — ce qu'elles font, le risque (à lire AVANT de dire oui)

Rien n'est appliqué. Une session ne les applique qu'avec l'accord explicite de Julien, migration par migration.

- **063** (`supabase/migrations/063-offres-gratuit-extension.sql`) : `abonnements.plan` accepte « extension » ; crée les
  compteurs du Gratuit (`quotas_gratuits`, décompte atomique), l'essai sans carte (`essais_sans_carte`, un par compte),
  les places de lancement (`offre_lancement`) ; **change la règle d'accès de la base** (`vrm_regle_acces`) : quand
  « abonnement obligatoire » passera à 1, un compte Gratuit ou Extension n'écrit plus directement dans la base (aperçu),
  ses gestes passent par le serveur. **Risque** : c'est la règle qui décide qui peut écrire ; une erreur bloquerait des
  vendeurs (ou en laisserait écrire d'autres). Tant que `abonnement_obligatoire` = 0, rien ne change pour personne.
  Annulation : écrite en tête du fichier.
- **064** (`064-comptes-offre.sql`, APRÈS la 063) : crée `comptes_offre` et `vrm_compte_offre_prendre` — les premiers
  comptes Vinted vus prennent les places de l'offre (1, 5, illimité), sous verrou. Additive, aucune donnée touchée.
  **Risque** : sans elle (paiements ouverts), Gratuit et Extension voient leurs gestes Vinted refusés « pas su » ;
  avec elle, l'ordre d'arrivée fixe quels comptes sont servis. Vérifier ensuite :
  `select to_regprocedure('public.vrm_compte_offre_prendre(uuid,text,text,integer)') is not null as ok;` ⇒ true.

## 21 déc. soir — les réponses de Julien appliquées

- **10 € dans VRM = colis + bordereaux.** Le tampon porte SON numéro (écrit dans l'annonce, ou « je numérote moi-même »)
  ou le titre, à son choix. Écrans nets à 10 € (`ECRANS_EXTENSION`) : Colis, bordereaux, expédition, retraits, comptes
  Vinted. **Ventes, Achats, Annonces retirés** : imprimer un bordereau n'en a pas besoin (Colis porte la liste et le
  bouton). Numérotation VRM (pool, N° donné seul, N° VRM tamponné), compta/URSSAF/CA/bénéfice, achats reliés,
  statistiques : Tout VRM seul (`numerosVrm`, `achatsRelies` ; `src/abonnement/numerosOffre.js`).
- **Annuel 100 € / 200 €** et **Gratuit : 2 offres acceptées par jour** : confirmés (carte Gratuit et tableau).
- **Filigrane = Tout VRM** (`filigraneDansOffre`, `src/abonnement/filigraneOffre.js`, et la même dans background.js) :
  Republier à la main reste dans toutes les offres (Gratuit dans ses 5/mois), photos SANS marque hors Tout VRM ; une
  ligne « Avec Tout VRM : l'ancienne annonce reconnue et ton N° suivi » + bouton. Chemins gardés : studio, sorties de
  dossier, En attente, atelier, Republier à la main et son kit, compta, scanner, lecture des marques de l'extension.
  Offre pas lue ⇒ pas de marque, dit une fois.
- **Leboncoin, Vestiaire, eBay = Tout VRM** : UNE règle `plateformeDansOffre(plan, site)` (api/_lib/plan-regle.js) —
  route `permis` (sorte `plateforme`, et chaque geste), `api/ebay.js` (hors offre : rien de neuf ne part ; ventes faites,
  envoi, argent, retrait restent ; pas su ⇒ 503), réponse d'abonnement (`plateformes`), extension
  (`plateformeDansOffre(site)` de background.js : tout message d'un onglet Leboncoin/Vestiaire/eBay passe par elle ;
  hors offre ou pas lue ⇒ réponse calme `offre-plateforme`, rien capté ni fait) et `vrm-offre-site.js` (UNE ligne calme
  « Leboncoin et Vestiaire : avec Tout VRM » + « Voir les offres » ; « pas su » dit une fois). Pas encore exigé
  (`abonnement_obligatoire` = 0) ⇒ tout reste ouvert, comme avant.
- **« Choisis ton offre »** (Paramètres → Abonnement, `src/abonnement/ChoixForfait.jsx`) : la structure de l'écran qu'il
  aime, aux couleurs à la VTools (zone TOUJOURS sombre, clair comme sombre ; liseré vert d'eau, dégradé cyan→vert sur le
  bouton choisi et le mot « offre », « Recommandé » vert d'eau sur Tout VRM, halo) ; tuiles + cartes glissées au
  téléphone, trois cartes côte à côte à l'ordinateur ; un bouton plein ; paiement pas ouvert dit une fois sur le bouton.
  Les cartes de /tarifs et de l'accueil prennent la même exception. Portée `[data-offres-vtools]` (audit V2, mutations).
- **Essai : 3 jours, d'une source** (`joursEssai` : le serveur, sinon `src/accueil-reglages.js`) ; les bancs lisent
  `api/_lib/essai-regle.js` (plus de « 7 » servi).
- Ouvert : l'extension n'a pas changé de version ici (5.743 servie) — le steward monte la version et refait le zip ;
  l'extension a encore des minuteries Leboncoin/Vestiaire qui ne passent pas par un message (lecture en fond) : non
  gardées ici, à vérifier par l'agent `ext-offres-21dec`.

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

## 21 déc. nuit — « c'est moche » (les propositions) et « encore mieux » (l'écran des offres)

**`ProposerOffre`** (`src/abonnement/ProposerOffre.jsx`) est LA proposition d'offre de l'app : carte compacte sombre (clair comme
sombre), liseré vert d'eau qui respire, carré d'icône, l'offre visée et son prix (source `offresInclus.js`), 2–3 avantages
propres à la raison, UN bouton en dégradé qui ouvre Paramètres → Abonnement sur CETTE offre (`ouvrirOffres`, lue par
`prendreOffreDemandee`). Registre : la première montée est la carte, les suivantes deviennent une rangée au cadenas
(`RangeeVerrou`) qui l'ouvre en feuille ; l'aperçu flouté passe devant (`devant`). Branchée : limites (QuotasGratuit), aperçu
flouté (App.jsx, mêmes mots qu'avant : « a pris fin », « Bienvenue sur VRM », impayé ⇒ portail Stripe), filigrane
(`LigneFiligraneOffre`, donc Atelier, Scanner, Republier ×2), numéros (Paramètres → Numéros), Kops (feuille d'un compte vu
dans les mails), sites fermés à la publication (`PublierAussi`, `siteFermeIci` de `src/abonnement/plateformeOffre.js` :
fermé seulement quand l'offre LUE l'exclut, « pas su » ne ferme rien à l'écran — le geste est refusé ailleurs). La compta
et les stats sont couvertes par l'aperçu flouté (écrans entiers).

**L'écran des offres** : illustration abstraite par carte (orbe / orbes reliés / constellation, SVG, couleurs par
variables `--vf-c*`), mini-icônes en carrés teintés, « ce que tu gagnes » en gras, prix qui roulent chiffre par chiffre,
l'annuel en prix par mois (« 8,33 € /mois », « 100 € /an » dessous), entrée en ressort et profondeur (cascade 15 ms, la
règle de src/CLAUDE.md), bascule 3D au changement d'offre (WAAPI), liseré en dégradé qui tourne autour de la choisie,
reflet lent sur la recommandée, reflet du bouton plein ; le bouton PLEIN de Tout VRM (l'essai) est en bas, aligné sur les
autres ; « Comparer en détail » (tableau `lignesComparaison`, offresInclus.js), « Sans engagement · Résiliable en 2 gestes ·
Paiement Stripe », trois questions. Mouvement réduit ⇒ rien ne bouge.
⚠️ **GSAP depuis cdnjs n'est PAS utilisé** : la CSP de production (`vercel.json`, `script-src`) n'autorise pas cdnjs ; ajouter
une origine de script tiers en production est une décision de sécurité. Tout est en CSS + Web Animations API, sans dépendance.
Ouvert : /tarifs garde sa propre copie des lignes du tableau (épinglée par ses audits).

## 22 déc. · revue du coordinateur (prix en double, capsule blanche)

- **Tuiles du sélecteur : le nom et la diode seulement.** Le prix (« 20 € /mois ») était écrit sur la tuile ET sur la carte :
  « le même nombre ne s'écrit jamais deux fois sur un écran ». Les tuiles restent le sélecteur (radio, clavier, la carte
  choisie s'y accroche), le prix vit sur la carte. Banc `abonnement-propre` (forfait) : « les tuiles disent le nom seul ».
- **Ventes en aperçu flouté** : « Relier un compte » était le plein blanc v4 (`BoutonBlanc`) juste au-dessus du dégradé de
  `ProposerOffre` (deux pleins, une capsule blanche). Quand l'écran est en aperçu (`ecranEnApercu('ventes')`,
  `src/abonnement/offresApp.js`, lu sur l'abonnement publié), le geste devient une `.sb-touche` ; hors aperçu rien ne change.
  Banc : « Ventes en aperçu : … en touche, aucun plein à côté ».
- **La carte à deux autres endroits**, capturées : limite atteinte (Gratuit 5/5 republications, vers Extension, bouton en
  contour : un seul plein à l'écran) et filigrane (scanner, offre Extension, vers Tout VRM).

## 22 déc. · défauts de la QA (banc `parcours-offres`, docs/qa/matrice.md), corrigés

Banc repris de `claude/qa-matrice-21dec` et mis en CI (part 1, la grille du 21 déc. bloque par défaut). Rouge sur l'arbre d'avant
(6 rouges : D1 ×3, D2, D3, D4), vert après (53/53), `--prouve` 13/13 (5 mutations D1–D4 ajoutées, jugées grille comprise).

- **D1 · Extension, imprimer ses bordereaux** : `colis`, `cat_bord`, `cat_expedition`, `retraits` ne sont jamais montés
  (`ONGLETS_DEPLACES` ⇒ Ventes, Achats) : la règle les nommait, l'impression restait floutée sans le dire. Désormais
  `ECRANS_EXTENSION = ['vintedaccounts']` et `ZONES_EXTENSION` (src/abonnement/offresApp.js) : Ventes et Achats restent en
  aperçu, mais leur zone colis (Ventes : la section colis hors liste « Toutes » ; Achats : « À retirer », points et codes) est
  NETTE et TOUCHABLE (`data-apercu-garde="zone"`, posé par `ApercuSansAbonnement` à chaque rendu ; les onglets de vue restent
  touchables pour revenir aux colis). La carte d'aperçu de l'Extension dit « ici tes colis, bordereaux et codes de retrait ».
- **D2 · bordereau capté** : famille `bordereau` (`harvest_{uid}_label_{tx|latest}`) dans `FAMILLES_GESTE`
  (api/_lib/lignes-geste.js), pour toutes les offres ; l'extension l'envoie à la route (`LIGNES_GESTE_RE`, **5.760.0**).
- **D3 · une vérification ne prend jamais de place** : `placeLue` (api/_lib/offres-serveur.js) lit `comptes_offre` (064) et, si
  elle existe, `comptes_offre_liberations` (065 de #2391 : places gelées 7 j pour un AUTRE compte ; 404 ⇒ aucune gelée) — la même
  règle que `vrm_compte_offre_prendre`, sans rien écrire. `verifier: true` et les lignes captées (`lignes-geste`) la lisent ; seul
  un vrai geste (`rangCompte`) prend une place. « Libérer une place » (#2391) marche donc tel quel. Aucune migration nouvelle.
- **D4 · un bordereau n'est jamais refusé** : `sorte === 'bordereau'` saute la porte des comptes ; ses lignes aussi.
- **D7 · textes** : centre d'aide (`scripts/aide-contenu.cjs`, régénéré) à la grille finale (Gratuit 5 republications et
  10 favoris PAR MOIS, aucun quota d'achats reliés ; Extension 10 € / 100 € par an ; Tout VRM 20 € / 200 € par an ; essai sur
  Tout VRM seul ; plus d'offre « Une plateforme ») ; commentaires serveur alignés. D5, D6, D6b : verts sur cette branche.
- **Décisions prises par le coordinateur pour Julien** : Q3 — les codes de retrait font partie des « colis » de l'Extension (oui) ;
  Q4 — `past_due` garde l'offre pendant que Stripe réessaie (gardé) ; Q1 — répondre / accepter / contre-offrir à la main au Gratuit
  reste refusé comme payant (règle actuelle), **question posée à Julien**.
- ⚠️ Extension montée à **5.760.0** (un numéro libre au-dessus des branches ouvertes, 5.753 au plus) : le train peut la renuméroter.
