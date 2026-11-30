# 30 nov. 2026 — « L'app bug trop » / « ça vibre de partout » (iPhone)

Julien, mot pour mot, juste après la garde du toucher fantôme (#1518) : « L'app bug trop », puis « Tout prend trop de
temps à charger et ça vibre de partout c'est pas ouf », « Ça fait pas qualité », « Tout bug ». `navigator.vibrate`
n'existe pas sur Safari iPhone : « ça vibre » = l'écran qui BOUGE tout seul. Vercel : aucune erreur serveur sur 24 h.
Base (lecture seule) : aucun plantage client noté depuis le 28 nov. (`plantage_*`), le dernier écran tombé (« Icon is
not defined », Achats · Colis, 23 nov.) est corrigé depuis.

## 0. L'outil : banc `scripts/bancs/ecran-immobile.cjs`

Le réglage de `toucher-juste.cjs` (Chromium 390 × 844 @3, tactile, processeur ×4, réseau lent, service worker et copies
d'écran, base inventée `_base-volume`). Personne ne touche : tout ce qui bouge bouge seul. Chaque écran ouvert de page,
15 s, relevé à chaque image : I1 « bouges » (un bloc déjà affiché qui change de place ou de taille VISIBLE > 2 px), I2 CLS
(layout-shift), I3 briques d'attente revenues après du contenu, I4 premier contenu / copie / dernier mouvement, erreurs JS.
`FILM=<dossier>` fait une planche d'images 0–15 s par écran (CDP screencast) — regarder la planche fait partie du test.
Outils de diagnostic : `CAUSE=1` (blocs ajoutés, avec leurs parents), `SUIVRE='<expression>'` (une valeur suivie image
par image), `SONDE_JS='<expression>'` (lue à la fin).

⚠️ WebKit ne s'installe pas dans ce conteneur (téléchargement Playwright refusé par le proxy) : mesures Chromium ; la CI
a WebKit (`iphone-webkit.yml`).

## 1. Ce qui bougeait (avant, `origin/main` cc81b44f4, même banc)

127 bouges sur 8 ouvertures, CLS jusqu'à 0,62. Causes mesurées (planches regardées) :

1. **Aujourd'hui** : les alertes de tête (« 67 colis pressés », la cloche) arrivaient 1 à 3 s APRÈS l'écran et se
   posaient en tête : tout l'écran descendait de 74 à 88 px (CLS 0,08). Les tuiles « À retirer », « Messages » arrivaient
   « Pas encore lu » puis grandissaient (+44 à +68 px), « À envoyer » prenait son bouton « Imprimer » après.
2. **Aujourd'hui** : le bandeau « Les photos de Vinted ne s'affichent pas ici » se décide 5 à 15 s après l'ouverture et
   se pose AU-DESSUS de l'écran : ~140 px de saut (CLS 0,135) à chaque ouverture où il parle (iPhone : cause « telephone »).
3. **Ventes** : `bordereaux` n'était pas une donnée essentielle de Ventes (`ESSENTIELS_ECRAN.ventes`), seulement de Colis :
   l'écran vrai remplaçait la copie avec ses 70 rangées « sans bordereau », sans case (planche : 7,0 s), puis chaque
   rangée rétrécissait de 11 px et prenait « Imprimer » (≈ 1 s après).
4. **Achats** : « Mode relais », l'ordre « Récents / Date limite » et les points « À retirer » dépendent des e-mails de
   suivi (`tracking`), pas attendus : ils se posaient au-dessus de la liste déjà montrée (CLS 0,62).

## 2. Les corrections (lot 1)

- `src/ecrans/Comptabilite.jsx` : `tetesJourneeEnLecture` (alertes de la cloche, suivis, bordereaux captés et reçus par
  e-mail) ⇒ `useLectureEcran` : derrière sa copie, Ma journée ne prend sa place qu'avec son premier écran complet (la
  règle de vitesse-4, bornée par `PLAFOND_PEINT_COPIE_MS`, sans effet sans copie) ; clé du gel complétée (`tetes`).
- **La place des alertes de tête** (`placeAlertesHaut`, `retenirAlertesHaut`) : leur hauteur de la dernière fois, sur
  cet appareil et à cette largeur (`vrm_journee_alertes_h`, des pixels, aucune donnée), est réservée pendant leur lecture ;
  aucune alerte la dernière fois ⇒ aucune place. Sans copie aussi (première ouverture du jour).
- `src/App.jsx` `PhotosBloquees` : le bandeau ne se montre que s'il était décidé à l'arrivée sur l'écran ; décidé après,
  il attend le prochain passage sur Aujourd'hui.
- `src/App.jsx` `ESSENTIELS_ECRAN` : Ventes attend `bordereaux`, Achats attend `suivis` (signalé par Comptabilite,
  `tracking` lu ou sa lecture ratée). ⚠️ Remplacé au lot 2 par une LECTURE (voir 4 bis).

## 3. Mesures (même banc, même machine)

| | avant (cc81b44f4) | après lot 1 |
|---|---|---|
| bouges (8 ouvertures, 15 s) | 127 | 21 (dont 6 logo du démarrage) |
| CLS max | 0,62 (Achats) | 0,006 |
| Aujourd'hui avec copie | 25 bouges, CLS 0,21 | 1 (logo), CLS 0 |
| Ventes | 15 bouges | 0 |
| Achats | CLS 0,62 | 0 |

Coût : la copie reste plus longtemps tant que le premier écran se lit (Ventes ~9 s au lieu de ~6,5 s au ×4 sur ce banc,
Achats ~11 s) — la copie montre déjà le même écran ; l'écran vrai arrive d'un bloc, complet.

## 4. La garde du toucher (#1518)

`toucher-juste.cjs` relancé sur `origin/main` : 0 faute, 0 toucher arrêté sur écran posé (R5), 0 en passant d'onglet ;
1 toucher arrêté sur ~208 pendant les ouvertures (doigt posé sur la copie, l'écran vrai arrivé dessous : le cas voulu).
Pas de toucher légitime avalé mesuré.

## 4 bis. Lot 2 (branche `claude/bugs-iphone-2`)

- **Ancien instantané avant la copie** : quand la copie de l'écran existe (l'index synchrone le dit, `copieAnnoncee`) mais
  n'est pas encore relue d'IndexedDB, l'ancien instantané (Ventes, Ma journée : une autre mise en page) ne passe plus
  devant ; le démarrage reste, la copie arrive d'un bloc. Une relecture ratée des copies rend la main (`copiesPretes`).
- **Ancien lien de Colis** (`?tab=colis` : les notifications de bordereaux, `src/capteNotif/regle.js`) : la coque montait
  Ma journée (son instantané) puis passait à Ventes ; l'écran voulu est pris dès le premier rendu (`ongletColisLien`,
  la règle de `src/colisPlace.js`, « retirer » ⇒ Achats comme avant).
- **Cases de la copie** : une case cochée l'est par sa propriété (React), la copie la montrait décochée puis l'écran vrai
  cochait 14 cases d'un coup ; la copie garde `checked`.
- **Banc `toucher-webkit.cjs`** (CI « Bancs sous WebKit », non bloquant) : la garde du toucher sous le moteur de Safari,
  `touchscreen.tap` sur chaque bouton d'un écran posé ; W1 aucun toucher arrêté. Chromium ici : 28 touchers, 28 clics,
  0 arrêté (le clic d'un doigt : `pointerType` touch, `pointerId` 2, `detail` 1) ; mutation (`clicPermis` qui refuse
  tout) : 27 fautes.

- **Carte qui défile de côté dans la copie** (planche Achats) : la carte d'un colis est un rang posé au milieu de ses
  gestes (`scrollLeft`) ; le HTML copié ne garde pas cette position, la copie montrait la carte coupée et ses gestes à
  découvert pendant ~10 s. La position est notée à la capture (`data-defile-x`) et remise par la copie
  (`remettreDefilements`, src/CopieEcran.jsx). Les copies déjà rangées se refont à la prochaine capture.
- **Bordereaux de Ventes, suivis d'Achats : LECTURE au lieu de données essentielles** (corrige le lot 1, en production
  depuis 85d5fa4f6) : une donnée essentielle retient une copie jusqu'à `PLAFOND_INSTANTANE_MS` = 20 s — une copie INERTE,
  où aucun toucher ne répond (mesuré : Achats encore en copie à 13 s). `useLectureEcran` (borné par
  `PLAFOND_PEINT_COPIE_MS`, 6 s après les données) garde la même immobilité.

- **Sous WebKit (CI, PR #1520)** : `toucher-webkit` — 64 touchers, 64 clics, AUCUN arrêté par la garde. Mais le `click`
  d'un doigt y arrive en `pointerType` « mouse », `pointerId` 1 : la garde (`src/toucherJuste.js`, qui laisse passer la
  souris) S'EFFACE sous ce WebKit — elle n'avale rien, et elle ne protège pas non plus. Sur un vrai iPhone ce n'est pas
  prouvé (le WebKit de Playwright sous Linux n'est pas iOS). Pour la rendre active sous Safari, il faudrait juger un
  `click` « mouse » qui suit de près un `pointerdown` tactile — pas fait (pas de mesure iOS ici). Les 8 « erreurs » du
  premier passage étaient des requêtes coupées par le banc (« access control checks ») : le banc ne les compte plus que
  pendant SA navigation (filtre précis de `robustesse-ouverture`, #1534, gardé à la fusion à la place du filtre large).

## 4 ter. Mesure finale (lots 1 + 2, banc final, même machine, passes l'une après l'autre)

| | avant (cc81b44f4, `git archive`) | après (lots 1 + 2) |
|---|---|---|
| blocs qui bougent seuls (8 ouvertures, 15 s) | 106 | 9 |
| CLS max | 0,62 (Achats) ; Aujourd'hui 0,213 | 0,006 |
| Ventes / Achats / Argent / Messages | 11 / CLS 0,62 / 0 / 0 | 0 / 0 / 0 / 0 |
| copie → écran vrai (Ventes, Achats) | 7,4 s, 8,9 s | 9,8 s, 11,4 s |

Le prix : l'écran vrai arrive plus tard derrière la copie (il arrive complet). Restes mesurés : Ma journée SANS copie (première
ouverture du jour) — 3 tuiles grandissent de 64 px à ~5,4 s ; `?tab=colis` — le défilement voulu jusqu'à la section (−30 px).

## 5. Reste (lots suivants)

- Ma journée sans copie (première ouverture du jour) : tuiles « Pas encore lu » qui grandissent.
- Copie → coque : la copie d'avant le JavaScript (#vrm-apercu) a des titres sur 2 lignes et des pastilles d'onglet que la
  coque montée n'a pas encore (planche ventes 2,9 s).
