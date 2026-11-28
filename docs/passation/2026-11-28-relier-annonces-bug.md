# 28 nov. 2026 — « Relier un achat » depuis Annonces : le bouton réparé

Branche `claude/relier-annonces-bug` (partie d'`origin/main` 2b68cb03e). Aucun fichier de `vinted-sync-extension/`.
Julien : « le bouton pour relier les achats lorsqu'on est dans les Annonces bug, corrige-le » (sans capture).

## Les chemins
Depuis Annonces, « Relier un achat » est UN geste, à deux endroits : le ⋯ d'une rangée au téléphone (feuille des gestes,
`src/natif/ecrans/Annonces.jsx` `lesGestes`) et le ⋯ d'une ligne du tableau à l'ordinateur (`AnnoncesTableau.jsx` `menuLigne`).
Les deux appellent `onRelierAchat` (`src/ecrans/AnnoncesEgalite.jsx`) : article déjà relié + N° ⇒ sa fiche ; sinon la cible est
posée (`window.__vrmRelierCible`), l'app va sur Achats et l'instance d'Achats ouvre la feuille « Relier achats et ventes »
(`src/RelierGlisser.jsx`, `ouvrirGlisser` de `src/ecrans/Comptabilite.jsx`). La colonne « Liaison » / « Relier N° » d'Annonces
est un autre geste (relier une annonce d'un autre site à son article, `liaisonEtat.js`) : intact. Ventes passe par
`choisirAchatVente` (la feuille « Lier à un achat », dans l'écran) : elle marchait.

## Ce qui était cassé (banc `relier-annonces`, base inventée : 300 annonces Vinted, 400 achats, 30 Leboncoin ; 390 tactile et 1512, clair et sombre)
1. **Au téléphone, la feuille était morte.** Toucher le geste ferme la feuille des gestes ET change d'écran dans le même
   toucher ; Annonces, écran GARDÉ depuis le 23 nov. (`src/ecransGardes.jsx`), est gelé avant que l'effet de sortie de la
   `Feuille` ne tourne : sa couche restait « ouverte », vide, en portail sur `body`, z 19000 (au-dessus de la feuille de
   liaison, 18500), voile compris. Écran assombri, un tiroir vide en bas, chaque toucher pris par la couche morte : ni achat,
   ni « ✕ », ni « Oui ».
2. **Deux feuilles l'une sur l'autre.** « À retirer » monte une 2ᵉ instance `Comptabilite only="achats"` (`retraitsOutils`) ;
   les deux écoutaient `vrm:relier-ouvrir` et ouvraient chacune la feuille. « ✕ » n'en fermait qu'une (l'autre restait),
   et le même chemin depuis Aujourd'hui (`demanderRelier`) avait le même défaut.
3. **Jamais sur CETTE annonce.** La cible d'ouverture tombait aussitôt (`RelierGlisser` efface une cible absente de la liste) :
   à l'ouverture, les annonces Vinted et celles des autres sites ne sont pas encore lues. La feuille montrait toutes les
   annonces au lieu de « Article choisi · N°8 ». Une annonce Leboncoin / eBay / Vestiaire n'avait même pas de cible (`''`).
4. **Le signal différé** (Annonces le renvoie 300 ms après) rouvrait sans cible par-dessus.
5. **Fermer laissait sur Achats**, loin de l'annonce.
6. **Double toucher** : sur « Relier un achat », le 2ᵉ toucher ouvrait la fiche d'un achat de l'écran Achats qui arrivait
   (page restée ouverte sous la feuille) ; sur « Oui », il tombait sur « Annuler » de la pilule née au même endroit — lien
   posé puis défait (« Annulation… »).

## La correction
- `src/natif/Feuille.jsx` + `natif.css` : l'état de sortie se lit des props au rendu (`ouverte ? etat : 'sortie'`) et une
  couche en sortie a `pointer-events: none` — une feuille fermée ne prend plus rien, même gelée.
- `src/ecrans/Comptabilite.jsx` : seule l'instance PRINCIPALE d'Achats (`instancePrincipale`) ouvre la feuille ; une demande
  ne sert qu'une fois (le signal différé sans demande fraîche ne fait rien) ; `retour` gardé, `fermerGlisser` ramène à
  Annonces ; `ciblesPretes` passé à la feuille (annonces lues et autres sites lus).
- `src/RelierGlisser.jsx` : la cible d'OUVERTURE attend `ciblesPretes` avant de tomber.
- `src/ecrans/AnnoncesEgalite.jsx` : cible `s:{Site}:{id}` (`porteur.cle`) pour une annonce d'un autre site ; `retour:
  'annonces'` ; voile transparent 500 ms après le toucher (le 2ᵉ toucher ne tombe plus sur Achats).
- `src/PiluleAnnuler.jsx` : « Annuler » ne prend rien ses 400 premières ms.
Rien ne relie sans SON toucher puis son « Oui » (§5) ; l'écriture est celle d'avant (`relierGlisse`).

## Preuves
- Banc `scripts/bancs/relier-annonces.cjs` : **148 ✅ · 0 ❌** après ; sur `origin/main` 2b68cb03e (même banc, build d'avant)
  ROUGE — 390 : feuille pas sur l'annonce, « ✕ » sans effet, rien relié ; 1512 : deux feuilles, « Fermer » sans effet, pas
  sur l'annonce, pas de retour à Annonces ; Leboncoin : jamais sur sa carte.
- Mutations (build refait, banc relancé, puis rétabli) : M1 la cible d'ouverture tombe tout de suite ⇒ Leboncoin « ouverte
  sur CETTE annonce » et « Oui ⇒ UNE liaison » rouges ; M3 la demande resservie (sans `fraiche()`) ⇒ pas sur l'annonce, pas de
  retour à Annonces, rien relié (12 ❌) ; M4 `Feuille.jsx` / `natif.css` d'avant ⇒ 390 « ✕ » sans effet, rien relié (5 ❌).
  M2 (sans la garde `instancePrincipale` seule) reste vert : la demande à usage unique empêche aussi la 2ᵉ instance d'ouvrir —
  deux verrous indépendants, gardés tous les deux.
- Captures : `relier-annonces-390-*-vinted-feuille.png` (avant : écran voilé + tiroir vide ; après : « Article choisi N°8 »),
  `-question.png`, `-apres.png` (1512 : « Acheté 40 € » sur la ligne).
- `audit-tdz`, `audit-variables`, `audit-coherence`, `audit-identite`, `audit-relier-glisser`, `audit-traduction`,
  `audit-quoi-de-neuf` verts ; build vert.

## Geste de Julien
Aucun.
