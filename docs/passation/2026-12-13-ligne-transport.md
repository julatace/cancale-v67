# 13 déc. — La ligne du transport (Ventes, Achats) et les statuts sur une ligne

Branche `claude/ventes-relais-13dec`. Lot visible : `ligne-transport` (Quoi de neuf).

## Ce que Julien a demandé (mot pour mot)

- « Je trouve pas ça hyper clair, la façon dont est agencé … les colis qui ont été expédiés, les ventes en cours,
  finalisées, annulées … Ça peut être mieux avec notamment les transporteurs à chaque fois et le point de relais dans
  lequel le colis va arriver … Cops le fait. »
- Capture de Kops (Achats) : « Et pareil, il met le logo Mondial Relay au relais. » / « Comme ici par exemple. »
- « Pour les boutons en route, litige, annulé, essaye de faire ça sur une seule ligne. »
- **« Pour les ventes, je veux simplement Mondial Relay, Chronopost, mais pas forcément le point relais où on va
  déposer. C'est plutôt pour les colis à retirer … pour les achats. »**

## Ce qui est livré

1. **Ventes (téléphone)** : sous chaque vente (À envoyer, En route, Terminées), une troisième ligne : le logo et le nom
   du transporteur (celui de SON bordereau, `transporteurCle` de la rangée). Transporteur pas su : « Transporteur
   inconnu » en gris (la ligne est toujours posée : les rangées d'une liste gardent la même hauteur, onglets-v3 V11).
   **Aucun point relais sur une vente** (sa décision).
2. **Achats en route (téléphone)** : la même ligne, avec à droite le **point relais d'arrivée** (icône boutique + nom),
   celui de SA transaction : `harvest_{uid}_suivi_{tx}` → `relaisNom` (extension 5.411, déjà servie) recopié sur la
   ligne d'achat (`arrivee`, src/ecrans/Comptabilite.jsx) — par identité, jamais deviné ; pas relevé ⇒ rien.
   « À retirer » était déjà rangé par point (en-tête du groupe) : inchangé.
3. **Statuts sur une ligne** (Ventes et Achats, téléphone) : les quatre cases de deux rangées de deux (10 déc.)
   deviennent UNE ligne de pilules de 44 (le nom, puis le nombre dans une pastille de largeur réservée), qui défile de
   côté ; la choisie pleine d'encre. Mêmes boutons, mêmes repères (`data-vq-*`, `data-av3-tuile`).
   CSS dans `@layer vrm-v3` : un `!important` de couche l'emporte sur un `!important` hors couche.

## Ce qui a été essayé puis retiré

- Le point relais de l'ACHETEUR sur les ventes (extension 5.644, `vrm_ventes_relais`, capture `sender_id`) : codé,
  testé, puis **retiré entièrement sur sa décision** (« pas forcément le point relais où on va déposer »). Aucune
  version d'extension n'a été publiée : l'extension servie reste 5.643.0.

## Contrats changés (et pourquoi)

- `onglets-v3` V8 : une rangée qui porte sa ligne du transport (`.n-v3-ligne-sous2`) mesure 108 (76 + 32), les autres
  76 ; les pilules de statut (`.vq-une-ligne`) ont le rayon 22 des pilules, plus 20 des cases.
- `LigneListe` (src/natif/v3.jsx) : prop `sous2` facultative (troisième ligne).

## Preuves

- Banc `scripts/bancs/ligne-transport.cjs` (CI part 2) : T1 ventes (ligne sur chaque rangée, logo = SON bordereau,
  aucun point), T2 achats en route (le point = celui du suivi de SA transaction, des rangées sans point), T3 les quatre
  statuts sur une ligne. Rouge sur le code d'avant (8ec5feb).
- `onglets-v3` ventes + achats, 390/1512, clair/sombre : vert.
- Base de démo (`_base-demo-v4`) : `transporteurPdf` sur les bordereaux, suivis d'achats en route avec point
  (commerces inventés).

## Geste de Julien

Aucun (rien à installer).

## Preuves (13 déc.)
- Ancien code (8ec5feb, `git archive`) : banc `ligne-transport` ROUGE, 12 défauts (aucune ligne, aucun logo, aucun point, statuts pas sur une ligne).
- Mutation : `trCle` figé à `'mondialrelay'` dans `RangeeV3Vente` ⇒ T1 « le logo est celui de SON bordereau » ROUGE (clair et sombre) ; remis ⇒ vert.

## Le point relais des achats, lu dans « Détails » (ext. 5.645.0)
Julien (captures « Détails » et « Suivre le colis ») : le point où arrive un achat est dans les informations de la transaction.
MESURÉ (lecture seule, 13 déc.) : 53 lignes `harvest_*_suivi_*`, AUCUNE avec `relaisNom` ; 52 ont déjà leur n° de suivi.
Cause : la page « Détails » lit maintenant `api.vinted.fr/escrow-order-fulfilment/app/v1/escrow_orders/{id}/shipment`
(point dans un OBJET `pickup_point {name, address}`), l'ancienne `/api/v2/escrow_orders/{id}/shipment` rend le point à `null`,
et l'extension n'écoutait que l'ancienne.
- inject.js `RE_SUIVI` : adresses reconnues par leur FIN (tout préfixe, version, hôte vinted), `shipment_journey` compris ;
  la page envoie l'adresse lue (`modele`, id remplacé par {id}).
- background.js `apprendreModeleExpedition` : l'adresse qui a DONNÉ un point (achat de ce compte, destinataire vérifié) est
  apprise (`vrmModeleExpedition`) ; la lecture active la rejoue depuis SA page (`vintedPage`, mêmes bornes), sinon l'ancienne.
  Jamais apprise : un hôte non vinted, une adresse qui ne finit pas par `escrow_orders/{id}/shipment`.
- adresse « RUE, CP, VILLE » (virgule après le code postal) lue.
- Le lien code de retrait ↔ achat par n° de suivi existait déjà (`colisParTx`, `parSuivi`) ; le n° est dans la fiche et le tableau.
Preuves : `audit-relais-dest` 44 verts ; code d'avant ROUGE (N, N2, N3) ; mutations `appris`, `apprise`, `nimporte` ROUGES.
