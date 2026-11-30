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
