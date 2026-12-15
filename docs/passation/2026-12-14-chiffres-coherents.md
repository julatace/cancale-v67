# 14 déc. 2026 · Chiffres cohérents (audit visuel #7, #9, #11, #20, #27)

Branche `claude/chiffres-coherents`. Base de banc inventée (`_base-volume`), aucune donnée réelle.

## #9 « prix manquants » : 32 · 42 · 84 · 210
Mesuré : c'est UNE notion (ventes finalisées sans prix d'achat, jamais deviné) comptée sur QUATRE périodes :
- 32 = la fenêtre du héros d'Aujourd'hui (7 j par défaut ; 30 j ; mois) — `chiffresFenetre` ;
- 42 = décembre (tuiles Brut/Net de « Chiffres · Mois », et « Bénéfice en décembre » d'Argent) — `beneficeDesJours` du mois ;
- 84 = novembre (Révision du mois, mois choisi dans son menu) — `src/revisionMois.js` ;
- 210 = l'année 2026 (Clôturer, « sur 210 ventes de 2026 »).
Aucune source à fusionner : chaque libellé dit maintenant sa période là où elle n'était pas écrite (Aujourd'hui, qui
montre 32 et 42 sur le même écran) : `jour.prixManquantsP` « 32 prix manquants · 7 j », « 42 prix manquants · décembre »,
« · aujourd'hui » (tuiles Jour). Argent (« Bénéfice en décembre »), la Révision (menu du mois) et Clôturer (« de 2026 ») la disaient déjà.

## #7 Seuils et DAC7
Deux notions séparées (`src/ClotureVue.jsx` case `seuils`) : « Sous les seuils TVA et micro » ne se dit que si TVA et plafond
sont calculés ; DAC7 atteint devient « DAC7 : Vinted transmet tes ventes au fisc » (+ « Pourquoi ? » : ce n'est pas un seuil
d'impôt). Statut pas choisi : l'étape est « pas su » (raison `statut`, `src/clotureAnnee.js`), plus jamais « Fait » ; le DAC7 reste dit.

## #11 Litiges et retours
`texteTauxRetours` : « au moins 0 % » devient « — ». Une ligne de modèle à 0 n'écrit plus « Retours 0 % · Litiges 0 % ».
Aucun retour sur aucun modèle : « Aucun retour ni litige prouvé sur ces ventes » + « Voir les N modèles » replié.
Un seul nom : « Litiges et retours » au téléphone aussi (`lit2.titre`).

## #20 Argent au téléphone
- « Reçu en décembre » écrit son montant (plus « comme le vendu » à la place) ; l'égalité reste lisible : `data-arg-recu-egal-vendu`.
- Titre → pilules : 60 px → 26 px (comme Déclarer) : `src/natif/v4-argent.css`.
- Pilules : Mois · Année · Déclarer au téléphone, cinq à l'ordinateur — GARDÉ : à 390 px les cinq (≈ 475 px de pilules de 44 px)
  ne tiennent pas dans 358 px ; Statistiques et Factures y sont des pages poussées (retour ‹), ouvertes par « ⋯ ».

## #27 Sauts (CLS)
- Factures : la partie d'Argent (seuil de TVA…) se posait avant la liste puis sautait (537, 248, 217 px) ; au téléphone
  « Ma facture » remontait de 150 px. Tant qu'une pièce est en lecture, ce qui viendrait dessous n'est pas posé
  (`src/designV2/argent-v2.css`, témoin `data-fp-lecture` de `FacturesAEnvoyer`, 3 s au plus).
- Déclarer (ordinateur) 0,50 : en venant de Factures, la même page remontait de 900 px dans l'image du changement d'écran.
  La page d'Argent est neuve en entrant/sortant de Factures (`key`, `src/ecrans/Compta.jsx`).
- Mesures (sonde de l'audit, navigation sans geste) : Factures tél. 0,346 → 0,056 ; ordi 0,612 → 0 ; Déclarer ordi 0,503 → 0.
  Avec un geste avant la navigation (ce que vit Julien) : 0 partout. Le 0,056 restant est l'image du changement d'écran
  (la tête de page poussée, 55 px), exclue du CLS dès qu'un toucher la déclenche.

Captures : scratchpad `finition/chiffres/{avant,apres}--*.png`. Bancs : compta-claire 100/0, chiffres-coherents 25/0 ;
audits urssaf, traduction, quoi-de-neuf, cloture-annee, cloture-simple, argent-prix, argent-graphiques, facture-pro verts.

## Revue du coordinateur (même jour)
- Argent · Mois : « Reçu en décembre » et « Ventes finalisées en décembre » écrivaient le même 2 338 € (§7). Quand le reçu
  tombe sur le vendu (`memeQueVendu`, et sans couverture partielle), la rangée « Reçu » s'efface : le total du graphique est
  LE chiffre et l'écart au mois d'avant (« +5 % vs nov. au 14 ») passe sur sa ligne (`suite` de `ArgentGraphe.jsx`). Les
  repères des bancs (`data-arg-panneau="recu"`, montant, écart) restent sur une marque cachée (`data-arg-recu-fondu`).
  Reçu ≠ vendu : la rangée revient, avec son montant. Libellés fr de #2072 (`v4g.memeQueVendu`, `v4ps.base`) non touchés.
- Bénéfice pas su : « — [42 prix manquants ›] » (ou « — la raison ») sur la ligne du grand chiffre, la boîte garde la géométrie de l’attente (onglets-v3 V1 : rien ne bouge) (`data-arg-heros-inconnu`,
  `src/natif/v4-argent.css`), plus de grand « — » seul ni de vide de 64 px ; jamais 0.
- Déclarer · « Seuils et DAC7 · Pas su » : plus de « — » seul sous le titre (la pastille le dit), `chiffre: null`
  (`src/ClotureVue.jsx`).
- Bancs après la revue : compta-claire 100/0, chiffres-coherents 25/0 ; argent-graphiques 16 rouges = les 16 de `main`
  (G4 « 0,00 € »/« 205,00 € » redits par « Ce qui sort » et « À venir », mesurés sur un arbre `main` : pas de ce lot) ;
  argent-par-site : P3 suit le changement voulu (reçu fondu ⇒ la marque `data-arg-recu-fondu`), restent les P4 de `main`.
