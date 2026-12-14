# 11 décembre 2026 · banc `vestiaire-messages-comptes` remis au vert et mis en CI (`claude/vc-messages-banc-11dec`)

Le banc `scripts/bancs/vestiaire-messages-comptes.cjs` (21 nov.) était rouge sur `main` (3 rouges) sans que la CI le voie :
il n'était dans aucune part de `verifier.yml`. Chaque rouge a été jugé : code ou banc ?

## A. Le pied du fil Vestiaire (390 et 1512) — le BANC était périmé

- Le banc attendait `data-vc-repondre="panneau"` (« répondre ouvre le panneau de l'extension, aucun envoi depuis l'app »).
- `git log -S'data-vc-repondre="panneau"'` et `-S'data-vc-repondre="app"'` : les deux tombent sur **f5c3b4e14d** (24 nov.,
  « Agir seulement si l'extension est connectée : la porte peutAgir »). C'est la décision de Julien du 24 nov. (CLAUDE.md §3
  « Agir depuis l'app » : « tout faire si l'extension est connectée, sinon on voit sans agir ») : le pied est le champ de
  l'APP (`ComposerReponse`, src/agir/Agir.jsx), gardé par `peutAgir`. Le pied « panneau » n'existe plus depuis.
- La fixture du banc : faux pont 5.412.0, `vrm.connecte: true`, **aucun onglet Vestiaire** déclaré (ni `ici`, ni présence) ⇒
  la porte dit non ⇒ `data-agir="lecture"`. Le code fait ce qu'il doit : aucun envoi n'est offert (téléphone v4 : champ et rond
  éteints, 9 déc. ; ordinateur : barre « cadenas · ? ») et la raison dit le geste (« Pour répondre, ouvre Vestiaire Collective
  sur … »).
- Le banc juge maintenant : pied `app`, composeur `vestiaire` en `lecture` sur le compte du fil, **aucun bouton d'envoi actif
  ni champ à remplir**, la raison dite. Le cas « porte ouverte » est déjà jugé ailleurs (`audit-agir-si-connecte`, banc
  `agir-si-connecte`). Attente affaiblie ? Non : « panneau » est remplacé par l'état équivalent sous la règle du 24 nov.,
  et le contrôle « aucun envoi depuis l'app quand l'extension n'a pas ce compte » est plus strict qu'avant (il comptait les
  boutons de texte « Envoyer » ; le rond d'envoi est une icône).
- Mutation : la porte ignorée dans `ComposerReponse` (`v.ok` forcé) ⇒ le banc rougit (A, aux deux tailles).

## B. La vente Vestiaire sans son site au téléphone (390) — le CODE avait régressé

- **709d815c9d** (11 déc. nuit, « Toutes au téléphone : les mêmes rangées v4 ») a remplacé `VentesListeTel` (qui portait
  « logo · N° · … », `MetaVente`) par `RangeeToutesV4`, sans le logo du site. Et la rangée v3 de « En cours » (`RangeeV3Vente`,
  e0c57a1762 du 8 déc.) ne l'avait pas non plus : la vente VISIBLE au téléphone ne disait pas son site, alors que l'ordinateur
  le dit (colonne « Site ») et que tout est mélangé depuis le 20 nov. (LogoSite : « chaque rangée porte le logo de SON site »,
  §2.11). Aucune passation ne décide de le cacher ; ce n'est pas un contexte à un seul site.
- Correction : le logo du site (16 px, nommé pour le lecteur d'écran) avant la plaque N°, sur les deux rangées, TOUS les
  sites (Vinted compris) — `src/ecrans/VentesToutes.jsx`, `src/natif/ecrans/Ventes.jsx`, une règle dans `src/natif/v4.css`.
- Le banc jugeait une rangée CACHÉE (la liste « Toutes » reste montée sous « En cours ») : il juge maintenant la rangée
  visible d'« En cours », puis touche « Toutes » et juge sa rangée visible (montant 180,50 € et site).
- Mutations : logo retiré de `RangeeToutesV4` ⇒ rouge (« Toutes ») ; retiré de `RangeeV3Vente` ⇒ rouge (« En cours »).

## CI
`vestiaire-messages-comptes` ajouté à la part 1 des bancs Chromium (`verifier.yml`), durée dans `DUREES_CI`.
`python3 -I scripts/ci-controles.py --diff origin/main` : un ajout, rien de retiré.

## Vu en passant, pas corrigé
- 1512 × 950 : le pied du fil Vestiaire (y 905 → 972) dépasse le bas de la carte du fil — la barre « lecture seule » n'est pas
  visible sur la capture (même chose sur `main`).
- « En cours » (À envoyer) n'affiche pas le montant d'une vente Vestiaire (« — » ; « Toutes » dit 180,50 €).
- `scripts/bancs/vestiaire-messages.cjs` attend encore les anciens pieds (`pret`, `data-vc-envoyer`) ; il n'est pas en CI.
