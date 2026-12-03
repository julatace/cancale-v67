# 2 décembre 2026 — budget de démarrage : de la marge sans relever le budget (`claude/budget-demarrage`)

## Le problème

Le contrôle `budget-vitesse` (CI, `scripts/bancs/budget-vitesse.cjs`) plafonne le JavaScript + CSS
téléchargés à l'ouverture : Ma journée « appareil neuf » 2 008 Ko, Ventes 1 966 Ko. `main` était
AU plafond (mesuré ici à la façon de la CI : Ma journée 2 009, Ventes 1 967 — rouge d'1 Ko), et
plusieurs PR en attente ajoutent chacune 2 à 7 Ko au démarrage : aucune ne pouvait passer. Le budget
ne devait PAS monter.

## Ce qui est parti du démarrage (aucun comportement changé)

Mesuré par une carte des sources du build (`sourcemap`, octets minifiés par instruction de tête) :
le morceau `App` (970 Ko compressés) et celui de `Comptabilite` (285 Ko) partent sur les deux écrans.

1. **Comptabilite : 16 fenêtres de plus en sections à la demande** (`scripts/_sections-differees.cjs`,
   le mécanisme du 27 nov., au BUILD seulement — le dépôt garde Comptabilite.jsx d'un seul tenant) :
   `bordResult`, `showLister`, `lotView`, `linkPickFor`, `tourneeOpen`, `showDisputes`, `renumOpen`,
   `inventOpen`, `repubMainOuvert`, `relierColis`, `relierDepuis`, `passportFor`, `showBrandCurves`,
   `noteEdit` (toutes ouvertes d'un geste, état initial `null`/`false`), la conversation ouverte hors de
   Messages (`curSub!=='messages'&&openConv`) et le fil de tous les sites (`curSub==='messages'&&filTous`).
   `rendreConversation` (et ce que seule elle lit) part avec elles. Aucune refusée par la règle.
   Le seul changement du dépôt : `{curSub!=='messages' && openConv && rendreConversation()}` — la MÊME
   valeur rendue (`rendreConversation` rendait `openConv` quand il est vide).
2. **`antiArnaque.js` reconnu sans effet** (`SANS_EFFET`, lu ligne à ligne : `UNE(re)` ne fait que rendre
   une fonction) : l'import nu gardé « pour ses effets » ne charge plus son morceau.
3. **Cinq panneaux de Paramètres sortis d'App.jsx** (`scripts/decouper-app.cjs --exporte`, nouvelle
   option : une racine que seul un écran à la demande rend ; l'export d'App donne la racine paresseuse) :
   Revenir en arrière, Importer, Corbeille, Vérifier l'installation, Mes plateformes →
   `src/ecrans/ReglagesPanneaux.jsx`. Paramètres les rend comme avant (un squelette le temps du morceau).
4. **La facture Factur-X** (`buildFacturXBytes` et ce que seule elle lit) → `src/ecrans/facturx.js`,
   appelée par `const buildFacturXBytes = async (inv, ent) => (await import('./ecrans/facturx.js'))…` :
   même nom, même promesse, ses trois appelants (impression, téléchargement) déjà `await`.
   `scripts/_source-app.cjs` retire cette ligne au recollage (comme les lignes `aLaDemande`).
5. **La loupe** : son rendu (355 lignes de JSX dans `AppCoeur`) sort TEL QUEL dans
   `function PanneauRecherche({ …23 valeurs d'AppCoeur… })` — aucune n'est réaffectée, aucune n'est
   déclarée après, aucun crochet dedans (vérifié à l'AST) — puis part dans `src/ecrans/PanneauRecherche.jsx`
   (`decouper-app --feuille`, avec `ToutSurLeNumero`, `stockPourRecherche` et sept imports qui ne servaient
   qu'à elle). Un garde-fou AUTOUR du morceau (son chargement raté tombe dans la feuille, jamais dans la
   coque), le sien reste dedans.

Hors ligne : rien ne change — le service worker range TOUS les morceaux du build (`hors-ligne-assets.json`).

## Mesures (budget-vitesse, à la façon de la CI : meilleur de 3, processeur ×1, Ko compressés)

| écran (appareil neuf) | budget | main | branche | gagné |
|---|---|---|---|---|
| Ma journée | 2 008 | 2 009 ❌ | 1 944 | −65 |
| Ventes | 1 966 | 1 967 ❌ | 1 904 | −63 |
| Annonces | 1 966 | 1 940 | 1 873 | −67 |
| Achats | 1 966 | 1 941 | 1 873 | −68 |
| Stock | 1 966 | 1 929 | 1 873 | −56 |
| Messages | 1 966 | 1 940 | 1 873 | −67 |
| Argent | 1 966 | 1 929 | 1 873 | −56 |
| E-mails | 1 966 | 1 940 | 1 873 | −67 |

(Ma journée et Ventes remesurés sur le build final, garde-fou de la loupe compris ; les autres écrans sur le build d’avant ce garde-fou, quelques octets.)
2ᵉ ouverture : 14 Ko partout, avant comme après. Lectures, octets lus, doublons : dans le budget, inchangés.
Le budget n'a PAS bougé (`scripts/budget-vitesse.json` intact).

## Preuves

- `audit-tdz`, `audit-variables` (chaque module importe ce qu'il lit), `audit-sections-differees` (50/50,
  ancre de mutation mise à jour), `audit-francais-differe`, `audit-revue-fin` (App recollé se lit d'un bloc),
  `audit-garde-ecrans` (nouvelle entrée « recherche (morceau) », rouge si le garde-fou autour du morceau
  part), audits de la loupe (`recherche-exacte` — ses 4 mutations rouges —, `parcours-recherche`,
  `loupe-vendre-plus` : ils lisent maintenant App.jsx RECOLLÉ), restauration, corbeille, import, facture.
- Le texte recollé (`_source-app`) d'App est identique à celui de `main`, ligne à ligne, hors imports
  et hors la ligne `openConv &&`.
- Bancs `revenir-en-arriere`, `recherche-universelle`, `parler-loupe`, `recherche-en-place`, `tournee`,
  `litiges-ecran`, `inventaire`, `facturx`, `import-depart`, `anti-arnaque`, `apparition-fluide` : mêmes
  verdicts que sur `main` (leurs rouges y sont déjà).
- Captures 390 tactile et 1512, clair et sombre, Ma journée, Ventes et la loupe ouverte, avant/après.

## Pour la suite

Le reste du démarrage est diffus (App.jsx : 1 Mo minifié, aucune autre racine exclusive de plus de
quelques Ko). La prochaine marge sérieuse : le CSS (374 Ko compressés, 220 feuilles importées par App
pour garder la cascade) — à ne toucher qu'avec `styles-identiques`.
