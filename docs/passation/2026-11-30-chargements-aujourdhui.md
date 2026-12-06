# 30 nov. 2026 — Chargements et « Gestes automatiques » (branche `claude/chargements-aujourdhui`)

Julien, mot pour mot : « Tout doit être beaucoup mieux optimisé… quelque chose de parfait, d'irréprochable… Améliore aussi
les écrans de chargement, un peu tout. Là, par exemple, je suis dans Aujourd'hui, j'ai « geste automatique arrêté ». Tu peux
faire un bouton mieux, plus beau. »

Aucune règle métier ne change, aucune donnée, aucune extension. Une autre session refait la barre latérale de l'ordinateur
(`claude/coque-ordi-boutons`) : rien ici ne touche à la coque ni à la navigation.

## 1. « Gestes automatiques arrêtés » (Aujourd'hui) et « Tout arrêter » (Paramètres → Discrétion)

**Avant** : une carte grise, un point, le titre, la ligne, et un GROS bouton plein « Tout relancer » — un deuxième plein sur
l'écran (le premier est « Imprimer », §7 : un plein par écran), et l'ambre (« pas d'orange » depuis le 23 nov.) dans
Paramètres. L'état ne se lisait qu'en lisant.

**Après** (`src/Discretion.jsx` `ToutArreter` / `BasculeGestes`, `src/styles-discretion.css`) : UNE rangée-interrupteur, la
même aux deux endroits :

- à gauche un disque (l'éclair des gestes automatiques) avec sa **diode** : éteinte (grise) = arrêté, verte = en marche ;
- le titre et UNE ligne (ce qui ne part plus · depuis HH:MM, heure de Paris) ;
- à droite l'**interrupteur** de VRM natif (rail visible en clair comme en sombre, pouce blanc, à l'encre quand il est allumé).

Toute la rangée est le bouton (`<button role="switch" aria-checked>` nommé « Gestes automatiques », ≥ 60 px de haut, toute
la largeur ; focus visible) ; « Pourquoi ? » reste replié dessous. **Même comportement** : un toucher relance (ou arrête,
dans Paramètres), sans confirmation (rien d'irréversible — la règle d'avant), le même `vinted_discretion.tout` et la même
commande `toutArreter` à l'extension. Nouveau : après « relancer » à Aujourd'hui, la carte dit « Gestes automatiques
relancés · Tout repart, sur tous tes comptes » (interrupteur allumé, diode verte) 2,4 s puis s'efface (mouvement réduit :
sans fondu) — la preuve du geste, puis rien. Le `Pourquoi ?` dit « tant que tu n'as pas rallumé l'interrupteur ».

L'alerte d'un compte arrêté par l'extension (`AlerteVerification` : vérification, modération, déconnecté) perd aussi
l'ambre : carte neutre, point à l'encre, « Reprendre » en touche fine 44 px.

Les `data-*` d'avant restent (`data-tout-arrete`, `-quoi`, `-depuis`, `-titre`, `-ligne`, `-reprendre`, `-pourquoi`,
`data-tout-etat`, `data-tout-bouton`) ; nouveaux : `data-gestes-etat` (arrete · marche · relance), `data-tout-relance`.

## 2. Les chargements

Inventaire (ce qui attend, et ce qu'on y voyait) :

| surface | avant | après |
|---|---|---|
| démarrage (`index.html` `#vrm-demarrage`) | logo + barre ; « animations réduites » : le mot « Ouverture de VRM… » en BLANC sur le fond blanc du clair (illisible) | le mot à `--vrm-boot-encre-2` (contraste 15,97:1 clair, 5,31:1 sombre) |
| fond des pages sans app et de l'attente du morceau `App` (`DemarrageVRM`) | carte « VRM / Ouverture de ton espace… », #F2F2F7 / #000 pur, texte en dur | le même écran qu'index.html (logo 76, barre, #FFFFFF / #22262B), le mot par `tr('demarrage.ouverture')` |
| écrans de « Plus » chargés à la demande (E-mails, Extension, Connexions, Parrainage, À distance, Communauté, Organisation) | un texte « Lecture en cours… » / « Chargement de l'organisation… » qui disparaissait d'un coup | leur FORME (`Squelette`, `src/Squelette.jsx` `FORMES` : recherche, segmenté, rangées aux hauteurs vraies) |
| Stock 3D | « Chargement du stock 3D… » (12 px) puis la pièce de 460 px : un saut | une brique pâle à la place exacte de la pièce (min(52vh, 460px), 320 au moins, rayon 14) |
| morceau de liste en route (`SqueletteChargement`, 77 morceaux `aLaDemande` + `Skeleton` de Ventes/Achats/Annonces/Messages/eBay) | trois boîtes bordées aux anciennes couleurs (`--vrm-line`), photo 56 × 76, qui pulsaient ; `aria-label` en français en dur | la forme des VRAIES rangées natives (groupe, rangées 72, vignette 56, briques `n-os` au reflet doux), `tr('natif.attente')` |
| pastille « Ouverture… » d'une feuille en route | noir 72 % en dur, texte en dur | l'encre inversée du thème, une petite roue, `tr('attente.feuille')` (5 langues), n'apparaît qu'après 120 ms (aucun éclair si le morceau est là) |
| tuiles d'Aujourd'hui EN LECTURE (À envoyer, À retirer, Messages, Prix) et le grand chiffre « Vendu » | « — » et « Pas encore lu » — une lecture en cours dite comme une lecture ratée, puis le nombre | la forme du chiffre et de sa ligne (brique pâle) ; « — » et « Pas encore lu » restent pour une lecture RATÉE (`x.enCours` séparé de `x.pasSu`, §5 trois états) |

Mouvement réduit : les briques `n-os` ne bougent plus (règle de natif), la roue et la barre s'arrêtent, la pastille et la
carte « relancés » apparaissent/partent sans fondu. Clair et sombre : uniquement des jetons `--n-*` (et les fonds du démarrage
décidés le 26 nov.).

## 3. Preuves

Banc neuf `scripts/bancs/chargements-aujourdhui.cjs` (G gestes auto · C1 attentes des écrans de « Plus » · C2 démarrage en
mouvement réduit · C3 Aujourd'hui pendant la lecture, base lente). Mesures, avant/après et captures : §4 (rempli à la fin
du lot).

Bancs mis à jour (la RÈGLE a changé, pas l'orthographe) : `discretion.cjs` (plus d'ambre : l'interrupteur s'éteint, la carte
de vérification est neutre), `bureau-chargement.cjs` (le mot du fond : « Ouverture de VRM »).

## 4. Mesures (30 nov. soir, même machine ; l'AVANT = `8517f41`, la base de la branche, rebâtie dans un arbre à part)

`node scripts/bancs/chargements-aujourdhui.cjs` — **avant : 23 verts, 31 rouges · après : 62 verts, 0 rouge** (G 40/40 après la
fusion avec les alertes groupées, C1 12/12, C2 2/2, C3 8/8).

| mesure | avant | après |
|---|---|---|
| G carte « gestes automatiques » : interrupteur, ≥ 44 px, diode, sans plein | rouge ×4 (aucun `role="switch"`, un plein « Tout relancer ») | vert ×4 (390/1512, clair/sombre) ; toucher ⇒ `tout.on=false`, « relancés », partie à 2,4 s |
| C1 écrans de « Plus », morceau tenu | « Lecture en cours… », 0 brique (×6) | leur forme : 15 à 39 briques, aucun texte (×6) |
| C2 démarrage, animations réduites, clair | contraste **1:1** (blanc sur blanc) | **15,97:1** (sombre 5,31:1) |
| C3 Aujourd'hui, base lente, « Pas encore lu » vu pendant la lecture | 1 image (390), **53 sur 53** (1512) | **0** ; la forme du chiffre vue sur 36–63 images |
| C3 CLS pendant la lecture | 0,255 (390) · 0,198 (1512) | 0,014–0,171 (390) · 0,115–0,198 (1512) selon la charge |

Autres bancs sur le build final (après fusion) : `discretion` vert · `bureau-chargement` vert · `sw-reserve-gc` vert ·
`budget-vitesse` 112/112 · `accessibilite-clavier` 207/0 · `ecran-immobile` 7 bouges, CLS max 0,005 (avant, `8517f41` : 10 bouges,
CLS 0,006 ; ses rouges « squelette revenu » de journee/paires/colis/stock sont les mêmes qu'avant : briques posées sous l'écran
de démarrage, jamais vues) · `aujourdhui-moins-texte` : 52/56, les 4 rouges « recuPartiel » sont aussi sur `8517f41` à cette heure
(après minuit à Paris le mois change : la base n'a plus de vente illisible « ce mois »), mots 103 / 126 (budget tenu). Audits :
`audit-ouverture` 32 · `audit-boutons` · `audit-icones` · `audit-style-vintex` · `audit-traduction` 45 · `audit-quoi-de-neuf`
verts ; `node --test scripts/tests/*.test.mjs` 596/597 (1 sauté), `python3 scripts/tests/*.py` 4/4 ; `npm run build` vert.

Captures (avant en haut / à gauche, après en bas / à droite) : `docs/design/avant-apres/aujourdhui-auto-{390,1512}-{clair,sombre}.png`,
`aujourdhui-auto-relance-390-clair.png`, `chargement-{emails,extension,connexions,communaute}-390-clair.png`,
`chargement-journee-lecture-390-clair.png`. Regardées : la carte d'avant coupait son titre au téléphone une fois rangée à 44 px
par les règles d'interrupteur du téléphone (`styles-iphone.css`) — corrigé (la rangée suit son texte) avant la capture finale.

## 5. Ce qui reste (pas fait ici)

- `ecran-immobile` : les 5 bouges d'Aujourd'hui sans copie (tuiles qui prennent leur pile et « Imprimer » quand les ventes
  arrivent : +64 px) — réserver la place de la pile demande de savoir s'il y aura des colis ; pas deviné ici.
- L'écran de démarrage lui-même (logo + barre, ~7 s au processeur ×4 sur réseau lent) : le temps vient du téléchargement du
  morceau `App` ; une coque dessinée en HTML (barre d'onglets + rangées) le rendrait plus court à l'œil — décision de design
  à proposer à Julien (l'écran choisi le 26 nov. est le logo).
