# 2 déc. 2026 — Relier depuis un article en attente ; Relier côte à côte au téléphone ; Grille · Liste (lot `relier-attente`)

Branche `claude/relier-attente`, construite SUR `claude/relier-filtres` (PR #1618) puis `origin/main` : **se fusionne après #1618**.

## Les demandes (Julien, iPhone, 2 déc.)
1. Depuis « Article en attente » → « Relier à un achat », l'app ouvrait une petite feuille (« Tous tes achats pas reliés · 1977 »).
   « Je veux que ça ouvre le panneau où on peut tout relier, et avec le filtre on sélectionne les articles pas encore en ligne. »
2. Sur « Relier cet achat » (grille de photos) : « Ici je veux pouvoir mettre en liste et que tout soit mieux, je veux les deux
   colonnes côte à côte comme sur ordi. »

## Ce qui est livré
- **`src/relierAttente.js`** (pur) : `fichesPasEnLigne` = la règle de l'étagère (`fichesAPoster` de `src/etagereStatut.js` :
  fiches « En attente » et « Rangé à l'arrivée » ouvertes, N° porté par aucune annonce ni vente) moins les fiches déjà reliées
  à un achat — **aucune 2ᵉ règle** ; `choixOuverture('pas-en-ligne')` = `{ type: ['attente'] }` (le moteur des filtres de #1618) ;
  `demandeRelierFiche(f)` = `{ cible: 'ea:{id de SA fiche}', filtre, retour: 'annonces', rouvrirFiche }` (pas de cible si la
  fiche a déjà un achat).
- **Article en attente** (`src/enAttente/EnAttente.jsx`) : « Relier à un achat » ⇒ `ouvrirRelier(f)` : le dossier et la fiche
  se ferment (`vrm:ea-fermer`, aussi le dossier « seul » du « + »), Achats s'ouvre, l'écran « Relier achats et ventes » est
  demandé (`window.__vrmRelierCible`, `vrm:relier-ouvrir`, le chemin d'Annonces du 23-28 nov.). La petite feuille
  `RelierAchatFeuille` n'est plus montée ici (elle reste pour « Préparer » et la fiche d'une annonce).
- **Achats** (`src/ecrans/Comptabilite.jsx`) : la demande porte la cible ET le filtre jusqu'à l'écran (`filtreInitial`) ; les
  lignes « en attente » de Relier viennent de `fichesPasEnLigne` (avant : `estEnAttente` seul — les « Rangé à l'arrivée »
  manquaient) ; fermer Relier ramène sur Annonces et **rouvre la fiche** (`__vrmEaRouvrir`, 10 s, une fois).
- **L'écran** (`src/RelierGlisser.jsx`) : le filtre posé à l'ouverture (à droite, ce type seul) **n'est pas gardé** sur
  l'appareil tant qu'il ne touche à rien ; un type seul choisi porte « ✕ » (`data-rf-retirer`, « Retirer le filtre … ») et se
  retire d'un toucher ; le libellé du type devient **« Pas encore en ligne »** (5 langues). L'article est pré-choisi (bandeau
  « Article choisi · N°… ») ; relier reste SON toucher sur un achat puis « Oui ».
- **Téléphone : les deux listes côte à côte** (achats à gauche), chacune défile seule ; lignes compactes (photo 36 px, titre sur
  deux lignes, prix dessous, ≥ 44 px) ; le titre complet se lit dans le bandeau du choix ; la pastille du filtre posé passe en
  tête de sa rangée. Les onglets du 17 nov. (« une liste à la fois ») sont retirés (code et CSS).
- **« Relier cet achat »** (`src/natif/ecrans/LierArticleGrille.jsx`) : « Grille · Liste » (segment, 44 px), gardé sur CET
  appareil (`vrm_lier_vue`, try/catch, illisible ⇒ grille). La liste : les MÊMES cases en lignes (photo 44 px, titre, état ·
  compte, prix), même sélection, même « Relier ? Non · Oui ».

## Aucune règle d'identité changée
La cible d'ouverture ne fait que CHOISIR (aucun appel de `onRelier` hors de « Oui ») ; la clé est l'identifiant de la fiche,
jamais le N° seul ni le titre ; le lien se pose par `relierGlisseAttente` (#1618 : `champsLien`, une saisie jamais écrasée) et
l'annonce / la vente reconnue par identité en hérite.

## Preuves
- `node scripts/audit-relier-attente.cjs` : 24 ✅ ; `--prouve` : **11/11 mutations rouges** (fiche reliée gardée, 2ᵉ règle,
  filtre trop large, cible par N°, cible d'une fiche reliée, écran sans filtre, petite feuille, Achats sans filtre, relié à
  l'ouverture, onglets au téléphone, vue pas gardée). Rouge sur la base (23 ❌ : le module n'existe pas).
- `node scripts/bancs/relier-attente.cjs` : les écrans réels (esbuild), 50 fiches au MÊME titre, 390 tactile et 1512, clair et
  sombre — 74 ✅ (N°307 pré-choisi parmi 50, filtre posé = 50 lignes, « ✕ » visible, côte à côte, chaque liste défile seule,
  ≥ 44 px, rien avant SON toucher, la question nomme N°307, « Oui » relie celui-là une fois, « ✕ » ⇒ tout revient, filtre
  d'ouverture pas gardé ; Grille → Liste gardée après rechargement). Captures regardées.
- Portés sur la règle : `audit-relier-filtres` (E1 et sa mutation), `bancs/relier-filtres.cjs` (les deux rangées au téléphone,
  plus d'onglet à toucher), `bancs/en-attente.cjs` (« Relier à un achat » ⇒ la demande, rien écrit ; la fiche rouverte au retour).

## ÉTAT À LA REPRISE
- Les lignes d'achat au téléphone gardent deux lignes de faits (taille, date, compte) : `FaitsAchat` n'est pas coupé à une ligne.
- « Préparer » (dossier « À publier ») et la fiche d'une annonce ouvrent toujours la petite feuille « Relier à un achat » : ce ne
  sont pas des articles « pas encore en ligne » au sens de l'étagère.
