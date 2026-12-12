# 12 déc. — Bancs d'impression remis au design v4 (branche `claude/bancs-impression-12dec`)

Suite du lot colis (`2026-12-12-colis.md`, point 3) : des bancs d'impression HORS CI étaient rouges sur `main` parce
que leurs sélecteurs dataient de l'écran Colis d'avant le v4. Chaque correction ne touche que la LECTURE de l'écran
(où est le geste, quel repère porte le nombre) ; aucun contrôle n'est affaibli, aucun seuil changé.

| banc | sur `main` | ici | ce qui a changé |
|---|---|---|---|
| `impression-simple` | 12 rouges | 57 verts (A, B) | bouton plein = `data-n-variante="plein"` (toujours UN exigé) ; le papier retenu lu dans le ⋯ (A7b) ; B6 ouvre le ⋯ |
| `tout-imprimer-compte` | 6 rouges | 18 verts | le NOMBRE jugé (« Imprimer 2 bordereaux ») ; « Choisir » dans le ⋯ |
| `lot-bordereaux` | 6 rouges | 17 verts | « Choisir » dans le ⋯ ; l'ordre lu sur les rangées v4 (`data-vn-rang`) |
| `selection-bordereaux` | 2 rouges | 48 verts | N° lu sur la plaque de la rangée (`data-vn-num`) ; « Choisir » dans le ⋯ |
| `ventes-a-imprimer-juste` | 2 rouges | 60 verts | « À envoyer » en groupes v4 ; le nombre de l'en-tête (`data-vq-envoyer-n`) |
| `imprimante` | 8 rouges | 76 verts | la liste servie suit la vraie requête (préfixe LIKE échappé, `prefixeLike`) |

## Deux corrections de l'app (petites)

- **`data-impr-pret` rendu au bouton « Imprimer N bordereaux » v4** (`src/ventes/modeleVentes.js` `pleinImprimer({ pret })`,
  `Ventes.jsx`, `VentesBureau.jsx`) : le bouton d'avant disait si le PDF du lot était déjà préparé (iPhone : le toucher
  l'ouvre dans le geste) ; le v4 l'avait perdu. Invisible. Même règle qu'avant (`nImpr > 0 && pretPour(sigDefaut)`).
- **« + 1 autres » ⇒ « + 1 autre »** (`impr.exclu.plus` au pluriel, 5 langues) : la ligne « Choisir » qui nomme ce qui
  ne part pas. Seul changement visible du lot (un mot).

## Restent rouges, à reprendre dans un lot à part (pas une affaire de sélecteur)

- `colis-envoi` (52) : exige « Préparer la tournée de dépôt » (RETIRÉ, §3) et la barre de l'ancien écran Colis — à
  réécrire sur Ventes v4 en gardant ses règles de fond (limite estimée jamais « en retard », ordre, frises).
- `retrait-parfait` (18), `achats-retraits` (8) : attendent les cartes de point d'avant (« Montrer », « Itinéraire »,
  horaires) ; l'écran « À retirer » v4 marche (une carte par point, codes lisibles, capture regardée). À réécrire avec
  le lot « onglets principaux » (Achats).
- `recap-imprimer` (2) : récap comptable (pas les colis), attend une nouvelle page à 390 clair.

## Preuves
Chaque banc ci-dessus : rouge sur `main` (journaux du lot colis), vert ici, aux deux largeurs. `impression-simple` A0 est
rouge tant que le bouton v4 ne porte pas `data-impr-pret` (l'état de `main`). Audits verts : traduction (50),
ventes-modele (31), bordereaux-choix (28), preuve-colis, statut-commandes, vestiaire-egalite, boutons.

## Geste de Julien
Aucun.
