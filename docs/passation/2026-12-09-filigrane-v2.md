# 9 déc. 2026 — Filigrane v2 : la marque de SES photos, plus solide, et eBay reconnu par la marque

Demande de Julien : « améliore la mise en place du filigrane et la reconnaissance de l'article ».
Branche `claude/filigrane-v2`, extension **5.587.0** (capacité `marquev2`).

## 1. Ce qu'on a mesuré d'abord (vraie base, lecture seule, projections)

- Une clé de marque est posée (`main.vrm_cle_marque`, lue par `data->vrm_cle_marque->>cle`).
- **Aucune ligne `photo_marque_*`** : aucune marque n'a encore été lue sur un site. Pas de taux réel mesurable,
  ni de faux positif réel. Le banc sur images INVENTÉES remplace la mesure (aucune photo réelle dans le dépôt).

Le parcours de Julien (message du coordinateur) : il importe ses photos dans l'atelier, VRM les marque, il les
enregistre dans la galerie de l'iPhone (feuille de partage), puis les publie lui-même depuis les applis des sites.
La chaîne servie au banc : **JPEG 92 puis WebP 85** (l'iPhone : HEIC/JPEG, métadonnées retirées), puis la
transformation de chaque site.

## 2. Ce qui a changé dans la règle (`src/enAttente/filigraneCle.js`, bloc `<filigrane-cle-regle>`)

La règle reste UNE : l'extension en porte la copie refabriquée (`node scripts/audit-marque-cle-lue.cjs --recopie`).

- **Version 2** (`poserMarqueCle` pose la v2 par défaut) :
  - un mot de 64 éléments pseudo-aléatoires par identifiant, dérivé de la clé ;
  - un décodage au maximum de vraisemblance sur les 2^20 identifiants (8 tables de 256) ;
  - une confiance z mesurée contre le bruit des dimensions inutilisées.
- **Taille de case réelle tirée de la clé** (3,6 à 5,6 px normalisés), grille 14 à 19 : aucune période commune à
  deux vendeurs. La lecture rééchantillonne et cherche le décalage par le motif de synchronisation. Elle essaie les
  recadrages jusqu'à 12 % par pas de 1,5 %, puis les quarts de tour et le miroir.
- **Décision** :
  - il faut z ≥ 8 ET un écart ≥ 1,5 avec le second ;
  - **nouveau : le mot gagnant retiré, le reste est redécodé** ; si le reste passe lui aussi le seuil, la photo
    porte deux marques (deux photos mêlées, un montage), et la réponse est « pas su », jamais l'une des deux ;
  - une porte d'énergie évite le décodage sur une photo sans marque.
- **v1 toujours lue** : `lireMarqueCle` = v2, sinon v1 (`lireMarqueCleV1`). La version est portée par la famille
  de motifs dérivée de la clé (usage « v2 »).
- `accordMarques` (annonce de plusieurs photos) : deux lectures concordantes, ou une intègre sans contradiction ;
  en v2 s'ajoute la lecture combinée (somme des coefficients / √n, MÊME décision).
- La marque sert UNIQUEMENT à reconnaître SES photos (§3) : aucune variation visible, rien pour contourner une
  détection de doublon ou de compte.

### API de l'atelier

```js
poserMarque(image, { cle, id })  // image = { data: RGBA, width, height } → nouvelle image marquée (l'original intact) | null
lireMarque(image, { cle })       // → { identite: { id, version }, confiance } | null (« pas su »)
```

Bas niveau : `poserMarqueCle(rgba, w, h, { cle, id, version = 2 })`, `lireMarqueCle(rgba, w, h, cle)`.

## 3. La reconnaissance sur les 4 sites

- Vinted, Leboncoin et Vestiaire : inchangé (photos 1 à 3 lues dans le budget de LECTURE, compte de l'onglet).
- **eBay (nouveau)** :
  - `photosEbayMarques` lit les annonces déjà captées (`ebay_listings`, projection `data->items`) et l'image
    `i.ebayimg.com …/s-l1600` ;
  - **aucune requête à Vinted**, aucun cookie, budget de lecture `ebay:images` ;
  - le résultat est rangé dans `photo_marque_ebay`.
- App :
  - `marquesSitesDe` rend `ebay` (identifiants `^\d{6,15}$`) ;
  - `relierParMarques` pose `ebayMarque: { itemId, par: 'marque' }` sur LA fiche dont c'est la marque, jamais si
    une autre fiche tient déjà cet itemId ;
  - l'état du site eBay se lit par N° OU par itemId reconnu ;
  - libellé « Reconnu par la marque sur la photo ».

## 4. Les preuves

`scripts/bancs/filigrane-v2.cjs` (Chromium ; `--n=K`, `--mutation=seuil`). Résultat :
`docs/passation/2026-12-09-filigrane-v2.resultat.json`.

RESULTATS_BANC

- `audit-marque-cle-lue` :
  - EXÉCUTE `background.js` ;
  - K9 eBay (s-l1600, sans cookie, budget de lecture) ;
  - K10 photo v1 ;
  - 23 verts ; les 5 mutations le rougissent.
- `audit-identite` §23 : 50 paires identiques, eBay compris (50/50, absent ⇒ 0, double ⇒ 0).
- `audit-republier-main` C4/C4b :
  - deux images identiques 4242/4243 sont chacune lues juste ;
  - deux marques mêlées ⇒ « pas su ». Ce cas était lu « 4242 » avant le redécodage du reste : défaut trouvé et
    corrigé ici.
- `audit-coherence` (`marquev2` → `photosEbayMarques`, seuil 5.587.0), `audit-extension-zip`, `audit-quoi-de-neuf`,
  `audit-traduction`, `audit-actions-gardees`, `audit-attente-photos`, `audit-marque-lue` : verts.

## 5. Limites, dites

- **Filtre fort** (contraste/saturation appuyés) : 50 % sur le banc, avant comme après — non résolu.
- Taux réels inconnus : aucune marque lue dans la base à ce jour. À relire après qu'il aura publié des photos
  marquées en 5.587.0.
- Une photo sans marque coûte environ 1 s de lecture dans le worker (une fois par photo, jamais relue).

## 6. Geste de Julien

Installer l'extension **5.587.0** (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
