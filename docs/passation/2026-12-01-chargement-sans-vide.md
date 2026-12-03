# 1er déc. 2026 — Chargement sans écran vide (branche `claude/chargement-sans-vide`)

Julien : « chargement sans écran vide » sur tous les écrans principaux, iPhone et ordinateur — jamais d'écran blanc ni de
« Chargement… » nu, des squelettes à la forme exacte, les chiffres à leur place réservée, zéro saut, la copie locale tout
de suite avec « Vu à hh:mm ». Lot MOTEUR + présentation : aucune règle de calcul ni chiffre changé (preuve §4). Pas touché :
`vinted-sync-extension/`.

## ÉTAT À LA REPRISE

- **3 déc.** : reprise terminée, voir §6 (attente nue de Colis corrigée, PR prête à fusionner).

- Livré (détail §2) : squelette de la coque peint par `index.html` avant tout JavaScript (session sur l'appareil) ; le
  squelette d'un écran dans la coque ne retient plus le logo ; « Vu à hh:mm » sur la copie et l'instantané ; la ligne de
  fraîcheur « Vérification de tes données… » remplacée par une brique ; Argent sans la ligne « vendu en … » qui passait sur
  deux lignes ; « place retenue » pour la carte « À venir » (Argent, Aujourd'hui) et pour « À retirer » d'Achats.
- Mesuré (§3) : écran vide (logo seul / fond nu) 17 à 75 images par ouverture ⇒ **0 partout** ; « attente nue » 1 ⇒ **0** ;
  copie sans heure ⇒ **avec heure** partout ; une forme visible dès **30 à 600 ms** (avant : le logo 3 à 7 s).
- **Reste rouge, préexistant (mesuré pareil sur `main`)** : CLS d'**Achats** (0,4 à 1,0 : le bloc « À retirer » et sa liste
  « À vérifier » arrivent après l'écran et poussent la liste — §5), d'**Argent à la toute 1re ouverture** sur un appareil
  (0,08 / 0,18 : rien de mémorisé pour tenir la place de « À venir »), d'**Aujourd'hui à 1512** (0,08 à 0,16 : la cloche
  « colis pressés » et « choix des plateformes » à la 1re ouverture ; la carte « À venir » qui disparaît au jour). Stock
  n'a pas de copie d'écran (`ECRANS_COPIE`) : au retour, squelette puis contenu (~5 à 7 s à 390 × CPU ×4).
- Geste de Julien : aucun.

## 0. L'outil : banc `scripts/bancs/chargement-sans-vide.cjs`

`node scripts/bancs/chargement-sans-vide.cjs <dist>` — base inventée (`_base-volume`, 600 ventes, 300 achats, 500
annonces), jamais une ligne réelle. 390 × 844 @3 tactile CPU ×4 ; 1512 × 900 CPU ×2 ; réseau lent. Scénarios :
`froid` (contexte neuf), `jour` (1re ouverture du jour : app et session sur l'appareil, copies d'écran d'hier effacées),
`chaud` (copies présentes), `feuille` (fiche touchée dans Annonces et Ventes). Écrans : Aujourd'hui, Annonces, Ventes,
Achats, Argent, Stock, Messages. Relevé à chaque image, dans la page, sans juger un libellé :

- C1 « vide » : après la 1re peinture, une image sans contenu, ni squelette, ni copie (le logo seul compte comme vide) ;
- C2 « attente nue » : un état `role=status` / `aria-busy` visible SANS brique, texte en « … », ou la pastille d'un morceau ;
- C3 premier contenu utile (≥ 3 blocs de données ou la copie) et premier squelette ;
- C4 CLS (layout-shift, hors geste) + « sauts » (un bloc affiché qui bouge > 2 px), sources nommées avec leurs parents et
  leurs rectangles avant → après (`CAUSE=1` liste aussi les blocs ajoutés autour) ;
- C5 la copie montrée porte son heure (`data-copie-heure`).
`FILM=<dossier>` : planches d'images toutes les 100 ms (`DEBUT_FILM`, `FIN_FILM`, `PAS_FILM`). `FORME=<préfixe>` (outil) :
la géométrie du squelette de la coque, qui a servi à dessiner celui d'`index.html`.

Juge : C1 = 0, C2 = 0, CLS ≤ 0,02, sauts ≤ 2, C5 vrai. Il rapporte tout et sort en erreur si une règle tombe (il sort
encore en erreur après le lot, à cause des CLS préexistants listés plus haut — honnête, pas affaibli).

Audit rapide `scripts/audit-chargement-sans-vide.cjs` (15 contrôles, exécute `public/demarrage-theme.js` dans un bac à
sable, la vraie `pageEnAttente` avec un faux DOM qui applique ses sélecteurs, `heureCopie`) : **rouge sur `main`** (8
rouges) et **par mutation** (sélecteur d'attente rétabli ⇒ S1 rouge ; session toujours vraie ⇒ D4 rouge ; heure sur un
instant inconnu ⇒ C2 rouge).

## 1. Ce que les films montraient (avant, `main` 0b1e1cd34)

1. **Le logo seul 3 à 7 s** à chaque ouverture sans copie (390 × CPU ×4 : 4,8 à 7,3 s), puis l'écran. Derrière lui, la coque
   et le squelette de l'écran étaient déjà montés (~3,5 s) : `src/demarrage.js` gardait le logo tant qu'un
   `[data-demarrage-attente]` était dans la page — et le squelette d'écran (`src/Squelette.jsx`) en porte un.
2. **Au chaud aussi** : le logo 0,5 à 1,2 s avant que la copie soit peinte (le temps de charger `main.jsx`).
3. **« Vérification de tes données… »** (ligne de fraîcheur, `src/LigneFraicheur.jsx`) : un texte d'attente nu en haut de
   chaque écran pendant 3 à 6 s.
4. **« Mis à jour il y a 8 h »** sur la copie : Julien veut l'heure (« Vu à 14:05 »).
5. **Argent** : « vendu en décembre · 3 ventes · lecture… » passait sur deux lignes (la note est un bloc), puis revenait à
   une : tout Argent remontait de 16 px (CLS 0,05 à 0,17). Et la carte « À venir » arrivait après l'écran.
6. **Achats** : le bloc « À retirer » (et sa liste « À vérifier » de 140 colis, ~2 000 px) arrive après l'écran et pousse
   toute la liste des achats (CLS 0,6 à 1,0) — déjà sur `main`.

## 2. Les remèdes

- **Le squelette de la coque avant tout JavaScript** (`index.html` `.vrm-boot-sq`, `public/demarrage-theme.js`) : quand une
  session est sur l'appareil (`vrm_session` ou `vrm_acces_direct`), sur `/`, sans lien d'un autre écran (connexion, e-mail,
  Discord, impression…), le script de thème pose `data-vrm-boot-forme` (`journee` · `compta` · `liste` selon `?tab=` ; un
  écran sans forme connue ⇒ rien, le logo). L'écran de démarrage peint alors la coque — téléphone : barre du haut (rond du
  compte), grand titre, forme de l'écran, barre d'onglets et disque « + » ; ordinateur : barre latérale de 240 px et l'écran
  à côté — aux mesures relevées sur la coque (`FORME=` : barre 52, titre 46, affiche 102, faits 2/3 colonnes, groupes,
  rangées 56/72, vignettes 44/56, rayons 10/16). Muet (aucun texte, aucun chiffre, `aria-hidden`), reflet coupé par
  « réduire les animations », caché dès qu'une copie est peinte (`data-apercu`). Sans session : le logo, comme avant.
- **`src/demarrage.js`** : `SELECTEUR_ATTENTE` = `[data-demarrage-attente]:not([data-squelette])` — la coque montée avec le
  squelette de son écran prend la place de l'écran de démarrage (les bancs qui lisent `data-demarrage-attente` sur le
  squelette ne changent pas). Une racine vide, la session pas lue (App `authState`), un morceau en route, la vérification
  de confidentialité le retiennent toujours.
- **« Vu à hh:mm »** : `heureCopie(t)` (`src/copieEcran.js`) ; `src/CopieEcran.jsx` (copie dans l'app et coque copiée) et
  `src/InstantaneCommun.jsx` (instantanés) disent `tr('natif.copie.vuA', { heure })`, `data-copie-heure`. Instant pas su ⇒
  l'âge d'avant. Clé `natif.copie.vuA` dans les cinq `*-accueil.js`.
- **Ligne de fraîcheur en cours** : une brique `n-os` à la place de la phrase, même ligne de 44 px ; la phrase reste pour
  le lecteur d'écran (`fraicheur.verification`, 5 langues). `data-fraicheur-unique="encours"` inchangé (bancs).
- **Argent** (`src/design/verre-ecrans.css`) : `.vg-a-vendu-sous` sur UNE ligne (la note en ligne, ellipse).
- **La place retenue** (`src/PlaceRetenue.jsx`) : un bloc dont la hauteur dépend de ses données garde, pendant sa
  lecture, la hauteur qu'il avait la dernière fois sur cet appareil à cette largeur (`vrm_place:<nom>:<largeur>`, effacé à
  la déconnexion), en brique de squelette ; rien de mémorisé ⇒ comme avant. Posé sur « À venir » d'Argent
  (`avenir-argent`) et d'Aujourd'hui (`avenir-journee`). Même idée pour le corps « À retirer » d'Achats
  (`RepliRetirerAchatsTous`, `vrm_haut_retirer:<largeur>`, 15 s au plus).
- Ligne « Quoi de neuf » `chargement-sans-vide`.

## 3. Mesures (banc `chargement-sans-vide`, une passe avant = `dist` de `origin/main` 0b1e1cd34, une passe après ; machine partagée, charge 5 à 10)

Écran vide = images sans rien de l'écran (fond nu ou logo seul) ; « forme » = 1re image avec un squelette ou une copie.

| ouverture | contenu utile avant → après (ms) | forme avant → après (ms) | images vides | attente nue | CLS avant → après | copie datée |
|---|---|---|---|---|---|---|
| 390 froid Aujourd'hui | 7 249 → 6 201 | 6 354 → 487 | 29 → 0 | 1 → 0 | 0,006 → 0,012 | — |
| 390 froid Annonces | 4 985 → 5 946 | — → 384 | 43 → 0 | 1 → 0 | 0,013 → 0,013 | — |
| 390 froid Ventes | 5 421 → 6 502 | 5 421 → 120 | 54 → 0 | 1 → 0 | 0 → 0 | — |
| 390 froid Achats | 6 012 → 7 256 | 6 012 → 285 | 42 → 0 | 1 → 0 | 0,073 → 0 | — |
| 390 froid Argent | 5 716 → 5 547 | — → 189 | 51 → 0 | 1 → 0 | 0,072 → 0,082 | — |
| 390 froid Stock | 5 738 → 7 260 | — → 545 | 55 → 0 | 1 → 0 | 0,002 → 0,001 | — |
| 390 froid Messages | 5 617 → 6 005 | 5 617 → 530 | 53 → 0 | 1 → 0 | 0 → 0 | — |
| 390 jour Aujourd'hui | 6 063 → 6 029 | 6 063 → 298 | 34 → 0 | 1 → 0 | 0 → 0 | — |
| 390 jour Achats | 7 898 → 7 926 | — → 137 | 34 → 0 | 1 → 0 | **0,62 → 0,40** | — |
| 390 jour Argent | 4 617 → 4 963 | — → 77 | 39 → 0 | 1 → 0 | 0 → 0,001 | — |
| 390 chaud (6 écrans à copie) | 839 – 1 346 → 1 153 – 1 556 | logo → 300 – 575 | 6 – 8 → 0 | 1 → 0 | 0 → 0 | sans → **« Vu à »** |
| 390 chaud Stock (sans copie) | 6 121 → 6 285 | — → 422 | 53 → 0 | 1 → 0 | 0,001 → 0,001 | — |
| 1512 froid Aujourd'hui | 5 405 → 4 895 | 4 601 → 105 | 24 → 0 | 1 → 0 | **0,14 → 0,16** | — |
| 1512 froid Achats | 4 745 → 4 972 | 4 745 → 398 | 31 → 0 | 1 → 0 | **0,76 → 0,76** | — |
| 1512 froid Argent | 3 858 → 4 386 | — → 221 | 52 → 0 | 1 → 0 | **0,17 → 0,18** | — |
| 1512 jour Aujourd'hui | 5 422 → 5 218 | 3 397 → 438 | 26 → 0 | 1 → 0 | **0,078 → 0,084** | — |
| 1512 jour Achats | 6 004 → 5 877 | — → 100 | 29 → 0 | 1 → 0 | **0,68 → 1,04** (0,002 à une autre passe) | — |
| 1512 jour Argent | 3 169 → 3 437 | — → 114 | 29 → 0 | 1 → 0 | 0 → 0 | — |
| 1512 chaud (6 écrans à copie) | 1 068 – 1 428 → 651 – 852 | logo → 52 – 263 | 3 – 15 → 0 | 1 → 0 | 0 → 0 | sans → **« Vu à »** |
| feuilles (fiche Annonces, Ventes) | instantanée | — | 0 → 0 | 0 → 0 | 0 → 0 | — |

Les autres ouvertures (Annonces, Ventes, Stock, Messages au jour et à 1512) : vide 17 à 75 ⇒ 0, CLS ≤ 0,014 avant comme
après. Le « contenu utile » ne bouge pas au-delà du bruit de la machine (± 1,5 s d'une passe à l'autre, dans les deux sens
— même constat que `2026-11-30-vitesse-5.md`) : ce lot ne change pas QUAND les données arrivent, il change ce qu'on voit en
attendant (une forme dès 0,03 à 0,6 s au lieu du logo 3 à 7 s). Les CLS d'Achats varient beaucoup d'une passe à l'autre
(l'ordre d'arrivée des colis) : 0,0016 et 1,04 à deux passes du même build à 1512 · jour.

Films regardés (planches 100 ms) : à 390, la forme de la coque de 1,3 s à 4,1 s puis la coque au même endroit (titre et
icônes réels, rangées aux mêmes hauteurs) ; à 1512, barre latérale et rangées en place dès 0,1 s (capture
`boot-1512-journee` comparée à celle du squelette de la coque `FORME=`).

## 4. Chiffres identiques avant / après

Banc `chiffres-volume` (base inventée, 1512), `dist` de `main` contre celui du lot : 10 726 relevés chacun (Aujourd'hui 11 €
· 8 n, Ventes 70 € · 3 n, Achats 102 € · 4 n, Argent 12 € · 2 n, Déclarer 23 € · 2 n, Statistiques 49 € · 46 n, 12 publiés,
0 erreur) — **identiques** à l'exception des 140 `data-rp-verifie` (une date fabriquée au lancement de la base, qui change
à chaque exécution, déjà notée dans `2026-11-30-lecture-demarrage.md`).

Audits : passe complète `lancer-audits` 939 audits — 937 verts, `audit-vc-accepter-offre` instable (vert seul),
`audit-facturx` rouge (code 2 « non vérifié par les validateurs officiels », rouge pareil sur `main`). Bancs de la CI
`parcours-critiques` rejoués sur le build du lot : session-reveil, confidentialite (26/26), recuperation-auth (11),
recuperation-retour, connexion-claire — verts.

## 5. Ce qui reste (rien n'a été affaibli)

1. **Achats — « À retirer »** : la publication `vrm_colis_retirer` et la liste « À vérifier » arrivent ~9 s après l'ouverture
   à 390 × CPU ×4 ; le bloc s'ouvre alors en tête et pousse tout. Piste : faire attendre l'écran Achats sur la lecture des
   colis eux-mêmes (pas seulement la publication) dans `useEssentiel('retirer', …)`, ou replier « À vérifier » par défaut
   quand il dépasse un écran — décision de présentation à soumettre (Julien : « un colis caché est un colis perdu », §5).
2. **Argent, 1re ouverture d'un appareil** : rien de mémorisé pour « À venir » ⇒ la carte pousse l'URSSAF (0,08 / 0,18).
   Dès la 2e ouverture : 0.
3. **Aujourd'hui à 1512, 1re ouverture** : la cloche (`sj-alertes`, place mémorisée dès la 2e fois) et `choix-plateformes`.
   Au jour : la carte « À venir » qui DISPARAÎT (`vrm-a-venir-hote` 129 px ⇒ 0) — à creuser (`premierJour`, `aVenir` relu vide ?).
4. **Annonces, au jour** : un « Aucune annonce en ligne lue » peut passer avant la liste (comptes pas encore là ?) — vu une
   fois sur deux passes, CLS 0,03.
5. **Stock sans copie d'écran** : l'ajouter à `ECRANS_COPIE` demande sa capture (`src/copieEcran.js`).
6. Le squelette de démarrage suit `?tab=` ; sans lien, il dessine Aujourd'hui même si l'app reprend un autre écran (reprise
   ≤ 12 h) : la coque montre ensuite le bon squelette.

## 6. Reprise du 3 déc. (agent perdu au redémarrage, PR #1610 terminée)

- `main` amené par deux vrais `git merge origin/main` (CLAUDE.md §9 : la ligne la plus ancienne déplacée telle quelle
  dans `historique-divers.md`, 59 807 octets).
- Banc complet rejoué sur le build du lot (390 et 1512, 46 ouvertures) : **0 image vide** partout ; **1 attente nue**
  trouvée et corrigée : « Lecture en cours… » de la section Colis dans Ventes (`data-colis-lecture`, `role=status`,
  `src/ecrans/Comptabilite.jsx`), vue une passe sur deux à 390 · jour. Elle porte maintenant une brique `n-os`
  (même hauteur), la phrase reste pour le lecteur d'écran ; « Je lis tes ventes… » (même section) pareil. Après : 0.
  La ligne « nue » du banc nomme désormais ses attributs et ses deux parents (c'est ce qui a permis de la trouver).
- `audit-chargement-sans-vide` : sur le code d'avant il plantait (`heureCopie` absente) ; il rapporte maintenant
  9 rouges sur `origin/main`, 15 verts sur le lot.
- Captures regardées (planches 100 ms, mode sombre par défaut) : 390 Argent au chaud (forme à 0,5 s, puis l'écran
  « Vu à 10:53 » au même endroit), 390 Aujourd'hui à froid, 1512 Aujourd'hui à froid (barre latérale en forme dès 0,4 s).
- Restent rouges au banc, préexistants et inchangés (§5) : CLS d'Achats (0,08 à 1,16 selon l'ordre d'arrivée des colis),
  Aujourd'hui à 1512 à la 1re ouverture (0,08 à 0,15), Argent à 1512 à froid (0,12), Messages 390 à froid (0,06).
  Le banc n'est pas dans la CI (il sort en erreur sur ces rouges, honnête).
