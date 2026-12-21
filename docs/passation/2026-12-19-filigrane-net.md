# 19 déc. 2026 — Republier à la main : photos nettes, une seule fois (`claude/filigrane-net-19dec`, ext. 5.715.0)

Julien, avec 3 photos d'une annonce republiée par VRM (600 × 800) et 3 captures de « Republier à la main » (20 photos,
« Filigrane vérifié ») : « Regarde le filigrane c'est pas ouf et c'est flou », puis « c'est surtout la qualité de la photo
qui est vraiment dégueulasse », « quand je télécharge depuis VRM, c'est une qualité de merde », « pourquoi j'ai
l'impression que ça met un numéro sur la paire ? », « ça enregistre plusieurs fois les photos, je t'ai déjà dit ».

## 1. Ce qui est dessiné sur une photo : RIEN de visible

- Le « filigrane » de VRM est une marque **invisible** (étalement de spectre, `src/enAttente/filigraneCle.js`, version 2 :
  un motif de ±3,2 niveaux de gris, modulé par le grain, répété sur toute l'image ; il porte un identifiant opaque tiré de
  SA clé, jamais le N°). Aucun texte, aucun N°, aucun badge n'est dessiné sur une photo par Republier, le Studio ou
  l'extension (`fillText` cherché partout : seulement le Stock 3D, les bordereaux, les visuels réseaux).
- La « petite marque grise ronde » au bord gauche des photos 2 et 3 est un **objet sur le sol** (une pièce ou un nœud du
  parquet, vu en perspective) : elle est dans la photo d'origine, à des places différentes selon l'angle.
- Le N° vit dans le TEXTE de l'annonce (Réglages → Numéros), pas sur la photo.

## 2. Pourquoi c'était flou, mesuré

**Vraie base, lecture seule (19 déc.)** :

| mesure | valeur |
|---|---|
| coffres (`coffre_*`) avec des photos | 975 lignes, 17 091 adresses |
| coffres où le MÊME fichier est là deux fois (pleine taille `/tc/` + réduite `/t/…/f800/`) | **103** (478 photos en trop) |
| fiches lues sur la page (`vinted_item_details`) en f800 | 2 824 sur 2 836 (99,6 %) |
| coffres mêlant pleine taille et f800 | 315 |

La cause : `coffreRecord` / `archiverLot` (extension) et `photosDeLAnnonce` (app) jugeaient un doublon sur l'**adresse**.
Vinted sert le même fichier sous deux adresses signées (pleine taille et f800) : la fiche lue sur la page ajoutait sa
copie f800 à côté de la pleine taille, à chaque passage. Résultat pour l'article de Julien : 16 photos + 4 copies f800 des
4 premières = 20 (captures : 17-20 = 1-4). « Republier à la main » les préparait toutes ⇒ la même photo enregistrée
deux fois dans Photos, et les copies f800 (600 × 800) étaient celles qu'il voyait floues (ses 3 photos : 600 × 800).

**Chaîne simulée sur une photo inventée** (1 200 × 1 600, sol à lames, objet noir, broderie fine, petit lettrage ;
scripts de mesure hors dépôt) — référence : la photo réduite à 600 × 800 sans compression :

| étape | taille | octets | PSNR | SSIM | marque lue |
|---|---|---|---|---|---|
| annonce d'origine servie par Vinted (f800) | 600 × 800 | — | 42,5 dB | 0,978 | — |
| AVANT · source f800 · marquée · **téléchargée** | **600 × 800** | 83 545 | 39,7 | 0,960 | oui |
| AVANT · … republiée, servie par Vinted | 600 × 800 | — | 39,7 | 0,959 | oui |
| APRÈS · source pleine taille · marquée · **téléchargée** | **1 200 × 1 600** | 488 514 | 41,0 | 0,968 | oui |
| APRÈS · … republiée, servie par Vinted | 600 × 800 | — | 38,8 | 0,950 | oui |
| sans marque (pour comparer), servie | 600 × 800 | — | 42,5 | 0,978 | — |

Lecture : ce qu'il TÉLÉCHARGE était quatre fois moins de pixels que la pleine taille (c'est ce qu'il voit sur son
téléphone). Une fois chez Vinted, tout redevient 600 × 800 : le reste de l'écart vient de la marque (≈ 3 dB, un léger
moutonnement sur les grands aplats sombres ; à peine visible sur une vraie chaussure texturée). La géométrie (Lanczos) et
l'encodage (JPEG 0,95, une seule fois) ne coûtent presque rien.

## 3. Ce qui change

- **App, `photosDeLAnnonce`** (`src/republierGuide.js`) : une photo = un FICHIER (`clePhoto`, la règle de la
  visionneuse) ; pour chaque fichier, la plus grande adresse connue, toutes sources confondues (`largeurPhoto` :
  pleine taille > f800 > vignette) ; jamais une adresse fabriquée. Les coffres déjà doublés sont lus propres, sans
  rien réécrire.
- **App, préparation** (`usePhotosReglees`) : les mêmes OCTETS qu'une photo déjà vue de l'article ⇒ « En double »
  (pas enregistrée, dite sur sa miniature) — empreinte exacte, jamais une ressemblance. Rien à changer (ni réglage ni
  marque) ⇒ les octets de Vinted tels quels, aucune recompression.
- **App, galerie** : ce qui est déjà dans Photos est retenu par article (compte:id, réglage + marque, fichiers dans
  l'ordre ; `vrm_rgm_galerie`, ce navigateur, 30 articles). Rouverte, la feuille reprend au lot suivant (avant :
  refermée après le 1er lot de 10, elle repartait de la photo 1). Toutes déjà enregistrées ⇒ « Enregistrer à nouveau »
  demande un 2e toucher (« Encore une fois ? Touche ») — pas de fenêtre : le partage d'iOS doit partir DANS le toucher.
- **Extension 5.715.0** : le coffre n'ajoute plus un fichier déjà là ; une adresse plus grande du même fichier remplace
  l'autre à sa place ; un coffre qui ne change que par ses doublons n'est pas réécrit (aucun nettoyage tout seul).
- **Le filigrane ne change pas** : sa force est la décision de Julien du 15 déc. (« la reconnaissance passe d'abord » :
  à 2,6 ou moins, la vignette de 300 px ne se lit plus). La lecture des anciennes photos est intacte. S'il veut moins
  de moutonnement, c'est un arbitrage reconnaissance ⇄ netteté à lui faire choisir.

## 4. Les doublons déjà dans ses données

L'app les lit propres (rien à faire pour lui). Un nettoyage du coffre ne se fait que sur SON accord — la mesure
(lecture seule, anonyme) :

```sql
with p as (select a.id, lower(regexp_replace(regexp_replace(split_part(e.v,'?',1),'/f800/','/'),'^https://[^/]+/(t|tc)/','')) f
  from app_data a, jsonb_array_elements_text(a.data->'photos') e(v)
  where a.id like 'coffre_%' and jsonb_typeof(a.data->'photos')='array')
select count(*) filter (where n > nf) lignes, sum(n - nf) en_trop
from (select id, count(*) n, count(distinct f) nf from p group by id) g;
```

Le nettoyage proposé (PAS appliqué) : pour chaque ligne, garder dans l'ordre la première adresse de chaque fichier,
remplacée par sa pleine taille si elle existe — sauvegarde de la colonne `photos` d'abord.

## 5. Les preuves

- `node scripts/audit-photos-une-fois.cjs` : 15 contrôles verts (A : la règle de l'app exécutée, 7 ouvertures,
  6 ouvertures/enregistrements de la galerie ; B : le VRAI archivage de `background.js` dans un vm, 6 passages ;
  C : 6 mutations, chacune rougit). Sur le code d'avant (`git archive origin/main`, `--src-guide`, `--src-fond`) :
  **8 rouges** — 20 photos pour 16 fichiers (son cas exact), 36 adresses au coffre pour 6 fichiers.
- `node scripts/audit-republier-guide.cjs` vert (la règle d'avant reste tenue).
- Captures (hors dépôt, scratchpad de la session) : `comparaison_telechargement.png` (avant f800 / après pleine taille),
  `comparaison_avant.png` (source, f800, servie avant/après).

Geste de Julien : installer la 5.715.0.
