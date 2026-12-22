# 22 déc. 2026 · Accueil : film de 30 s, tarifs corrigés, VRM sur l'écran d'accueil de l'iPhone, gestes à une main

Branche `claude/accueil-iphone-22dec`, partie d'`origin/main` avec `claude/offres-finales-21dec` puis
`claude/landing-seo-21dec` fusionnées dedans (les trois offres, la page publique SEO). Rien n'est fusionné dans `main`.
Source des demandes : `docs/passation/2026-12-22-conversation-B-video.md` (§6 et §7), sur la branche `claude/passation-22dec`.

## 1. Le film de 30 s (page d'accueil)

| quoi | où |
|---|---|
| Un téléphone DESSINÉ (HTML/CSS) : 0–10 s une vente arrive (notification « Vendu ! », la rangée « À envoyer »), 10–20 s le bordereau est capté et tamponné du N° 124 (« Prêt à imprimer »), 20–30 s le robot de l'app fait le tour de l'écran puis confettis et « Première vente du jour ! » | `src/accueil/FilmVente.jsx`, styles en fin de `src/accueil/accueil.css` (`.fl-*`) |
| Données INVENTÉES et dites (« Données d'exemple, rien de réel ») : Nike Air Max 90 · 42, 45 €, N° 124, aucun pseudo ; la photo est une image d'exemple déjà servie (`/exemple/`) | idem |
| Aucune vidéo ni service : une ligne de temps CSS de 30 s ; le robot est celui de l'app (`src/robot/dessin.js`) | idem |
| Rien ne bouge tout seul (Julien, 1er déc. : « les motion design, c'est nul », banc accueil `immobile`) : le film part sur SON toucher « Lire · 30 s », Pause, Reprendre, Revoir ; avant, l'affiche (scène 1 posée) | `data-film-etat` |
| « Réduire les animations » ⇒ trois planches fixes côte à côte, aucun bouton Lire | `data-film-planches` |
| Un morceau à part, demandé à l'approche de la section (rien avant de défiler) ; textes dans le morceau (`ajouterTextes`, 5 langues) | `src/Accueil.jsx` (`FILM_ACCUEIL`, `src/accueil-reglages.js`), `src/i18n/langues/*/accueilFilm.js` |

Éteindre : `FILM_ACCUEIL = false`. L'ancienne vidéo de 45 s (`VIDEO_ACCUEIL`) reste éteinte, pas touchée.

## 2. Page des tarifs (et accueil) : les défauts vus par Julien

| défaut | correction |
|---|---|
| logo écrasé en barre verticale près de « Se connecter » | déjà corrigé par `landing-seo` (`.vt-marque img` 28 × 28, `flex: none`) ; le banc le vérifie (carré, ≥ 24 px) |
| carte dans une carte (grand panneau noir arrondi) | sur les pages PUBLIQUES, `[data-offres-vtools].vt-offres` / `.av-offres` : ni fond, ni coins, ni marge intérieure ; le panneau reste dans l'écran des offres de l'app (`src/abonnement/choixForfait.css`) |
| « Essayer gratuitement » en pilule à contour | la touche neutre de /tarifs : aplat calme, coins de 12, sans contour ni verre (`src/design/studio-reste-public.css`) ; les boutons de l'accueil passent de la capsule (999 px) aux coins de 12 comme l'app (`src/accueil/accueil.css`, décision du 21 déc. « bouton-plein-12 ») |
| coches vertes | gris clair (`--vf-gris`) sur l'accueil et /tarifs ; le liseré de Tout VRM garde la couleur des offres (turquoise : Julien choisira, §7 de la vidéo) |
| prix | déjà justes après les deux fusions : Gratuit 0 €, Extension 10 €/mois ou 100 €/an, Tout VRM 20 €/mois ou 200 €/an (source `api/_lib/plan-offres.js`) ; aucune trace de 15 € (vérifié par le banc) |
| compteur des favoris du Gratuit « par semaine » | déjà corrigé par les offres finales : `periode: 'mois'` (`api/_lib/plan-regle.js`), « 3/10 ce mois-ci » |
| compteur coupé au téléphone | voir §6 (banc `plans-solo-pro`) |
| colis et bordereaux floutés dans l'offre Extension | déjà corrigé par la QA des offres (`fa6642d7f9`, D1–D4) : colis, bordereaux et codes NETS à 10 € ; rien à refaire |

## 3. VRM sur l'écran d'accueil de l'iPhone

- L'aide existante (2e ouverture, au bout de 20 s, une seule fois : `src/aideInstallation.js`) passe à **trois étapes
  numérotées** : 1. Safari (cochée « Tu es dans Safari ») · 2. Touche Partager · 3. Sur l'écran d'accueil.
- **Nouveau** : sur un iPhone dans un AUTRE navigateur (Chrome, Firefox, Edge, Orion), la même aide s'affiche
  (`iphone-autre`) ; l'étape 1 est à faire, « Copier le lien pour Safari » copie `https://vrm.center/` (l'adresse seule).
  Avant : rien ne s'affichait. iPad et ordinateur : toujours rien ; installée : rien.
- Manifeste et icônes vérifiés : chaque icône du manifeste existe à sa taille déclarée (48 → 512, maskable 192/512,
  raccourcis), apple-touch-icon 152/167/180 présents, chaque image de démarrage d'`index.html` existe. Rien à changer.
- Garde : `scripts/audit-app-installable.cjs` (étapes, Chrome sur iPhone), banc `scripts/bancs/app-installable.cjs`
  (A2 : 3 étapes ; A2b : Chrome sur iPhone et « Copier le lien »).

## 4. Gestes à une main au téléphone

- **La fiche d'un article (v4, téléphone)** : le geste du moment (le plein) et « ⋯ » (tous les gestes) étaient en HAUT à
  droite, derrière « ⋯ ». Ils descendent EN BAS, collés au-dessus de la barre de l'iPhone (`plein` de `PagePoussee`) :
  le plein prend la largeur, « ⋯ » à droite (pouce droit). En haut ne restent que le retour et « Partager ». Le plein n'est
  plus répété dans la feuille « ⋯ ». Mêmes fonctions, mêmes confirmations (`src/natif/ecrans/Fiche.jsx`, `src/natif/v4-annonces.css`).
- Les autres écrans portaient déjà leur plein en bas (`Page`, `n-page-plein` collé au-dessus des onglets) et les gestes
  globaux dans le disque « + » en bas : rien changé.
- **Glisser une rangée** : déjà là où c'est sûr — Ventes « À envoyer » ⇒ Imprimer (9 déc., validé) ; Annonces ⇒ montre
  Baisser / Republier / Plus (le toucher ouvre la feuille ou l'atelier, jamais une suppression directe). **Rien d'ajouté** :
  Julien a retiré le glisser d'Achats le 19 déc. soir (« les gestes de glissement, j'en veux pas »,
  `src/natif/ecrans/AchatsV3.jsx`) ; la proposition « glisser une ligne » de la conversation B n'est pas une décision de sa
  part. ⚠️ **Question pour Julien** : veut-il le glisser ailleurs (Achats « Retiré », Messages) ou rien de plus ?
  Jamais pour supprimer une annonce Vinted (§3).

## 4 bis. Les fonctions IA et OÙ elles marchent (demande de Julien, accueil + /tarifs)

- Un bloc sobre (`src/accueil/BlocIa.jsx`), sur l'accueil (section `#ia`, avant les offres) et sur /tarifs (avant le tableau) :
  « L'IA de Chrome, sans clé ni frais » ; l'annonce complète depuis les photos (titre, description, catégorie, marque, taille,
  état) ; les réponses aux acheteurs avec une négociation par paliers ; puis, avec l'icône ordinateur, **« Sur ordinateur, avec
  Chrome. Pas sur téléphone. »** ; et « Détourage et retouche des photos : partout, téléphone compris. »
- Dans les cartes : la ligne « IA : annonce et réponses (ordinateur, Chrome) » avec l'icône ordinateur, dans **Extension et
  Tout VRM**, pas Gratuit : `IA_DANS_OFFRE` (`src/abonnement/offresInclus.js`), copie de `droitsDuPlan(plan).automatismes`
  (`api/_lib/plan-regle.js` : Gratuit faux, Extension et Tout VRM vrais — les mêmes sur les branches des trains du 22 déc.).
  Tableau des offres : rangée « IA : annonce depuis les photos, réponses par paliers » (— / Ordinateur, Chrome / Ordinateur, Chrome).
- Textes `accueil.ia.*`, `offres.inclus.ia`, `offres.cmp.ia` dans les 5 langues (`src/i18n/langues/*-accueil.js`) ;
  `index.html` et `public/llms.txt` refabriqués (`node scripts/seo-pages-publiques.mjs`).
- Banc `site-public` P9 (accueil et /tarifs, 390 et 1512) : le bloc, la mention exacte et l'icône, les photos partout, la ligne
  IA dans les offres qui la comprennent selon la règle EXÉCUTÉE, la rangée du tableau.

## 5. Preuves (bancs sous `flock /tmp/claude-0/verrous/banc.lock`, builds sous `build.lock`)

| banc | ce build | code d'avant / mutation |
|---|---|---|
| `accueil-iphone` (nouveau ; film F1–F5, tarifs T1–T4) | 32 ✅ · 0 ❌ | `origin/main` : 20 ❌ ; `MUT=carte` 2 ❌, `capsule` 4 ❌, `immobile` (l'ancienne règle « aucun mouvement ») 8 ❌, `coches` (turquoise remis en ligne) voir le rapport |
| `site-public` (P9 ajouté : l'IA et où) | 62 ✅ puis P9 seul 28 ✅ | `origin/main` : P9 rouge |
| `app-installable` (A2 à 3 étapes, A2b Chrome sur iPhone) | 51 ✅ · 3 ❌ | code d'avant (banc copié dans l'arbre d'`origin/main`) : A2 et A2b rouges. Les 3 ❌ (S1 « serveur lent » 3,1 s, A1 « Mettre à jour » refermée) sont les MÊMES sur `origin/main` : pas de ce lot |
| `fiche-directe` | I4 « le plein et ⋯ visibles sans défiler, au-dessus de la barre » vert sur chaque appareil | ses autres rouges (I1, R11, Q4, F7/F8…) visent l'ancienne fiche du 19 nov., hors v4 : déjà là avant |
| `accueil` | « rien ne bouge » et « réduire les animations » verts | 21 rouges déjà là (banc resté sur Solo/Pro, CGV, captures d'avant le 21 déc.) ; celui de `DETOURAGE_POUR_TOUS` est levé par ce lot |
| `plans-solo-pro` | capture `quotas-gratuit-390` regardée : compteurs entiers | banc resté sur l'offre à 15 € (rouges anciens) |

Audits verts : traduction, quoi-de-neuf, app-installable, offres-finales, landing-seo, boutons, icônes, couleurs,
article-pas-paire, accueil-video, style-vintex, accueil-nouveaux, sans-concurrents, sans-vintex, photoroom-cle, ia-sans-cle,
vitrine-acces. `npm run build` vert.

## 6. Gestes de Julien

- Regarder le film sur vrm.center (une fois en ligne) ; s'il ne lui plaît pas : `FILM_ACCUEIL = false`.
- Répondre : glisser une rangée ailleurs, ou rien de plus (§4).
