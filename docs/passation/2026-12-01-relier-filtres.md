# 1er déc. 2026 — « Relier achats et ventes » : Compte, Statut, Afficher, Filtres ; « Relié » en vert (lot `relier-filtres`)

## La demande (Julien, par le coordinateur, sur une capture de la feuille à l'ordinateur)
1. Des DEUX côtés : un filtre par **compte** (comptes d'achat à gauche ; comptes vendeurs, toutes plateformes, à droite) et
   par **statut** (achats : en route, au point relais, reçu, annulé… ; ventes et annonces : en ligne, en pause, masquée,
   brouillon, en attente, vendue, à envoyer, envoyée, annulée…), avec les statuts réellement présents et leurs compteurs.
2. À droite, **choisir ce qu'on voit** : « Annonces », « Ventes », « En attente de mise en ligne », à choix multiples, sans
   doublon avec les puces Toutes / En ligne / Vendues (remplacées).
3. **Ajouter les fiches « En attente »** (src/enAttente.js) comme cibles : un achat doit pouvoir se relier à un article pas
   encore publié, et le lien doit **suivre l'article** quand il est publié (par identité, jamais par titre).
4. **Couleur, état, prix, période, vendeur** : « Compte » et « Statut » visibles, le reste dans un bouton « Filtres » (badge
   du nombre actif) qui ouvre une feuille (portail, retour du téléphone = fermer).
5. **« Relié » en vert** : le bouton Relier d'un article déjà relié devient vert (jeton « fait »), avec une coche et
   « Relié » ; un toucher montre l'achat et permet de délier, confirmé. « Pas su » reste neutre.

## Mesuré en lecture seule (1er déc., projections scalaires, comptes de clés seulement)
- Annonces Vinted rangées (`harvest_*_listings`, 693 lignes) : clés `brand`, `size`, `status` (l'ÉTAT : « Très bon état »
  606, « Bon état » 64, « Satisfaisant » 11, « Neuf sans étiquette » 6, « Neuf avec étiquette » 4, vide 2), `price`,
  `is_draft`, `is_hidden`… — **aucune clé de couleur** (`color1`, `color_ids` : 0).
- Commandes (achats, ventes) : `status`, `date`, `transaction_user_status`, `price` — **ni couleur ni vendeur** dans la liste
  (le vendeur et l'état d'un achat viennent du détail de transaction lu, `detailsAchats`).
- ⇒ La couleur vient des MOTS DU TITRE (`extractColors`, déjà utilisée par l'app, 5 langues) : **COULEUR DEVINÉE**, permise
  pour filtrer (un filtre n'est pas un lien), marquée `devinee: true`, dite sous la section (« Couleur lue dans le titre »),
  et lue par AUCUN chemin de reliage (audit D2).

## Ce qui est livré
- **`src/relierFiltres.js`** (pur) : les statuts TRADUITS des règles existantes —
  achat : `etatChezMoi` / `chezMoiDe(a)` (contient `auPointRelais` = `isAtRelayStatus`, la fin prouvée des retraits
  `txFinis`, la règle d'arrivée) ; vente Vinted : `etapeVente` (`venteStage`) + `aExpedier` (« à envoyer » seulement si
  aExpedier ; « En cours » sans lui = à vérifier) ; annonce Vinted : `etatAnnonceVinted` + « à confirmer » (> 24 h,
  `<enligne-regle>`) = à vérifier, masquée reste masquée ; autres sites : l'`etat` de l'article ; fiche En attente : « en
  attente ». **« Pas su » = « À vérifier », une valeur à part.** Le moteur : facettes `type compte statut site marque taille
  couleur etat vendeur` + bornes prix / période ; `compterRelier` compte chaque facette sur la liste filtrée par TOUT LE
  RESTE (choisir une option de compteur n montre n lignes — même calcul) ; une ligne sans valeur lue sort quand une valeur
  est choisie ; sans prix / sans date : dites à part (« 3 sans prix lu »). Mémoire par appareil `vrm_relier_filtres_2`
  (l'ancien `vrm_relier_filtres` repris une fois), try/catch, choix abîmé nettoyé.
- **`src/RelierGlisser.jsx`** : rangée « Tous les comptes ▾ · Tous les statuts ▾ · Filtres (badge) · Effacer les filtres »
  des deux côtés (la forme des pastilles existantes, `<select>` natif posé dessus, compteur dans chaque option) ; à droite
  les puces « Annonces · Ventes · En attente » (plusieurs à la fois ; le dernier retiré ⇒ tout revient ; un type absent
  n'est pas proposé) ; la feuille « Filtres » (Plateforme, Marque, Taille, Couleur avec pastilles, État, Vendeur, Prix,
  Période ; « Voir N ») ; la ligne d'une cible dit son statut et son compte. Mémoïsé (recherche → choix → liste), aucune
  relecture en base ; 2 400 lignes : 9 ms (audit C4).
- **Fiches « En attente » reliables** (src/ecrans/Comptabilite.jsx `ciblesGlisser`, `relierGlisseAttente`) : fiche ouverte
  `origine: 'en-attente'`, N° pas encore porté par une annonce ni une vente, sans achat ; compte prévu (`f.compte`), sinon
  « Aucun compte encore ». Le lien se pose sur SA fiche (`vrm_fiches_neuves[id]`, `champsLien` : une saisie — fiche ou N° —
  n'est jamais écrasée), geste annulable. **Suivi par identité** : l'annonce reconnue (`enAttente.fiche`) en héritait déjà
  (`heritageAvant`, 30 nov.) ; **ajouté** : la VENTE reconnue par identité (`<en-attente-vente>`) en hérite aussi, et
  `liensAvecFiches` ne compte plus le lien d'une fiche héritée par une vente (compté une fois). « Relier achats et ventes »
  compte désormais les liens des fiches En attente (un achat relié à une fiche n'est plus « libre »).
- **« Relié » en vert** (`src/natif/BoutonRelie.jsx`, `src/natif/relie.css` : `--n-vert`, `--n-vert-fond`,
  `--n-vert-bord` ; clair 5,0:1, sombre 6,4:1 sur la carte) : cellule « Achat » des Ventes (tableau et rangée), fiche d'une
  vente (Ventes natif), rangées Annonces (`LigneAnnonce`), fiche de l'article (`Fiche.jsx`, visible même historique replié),
  « Avant de publier » (fiche d'annonce et fiche En attente), « Déjà reliés » de Relier. Rendu SEULEMENT sous la condition
  du lien de l'appelant (`a.relie === true`, `e.relie`, `buyFromId`). Toucher ⇒ `voirRelie` : l'achat montré (titre, prix,
  date, compte), « Délier » ⇒ « Délier cet achat ? » ⇒ geste annulable (la même écriture que la fiche : `patchDelier`,
  « Ce n'est pas lui »). Avant de publier / En attente : toucher ⇒ confirmation puis délier.
- Textes `rlf.*`, `relie.*` dans les 5 langues (`src/i18n/langues/*/relierFiltres.js`) ; ligne « Quoi de neuf ».

## Aucune règle de reliage changée
Toujours SON toucher puis « Oui » ; aucune proposition par la couleur devinée ; les achats « Libres » restent les seuls
achats CHEZ LUI (`seulementRecus`, décision du 20-21 nov.) — leur statut est donc « Reçu » ; le filtre Statut à gauche sert
surtout à « Déjà reliés » (toutes les étapes).

## Preuves
- `node scripts/audit-relier-filtres.cjs` : 40 ✅ ; `--prouve` : **18/18 mutations rouges** (pas su rangé reçu, vente « en
  cours » à envoyer, à confirmer en ligne, compteurs non croisés, facette inerte, prix inconnu qui passe, couleur non marquée,
  couleur importée dans la liaison, statut réécrit dans l'écran, vente sans aExpedier, fiche sans compte, fiche absente,
  vente sans héritage, liens des ventes ignorés, vert sur « pas su », vert toujours, autre jeton, mémoire qui lève). Rouge sur
  `origin/main` (le module n'existe pas).
- `node scripts/bancs/relier-filtres.cjs` : l'écran réel construit par esbuild, base INVENTÉE de 2 100 achats et 2 100
  cibles, 390 tactile et 1512, clair et sombre — 68 ✅ (compteur = liste pour compte, statut, type, couleur ; pas su à
  part ; En attente avec « Aucun compte encore » ; mémoire après rechargement ; Effacer ; « Relié » au vert du jeton, pas su
  neutre ; aucun débordement ; aucune erreur). Captures regardées.
- Portés sur la RÈGLE : `audit-relier-glisser` (fenêtres S1/S2 élargies : deux lignes de plus avant la boucle et le geste),
  `bancs/relier-achats.cjs` (Plateforme/Marque/Taille choisies dans la feuille), `bancs/ventes-lisibles.cjs` (« Relié »).

## ÉTAT À LA REPRISE
- Restent sans « Relié » vert (pas de bouton Relier quand l'article est relié, ou action de balayage) : l'action de
  balayage de la rangée de vente (`useAchatRange`, seulement pour une vente libre) et la barre d'actions d'Annonces.
- La pastille « Bleu » de la feuille reprend la teinte existante `TEINTES.bleu` (#16181D, presque noire : la règle « aucun
  bleu vif ») ; à revoir avec Julien s'il veut une teinte plus lisible.
- La couleur réelle n'existe dans aucune donnée rangée : si l'extension range un jour `color1`/`color_ids`, la brancher
  avant les mots du titre (lue, `devinee: false`).
