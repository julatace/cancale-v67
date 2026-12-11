# 11 déc. 2026 — Le studio photo (branche `claude/studio-photo-11dec`)

Julien : « l'onglet où on prend les photos avec VRM : beaucoup mieux, plus qualitatif ; une vraie animation quand le
filigrane s'applique ; l'app et l'extension capables de reconnaître toutes les photos d'un article ; vraiment parfait ».
Puis, en quatre précisions : le studio ne fait QUE les photos ; « Enregistrer » pose le filigrane (animé) et range UN
dossier par article ; « Publier » part d'un dossier qu'il CHOISIT ; « VRM numérote » ou « Je numérote moi-même » ; le
parcours du N° se VOIT ; un article filigrané est reconnu à 100 %, **jamais de « doute »** ; sans filigrane ni identité ⇒
un article NEUF au N° suivant ; et (dernier message) lire le filigrane sur la **miniature des e-mails de Vinted**.

## 1. Mesures de la vraie base (lecture seule, scalaires seulement, rien copié)

| quoi | mesure |
|---|---|
| photos rangées dans les annonces | ~9 900 |
| dossiers créés par le studio portant un `marqueId` | 0 (le filigrane à clé n'a encore servi à aucun article réel) |
| lignes `photo_marque*` | 0 |
| photos lues par annonce par l'extension (avant 5.603) | 3 au plus — 65 % des photos sont AU-DELÀ de la 3e |
| e-mails Vinted (id `email%`) portant une miniature | 47 (8 nov. → 11 déc.), toutes `images1.vinted.net/t/…/150x210/….jpeg` |
| forme de la miniature | JPEG, boîte 150×210 (≤ 150×200 réels, 3–16 Ko, mesuré le 2 déc.) |
| `marqueEtat` de ces 47 e-mails | vide partout : jamais lue jusqu'ici |
| qualité JPEG réelle de la miniature | **pas su** : le CDN de Vinted (images1.vinted.net) est refusé par le proxy de cette session (403) |

Aucun pseudo, aucun contenu d'acheteur relevé. Aucune ligne écrite.

## 2. Ce qui change

**Studio (téléphone d'abord)** — `src/atelier/Studio.jsx` (nouveau), `Atelier.jsx`, `atelier-vente.css` :
- viseur plein écran (caméra du navigateur, `getUserMedia` dans `Studio.jsx` SEULEMENT), déclencheur rond, guides de
  cadrage par vue, compteur « 3/6 », vignettes, reprendre une vue (l'ancienne passe « En plus », jamais jetée), torche si
  l'appareil l'offre, N° en haut, vibration, ressorts ; caméra ARRÊTÉE quand l'écran se cache ou quand on sort ;
  la capture native (`capture="environment"`) reste pour qui refuse la caméra ; reprise si l'app se ferme (photos gardées) ;
- « Enregistrer N photos » ⇒ une feuille : **VRM numérote** (rien à remplir) ou **Je numérote** (N° déjà servi ⇒ refusé et
  dit), note facultative ; rien n'est créé avant SON « Enregistrer » ;
- **la gravure** : chaque photo filigranée s'affiche en grand, balayage de lumière (380 ms) puis le N° qui s'estampe
  (ressort, fini à 620 ms) ; « Passer » finit tout ; mouvement réduit ⇒ fondu de 220 ms seul ;
- l'image montrée pendant la gravure EST la photo filigranée écrite au dossier (octet pour octet) et sa marque se relit
  (preuve au banc, §4) ;
- le dossier enregistré montre le parcours du N° : d'où il vient (par VRM / par toi), N° posé, filigrane n/n ;
- « Publier » : la liste des dossiers enregistrés ; il en choisit un, PUIS il remplit la fiche ; « Une annonce déjà en
  ligne » reste à côté.

**Reconnaissance** — `src/atelier/reconnaissance.js`, la règle de la feuille de numérotation (Comptabilité) :
- registre par photo : identifiant, dossier, N°, empreinte des octets exacts, empreinte perceptuelle (aucune IA, aucune clé) ;
- **filigrane lu ⇒ CET article, à 100 %** : plus aucun état « doute / à trancher / c'est toi qui tranches » (retiré de
  l'interface et des règles) ; la 1re photo filigranée de l'annonce, dans SON ordre, décide ;
- **sans filigrane ET sans identité** ⇒ article NEUF, N° suivant donné par VRM (`prochainLibre`, depuis le plus haut,
  jamais un trou) ; il ne le change pas, sauf en « Je numérote » au départ ;
- gardes de CLAUDE.md inchangées : une identité prouvée garde SON N° (230 / B230 compris), un N° n'est jamais
  réattribué ; deux dossiers au même N° ⇒ rien n'est posé ; une photo sans marque n'est retrouvée dans un article que par
  ses octets ou son empreinte (seuil 16), jamais par ressemblance de titre.

**Filigrane** — `src/enAttente/filigraneCle.js` : la grille d'échelles du lecteur v2 passe de 9 pas de 1,5 % à **17 pas
de 0,75 %** (un recadrage tombé entre deux échelles, puis 800 px + WebP 75, se perdait). Faux positif borné à ~5,5e-11
par image (avant ~2,9e-11). Garde d'invisibilité de Julien (1er déc.) **inchangée** : PSNR ≥ 44 dB, SSIM ≥ 0,99,
amplitude 3,2. Recopié dans l'extension (`audit-marque-cle-lue.cjs --recopie`).

**Extension 5.603.0** (`marquetoutes`, fonction `marquePremiere`) : l'annonce est lue sur ses **20 photos** (le maximum de
Vinted) au lieu de 3, dans SON ordre ; la 1re photo filigranée décide dès que les photos d'avant elle sont lues ; aucune
marque sur toutes ⇒ l'annonce est notée `sans` (pour la règle « neuf »). Version montée partout, zips refaits.

## 3. La miniature des e-mails de Vinted — le chiffre honnête

Banc `scripts/bancs/studio-marque-100.cjs` (Chromium, 8 articles × 3 photos inventées, la vraie marque) :

| chaîne | lues |
|---|---|
| studio (1 200 px) puis JPEG q60/q75, 800 px q60/q75, WebP 70/80, recadrage 2–5 %, recadrage 5 % + 800 px + WebP 75 | **264/264 = 100 %**, 0 faux |
| sans filigrane (60) · autre clé (36) · 12 photos identiques de 4 dossiers | 0 faux · 12/12 justes |
| miniature 150 px JPEG q90 | 23/24 (95,8 %) |
| 150 px q80 | 20/24 (83,3 %) |
| 150 px q70 | 15/24 (62,5 %) |
| 150 px q60 | 9/24 (37,5 %) |
| 200 px q60 / q70 / q90 | 18/24 · 23/24 · 24/24 |
| 250 px q70 | 24/24 |
| **300 px q60 / q70 / q90** | **24/24 chacune** |

**100 % sur la miniature de 150 px n'est PAS atteignable sous la garde d'invisibilité (PSNR 44).** Essayé et mesuré
(scratchpad, non versionné) : une 2e couche grossière (cas de 9 à 15 px) lit MOINS bien à budget égal ; partager
l'énergie entre v2 et une couche grossière affaiblit les deux ; monter l'amplitude à 4,5 (PSNR 41,5) ou 6 (PSNR 39) ne
donne toujours pas 100 % à 150 px q60 ; un décodage par candidats ne gagne que ~0,4 z. **Taille minimale qui lit à 100 % :
300 px (q60 à q90)** ; 250 px à q70. Rien n'est affaibli : une miniature pas lue reste « pas su », jamais un faux, et ne
change aucun N° (la vraie photo de l'annonce, lue par l'extension, fait foi).

**Décision pour Julien** : accepter un filigrane plus visible (PSNR ~39–41, visible sur un fond uni en regardant de
près) pour gagner la miniature à haute qualité — même alors, 150 px q60 resterait sous 100 %. Recommandation : garder 44.

## 4. Preuves

- `scripts/audit-studio-reconnaissance.cjs` — R1–R9 ; `--prouve` : 9/9 mutations rougissent.
- `scripts/audit-identite.cjs` §19 (50 identiques : 50 neuves, 0 question), `audit-etagere-a-poster` A6.
- `scripts/audit-marque-cle-lue.cjs` K8 réécrit à la règle 5.603 (la 1re photo filigranée décide ; une 1re sans marque ⇒
  la 2e décide une fois lue ; aucune marque ⇒ rien).
- `scripts/bancs/studio-marque-100.cjs` — vert ; `--mutation=code` (identifiant ^1) ⇒ ROUGE.
- `scripts/bancs/atelier-studio.cjs` — rendu 390 tactile et 1512, clair et sombre, « je numérote », mouvement réduit ; la
  fausse caméra de Chromium ; gravure image par image (0 → 620 ms) ; image de la gravure = photo écrite = marque relue ;
  `--prouve` : gravure sur une image retouchée, création avant Enregistrer, caméra jamais arrêtée, mouvement réduit
  ignoré ⇒ chaque mutation rougit.
- Audits au nouveau parcours : `audit-atelier-paquets` (P8), `audit-rafale-plus` (J2), `coherence`, `extension-zip`,
  `traduction`, `icones`, `boutons`, `quoi-de-neuf`, `relais-change`.
- Captures AVANT (`origin/main`, banc `atelier-vente`) et APRÈS : scratchpad de la session, non versionnées.

## 5. Le test de Julien sur un vrai article (Vinted retouche-t-il les photos ?)

1. Dans VRM : Annonces → « + » → Studio. Prends 3 photos d'un article, « Enregistrer » (VRM numérote). Note le N°.
2. « Publier » → choisis ce dossier → publie sur Vinted comme d'habitude.
3. Garde un onglet vinted.fr ouvert avec l'extension 5.603.0 : dans l'heure, l'annonce est relue. Ouvre l'article dans
   VRM (« Tout sur le N° ») : **« Filigrane lu »** = Vinted n'a pas cassé la marque sur la photo pleine taille.
4. À la première offre ou vente, l'e-mail de Vinted arrive avec sa miniature : dans E-mails, la ligne dit « filigrane lu »
   ou « pas lu ». « Pas lu » sur la miniature est ATTENDU à 150 px (voir §3) — ce n'est pas un défaut de l'article.
5. Si l'étape 3 dit « pas lu » : enregistre la photo de l'annonce depuis Vinted (clic droit → enregistrer) et dépose-la
   dans l'atelier (Importer) : l'atelier dit le N° s'il la lit. Pas lu ⇒ Vinted retouche (recadrage fort, filtre) :
   préviens la session suivante avec la taille du fichier enregistré.

## 6. Décisions, points ouverts, constats

- **Viseur et « pas de point rouge »** : la caméra n'est ouverte que dans le viseur, arrêtée quand l'écran se cache ou à la
  sortie (banc : aucune piste vivante). La capture native reste disponible.
- **Attente de 72 h** (`lire`) : une annonce dont les photos ne sont pas encore lues attend au plus 72 h avant la règle
  « neuf » — jamais un N° neuf posé sur une annonce encore illisible.
- **Deux identifiants dans une même annonce** (photos de deux dossiers mêlées) : la 1re photo filigranée décide (avant :
  rien). C'est la conséquence de « jamais de doute » ; à revoir s'il le refuse.
- **Constat (non corrigé)** : `scripts/_numerotation-vm.cjs` cherche le corps de numérotation dans `src/App.jsx`, il a
  déménagé dans `src/ecrans/Comptabilite.jsx` ⇒ corps vide, les audits qui l'utilisent peuvent passer à vide. À réparer.
- `jpeg-js` installé à la main dans le `node_modules` partagé (dépendance ajoutée par un autre lot, absente localement).
- Pas vérifié : la vraie qualité JPEG des miniatures (CDN refusé ici), le rendu sur un vrai iPhone (torche, vibration,
  caméra arrière), la vraie republication par Vinted.
