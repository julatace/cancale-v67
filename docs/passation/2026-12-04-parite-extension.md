# 4 déc. 2026 — Parité Leboncoin · Vestiaire dans l'extension (chantier F6, ext. 5.526.0)

Consigne (lancement, F6) : « même parité côté extension (Leboncoin, Vestiaire) » — CLAUDE.md §2.11 :
l'objet central est l'ARTICLE, chaque site a les mêmes informations et les mêmes gestes.
Capacité de l'app : `paritesites` (5.526.0, fonction `veilleSitesTick`).

## Ce qui manquait sur Leboncoin / Vestiaire et existait sur Vinted

| geste Vinted | Leboncoin (5.526) | Vestiaire (5.526) |
|---|---|---|
| annonce disparue sans vente ⇒ carte de décision | deux lectures COMPLÈTES de « Mes annonces » (`noterListeLbcComplete`) | « Mes articles » lus en ENTIER (`rangerVcAnnoncesMaintenant`) |
| note de l'acheteur (`<note-acheteur-regle>`) | carte de la personne (`user-card/v2/{uuid}/infos` : `overall_score` 0–1, `received_count`), vue par la page ou lue (budget de LECTURE, 10/h, mémo 7 j) | — (Vestiaire ne montre pas de note d'acheteur) |
| santé du compte vendeur | ta note, tes avis (échelle PAS mesurée : valeurs vues gardées, aucun avis dit « négatif »), statuts de tes annonces | badge, objectifs, taux, vacances (`users/{id}`, forme mesurée le 28 oct.) |
| veille « ordinateur allumé » | conversations, cadence normale 4–7 min, 14 lectures/h | fil des notifications « messages » (forme mesurée le 3 nov.) |
| vacances | SON clic confirmé (`vacances_lbc.demandes[compte] = { voulu, at, confirme: true }`), une annonce à la fois par le geste appris (`retraitLbcAuto`) ; la reprise ne touche QUE ce que les vacances ont mis en pause | pas construit (aucun geste de vacances appris sur Vestiaire) |
| message après la vente | SON réglage (`parite_reglages.leboncoin[compte].apresVente = { actif, textes }`, éteint par défaut) ; la conversation où SON n° de transaction est écrit (deux ⇒ rien) ; jamais une vente d'avant l'allumage ; jamais deux fois | — |

Tout passe par la PAGE de l'onglet du compte (`lbc-inject.js` ordre `lecture`, `vc-inject.js` ordre `vclecture`) :
adresses écrites dans le code, jamais reçues ; une lecture à la fois ; 403/429 ⇒ pause du site ; compte de l'onglet
seulement ; « Tout arrêter », anti-robot et budget de LECTURE respectés.

## Lignes de la base (écrites par l'extension, comparer-échanger sur `rev`)

- `disparues_sites` : `{ e: [{ k, site, c, a, t, av, ti?, f? }] }` — `f` = fermée (la lecture l'a remontrée) ; 60 jours, 200 au plus.
- `notes_lbc` : `{ c: { l_<conv>: { e, n, at } } }` — par CONVERSATION, jamais l'identifiant de la personne.
- `sante_sites` : `{ leboncoin: { [compte]: { etoiles, n, statuts, avis } }, vestiaire: { [compte]: { badge, objectifs, passRate, vendus, vacances } } }`.
- `veille_sites` : `{ c: { l_<conv> | v_<conv>: { site, compte, conv, at, apercu, titre } } }` — rangée AVANT l'annonce ;
  le serveur (`api/_lib/push-serveur.js`, `relireSite`) n'envoie que ce qu'il y RELIT (même site, compte, conversation, instant).
- `vacances_lbc` : `{ demandes, etats }` — l'app écrit `demandes` (SON clic confirmé), l'extension `etats`.
- `parite_reglages` : écrit par l'app (réglage « après la vente »), lu par l'extension.
- `parite_formes` : formes jamais vues (clés et types, jamais une valeur) gardées pour la session suivante.

## Preuves

- `scripts/audit-parite-extension.cjs` : EXÉCUTE le vrai `background.js` (40 contrôles) ; `--prouve` : 16 mutations, chacune rouge ;
  rouge sur un arbre `origin/main` (les règles n'existaient pas).
- `scripts/audit-ordinateur-serveur-route.cjs` R11 (8 contrôles) : la route serveur relit le texte dans `veille_sites`, jamais dans le corps ;
  mutations `sitepreuve`, `sitecle`, `sitelecture` rouges.

## Ce qui reste (côté app, chantier F5 ou suivant)

- Montrer `disparues_sites` (carte de décision), `sante_sites`, `notes_lbc` sur les conversations Leboncoin.
- Écran pour poser `vacances_lbc.demandes` (avec confirmation) et `parite_reglages` (« après la vente ») : tant qu'il
  n'existe pas, ces deux automatismes restent éteints (rien ne les allume).
- Vestiaire : vacances et message après la vente pas construits (aucun geste appris).
