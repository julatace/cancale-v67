# 12 déc. 2026 — Accessibilité WCAG 2.1 AA, suite (lot `accessibilite-12dec`)

Consigne : WCAG 2.1 AA sur toute l'app (390 tactile et 1512, clair et sombre) — noms des contrôles, rôles, ordre et
visibilité du focus, focus piégé dans les feuilles et rendu à la fermeture, Échap, gestes principaux au clavier, cibles 44 px,
mouvement réduit, annonces des résultats, langue de la page, zoom 200 %. Suite de `2026-11-11-accessibilite.md` et
`2026-11-17-accessibilite.md`. Base INVENTÉE du socle `scripts/bancs/_a11y.cjs`, aucune donnée réelle.

## Mesuré d'abord (sur `main`, 30b1a35c)
- `accessibilite` A (axe sur les 17 écrans, 390 et 1512, clair et sombre) : **0 ❌** ; C (feuilles) : 1 ❌ connu (« Nouvel achat »
  à 1512, voir plus bas) ; `accessibilite-clavier` (zoom 200 %, contour du focus, 17 écrans) : vert.
- `label-content-name-mismatch` (règle axe « expérimentale », hors des bancs) passée sur les 17 écrans, 390 et 1512 : **0**.
- Langue : `vrm_langue` = en / de ⇒ `<html lang="en">` / `"de"`, titre et h1 traduits (src/i18n/index.js `emettre`). OK.
- Mouvement réduit, écrans posés : aucune animation sans fin visible. OK.
- Un EXPLORATEUR (chaque bouton de la coque et des écrans ouvert au clavier, la fenêtre qui s'ouvre jugée) a trouvé :
  - 🔴 « Scanner » (Retrouver un colis, `src/ScannerRetrouver.jsx`) : 7 Tab sur 25 sortaient SOUS le voile ; Échap ⇒ focus sur
    `<body>` (1512 et 390).
  - 🟡 « État des actions » (panneau de la pastille, `src/App.jsx`) : le focus n'y entrait pas (ouvert depuis la colonne).
  - 🟡 Menus de la barre d'outils (`role="menu"`, ex. Annonces → « Ancienneté ») : ↓ ↑ ne bougeaient pas (le lecteur d'écran
    annonce un menu et invite aux flèches) ; et après un CHOIX, le focus tombait sur `<body>` (« À republier » change la vue).
  - 🟡 Une feuille modale ouverte (`aria-modal="true"`) : le message de l'île (« Envoyé », « Copié », une erreur) est dit par
    une zone `role="status"` posée HORS de la feuille — VoiceOver (WebKit) élague tout ce qui est hors d'une modale : jamais lu.

## Ce qui change
- `src/natif/modaleAccessible.js` (le crochet commun des fenêtres) : `refExterne` (la fenêtre garde sa ref), `onFermer` nul
  (la fenêtre garde SA touche Échap) ; le bouton d'ouverture retenu même s'il est retiré dans le rendu qui ouvre (dernier
  `focusin`) ; rendu au bouton, ou à son double redessiné (mêmes attributs `data-*`), réessayé 10 × 50 ms (l'écran dessous
  peut rester caché une image).
- `src/ScannerRetrouver.jsx` : ce crochet sur sa racine (piège de Tab, retour du focus) ; son Échap inchangé.
- `src/App.jsx` (« État des actions ») : le focus entre dans le panneau à l'ouverture, revient au bouton à la fermeture
  (pas si on a touché ailleurs).
- `src/natif/clavierMenus.js` (importé par `src/main.jsx`) : tout `role="menu"` se parcourt aux flèches (↓ ↑ en boucle, Début,
  Fin) ; un menu qui gère déjà ses flèches les annule et n'est pas touché.
- `src/natif/TableauTravail.jsx` (`Deroulant`) : fermé par un choix, le menu rend le focus à son bouton, sinon au même bouton
  de la nouvelle vue, sinon au titre de l'écran.
- `src/natif/annonce.js` + `src/natif/Ile.jsx` : une feuille modale ouverte ⇒ le message est dit DANS la feuille du dessus
  (zone `role="status"` cachée à l'œil, créée vide puis remplie) et la zone de l'île se tait (`aria-live="off"`, pas deux fois).
- `scripts/bancs/_a11y.cjs` : une conversation INVENTÉE (Messages au clavier).
- Rien de visible ne change (aucun texte, aucune couleur, aucune forme) : pas de ligne « Quoi de neuf ».

## Preuves — `scripts/bancs/accessibilite-contrat.cjs` (nouveau, en CI : G/H/I part 3, J part 1)
- **G** contrat des fenêtres au clavier (Nouveau, Scanner, État des actions, Une question ?, « ⋯ » de Ventes au téléphone) :
  nom, focus entré, 25 Tab dedans (modale), Échap ferme, focus rendu. **I** gestes au clavier seul (imprimer les bordereaux,
  ouvrir un article, republier par le filtre, ouvrir une conversation). **H** message dit dans la feuille. **J** mouvement réduit.
- Sur `main` (dist de 30b1a35c) : G 6 ❌ (Scanner 1512/390 : Tab sort 7/25 et focus à `<body>` ; État des actions : focus pas
  entré), H 4 ❌ (pas dans la feuille, zone de l'île pas tue), I 2 ❌ (republier : ↓ sans effet, focus à `<body>`).
- Après : G 41/41, H 10/10, I 16/16, J vert.
- Mutations (`BANC_MUTATION=` sur le dist corrigé) : `nom` 4 ❌, `piege` 3 ❌, `retour` 4 ❌, `annonce` 1 ❌ ; et le
  retour du focus de `Deroulant` retiré du code (seul) ⇒ I « republier » rouge sur le focus.
- Non-régression (dist corrigé) : `accessibilite` 1512 168/168, 390 171/171 ; `accessibilite-clavier` vert sauf Messages Z2 —
  la conversation inventée ajoutée au socle a fait compter « coupée » l'heure de la rangée (`.vg-fil-quand`, `position:absolute`,
  entière à l'écran, capture à 200 % regardée) : le banc suit maintenant le BLOC CONTENEUR (un parent statique en
  `overflow:hidden` ne coupe pas un enfant absolu) ; `BANC_MUTATION=coupe` reste rouge. Audits `audit-traduction`, `audit-tdz`,
  `audit-quoi-de-neuf`, `audit-studio`, `audit-icones`, `audit-article-pas-paire`, `audit-fonctions-api` verts.

## Laissé, avec la raison
- « État des actions » reste un panneau NON modal (`aria-modal` absent, Tab peut en sortir) : c'est un popover accroché à la
  pastille, pas une feuille ; son nom est en dur (« Ce que VRM peut faire depuis cette page ») — le lot « une seule vérité »
  touche ce panneau le même jour.
- Répondre à un message au clavier : sans extension connectée la réponse n'existe pas (`peutAgir`, lecture seule + « Ouvrir
  Vinted ») ; le banc mesure l'ouverture du fil et l'entrée du focus dans le fil, pas l'envoi.
- `accessibilite-feuilles` (hors CI) : « Republier » (390) et « Imprimante et bordereaux » ne s'ouvrent plus par leurs sélecteurs
  (rouges sur `main` aussi) ; `accessibilite` C « Nouvel achat s'ouvre » à 1512 : rouge sur `main` aussi.
- WebKit (VoiceOver) n'est pas installé ici : H juge la RÈGLE (le message dans une zone annoncée de la modale) ; l'arbre de
  Chrome, lui, contenait déjà le message (Chrome n'élague pas cette zone).
