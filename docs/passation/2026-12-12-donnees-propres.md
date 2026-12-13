# 12 déc. — Données propres (doublons de N°, e-mails « à vérifier », journal des écritures)

Lecture seule de la base de production (SELECT projetés, comptes seulement). Aucune
écriture, aucun N° changé, aucune ligne de test. Ce document ne contient que des
COMPTES (le dépôt est public).

## A. Groupes de N° en double dans les fiches (`vinted_annonce_numeros`)

Reproduit par `cleNum` (majuscules, sans espace, zéros de tête retirés) sur TOUTES les
fiches, présentes ou non : **38 groupes, 92 fiches, 2 vendeurs** (le contrôle de santé
en comptait 28 / 60 avec un autre filtre). Chaque fiche classée par identité seulement
(dressing lu le plus récent, transaction par `item_id`, photo exacte `photoK`,
`recreeDe`) — jamais par titre :

| classe | groupes | fiches |
|---|---|---|
| vendeur sans AUCUNE lecture de dressing : copie ancienne (juillet–août, avant la coupure 013) des fiches d'un autre compte, mêmes identifiants d'annonce | 13 | 34 |
| archive « B » (avant le 9 oct.) : toutes fermées / vendues / absentes du dressing | 13 | 34 |
| même article PROUVÉ (recréation `recreeDe` et/ou photo exacte) | 9 | 18 |
| deux articles passés, tous deux vendus ou absents (aucun présent) | 3 | 6 |
| **deux articles PRÉSENTS non vendus sous un N°** | **0** | **0** |

Une seule fiche de tous ces groupes est présente (masquée par Vinted) : sa jumelle (même
photo) est vendue — le même article, pas deux.

⇒ **Aucun vrai doublon.** Les règles de l'app (`conflitsDeNumeros`, sur `porteursNum` :
annonces en ligne / à confirmer / masquées, ventes à poster, garage) et du serveur
(`numeros-double-presents`, api/_lib/coherence-base.js : fiches ouvertes ET non vendues)
ne comptent que le PRÉSENT : elles ne signalent aucun de ces groupes. Rien n'est à
corriger dans la règle ; `doublonsAReattribuer` n'avait rien à régler. Le chiffre venait
d'un comptage sur toutes les fiches, historiques comprises.

À décider : le vendeur « copie ancienne » (aucun dressing lu, fiches d'avant la coupure
013) — laisser tel quel ou archiver ; rien n'a été touché.

## B. E-mails « à vérifier » (177 au moment de la mesure) et quarantaine (21)

| classe | n | verdict |
|---|---|---|
| bordereau, N° retrouvé par le TITRE (`num-titre`) | 35 | voulu (§5 : un N° par titre se vérifie) |
| « Commande mise à jour pour … » rangées « sans n° de suivi » | 78 | **règle déjà corrigée le 19 nov.** ; toutes d'avant — lignes anciennes |
| autres « suivi sans n° » (fil d'assistance transporteur, colis perdu) | 3 | courrier humain, à lire |
| vente « avec Vérification de l'article » (analyse) | 2 | anciennes (novembre) |
| e-mails envoyés par VRM lui-même (alertes, factures) | 16 | **raté de règle** → famille « e-mail envoyé par VRM » |
| « L'article … a été soldé à … » (favori qui baisse) | 11 | **raté de règle** → famille connue |
| publicités eBay / programme développeur eBay | 11 | **raté de règle** → familles connues |
| avis Google « données partagées avec Vinted », conditions, questionnaire, nouvel article d'un abonnement, commentaire d'évaluation | 8 | **raté de règle** → familles connues |
| litige « problème avec la commande » | 3 | règle déjà là depuis le 1er déc. ; lignes anciennes |
| assistance Vinted, récap des ventes, DAC7 | 5 | à lire (gardés) |
| expéditeurs hors des sites (outils tiers, autres services) | 5 | vraiment inconnus |

Quarantaine (21, propriétaire neutre) : 10 « expéditeur non authentifié » (transferts
iCloud), 7 « adresse personnelle absente du transfert », 3 « adresse de réception
inconnue » (relais Apple), 1 marquée supprimée. **Aucun raté de reconnaissance** : c'est
le PROPRIÉTAIRE qui n'est pas prouvé (§5, adresse de réception) — geste de Julien
(réclamer / prouver l'adresse), rien à changer dans la règle.

Fait :
- `familleConnue` (api/email-inbound.js) reconnaît les familles ci-dessus ; une commande
  eBay, un sujet de site relayé par une adresse vrm.center, un litige ne sont JAMAIS pris.
  La copie de l'app (`familleEmail`, src/ecrans/Comptabilite.jsx) avait perdu trois
  familles : elle est redevenue identique, et `audit-email-formes` compare désormais les
  deux règles ligne à ligne.
- **Reclassement serveur, sur geste** : `POST /api/email-rattacher?mode=reclasser-journal`
  (sa session, base cloisonnée). Ne réécrit que l'état / le type / le résumé des lignes
  `email_reception_*` encore « à vérifier » (écriture conditionnelle) qu'une règle
  d'aujourd'hui range : famille connue, ou « Commande mise à jour » dont la conversation
  est lue dans le HTML d'origine gardé de CET e-mail (identité ; jamais par titre ni date).
  Le propriétaire ne change jamais ; l'état d'avant est gardé (`etatAvant`, `typeAvant`,
  `reclasseLe`) ; aucune notification ; lecture ratée ⇒ 503. **Pas lancé en production,
  et l'app ne l'appelle pas** : à décider. Mesuré : 46 lignes « famille connue » et
  au plus 21 « Commande mise à jour » (celles dont le HTML est encore gardé, 30 jours, et
  dont le lien désigne UNE conversation) seraient rangées ; les ~57 autres « Commande mise
  à jour » n'ont plus de HTML : elles restent « à vérifier » (aucune identité).

## C. Journal des écritures (~20 600 lignes / 24 h)

| chemin | / 24 h | nature |
|---|---|---|
| `harvest_*_seen_urls` (6 lignes) | 3 379 | réécrit toutes les ~20 s de visite ; seuls compteurs et heures changent |
| collecteur d'e-mails (2 lignes, serveur) | 2 845 | battement chaque minute (voulu) |
| `harvest_*_wreq_*` | 2 526 | dont 2 476 sur UNE ligne : la même requête de jeton (corps vide) toutes les ~35 s |
| `panel_diag_capture` | 2 254 | un navigateur toutes les ~17 s : minuterie en variable de module (§4.9) |
| `presence_*` | 2 202 | battements (voulu) |
| `relais_ext` | 1 914 | battement, ≤ 1/min par navigateur (plusieurs profils Chrome) |
| reste (captures, main, comptes, actions…) | ~5 500 | |

Fait (extension, monter la version) :
- requête d'écriture IDENTIQUE déjà rangée par ce navigateur il y a < 30 min ⇒ pas
  réécrite (jamais une conversation, ni une requête liée à un geste) ; mémoire dans
  `chrome.storage.local` ; une écriture ratée n'est pas mémorisée ;
- relevé des chemins : un passage où seuls `n` / `at` / `trames` changent est réécrit au
  plus toutes les 30 min ; un chemin, un statut ou une forme neufs partent tout de suite ;
- diagnostic : l'heure du dernier envoi vit dans le tampon local, au plus un envoi toutes
  les 5 min par navigateur ; rien n'est perdu (le cumul part au tour suivant).

Attendu : ~8 100 lignes / jour en moins (≈ 40 %). Les battements (~6 900) sont voulus ;
à décider : fusionner les deux lignes du collecteur (passage + succès) en une.
`relais_ext` est UNE ligne pour tous les profils Chrome du vendeur (ils s'écrasent l'un
l'autre) — noté, pas touché.

## Preuves

`node scripts/audit-donnees-propres.cjs` (exécute le vrai `background.js`, la vraie route
des e-mails et la vraie route `email-rattacher` sur une fausse base) : vert ; sur
`origin/main` d'avant : 18 rouges. Mutations (fenêtre wreq à 0, fenêtre relevé à 0,
`envoyeLe` ignoré, filtre `owner` retiré, identité de conversation non vérifiée) : rouge
à chaque fois. `audit-email-formes` : 13 rouges sur l'ancien code. `audit-diagnostic`
ajusté (le temps passe entre deux vies du worker : rien n'est perdu).
