# 1er déc. 2026 — Argent simple (branche `claude/argent-simple`, dépend de #1626 `claude/cloture-simple`)

Julien veut une app « simple mais belle », compréhensible par un débutant en 3 secondes. « Clôturer l'année » venait
d'être refait (#1626) ; ce lot donne la MÊME forme au reste d'Argent. **Aucune règle ni aucun chiffre ne change** : on
déplace, on replie, on renomme.

## Ce qui a changé (la FORME seulement)

### Mois (Résumé) — `src/ecrans/Compta.jsx`
- La carte des seuils (DAC7, « Source : Directive (UE) 2021/514 ») passe **en bas** du Mois : le chiffre du mois
  (« Reçu en décembre ») est en tête. Même composant, mêmes données, même « Compris ».
- Les **8 rapports** du bas (Ton bénéfice, Vendu et reçu, Bilan du mois, Rapport du mois, Délai de paiement,
  Porte-monnaie, Tes dépenses, Packs & options) sont rangés en **3 rangées** : « Gains et versements » (bénéfice,
  vendu et reçu, délai, porte-monnaie) · « Dépenses et frais » (dépenses, packs) · « Rapports à partager » (bilan,
  rapport). Ce sont les mêmes cartes, montées dedans (rendu même replié). `ouvrirRepliCompta(id)` ouvre aussi le
  groupe qui contient la carte (les renvois « dater dans Vendu et reçu », « Ajouter une dépense » marchent toujours).

### Statistiques — `src/natif/ecrans/StatsPilotage.jsx`, `src/aujourdhui/StatsBranche.jsx`
- **« Vendu en décembre »** en grand, en tête : `valeurSel('vendu', 'mois')`, la MÊME lecture que l'objectif du mois
  (src/design/carteChiffres.js). « au moins » si partiel ; pas su ⇒ « — » et sa raison courte ; lecture ⇒ squelette.
- **Un seul rang de choix** : les quatre rubriques (Pilotage · Finances · Gains · Livreurs) en segments, la période
  (7 j · 30 j · 90 j) en menu compact sur la même ligne. Avant : deux rangées de segments empilées au téléphone, sous
  la barre d'Argent (trois niveaux). Au téléphone le menu garde 17 px (pas de zoom iOS sur un champ < 16 px).

### Factures — `src/ecrans/Compta.jsx`, `src/FacturePro.jsx`
- Le bouton plein « Nouvelle facture » n'apparaît **que s'il y a une vente Pro** : `SiVentePro` (FacturePro.jsx) lit
  les MÊMES données que « À envoyer » (`useFactures` : e-mails `email_sale_*` `pro = true`, factures Pro rangées).
  Lecture en cours ou pas su ⇒ pas de plein (« pas su » ≠ « oui »). `data-fac-ventes-pro` dit ce qui a été lu.
- Sans vente Pro, « En attente » vide : une carte basse **« Aucune facture à faire »** + « Une vente à un pro en créera
  une ici. » + le geste secondaire **« Créer une facture »**. Avec une vente Pro, la ligne calme d'avant (30 nov.).
- « Nouvelle facture » est aussi dans « ⋯ » (toujours atteignable). Le bouton plein ne se coupe plus en « Fact / ure ».
- Déjà vrais dans le design actuel (vérifiés par le banc) : « Argent » écrit une fois, une recherche simple sans
  bouton « Chercher », aucun « (0) ». (La description de Julien venait de l'ancien DOM, gardé pour les bancs.)

### Prix qui marche — `src/ecrans/PrixMarche.jsx`
- Le chiffre « ≈ 683 € » et **une ligne** : « sur 10 annonces sur 36 » (la couverture nommée à côté, §5). Le paragraphe
  de 40 mots et l'écart d'affichage (« Tu les affiches à ≈ 692 €, soit … ») passent sous « Pourquoi ? ».
- « Prix médian » ⇒ **« Prix habituel »**, dit UNE fois dans l'en-tête du groupe (« Prix habituel, par modèle et
  taille ») ; la règle (prix du milieu, 2 ventes au moins) sous « Pourquoi ? ». Les rangées sont des `Rangee` natives.
- Les tailles ne sont plus vertes (encre secondaire) : le vert est réservé à un écart positif réel (il n'y en a pas ici).
- L'entrée Sneakers « Cote VRM, valeur du stock, en masse » s'appelle ici « Valeur par référence ».

Textes : `tr()`, clés `ars.*` dans `src/i18n/langues/{fr,en,es,it,de}/argentSimple.js`. Styles : `src/natif/ecrans/stats.css`
et `src/designV2/argent-v2.css` étendus (aucun fichier CSS neuf), jetons de taille `--n-t-*` (aucune taille en dur dans
le neuf). Ligne « Quoi de neuf » `argent-simple`.

## Preuves

- **Banc neuf `scripts/bancs/argent-simple.cjs`** (base inventée `volume`, 390 tactile et 1512, clair et sombre, + une
  vente Pro inventée) : **R** chiffre du mois avant les seuils, ≤ 3 rangées de rapports, un groupe ouvert montre ses 4
  cartes ; **S** « Vendu en … » au-dessus des choix, UN rang de sélecteurs ; **F** sans vente Pro aucun plein et l'état
  vide porte son geste, avec une vente Pro UN plein et pas « Aucune facture à faire », aucun « (0) », aucun « Chercher » ;
  **P** aucun « médian », la ligne de couverture, ≤ 2 lignes sous le chiffre hors « Pourquoi ? », aucune taille verte ;
  **C** ni orange, ni ambre, ni bleu, ni violet, pas de débordement, aucune erreur JS.
  Sur le build d'avant (origin/claude/cloture-simple) : **27 rouges** sur 70 (chaque écran rougit) ; après : vert.
- Bancs existants portés sur la RÈGLE : `journee-stats` (la période est un menu : `selectOption`), `compta-claire` et
  `compta-simple` (le groupe s'ouvre d'un toucher avant le rapport), `design-v2-argent` (plein seulement avec vente Pro).
- Rejoués après le merge d'origin/main : `argent-simple` 148 verts, `stats-pilotage-place` et `compta-claire` verts.
  `journee-stats` : 4 rouges S1 PÉRIMÉS sur main avant ce lot (bloc « retours » du 29 nov., 4 rubriques) — porté sur la
  règle. **Rouges sans lien, à traiter ailleurs** (lus dans le code, pas rejoués sur le build d'avant : file `lourd.sh`
  saturée plus d'une heure) : `compta-simple` C (la barre d'onglets « Plus » de l'ancienne navigation), D (la phrase
  « dater dans « … » » n'existe plus nulle part dans `src/`) ; `design-v2-argent` (Paramètres : clic d'une section qui
  n'aboutit pas au téléphone ; à 1512 `.v2-ar-fait-v` n'existe plus que dans l'ancien `src/designV2/ArgentMois.jsx`).
- Audits verts : traduction, quoi-de-neuf, boutons, urssaf, icones, style-vintex, couleurs-anciens-ecrans, couleurs-app,
  argent*, cloture-annee, cloture-simple, compta-donnees, dac7-comptes, facture*, factures*, seuils-annee, stats-*,
  vendeur-generaliste.
- Captures avant/après : `docs/design/avant-apres/argent-simple-*.png` (données inventées).

## ÉTAT À LA REPRISE

PR ouverte, **pas fusionnée** (consigne de Julien : rien dans `main` tant qu'il n'a pas dit que l'autre session a fini ;
et #1626 doit passer d'abord). `origin/main` est fusionné dans la branche (vrai merge). À la reprise : quand #1626 est
fusionnée, refaire un `git merge origin/main`, attendre la CI, puis fusionner.
