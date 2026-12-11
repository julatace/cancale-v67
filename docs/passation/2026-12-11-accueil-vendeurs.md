# 11 déc. 2026 — Accueillir de nouveaux vendeurs (branche `claude/accueil-vendeurs-11dec`)

Julien (11 déc.) : « fais tout ce que tu as dit » — trois améliorations pour ACCUEILLIR de nouveaux vendeurs :
1. un premier lancement guidé en 3 temps (que vends-tu, où → l'extension ou ce qui marche sans elle → une première
   donnée réelle ; fin : Ma journée avec UN geste), reprenable, jamais bloquant, **jamais relancé une fois écarté**,
   « où j'en suis » visible dans Réglages ;
2. un mode découverte sans compte, sur des données d'EXEMPLE, depuis la page publique, sortie « Créer mon compte » ;
3. l'import du stock depuis un tableur (CSV / copier-coller ; XLSX si déjà là), colonnes reliées, aperçu avant
   d'écrire, N° selon §5, annulable en bloc juste après, prix d'achat importé = une saisie.

Consigne : MESURER d'abord, compléter ce qui existe, ne rien doubler.

## L'état des lieux (mesuré sur `origin/main` 6a483c5251, 11 déc.)

### 1. Premier lancement : il EXISTE, presque entier
- `src/parcoursNouveau/` (« Bien démarrer », 15 nov. → 10 déc.) : écran plein, pages poussées, **4 étapes au plus**
  (`plateformes` « Tu vends où ? » avec Vinted, Leboncoin, eBay, Vestiaire À ÉGALITÉ · `extension` · `comptes` ·
  `etiquetage`), **eBay seul ⇒ 3** (aucune page d'extension), puis « Tout est prêt » → « Ouvrir VRM » → Ma journée.
  Chaque étape cochée sur PREUVE lue (jamais un toucher) ; position rangée (`vrm_parcours_nouveau`, synchronisée) :
  repris à son étape sur n'importe quel appareil ; « Passer » sur chaque étape (jamais bloquant).
  Navigateur d'ici reconnu (`installationIci` : boutique, zip, Orion, « ouvre VRM sur ton ordinateur »).
  Audit `audit-parcours-nouveau` ; bancs `parcours-nouveau`, `nouveau-vendeur-parcours` (10 déc. : 3 profils).
- La carte « Bien démarrer 3/3 » d'Aujourd'hui (`src/bienDemarrer/`, son « × » range pour de bon) et l'accompagnement.
- Réglages → Aide → « Bien démarrer » rouvre le sommaire.
- Les anciens chemins (`Bienvenue`, « Ma configuration », `ParcoursArrivee`, `GuideDemarrage`) restent pour les
  comptes d'avant ; un compte NEUF ne voit que le parcours (`parcoursNouveauAOuvrir`).

**Ce qui manquait** :
- « Plus tard » ne faisait que **mettre de côté 3 jours** : le parcours se rouvrait seul ensuite, et la carte
  « Continuer » restait sur Ma journée ⇒ contraire à « jamais relancé une fois écarté ».
- Réglages ne disait pas OÙ il en était (la ligne disait « Le parcours de 5 minutes », toujours).
- Rien ne disait, sur la page de l'extension, ce qui marche SANS elle (téléphone, Safari, pas encore installée).
- Aucune « première donnée » possible sans extension ni eBay : l'import d'un tableur n'était pas proposé.

### 2. Mode découverte : il EXISTE, accessible et v4
- `src/modeExemple.js` (6 nov., 13 nov.) : `/?exemple` installe, AVANT l'app, un stockage en mémoire, répond à la
  base et à `/api/` SUR PLACE, coupe l'extension et les notifications : **rien n'est écrit, rien ne sort**. Les données
  (`src/exempleDonnees.js`, chargées à la demande) sont inventées : 2 comptes Vinted, une boutique Leboncoin, des
  ventes Leboncoin et Vestiaire, colis, compta (§2.11 tenu : pas que Vinted).
- Bandeau permanent « Exemple » (`BandeauExemple`) ; entré SANS compte ⇒ « Créer mon compte » + « Me connecter ».
- Liens : page publique (`Accueil.jsx`, trois fois : héros, milieu, fin), Tarifs, Connexion, sommaire du parcours.
- C'est l'APP elle-même qui se rend (v4 d'office). Audit `audit-mode-exemple`, banc `mode-exemple` (0 requête vers
  la base, aucune trace après la sortie).
- L'« Espace démo » (`src/natif/EspaceDemo.jsx`, 5 déc.) est AUTRE chose : rejouer les animations, propriétaire seul.

**Ce qui change** : rien dans le code ; vérifié rendu et capturé (390 / 1512, clair et sombre).

### 3. Import du stock : il EXISTE, il manquait le copier-coller et l'annulation juste après
- Paramètres → Importer (`src/importStock.js`, `src/composants/ImportStock.jsx`, 11 nov. + 1er déc.) : CSV « ; » / « , »,
  **vrai .xlsx lu dans le navigateur sans librairie** (`src/importAchats.js`), colonnes reconnues et réglables (N°,
  description, marque, taille, prix d'achat, date, identifiant / lien d'annonce, **emplacement = le lieu**, notes),
  aperçu par tranches, **rien d'écrit avant « Importer N lignes »**, N° déjà servi ou deux fois ⇒ CONFLIT jamais écrit,
  N° relus au moment d'écrire, ligne sans N° ⇒ N° NEUF au-dessus du plus haut (jamais un trou, `cleNum`), pool
  append-only, coût posé seulement sur un N° sans coût, journal `vrm_imports` + « Annuler » (le pool garde les N°),
  proposition d'annonce (SON clic relie), jamais par le titre. Audit `audit-import-autre-outil` (+ `--prouve`), banc
  `import-autre-outil`.
- NB : la « PR #1861 relier les colonnes » citée dans la demande est **« Relier achats et ventes : deux colonnes »**
  (téléphone) — sans rapport avec l'import. La correspondance des colonnes de l'import existait déjà (11 nov.).

**Ce qui manquait** : coller depuis un tableur ; « Annuler » juste après l'import (il fallait descendre à « Tes
imports ») ; la règle des photos dite.

## Ce qui change

1. **Écarté = jamais relancé** (`parcoursNouveauAOuvrir`) : « Plus tard » range `plusTard` ; le parcours ne se
   rouvre plus seul, et la carte « Continuer » de Ma journée disparaît aussi (`CarteParcoursApp`). Le reprendre depuis
   Réglages le remet « en cours » (`positionApres('aller')` efface `plusTard`).
2. **Réglages → Bien démarrer dit où il en est** (`ouJenSuis`, `OuJenSuisParcours`) : « Pas commencé » · « À
   reprendre : L'extension » · « Mis de côté : Tes comptes » · « Terminé » (une sous-ligne d'ÉTAT, montrée au
   téléphone, jamais remplacée par la phrase courte).
3. **Page de l'extension : « Sans l'extension, déjà »** (tant qu'elle n'est pas là) : eBay (connexion officielle) et
   « Importer mon stock » (un tableur ou un copier-coller). **« Tout est prêt » : « Ta première donnée »** → Importer.
4. **Importer : « Coller depuis mon tableur »** (lu par la même lecture que le fichier, `lireCsv`, tabulations) → le
   même aperçu, rien d'écrit avant « Importer ». **Après l'import : « N lignes importées · Annuler »** (deux touchers :
   « Annuler » puis « Retirer les N lignes » — le même retrait que « Tes imports »). Aperçu du stock : « Photos : celles
   de l'annonce, une fois reliée. » (jamais devinées).
5. **Bug corrigé** (`ecritures`, `src/importStock.js`) : un fichier qui portait le N° 13 et une ligne sans N° avec un
   départ à 13 donnaient DEUX articles sous le N° 13 ; le N° neuf part désormais au-dessus de tout N° du fichier.
6. Écarté ⇒ plus de bulle de visite « Une question ? » derrière sur Ma journée (aides de la journée notées vues).
7. Textes par `tr()` en 5 langues (`demarrage.js`, `importAutreOutil.js`) ; Quoi de neuf `accueil-vendeurs`.

Rien n'est chargé au démarrage en plus : Réglages, le parcours et l'import sont des morceaux à la demande ; App.jsx ne
gagne qu'une ligne (la carte écartée).

## Preuves
| contrôle | résultat |
|---|---|
| `node scripts/audit-parcours-nouveau.cjs` | vert ; mutations neuves `ecarte-relance` (3 jours puis relancé) et `ecarte-relance-toujours` ⇒ ROUGE |
| `node scripts/audit-import-autre-outil.cjs` | vert ; section C neuve (collé à tabulations, colonnes reliées dont le lieu, N° 7 déjà servi ⇒ conflit jamais écrit, N° neuf 13 sans trou, une seule écriture dans « Importer », « Importer » ne part que de SON bouton, coller n'écrit rien, Annuler en deux touchers, prix importé jamais écrasé par le reçu) |
| `--prouve` | 4 mutations neuves rougissent : écrit dès l'aperçu, collé qui écrit, Importer lancé seul, Annuler en un toucher, reçu qui écrase un prix importé |
| `audit-mode-exemple` | vert (rien de l'exemple écrit ; existant) |
| avant le code (`git archive origin/main`) | audit import 3 rouges (dont `["13","13"]`), audit parcours 2 rouges |
| banc `nouveau-vendeur-parcours` partie A (neuve) | 390 clair/sombre, 1512 clair/sombre : verts (A3 relit le texte pendant l'entrée de la sous-page : corrigé dans le banc) |
| banc `import-autre-outil` | 200 OK, 0 KO |
| banc `exemple-accueil` (mode découverte, inchangé) | tout vert sauf « l'écran est rempli » à 390 (seuil de 400 caractères ; la capture montre l'écran rempli) — non lié au lot, pas vérifié sur `main` |

## Décisions pour Julien
- « Plus tard » écarte désormais pour de bon (plus de retour au bout de 3 jours). Si tu veux un rappel, il faudra le
  redemander.
- Photos à l'import : aucune n'est devinée ; elles viennent de l'annonce une fois reliée. Glisser des fichiers photo
  par article importé n'est PAS fait (il faudrait un rangement de photos par N° : à décider).
- L'import écrit en UNE écriture groupée (la sauvegarde habituelle, fusionnée avec le nuage) ; ce n'est pas un
  comparer-et-échanger littéral sur `data.rev`.
- Une colonne « prix de vente » n'est pas lue pour le stock : un tableur dit rarement si « Prix » est l'achat ou la
  vente (règle du 11 nov. : il choisit lui-même la colonne du prix d'achat).

## ÉTAT À LA REPRISE
- PR en brouillon. Geste de Julien : aucun.
