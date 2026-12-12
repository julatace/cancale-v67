# 11 déc. 2026 · recherche-historique : loupe, frise d'un article, gestes en série

Branche `claude/recherche-historique-11dec`. Julien (11 déc.) : « fais tout ce que tu as dit » — les trois améliorations
proposées (recherche globale, historique d'un article, gestes en série partout). Règle suivie : MESURER d'abord, ÉTENDRE
l'existant, ne rien doubler.

## 1. L'état des lieux (mesuré avant de coder, `origin/main` 6a483c52)

### Recherche globale — elle existait presque entière
- **La loupe unique** : `src/rechercheUnique.js` (index pur, mémorisé, `indexMemo`) + `src/ecrans/PanneauRecherche.jsx`
  (chargé à la demande, `aLaDemande`, hors du paquet de démarrage ; App.jsx n'importe plus `rechercheUnique.js` depuis
  `demarrage-30ko`). Raccourcis clavier déjà là : **⌘K / Ctrl K et « / »** (`src/natif/Coque.jsx`).
- Elle trouvait déjà : N° (bloc « Tout sur le N° », `src/rechercheNumero.js`, `cleNum`), annonces (fiches N°, annonces sans
  N°, annonces eBay par SKU), ventes Vinted / eBay / Leboncoin / Vestiaire (par n° de commande), achats, colis (n° de suivi,
  code de retrait), retraits, conversations, factures, stock (lieu de rangement), retours, montants (égalité au centime),
  titres (pour TROUVER seulement), e-mails (moteur de l'écran E-mails). Résultats groupés, triés « le plus probable
  d'abord », chaque ligne ouvre SON écran par identité (`destinationResultat`), une identité collée ouvre directement
  (`ouvertureDirecte`), « pas encore lu » dit (`phraseNonLues`), « rien ne porte ce code » dit (`identiteSansReponse`).
- **Manquait** : l'ACHETEUR comme résultat. Un pseudo trouvait ses ventes (par `includes`), mais aucune ligne « cet
  acheteur », et rien ne menait à la fiche eBay (CRM, `src/crm/FicheAcheteur.jsx`, ouvert par `ouvrirFicheAcheteur`).
- Audits existants : `audit-recherche-unique`, `-universelle`, `-exacte`, `-partout`, `parcours-recherche`,
  `loupe-vendre-plus`, `loupe-retour` (tous verts avant et après).

### Historique d'un article — il existait (3 nov., `histoireArticle`)
- `src/histoireArticle.js` (pur) sur `parcoursPaire` (`src/fichePaire.js`) : achat (reçu relié par SON n° de transaction),
  numérotage (`numberedAt`), rangement, mises en ligne (Vinted coffre, republication, eBay par SKU, Leboncoin et Vestiaire
  par date LUE), prix (journal VRM, Republier, prix lus du dressing), offres (par `item_id`), favoris (nombre), vente
  (Vinted, Leboncoin, eBay), colis (bordereau, dépôt prouvé, relais, retiré), versement (450), retour, bénéfice. « Pas su »
  ≠ « rien » (`passu` / `absent`). Rendu dans la fiche (`FichePaire`), assemblé par `histoirePaire` (App.jsx).
- **Manquait** : la vente **Vestiaire** (lue dans `rn.ventes.vc` par `rechercheParNumero`, mais jamais posée dans la frise)
  et son versement.
- La « frise #1685 » de `claude/integration-app-g` est AUTRE chose : le parcours d'un article EN ATTENTE (Photos → N° →
  Infos → Achat → Publier, `src/enAttente/parcours.js`, pas fusionné). Pas touché, pas doublé.

### Gestes en série — le mécanisme existait, le Stock v4 n'en avait pas
- `src/selectionSerie.js` + `src/composants/SelectionSerie.jsx` (11 nov., `actions-serie`) : cocher, plage, « tout »,
  `BarreSerie`, `trierSerie` / `portee` / `resumeSerie`.
- **Annonces** : la sélection (`annSort === 'selection'`) et la feuille « Actions » (`actionsPossibles`, `ACTIONS_SELECTION`) :
  Republier (atelier), Modifier les articles (« Éditer les annonces », `src/agir/ModifierAnnonces.jsx`), brouillon, mise en
  ligne, Baisser (`src/agir/BaisseSerie.jsx`), Publier partout, Masquer/Afficher, Prix mini, visuels. La porte
  (`jugerCibles`, `peutAgir`) juge chaque compte. Une demande venue d'ailleurs : `demanderActionAnnonces(k, sel)` →
  `lancerActionSel` (DEMANDE_ACTION_ANNONCES).
- **Ventes** : la sélection (`serieVentes`) : Imprimer (bordereaux prêts), Exporter, Facture Pro ; v4 : les colis cochés
  pour l'impression.
- **Stock** (ancien écran) : « Plus en ligne » → Enlever du stock, Exporter. **Stock v4** (`src/stockV2/StockV2.jsx`) : rien
  en série ; la séance « Ranger / Déplacer » existait (une case touchée par article, `s.poser`), les étiquettes aussi
  (`s.imprimerEtiquettes`).
- **Manquait** : l'issue PAR ARTICLE. `BaisseSerie` et `ModifierAnnonces` disaient « N parties » — un DÉPÔT dans la file,
  pas un fait. `LigneSuivi` / `IssueOuSuivi` (src/agir/Agir.jsx, relecture de la commande jusqu'à son issue écrite par
  l'extension) existaient pour un geste seul.

## 2. Ce qui change

1. **Loupe · groupe « Acheteurs »** (`acheteursTrouves`, src/rechercheUnique.js). Un pseudo tapé EN ENTIER (égalité, sans
   accents ni majuscules) donne UNE ligne par (site, pseudo) — eBay aussi par compte — avec son nombre de ventes. Un morceau de
   pseudo ou des mots du titre ne donnent jamais d'acheteur. eBay ⇒ SA fiche (CRM, chargée à la demande) ; Vinted,
   Leboncoin, Vestiaire ⇒ SA vente la plus récente, par son identité (pas de fiche hors eBay, §3). Le groupe passe en tête
   quand il existe (`ordre`). Un pseudo n'est pas une identité exacte : rien ne s'ouvre tout seul.
2. **Frise · Vestiaire** (src/histoireArticle.js). La vente Vestiaire n'entre que PROUVÉE (`venteVcProuvee` : liste des
   ventes, « à expédier » ou e-mail dont la Réf dit le n° ; jamais une frise seule ni une annulée), datée et chiffrée par ce
   que Vestiaire a écrit. Le versement : la date `verseLe` écrite par Vestiaire, sinon rien (l'étape dit « versement
   Vestiaire pas encore lu », jamais « rien de vendu »). « Ouvrir » mène à CETTE vente Vestiaire.
3. **Série · issue par article** : `envoyerSerie` rend `parArticle` (l'issue de chaque article, par SA clé). `BaisseSerie` et
   `ModifierAnnonces` posent `IssueOuSuivi` sous chaque article (en file → en cours → **fait seulement relu par l'extension**,
   refusé + raison, pas sûr) et un bilan « Faits · refusés · en cours » (`bilanSerie`, src/agir/issueSerie.js). **Une
   suppression n'entre jamais dans une série** (`envoyerSerie` la refuse avant la porte, §3).
4. **Stock v4 · gestes en série** (src/stockV2/serieStock.js + StockV2.jsx). « Choisir » sur « Dans une case », cocher
   (aussi « À ranger »), la barre de série : **Déplacer** / **Ranger** (la séance existante, une case touchée par article ;
   aucun N° écrit), **Étiquettes** (si le réglage les imprime), **Prix**, **Modifier**, **Publier ailleurs** — ces trois-là
   ouvrent Annonces sur CES annonces par leur identifiant (`demanderActionAnnonces` → `lancerActionSel` : la porte, les
   plafonds de l'extension, la garde du prix, les confirmations et l'issue par article y sont). Annonces retrouve une
   annonce demandée sans compte par son identifiant EXACT (jamais un titre). Chaque geste dit ce qu'il laisse et pourquoi
   (vendu, pas rangé, pas d'annonce en ligne…).

Rien au démarrage : la loupe, la fiche, les feuilles et le Stock sont déjà à la demande ; `porte.js` (au démarrage) ne
gagne que quelques lignes, sans import neuf. Aucune fonction `api/`.

## 3. Preuves
- `node scripts/audit-recherche-historique.cjs` : 39 verts ; `--prouve` : 9/9 mutations attrapées (acheteur par
  ressemblance, sites mélangés, vente Vestiaire inventée, versement deviné, « fait » sans preuve, série sans porte,
  suppression en série, Stock qui agit sur un vendu, Annonces qui retrouverait par titre).
- Audits voisins verts : recherche-unique, -universelle, -exacte, -partout, parcours-recherche, loupe-vendre-plus,
  loupe-retour, traduction, quoi-de-neuf, icones.
- Banc `scripts/bancs/recherche-historique.cjs` (base inventée, vrai `dist/`, 390 tactile et 1512, clair et sombre) : L1 un
  pseudo EXACT ⇒ « Acheteurs », 2 ventes, jamais le pseudo voisin ; H1 la frise de N°7 (1512) ; S1 Stock › Articles ›
  « Choisir » ⇒ 3 cochés ; S1c la barre de série SE VOIT — rouge sur la 1re version (au téléphone elle était sous la feuille
  « Tout le stock », couche 19000 : corrigé par un portail au-dessus).
- Deux défauts vus sur les captures, CORRIGÉS (demande du coordinateur) :
  - H2 — fiche v4, 390 : « Vinted · atelier_sneakers_paris_officiel » élargissait la rangée hors de sa carte (la colonne de la
    grille `.n-v4a-g` n'était pas bornée) ⇒ `grid-template-columns: minmax(0, 1fr)` (src/natif/v4-annonces.css), le nom finit
    par « … ». `MUTATION=colonne` (même couche vrm-v3) ⇒ rouge (68 px dehors).
  - S1d — 1512 : la pastille « N changements en attente » (z 8900) recouvrait la barre de série ⇒ une barre ouverte
    (`html[data-serie-ouverte]`, `--vrm-serie-h`) la fait monter au-dessus d'elle (src/natif/v4.css). `MUTATION=pastille` ⇒ rouge.
  - H3 — fiche v4 : les lettres « L » et « e » (Leboncoin, eBay sans compte) étaient collées en haut à gauche de leur carré :
    une règle de src/natif/v4-argent.css (`.n-v4a-site { display: block }`, non bornée, gagnait la cascade) ⇒ bornée à
    `.n-v4a-par-site`. Le banc mesure le centre du texte contre celui du carré (≤ 2 px) ; rouge sur le build d'avant
    (dx −11, dy −9) et avec `MUTATION=lettre`.
- Constat restant (non corrigé) : au téléphone, le banc ne cherche la ligne de temps de la fiche v4 qu'à 1512.
- Captures : voir le rapport de session (390 tactile / 1512, clair et sombre).

## 4. Décisions pour Julien
- Un même pseudo sur deux sites = deux acheteurs (rien ne prouve que c'est la même personne). À garder ?
- Hors eBay, toucher un acheteur ouvre SA dernière vente (pas de fiche, §3). Une fiche « acheteur » Vinted reste refusée.
- Stock → « Prix / Modifier / Publier ailleurs » passent par Annonces (l'écran change) : c'est le seul chemin qui a la porte
  et les confirmations. Une feuille directement dans le Stock serait une seconde copie de ces gestes.
