# 20–21 déc. 2026 — Suite des trains : les PR de l'extension fusionnées en ordre (5.724 → 5.741)

Session « steward de fusion » : fusionner les PR de la passation **dans l'ordre**, versions strictement croissantes, chaque rouge
corrigé à sa cause (jamais un contrôle affaibli), zips livrés, prod vérifiée.

## L'ordre et les numéros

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
Installer la dernière extension (5.741.0 à la fin de la chaîne ; remplacer le dossier, ⟳ dans chaque Chrome ; Orion :
`VRM-Orion-dossier.zip`). Rien d'autre de neuf.
