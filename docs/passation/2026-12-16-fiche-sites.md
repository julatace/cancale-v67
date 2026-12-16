# 16 déc. 2026 — La fiche choisit dans le VRAI arbre de chaque site (fiche-sites-arbres)

## La demande de Julien

« Est-ce que dans l'application on a toutes les catégories de tous les sites pour
pouvoir les sélectionner en amont ? … ça fait des écritures, pas des cases à cocher …
veste … sous-catégories … je dois les écrire à la main … la fiche pour pouvoir mettre
en ligne sur chaque plateforme parfaitement. »

## Ce qui existait

- `vinted_catalogue`, `lbc_catalogue` (+ `lbc_formulaires`), `vc_catalogue.deposit_catalog` :
  les arbres et formulaires que l'extension capte quand il ouvre « Vendre » / « Déposer une
  annonce » (lignes `app_data`, `{at, corps}`).
- eBay : rien de stocké ; la catégorie était devinée par l'agent (`api/ebay.js`, `parametres`
  lisait déjà les aspects d'une catégorie).
- La fiche (Atelier → Fiche) : catégorie en TEXTE libre, état / couleur / matière à taper.

## Ce qui est livré

- **`src/publier/arbres.js`** (pur) : un arbre normalisé par site (`arbreVinted`,
  `arbreLeboncoin`, `arbreVestiaire`, `arbreEbay`), navigation (`enfantsDe`, `cheminDe`),
  recherche (`chercherArbre` : chaque mot dans le chemin, feuilles d'abord), choix
  (`choixFeuille` : une FEUILLE seulement, ids + noms + date de lecture), champs par site
  (`champsLeboncoin` depuis `lbc_formulaires`, `champsEbay` depuis les aspects lus),
  `etatSite` → « Prête » / « Il manque : … » / « pas su », et la charge utile
  (`reponsesSite`, `ebayDepuisFiche`, `vintedDepuisChoix`).
- **`src/publier/arbresLecture.js`** : lecture par projection (jamais `select=data` sur la
  ligne), `{arbre, at}` · `{jamais}` (jamais capté) · `{illisible}` (forme inconnue) ·
  `null` (lecture ratée). Rien n'est inventé : sans arbre, la feuille dit pourquoi et le
  geste (« Ouvre Déposer une annonce une fois »).
- **eBay** : action serveur `categories` (`api/_lib/ebay-arbre.js`, API Taxonomy, arbre
  compacté `{racine, noeuds:[[id,nom,parent,feuille]]}`, plafond 60 000 nœuds), lancée sur
  SON toucher « Charger les catégories d'eBay » ; rangée dans la ligne `ebay_categories`
  (écartée des sauvegardes et de l'export RGPD, comme les autres lignes lourdes).
- **`src/publier/ChoixArbre.jsx`** : feuille iOS à crans (fil d'Ariane, chevrons,
  recherche), et `FeuilleValeurs` (valeurs de la liste du site ; texte libre seulement
  quand le site l'accepte).
- **`src/publier/FicheSites.jsx`** : section « Sur chaque site » de la fiche, une rangée par
  site (Prête / Il manque / pas su), feuille par site avec catégorie + champs requis.
- **Fiche (`src/atelier/Atelier.jsx`)** : catégorie Vinted choisie dans l'arbre (plus de
  frappe), puces récentes, état / couleur / matière en puces ; `catalogId` et `sites`
  enregistrés sur la fiche.
- **Publication (`src/atelier/Publier.jsx`, `src/enAttente/sites.js`, `src/ecrans/Ebay.jsx`)** :
  la tâche Leboncoin/Vestiaire porte les ids et libellés choisis (`leboncoin|categorieId`,
  `vestiaire|categorieId`…) + la clé VRM de la catégorie Vinted (par identifiant, table de
  l'agent) ; eBay reçoit SA catégorie et SES aspects (ils l'emportent sur l'auto-rempli).

## Limites (dites, pas cachées)

- La forme réelle de `lbc_catalogue` n'a pas pu être mesurée sur la vraie base (l'outil SQL
  de la session joint un autre projet) : le lecteur est tolérant ; une forme différente ⇒
  « illisible », jamais une fausse liste.
- Le dépôt Leboncoin/Vestiaire passe encore par la table de l'agent : la catégorie y arrive
  par la clé VRM de l'id Vinted choisi quand il est dans la table, plus les ids du site dans
  la tâche.
- L'arbre eBay (~20 000 nœuds) pèse dans `ebay_categories` : jamais relu en entier ailleurs.
- `faEntree` (bloc copié dans l'extension) n'a pas changé ; aucune nouvelle version
  d'extension.

## Preuves

- `scripts/audit-fiche-sites-arbres.cjs` : 40 contrôles (arbres, compaction serveur
  EXÉCUTÉE, vraie `faDemande`/`demandesFile`, agent « prêt ») ; `--prouve` 15 mutations vues ;
  rouge sur la base.
- `scripts/bancs/fiche-sites-arbres.cjs` (+ `outils/fiche-sites-arbres/`) : A0–A8, B1–B2,
  390 tactile et 1512, sombre et clair, cibles 44 px, débordements ; `--prouve` 2 mutations
  vues ; rouge sur la base.
- `atelier-categories` et `publier-article` adaptés (catégorie dans l'arbre, puces).

## Gestes de Julien

1. Avec l'extension, ouvrir une fois Vinted « Vendre », Leboncoin « Déposer une annonce »,
   Vestiaire « Vendre » : les arbres arrivent seuls.
2. Dans une fiche, « Sur chaque site » → eBay → « Charger les catégories d'eBay ».
