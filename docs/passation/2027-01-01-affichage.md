# 1er janvier 2027 — l'affichage sans défaut (branche `claude/v22-affichage`)

Partie de `claude/v21-b` et `claude/v21-webkit`, réunie avec `claude/v22`. WebKit ne s'installe pas dans ce conteneur : chaque défaut est
reproduit et mesuré sous **Chromium** (390 px, processeur ralenti) ; la CI WebKit tranche. Aucun seuil assoupli, aucune fonction retirée,
la mise en page d'« Aujourd'hui » sur iPhone inchangée, l'extension inchangée.

| point | cause | correction | avant → après |
|---|---|---|---|
| 1 · Argent, première ouverture : tout descend de 16 px | l'écart (« + … % ») passait à la ligne avec une police plus large | il tient sur une ligne quelle que soit la police (`73b5eb0217`) | 16 px → 0 ; CI WebKit verte |
| 2 · Achats, réseau lent : la carte du point se recompose | l'écran se rendait avant sa feuille de style | un morceau attend les feuilles demandées par la copie (`src/feuillesEnRoute.js`, `a3e3c3ed18`) | 27 px → 0 |
| 3 · eBay au retour, puis les bancs rouges | l'en-tête changeait de hauteur ; Litiges (1512), lignes grises d'Annonces | `bbee16ca79`, `1690755e34`, `66a5299ebb`, `54a0be7d8f` ; banc `copie-ecran` : `0dae1ae265` | 7 px → 0 |
| 4 · poids de la première ouverture | les blocs qui ne montrent rien téléchargeaient leur code avant l'écran | `apresPremierEcran` (`src/lecturesEcran.js`) : ils partent après | 2 576 Ko en 329 fichiers → 2 504 Ko en 317 |
| 5 · Ventes visibles en 3,1 s | un ancien bloc caché retenait l'écran jusqu'à l'arrivée de son code | `LectureMuette` (`src/AttenteEcran.jsx`, `d75b989a49`), banc `bloc-cache-ne-retient-pas` | 1 812 ms → 0 |
| 6 · trop de lectures au repos | chaque appel au relais Vinted faisait oublier toutes les lectures ; la cloche relisait sans rythme | `cc0d03fa25` puis `2e794c48af` | 1,4 à 1,7 → 0,8 à 1, puis 0,6 à 0,8 par minute (voir plus bas) |
| 7 · Achats, réseau lent : tuiles et colis | voir ci-dessous (`08bc31ea59`) | | rouge 4 fois sur 6 → vert 8 sur 8 |
| 8 · Favoris sans aucun favori | les cases et la liste d'attente partaient, tout remontait | la place des cases reste ; « Filtres et autres sites » attend la fin de la lecture | `parcours-iphone`, saut mesuré : 0,262 (rouge 3 fois sur 3) → vert |
| 9 · Menu et scanner lents au premier toucher | leur code partait au toucher | prêts au repos après le premier geste (36 Ko) | fichiers de code demandés au toucher : menu 5 → 0, scanner 2 → 0 ; scanner 213 → 114 ms ici, menu sans gain net ici (173 et 237 ms, puis 238 et 144) |

## Point 4 : ce que les mesures disent vraiment
À froid, jusqu'au premier écran utile d'Aujourd'hui (médianes) : **4G 18,9 s avant comme après** (8 passages chacun, alternés), **3G 37,2 puis
36,3 s** (3 passages chacun, l'écart est du même ordre que le bruit). Le poids baisse de 3 %, le temps ne baisse pas de façon sensible.
Le gros reste : le morceau App (41 % utilisé au premier écran), Comptabilite (33 %), les listes communes (37 %). Les découper est un chantier
à part, risqué (elles portent presque tous les écrans) : pas fait ici. Précharger la vitrine d'Achats a été essayé : plus lent, retiré.

## Le plan pour la première ouverture en 4G lente (rien n'est découpé)
Aujourd'hui, appareil neuf, 1,6 Mbit/s, 150 ms, processeur ralenti 4 fois. 3 passages par cas, médianes (bruit : ± 2 s) :

| cas | premier écran utile |
|---|---|
| tel quel | **20,1 s** (17,1 · 20,1 · 21,6) |
| processeur d'ordinateur (pas ralenti) | 14,6 s |
| sans limite de réseau pour le code | 12,0 s |
| base qui répond en 1 ms | 19,6 s |

**Ce qui occupe ces 20 s** (elles se chevauchent) :
- **0 → 8,3 s, réseau** : App (860 Ko compressés) et sa feuille (281 Ko). Rien d'autre ne peut se faire ; la 1re lecture de la base part à 9,1 s.
- **8,4 → 13,9 s, réseau** : Comptabilite (323 Ko) et environ 200 petits fichiers.
- **9 → 20 s, calcul** : 7,4 s de tâches longues, dont 1,3 s pour exécuter App d'un bloc.
- **base** : 143 lectures avant l'écran, mais moins de 0,5 s d'attente réelle : elles passent pendant le calcul.

Le téléchargement est le premier poste : 2,35 Mo de code et de styles avant l'écran, soit 11,8 s à ce débit. Servi à ce moment-là : 35 % du
code (App 37 %, Comptabilite 26 %) et 19 % des styles (feuille d'App 12 %).

| geste | gain attendu | risque |
|---|---|---|
| **1. Feuille de style d'App coupée par écran** (281 Ko, 12 % utile) | environ 200 Ko, **−1 s** | moyen : l'ordre des règles compte ; il faut comparer chaque écran avant et après |
| **2. Sortir de Comptabilite ce que lit Aujourd'hui** (323 Ko, 26 % utile) | environ 220 Ko, **−1,1 s** de réseau et un peu de calcul | moyen : des règles de calcul partagées, à déplacer sans les recopier |
| **3. Couper App en deux** : la coque, puis le reste après l'écran (860 Ko, 37 % utile) | 350 à 450 Ko, **−1,8 à −2,2 s** de réseau, et une partie du bloc de 1,3 s | fort : presque tous les écrans en dépendent, mémoire de construction à surveiller |

Ensemble : **environ −4 à −4,5 s**, donc autour de 16 s. Estimations calculées (Ko ÷ 200 Ko/s), pas mesurées. Ordre conseillé : 1, 2, puis 3.
Ne vaut pas la peine seul : accélérer la base (≤ 0,5 s) ; retarder les 66 petits fichiers presque inutilisés (115 Ko, −0,6 s).
Cela ne concerne que la **toute première** ouverture sur un appareil : ensuite le code est gardé sur l'appareil.

## Les bancs rouges une fois en CI
- **rendus-coque et rendus-moteur, « 2ᵉ ouverture »** : le banc comptait trop tôt. Son signal « l'écran s'affiche » est vrai sur la **copie**
  de l'écran, avant l'app ; sans lecture partie, il concluait 0,5 s après. Reproduit à l'identique, processeur ralenti 8 fois (4 validations,
  AppCoeur 0) ; 62 validations avec le vrai signal (la coque de l'app). L'app arrive 2,5 s après sa copie à ×4, 4 s à ×8 : elle suit la machine.
- **charge-navigateur, Ventes 1,1** : deux lectures inutiles. VRM relisait sa propre écriture (annoncée par la veille), et le voyant relisait les
  captures toutes les 5 min alors que la veille les annonce. 1,1 (CI) → **0,7** ici ; `audit-echo-nuage` et ses mutations.
- **carte-orion, « adresse inconnue »** : délai fixe de 0,5 s. Serveur ralenti à 1,5 s : 17 rouges avant, 87 verts après.
- **annonces-nouvel-article N4** : le menu pouvait se refermer pendant un délai fixe ; on le rouvre jusqu'à ce que l'entrée reçoive le toucher.
  Vert deux fois sur deux ici ; le rouge de la CI n'a pas été reproduit.

- **argent-pas-calcule A** : **défaut d'app**. Processeur ralenti : « Pas encore calculé » peint pendant 3 s alors que le calcul tournait (la patience de
  l'écran finissait avant lui). Elle dure maintenant autant que le calcul, plus 1 s. Banc : `BANC_CPU=4`, rouge avant, vert après (390 et 1512).
- **messages-etat-frais, témoin** : le banc lisait la **copie** à la place de l'écran et cliquait dans le vide. Il attend l'écran vrai. En le
  rejouant avec un vrai toucher, il a montré un défaut d'app (ci-dessous).

## Un toucher pendant l'ouverture : trois défauts d'app, corrigés
À la 2ᵉ ouverture, la copie se peint avant que l'app réponde. Le toucher est gardé puis refait, mais :
1. **la barre d'onglets** : le vrai bouton n'était jamais reconnu (la copie retire `data-n-onglet`). « Argent » s'enfonçait, rien ne s'ouvrait ;
2. **une conversation** dont l'aperçu dit « accepté », « envoyé », « payé » : prise pour un geste qui engage, donc jamais refaite ;
3. **tous les onglets, pas seulement à l'ouverture** : le filet qui force l'écran au bout de 1,5 s ne faisait plus rien depuis le 27 déc.
   (`src/poseEgale.js` ignorait une valeur déjà demandée, même pas affichée). Les lectures retardaient l'écran, l'onglet déjà allumé.

Toucher posé sur la copie ⇒ Argent ouvert, compté depuis la copie (390) :

| processeur | avant | toucher reconnu, sans le filet | les deux |
|---|---|---|---|
| ralenti 4 fois | jamais | 2,3 à 15,7 s | 4,2 et 4,7 s |
| ralenti 8 fois | jamais | 20 à 36 s, un passage perdu | 9,3 s |

Les vrais gestes qui engagent ne sont toujours jamais refaits. Bancs : `copie-premier-toucher`, `messages-etat-frais`, `audit-toucher-copie`,
`audit-v18-fluide` P4. Pas mesuré sur un vrai téléphone.

## Point 7 : trois causes
1. Un morceau **préchargé** (`lazySur(...).precharger`) se disait prêt sans attendre la feuille de style demandée par la copie. Explication
   probable des trois tuiles (« Aujourd'hui », « Cette semaine », « Ce mois ») passées de deux rangées à une sous WebKit.
   `scripts/audit-feuilles-en-route.cjs` : rouge avant, vert après.
2. Une copie arrivée tard gardait le délai d'un écran **sans** copie (1,8 s au lieu de 6 s) : des blocs gris la remplaçaient.
3. La copie partait dès les colis lus, avant les annulés : tout redevenait gris environ 1 s.

Pas prouvé : le saut exact des tuiles n'a pas été reproduit sous Chromium ; la CI WebKit le dira.

## Les durées du parcours sous WebKit (P10)
Rouges dans la CI : menu 1 997 ms, ventes 1 402, annonce-ouverte 1 328, imprimer 1 317, scanner 1 182, parametres 1 156,
ventes-avant-arriere-plan 1 692, lent-recharge 5 452. Relevé toucher par toucher (`_p10`, temporaire) :
- **menu, scanner** : code téléchargé au toucher → prêt d'avance (point 9). Le gain du menu n'est pas mesurable ici ; il lui reste sa feuille de style (`v4-menu.css`), demandée au toucher. À relire dans la CI.
- **parametres, imprimer** : même cause, pas préchargés (Paramètres pèse 300 Ko). Ici 359 et 467 ms.
- **ventes, ventes-avant-arriere-plan, annonce-ouverte** : plus rien n'est téléchargé, c'est du calcul d'écran (300 à 450 ms ici). Pas corrigé.
- **lent-recharge** : la barre n'est dessinée qu'après une première réponse de la base, retenue 3 s exprès par le banc ; le reste est le
  démarrage de l'app (0,7 s ici, 2,4 s sur la machine de la CI). Pas corrigé.

## Vus, hors de la zone
- `iphone-reprise` **B5** « menu ouvert, toucher E-mails y va et le ferme » : rouge.
- `audit-revue-argent-resume` **R2** : déjà rouge sur `claude/v21-b`.
- Messages : 0,8 lecture par minute (1,0 avant).

## Soir du 1er janvier : vitesse mesurée, Favoris, feuilles partagées

**« Première ouverture allégée » était bien une régression** (parcours-iphone, 390, ÷4, Chromium, passages alternés ; total des 63 étapes) : en ligne
(7f9ea36e8f) 44,2 / 45,0 s · allégée (476a8f396b) 43,2 / 51,5 s, avec 2 rouges P3 · v23 (9ed1a4afad, allègement retiré) 43,8 / 47,4 s.
Aucun WebKit ici : ce sont des mesures Chromium.

| étape restée « plus lente » | ce que dit la mesure répétée |
|---|---|
| Ventes avant arrière-plan | bruit : médiane 3 348 ms avant (24 mesures), 2 730 ms sur v23 (15). Filet de 1,5 s coupé : aussi lent, innocent |
| vente ouverte | bruit : 907/922 avant, 1 124/1 127/814 sur v23 |
| Menu | le banc chronomètre la forme d'attente (0 entrée). Vraies entrées : 1 222 ms avant, 1 042 ms sur v23 (4 mesures) |

Lenteur commune aux deux versions, **non corrigée** : « Vinted » rouvre le dernier onglet gardé (Messages) ; un toucher sur Ventes pendant ce temps
attend la fin de son rendu (2 à 5 s, ÷4).

**Favoris** (`PiloteFavoris.jsx`) : compte sans favori, un autre compte essayé. Avant : gris, « aucun favori », gris, liste. Après : gris, liste. 8 s au
plus ; lecture ratée et choix du compte inchangés. Banc favoris-iphone I11 : rouge avant, vert après.

**Achats recomposé quand sa feuille arrive** (`reperes-fixes`, WebKit en CI) : Vite ne fait attendre une feuille de style qu'au PREMIER morceau qui la
demande ; le second se rendait sans sa mise en page. Corrigé à la construction (`scripts/_feuille-partagee.cjs`, tous les écrans), audit
`audit-feuille-partagee`, profil `neuf-lent` : rouge avant (« Aujourd'hui » 15 → 29, la signature de la CI), vert après. À confirmer par la CI WebKit.

**messages-favoris-21dec M2, favoris-iphone I8, favoris-centre C5** : un texte lu vide, à l'ordinateur pour M2. Cause PROBABLE, pas reproduite ici : la liste
encore derrière la forme d'attente. « Prêt » exige maintenant une liste visible ; si M2 rougit encore, il nomme ce qui cache la ligne.

**groupesPro** : publie vers le serveur 17 s après l'ouverture, aucun écran ne le lit à l'ouverture (report déjà annulé).

### Vus, hors de la zone
- `squelette-a-sa-place` : le banc ignore les os « ensos » ajoutés par 54a0be7d8f.
- `attente-fixe`, `visuel-annonces` : mêmes rouges sur la version d'avant.
- budget-vitesse « Ma journée (appareil neuf) » : les 33 Ko de trop vus sur 476a8f396b ont disparu (2 543 Ko, plafond 2 600, 121 verts) ; cause non prouvée.
- `ouverture` (deux constructions à donner) : 16 rouges, les mêmes avant et après la correction des feuilles. Huit jugent l'ancien dessin « Verre dépoli » ; à trier :
  cas 4 (rechargement de trop à version égale) et 13 (Ventes « prête » seulement au plafond, 4,6 s).
