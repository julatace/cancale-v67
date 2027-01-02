# Publier en vrac : règles par article, filigrane partout (1er janv. 2027, `claude/v25-publier`)

Julien : « on doit pouvoir publier comme on veut, quand on veut. Appliquer des règles sur des articles et pas sur d'autres […] on met en
vrac et ça publie […] il faut aussi que ça puisse reconnaître avec le filigrane. Faut pas que tu oublies le filigrane dans n'importe quelle
situation. » Et : « Il y a pas de suppression d'annonce à faire. »

## Ce qui existait et n'a pas bougé
Le regroupement des photos (`src/serie/vrac/regrouper.js`), la grille, la file programmée, le fond propre, le journal, « Publier tout seul »
(éteint), les plafonds. Aucune photo retouchée pour tromper la détection de doublons, aucune seconde annonce du même article.

## Ce qui est neuf
- **Vrac** (`src/serie/vrac/Vrac.jsx`, `marques.js`) : plusieurs photos choisies à la fois, déplacées d'un geste ; « Choisir ses photos »
  (fusionner deux articles) ; « Annuler le geste » ; chaque photo est lue pour son filigrane VRM (`src/marqueRapide.js`, environ 0,1 s) :
  même filigrane ⇒ même article ; article déjà connu ⇒ « Déjà dans VRM · N° x », à part, jamais validé.
- **Règles par article** (`src/serie/regles.js`, `ReglesArticles.jsx`) : cocher, « Règles », choisir (filigrane VRM, mon filigrane, fond,
  prix, moment, compte, site). Une exception se lit sur la carte ; « Comme les autres » la retire d'un toucher et rend le prix d'avant.
  Le prix « payé × marge » exige le prix payé saisi : rien n'est deviné. Gardé dans le journal. L'heure d'un article ne consomme
  aucune place dans le plan du lot.
- **Filigrane pour tous** (`FiligraneSerie.jsx`) : les deux interrupteurs, et le visible réglable ici (texte, place, taille, opacité, couleur,
  aperçu), par compte Vinted. C'est le MÊME réglage que celui du panneau de l'extension (`vrm_filigrane_visible`).

## Deux filigranes, jamais confondus
- **VRM, invisible** : dans les photos du dossier, reconnaît l'article. Allumé par défaut, offre Tout VRM.
- **Le sien, visible** : par compte Vinted, éteint par défaut, posé par l'EXTENSION au moment de l'envoi, jamais rangé.

## Tous les chemins qui envoient des photos
LA porte : `src/filigraneGarde.js` (`refusFiligraneFile` dans `mettreEnFileAussi`, `garantirMarque` dans `preparerEbayEnAttente`). Elle
relit, pose ce qui manque, ne pose jamais deux fois, n'écrase jamais la marque d'un autre article ; sinon rien ne part, avec la raison.

| chemin | invisible : avant | maintenant | visible |
|---|---|---|---|
| préparer un article (atelier), « À publier » | posé, raté = dit | + revérifié à l'envoi | posé par l'extension |
| publier en série, vrac | réglage éteint IGNORÉ, échec muet | tenu, échec = arrêt dit | idem |
| programmé | idem série | tenu AVANT l'entrée en file | idem |
| reprise après coupure, nouvel essai | jamais revérifié | revérifié | idem |
| Vinted et eBay d'un coup | JAMAIS posé | posé | Vinted oui, eBay non |
| Publications en attente, fin de publication | jamais revérifié | la porte | idem |
| eBay depuis une fiche | jamais revérifié | la porte | jamais (eBay le refuse) |
| vendre partout (annonce déjà en ligne) | photos de l'annonce, telles quelles | inchangé | celui qu'elles portent déjà |
| republication (page, formulaire, coffre, cloud) | extension | inchangé | posé, jamais deux fois |
| vrac du panneau de l'extension | rien (l'extension ne marque pas) | inchangé | posé |
| Leboncoin, Vestiaire (fermés) | photos du dossier | la porte | PAS posé (voir plus bas) |

`node scripts/audit-filigrane-chemins.cjs` tient cet inventaire : un appelant inconnu le rend rouge. `--prouve` : 11 mutations.
Il prouve aussi qu'aucune publication ne supprime : ni l'app, ni le dépôt de l'extension (exécuté par `audit-ext-5429` D1, D11).

## À corriger dans l'extension — points 1 à 6 FAITS le 1er janv. (`2027-01-01-filigrane-ext.md`, 5.827.0) ; le 7 reste
(le texte d'origine :)
`vinted-sync-extension/background.js`, fonction `filigranePour(uid)` et ce qui l'entoure. Aujourd'hui quatre échecs envoient SANS le
filigrane visible, avec une simple note de diagnostic :
1. `lireMain` rate et rien en mémoire ⇒ `regle = null` ⇒ `return null` = « éteint ». Il faut distinguer « pas su » : rendre
   `{ erreur: 'lecture' }`.
2. `fvPreparer` rate (`!prep`, logo seul illisible) ⇒ rendre `{ erreur: 'illisible' }`, pas `null`.
3. `prep.logoKo` avec un texte : le texte part seul ⇒ `{ erreur: 'logo' }` (il a demandé les deux).
4. `filigraneSurToile` : `fvPoserSurToile` rend ni `pose` ni `deja` ⇒ lever une erreur (`throw new Error('filigrane')`), que les appelants
   attrapent déjà comme « photo illisible ».
Appelants à faire s'arrêter AVANT toute requête, avec « ton filigrane n'a pas pu être posé, rien n'est parti » : `creerVintedFiche`
(`photosFicheFormulaire(…, await filigranePour(uid))`), la republication par requêtes (`const fv = await filigranePour(uid)`, avant la
suppression), la republication par formulaire (`photosPourFormulaire(…)`). L'aperçu de l'atelier peut rester muet.
5. L'exception d'un article : `payloadDepot` (`src/depot/regles.js`, recopié dans `GARDES_APP`) doit laisser passer `fiche.filigrane`
   (`{ visible: 'avec' | 'sans' }`) ; `creerVintedFiche` appelle `filigranePour(uid, f.filigrane)` : « sans » ⇒ `null`, « avec » ⇒ le réglage
   du compte même éteint.
6. Puis `filigranearticle: '<version>'` dans `EXT_CAPACITES` (`src/App.jsx`) et `filigranearticle: 'filigranePour'` dans `FONCTIONS`
   (`scripts/audit-coherence.cjs`) : l'app ouvre alors seule le choix « Mon filigrane : avec / sans » (fermé aujourd'hui, et dit).
7. Leboncoin et Vestiaire n'appellent jamais `filigranePour` : à faire avant de les rouvrir.

## Limites connues
- Une annonce prise par une extension plus ancienne sur un AUTRE ordinateur : l'app ne connaît que la version de celle d'ici.
- Un article sans filigrane VRM lu (photo très recadrée, offre sans filigrane) se regroupe comme avant, par l'heure et l'image.
- Mesures et captures sur photos dessinées, pas sur de vraies photos de Julien.

## Preuves
`audit-filigrane-chemins`, `audit-regles-article` (rouges sur `14aaf28ce1`), banc `scripts/bancs/publier-regles.cjs` (390 et 1512, clair et
sombre ; `--prouve` : 5 mutations).
