# Trois pistes de style — étape 1 (4 déc. 2026)

Julien : « tu vas me corriger ce style, le site est moche et ne ressemble à rien, je veux que ça soit mieux ».

Trois pistes **nettement différentes**, appliquées au **vrai code** (pas des maquettes), toutes en sombre (l'apparence
par défaut) et dans la direction « noir » de `claude/style-ile` (#1698) : elles la poussent chacune dans une matière.
Captures sur la base **inventée** des bancs (3 comptes, vignettes dessinées), deviceScaleFactor 2 — aucune donnée réelle.

| fichier | écran |
|---|---|
| `avant-*.png` | ce que montre `main` aujourd'hui |
| `{a,b,c}-ventes-1512.png` | Ventes, « À envoyer », ordinateur |
| `{a,b,c}-enroute-1512.png` | Ventes, « En route » (l'écran de sa capture : « Mes envois », tableau) |
| `{a,b,c}-journee-1512.png`, `{a,b,c}-journee-390.png` | Aujourd'hui, ordinateur et iPhone |
| `{a,b,c}-fiche-390.png` | la fiche d'une paire, iPhone |

## Les pistes

- **A — Graphite** (Linear, Raycast) : *l'outil pro — un graphite presque noir, des filets d'un pixel, des rangées
  serrées, rien qui crie.* Titres petits et nets, états en point + mot, vignettes 36, le segment choisi en aplat graphite.
- **B — Velours** (Revolut, Oura) : *la profondeur douce — une lueur graphite en haut de page, des cartes en verre fumé
  à grand rayon, des pilules partout, des chiffres d'affiche fins.* Le chiffre du jour à 64 px en graisse 200.
- **C — Vitrine** (Apple, commerce de sneakers) : *la paire d'abord — noir pur, chaque vente est une tuile séparée par
  l'air, grandes vignettes, titres lourds et serrés.* Le N° en plaque blanche, le chiffre du jour à 72 px en 800.

Communs aux trois : pas d'orange, de violet ni de bleu vif ; vert = l'argent seulement (« Argent versé ») ; un seul
plein par écran, à l'encre (le bouton vert plein d'Aujourd'hui disparaît) ; cibles 44 px au doigt.

## Défauts corrigés dans les trois pistes (indépendants du goût)

1. Ligne de résumé illisible (« 18 ventes · 3 : livré · vendue il y a 13 j ») : l'état n'est dit en tête que s'il vaut
   pour **toutes** les rangées, sinon chaque rangée garde le sien (« 18 ventes »).
2. Dates avec l'année complète (« 29/11/2026 ») ⇒ « 29 nov. » (l'année seulement si ce n'est pas celle-ci).
3. Colonne au titre vide (« ↕ » seul, le logo du site) ⇒ « Site » ; logo du site en gris au lieu du cyan criard.
4. « + prix » qui flottait à côté d'un bouton lien isolé ⇒ une capsule à deux cases (relier | + prix).
5. « Mes envois » : les tirets de progression verts retirés ; une tuile à 0 s'efface, la tuile choisie est cerclée.
6. Barre latérale : « Nouveau » au filet (plus blanc plein) ; nom du compte sans capitales, sur deux lignes au plus ;
   les quatre outils du bas en grille 2 × 2, libellés entiers (« Montants », « Présenter ») ; plus de barre verte.
7. Bandeau « N choses à régler » : le mot en gras, à l'encre.
8. Aujourd'hui : « Imprimer les 6 bordereaux » à l'encre (plus vert) ; la raison « prix d'achat manquants » en petit gris.
9. Fiche : « Choisir l'achat ou saisir le prix » sur une ligne, « Actions » dessous ; le N° sur la photo reste lisible.

## Comment c'est branché

- `src/natif/pisteBanc.js` : `data-piste` posé seulement si `localStorage.vrm_piste_banc` ∈ {a, b, c} ; **aucun écran
  ne pose cette clé** ⇒ en production rien ne change et les feuilles ne sont pas chargées (import à la demande).
- `src/natif/pistes/{communs,piste-a,piste-b,piste-c}.css`, dans la couche `vrm-piste` déclarée **en premier** dans
  `index.html` (pour un `!important`, la première couche gagne — les surenchères `html:root:root…` des feuilles
  d'avant ne la battent pas). En production cette couche est vide.
- `src/natif/ecrans/Ventes.jsx` : dates, résumé et titre de la colonne Site, sous `pisteBanc()` seulement.

## Preuve

`node scripts/bancs/style-pistes.cjs` (`PISTES=main,a,b,c`, `VUES=…`, `SHOTS=dossier` ⇒ dsf 2, `FICHE_N=130`) :
- sur `main` : **6 ❌** (P6 année en entier, P7 colonne sans titre, P8 résumé « N : état » partiel, sur les deux vues
  de Ventes) et **3 ❌** P5 (bouton vert plein sur Aujourd'hui et la fiche) ;
- sous les pistes A, B, C : **0 ❌** (P1 piste posée, P3 cibles 44, P4 aucune couleur interdite, P5…P8) ;
- mutation : la règle du résumé ré-affaiblie (`true ||`) ⇒ P8 rouge sous la piste.

## Ce qui reste (après son choix)

Appliquer la piste choisie **partout** (sortir du drapeau, nettoyer les surenchères qu'elle remplace), mode clair
compris (les pistes ne touchent aujourd'hui que le sombre), ligne dans `src/nouveautes.js`, et faire passer les bancs
de design (`design-passe`, `tout-noir`, `contraste-noir`, `geometrie-main`).
