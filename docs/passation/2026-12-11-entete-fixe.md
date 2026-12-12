# 11 déc. 2026 — Le bandeau du haut ne bouge pas (entete-fixe)

Branche `claude/entete-fixe-11dec`. Demande de Julien (iPhone), mot pour mot : « fais bien attention que par exemple en
haut le bandeau où il y a marqué "Annonces" en gros, à chaque fois où il y a le titre, ne bouge pas en même temps quand
on glisse vers le bas de l'écran ».

## 1. Ce qui bougeait, et pourquoi

Au téléphone, le bandeau (`header.n-barre-titre.n-v3-tete`, `TetePage v3` de `src/natif/Page.jsx`) est collé
(`position: sticky; top: 0`) DANS `<main class="vrm-main">`, le conteneur qui défile. Mesuré sous Chromium (banc
`entete-fixe`, vrais gestes du doigt) : pendant le défilement 0 → 600 → 2 000 px il ne bouge pas d'un pixel. Deux défauts
restaient :

1. **L'élastique d'iOS.** `<main>` portait `overscroll-behavior-y: contain` (style en ligne d'`App.jsx` et
   `natif.css`). `contain` n'empêche que l'ENCHAÎNEMENT vers la page : WebKit (iOS 16 et plus) garde le rebond de `<main>`
   lui-même, et pendant ce rebond tout le contenu de `<main>` — la barre collée comprise — descend avec le doigt quand on
   tire vers le bas en haut de page (le geste du tirer-pour-actualiser), puis remonte. C'est « le bandeau bouge en même
   temps quand on glisse vers le bas ». Même chose dans une page poussée (`.n-poussee`, la fiche d'un article) et dans le
   volet de liste à l'ordinateur (`data-n-volets="trois"`). Chromium ne reproduit pas cet élastique : le banc juge la
   règle (E5) — c'est dit plus bas.
2. **Le titre posé sous la barre.** Sur les pages à `titreDessous` (Paramètres et chacune de ses pages, E-mails, …), la
   barre ne porte que le rond de retour ; le grand titre est sur sa propre ligne, SOUS la barre, dans le flux : il partait
   avec la page (E7 rouge sur main).

Et au passage : aucun filet ne disait que du contenu était passé sous la barre (la carte coupée net sous le bandeau).

## 2. La correction (à la racine, pas écran par écran)

- `<main>` : `overscroll-behavior-y: none` (style en ligne d'`App.jsx` et `.n-coque[data-n-defile="ecran"] >
  .n-coque-ecran` de `natif.css`) ; `.n-poussee` et le volet `trois` : `overscroll-behavior: none`. Aucun rebond, aucun
  enchaînement : la barre ne peut plus suivre l'élastique. `html`/`body` étaient déjà à `none` et le document ne défile pas.
  Le tirer-pour-actualiser (`src/TirerActualiser.jsx`) n'en dépend pas : écouteurs tactiles passifs, cercle en position
  fixe — le cercle paraît sous la barre, rien ne descend.
- `TetePage v3` + `titreDessous` : la barre ET la ligne du titre sont UN bloc `div.n-v3-bloc[data-v3-bloc]` collé en
  haut (`v3.css`, téléphone seulement ; ailleurs `display: contents`, la mise en page ne change pas). La barre y est
  `position: relative` ; les sélecteurs `[data-v4-sous] + .n-v3-titre-ligne` (v4.css) restent vrais (frères dans le bloc).
- Le filet : `data-n-dessous` posé par `useTitreReduit` (Page.jsx) sur la barre quand le défileur a défilé ; v3.css
  dessine une ombre INTÉRIEURE d'un demi-pixel au bas de la barre (ou de la ligne du titre dans le bloc). Ni place ni
  taille ne changent (la barre est `contain: paint`, une ombre extérieure serait coupée), aucun fondu (v3 validée le
  8 déc. : « ne change jamais de forme au défilement »).
- Pas de petit titre qui se réduit : la v3 du téléphone n'en a pas (décision du 8 déc.), le titre reste tel quel.
- §7 tenu : aucun `-webkit-overflow-scrolling`, aucune règle `:has()` sur la racine, les feuilles restent en portail.

## 3. Le banc `scripts/bancs/entete-fixe.cjs`

Données inventées (`_base-volume`, 3 comptes, 120 annonces / 120 ventes / 80 achats ; `VOLUME=grand`), vrai `dist/`,
390 tactile et 1512, clair et sombre. Chaque écran monté (`tab===` : journee, annonces, ventes, achats, compta, dashboard,
garage, cat_bord, messages, emails, menu, settings et chaque catégorie, leboncoin, ebay_annonces, vinted_annonces,
extension, communaute, et la fiche d'un article touchée dans Annonces). Gestes RÉELS : `Input.dispatchTouchEvent`
(doigt posé, glissé par pas de 16 px, tenu, levé — `synthesizeScrollGesture` au doigt ne défile pas dans ce Chromium sans
écran), molette à 1512.

- E1 le rectangle du bandeau (haut, hauteur) remesuré à CHAQUE image de 0 à 2 000 px : écart ≤ 0,5 px ;
- E2 le contenu a vraiment défilé (un écran qui tient dans la hauteur est dit « sans objet », pas compté vert) ;
- E3 à 600 et 2 000 px, `elementFromPoint` sur cinq points de la bande rend le bandeau ;
- E4 pousser au-delà du bas, tirer vers le bas en haut : le bandeau ne bouge pas ;
- E5 l'élastique : `overscroll-behavior-y: none` sur le défileur et document sans défilement ;
- E6 collé à 0 (zone sûre comprise) sur un fond opaque (le `::before` de la barre compte) ;
- E7 le grand titre de l'écran est DANS le bandeau fixe.

`MUTATION=sticky` (bandeau rendu au flux) ou `MUTATION=rebond` (élastique rendu) rougissent. Résultats : §4.

## 4. Preuves

Mesuré dans ce conteneur (machine très chargée par d'autres sessions : quelques onglets tombés, relancés, jamais
comptés verts).

- **Avant (build de `main`, 390 clair, Paramètres et ses pages)** : 91 verts, **43 rouges** — E5 rouge sur les 24 écrans
  jugés (défileur `contain`), E7 rouge sur 16 : Statistiques, Stock, Messages, E-mails, Paramètres et ses 10 pages,
  Brancher VRM, Communauté (le titre partait avec la page). À 1512 : E5 rouge sur 18 écrans (volet `trois` en `contain`).
- **Après (build de la branche fusionnée, 390 clair ET sombre, toutes les pages de Paramètres)** : **303 verts, 0 rouge**.
  À 1512 : voir le rapport de la PR (E1–E5 verts ; les titres d'écran à l'ordinateur sont dans le contenu, rapportés).
- **Mutations** : `MUTATION=rebond` (élastique rendu à `<main>`) ⇒ E5 rouge (3/3 écrans) ; `MUTATION=sticky` (barre rendue
  au flux, posée dans une couche déclarée en premier : hors couche, un `!important` perd devant `@layer vrm-v3`) ⇒ E1, E3,
  E4 rouges (Aujourd'hui, Annonces ; Paramètres tient dans la hauteur).
- Bancs voisins sur le même build : `defilement-navigation` 33/0, `coque-ordi` 54/0, `bugs-iphone-10dec` vert.
  `studio-coque` : 12 rouges (le « + » introuvable) et `natif-coque` K2 — **les mêmes sur le build de `main`**, sans
  rapport (ni l'un ni l'autre n'est en CI). `onglets-v3` : 3 rouges à 1512 (un déplacement tardif d'Argent à 16 s et une
  Ma journée pas chargée, machine saturée) — l'ordinateur ne change que d'`overscroll-behavior` ici.
- Captures regardées (0 / 600 / 2 000 px) : Aujourd'hui, Annonces, Ventes, Achats, Argent, Paramètres, à 390 clair et
  sombre, et Ventes / Annonces à 1512 : barre en place, filet dès que le contenu passe dessous.

## 5. Ce qui n'est pas vérifié

- **Un vrai iPhone.** L'élastique de Safari ne se reproduit pas dans Chromium ; E5 juge la règle CSS qui le supprime
  (`overscroll-behavior` est pris en charge par Safari depuis iOS 16). Sous iOS 15 ou avant, le rebond resterait.
- Le moteur WebKit n'est pas installé dans ce conteneur (`NAVIGATEUR=webkit` tourne en CI seulement).

Geste de Julien : aucun (à regarder sur l'iPhone : tirer vers le bas en haut d'Annonces — le titre ne descend plus).
