# 22 déc. 2026 — Accessibilité WCAG 2.1 AA, troisième passe (lot `accessibilite-22dec`)

Consigne : auditer puis corriger chaque écran principal (Aujourd'hui, Stock, Ventes, Achats, Colis, Annonces, Messages, Argent,
Paramètres, feuilles et confirmations), 390 tactile et 1512, clair et sombre : contraste, cibles 44 px, clavier, focus, Échap,
pièges, noms, rôles, annonces, mouvement réduit, zoom 200 %, textes coupés. Suite de `2026-11-11`, `2026-11-17` et
`2026-12-12-accessibilite.md`. Base INVENTÉE du socle `scripts/bancs/_a11y.cjs`, aucune donnée réelle, aucune écriture.

## Mesuré d'abord (dist de `main` 102877e1)
RESULTATS_AVANT

## Ce qui change
- `src/design/accessibilite.css` : un **filet commun du mouvement réduit** (couche `vrm-mouvement`, posée en TÊTE de la liste
  des couches d'index.html : son `!important` a le dernier mot quelle que soit la spécificité — dans `vrm-v3`, la transition
  `!important` de la colonne de l'ordinateur (`v4-ordinateur.css`, sélecteur `html:root:root:root:root body nav…`) passait devant
  `*`, mesuré par R à 1512). Sous `prefers-reduced-motion: reduce` seulement, toute animation et toute
  transition CSS durent 0,01 ms et ne tournent qu'une fois (une roue reste dessinée, immobile ; `animationend` /
  `transitionend` arrivent toujours). Les composants gardaient déjà leur mouvement à la main : le filet tient pour celui qui
  l'oublierait. Rien ne change hors de ce réglage du système.
- `src/App.jsx` (`Toaster`) : la raison d'un bouton occupé (« Cette action est en cours… ») passe par `tr('a11y.enCours')`
  (fr, en, es, it, de dans `src/i18n/langues/*/accessibilite.js`).
- Rien de visible ne change en temps normal : pas de ligne « Quoi de neuf ».

## Preuves — `scripts/bancs/accessibilite.cjs` étendu
- **R** mouvement réduit : les 9 écrans (Ma journée, Ventes, Achats, Colis, Annonces, Argent, Paramètres, Stock, Messages),
  chacun ouvert par son lien, puis la fiche « Tout sur le N° » et un message de l'île : un échantillon toutes les 40 ms de
  `document.getAnimations()`, aucune animation ni transition de plus de 100 ms sur un élément visible.
  **R2** le filet : une feuille de style SANS garde (animation de 2 s sans fin, transition d'1 s) posée dans la page ne bouge
  pas plus de 100 ms. `BANC_MUTATION=mouvement` (une animation par l'API Web Animations, que le CSS ne touche pas) ⇒ R rouge.
- **T** le message de l'île (`vrm:toast`) est dans une zone `role="status"` / `aria-live` polie ET dans l'arbre
  d'accessibilité de Chrome. `BANC_MUTATION=annonce` ⇒ rouge.
- **E** (contraste mesuré sur les pixels, 44 px, noms, ordre et contour du Tab) couvre aussi **Stock** et **Messages**, et
  l'ordinateur **en sombre** (avant : 1512 clair seulement).
RESULTATS_APRES

## Laissé, avec la raison
LAISSE
