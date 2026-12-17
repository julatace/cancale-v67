# Traductions — correctifs de l'audit du 17 décembre

Le rapport : `docs/audits/2026-12-17-traductions.md` (branche `claude/audit-traductions-17dec`). Deux PR empilées :

1. `claude/traductions-17dec` : les formats.
   - `montant()` passe par `Intl`, et 427 dates et nombres sur `localeCourante()`.
   - Le titre « Achats ».
   - Garde : `audit-traduction-formats`.
2. `claude/traductions-17dec-ecrans` : les écrans et les gardes du texte rendu.
   - Écrans : Ma semaine, environ 25 sous-pages de Paramètres, Vestiaire, les sites, les sources d'achat, le calendrier des périodes.
   - Garde statique : `audit-traduction-restes`.
   - Banc : `traduction-rendue`.

## Mesure : textes français à l'écran

Banc `scripts/bancs/traduction-rendue.cjs`, sur une base inventée, en sombre. Le chiffre est la somme, écran par écran, des textes français distincts. À 390 px, le banc lit 69 écrans : les principaux, plus chaque sous-page de Paramètres lue dans la page. À 1512 px, il en lit 6.

| langue | origin/main 390 | après 390 | origin/main 1512 | après 1512 |
|---|---|---|---|---|
| en | 243 | 36 | 61 | 33 |
| es | 242 | 36 | 57 | 32 |
| it | 276 | 35 | 64 | 32 |
| de | 291 | 35 | 60 | 33 |

Les montants et les dates n'entrent pas dans ce compte : ils ne portent pas de mots. Ils sont jugés par `audit-traduction-formats`, qui exécute `montant()` dans les cinq langues.

## Ce qui reste en français, et où

- **Argent.** Le bilan du mois (`src/bilanMois.js`, la carte et le PDF), « Décembre » et « médiane sur 90 ventes reçues ». Les parties URSSAF et statistiques sont en cours dans un autre chantier. Le reste de l'écran Argent compte pour environ 30 des 33 textes relevés à 1512 px.
- « Pourquoi ? » sur deux écrans, « Tous les sites » dans un `aria-label` de Messages, « Ajouter une photo » dans Mon profil.
- Pas lus par le banc (pas de compte relié) : l'espace eBay (`Ebay.jsx`), les outils Leboncoin et Vestiaire. `audit-traduction-restes` plafonne leurs propriétés et leurs modules.

## Les règles posées

- Un module **partagé avec l'extension** (`src/etiquetteNumero.js`, copié dans `background.js` par `recopier-gardes-extension`) n'importe pas `src/i18n` : sinon le paquet de l'extension change et emporte le dictionnaire. Ses textes sont traduits au moment du rendu (`Reglages.jsx`, `placeNum`, `pourquoiNum`).
- **Démarrage FR ≤ 86 Ko.** Un module du démarrage qui garde son français dans le code utilise `trOu('cle', 'français')`, ou déclare son enveloppe (`// francais-differe: repli dit`).
  - En français, rien n'est lu dans le dictionnaire.
  - `_francais-differe.cjs` saute ces clés.
  - Mesuré : 85,4 Ko (85,1 Ko sur origin/main ; 88,5 Ko avant cette règle).
- Les audits qui copient des modules ailleurs posent la langue avec `scripts/_i18n-copie.cjs`.
- **Les plafonds ne font que baisser** : `scripts/traduction-rendue-plafonds.json` (par langue et par écran) et `scripts/traduction-restes-plafonds.json` (par fichier). Après un lot de traduction, relever :
  - `TRAD_RELEVER=1 node scripts/bancs/traduction-rendue.cjs` ;
  - `node scripts/audit-traduction-restes.cjs --relever`.
- **CI** : `traduction-rendue` tourne une langue par morceau (`@LANGUES=en`, …), réparti sur les trois parts.

## Captures

`docs/passation/captures-traductions-17dec/` : une capture avant et une après pour Ma semaine (en et it), Sécurité des données (en), SMS de colis (de), Vestiaire (en) et Achats à 1512 px (en). Plus Aujourd'hui en espagnol, après.
