# 1er déc. 2026 — Importer ses annonces d'un autre outil (branche `claude/import-autre-outil-2`)

**Demande (1er déc.)** : importer un tableur (CSV/XLSX) d'un autre outil — annonces / stock (titre, prix,
taille, marque, N°, prix d'achat, date) — avec correspondance des colonnes, aperçu, doublons PAR IDENTITÉ
(N°, identifiant d'annonce, lien), jamais par titre ; rien écrit sans SON « Importer N lignes » ;
annulable ; jamais d'écrasement ; N° selon §5 (jamais réattribués, pas de trou).

## L'existant (11 nov., `2026-11-11-import-autre-outil.md`) — gardé
Paramètres → Importer (`src/importStock.js`, `src/composants/ImportStock.jsx`, branchement `outilsImport`
d'App.jsx) : CSV « ; »/« , » et vrai XLSX lus dans le navigateur, colonnes reconnues et réglables, aperçu
par tranches (2 000 lignes), conflit sur un N° déjà servi ou deux fois dans le fichier, coût posé
seulement sur un N° sans coût, N° relus au moment d'écrire, journal `vrm_imports` et « Annuler cet
import » (le pool ne rétrécit jamais), ventes passées datées au versement, propositions d'annonce sur
SON clic.

## Ce qui est ajouté
- **Colonnes** : Marque, Taille (pointure, size…), Identifiant d'annonce (6 caractères au moins ; « id »
  seul n'est PAS pris : c'est souvent le n° de ligne de l'autre outil), Lien de l'annonce.
- **Identité d'une annonce** (`identiteDuLien`, `identitesLigne`) : lien Vinted ⇒ `vinted:id`, Leboncoin
  ⇒ `lbc:id`, eBay ⇒ `ebay:id`, Vestiaire ⇒ `vestiaire:id`, autre site ⇒ l'adresse nettoyée ; identifiant
  seul ⇒ `id:…`. Une ligne qui partage une clé avec une annonce que VRM connaît (annonces Vinted lues,
  fiches numérotées, liens Leboncoin reliés, stock déjà importé — `identitesPrisesImport`) est « déjà
  là » ; deux lignes du fichier pour la même annonce ⇒ conflit. **Jamais le titre** : 3 lignes au même
  titre et deux liens différents ⇒ deux paires.
- **N° neufs** : le stock exige le N° OU la description. Une ligne sans N° reçoit, au clic « Importer »,
  un N° NEUF à la suite du plus haut N° numérique servi (`departNeuf` : pool, fiches, ventes, Leboncoin,
  Vestiaire, réservés, importés ; l'archive « B… » ignorée) — jamais un trou, jamais un N° servi. L'aperçu
  le dit (« N° neuf », « 2 avec un N° neuf ») ; après l'import, « N°58 à 59 : à noter sur tes articles ».
  Relus au moment d'écrire : un N° servi entre-temps ⇒ rien écrit (règle existante). Annuler les retire
  (le pool les garde : ils ne se redonnent jamais).
- Textes neufs par `tr()` (5 langues, `src/i18n/langues/*/importAutreOutil.js`). (Le reste de l'écran,
  du 11 nov., est encore en français dans le code : à migrer un jour.)

## Preuves
| contrôle | résultat |
|---|---|
| `node scripts/audit-import-autre-outil.cjs` | tout vert (section I neuve : en-têtes, liens des 4 sites, identifiant court refusé, déjà là / même annonce deux fois / même titre autre annonce, N° neufs 58,59 sans trou, sans départ ⇒ rien, annuler ; `departNeuf` d'App.jsx exécuté) |
| `--prouve` | 25/25 mutations rougissent (8 neuves : annonce déjà là importée, même annonce deux fois, identité par le titre, « id » seul, départ d'un trou, N° avec un trou, ligne sans N° qui part, lien Vinted lu comme adresse) |
| banc `scripts/bancs/import-autre-outil.cjs` | 160 verts, tout vert (390/1512, clair/sombre) : section « autre outil » (colonnes reconnues, déjà là / N° neuf / conflit / N° neuf, N°8 et 9 à la suite de 7, 2e passage « déjà là » par le lien) ; le guide rougissait sur main (feuilles « Quoi de neuf » et « Ton bilan » devant la carte) : réparé |

## ÉTAT À LA REPRISE
Fini. Geste de Julien : aucun.
