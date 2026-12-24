# Revue design 3 — Messages, Favoris, Colis, E-mails, Automatismes (24 déc. 2026)

Branche `claude/revue-design-3-24dec` (base `claude/train-app-7-23dec`, d4755cac0).

Julien (24 déc.) : « regarde toute l'application… plus simple et plus minimaliste… c'est une application que les gens
payeront ». Puis, en priorité : « la surbrillance sur les nouveaux colis à retirer n'est vraiment pas ouf, je voudrais une
vraie surbrillance » et « tout ce qui est nouveau doit être beau, clair, bien entouré ; là, c'est dégueulasse ».

⚠️ **Aucune capture n'a pu être prise.** Ce jour-là, la machine faisait tourner 19 `vite build` et 67 Chromium à la fois
(charge de 150 sur 4 cœurs) : chaque `vite build` a été tué faute de mémoire, et chaque page Chromium plantait. L'orchestrateur
a interdit tout nouveau build ou navigateur. Ce lot ne contient donc que des corrections prouvées sans capture (audits node),
deux bancs écrits mais **pas encore lancés**, et des propositions tirées de la lecture du code. Il faut regarder les captures
avant de fusionner.

## 3ᵉ jet de « Nouveau » : lumineux

Julien a d'abord validé le 2ᵉ jet, puis a demandé : « la surbrillance doit être lumineuse, refais ».

La lumière est le teal du thème (`--n-teal`). La nuit, c'est le cyan clair #6ED6D6, posé en dur parce que `premium-ecrans.css` neutralise `--n-teal` en gris sur le téléphone. Ni orange, ni rouge, ni violet.

- **Carte seule** : un halo extérieur flou de 18 px (la lumière à 45 %), un anneau net de 1,5 px (85 %) et une teinte de 12 % (14 % pour la variante forte).
- **Carte rognée au ras par sa coulisse** (Annonces au téléphone) : le halo rayonne à l'intérieur (`data-vrm-nouveau-dedans`), jamais coupé en rectangle.
- **Liste ou tableau** : une barre lumineuse de 3 px dont l'éclat reste dans la rangée, plus la teinte ; rien ne bave sur la voisine.
- **Pastille « Nouveau »** : pleine de la lumière, avec son éclat ; elle pulse une fois en 1,1 s puis reste fixe. Rien ne bouge avec le mouvement réduit.
- **Contraste** : pastille ≥ 4,5:1, anneau ≥ 3:1 (N8).

Vérification : `audit-nouveau-entoure --mutation` est vert (17 mutations tuées, dont « sans halo », « halo qui bave », « halo coupé par la coulisse » et « nuit grise »). `nouveau-entoure` est vert sur les 16 vues ; E1 mesure le halo (ombre extérieure ≥ 12 px) et E2 l'éclat de la pastille.

## 2ᵉ jet de « Nouveau » (après les captures de l'orchestrateur)

Ce que le 1er jet donnait, une fois capturé : en clair, l'accent est l'encre noire, donc le contour de 2 px faisait un cadre noir épais autour de chaque carte. Messages n'avait aucune surbrillance, parce que les couches `@layer` de la rangée battaient la feuille partagée. Dans le tableau d'Annonces, le contour s'arrêtait avant « … » et doublait entre deux rangées.

Ce que fait le 2ᵉ jet :
- **Cartes** : un fond teinté de l'accent (6 %, 9 % pour la variante forte), posé en image par-dessus la couleur de la carte, et un anneau fin de 1,5 px, de l'accent à 40 %, dans les coins de la carte.
- **Pose** : `MarqueNouveau` pose ce fond et cet anneau en style de l'élément, avec `!important` (`peindreHote`), en lisant les jetons de la feuille. Plus aucune couche d'écran ne les recouvre.
- **Tableau** : aucune boîte. La teinte va sur chaque cellule, « … » compris, et une barre d'accent de 3 px, arrondie, se place à gauche.
- **Suite de rangées collées** (liste de conversations, colis d'un même point) : même traitement qu'un tableau, teinte et barre, jamais des boîtes empilées.
- **Messages** : la rangée rattrape le retrait de 14 px de la liste, pour que la teinte parte du bord.
- **Ventes 390, Asics Gel-1130** : l'épais cadre noir est la sélection (coche), pas la marque « Nouveau ».

Vérification : `scripts/bancs/nouveau-entoure.cjs` est vert sur les 16 vues (65 contrôles) et `audit-nouveau-entoure --mutation` est vert (12 mutations tuées).

## Ce qui est corrigé

1. **« Nouveau » bien entouré, partout** (une seule feuille : `src/vu/nouveaute.css`, posée par `MarqueNouveau`). Avant : un
   fond teinté à 7 %, une diode de 6 px et le mot en petites lettres ; un filet à gauche pour la variante forte (e-mails,
   retraits). Après : sur la rangée ou la carte, un contour de 2 px à l'accent du thème, tracé à l'intérieur pour ne pas être
   rogné par la carte ; un fond teinté (8 %, 12 % pour la variante forte) ; des coins de 12 px ; une pastille « Nouveau »
   pleine, à l'accent, avec un texte de la couleur du fond. Une ligne de tableau reçoit le même contour par `outline`. Les
   cartes v3 de Ventes et d'Annonces (`listes-cartes.css`, `annonces-v5.css`) reprennent ce contour. La règle « vu » ne change
   pas, l'arrivée non plus (`src/vu/arrivee.js`), et le mouvement réduit est respecté. Le point qui pulsait est retiré.
   - Preuve : `node scripts/audit-nouveau-entoure.cjs --mutation` est vert, ses 6 mutations sont tuées, et il donne 6 rouges
     sur l'arbre d4755cac0 (N1, N3, N4, N6, N7 ×2). La règle N8 vérifie le contraste sur 3 jeux de jetons.
   - Captures : à prendre avec le banc `scripts/bancs/nouveau-entoure.cjs` (commande ci-dessous).
2. **« Autre prix » d'une contre-offre (Messages)** : le champ retirait son contour (`outline: none`) sans aucun anneau de
   focus. La pastille qui l'entoure prend maintenant un anneau de 2 px à l'encre au focus (`messages-parfaits.css`).

## Commandes des captures (à lancer quand la machine le permet)

```bash
npm run build
SHOTS=docs/passation/captures-revue-3 node scripts/bancs/nouveau-entoure.cjs                     # après
BANC_DIST=<dist de d4755cac0> SHOTS=/tmp/nv-avant node scripts/bancs/nouveau-entoure.cjs        # avant : E1 et E2 doivent être rouges
SHOTS=docs/passation/captures-revue-3 node scripts/bancs/revue-design-3-captures.cjs             # les 5 écrans × plein/vide/sans extension
```

## Propositions (une phrase chacune, à confirmer sur capture)

- **Automatismes** : chaque automatisme occupe deux rangées (son nom et son interrupteur, puis « ce qu'il a fait / Régler »),
  soit environ 32 rangées. Proposition : une rangée par automatisme, la trace en sous-titre, toute la rangée ouvre la feuille.
- **Automatismes** : quand rien ne s'est passé, la seconde rangée ne dit que « Régler », ce qui fait doublon avec le toucher
  de la première. Proposition : ne pas l'afficher.
- **Messages, ligne « Extension »** : trois commandes sur une même ligne d'état (le titre avec « ? », le geste, l'icône
  Revérifier). Proposition : le titre seul ouvre le détail, avec le geste dedans.
- **Colis, code de retrait** : la zone du billet, le code, le bouton « plein écran » et le QR ouvrent tous le même « voir en
  grand » (quatre cibles pour un seul geste). Proposition : un seul geste, la zone entière.
- **Favoris et Messages** : on trouve sept arrondis différents (8, 10, 12, 14, 16, 20, 999 px) dans `favoris-messages.css`,
  `pilote.css` et `messages-parfaits.css`. Proposition : contrôles à 8 px, cartes à 12 px, étiquettes en pilule.
- **E-mails** : la suite de la boîte se charge avec un bouton texte « Plus ». Proposition : charger la suite en arrivant en bas,
  et garder le bouton seulement en cas d'échec.
- **Conversations serrées** : en rangée de conversation, « Nouveau » se réduit à un point de 8 px. Le contour de la rangée le
  dit déjà, mais il faut vérifier sur capture que le point reste lisible en clair.

## Hors périmètre, relevé en passant

- `node scripts/audit-article-pas-paire.cjs` est rouge sur la base (S1 : `src/ConfigurationDepart.jsx:238`, la garde
  « paire »). Ce lot ne le touche pas.
