# 22 déc. — eBay : la rubrique « Outils » et la section « Dropshipping » (écrans)

Branche `claude/dropshipping-ecrans-22dec` (partie de `claude/dropshipping-22dec`, puis vrais merges de `origin/main` et de
`origin/claude/ebay-plus-22dec`). **Pas fusionnée dans `main`.** Étude : `docs/etudes/dropshipping-ebay.md`.

## Ce qui est livré

### 1. Les écrans
- **eBay → « Outils »** (rubrique de l'onglet eBay, tous les vendeurs, `src/ebay/OutilsEbay.jsx`) :
  - **Niveau vendeur** : ce qui menace le niveau (défauts, réclamations « pas reçu » / « pas conforme », envois à faire avant
    la date limite) — `protegerNiveau` sur `niveauvendeur` + les colis à poster ;
  - **À surveiller** : les ventes dont la date de livraison promise par eBay est dépassée, ou proche sans envoi ; la réponse
    toute prête à « où est mon colis ? » (SES modèles « envoi » des réponses rapides d'abord, le n° de suivi LU ajouté ;
    copier, ou envoyer par `messageacheteur` après confirmation) ;
  - **Bénéfice par vente** (mois choisi) : ce qu'eBay verse − coût − port, « — » quand le coût manque (`beneficeVente`) ;
  - **En lot** : n° de suivi depuis un fichier (`jugerSuivis` → `expedier` un par un, arrêt au premier « pas sûr ») ;
    stock et coûts depuis un fichier (`jugerStock` → `stocklot`, `coutsecrire`) ;
  - **Fiche fabricant (GPSR)** : la fiche par défaut, son état, la feuille de saisie (`FicheGpsr.jsx`) ;
  - **Liens** : limites de vente, annonces qui dorment, santé (VeRO) ;
  - **Dropshipping** : l'interrupteur (avertissement sur la règle d'eBay montré la 1re fois, puis écrit avec `avertiVu`).
- **eBay → « Dropshipping »** (`src/ebay/DropshippingEbay.jsx`), visible seulement quand la section est allumée ou qu'un
  fournisseur existe (`src/ebay/dsVisible.js`, drapeau de l'appareil posé APRÈS lecture serveur) : commandes à passer (bon de
  commande copiable, adresse lue chez eBay, « commandée » confirmé, n° de suivi), sous le plancher, ruptures, fournisseurs
  et leur note, retours côté fournisseur, trésorerie, brouillons du catalogue.
- **Avant de publier** (`RecapPublierEbay.jsx`) : une ligne « fiche fabricant absente / incomplète » qui ouvre la feuille.

### 2. Les fonctions qui manquaient (`src/ebay/outilsPlus.js`, règles pures)
- **GPSR** : fiche fabricant + personne responsable dans l'UE (exigée si le fabricant est hors UE) ; le bloc `<Regulatory>`
  n'est envoyé à eBay que d'une fiche COMPLÈTE (`xmlRegulatory`, `regulatoryDe` côté serveur, branché dans la publication et
  la vérification) ; ni pictogrammes ni mentions de sécurité envoyés (pas de champ sûr).
- **Suivi face à la date estimée** : `aSurveiller` (non payée et annulée écartées ; commandes pas lues ⇒ `null`).
- **Retours côté fournisseur** : `regleRetour` (qui paie, ce qu'il rembourse), `bilanRetour` (ce que le fournisseur a VRAIMENT
  remboursé passe avant sa règle ; port du retour pas saisi ⇒ « — »).
- **Trésorerie** : avancé chez les fournisseurs (commandes passées pas encore versées) face à l'argent chez eBay ; partiel ⇒
  « au moins » et AUCUN écart ; une autre devise n'est jamais additionnée.
- **Catalogue du grossiste** : un fichier ⇒ des BROUILLONS (`op: 'brouillons'`), jamais publiés, jamais écrasés ; doublons de
  SKU, SKU absent, déjà en ligne : écartés et dits ; aucun prix de vente posé.
- Toujours refusé : recherche de produits chez les autres, prix conseillé, commande automatique chez un détaillant.

### 3. ReviseInventoryStatus (vérifié dans la doc officielle)
4 annonces par appel (`PAR_APPEL = 4`) ; la quantité n'est plus rendue dans la réponse (elle valait disponible + vendu) :
`stocklot` ne la compare plus — un appel accepté qui rend l'annonce est FAIT, « pas relue » sans `<Quantity>`. L'appel est
déprécié (fin le 30 juin 2027 → Inventory/Listing API) ; 2 000 révisions par mois et par annonce.

## Vérifié
- `node scripts/audit-ebay-lots.cjs` : 82 contrôles ; `--prouve` : 31 mutations toutes rouges (dont 9 nouvelles : quantité
  comparée, brouillon écrasé, GPSR hors UE, fiche incomplète envoyée, non payée surveillée, frais du retour devinés, écart
  partiel, doublon du catalogue, modèle du vendeur pas en premier).
- Verts : `audit-traduction`, `audit-quoi-de-neuf`, `audit-fonctions-api` (12), `audit-espace-ebay`,
  `audit-ebay-accompagnement`, `audit-icones`, `audit-boutons`, `audit-style-vintex`, `audit-coherence`,
  `audit-article-pas-paire`, `audit-vocabulaire-article`.
- Banc `scripts/bancs/ebay-outils.cjs` (vraie route `api/ebay.js` exécutée contre un faux eBay : niveau, limites, frais du mois,
  coûts, Dropshipping, GPSR ; transporteurs, rupture, argent, retours, commande à la forme des modules serveur) : 390 tactile et
  1512, clair et sombre — **vert** (80 contrôles), captures regardées. `VUES=390-clair` pour une seule vue.
- Le banc a ÉCHOUÉ sur du vrai code avant d'être vert, et chaque fois c'était un vrai défaut corrigé : l'écran Outils tombait sur
  le garde-fou (`FAMILLES_NIV` non importée) ; les interrupteurs (Dropshipping, « aucun avertissement ») et le segment « Mois
  dernier » ne marchaient pas (API des composants : `interrupteur={{ actif, onChange }}`, options `{ cle }`) ; la fiche GPSR
  sans nom disait « tout manque » (le nom du fabricant en tient lieu maintenant). Relus à l'écran : date promise écrite deux
  fois, pluriels (« 1 commandes »), avertissement tronqué, phrases collées au bord des feuilles — corrigés.

## Ce qu'il faut savoir
- **Hérité, pas de ce lot** : `audit-offres-serveur` (8 rouges) et `audit-offres-finales` (M0) sont rouges à cause du commit
  « Lancement Vinted seul » d'`ebay-plus-22dec` (eBay/LBC/VC ouverts au seul propriétaire) ; rouges à l'identique sur
  `origin/claude/ebay-plus-22dec`, verts sur `origin/main`. À trancher à la fusion d'ebay-plus.
- `audit-vocabulaire-article` B6 (venu de la fusion des gratuits légers) : corrigé ici (`reason: 'abonnement'` explicite).
- L'extension n'est pas touchée par ce lot (aucune montée de version).
- Une ligne de base nouvelle : `ebay_gpsr` (par compte) ; `ebay_dropship` gagne `brouillons` et `retours`. Aucune migration.
- Geste de Julien : aucun (la section Dropshipping est éteinte par défaut).
