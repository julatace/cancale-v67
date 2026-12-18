# 18 déc. 2026 — Détourage sans clé : Photoroom retiré, tuto, choix, fond, banc des modèles

Branche `claude/sans-photoroom-18dec` · extension **5.690.0** · PR non mergée (Julien valide sur les captures).

## La décision

Julien (18 déc.) : « si ça demande encore une clé Photoroom, on enlève Photoroom ». Ça la demandait encore (carte
« Ta clé Photoroom » sur l'écran Vestiaire, route `/api/compte?mode=photoroom`, détourage serveur `/api/ai?mode=detourage`,
appel de l'extension avant de publier sur Vestiaire). **Tout est retiré** ; le détourage se fait dans le **Studio photo**,
dans le navigateur, sans clé, sans service payant, la photo ne sort jamais.

Ensuite (même jour) : un tuto clair quand il prend ses photos, son choix oui/non de détourer, son fond (couleur prête,
couleur libre, SA propre image), un détourage « parfait », vêtements, sacs de luxe, bijoux, accessoires compris.
**Le détourage local est proposé pour TOUS les sites** (remplace « Vestiaire seul » du 17 oct.).

## Ce qui est retiré (code seulement — rien n'est effacé en base)

- `api/_lib/detourage.js`, `api/_lib/photoroom-cle.js`, `src/photoroomCle.js` : supprimés. `estUneImage` déménage dans
  `api/_lib/image-octets.js` (eBay s'en sert).
- `api/ai.js` : répond **410 « retiré »** à tout (le rewrite `/api/detourage` reste, il tombe sur ce 410), aucune sortie réseau.
- `api/compte.js` : plus de mode `photoroom`, plus de `detourage` dans la config.
- La carte `ClePhotoroom` (écran Vestiaire), son état, ses textes (5 langues), « Photoroom » dans les abonnements de Compta.
- Les lignes `vrm_photoroom_cle` / `photoroom_cle` restent en base ; leurs **identifiants** restent dans les listes `SECRETS`
  de l'export RGPD et de la sauvegarde (pour ne jamais exporter une ancienne clé).
- Extension 5.690 : `detourerPhotos` ne fait plus AUCUNE requête ; une photo du Studio choisie détourée part détourée
  (`detoure:true`), les autres sont marquées `detourage:'studio'` et le bandeau Vestiaire dit « détoure-les dans le Studio
  photo de VRM (Annonces → Outils) ». « Attacher mes photos sans détourage » (son clic) reste.

## Ce qui est ajouté

- `src/studioDetourage.js` : le réglage `vrm_studio_detourage` (choix, fond couleur/image, ombre, tuto vu ; écrit par
  comparer-et-échanger, une lecture ratée n'écrit rien), les fonds prêts, les familles et leurs angles, et le RENDU :
  masque resserré (smoothstep 0,1–0,9), **bords sans halo** (la couleur de la frange reprise de l'article voisin, plus de
  liseré gris/beige de l'ancien fond), ombre douce de contact, fond couleur ou SON image « en couverture », JPEG.
- `src/StudioTuto.jsx` / `.css` : le tuto (fond uni, lumière du jour, cadrage, angles par famille, défauts), puis le choix
  Oui/Non, puis (si oui) le fond avec aperçu en direct. Un titre ≤ 8 mots par étape, le reste sous « Pourquoi ? »,
  « Passer », retour toujours possible. S'ouvre seul la 1re fois ; « Revoir le tuto » et « Changer » le rouvrent.
- `src/StudioPhoto.jsx` : la ligne « Détourage · fond … », « Détourer les N photos » (un toucher, toutes les photos de
  l'article, le même fond), « Garder les originales » / « Utiliser les détourées » (`detoureChoisi`, lu par l'extension).
  L'original n'est jamais remplacé.
- Gardes : `audit-photoroom-cle` (refait : plus de « photoroom » dans `src/` et `api/`, aucun service tiers de détourage,
  `api/ai.js` EXÉCUTÉ ⇒ 410 sans sortie ; rouge sur main, 3 mutations rouges), `audit-detourage-ext` (refait : 17 contrôles
  sur le vrai `background.js`, zéro requête, choix du Studio respecté), banc `studio-photo` refait (tuto, choix, fond,
  détourage local sur SON fond, course pendant le chargement du modèle).

## Le banc des modèles (scratchpad de la session, rien dans le dépôt)

Photos : 40 photos réelles **CC0** (alexeygrigorev/clothing-dataset, « can be freely used for any purpose, including
commercial ») — chaussures, vêtements à plat, sur cintre, portés, gros plans ; plus 5 cas DIFFICILES inventés avec leur
vérité exacte (sac noir à chaîne sur fond sombre, sac blanc sur blanc, cuir brillant sur un lit, montre métal sur
parquet, collier or sur parquet). Prétraitements de rembg (MIT).

| modèle (licence) | taille | IoU moyen, cas difficiles | ce qu'on voit sur les photos réelles |
|---|---|---|---|
| U²-Netp (Apache 2.0) — servi aujourd'hui | 4,6 Mo | 0,796 | correct ; ratés visibles (une chaussure délavée, traînées), collier perdu (0,36) |
| Silueta | 44 Mo | 0,736 | perd le bracelet de la montre |
| U²-Net (Apache 2.0) | 176 Mo | 0,745 | idem |
| IS-Net general-use | 179 Mo | 0,903 | bords nets, fines anses gardées ; **rate un gros plan** (t-shirt plein cadre : garde l'imprimé seul) |
| IS-Net fp16 (même modèle, demi-précision) | 91 Mo | 0,903 | identique à IS-Net |
| IS-Net q8 (quantifié) | 46 Mo | 0,882 | **dégradé** (trous dans le sac, voiles) : à écarter |
| BiRefNet-lite (MIT, code et poids) | 224 Mo | **0,922** | le meilleur partout, gros plan compris ; **6,7 Go de mémoire** en calcul sur processeur |

Temps mesurés dans Chromium à 390 px (onnxruntime-web 1.22, WebAssembly, 1 fil, sans WebGPU ; machine partagée chargée,
ordre de grandeur) : **U²-Netp 1,3 à 1,4 s** par photo (tas JS 14 Mo) ; **IS-Net fp16 10 à 11 s** (tas JS 354 Mo,
session 0,5 s) ; IS-Net q8 9 à 10 s (310 Mo). Sur processeur (Python) : BiRefNet-lite 19 s et **6,7 Go de mémoire** ⇒ hors
de portée d'un téléphone. Estimation iPhone (A15 ou plus récent, Safari, WebAssembly sans fils) : U²-Netp ~1 à 2 s,
IS-Net fp16 ~8 à 15 s et ~0,4 à 0,6 Go (risque de rechargement de l'onglet sur les modèles à 4 Go de mémoire).

**Recommandation (une seule)** : garder **U²-Netp** comme socle (servi par VRM, 4,6 Mo, marche sur iPhone) avec l'affinage
des bords livré ici ; comme modèle PRÉCIS, **IS-Net general-use en fp16 (91 Mo)**, téléchargé une fois puis gardé en cache
(`caches`, clé `vrm-modeles-v1`), U²-Netp en secours — **pas intégré** dans cette PR :
1. 91 Mo ne vont pas dans un dépôt PUBLIC (chaque clone, limite GitHub 100 Mo par fichier) ni raisonnablement dans chaque
   déploiement Vercel ; les fichiers de release GitHub n'ont pas d'en-têtes CORS (le navigateur ne peut pas les lire) ;
   jsDelivr refuse les fichiers de plus de 20 Mo.
2. La licence des POIDS d'IS-Net n'est pas nette : le code du dépôt DIS est Apache 2.0, mais le jeu DIS5K qui l'a entraîné a
   ses propres conditions. À faire relire avant un usage commercial. BiRefNet-lite est MIT (poids compris) mais trop lourd
   pour un téléphone.
3. IS-Net rate les gros plans : il faut une garde (si le masque précis garde < 25 % de ce que garde U²-Netp, prendre celui
   d'U²-Netp) — à écrire avec le modèle.

Hébergement gratuit possible : Hugging Face (dépôt de modèle public, en-têtes CORS, gratuit) ; à ouvrir depuis un poste qui
y accède (le bac à sable de la session le bloque). Le code est prêt : `MODELES.precis` et `MODELE_PRECIS` dans
`src/studioPhoto.js`, la CSP devra autoriser l'hôte choisi.

## Ce que ça ouvre (tous les sites)

L'extension lit les photos du Studio par une seule porte (`vrm-studio:N°/i` → `octetsPhotoStudio` →
`photosStudioFicheDet`, dans `photosEnOctets`) : la version CHOISIE (détourée si `detoureChoisi` n'est pas `false`, sinon
l'originale) part sur chaque site qui publie une fiche « En attente » avec ses photos du Studio. Une annonce déjà en ligne
garde ses photos (rien n'est remplacé sans son geste).

## Geste de Julien

Installer l'extension **5.690.0**. Regarder les captures du tuto et du fond (390 sombre) avant de merger.
