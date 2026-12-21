# 20–21 déc. 2026 — Suite des trains : train 4 (5.724), puis trains 5 (5.733) et 6 (5.742)

Session « steward de fusion » : fusionner les PR de la passation **dans l'ordre**, versions strictement croissantes, chaque rouge
corrigé à sa cause (jamais un contrôle affaibli), zips livrés, prod vérifiée.

## Changement de méthode (21 déc.) : deux trains au lieu de 19 fusions

La CI met 2 à 3 h par fusion (60 exécutions en file) : à la demande du coordinateur, la chaîne est regroupée en **deux trains**,
chacun livrant UNE version, la plus haute (comme la 5.705, les versions jamais servies n'ont pas besoin d'exister) :
- **Train 5** (`claude/train5-21dec`, PR #2367, **5.733.0**) : #2331, #2333, #2335, #2336, #2325, #2322, #2334, #2138, #2139, #2131, #2318.
- **Train 6** (`claude/train6-21dec`, **5.742.0**, bâti SUR le train 5) : #2353, #2362, #2339, #2356, #2346, #2357, #2343, #2358,
  #2341 (offres, app et serveur), #2365 (`permisgeste`, la partie extension de #2341).
- **Train 7** (`claude/train7-21dec`, PR #2378, **5.743.0**, bâti SUR le train 6, contient les trains 4 à 6) : #2369 (accès
  vérifié côté serveur, 063 corrigée, pas appliquée), #2371 (Kops capté en entier, `kopstout`), #2375 (Republier Leboncoin avec
  SES photos, `repubretoucheslbc`), #2333 suite (un n° de suivi = une carte, anneau du délai), #2370 (codes hors ligne).
  L'exécution du train 6 (rouge aux audits 2 et 3) a été annulée par le coordinateur : le train 7 la remplace.
Vraies fusions dans l'ordre, puis build, gardes `--verifie`, zips, audits ciblés en local ; une exécution de CI par train.
Conflits faits à la main : `AchatsV3.jsx` (#2331 + #2333 + #2131 : prix toujours affiché, « — » s'il n'est pas lu, mention du reçu
sur sa ligne ; « — · détail pas encore lu » et « À domicile » avant « point pas encore connu »), lots de `verifier.yml` (union),
`EXT_CAPACITES` / `FONCTIONS` (+ `permisgeste`), Quoi de neuf (union, du plus récent au plus ancien ; `offres-20-25` retirée
comme le fait #2341). La table ci-dessous garde les numéros de la chaîne d'origine (aucun n'a été servi sauf 5.724).

## L'ordre et les numéros (chaîne d'origine)

| ordre | PR | branche | version | capacité (fonction vérifiée par audit-coherence) |
|---|---|---|---|---|
| 1 | #2313 | `claude/train4-19dec` | 5.724.0 | (train 4 : compteajoute, gesteappris…) |
| 2 | #2333 | `claude/achats-retrait-20dec` | — (app seule) | |
| 3 | #2335 | `claude/lbc-ventes-fausses-20dec` | 5.725.0 | `lbcpanneauprouve` |
| 4 | #2336 | `claude/vc-capture-20dec` | 5.726.0 | `clocheapprise` |
| 5 | #2325 | `claude/catalogue-vinted-fiche` | 5.727.0 | `cataloguechamps` |
| 6 | #2322 | `claude/lecture-seule-20dec` | 5.728.0 | `relecturefond` |
| 7 | #2334 | `claude/orion-connexion-20dec` | 5.729.0 | `orioncode` |
| 8 | #2138 | `claude/vestiaire-suivi-16dec` | 5.730.0 | — |
| 9 | #2139 | `claude/sante-accueil-5671` | 5.731.0 | — |
| 10 | #2131 | `claude/relais-photo-achat` | — (app seule ; 5.732 jamais servie) | |
| 11 | #2318 | `claude/repub-description-20dec` | 5.733.0 | — |
| 12 | #2353 | `claude/repub-reconnu-20dec` | 5.735.0 | `marquesrelevees` → `gardeImageCdn` (5.734 jamais servie) |
| 13 | #2339 | `claude/visite-extension-20dec` | 5.736.0 | `visiteext` → `vrm-visite.js:peutEtre` |
| 14 | #2356 | `claude/offres-auto-message-20dec` | 5.737.0 | `offreaccepteemsg` → `accepteMsgReglage` |
| 15 | #2346 | `claude/robot-differences-20dec` | 5.738.0 | `robotdiff` → `rcTextes` |
| 16 | #2357 | `claude/orion-connecte-21dec` | 5.739.0 | — |
| 17 | #2343 | `claude/repub-photos-20dec` | 5.740.0 | `repubretouches`, `repubreglages` |
| 18 | #2358 | `claude/lbc-transactions-fond-20dec` | 5.741.0 | — (l'app ne promet rien de neuf) |
| 19 | #2362 | `claude/repub-ebay-supprimer-21dec` | — (app seule, sur #2353) | |
| 20 | #2341 + #2365 | `claude/offres-15-20-20dec` + `claude/ext-permis-21dec` | 5.742.0 | `permisgeste` → `permisGeste` |
| 21 | #2369 #2371 #2375 #2333 #2370 | train 7 | 5.743.0 | `kopstout` → `tiersAutresNets`, `repubretoucheslbc` → `planPhotosRepubLbc` |

Chaque branche a fusionné la précédente (chaîne) : à la fusion, seul `main` est à amener. #2343 a attendu sa correction des
capsules (G8) et a pris le premier numéro libre après la chaîne ; #2358 (bâtie sur #2335) aussi, car un numéro ne redescend jamais.

## Les rouges, et leur cause

- **scanner-lecture A (part 1)** : course du BANC (le scanner ouvre la fiche seul après 1 s ; le banc cliquait « Rester ici » trop
  tard sur un runner chargé). Corrigé par un autre agent, PR #2351, avant la fusion du train.
- **onglets-v3 V8/V11, navigation-tache J (part 3)** : « Imprimer » de 76 px qui faisait passer « demain » à la ligne (rangées de
  127 px) ⇒ largeur FIXE 62 px, 11 px (jamais moins, décision du coordinateur), sous-lignes réservées à 66 px ; et la colonne de
  l'ordinateur qui débordait (656 > 639) avec le groupe « Sites » du train 4 ⇒ espacements de la colonne resserrés sous 900 px de haut.
  Mesuré avec les polices de la CI (fontconfig sans Inter → DejaVu Sans : 66–68 px au lieu de 57–59).
- **espace-demo D4 (part 2, 1512 px)** : `vrm_porte_ok_{uid}` réécrit pendant la démo. Cause : la porte (PorteConfidentialite)
  revérifie la session au geste qui revient et `noterVerification` réécrivait le drapeau à CHAQUE fois. Corrigé dans l'APP
  (décision du coordinateur, pas d'exemption) : réécrit seulement s'il change (compte, session) ou s'il a plus d'une heure.
  `audit-porte-ecriture` : 10 vérifications ⇒ 1 écriture ; `--prouve` (la règle d'avant) ⇒ rouge. Exemption retirée du banc.
- **audit-politique-hotes et actions-app P6 (#2353)** : les liens « Ouvrir l'annonce » de `supprimerAncienne.js` (4 sites, ouverts
  sur SON toucher) déclarés ; la recherche de marques apprise (`marquesVintedChercher`, #2325) déclarée lecture GET dans le budget.
- **audit-politique-hotes (#2325)** : une base `https://www.vinted.fr` de `new URL` (catalogueVinted.js), jamais appelée par l'app
  ⇒ déclarée dans la liste fermée avec sa raison.
- **« Pickup » (#2131 contre train 4)** : train 4 rangeait « Pickup » seul chez Chronopost, #2131 (16 déc., Julien : « les DPD
  pickup, souvent, c'est Chronopost. Donc fais-le bien ») le dit « Chronopost ou DPD » sans preuve. Les deux lignes coexistaient
  et cassaient `estPickupAmbigu` ⇒ « Pickup » seul = aucune clé (jamais deviné) ; `audit-transporteur-juste` C1 suit (approuvé).
- **Communauté (#2326 sur main contre train 4)** : #2326 retirait « Créer un groupe » de l'ancienne page à trois onglets ;
  `communaute-separee` (train 4) remplace la page (Revendeurs · Mes groupes, création à UN endroit) ⇒ la page de train 4 gardée,
  la ligne Quoi de neuf de #2326 retirée (approuvé).
- **Feuille d'accord illisible (#2334)** : la coque suivait les jetons `--vu-*` (sombre) mais le texte les `--vb-*` (clair) :
  1,04:1 ⇒ ≥ 4,5:1. Banc `carte-orion-sans-onglet` réécrit sur l'état VISIBLE, mis en CI (part 3).

## Rouges de la CI du train 6, corrigés à leur cause (train 7)
- `audit-coque-tablette` : `achats-boutons.css` posait ses propres requêtes média ⇒ les règles `MQ_ORDINATEUR` / `MQ_TELEPHONE`
  de `src/coque.js`, mot pour mot.
- `audit-centre-aide` : la fiche « prix » (#2341) avait 5 étapes ⇒ 3.
- `audit-traduction(-restes)` : textes des CGV attendues et du prix Extension (`ouverturePaiements.js`) par `trOu`, clés `op.*`
  en 5 langues ; la phrase « 280 caractères au plus » écrite une fois (`reglagesAutoLigne.js`) ; `appliquerPlanPhotos` rend des
  codes, la phrase est dite par `raisonPlanPhotos` dans background.js.
- `audit-dates-paris` : `AchatsVitrine` date un retour par `jourParis`.
- `audit-lectures-lourdes` : Republier ne lit plus `data->cle` par une variable (filtre en ligne).
- `audit-quoi-de-neuf` / exemples : « Nike Air Max 90 » ⇒ un article générique (veste en jean).
- Bancs dont la cible avait bougé (rien d'affaibli, la règle jugée est la même) : attente-photos (catalogueVinted.js),
  studio-reconnaissance R9, vintedgo-adresse, moteur-offres-gardes D (la réponse en conversation reste la seule autre
  écriture permise), lbc-vc-lecture (texte de mutation), accueil-reste A7.
- `audit-moteur-offres-gardes` : un rouge vu UNE fois en local, vert aux trois relances (instable, à surveiller).
- `abonnement-propre` (6 rouges) : les mêmes sur `main` a2e08b77eb ⇒ pas du train ; corrigés par l'agent
  `claude/abonnement-propre-21dec`, à prendre au train suivant.

- Run du train 7 (50800280220), corrigés : `audit-achats-relier` 5 (l'ordre des étapes de #2356 : date avant le lieu) ;
  `audit-ouverture` (React.lazy nu ⇒ `lazySur` dans GestesPartout et PhotosArticles) ; `audit-francais-differe` 86,7 ⇒ 85,8 Ko
  sans toucher la borne : Points relais chargé à la demande depuis Argent (`src/natif/ecrans/pubAchats.js` porte le hook), les
  cartes des offres sorties de PlansSoloPro vers `src/abonnement/OffresVitrine.jsx` (seul Réglages les importe) ;
  `audit-stockage-sur` (clé d'atout nommée `cleAtout`) ; `audit-reglages-auto` (bloc recopié dans background.js) ;
  `audit-panneau-carte` F (fixture à la forme `isSeller` du 20 déc., + un achat du même compte qui ne doit pas sortir) ;
  banc `extension-sobre` S4 (phrase de la visite ≤ 8 mots, 5 langues, 5.743.0 pas encore servie donc même numéro).
- Bancs d'Achats rouges sur le train et verts sur main (retrait-contenu-code, statut-colis, navigation-tache K, ligne-transport T2,
  onglets-v3 V7, puces-egales P0, accessibilité « Tous ») : confiés à l'agent Kops (`claude/train7-fix-retraits-21dec`).
- main amené deux fois (#2340 logo ; #2347 notifications) ; abonnement-propre (#2369 suite) intégré.

## Bancs mis en CI
`carte-orion-sans-onglet` (part 3), `fiche-mini-auto` (part 2, ~15 s), `robot-differences-page` et `robot-differences-app`
(part 3). `ci-controles.py --diff origin/main` : ajouts seulement.

## Rouges de base, hors CI, laissés à leur agent
`republier-choix` K6 ×4 (le même sur main), `coque-ordi` O5 (compte de 14 arrêts clavier périmé), `atelier-vente` /
`publier-article` (agent bancs-publier).

## Pièges vus
- `public/extension-version.json` n'est PAS écrit par `zip-extension.cjs` : le poser à la main à chaque version.
- Les gardes recopiées dans background.js (`recopier-gardes-extension.cjs`) : en conflit, prendre un côté puis RÉGÉNÉRER, jamais
  résoudre le paquet à la main ; `--verifie` doit dire « à l'identique ».
- La ligne « Extension servie » grossit à chaque version : déplacer son détail ancien tel quel dans historique-divers.

## Gestes de Julien
Installer la dernière extension (5.743.0, train 7 ; remplacer le dossier, ⟳ dans chaque Chrome ; Orion :
`VRM-Orion-dossier.zip`). Rien d'autre de neuf.
