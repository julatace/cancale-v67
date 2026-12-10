# 9 déc. 2026 — Le design v4 dans toute l'extension (5.591.0)

Demande : le design v4 « sobre et minimaliste » validé dans l'app (`src/natif/v4.jsx`, `v4.css`, jetons `--n-v3-*` de
`src/natif/v3.css`) appliqué à TOUTE l'extension `vinted-sync-extension/` — seulement le dessin : aucune fonction retirée,
aucun garde-fou touché, aucun texte changé.

## Inventaire des surfaces visibles

| surface | fichier | comment elle est habillée |
|---|---|---|
| rond VRM, petite carte, grand panneau (toutes les pages, Paramètres, File d'actions, connexion floutée `ouvrirPanneauConnexion`) | `vrm-badge.js` | feuille commune `vrm-ui.js` (`monter`) puis `CSS_COULEURS_APP` posée EN DERNIER |
| écran plein `avecActionPlein` (plein, réduit, vérification, fin) | `vrm-action.js` | `monter` + sa feuille (repli de couleurs) |
| barre de choix du dressing | `vrm-dressing.js` | `monter` + case cochée en ligne |
| fenêtre de l'icône (connexion, état, carte) | `popup.html` | ses jetons, recouverts par `.vu-racine` (vrm-ui.js) |
| page « autre outil » + bandeaux injectés | `tiers.html`, `tiers-parcours.js` | jetons propres, styles en ligne |
| frise « Publier aussi » | `vrm-depot-aussi.js` | styles en ligne |
| bandeau « apprendre un bouton », bordereau eBay | `vrm-appris.js`, `ebay-etiquette.js` | shadow root, styles en ligne |
| messages brefs / bandeaux Leboncoin, Vestiaire, eBay | `lbc.js`, `vc-depot.js`, `ebay.js` | `habiller` (CSS_PAGE de vrm-ui.js) ; bouton « photos sans détourage » de Vestiaire en ligne |
| parcours local | `content.js` | style en ligne |
| Orion | mêmes fichiers (zips `VRM-Orion*.zip`, `.xpi`) | — |

## Ce qui a changé

1. **Jetons** (`vrm-ui.js`, `APP_SOMBRE` / `APP_CLAIR`) : ceux de la v4 — page #0B0B0D, carte #17171A, surface 2 #202024,
   filet #26262B, encre #F5F5F7, gris #8E8E95, gris faible #5C5C63 ; LE plein blanc #F5F5F7, texte noir ; clair = inversé
   (page #F2F2F4, cartes blanches, encre #16181D). Toujours aucun vert ni orange dans le panneau (décision du 1er déc.),
   le rouge au seul doublon de N°. Sombre par défaut, comme avant.
2. **Formes** (fin de `CSS_COULEURS_APP`, donc dernière feuille de chaque racine) : plein blanc à rayon plein, plat, 54 de
   haut hors du grand panneau ; touches grises plates (surface 2) à rayon plein ; pilule/segment choisi blanc texte noir ;
   champs sur la carte sans contour ; en-tête sans barre ; latérale au fond, onglet choisi sur la carte ; listes rayon 22
   sans bordure ni ombre ; vignettes rayon 14 ; plaque N° plate sur la surface 2 (fini le métal) ; étiquettes d'état grises.
3. `vrm-action.js` : replis de couleur ardoise → v4. `popup.html` : marges 22, groupes rayon 22 sans bordure, plein et
   touches 54 à rayon plein. `tiers.html` / `tiers-parcours.js` : jetons et bandeaux v4. `vrm-depot-aussi.js` : frise
   sombre v4 (étape faite = pilule blanche). `vrm-appris.js`, `ebay-etiquette.js` : bandeau #17171A rayon 22, cadre
   blanc (plus d'orange). `vc-depot.js` : le bouton bleu #3D7BFF → plein blanc (style seul ; la capture VC n'est pas
   touchée). `content.js`, `vrm-dressing.js` : teal / vert sapin → v4.
4. Le texte du panneau reste ≤ 22 px (règle C4 d'`audit-couleur-panneau`, 5.427) : le « grand titre » du panneau est son
   titre 20–22/700, pas les 34 de l'app.

## Preuves

- `scripts/audit-extension-v4.cjs` (nouveau) : V1 jetons v4 (vrm-ui.js exécuté), V2 formes dans la feuille posée en
  dernier, V3 anciennes couleurs absentes des surfaces dessinées, V4 popup/tiers, V5 contraste ≥ 4,5:1 sombre et clair.
  Rouge sur l'arbre d'avant (20 rouges) ; `--prouve` : 9/9 mutations rougissent.
- `scripts/audit-couleurs-app.cjs` : la vérité est maintenant la v4 (`v3.css`), plus l'ardoise de `jetons.css` (rouge sur
  l'arbre d'avant).
- Banc `extension-surfaces` : 153 verts (contraste clair ET sombre, 44 px, écran plein).
- Captures avant/après (390 tactile et 1512, sombre) regardées : grand panneau (Accueil, Articles, Commandes, Messagerie,
  Favoris, Automatisations, Paramètres), écran plein, popup, petite carte (dossier scratch de la session, hors dépôt).

## Geste de Julien

Installer l'extension **5.591.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
