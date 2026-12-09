# 9 déc. 2026 — « Photo du colis », la preuve à l'emballage

Julien a validé : « Photo preuve à l'emballage ». Branche `claude/photo-preuve-colis`.

## Le besoin
Une ou deux photos de la paire dans son colis, prises au téléphone, rangées avec CETTE vente (par identité) et
datées. Si l'acheteur dit « pas conforme » ou « abîmée », la preuve est là ; l'assistant litige (autre agent,
`claude/litige-assistant`, `src/RetoursLitiges.jsx`) la montre par `photosPreuveDe(vente)`.

## Ce qui n'est PAS fait exprès (§3)
« Préparer mes colis », « Je dépose », la tournée et « Emballer » restent retirés. La photo n'est pas une étape :
un geste facultatif d'un toucher, jamais une carte de reproche, jamais bloquant (« Imprimer » ne dépend de rien).

## Ce qui existait et a été réutilisé
`src/photoCarton.js` (10 nov., lot AZ + M) : UNE photo du carton par vente, ligne `app_data`
`colis_photo_{site}_{identité}`, écrite avec `withOwner` (RLS 021 : privée au vendeur), compressée dans le navigateur
(JPEG 1280 px, ≤ 480 Ko), lue par id en projection scalaire, « Retirer » = vider la ligne. Les Litiges la lisaient déjà
(`photoCartonDe`, `aPhotoCarton`). Ses boutons ne vivaient plus que dans le scanner et « Préparer mes colis » (retiré) :
dans l'écran Ventes natif d'aujourd'hui, aucune ligne ne la proposait.

## Ce qui est livré
- `src/photoCarton.js` : `rang` (1 ou 2) sur `idPhotoCarton`, `ecrirePhotoCarton`, `photoCartonDe`, `aPhotoCarton`. La 1re
  photo garde SON id d'origine (compatibilité Litiges), la 2e a sa ligne `colis_photo2_{site}_{identité}` (préfixe à part,
  jamais confondu). + eBay (`eb`, le n° de commande).
- `src/preuveColis.js` (le module à moi, sans React) :
  - `photosPreuveDe(vente)` → `[{ src, at, rang }]` (la plus ancienne d'abord) · `[]` si les deux lectures ont répondu et
    qu'il n'y a rien · `null` si rien n'a pu être lu (« pas su » ≠ « aucune »). Une photo lue est rendue même si l'autre
    lecture échoue (`incomplet: true`, non énuméré).
  - `identitePreuve(vente)` accepte `{ site, tx }`, une vente Vinted brute (`transaction_id`), un colis de l'écran Colis,
    une rangée de Ventes (`preuve`). Vinted / Leboncoin : n° de transaction ; Vestiaire : id de la vente ; eBay : n° de
    commande. Jamais un titre, un N° ou une marque.
  - `ajouterPhotoPreuve` (première place libre lue en base ; 2 photos ⇒ « pleine » ; lecture ratée ⇒ « pas-su » et RIEN
    n'est écrit), `retirerPhotoPreuve`, `etatPreuve`, `ouvrirAppareilPhoto` (ouvert DANS le toucher, iOS l'exige).
- `src/PhotosPreuve.jsx` : `PhotosPreuve` (deux cases carrées, dessin v4 : rayon 16, 8 entre deux, la case vide garde sa
  place ; date sous chaque photo ; une photo ⇒ la visionneuse ; « Retirer ») et `gestePhotoPreuve` (le balayage de la ligne,
  bulle « Photo du colis rangée »).
- `src/ventes/modeleVentes.js` : `preuve: { site, tx }` sur `rangeeEnvoyer` et `rangeeRoute`, fourni par
  `Comptabilite.jsx` (Vinted : `transaction_id` de la vente ; autres sites : leur identité ; En route aussi, pour revoir).
- `src/natif/ecrans/Ventes.jsx` : balayage « Photo du colis » sur chaque ligne à expédier, et le groupe « Photo du colis »
  dans la fiche, juste sous les gestes (« Imprimer »), avec « Facultatif · preuve en cas de litige » replié.
- Textes : `src/i18n/langues/{fr,en,es,it,de}/photoPreuve.js` (`ppc.*`). Quoi de neuf : `photo-preuve-colis`.

## Design v4
`src/natif/v4.jsx` n'est PAS sur `main` (il vit sur `claude/design-v4`, non fusionnée) : impossible de l'importer sans
embarquer cette branche. Les cases recopient les mesures de son `PhotosQuatre` (carré, rayon 16, 8 entre deux, case vide
gardée) dans `src/styles-photo-carton.css` (fichier existant étendu), avec les jetons `--n-*`. Une fois v4 fusionnée, on
pourra remplacer la grille par `<PhotosQuatre>` sans rien changer d'autre.

## Base
Aucune migration : les lignes `app_data` sont déjà privées au propriétaire (RLS 021). Aucun compartiment Storage créé,
aucune écriture en production.

## Preuves
- `node scripts/audit-preuve-colis.cjs` (21 verts) : 50 ventes identiques ⇒ 50 lignes ; pas d'identité ⇒ rien ; ids ;
  dates ; `[]` / `null` / partiel ; « pleine » et « pas-su » n'écrivent rien ; Retirer ; le code (geste sur la ligne,
  fiche, Imprimer indépendant, pas d'étape remise, jamais `select=data`). `--mutation` : 4/4 mutations rouges (place libre
  devinée, « pas su » rendu `[]`, écriture malgré une lecture ratée, identité par le titre). Sur le code d'avant le module
  n'existe pas (rouge), d'où la preuve par mutation.
- Banc `scripts/bancs/photo-preuve.cjs` (390 clair/sombre, 1512 clair) : geste sur chaque ligne, aucune photo ni reproche
  sur les lignes, fiche à deux cases (1re datée, 2e « 2ᵉ photo »), Imprimer présent, cibles ≥ 44 px, toucher ⇒ appareil
  photo ⇒ UNE écriture `colis_photo2_v_{tx}` de CETTE vente ; balayage d'une autre vente ⇒ SA ligne.

## Geste de Julien
Aucun.
