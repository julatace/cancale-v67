# 22 déc. — La catégorie proposée sur chaque site, jusqu'à la feuille (`claude/ia-categories-22dec`)

Julien (conversation B, vidéo du 22 déc.) : « c'est bien d'utiliser l'IA gratuite de Google, c'est elle qui doit aussi faire
toutes les catégories ». Question restée ouverte : « toutes les catégories et sous-catégories sont-elles enregistrées ? »

## Ce qui est livré

- **Règle** `src/publier/categoriePropose.js` (module pur) — pour Vinted, Leboncoin, Vestiaire, eBay, dans l'arbre RÉEL du site
  (`src/publier/arbres.js`, celui que l'extension ou la Taxonomy API a lu ; arbre pas lu ⇒ rien de proposé) :
  - **IA du navigateur** (Prompt API / Gemini Nano, `src/iaNavigateur.js`) : descente cran par cran, réponse contrainte
    (`responseConstraint`, enum = les enfants + « aucune »), revérifiée (libellé exact) puis `choixFeuille` (une FEUILLE de
    CET arbre). Photo jointe au 1er cran si l'entrée image existe ICI (`imageDisponible`). Hors liste, « aucune », panne,
    session refusée ⇒ les règles. Délai max 40 s.
  - **Règles** (sans IA : iPhone, Safari, Firefox, modèle absent) : mots du titre + description (pluriel, accents, synonymes
    sneakers/baskets, hoodie/sweat…) retrouvés dans le NOM de la feuille (×3) et de ses parents (×1) ; genre lu (homme, femme,
    kids…) départage ; au plus 3 candidates à ÉGALITÉ ; rien de lisible ⇒ rien.
  - **Marque, taille, état** (`proposerAttributsRegles`, `proposerAttributsIA`) dans les valeurs que CE site sert pour CETTE
    catégorie (formulaire Leboncoin, caractéristiques eBay) : deux tailles lues ⇒ rien ; état sans équivalent exact ⇒ rien ;
    texte libre seulement là où le site l'accepte ; SA valeur jamais réécrite.
- **Écran** `src/publier/PropositionCategorie.jsx` : « Proposé » (une rangée par candidate, « Valider ») ; le toucher passe par
  le geste existant (`choisirCat` de `FeuilleSite`, `choisirVinted` de l'atelier). Les crochets ne choisissent jamais.
  L'IA ne tourne que si `iaProposable()` (Chrome d'ordinateur, jamais un téléphone) ET `etatIA() === 'disponible'` (jamais un
  téléchargement lancé sans lui) ; elle attend 1,2 s qu'il ait fini de taper. « IA de Chrome » n'est écrit que sous « Pourquoi ? ».
  - Atelier (`src/atelier/Atelier.jsx`) : sous « Catégorie » de Vinted tant qu'elle est vide (l'arbre de Vinted est alors lu).
  - `FeuilleSite` (Leboncoin, Vestiaire, eBay ; atelier et « Vendre partout ») : la catégorie tant qu'aucune n'est choisie, puis
    marque/taille/état en UNE rangée.
- Aucune clé, aucun serveur IA, aucune migration, aucune écriture en base, extension inchangée.

## Preuves

- `scripts/audit-categorie-proposee.cjs` : 38 verts ; EXÉCUTE la règle (4 arbres de forme réelle, noms inventés ; faux modèle) ;
  rouge sur `origin/main` (module absent) ; `--mutation` : 10/10 rougissent (branche rendue, hors liste acceptée, candidates
  moins bonnes, genre ignoré, deux tailles, SA valeur réécrite, état deviné, choix IA non revérifié, modèle pas prêt lancé,
  proposée par-dessus SON choix).
- Banc `scripts/bancs/fiche-sites-arbres.cjs`, partie **P** (390 tactile / 1512, sombre / clair) : Vinted, Leboncoin (+ Pointure),
  Vestiaire proposés par les règles, rien posé avant le toucher, « Pourquoi ? » sans IA ici.

## Reste / à savoir

- **PR #2394 (publier-refonte, pas fusionnée)** a `src/publier/iaPublier.js` : la même descente pour VINTED seule (marque dans la
  liste de Vinted, attributs `vinted_champs_{id}`), branchée dans « En attente » et la série. Ce lot-ci est générique (4 sites) et
  branché sur l'atelier / `FeuilleSite` de `main`. À la fusion de #2394 : faire appeler `choisirUn`/`descendreArbre` d'ici par
  `iaPublier.js` (ou l'inverse) pour n'avoir qu'une descente.
- eBay : la proposition n'apparaît qu'une fois les catégories d'eBay chargées (SON toucher « Charger les catégories d'eBay »).
- La qualité de l'IA n'a pas été mesurée sur un vrai Chrome avec Gemini Nano (le Chromium du banc ne l'a pas) : à regarder sur
  l'ordinateur de Julien.
