# Bancs réparés — 17 et 18 déc. 2026

Branche `claude/bancs-reparés-17dec` (PR #2233, train 3), partie de `main` à d54d2a71. Elle sera remise à jour par un vrai `git merge origin/main` une fois #2226 fusionnée.

Règle suivie, pour chaque banc rouge : décider qui a tort.
- Si c'est l'écran, on corrige l'écran au plus court.
- Si le banc lit une ancienne forme d'un écran juste, on vérifie la MÊME exigence à sa nouvelle place.
- On n'affaiblit rien, on ne supprime aucun contrôle, on ne monte aucun seuil.
- Ce que la v4 a retiré EXPRÈS n'est pas remis. Le contrôle reste dans le fichier, en commentaire, sous un bloc `⛔ RETIRÉ le 17 déc. 2026 (décision, date)` qui garde le jugement d'avant.
- Une perte qui ressemble à un oubli plutôt qu'à une décision est marquée `⏸ EN ATTENTE` et listée plus bas, pour que Julien tranche.

Conditions de mesure : `dist/` de la branche, `BANC_DESIGN_V2=defaut`, `NODE_OPTIONS=--require=scripts/bancs/_garde-reseau.cjs` (comme la CI). « Avant » = l'arbre de `main` d54d2a71.

## Résultats

| banc | avant | après | côté corrigé |
|---|---|---|---|
| numeros-remise-a-zero | 3 rouges | vert | banc. Règle du 14 déc. « numeros-partout » : section A réécrite (ordre de mise en ligne, jamais « B30 » redonné, N° distincts, pool brûlé) ; section G clique le `role="radio"`. |
| deux-appareils | plantage, puis 12 rouges | **33 verts** | **écran** ×2 et banc. (1) Le thème venu du nuage n'était appliqué qu'au rechargement (`src/App.jsx`, `onCloudReady`). (2) L'atelier « Compléter » ouvert sur un N° demandé partait sur un autre N° quand les annonces n'étaient pas encore lues (`src/completer/Completer.jsx`). Banc : prénom en sous-page ; C et D portés de `[data-fillbuy]` sur l'atelier ; « 41 » égale « 41,00 ». |
| bugs-iphone-10dec | 3 rouges | vert | **écran** (B9) : l'état vide « sans compte » perdait titre et ligne (`src/natif/ecrans/Aujourdhui.jsx`, `src/natif/v4.css`). Banc (B5) : « Nouvel article » ouvert par « + » → Mes N° en attente. |
| ordi-sobre | 2 rouges | vert | **écran** : logo de la colonne « Site » aligné sur son en-tête (`src/plateformes/marque-site.css`). |
| visuel-annonces | 4 rouges + plantage | vert | harnais (ordre des couches CSS, textes `annoncesV4`) et banc (rangée v4 : étiquette N°, ♡, « Sans N° » dans ⋯, tri dans Filtres). Une exigence de plus : l'étiquette AFFICHE le N° de sa fiche. |
| argent-graphiques | 16 rouges | **209 verts** | **écran** : « Vendu en {mois} » s'efface quand il égale « Ventes finalisées » (`src/natif/ecrans/ArgentV4.jsx`, `venduFondu`, décision du coordinateur). Banc : « 0,00 € » exempté comme « 0 € » ; donnée inventée e35 30 → 31 € (deux notions qui tombaient par hasard sur le même montant). La règle « aucun montant deux fois » est inchangée. |
| argent-parrainage | 12 rouges | **52 verts** | banc : Statistiques v4 au téléphone. Retiré : la ligne de prévision de Ma journée. |
| argent-a-venir | 29 rouges | **73 verts** | banc : la rangée Argent `[data-arg-avenir="attente"]` ouvre l'écran. Retirés : R1 (résumé sur Ventes) et R6 (résumé sur Ma journée). |
| iphone-reprise | 14 rouges | **139 verts** | banc : R1 choisit le compte d'achat dans la feuille ⋯ d'Achats (`SelecteurCompte`) ; O3 lit la grille v4 (`_journee-tient.cjs` : `.n-v4-journee`, colonnes gauche/droite). Retiré : O3 « grand chiffre sous la semaine ». |
| revue-ux | 11 rouges | **43 verts** | banc : Achats v4 (rangées `.av3`, ronds `[data-v4-rond]` nommés, ⋯ qui porte relier, points relais et calculette), fiche v4 (`[data-fd-v4-cases] [data-v4-case="achat"]`, attribut ajouté dans `src/natif/v4.jsx` DuoCases), Stock v4. Attentes sur un état, pas un délai. Retirés : A9 et A13. |
| ventes-verre | tout rouge | **72 verts** (390 et 1512, clair et sombre) | banc porté sur Ventes v4, voir sa section. **Écran** ×2 : `data-vn-ou` sur la place du Stock (fiche et volet, `src/natif/ecrans/Ventes.jsx`) ; **logo de la pilule choisie du filtre des sites peint en pavé plein** (`src/natif/visuel/inventaire.css`). |

Preuves « rouge avant » :
- Les journaux de `main` d54d2a71 sont rouges sur chaque contrôle cité.
- Pour les corrections d'écran, le même banc a tourné avant et après le correctif :
  - thème : rouge avant, vert après ;
  - Compléter : l'atelier ouvrait sur N°5 quand N°1 était demandé ;
  - logo des sites : fond opaque avant, transparent après, sur les 4 variantes ;
  - Argent : la ligne était redite avant ;
  - ordi-sobre H : 7 px de décalage avant.

## ventes-verre : ce qui est porté, ce qui est retiré

Porté sur Ventes v4.
- **Téléphone** : les cases du haut, les rangées et leur rond, la fiche v4 et son ⋯.
- **Ordinateur** : le tableau de travail et son volet à droite.
- Mêmes exigences qu'avant : S (cases, 44 px, nombres), H (= publication `vrm_colis_aposter`), K (cases cochées d'office), O (tableau : en-têtes, une ligne par colis), E (la place du Stock de chaque colis, par son N°), F (prix, « Imprimer », étapes jusqu'au versement, place, « Je l'ai sortie »), P (un plein, « Imprimer les 3 », décocher ⇒ 2 sans ouvrir la fiche), L (première rangée, débordement, contraste AA), T, V et A.
- **R** : la fiche d'un colis parti montre la piste `ParcoursEnvoi` (règle `api/_lib/suivi-envoi.js`, lot du 24 nov.). Chaque étape y est faite sur SA preuve, jamais déduite d'une étape suivante. Le banc exige exactement les étapes prouvées : « en route » pour « Colis en transit », « reçu » pour « Colis livré ». C'est la même exigence « cochée sur preuve, rien sans preuve ».
- **V** : la vente touchée dans « Toutes » ouvre la fiche de l'article. L'achat 7001 y est proposé (« Relier · 70 € »), d'un toucher, jamais relié seul.
- **A** : le comptoir est le Guichet. Le code doit y être le plus grand texte de l'écran, avec « Retiré ».
- **Ajouté** : les logos du filtre des sites sont leur dessin, jamais un pavé plein.

Retirés (maquette v4 du 9 déc. et tableaux « comme Vintex » du 7 déc.) :
- le segment « À expédier · En route · Toutes » en verre ;
- le grand chiffre ≥ 48 px en tête ;
- « À déposer » marqué en geste parmi les étapes ;
- le plein « en barre sous la liste », et à l'ordinateur sa largeur ≥ 300 px ;
- le code de retrait ≥ 26 px dans la liste, et à l'ordinateur la colonne des codes à gauche ;
- « un chiffre par case » et « chaque case ≥ 56 px » au comptoir. La maquette v4 « 11 · le comptoir » écrit le code en 46 px chasse fixe sous un QR de 236.

## Autres contrôles retirés (décisions)

- **argent-parrainage** : la ligne de prévision de Ma journée. Ma journée v4 n'en a plus ; la prévision vit dans Statistiques.
- **argent-a-venir** : R1 (Ventes) et R6 (Ma journée). Ventes v4 et Aujourd'hui v4 n'ont plus le résumé `section.vrm-a-venir` ; « À venir » est dans Argent v4.
- **iphone-reprise** : O3 « grand chiffre sous la semaine » (grille d'avant).
- **revue-ux** :
  - A9 « le bouton de la bande » (maquette v4 du 9 déc. : les ronds de la coque) ;
  - A13 « pas de Choisir une action en haut ». Décision inverse du 7 déc. : « fais comme Vintex », le menu en haut des tableaux est voulu.

## À trancher par Julien : pertes possibles, pas des décisions écrites

⚠️ 20 déc. : 1 et 2 tranchés par Julien — remis (`2026-12-20-remettre-stock-copier.md`).

1. **La place dans le Stock n'est plus visible sur les rangées « À envoyer »** au téléphone. Elle n'apparaît que dans le ⋯ de la fiche. À l'ordinateur, le tableau n'a plus la colonne « où dans le stock » ; elle n'apparaît que dans le volet. Le banc la juge là (E) ; `⏸` dans `ventes-verre.cjs`.
2. **Le Guichet n'a plus de bouton « Copier » le code de retrait.** L'ancienne feuille au comptoir en avait un. `⏸` dans `ventes-verre.cjs`.
3. La prévision de Ma journée et les résumés « À venir » de Ventes et Ma journée : retirés plus haut parce que le reste vit ailleurs (Statistiques, Argent). Je les signale quand même.
4. Sur Aujourd'hui à l'ordinateur (données inventées d'iphone-reprise), deux cases « En attente / Disponible » sont vides. Ce n'est pas étudié.

## Encore rouges ou en attente

- **vc-favoris-robot W5** : défaut de l'extension.
  - Sur une page Vestiaire sans compte Vinted, le dernier refus (`vcFavDiagHtml`) n'est dit nulle part : `noteAccueilHtml` rend '' (`vinted-sync-extension/vrm-badge.js`).
  - Ce sera corrigé après #2229 (train 2), avec le numéro de version suivant donné par l'intendant, plus le zip.
- **Rouges sur `main` aussi, pas touchés (consigne du coordinateur)**. Mesurés avec un build de `main` du 17 déc. (`BANC_DIST`) :
  - **journee-coherence** : 4 rouges, « E0 l'écran Ma journée est rendu ». Il lit l'ancien `.vrm-fu-journee` (avant la v4).
  - **mode-clair** : les 4 mêmes rouges que sur `main` (3 feuilles qui ne s'ouvrent pas, « N statistiques 1512 : aucun bloc noir vide »).
  - **filtre-plateformes** : les 7 mêmes rouges F3 (nombres du segmenté et lignes de Ventes) que sur `main`.
  - **chiffres-une-source** : C16 et C17 rouges, déjà rouges avant mes changements.
- **sante-comptes** : laissé à l'agent intendant.

## Fichiers touchés

- **Écran** :
  - `src/App.jsx` (thème) ;
  - `src/completer/Completer.jsx` (N° demandé) ;
  - `src/natif/ecrans/Aujourdhui.jsx` et `src/natif/v4.css` (état vide) ;
  - `src/plateformes/marque-site.css` (colonne Site) ;
  - `src/natif/ecrans/ArgentV4.jsx` (Vendu fondu) ;
  - `src/natif/v4.jsx` (`data-v4-case`) ;
  - `src/natif/ecrans/Ventes.jsx` (`data-vn-ou`) ;
  - `src/natif/visuel/inventaire.css` (logo des sites).
- **Harnais** : `outils/visuel-annonces/`.
- **Bancs** : `numeros-remise-a-zero`, `deux-appareils`, `bugs-iphone-10dec`, `visuel-annonces`, `argent-graphiques`, `argent-parrainage`, `argent-a-venir`, `iphone-reprise`, `_journee-tient`, `revue-ux`, `ventes-verre`.
