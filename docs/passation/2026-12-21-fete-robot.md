# 21 déc. — La fête du robot à chaque vente prouvée

Julien, mot pour mot : « Oui on garde la fête du robot, fait une belle animation, je le vois bien tourner en rond comme ça
autour de l'écran. Et après exploser tu vois en confetti. » C'est son « oui » au robot pour les ventes.

## Ce qui est livré
- `src/feteVente.js` (règles pures) : quelles ventes fêter. Seulement PROUVÉES (§5) — Vinted : `lirePreuvesVenteVinted().paires`
  déjà lues par la coque (`prixPreuves` d'AppCoeur, aucune lecture en plus), datées par la vente lue du même n° de transaction ;
  Vestiaire : `venteVcProuvee` + `instantVenteVc`. Identité `vinted:{item_id}` / `vestiaire:{productId}`. Sans date ⇒ rien ;
  fenêtre 3 jours. eBay et Leboncoin : pas encore (pas de liste de ventes prouvées équivalente branchée ici).
- Mémo `vrm_ventes_fetees` = `{ depart, vues }` dans les clés synchronisées : au premier lancement il naît (`depart` =
  maintenant) et rien d'ancien n'est fêté ; une vente fêtée est rangée dès le départ de la fête (ni rechargement ni autre
  appareil ne la rejoue). Réglage `vrm_fete_ventes` (`{ actif }`, synchronisé, allumé par défaut) : Paramètres → Apparence →
  « Fête du robot » ; éteint, les ventes sont rangées sans fête.
- `src/ecrans/FeteVente.jsx` + `src/robot/fete.css` : le robot (dessin de l'extension, `Robot`, jamais redessiné) sur un disque de
  porcelaine de 64 px (80 à l'ordinateur) fait un tour le long du bord (ressort critique ω = 3,2, 1,25 s, penché et un peu
  écrasé-étiré dans les virages, sous l'encoche), un petit saut (0,24 s), puis éclate en 130 à 160 confettis sur un canvas
  (carrés, bandes, points ; encre, ardoise, gris — AUCUN vert, réservé à une hausse ; gravité, air, rotation et bascule) qui
  couvrent la moitié haute, avec la tuile « +N ventes » sous le point d'éclat (surface #17171A la nuit, rayon 12, sans anneau, texte blanc ; banc : rayon ≤ 12, fond non blanc) ; fini vers 2,2 s. `pointer-events: none` ; toucher,
  molette, touche, navigation ⇒ fondu immédiat (140 ms). Mouvement réduit : le robot « bien » immobile + la tuile, 1,5 s.
- La feuille « Nouvelle vente » (Vestiaire) attend que la fête ait décidé (`__vrmFeteDecidee`, ~10 s au plus) et qu'elle soit
  finie (`[data-fete-vente]`) : la fête, puis la feuille ; une vente déjà montrée par la feuille n'est pas fêtée.
- `scripts/audit-robot-conseiller.cjs` permet `src/ecrans/FeteVente.jsx` (ce fichier seul).

## Preuve
`scripts/bancs/fete-vente.cjs` (CI, part 3) : N une fête pour deux ventes prouvées, jouée une fois, mémo écrit ; R rechargement
puis autre appareil ⇒ rien ; U conversation / vente sans transaction ⇒ rien ; M mouvement réduit ; F premier lancement ⇒ rien,
mémo né ; l'éclat lu sur le canvas (pièces peintes, aucun pixel vert, étendue). Règles sous 7 mutations à chaque passage.
`VIDEO=dossier CAS=V` filme la fête (recordVideo, recadrée, .webm et .mp4). `SHOTS=dossier` rend une planche d'images de la fête.
