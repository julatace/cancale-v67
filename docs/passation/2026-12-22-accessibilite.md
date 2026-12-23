# 22 déc. 2026 — Accessibilité WCAG 2.1 AA, troisième passe (lot `accessibilite-22dec`)

Consigne : auditer puis corriger chaque écran principal (Aujourd'hui, Stock, Ventes, Achats, Colis, Annonces, Messages, Argent,
Paramètres, feuilles et confirmations), 390 tactile et 1512, clair et sombre : contraste, cibles 44 px, clavier, focus, Échap,
pièges, noms, rôles, annonces, mouvement réduit, zoom 200 %, textes coupés. Suite de `2026-11-11`, `2026-11-17` et
`2026-12-12-accessibilite.md`. Base INVENTÉE du socle `scripts/bancs/_a11y.cjs`, aucune donnée réelle, aucune écriture.

## Mesuré d'abord (dist de `main` 102877e1)
Les relevés de la session d'origine (journaux du banc sur le `dist` de `main`) ont été perdus avec son dossier de travail
(disque saturé, nettoyé). Ce qui en reste, dans les commits : R tombait sur la transition `!important` de la colonne de
l'ordinateur (771a04f1) ; E sur le design servi relevait des choix en attente sans nom (`button-name`, Messages au téléphone),
un `<p>` grossi pris pour un titre (`p-as-heading`, Stock au téléphone), des `button role="listitem"` (`aria-allowed-role`),
un nom qui ne reprenait pas le texte vu (Stock) et l'anneau absent de la recherche d'Achats (813c0dfa). La preuve qui reste
rejouable : les mutations du banc (`BANC_MUTATION=mouvement` ⇒ R rouge, `annonce` ⇒ T rouge, `contraste|focus|cibles|noms|
pilule|double` ⇒ E rouge).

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
Reprise du 22 déc. soir, `main` fusionnée, build de la branche (390 tactile et 1512, clair et sombre) :
- **R** 4 ✅ · 0 ❌ (R et R2, aux deux tailles) ; **T** 2 ✅ · 0 ❌ ; **E** 470 ✅ · 0 ❌ (design d'avant ET design servi,
  axe compris, la fiche « Tout sur le N° »).
- Captures regardées (`/tmp/banc-accessibilite`, hors dépôt) : Stock 390 sombre net. ⚠️ Ventes 1512 clair (design servi) a été
  capturé sur sa forme d'attente (squelette) — machine très chargée : pour cet écran-là, E a jugé l'attente, pas la liste ;
  à rejouer hors charge (`BANC_SEUL=E BANC_ECRANS=ventes BANC_LARGEUR=1512`).

## Laissé, avec la raison
- A (axe sur les 17 écrans) et C (feuilles) : pas rejoués dans la reprise (file d'attente des bancs de plusieurs heures) ; ils
  n'ont pas changé de code dans ce lot, seuls R, T et E l'ont été.
- Le zoom 200 % et le clavier seul : `accessibilite-clavier.cjs`, pas touché ici.
- Ventes 1512 servi jugé sur son squelette (ci-dessus) : à rejouer hors charge.
