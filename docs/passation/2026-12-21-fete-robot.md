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
- `src/ecrans/FeteVente.jsx` + `src/robot/fete.css` : le robot (dessin de l'extension, `Robot`, jamais redessiné) fait un tour le
  long du bord (ressort critique ω = 5, 1,4 s, penché dans les virages), puis éclate en confettis sur un canvas (neutres,
  ardoise, un peu de sapin) avec « +N ventes » ; ≈ 2,2 s sortie comprise. `pointer-events: none` ; toucher, molette, touche,
  navigation ⇒ fondu immédiat (140 ms). Mouvement réduit : le robot « bien » immobile + l'étiquette, 1,5 s.
- La feuille « Nouvelle vente » (Vestiaire) attend que la fête ait décidé (`__vrmFeteDecidee`, ~10 s au plus) et qu'elle soit
  finie (`[data-fete-vente]`) : la fête, puis la feuille ; une vente déjà montrée par la feuille n'est pas fêtée.
- `scripts/audit-robot-conseiller.cjs` permet `src/ecrans/FeteVente.jsx` (ce fichier seul).

## Preuve
`scripts/bancs/fete-vente.cjs` (CI, part 3) : N une fête pour deux ventes prouvées, jouée une fois, mémo écrit ; R rechargement
puis autre appareil ⇒ rien ; U conversation / vente sans transaction ⇒ rien ; M mouvement réduit ; F premier lancement ⇒ rien,
mémo né. Règles sous 7 mutations à chaque passage. `SHOTS=dossier` rend une planche d'images de la fête.
