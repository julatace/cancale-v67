# Où dans le stock, Copier, l'aide « Un ordinateur toujours allumé » — 20 déc. 2026

Branche `claude/remettre-stock-copier-20dec`. Julien a tranché les deux pertes ⏸ de `2026-12-17-bancs-repares.md` (§ « À trancher », 1 et 2) : on les remet.

## Ce qui change

1. **La place du Stock sur « À envoyer »**.
   - Téléphone : sur la ligne du transport de chaque rangée, après le transporteur, en gris (`.n-v4-place`, `--n-encre-2`), jamais coupée (le nom du transporteur cède avant elle). Aucune ligne de plus.
   - Ordinateur : la colonne « Stock » (« Où dans le stock » au survol et dans « Colonnes ») du tableau « À envoyer », repliée si aucune ligne montrée n'a de place.
   - Source unique : `textePlace(r.place)` de `src/natif/ecrans/Ventes.jsx` (exporté), la même que la fiche et le volet ; `data-vn-ou` = `meuble|rangée|colonne`.
2. **« Copier » au comptoir** (`src/natif/Guichet.jsx`, `BoutonCopier`, `copierCode`) : une `sb-touche` avec l'icône `copy`, 44 px partout, « Copié » 1,6 s ; presse-papiers du navigateur, sinon zone de texte cachée + `execCommand('copy')`. Textes existants `retraits.v.copier` / `copie` / `copierAria`.
3. **Paramètres → Aide → Obtenir de l'aide → « Un ordinateur toujours allumé »** : ses cinq étapes, mot pour mot (`src/aide/ordinateurAllume.js`, `src/aide/OrdinateurAllume.jsx`, textes `src/i18n/langues/*/ordinateurAllume.js`), lien `?tab=settings&reglage=ordinateur-allume`, icône `ordiAllume` (nouvelle : `ordi` est celle d'« À distance »).
4. Deux lignes « Quoi de neuf » (`stock-copier-ordi`, `aide-ordinateur-allume`), traduites.

## Preuves

- `scripts/bancs/ventes-verre.cjs` : les deux ⏸ redeviennent des contrôles (E rangée/colonne, A « Copier », A presse-papiers, A repli). Arbre de `main` f471cda835 : **18 rouges, 72 verts** ; après : **90 verts** (390 et 1512, clair et sombre).
- `scripts/bancs/remettre-stock-copier.cjs` (réglage « comme Julien », 390 et 1512 sombres) : S1 place sur la rangée, S2 colonne, C1 « Copier » (si la base a un code), H1 l'aide (cinq étapes exactes, aucun bouton, rien coupé, dans Paramètres → Aide). Rouge sur `main`, 7 verts après.
- `scripts/audit-aide-ordinateur-allume.cjs` (lancé par la CI avec tous les audits) : 10 échecs sur `main`, vert après, `--prouve` 9/9.
