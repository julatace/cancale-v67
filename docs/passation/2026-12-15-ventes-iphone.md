# 15 déc. 2026 — Ventes sur iPhone : les six défauts des captures de Julien (ventes-iphone)

Deux captures iPhone de Julien (prod, mode sombre, 390 px, 15 déc. 13 h 33, après #2091) : « Terminées » et « Annulées ».
Chaque défaut a été retrouvé dans le vrai code, sa cause nommée, corrigé, et rejoué par un banc
(`scripts/bancs/ventes-iphone-15dec.cjs`, 390 px tactile sombre et clair avec les zones sûres d'un iPhone, 1512 px sombre et clair).

| # | ce qu'on voyait | cause | correction |
|---|---|---|---|
| D1 | la rangée des sites coupée en deux dans la hauteur ; V et VC allumés tous les deux | les pilules (44 px, marges −4 px) débordaient du défileur de 36 px ; `overflow-x: auto` rend aussi l'axe vertical défilable, iOS le faisait rebondir. Le choix retenu « Vinted, Vestiaire » couvrait CHAQUE site présent sous Annulées | défileur : marges intérieures 6 px compensées, `overflow-y: hidden`, `overscroll-behavior: contain`, `touch-action: pan-x` (v4.css et inventaire.css). `sitesEffectifs` : chaque site présent coché = « Tous » (une seule pilule allumée ; le choix retenu n'est pas réécrit) |
| D2 | Tous 2176 ≠ V 2172 + LBC 3 ; Terminées 2173 ; « Toutes · 2 496 » muet | les cases comptent avec le filtre des sites (V + VC) ; la barre compte tous les sites ; la pilule VC cochée était hors de l'écran, sous le fondu ; les cases dédoublonnaient par `cle`, les pilules non | une règle : les pilules dédoublonnent comme les cases ; la pilule cochée est amenée à l'écran (`montrerChoix`) ; un filtre posé est DIT sous les cases (« Vinted, Vestiaire seulement ») ; « Toutes · N » (la somme des quatre cases) est suivi du filtre posé — « Toutes les ventes » a été essayé puis retiré : avec « au moins N » et « Pourquoi ? » la ligne passait sur deux lignes pendant la lecture (CLS de l'onglet 0,008 → 0,041 au banc `cases-fixes`) ; une vente sans site connu se montre (« Sans site N »), jamais perdue |
| D3 | la case choisie à moitié hors champ, une demi-case dans la gouttière | la rangée des cases, dans la liste, était rentrée (marge 6 + 16) : les cases commençaient à 44 px et se coupaient à 22 ; rien n'amenait la case choisie à l'écran | rangée d'un bord à l'autre (marge négative de la gouttière) ; `src/natif/defileChoisi.js` (`montrerChoisi`) amène la case choisie entière, au repos sur un début de case ; fondu du bord qui défile (`data-defile-bords`) |
| D4 | la date coupée en bout de ligne | la date venait en dernier | la date d'abord ; le mot d'état qui répète la case est retiré (« Terminée » sous Terminées) ; sous une case où il dit autre chose (« Suspendue » sous Retours), il passe à la ligne, jamais coupé |
| D5 | aucun N° sur les ventes Vinted, un N° sur celles de Vestiaire | `VentesToutes` écrivait `num: ''` pour Vinted | Comptabilité publie le N° de chaque vente lu par `numeroVente` (la seule lecture par identité) dans `src/ventes/numerosVentesPub.js` (non publié · pas su · lu) ; la liste l'affiche, « N° ? » quand l'identité ne donne rien, rien tant que ce n'est pas lu. Jamais le titre. Les autres sites aussi : une vente Leboncoin, eBay (SKU qu'aucune fiche ne porte) ou Vestiaire sans N° par identité dit « N° ? » au lieu d'un blanc (banc `navigation-tache` D relu sur `data-vt-num`) |
| D6 | une vente « Suspendue » sous Annulées | `ventesAnnulees` range le motif `suspendue` (Vinted 430 « Transaction suspendue ») en sorte « annulée » | `caseDeVente` : `suspendue` ⇒ Retours et litiges (un litige : rien n'est encore rendu) ; l'argent garde sa propre règle (toujours hors Vendu) |

## Preuves
- Banc : 100 OK / 0 KO sur les quatre vues. Sur l'arbre d'origine/main (build d'avant, `BANC_DIST`) : 50 KO, D1 à D6 rouges.
- Mutations (chacune rebâtie, banc rejoué) : tout-site ≠ « Tous », N° Vinted vide, suspendue ⇒ Annulées, défileur sans `overflow-y`, case choisie jamais amenée, date remise en dernier : chacune rougit.
- Captures regardées : `tel-sombre-annulees`, `tel-sombre-terminees`, `tel-sombre-retours`, `tel-terminees`, `ordi-sombre-annulees`.

## Ajout du soir — revue A (#2109)
La revue « parfaite » A a relevé sur Ventes à 390 : « Annulées » coupé à droite dans les cases, la loupe touchée une 2e fois qui ne
fait rien, la pastille « Comptes Tous ».

| défaut | cause | correction |
|---|---|---|
| une case coupée au bord (« Annul… ») | une ligne de quatre pilules de 44 fait ~640 px pour 346 : elle défilait de côté, la dernière toujours coupée | les cases PASSENT À LA LIGNE (deux lignes à 390 en français), dans la gouttière de 22 ; plus de défilement ni de fondu ; le nombre garde sa place réservée (deux chiffres) |
| la loupe ne refermait pas | `vrm:vn-chercher` posait `cherche = true`, toujours | la loupe bascule ; refermée, le mot tapé part avec elle (aucun filtre caché) |
| « Comptes Tous » | la valeur au repos était écrite à côté du nom | sans choix : « Comptes » seul (« Tous » reste dans `aria-label`) ; un choix posé se lit à côté |

Banc : D3 réécrit (les quatre cases entières dans la gouttière, la rangée ne défile pas), D7 (« Comptes » seul), D8 (la loupe ouvre puis referme).

## Geste de Julien
Aucun.
