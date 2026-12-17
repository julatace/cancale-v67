# 17 déc. 2026 — Objectif du mois : l'anneau sur Aujourd'hui (`claude/objectif-mois-17dec`)

Julien a choisi « Objectif du mois » dans la liste des améliorations. Il veut quelque chose de sobre, d'irréprochable,
dans le style iPhone de « Ma journée », peu de mots.

## Ce qui existait déjà (rien n'a été refait)

- Le réglage `vrm_objectif_mois` (ligne synchronisée `main`, `src/objectifMois.js` : `lireObjectif`, `objectifAEnregistrer`,
  `progressionObjectif`, `joursRestantsMois`), lu par `useObjectifMois` (App.jsx, `onCloudReady`, écrit seulement sur SON geste).
- L'entrée discrète dans Réglages → Affichage (`objectif-mois`) et dans Argent (`ObjectifDuMois`).
- Sur Aujourd'hui v4, une barre fine (`barreMois`) sous « CA » : RETIRÉE par ce lot (l'anneau la remplace ; deux objectifs sur un écran,
  c'est trop). Elle reste dans la mise en page « tableau de bord » d'ordinateur (`data-tb`), où l'anneau n'est pas.

## Ce qui est ajouté

- `src/natif/ecrans/ObjectifMoisAnneau.jsx` (+ `objectif-mois.css`), chargé à part (`lazySur`, raison « fond ») avec ses textes
  (`ajouterTextes`, `src/i18n/langues/<l>/objectifAnneau.js`, 5 langues) : une tuile de **taille fixe (120 px)**, posée sur
  Aujourd'hui v4 au-dessus des indicateurs, **seulement quand un objectif est posé** (sans objectif : rien, aucune invitation, §2.10).
  - l'anneau (76 px, trait d'encre sur le trait gris de la page, aucun accent coloré, aucun orange) et le **%** au centre ;
  - « Objectif de décembre », en grand **ce qui reste à faire** (« 2 350 € à faire » ; « Atteint » une fois la cible passée), puis
    « sur 3 000 € · Il reste 15 jours » (aujourd'hui compris ; « Dernier jour du mois »). Pourquoi pas le vendu : il est déjà écrit
    dans « CA » juste dessous, et un même nombre ne s'écrit jamais deux fois sur un écran (§7, revue du 17 déc.). Rien vendu encore :
    « 3 000 € à faire · Il reste 15 jours » (la cible une seule fois). À l'euro près dès 100 € (la règle des indicateurs) ;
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
  % plancher, jours, 120 px, aucun débordement, de l'air entre le montant et « à faire » et au-dessus de la tuile ; le grand
  chiffre = cible − vendu ; aucun montant écrit deux fois sur Aujourd'hui (« Mois » choisi) ; O3 partiel : couverture nommée, ni « ≥ » ni « au moins » ; O4 aucune vente : 0 € et
  0 % ; O5 la feuille : rien écrit à l'ouverture, 5 000 + Enregistrer écrit `{ type: 'ca', valeur: 5000 }`, Retirer fait disparaître.
- Le banc sert l'app comme en vrai : session inventée, routes d'authentification servies, drapeau `vrm_banc_dom_ancien` retiré
  (sinon `_garde-reseau` remonte l'ancien écran d'avant le 17 nov. et le banc mesure une fiction), Ventes ouvert d'abord.
- Rouge sur `origin/main` (aucune tuile) et sous mutation (ligne de couverture retirée du code) : sur `origin/main` 19 rouges (aucune tuile), sous mutation 3 rouges (couverture absente, non nommée), sur le
  premier jet (« sur 3 000… » coupé à 390 px) 1 rouge ; sur la branche **140 verts** aux quatre réglages (390/1512, clair/sombre).
  Le banc mesure la largeur du texte posé (Range) avec la vraie police : l'ellipse d'un élément flex échappe à `scrollWidth`.
- `audit-traduction`, `audit-quoi-de-neuf`, `audit-boutons`, `audit-style-vintex`, `audit-icones`, `audit-article-pas-paire` verts.

## À savoir

- L'anneau d'Argent (`AnneauObjectif`, à côté du grand chiffre d'Argent, avec le réglage) est sur un AUTRE écran : gardé.
- Nouveau fichier CSS (`objectif-mois.css`) parce que la tuile est chargée à part : sa feuille vient avec elle, rien au démarrage.
