# 7 déc. — « Tableaux de bord comme Vintex » (branche `claude/tableaux-de-bord`)

Julien (7 déc., 18:50, 7 captures d'un outil de vendeur concurrent, gardées hors du dépôt) : « même en termes de design, essaie de
faire comme Vintex s'il te plaît, en gardant les couleurs de VRM », puis « tu fais tout comme Vintex … tu fais tout comme les
fonctionnalités ». On reprend la DISPOSITION et l'ERGONOMIE (barre d'outils « Choisir une action ▾ », recherche, filtres en puces
à compteurs, période, « N éléments », Colonnes, tableau dense, Traitée / Non traitée) ; ni nom, ni logo, ni textes à l'identique,
ni couleur de marque. Couleurs VRM : pastilles neutres, « Non traitée » à l'accent ardoise (un geste à faire), jamais vert ni rouge
pour un statut (vert = hausse, rouge = doublon de N°).

## Mesure avant de coder
Presque tout existait déjà depuis le 19 nov. (`src/natif/TableauTravail.jsx`, NATIF.md §2 bis : Annonces, Ventes, Achats,
Notifications en tableau ; Messages en volets, `messagesVolets.js`). Écarts mesurés sur la vraie app (build, 1512 sombre) :
1. Annonces : « Mis à jour à l'instant ⟳ » occupait UNE LIGNE ENTIÈRE à lui seul (la barre Plateformes · Comptes remplace la
   pastille du compte) ; « Choisir une action ▾ » n'existait qu'au téléphone (retiré le 23 nov., revue UX #13).
2. Favoris (Messages → Favoris, `PiloteFavoris`) : une liste, pas un tableau ; aucun statut Traitée / Non traitée, aucune période.

## Ce qui change (lot 1)
- **TableauTravail** (tous les tableaux à l'ordinateur) :
  - « Choisir une action ▾ » en tête de la barre d'outils à l'ordinateur aussi ; la barre de sélection garde ses boutons directs ;
  - sans pastille de compte (`compte === null`), « Mis à jour il y a N min ⟳ » vit au bout de la ligne « N articles » (une ligne de
    moins ; mêmes `data-tt-maj` / `data-tt-rafraichir`) ;
  - `actionsSurCoches` (opt-in) : les cases sont celles de l'écran et le choix du menu LANCE l'action sur ce qui est coché (même
    `pour` / `juger` / `onAction`, éteint avec sa raison sinon) ;
  - `l.sansCase` : une ligne qu'aucun geste ne peut prendre n'a pas de case.
- **Favoris à l'ordinateur** : `src/favorisPilote/FavorisTableau.jsx` (une VUE des lignes de `vuePilote`). Colonnes Article
  (photo, titre, pseudo), Prix, Reçu le (la `date` LUE dans l'aperçu, sinon « — » ; colonne repliée si vide partout), Envoi
  (✓ Envoyé · heure, Déjà contacté, Pas parti, En cours…), Statut. Statut : **Traitée** = envoyé ou déjà contacté ;
  **Non traitée** = à choisir ou pas parti ; En cours ; À vérifier ; Indisponible — à compteurs. Période : Tout (défaut, rien de
  caché en silence), Aujourd'hui, 2 à 7 jours (« N sur M favoris » quand elle cache). « Choisir une action ▾ → Répondre aux
  favoris · n » appelle le MÊME `lancer` que « Envoyer · n » : SA confirmation, puis UNE commande `favoris` (`envoyerGeste`, porte
  `peutAgir` relue au geste, borne de 15, l'extension et ses gardes). Aucun nouveau chemin d'envoi. Le téléphone garde sa liste.
  `pilote.js` : chaque rangée porte `recu` (la date lue, jamais devinée).
- « Quoi de neuf » : `tableaux-de-bord`.

## Preuves
- `scripts/bancs/favoris-depuis-vrm.cjs` P6 (1512, clair et sombre) : un tableau (Statut, Envoi), 3 Traitée · 2 Non traitée,
  « 7 favoris », compteurs du filtre = lignes, aucune case sur un déjà contacté ; « Choisir une action → Répondre aux favoris · 1 »
  + SA confirmation ⇒ UNE commande `favoris` avec CE favori seul. Rouge sur l'ancien build (aucun `[data-fp-tableau]`).
  P1–P5 inchangés et verts (la liste du téléphone, les gestes, la porte). Le contrôle « aucune phrase » exempte aussi le titre
  d'article du tableau (`.n-tt-article-titre`), comme celui de la liste (`.vfp-titre`).
- `scripts/bancs/app-tableaux.cjs` (Annonces, Notifications, 1512 / 390) vert ; build vert ; audits traduction, icônes, tdz,
  variables, quoi-de-neuf, favoris-depuis-vrm verts.
- Captures avant / après : dossier de la session (scratchpad `tableaux/`).

## Ce qui reste (lots suivants)
- Articles, menu d'actions « comme Vintex » (Modifier, Dupliquer, Supprimer, Sauvegarder) : les dialogues sont aux branches
  `claude/modifier-annonce-vintex` et `claude/republier-vintex` ; brancher leurs entrées dans `actions` d'AnnoncesEgalite
  (`ACTIONS_EGALITE`) quand elles seront fusionnées — le tableau n'a rien à changer (une entrée = `{ cle, libelle, pour, juger }`).
- Notifications (cloche) : le centre est déjà un tableau ; « Répondre aux notifications » n'a de sens que pour les favoris
  (Messages → Favoris, fait ici).
- Barre latérale fine par défaut : la barre réductible existe (`vrm_laterale_reduite`) ; la passer réduite par défaut touche
  ~30 bancs qui mesurent 240 px — à décider avec Julien.
- Messages en deux volets : existe ; l'état vide « Choisis une conversation » à vérifier sur la vraie app.
