# 30 déc. 2026 — Ouverture plus légère : modules éclatés au build (lot `v18-allege`, branche `claude/v18-allege-30dec`)

Demande : remettre `scripts/bancs/budget-vitesse.cjs` au vert (JS+CSS compressés à la première ouverture) sur 7 écrans,
sans relever un plafond ni affaiblir le banc, par des découpes sûres et prouvées.

## Mesuré (banc budget-vitesse, appareil neuf, Ko compressés)

| écran | plafond | avant | après | reste |
|---|---|---|---|---|
| Ma journée | 2600 | 2727 | **2612** | +12 |
| Ventes | 2690 | 2776 | **2656** | vert |
| Annonces | 2680 | 2831 | **2720** | +40 |
| Achats | 2690 | 2861 | **2740** | +50 |
| Stock | 2130 | 2189 | **2058** | vert |
| Messages | 2550 | 2693 | **2585** | +35 |
| E-mails | 2050 | 2126 | **1958** | vert |
| Argent | 2300 | 2008 | 1861 | vert |

## Ce qui est fait

1. **Le français que seul Comptabilite lit part avec son morceau** (`scripts/_francais-differe.cjs` `baseCompta`,
   `vite.config.js` `\0vrm-fr-compta`) : 530 clés (≈ 9,5 Ko) sortent du français du démarrage ; le filet (`fr-reste`) les
   porte aussi. Garde : `audit-francais-differe` (17 mutations), `audit-dico-demarrage`.
2. **eBay (envoi hors UE, qualité, vendre en Europe)** : les textes vivent dans le dictionnaire de chaque langue
   (`src/i18n/langues/*/ebayInnov.js` dans chaque agrégateur) au lieu des cinq langues collées dans le morceau d'eBay.
3. **Modules éclatés au build** (`scripts/_pieces-eclatees.cjs`, greffon `piecesEclatees`) : 237 fichiers
   (`PiecesEcrans.jsx`, 138 modules du morceau App, `Comptabilite.jsx` APRÈS la découpe de ses sections, 97 modules du
   morceau Comptabilite). Le fichier livré devient un relais qui ré-exporte chaque groupe de déclarations (composante
   fortement connexe) depuis son module, même texte, même ordre : un écran ne télécharge plus que ce qu'il importe.
   Le dépôt ne change pas ; `vite dev` sert les fichiers tels quels ; `VRM_SANS_ECLATER=1` livre d'un seul tenant.
   Règles de sûreté (chacune a sa mutation dans `audit-pieces-eclatees --prouve`, 14/14) :
   - un import qui a un effet à l'évaluation (jugé sur TOUT son sous-graphe, rien tenu pour « déjà évalué »), et toute
     feuille de style, reste importé par le relais, à sa place : la cascade et l'ordre d'évaluation ne bougent pas ;
   - un `let`/`var` reste dans le module de chaque déclaration qui l'écrit ; une instruction de tête part avec tout ce
     qu'elle lit ; les modules à effet s'évaluent dans l'ordre du fichier (réunis sinon) ;
   - refusé (gardé d'un seul tenant, le build le dit) : un fichier dans une boucle d'imports statiques, `import.meta`
     autre que `.env`, un export par défaut sans nom, une déstructuration en tête, un import réécrit ;
   - `?copie-page` (pages publiques) lit la même pièce.

## Essayé et retiré

- **App.jsx éclaté** (9b176d75d7, annulé par d50c182fe6) : PIRE de 6 à 8 Ko sur chaque écran — les pièces libérées
  partent dans des morceaux que ces écrans chargent quand même, en plus petits fichiers (moins bien compressés).
- Une section Comptabilite de plus pour l'écran Colis (`curSub==='bordereaux'`, ≈ 100 Ko de source) : refusée par la
  découpe (le bloc réaffecte `colisSansCompte`, `ongletColisVu`, `nEnvoyesVu`, lus plus loin) — il faudrait réécrire
  Comptabilite.jsx.

## Ce qui reste (pourquoi quatre écrans sont encore au-dessus)

Sur les écrans de Comptabilite, deux morceaux font l'essentiel : **App (≈ 984 Ko)** et **Comptabilite (≈ 348 Ko)**, puis
App.css (325 Ko). Après la découpe, la pièce principale de Comptabilite (la fonction `Comptabilite` elle-même, ≈ 1,7 Mo de
source) et le corps d'App sont lus en entier au premier rendu : ce qui manque (12 à 50 Ko) ne se gagne qu'en coupant
DANS ces deux fonctions (le chantier de plusieurs jours déjà conclu dans `2026-12-28-vitesse-ouverture.md`).
