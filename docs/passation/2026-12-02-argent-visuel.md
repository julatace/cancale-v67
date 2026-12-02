# 2 déc. 2026 — Argent en images : Factures et Prix qui marche (branche `claude/argent-simple`, PR #1637)

Julien, sur les captures 390 sombre de la PR #1637 : « Moche », « trop de texte, pas assez de graphisme », « je ne veux
plus de texte ». Ce lot refait la FORME de deux écrans d'Argent. **Aucune règle ni aucun chiffre ne change** (mêmes
sources, « au moins », « pas su » = « — », jamais « encaissé »).

## Factures — `src/ecrans/Compta.jsx`, `src/SeuilTvaFactures.jsx`, `src/FacturePro.jsx`, `src/banque/BanqueCarte.jsx`, `src/facturx/FacturesRecuesCarte.jsx`
- **État principal** : sans vente Pro et sans facture, une carte centrée : grande coche (médaillon vert pâle), « Rien à
  facturer », le geste secondaire « Créer une facture » ; la phrase d'avant sous « Pourquoi ? ». Avec une vente Pro, rien
  de plus (« À envoyer » est l'état principal ; le plein « Facture » reste au titre).
- **Aucune facture du tout** : ni recherche ni onglets En attente / Comptabilisées (`facAucune`) ; « ⋯ » reste.
- **Registre des factures** : il se tait quand il ne dirait que « aucune » (aucune pièce, aucune vente Pro du mois, aucun
  trou, aucun message) ; ses data-* restent sur un `div hidden`.
- **Seuil de TVA** : un anneau (la part du seuil, « 7 % » au centre, `role=meter`), le chiffre en grand, « / 85 000 € »,
  « Reste 79 030 € » ; l'alerte (≥ 80 %) garde sa forme et sa porte. Textes par `tr()` (`ars.tva.*`).
- **Facturation électronique** : UNE rangée (`[data-fe-ouvrir]` : bouclier, nom, « Prêt pour 2027 » si `etatFacturation`
  est ok, « À préparer » sinon, « — » pas su, rien en lecture) qui ouvre une feuille pleine (`[data-fe-feuille]`) : le
  mois, puis 3 étapes numérotées (plateforme · déclaration du mois · factures du mois), la carte d'avant telle quelle
  (mêmes gestes, mêmes data-*) ; « Connexion pas lue » = « — » + « Réessayer » en lien, la phrase sous « Pourquoi ? » ;
  les trois repères et « Facture électronique : ce qui change » (`Reforme`, déplacée de `FacturesRecuesCarte`) sous
  « En savoir plus », replié. Le jargon (PDP, Factur-X, CAMT, e-reporting) n'est plus qu'à ce niveau.
- **Relevé bancaire / factures reçues** : rien de rangé ⇒ deux tuiles icône + verbe côte à côte (« Importer un relevé »,
  « Ajouter une facture reçue », le même geste ; en lecture la tuile attend ; pas lu ⇒ « — » et la tuile relit). Un
  relevé ou une facture rangés ⇒ la liste d'avant, pleine largeur.

## Prix qui marche — `src/ecrans/PrixMarche.jsx` (+ `grouperPrixMarche` dans `src/App.jsx`)
- En tête : « Valeur du stock », « ≈ 683 € », « 10 annonces sur 36 » (la couverture nommée, §5) et un **anneau** de la
  même couverture ; dessous un **graphique en barres** « Ventes par modèle » (les 5 premiers modèles, somme de `n` de
  leurs tailles, une teinte, le premier à l'encre). Les phrases sous « Pourquoi ? ». À l'ordinateur, le graphique à droite.
- **Top ventes** : les 3 premières références (l'ordre de `grouperPrixMarche`) en cartes : vignette, rang, modèle, taille,
  **prix habituel en grand**, pastilles « 3 ventes » / « 1 en stock ». La vignette est la photo d'UNE vente de ce groupe,
  lue sur la commande elle-même (`photoArticle(o)`, champ `photo` ajouté au groupe — n'entre dans aucun chiffre) ; aucune ⇒
  une icône. À l'ordinateur, vignette à gauche.
- **Par modèle** : le reste, regroupé par modèle (le plus vendu d'abord), replié (`details`), une vignette et le nombre de
  tailles ; dedans des rangées compactes : taille, pastilles, prix ; la fourchette (`ars.pm.plage`, « 90–130 € ») seulement
  si `min ≠ max` — « de 102 à 102 € » ne s'écrit plus. Recherche (modèle ou taille) au-delà de 10 références.

Styles : `src/natif/ecrans/stats.css`, `src/facture-tva.css`, `src/designV2/argent-v2.css` étendus (aucun fichier CSS neuf).
Textes : `ars.pm.*`, `ars.fe.*`, `ars.tu.*`, `ars.tva.*` en 5 langues (`src/i18n/langues/*/argentSimple.js`). Quoi de neuf
`argent-visuel`.

## Preuves
- `scripts/bancs/argent-simple.cjs` étendu : **J** (Factures) aucun jargon visible au premier niveau, « Facturation
  électronique » est UNE rangée et sa feuille montre la carte en 3 étapes, la réforme sous « En savoir plus » replié, le
  seuil de TVA en anneau ; **T** (Prix) top 3 rendu, aucune fourchette « de X à X » (visible ou repliée), un graphique.
  Après : **140 verts** (390 tactile et 1512, clair et sombre, avec et sans vente Pro). Sur le build d'avant
  (`3232c7a1a`) : **18 rouges** sur les écrans Factures et Prix (chaque J et T rougit). Mutation (fourchette toujours
  écrite) ⇒ T rouge.
- Bancs portés (la carte s'ouvre de sa rangée : `ouvrirFacturationElectronique` dans `scripts/bancs/_compta.cjs`) :
  `facturx` vert, `banque-factures` vert, `compta-simple` (A), `finitions-12nov` H vert. Après le merge d'origin/main (qui a refait la carte : phrase `fe.phrase`, formulaire Super PDP replié — tout gardé dans la
  feuille, `fe.phrase` + `fe.pourquoi` sous « En savoir plus ») : `superpdp` vert. **Rouges sans lien, identiques sur le build
  d'avant** : `finitions-12nov`
  12 (Catalogue, Ventes Leboncoin, À expédier), `facture-en-tva` s'arrête avant le seuil (Ventes : `.vrm-ledger-sale-toggle`).
- Audits verts : traduction, quoi-de-neuf, boutons, icônes, style-vintex, couleurs-anciens-ecrans, couleurs-app, urssaf,
  argent*, banque, facture*, factures*, seuils-annee, cloture-simple, coherence, fonctions-api (facturx : « non vérifié »
  par construction, comme avant).
- Captures (données inventées) : `docs/design/avant-apres/argent-visuel-{factures,prix}-{390,1512}-sombre-{avant,apres}.png`,
  `argent-visuel-factures-feuille-390-sombre-apres.png`, `argent-visuel-prix-ouvert-390-sombre-apres.png`.

## ÉTAT À LA REPRISE
PR #1637 ouverte, **pas fusionnée** (consigne de Julien : rien dans `main` tant qu'il n'a pas dit que l'autre session a fini).
