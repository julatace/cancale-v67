# 16 déc. 2026 — Republiée : « N° X reconnu », l'ancienne encore en ligne, et « relié par … » (ext. 5.667, `reconnurepub`)

## Ce que Julien a demandé
- « Pour les repu ça doit être bien fait et je veux que quand l'extension reconnaît un numéro elle dit qu'elle a reconnu et elle
  dit si tu as oublié de supprimer l'annonce originale. » — « ce n'est pas l'extension qui republie, c'est également dans
  l'application ».
- « Est-ce que quand on va sur les annonces on peut avoir le robot qui nous dit qu'il a relié l'annonce avec le numéro grâce à
  quoi, et après il nous dit de recharger quand même ? »

## Ce qui est livré
1. **« N° X reconnu » / « l'ancienne annonce est encore en ligne »** — `src/reconnu/ancienne.js` `<ancienne-regle>` (pur, recopié
   dans `background.js` par `recopier-gardes-extension.cjs`). L'ancienne n'est dite « en ligne » que PROUVÉE par la lecture
   complète de son compte (< 24 h) ; sinon rien (pas su). Le bouton OUVRE l'ancienne ; la suppression reste son clic (§3).
   Bulle avec « × » (44 px). Île « Reconnu par VRM » dans l'app.
2. **« N° 117 · relié par … »** — `src/reconnu/pourquoi.js` `<pourquoi-regle>` (pur, recopié dans l'extension).
   - La raison n'est JAMAIS re-devinée : la numérotation (`Comptabilite.jsx`, `<numerotation-passage>`) l'ÉCRIT sur la fiche de
     l'annonce (`relie: { par, at }`) là où elle pose le N° : marque ⇒ `filigrane`, reprise d'une republication ⇒ `reprise` (ou
     `filigrane` si le suivi a été relié par la marque), N° de la vente par l'identifiant de son annonce ⇒ `annonce`, par sa photo
     ⇒ `photo`, par la marque lue sur la photo de l'e-mail de vente ⇒ `email`, N° écrit dans l'annonce ⇒ `ecrit`, référence VRM ⇒
     `reference`, choix à la main ⇒ `toi`, N° neuf ⇒ `neuf`. Une fiche d'avant ce lot : le N° seul.
   - Conseil seulement s'il est vrai, une fois par annonce : lecture complète du compte de plus de 24 h (ou jamais), ou lien venu
     de l'e-mail SEUL sans lecture depuis ⇒ « Recharge la page pour confirmer » (robot, bouton « Recharger ») / « À confirmer :
     ouvre ton dressing Vinted » (app : recharger VRM ne confirmerait rien) ; extension en retard ⇒ « Mets l'extension à jour ».
     Lecture « pas sue » ⇒ aucun conseil.
   - Robot : `vrm-capte.js` `direRelie()` sur `/items/<id>` (suit la navigation de Vinted), demande `capteRelie` au fond
     (`pourquoiIci` : compte de l'onglet, annonce À LUI seulement, `main` illisible ⇒ rien, une fois par annonce dans
     `vrmPourquoiDits`, borné à 300). App : `src/reconnu/Pourquoi.jsx`, sous le titre de la fiche du N° (390 et 1512).

## Preuves
- `node scripts/audit-repub-reconnu.cjs` (38 verts ; 7/27 sur `main`) ; `--mutation=toutes` : 10/10.
- `scripts/bancs/repub-relie.cjs` (robot, 1512 / 390 Orion / 390 sombre : 46 verts ; 18/28 rouges avec l'extension de `main`).
- `scripts/bancs/fiche-relie.cjs` (fiche du N°, 1512 / 390 / 390 sombre : 18 verts ; rouge sur `main`).
- `scripts/bancs/repub-reconnu.cjs` 39, `repub-reconnu-ile.cjs` 27, `extension-robot` 60, `robot-relie` 37.
- `audit-identite` : borne de l'ordre « vente avant le neuf » portée à 10 000 caractères (la règle — l'ordre — est inchangée).

## Geste de Julien
Installer l'extension 5.667.0 (remplacer le dossier, ⟳ dans chaque Chrome ; Orion : `VRM-Orion-dossier.zip`).
