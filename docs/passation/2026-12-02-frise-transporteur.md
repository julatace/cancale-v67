# 2 déc. 2026 — lot « frise-transporteur » : pourquoi 39 achats en cours n'ont pas de frise, et la frise à deux témoins sans doublon

Branche `claude/frise-transporteur`, partie de `claude/achats-kops` (#1664, fenêtre « Suivi du colis », pas encore fusionnée à
l'ouverture), `origin/main` fusionné par un vrai `git merge`. **Aucune extension** dans ce lot (aucune version montée).

## La demande

Julien : « fais tout », y compris **compléter la frise** des colis dont « Suivre le colis » n'a jamais été ouvert, en lisant le
suivi chez le transporteur. Mesure du coordinateur : 20 achats en cours sur 59 ont leur frise Vinted ; 163 colis ont déjà des
événements transporteur (`transp_*.evenements`).

## 1. Mesure (base de production, LECTURE SEULE, projections scalaires ; aucun n° ni nom recopié ici)

### Qui écrit `transp_*` aujourd'hui
- **Le serveur seul** (`api/_lib/transporteurs-lecture.js`, règle pure `api/_lib/transporteurs.js`) : passage de l'app ouverte
  (6 n°, 12 s) et **cron** `api/ship-reminders.js` (12 n° par vendeur, 20 s), User-Agent honnête, une requête à la fois par
  transporteur, 1,5 s d'écart, pause par transporteur sur 403/429/défi (`transp_pause`). L'extension ne relaie Mondial Relay
  que pendant une pause du serveur (C3/C4, déjà en place).
- **Transporteurs lus** : Mondial Relay (route publique `mr-fr-mvc`, n° + code postal du point exigé par le site), Chronopost
  (Shop2Shop et Pickup compris), Vinted Go. Colissimo / UPS : lecture par clé retirée le 16 nov. (sa décision) ; DPD, GLS,
  Relais Colis : jamais mesurés (`api/_lib/suivi-public.js`, `VOIES_A_OUVRIR`).
- **Identité** : le n° de suivi exact (`transp_{transporteur}_{n° normalisé}`) ; les n° lus viennent des e-mails ENTRANTS du
  transporteur, des n° saisis à la main et des lignes de suivi Vinted (`harvest_{uid}_suivi_{tx}`) — jamais un n° sortant.
- Lignes : 171 `transp_*` (Mondial Relay 111, Chronopost 29, Vinted Go 31) ; **163 avec événements**.

### Pourquoi les 39 achats « en cours » n'ont rien (59 = `transaction_user_status` waiting / needs_action)
| cause | achats |
|---|---|
| **pas encore expédiés** (« Paiement validé » 5, « Bordereau envoyé au vendeur » 5) : aucun n° n'existe encore | 10 |
| **expédiés, aucun n° de suivi connu de VRM** (« expédiée / en cours d'acheminement » 15, « livrée » 13) | 28 |
| au point relais : n° trouvé par SON code de retrait (e-mail Vinted Go ↔ conversation), ligne Vinted Go à 14 événements — la fenêtre la montre déjà | 1 |

Ce n'est **pas** le transporteur qui manque : **le n° de suivi de l'achat est inconnu**. Les e-mails du transporteur portent le
n° (Mondial Relay 247, Chronopost 98, Vinted Go 49) mais **aucune identité de l'achat** (ni transaction, ni conversation) ; le
seul pont est le code de retrait (165 e-mails en ont un ; 51 codes rangés depuis les conversations, 11 se rejoignent), et il
n'existe qu'à l'arrivée au point. Sur les 163 colis à événements, **123 ne sont reliés à aucun achat** (Mondial Relay 85,
Chronopost 21, Vinted Go 17) : sans n° lu chez Vinted, les relier par le titre serait deviner (§5, refusé).

Les n° que VRM connaît pour ses achats sont DÉJÀ lus chez le transporteur : sur les 52 lignes de suivi Vinted, Mondial Relay
20/21 ont leurs événements, Chronopost 3/3 ; le reste est chez des transporteurs non lus (PRO-CARRIER « CP…IE » 7 dont 3
« introuvable » chez Chronopost, BRT 1, SEUR 1, 16 chiffres sans transporteur nommé 4).

### Pourquoi le n° manque (l'extension ne lit plus le suivi Vinted des achats)
- Les **listes d'achats elles-mêmes sont anciennes** : `harvest_{uid}_orders_purchased` capturée le 22 nov. (compte de 32 achats
  en cours), le 11 nov. (17), le 22 oct. (7). Les 59 « en cours » le sont **dans ces listes** : beaucoup sont sans doute finis.
- Le diagnostic de l'extension servie (5.476.0, `panel_diag_capture`) dit pourquoi : `ventes_lecture_ratee_404` 88,
  `abandon_json_orders_purchased` 18, la réponse de `my_orders` est une **page HTML** (forme « html », 3 771 o) — Vinted ne sert
  plus la liste par cette route ; `visite_echec_repete` 11, `moisson_plafond_heure` 33.
- `capterSuivisAchats` (le seul chemin qui lit le n° et les étapes d'un achat, `journey_summary`) n'a fait **aucune lecture**
  depuis le 20 nov. sur aucun appareil (aucun `suivi_lu_*`, aucun `suivi_refus_*` dans les diagnostics ; 6 lignes écrites pour
  le compte principal entre le 12 nov. et aujourd'hui) ; d'autres appareils sont en prudence (`lecture_prudence_*` 230) ou en
  pause (`visite_en_pause` 331, `visite_prudence` 61, cumul).

### Ce que la frise de #1664 montrait en double
Sur les 36 colis qui ont les DEUX témoins, le même moment est écrit par Vinted et par le transporteur : Chronopost **35 étapes
Vinted sur 35 au même instant** qu'un événement du transporteur (in_depot ↔ SC/SD, shipped ↔ DB, available_for_pickup ↔ AB,
delivered ↔ D) ; Mondial Relay **153 sur 233 à moins d'une minute** (le transporteur date à la minute, Vinted à la seconde) ;
Vinted Go **61 sur 111** (in_depot ↔ in_transit, available_for_pickup ↔ ready_for_pickup, shipment_created ↔ created). Les
paires sont cohérentes (même étape) ; au plus 3 événements du transporteur dans la même minute.

## 2. Ce qui change

- `src/achatsKops.js` `friseSuivi` : une étape Vinted et un événement du transporteur à moins de `FRISE_MEME_MOMENT_MS` (60 s)
  sont le même moment ; paires **une à une**, la plus proche d'abord ; l'événement gardé est celui du transporteur (son lieu),
  marqué `sources: ['transporteur','vinted']`, `code` du transporteur sinon de Vinted, `codes` les deux (l'arrivée au point,
  `arriveeDeFrise`, se lit sur l'un ou l'autre). Aucun événement du transporteur n'est jamais retiré ; la forme rendue est la
  même (+ `codes`, `sources`). `sourcesDeFrise` compte les témoins.
- `src/natif/ecrans/AchatsSuivi.jsx` : « Pourquoi ? » sous la frise dit d'où viennent les étapes (Vinted « Suivre le colis »,
  lu le … ; le transporteur, suivi public lu par VRM avec le n°, le …), combien de moments communs ne sont montrés qu'une fois,
  et, sans ligne du transporteur, pourquoi (transporteur non lu, ou pas de n° connu). Sans frise ET sans n° : « VRM ne connaît
  pas encore le n° de suivi : il vient de Vinted ; le transporteur se lit ensuite tout seul ». Chaque événement porte
  `data-ak-ev-sources`. 5 langues ; « Quoi de neuf » `frise-deux-temoins`.

**Sur les données réelles** (36 colis à deux témoins, calcul local de la règle sur une projection `at`/`code` lue en lecture
seule) : **822 événements montrés avant, 592 après** (Mondial Relay 556 → 410, Chronopost 86 → 51, Vinted Go 180 → 131) ;
l'arrivée au point est trouvée pour les mêmes colis (29/29).

## Ce qui n'est PAS fait (et pourquoi)

- **Lire plus de transporteurs** : DPD, GLS, Relais Colis, BRT, SEUR, PRO-CARRIER (Irlande) n'ont jamais été mesurés ; le
  conteneur ne joint aucun site de transporteur (mondialrelay.fr, vintedgo, laposte, dpd, gls, relaiscolis : connexion refusée
  par le réseau du conteneur, vérifié le 2 déc.). On n'écrit pas de lecteur de page inventé (règle du 12 nov.) ; sans n° connu
  ils ne combleraient rien de toute façon (7 achats en tout depuis octobre).
- **Lecture du transporteur par l'extension** : rien à lire de plus — tous les n° connus de transporteurs lus le sont déjà par
  le serveur. Aucune version d'extension.
- **Le vrai levier** (pour Julien, à décider) : remettre en marche la lecture du n° de suivi des achats. Elle passe par
  `capterSuivisAchats` (requêtes `journey_summary` / `transactions/{tx}`), aujourd'hui à l'arrêt, et par une liste d'achats
  fraîche (`my_orders` répond en HTML). Sa décision du 1er déc. (« aucune requête directe à Vinted ») range ce lecteur dans la
  phase 2 « par la page » (inventaire n° 3 de `2026-12-01-lecture-par-page.md`) : ouvrir la commande dans l'onglet de travail,
  que la page reçoive `journey_summary` et que la capture passive (`suivi_ecrit_passif`, déjà là) range n° + étapes ; le
  serveur lit ensuite le transporteur tout seul. L'adresse de la page d'une commande n'a jamais été mesurée chez lui (voir
  achats-kops, « Actualiser ») : à mesurer d'abord.
- La couverture des 59 ne monte donc pas avec ce lot (21/59 ont une frise, dont 1 par le transporteur seul, relié par son code de retrait) : le manque est le
  n° de suivi de l'achat, pas le transporteur. Ce lot rend juste la frise existante exacte (plus de doublons) et dit la cause.

## 3. Preuves

- `scripts/audit-frise-transporteur.cjs` (exécute `src/achatsKops.js` et le vrai `api/_lib/transporteurs.js`, formes mesurées,
  valeurs inventées) : **13 verts** ; sur l'arbre d'avant (`--racine`, `git archive origin/claude/achats-kops`) **6 rouges**
  (X1, X2, X3, X5, X6, U1) ; `--prouve` **9/9** mutations rouges (pas de fusion, fenêtre de 6 h, paires non une à une, Vinted
  gardé au lieu du transporteur, codes perdus, sources perdues, « retiré » qui redescend, identité par titre, « Pourquoi ? » muet).
  Couvre : identité par n° de suivi (`transpMap.get(normaliserSuivi(su))`, `cleTransp`), « pas su » sans écriture (la frise ne
  fait que lire, null si les deux lectures ratent ; une lecture ratée chez le transporteur ne change ni l'état ni les
  événements), « retiré » reste retiré, aucun doublon entre les deux sources.
- `scripts/audit-achats-kops.cjs` : 10 verts, `--prouve` 9/9 (deux mutations recopiées sur la nouvelle écriture).
- Banc `scripts/bancs/achats-kops.cjs` (Mondial Relay : étape Vinted à la seconde, événement du transporteur à la minute) :
  **78 verts, 0 rouge** ; sur le build d'avant (`BANC_DIST`) **rouge** O6/O8 (7 événements au lieu de 6, « Pourquoi ? » absent).
  Capture : la fenêtre montre 6 étapes, « Colis en cours de tri » une seule fois, avec le lieu du transporteur.

## Geste de Julien

Aucun pour ce lot. Pour que la frise se remplisse sur les achats sans n° : décider de la lecture « par la page » de la commande
(phase 2, inventaire n° 3), à mesurer chez lui.
