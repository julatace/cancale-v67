# 29 nov. 2026 — lot « achats-suivi » : transporteur, suivi, point et code de chaque achat

Julien (capture d'Achats à l'ordinateur, 1512, sombre, tableau) : sur ~10 lignes, UNE seule montrait le transporteur et
le n° de suivi ; les autres « — » dans Transporteur, N° de suivi et Code, même « Arrivé » ou « En route ». « Je veux que tu
affiches les transporteurs, le code de suivi etc. ; en haut je veux que le design des colis à retirer soit mieux. »
Puis (coordinateur, même capture) : en-tête collant qui laisse passer une ligne, bande vide en haut, statuts anciens,
compteur « 2 044 achats » avec un filtre actif, prix « 20 € » à côté de « 13,67 € », vignette vide.

## 1. Mesure (base de production, LECTURE SEULE, projections scalaires, nombres seulement)

| quoi | nombre |
|---|---|
| achats de novembre (comptes de Julien) | 71 (52 non annulés) — 2 comptes seulement en ont |
| … avec la ligne `harvest_{uid}_suivi_{tx}` (n° + transporteur, lue par l'extension) | **20** |
| … avec leur transaction `harvest_{uid}_txn_{tx}` | **0** (l'extension ne lit les transactions que des ventes) |
| … sans ligne de suivi mais avec l'e-mail Vinted « ton achat t'attend / a été livré » relié par SA conversation (`email_track_autre_conv-{conversation}`, `source: 'vinted-commande'`) | 38 des 51 — cet e-mail porte le **point** (`lieu`), parfois le **code**, **jamais** le transporteur ni le n° (carrier « autre ») |
| e-mails des transporteurs (Mondial Relay, Chronopost…) reliables à un achat sans n° de suivi | aucun : ils ne se relient que par le n° (§5) |
| lecture des commandes d'achats (`orders_purchased.capturedAt`) | la plus récente le 23 nov. (6 jours) — 49 achats « en cours » lus avant le 20 nov. |
| commandes sans photo (novembre) | 4 ; aucune n'a sa transaction lue (pas de repli possible par identité) |

**Cause** : le transporteur et le n° ne sont PAS captés pour 51 des 71 achats de novembre — l'extension ne lit le suivi
d'un achat que par sa lecture active (3 par visite, 6 par heure, achats en cours seulement, `capterSuivisAchats`) ou passive
(page ouverte) ; un achat passé « finalisé » sans avoir été lu ne l'est jamais. Ce qui EXISTAIT mais n'était pas montré :
le point (et le code) de l'e-mail Vinted relié par la conversation, et le transporteur d'une source reliée sans n°.
Le tableau ne montrait le transporteur QUE s'il y avait un n° (`ls` exigeait `su`). Les statuts « en route » du 11 nov.
sont ceux de la lecture du 23 nov. : l'écran disait « Mis à jour à l'instant » (la date de la lecture de la BASE).

## 2. Ce qui change

- **Tableau d'Achats (ordinateur)** — `src/natif/ecrans/AchatsTableau.jsx`, `src/ecrans/Comptabilite.jsx` (`lignesA`) :
  - Transporteur (logo + nom) dès qu'une source reliée par identité le nomme (« autre » = l'e-mail Vinted n'en est pas un) ;
  - colonne **Point · code** (remplace « Code ») : le point LU (e-mail relié par SA transaction, SA conversation ou SON n°),
    le code (étape « À retirer » seulement, règle d'avant) en chasse fixe, « avant le 1 déc. » (date LUE), en gras (`--n-ambre`)
    à 2 jours ou moins ;
  - une case vide porte SA raison (`data-achat-manque` : `suivi-pas-lu` · `pas-expedie`, en infobulle) ; la phrase est dite
    UNE fois en tête (« N achats sans n° de suivi : l'extension ne les a pas encore lus sur Vinted ») ;
  - une colonne vide sur TOUTES les lignes se replie (`replieVide`) ;
  - « Statuts lus il y a N jours : ouvre « Mes commandes » sur Vinted pour les relire » UNE fois, et « Mis à jour il y a N
    jours » dans la barre : la date de la lecture de « Mes commandes » (`_harvestSeen`), la plus ancienne des comptes qui ont
    un achat en cours. **Aucune alerte « achat jamais arrivé »** (refusée le 11 oct.) : les statuts restent tels quels, sans ambre ;
  - « 246 sur 2 044 achats » quand le filtre Statut cache des lignes (`uniteSur`, opt-in de `TableauTravail`) ;
  - prix toujours à deux décimales (« 20,00 € ») ; photo de SA transaction quand la commande n'en a pas ;
  - la recherche lit enfin transporteur, n° de suivi, code et point (`texte` était dans un commentaire depuis le 22 nov.).
- **Rangée du téléphone** : transporteur (logo + nom) même sans n°, le point dès « En route », photo de la transaction, prix à
  deux décimales.
- **Colis à retirer (haut d'Achats)** — `src/natif/RetraitsPoints.jsx`, `src/natif/retraits.css` : un point sans transporteur
  nommé (e-mail Vinted) montre l'épingle — plus « Transporteur » à côté d'un carré vide ; le CODE passe de 19 px à 22 px
  (téléphone) / 28 px (ordinateur), sur sa plaque, sélectionnable d'un appui long ; la date limite qui presse en gras
  (`--n-ambre`) ; vignette 52 px. Décisions gardées : pas de « Copier » (21 nov.), échéance dans la ligne sans pastille
  (23 nov.), pas d'orange (23 nov.).
- **Barre du haut (ordinateur)** — `src/designV2/design-v2.css` : une bande pleine de sa couleur couvre le retrait de 14 px
  au-dessus d'elle (des lignes passaient au-dessus de la loupe et de la cloche) ; Achats : plus de marge au-dessus (bande
  vide réduite) ; la barre des outils du tableau couvre la jointure.

## 3. Ce qui manque côté EXTENSION (autre lot, `vinted-sync-extension/` pas touché)

1. **Lire le suivi des achats FINALISÉS jamais lus** : `capterSuivisAchats` (background.js, `rangSuivi`) ne lit que les achats
   en cours ; un achat finalisé sans ligne `harvest_{uid}_suivi_{tx}` ne l'aura jamais. Le lire UNE fois (budget de lecture,
   mêmes bornes) depuis `/transactions/{id}/shipment/journey_summary` ou le détail de transaction (`suiviDeTransaction`).
2. **Plus de débit sur les achats récents sans n°** : 3 par visite / 6 par heure laisse 32 achats « en cours » sans n° après
   plusieurs jours (mesuré). Les achats « expédiés sans n° » sont déjà en tête (`tete`, 5.409) : relever la borne pour CE rang.
3. **Lire la transaction des ACHATS** (`harvest_{uid}_txn_{tx}`, `item_photo`, `shipment`) : 0 sur 71 en novembre — elle
   donnerait la photo manquante (4 en novembre) et le transporteur (`shipment.carrier`), par identité.
4. **Relire « Mes commandes » (achats)** : dernière lecture le 23 nov. — l'app le dit maintenant, l'extension pourrait la
   relire à chaque visite de vinted.fr (lecture, budget de lecture).

## 4. Preuves

- Banc `scripts/bancs/achats-suivi.cjs` (base de volume inventée aux formes mesurées, 1512 et 390, clair et sombre) :
  après **46 verts, 0 rouge** ; sur le build d'origin/main **18 verts, 28 rouges** (T2 point/code, T3 raisons, T4 statuts,
  T5 « sur », T6 prix, T7 barre, T8 photo, R1 code gros et « Transporteur »).
- Mutation (build muté : `manque` toujours vide, « autre » repris comme transporteur) : T3 et R1 rougissent.
- Bancs voisins : `retrait-point-c` 76/2, `retrait-parfait` 152/8, `retraits-visuel` 229/11 — les MÊMES rouges sur
  origin/main (K12, H1 hors ligne, K/V) ; `retrait-billet` 106/0, `relier-achats` 68/0.
- Audits verts : tdz, variables, traduction, coherence, identite, quoi-de-neuf, icones, style-vintex.
- Captures (données inventées) : `docs/design/avant-apres/achats-suivi-tableau-{avant,apres}.png` (1512 sombre),
  `achats-suivi-retirer-{avant,apres}.png` (390 clair).

Geste de Julien : aucun (les manques de §3 sont pour le lot de l'extension).
