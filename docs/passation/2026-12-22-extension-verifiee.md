# 22 déc. — l'extension vérifiée avant l'ouverture (branche `claude/extension-verifiee-22dec`, extension 5.764.0)

Demande : « que tu sois sûr que l'extension capte bien tout, que le robot envoie bien des messages quand il faut… que tout
soit intelligent ». Puis, à 19 h : « une fois que tout est capté, tu regardes juste les messages… tu vois de l'argent
arriver, hop tu regardes le porte-monnaie ; tu vois une vente, hop tu actualises les ventes ; pareil pour un achat arrivé ».

Partie de `claude/train-ext-13-22dec` (5.763.0), `origin/main` fusionné (déjà à jour). Rien fusionné dans `main`.

## 1. La lecture déclenchée par l'événement (`<declencheurs>`, background.js, 5.764.0)

Mesuré dans le code d'avant : la boîte est déjà relue toutes les 4 à 5 min (`commandesBoiteUn` : page 1, puis le détail de
chaque commande qui a bougé — c'est là que la vente est vue). Mais le porte-monnaie n'était relu que par la moisson complète
(alarme de 20 min, une trentaine de GET), le code de retrait d'un achat arrivé et le PDF d'un bordereau seulement à la visite.

- **Déclencheurs**, sur les champs machine du détail RANGÉ (`transaction.status`, `shipment.status`, `user_side`), seulement
  sur un changement d'état d'une conversation qui a bougé il y a moins de 48 h : vente → 450 ⇒ porte-monnaie (puis dates de
  versement) ; vente 230·230 ⇒ PDF du bordereau (lecture seule) ; achat 230·310 ⇒ code de retrait. Rangés dans
  `chrome.storage.local` (`vrmDeclencheurs`), effacés seulement quand la lecture a réussi, 2 min entre deux essais, 6 h au
  plus. Toutes les gardes (`gardeLecture` : compte de l'onglet, budget, pause 403/429, anti-robot, prudence ; file Vinted).
- **Filet** : la moisson de l'alarme ne part plus que toutes les 2 à 3 h (au hasard, rangé dans `vrmFiletMoisson`) tant que
  la veille de la boîte de CE compte a répondu il y a moins de 15 min (`vrmVeilleBoiteOk`) ; sinon comme avant. Visite et
  retour sur vinted.fr relisent tout comme avant.
- Banc `scripts/audit-lecture-evenement.cjs` (journée de 10 h, horloge avancée, avant/après, 7 mutations) :

| mesure (10 h, 1 compte, onglet ouvert, pas de visite) | avant (5.763) | après (5.764) |
|---|---|---|
| requêtes vers Vinted | 234 | 134 (−43 %) |
| moissons complètes | 31 | 6 |
| vente neuve rangée | 4 min | 2 min |
| porte-monnaie après une vente finalisée | 13 min | 5 min |
| code de retrait demandé (achat au point relais) | jamais (sans visite) | 9 min |
| PDF du bordereau demandé (vente neuve) | jamais (sans visite) | 2 min |
| retrait d'argent SANS message (filet) | 13 min | ≤ 3 h (13 min dans ce tirage) |
| pire heure de lectures de fond | — | 13 (≤ 20) |

Boîte muette 3 h ⇒ la moisson repart à chaque alarme ; 429 ⇒ pause posée, 0 requête dans les 5 min.

## 2. Couverture de la capture — `scripts/audit-capture-couverture.cjs`

Tableau tenu par un contrôle (chaque audit nommé doit exister et exécuter le vrai fond ; `--lancer` les exécute : 50/50
verts, `audit-lecture-incrementale` rouge une fois en parallèle puis vert seul — à surveiller). Trous comblés sur le vrai
fond (5 mutations) : vues, favoris par annonce, masquées, prix `{amount}` gardés par l'allègement ; même titre ×50 ; liste
vide et page partielle n'écrasent rien ; session expirée (401) ; réseau coupé ; fond tué ; deux comptes.

## 3. Le robot sur une journée — `scripts/audit-robot-journee.cjs`

8 h puis 6 jours, deux comptes, moteur d'offres + relances automatiques : 6 écritures attendues, comptées à l'unité près
(acceptation + « je viens d'accepter », refus + SON message, relance livrée, relance point relais) ; jamais au compte B,
jamais pour une vente trop récente / en litige / finalisée / annulée ; fil relu avant l'acceptation ; délai au hasard ;
éteints par défaut ⇒ 0 ; à J+2 la vente livrée la veille reçoit UNE relance. 3 mutations.

## Pour le train

- Extension montée à **5.764.0** (CODE_VERSION, manifeste, `EXT_ATTENDUE`, extension-version.json, lbc-inject/relay, Orion,
  zips refaits). Aucune capacité nouvelle dans `EXT_CAPACITES` (l'app ne promet rien de plus).
- CLAUDE.md fait 59 930 octets : la ligne de §9 n'est PAS ajoutée ici (il faudrait d'abord déplacer un détail). À ajouter :
  « 22 déc. · Lecture déclenchée par l'événement (porte-monnaie, bordereau, code de retrait) + filet de la moisson 2–3 h ;
  234 → 134 requêtes/10 h · `2026-12-22-extension-verifiee.md` · geste : installer 5.764.0 ».
