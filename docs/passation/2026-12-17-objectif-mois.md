# 17 déc. 2026 — Objectif du mois : l'anneau sur Aujourd'hui (`claude/objectif-mois-17dec`)

Julien a choisi « Objectif du mois » dans la liste des améliorations. Il veut quelque chose de sobre, d'irréprochable,
dans le style iPhone de « Ma journée », peu de mots.

## Ce qui existait déjà (rien n'a été refait)

- Le réglage `vrm_objectif_mois` (ligne synchronisée `main`, `src/objectifMois.js` : `lireObjectif`, `objectifAEnregistrer`,
  `progressionObjectif`, `joursRestantsMois`), lu par `useObjectifMois` (App.jsx, `onCloudReady`, écrit seulement sur SON geste).
- L'entrée discrète dans Réglages → Affichage (`objectif-mois`) et dans Argent (`ObjectifDuMois`).
- Sur Aujourd'hui v4, une barre fine (`barreMois`). Ce lot n'y touche pas.

## Ce qui est ajouté

- `src/natif/ecrans/ObjectifMoisAnneau.jsx` (+ `objectif-mois.css`), chargé à part (`lazySur`, raison « fond ») avec ses textes
  (`ajouterTextes`, `src/i18n/langues/<l>/objectifAnneau.js`, 5 langues) : une tuile de **taille fixe (120 px)**, posée sur
  Aujourd'hui v4 au-dessus des indicateurs, **seulement quand un objectif est posé** (sans objectif : rien, aucune invitation, §2.10).
  - l'anneau (88 px, trait d'encre sur le trait gris de la page, aucun accent coloré, aucun orange) et le **%** au centre ;
  - « Objectif de décembre », le **vendu du mois**, « sur 3 000 € » (à l'euro près dès 100 €, la règle des indicateurs juste dessous :
    « 649,73 € sur 3 000 € » coupait la cible à 390 px), « 14 jours restants » (aujourd'hui compris ; « dernier jour » ;
    « atteint ») ;
  - total partiel ⇒ UNE ligne de couverture sous le montant, qui **nomme** le manque (« Pas lu : paris_kicks »), jamais « ≥ » ni
    « au moins » ; lecture en cours ⇒ « — » et « lecture… » ; pas su ⇒ « — » et la raison ;
  - toucher la tuile ouvre SA feuille : le montant, « Enregistrer » (le bouton plein), « Retirer l'objectif ». Rien n'est écrit avant.
- Le vendu vient du **propriétaire unique** (`valeurChiffre('vendu','mois')` par `progressionObjectif`, via `src/aujourdhui/Branche.jsx`) :
  les quatre sites, les comptes choisis. `Branche.jsx` transmet seulement en plus `manque` (dédoublonné) pour la ligne de couverture.
- `src/nouveautes.js` : `objectif-mois-17dec` (l'id `objectif-anneau` existait déjà, 15 nov.) + ses 4 traductions.

## Preuves

- `scripts/bancs/objectif-anneau-17dec.cjs` (base inventée `scripts/bancs/_base-quatre-sites-17dec.cjs` : Vinted deux comptes + un
  compte EXCLU à 9 999,99 € + une vente annulée, eBay, Leboncoin, Vestiaire ; cas `partiel` et `vide`), 390 tactile et 1512, clair et
  sombre : O1 sans objectif rien ; O2 le vendu de la tuile = la case « CA · mois » des indicateurs = la somme recalculée dans le banc,
  % plancher, jours, 120 px, aucun débordement, de l'air entre le montant et « sur … » et au-dessus de la tuile ; O3 partiel : couverture nommée, ni « ≥ » ni « au moins » ; O4 aucune vente : 0 € et
  0 % ; O5 la feuille : rien écrit à l'ouverture, 5 000 + Enregistrer écrit `{ type: 'ca', valeur: 5000 }`, Retirer fait disparaître.
- Le banc sert l'app comme en vrai : session inventée, routes d'authentification servies, drapeau `vrm_banc_dom_ancien` retiré
  (sinon `_garde-reseau` remonte l'ancien écran d'avant le 17 nov. et le banc mesure une fiction), Ventes ouvert d'abord.
- Rouge sur `origin/main` (aucune tuile) et sous mutation (ligne de couverture retirée du code) : sur `origin/main` 19 rouges (aucune tuile), sous mutation 3 rouges (couverture absente, non nommée), sur le
  premier jet (« sur 3 000… » coupé à 390 px) 1 rouge ; sur la branche **124 verts** aux quatre réglages (390/1512, clair/sombre).
  Le banc mesure la largeur du texte posé (Range) avec la vraie police : l'ellipse d'un élément flex échappe à `scrollWidth`.
- `audit-traduction`, `audit-quoi-de-neuf`, `audit-boutons`, `audit-style-vintex`, `audit-icones`, `audit-article-pas-paire` verts.

## À savoir

- La tuile ne remplace pas la barre fine : si Julien trouve que c'est redondant, retirer `barreMois` (une ligne) — pas fait sans lui.
- Nouveau fichier CSS (`objectif-mois.css`) parce que la tuile est chargée à part : sa feuille vient avec elle, rien au démarrage.
