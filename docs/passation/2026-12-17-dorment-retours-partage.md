# 17 déc. 2026 — Articles qui dorment · Retours et litiges · Partager mon mois

Trois choix de Julien, trois branches, trois PR (une par sujet). Ce fichier est **le même** dans les trois branches
(git le fusionne sans conflit). Avant de construire, l'inventaire de ce qui existait déjà, pour bâtir dessus sans rien
refaire à côté.

## A. « Articles qui dorment » — `claude/articles-dorment-17dec`

**Existait** : le plan du 27 nov. (`src/pairesDorment.js` `planPairesDorment` / `gestesLignePlan` / `gardePlancher`,
`src/natif/ecrans/PairesDorment.jsx`, l'entrée sur le segment « Dorment » d'Annonces, `src/ecrans/AnnoncesEgalite.jsx`) —
Vinted seulement pour les gestes, rangé par l'argent qui dort ; `quiDorment.js`, `dormantes.js`, `republierPriorite.js`,
le groupe eBay « Dormantes », la baisse en série (Vinted, sans plancher).

**Ajouté** (sans nouvelle règle d'argent) :
- les **quatre sites** dans le plan (l'état « en ligne » de `src/articles/modele.js` : la lecture COMPLÈTE la plus récente ;
  « à confirmer » — plus de 24 h — jamais dans le plan) ; chaque ligne porte `ailleurs` (les sites sans annonce présente) ;
- le **tri** « Plus anciens » (par défaut, `trierPlan`) ou « Argent » (l'ordre du plan) ;
- **Publier aussi** : l'atelier existant « Publier sur un autre site » (`vrm:publier-partout`, par le N°) ; éteint sans N°
  ou déjà partout ;
- eBay : « Baisser » dit « Pas depuis VRM » (aucun geste de baisse eBay dans `GESTES_AGIR`) ;
- la **sélection** (« Choisir ») : `selectionPlan` compte, pour chaque geste, les cochées où il est allumé (porte + plancher) ;
  la série passe par `envoyerSerie` (la porte re-vérifiée) après UNE confirmation, au plancher de chacune ;
- **la liste propre** (retour du coordinateur sur les captures) : photo, titre, N°, site, « 120 j », une fin « … » ; le
  toucher ouvre la FICHE de l'article (feuille au téléphone, volet de droite à l'ordinateur, feuille large de 980 px) où
  vivent les gestes, un par rangée, éteint avec SA raison ; « Saisir l'achat » y est une rangée ; la raison de la porte
  dite UNE fois en tête ; l'en-tête dit le montant connu, la couverture dessous (jamais « au moins »).
  La fiche dit l'achat sur UNE ligne : « achat 45,00 € » ou « Achat inconnu » (2ᵉ retour).

Preuves : `node scripts/audit-paires-dorment.cjs` (et `--prouve` : chaque mutation rougit — plancher, identité, « à
confirmer » exclu, sélection sans porte, clé devinée…) ; banc `scripts/bancs/paires-dorment.cjs` (390 et 1512, clair et
sombre, quatre sites, vide, lecture seule).

## B. « Retours et litiges » — `claude/retours-litiges-17dec`

**Existait** : l'onglet Litiges de Compta (`src/LitigesEnCours.jsx`, `src/litigesEcran.js` `litigesDesVentes`,
`src/litiges.js` `litigesEnCours`, `src/litigesTousSites.js`), les retours de ventes avec remise en stock
(`src/retoursStock.js` `retoursEnCours` / `remiseEnStock` / `retourAReceptionner`, `RetoursVentes.jsx` dans Ventes), les
retours d'achats et le pas à pas (`RetoursLitiges.jsx`, `assistantLitige.js`, `dossierLitige.js`). Leboncoin et
Vestiaire : aucune forme de litige LUE (« jamais-vu »).

**Ajouté** : `src/retoursLitigesCas.js` `casRetoursLitiges` — ASSEMBLE les deux résultats (aucune décision neuve) : un cas
par IDENTITÉ (Vinted : n° de transaction ; eBay : n° de retour), groupes À faire · À vérifier · En attente · Anciens, le
prochain pas en une phrase, la date limite LUE seulement ; « Remettre en stock » seulement pour un revenu PROUVÉ avec SON
N° (la fonction d'avant, le N° gardé) ; à confirmer, sans identité, revenu sans N° ⇒ « À vérifier », visibles. La vue
`src/natif/ecrans/CasRetours.jsx` (chargée à la demande) remplace les cartes de l'onglet Litiges ; Leboncoin et Vestiaire
dits « pas lus ». **Comme A** (2ᵉ retour) : aucune touche dans la liste — photo, titre, N°, site, état, « … » ; la 2ᵉ
ligne dit UNE chose (la date limite LUE, sinon le prochain pas) ; le toucher ouvre la fiche du cas (une feuille) qui porte
le geste : « Remettre en stock », « Reçu », « Pas à pas » d'un litige, SON site. Un retour en route dont la date limite
LUE presse reste dans « À faire ».

Preuves : `node scripts/audit-retours-litiges-cas.cjs` (`--prouve`) ; banc `scripts/bancs/retours-litiges-cas.cjs`.

## C. « Partager mon mois » — `claude/partager-mois-17dec`

**Existait** : aucune image du mois. `composants/VisuelsReseaux.jsx` et le parrainage montrent le motif `toBlob` +
`navigator.share`. Les chiffres du mois vivent dans la vue d'Argent `V` (`src/ecrans/Compta.jsx` `ArgentMoisV2` :
`V.vendu`, `V.heros`, `V.R.parSite`, `V.graphe.points`) ; les tracés des logos dans `src/plateformes/marques.js`.

**Ajouté** : `src/partageMois.js` `donneesPartage(V, mode)` (aucun calcul : les nombres de leurs propriétaires, en
centimes ; « Pourcentages » ⇒ aucun montant ; parts seulement si chaque site est lu ; aucune donnée personnelle) ;
`src/natif/partageMoisImage.js` (canvas 1080 × 1350, encre neutre, logos monochromes, Web Share API sinon téléchargement) ;
la feuille `src/natif/ecrans/PartagerMois.jsx` (chaque montant par `montant` de `src/format.js` ; l'espace fine des
milliers devient une espace insécable pleine sur l'image, sinon « 1124,50 € » à 64 px) ; l'entrée « Partager mon mois » en bas d'Argent (Mois), chargée à la demande.

Preuves : `node scripts/audit-partage-mois.cjs` (`--prouve`) ; banc `scripts/bancs/partage-mois.cjs` (les images
produites sont écrites dans `SHOTS` pour être regardées).
