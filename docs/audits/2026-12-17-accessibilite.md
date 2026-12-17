# Audit d'accessibilité (WCAG 2.1 AA) — 17 décembre 2026

Audit en **lecture seule** sur `main` à `d167ea24`. Aucun code changé, aucune base touchée, aucun site contacté.
Toutes les mesures ont été faites sur le vrai `dist/` avec des **données inventées** (socle `scripts/bancs/_a11y.cjs`,
base `_base-volume` / `ecrans-verre-2`), garde réseau active. J'ai regardé chaque capture citée ici.

⚠️ **Toutes les mesures ci-dessous ont été faites avec `BANC_DESIGN_V2=defaut`**, c'est-à-dire sur le design que voient
les vendeurs. Sans cette variable, `scripts/bancs/_garde-reseau.cjs` pose `vrm_banc_dom_ancien=1` et l'app rend le DOM
d'avant le 17 nov. Une première passe s'était faite ainsi par erreur : j'ai tout relancé et revérifié chaque constat.
Aucun constat de la première passe ne tenait au seul DOM ancien. En revanche, **les bancs d'accessibilité qui étaient
verts sur le DOM ancien sont rouges sur le vrai design** (voir le tableau et A-18).

Gravité : **S1** bloque ou trompe · **S2** fait hésiter ou se contredit · **S3** finition.
« confirmé » = mesuré sur l'app rendue (ou sans ambiguïté à la lecture du code, et dit comme tel) · « plausible » = lu
dans le code, pas rejoué.
« **en cours ailleurs** » = zone en reconstruction par un autre chantier (Mes sites, onglet Vinted, Republier, robot,
accompagnement, filtres Annonces, statistiques, URSSAF, favoris/automatismes, interrupteurs, chargement) : constaté,
à transmettre, pas à corriger ici.

---

## En bref

Le socle est bon (fenêtres, mouvement réduit, noms des interrupteurs, cibles de 44 px au téléphone), mais **sur le vrai
design, les bancs d'accessibilité ne sont plus verts**. Ils passaient parce qu'ils jugeaient le DOM d'avant le 17 nov.
Ce qui compte le plus :

1. **Connexion (S1)** : en sombre, on ne voit pas où taper son e-mail ni son mot de passe.
2. **Leboncoin et Vestiaire (S1)** : au clavier, impossible d'ouvrir la fiche d'une annonce.
3. **Ma journée (S2)** : les vignettes des ventes et des sites sont des boutons déguisés en « élément de liste ».
   VoiceOver ne dit pas qu'on peut les toucher.
4. **Un seul jeton gris (S2)** : en sombre, il rend illisibles les jours de la semaine de Ma journée, les textes d'aide
   des champs et les compteurs des segments. Une ligne à changer règle les trois.
5. **Les bancs (S2)** : la CI juge un DOM que personne ne voit. Il faut passer `BANC_DESIGN_V2=defaut` aux bancs
   d'accessibilité et mettre à jour leurs sélecteurs (A-12).

---

## Ce qui a été lancé

| contrôle | portée | résultat |
|---|---|---|
| `accessibilite.cjs` (axe-core 4.14, 44 px, feuilles, contraste mesuré sur les pixels, tabulation) | 17 écrans + 5 feuilles, 390 tactile, clair et sombre | 161 ✅ · **8 ❌** (A-18, A-19, A-12) ; 171 ✅ · 0 ❌ sur le DOM ancien |
| `accessibilite.cjs` | idem, 1512 | 157 ✅ · **9 ❌** (A-18, A-19, A-16, A-12) ; 168 ✅ · 0 ❌ sur le DOM ancien |
| `accessibilite-clavier.cjs` (zoom 200 %, clavier seul) | tous les écrans principaux | 208 ✅ · **13 ❌** (A-21, A-16, A-12) ; 221 ✅ · 0 ❌ sur le DOM ancien |
| `accessibilite-contrat.cjs` (fenêtres : nom, focus piégé, Échap, focus rendu ; gestes au clavier ; mouvement réduit) | G, H, I, J | **104 ✅ · 0 ❌** |
| `accessibilite-feuilles.cjs` | feuilles et sous-écrans | 49 ✅ · **6 ❌** (le banc ne trouve plus 2 accès, voir A-12) |
| `accessibilite-constats.cjs` (ce qu'axe ne voit pas) | F1–F13 | 10 ✅ · **9 ❌** (A-1, A-5 ; 5 contrôles ne trouvent plus leur cible, voir A-12) |
| `lisible-partout.cjs` (`HORS=aucun`, `BASES=leger`) | tous les écrans et sous-écrans, 390 et 1512, clair et sombre | 97 contrastes, 11 icônes, 10 textes coupés, 8 contenus sous la barre (A-4, A-9, A-10, A-14, A-15) |
| **Sonde de cet audit** (script jetable, pas commité) | 25 écrans, dont ceux que les bancs n'ouvrent pas : Mes comptes, Connexions, espace eBay, Leboncoin, eBay, Vestiaire, Republier, Extension, Automatismes, Litiges, Menu ; 390 et 1512, clair et sombre | axe complet (moindres compris), interrupteurs (nom, état, taille), « on peut toucher mais pas tabuler », 60 tabulations à 1512 (contour visible à chaque arrêt), animations sans fin sous `prefers-reduced-motion` |

**Ce qui est sain (mesuré, à garder)** : tous les `role="switch"` rencontrés ont un nom ; aucune cible sous 44 px à 390 sur
les 25 écrans de la sonde (deux à Paramètres › Imprimante, A-20) ; aucune animation sans fin sous mouvement réduit ; à 1512, chaque arrêt de tabulation a un contour visible
(une seule exception plausible, A-16) et l'ordre va de la barre latérale vers l'écran ; titre de document par écran ;
niveaux de titres justes (Argent, Ventes, Paramètres) ; le volet de vente prend et rend le focus.

---

## Constats, du plus grave au moins grave

A-1 à A-17 sont classés par gravité. A-18 à A-21 viennent de la relance sur le vrai design ; A-18 (S2) se range
juste après A-7.

### A-1 · S1 · Connexion : les champs e-mail et mot de passe n'ont aucune limite visible — **confirmé**
- **Écran** : connexion (390 et 1512), surtout en **sombre**. Capture : `captures-accessibilite/01-connexion-sombre-390.png`.
- **Mesure** (`accessibilite-constats` F13) : limite du champ contre la carte **1,00:1 en sombre**, **1,15:1 en clair**.
  Il faut 3:1 (WCAG 1.4.11). En sombre, on ne voit que le texte d'exemple, flottant dans la carte.
- **Fichiers** : `src/design/studio-reste.css:113` (`border: 0 !important; box-shadow: none !important`) ; la règle
  `:117` qui devait poser `inset 0 0 0 1px var(--n-bord-controle)` ne s'applique pas à l'écran.
- **Reproduire** : se déconnecter, thème sombre, regarder « Adresse e-mail ».
- **Correction** : sur `.vrm-cx .vrm-cx-form input:not([type=checkbox]):not([type=radio])`, poser
  `box-shadow: inset 0 0 0 1px` avec ≥ 3:1 contre la carte. Valeurs : `#6E6E76` sur `#17171A` (3,54:1) en sombre,
  `#8A8A8A` sur blanc (3,45:1) en clair. Vérifier qu'aucune règle plus spécifique ne l'écrase (le `:117` actuel perd).
  Après la correction, `accessibilite-constats` F13 doit passer au vert.

### A-2 · S1 · Leboncoin : au clavier, impossible d'ouvrir la fiche d'une annonce — **confirmé**
- **Écran** : Annonces › Leboncoin (390 et 1512, clair et sombre). Capture : `captures-accessibilite/04-leboncoin-rangees-1512.png`.
- **Mesure** : la rangée `li.vrm-pf-rangee` affiche le curseur « main », un toucher ouvre la fiche (`role="dialog"`),
  mais elle ne contient **aucun élément joignable au clavier** (0 bouton, 0 lien, `tabIndex = -1`). Tabulation et Entrée
  n'atteignent jamais la fiche (WCAG 2.1.1).
- **Fichiers** : `src/AnnoncesLeboncoin.jsx:108` (la `<li>`) ; l'ouverture passe par la délégation
  `onClick={clicAvantSite}` sur la `<ul>` (`:101`, `src/paires/PaireAvantSite.jsx:50`).
- **Reproduire** : `?tab=annonces&site=leboncoin`, Tab jusqu'à la liste : aucun arrêt sur l'annonce.
- **Correction** : comme pour eBay (`button` « Fiche de l'annonce : modifier » + titre-bouton), mettre le titre de la
  rangée dans un `<button type="button">` qui ouvre la même fiche. La délégation sur la `<ul>` peut rester pour le toucher.
  Ajouter Leboncoin au banc `accessibilite-contrat` partie I (« ouvrir un article au clavier »).

### A-3 · S1 · Vestiaire : au clavier, impossible d'ouvrir la fiche d'une annonce — **confirmé**
- **Écran** : Annonces › Vestiaire (390 et 1512).
- **Mesure** : un toucher sur la rangée `li.vrm-vcx` ouvre la fiche (« N° 22 »). Le seul élément joignable au clavier
  est « Relier à Vinted », qui ouvre **une autre** feuille. La fiche reste hors d'atteinte (WCAG 2.1.1).
- **Fichier** : `src/ecrans/Vestiaire.jsx:432`.
- **Correction** : même geste que A-2 (titre dans un `<button>`), même ajout au banc.

### A-4 · S2 · En sombre, un seul jeton rend plusieurs textes illisibles — **confirmé**
- **Mesure** (`lisible-partout`, pixels) : `--n-v3-faible` vaut `#5C5C63` en sombre, soit **2,70:1** sur une carte
  `#17171A` et **2,96:1** sur la page `#0B0B0D`. Il faut 4,5:1. Il est utilisé pour :
  - les **jours de la semaine** sous le graphe de Ma journée (V S D L M M) et sous les bâtons : `src/natif/v4.css:33`,
    `:605`. Capture : `captures-accessibilite/02-journee-jours-sombre-390.jpg` ;
  - les **textes d'aide des champs de recherche** : « Chercher un réglage » (`src/natif/v4-parametres.css:32`, les
    11 catégories de Paramètres), « N°, modèle, taille » d'Annonces (`src/natif/v4-annonces.css:70`). Capture :
    `captures-accessibilite/05-parametres-recherche-sombre-1512.jpg` ;
  - les **compteurs des segments et pilules** (Messages « 9 », E-mails « 429 », « 1 000 ») : `src/natif/v4.css:239`.
- **Fichier source** : `src/natif/v3.css:69` (et `--n-v3-gt` à `:68`, même valeur).
- **Correction** : `--n-v3-faible: #86868D` en sombre (4,95:1 sur carte, 5,44:1 sur page). Le clair (`#6E6E76`, `:37`)
  est déjà bon. Garder `--n-v3-gt` si c'est seulement un trait (sinon, même valeur). Relancer `lisible-partout
  THEMES=sombre` et `sombre-ardoise`.

### A-5 · S2 · Interrupteur sur « non » : on ne distingue pas le rail de la carte — **confirmé** · *en cours ailleurs (interrupteurs)*
- **Écran** : Paramètres, Menu (« Cacher les montants », « Mode présentation »), Mes comptes, À distance. Capture :
  `captures-accessibilite/03-interrupteur-non-sombre-390.png`.
- **Mesure** (`accessibilite-constats` F3) : rail contre carte **1,48:1 en clair** (`#D4D4DA` sur blanc), **1,25:1 en
  sombre** (`#2A2A30` sur `#17171A`). Il faut 3:1 (1.4.11). La pastille grise se lit seule, mais pas la forme « interrupteur ».
- **Fichiers** : jeton `--n-v3-barre-trace` (`src/natif/v3.css:47`, `:79`), utilisé par `src/natif/v4-parametres.css:85`,
  `src/natif/v4-menu.css:55`, `src/aDistance/aDistance.css:214`.
- **Correction** : sur `.n-interrupteur:not(:checked)`, ajouter `box-shadow: inset 0 0 0 1.5px var(--n-bord-controle)`
  (≥ 3:1 : `#8E8E96` en clair 3,25:1, `#6E6E76` en sombre 3,54:1). Ne pas changer `--n-v3-barre-trace`, qui sert aussi aux
  graphes d'Argent.

### A-6 · S2 · Page Extension (« Brancher ») : l'état « Branché » n'est pas annoncé, et les étapes n'ont pas leur texte visible dans leur nom — **confirmé** (axe « serious », 28 nœuds)
- **Écran** : `?tab=extension` (390 et 1512, clair et sombre). Les bancs `accessibilite*` n'ouvrent pas cet écran.
- **Mesure** :
  - `aria-prohibited-attr` : `span.n-br-logo-coche[aria-label="Branché"]`. Un `aria-label` sur un `<span>` sans rôle est
    ignoré par VoiceOver : **le lecteur d'écran ne dit pas si le compte est branché** ;
  - `label-content-name-mismatch` (2.5.3) : `.n-br-pas-bouton` (« comptes », « serveur ») a un `aria-label` qui ne
    contient pas le texte affiché. Une commande vocale qui reprend le texte affiché échoue.
- **Fichiers** : `src/brancher/Brancher.jsx:99` (pastille), `:87-88` (étapes ; en `:88` c'est un `<div>` avec un
  `aria-label`, même défaut).
- **Correction** : pastille ⇒ `role="img"` + `aria-label`, ou un `<span className="n-lu-seul">` avec le mot, la coche en
  `aria-hidden`. Étapes ⇒ supprimer l'`aria-label` et laisser le texte visible faire le nom ; l'état va dans un
  `n-lu-seul` à l'intérieur du bouton. Ajouter `extension` à la liste `ECRANS` de `_a11y.cjs`.

### A-7 · S2 · Espace eBay : l'aide pas à pas porte un nom ignoré et prend tout le clavier — **confirmé** · *en cours ailleurs (accompagnement)*
- **Écran** : `?tab=espace_ebay` (390 et 1512). Capture : `captures-accessibilite/06-ebay-accompagnement-1512.png`.
- **Mesure** : `aria-prohibited-attr` sur `span.eba-points` (« étape 1 sur 3 » ignorée). À 1512, la tabulation ne
  trouve **qu'un arrêt** (« Suivant ») : la bulle piège le focus, ce qui est juste pour une fenêtre. À vérifier :
  qu'Échap la ferme et qu'elle est annoncée comme fenêtre (`role="dialog"` + nom).
- **Fichier** : `src/ebay/Accompagnement.jsx:70`.
- **Correction** : `role="img"` sur `.eba-points`, ou le texte « 1 sur 3 » en `n-lu-seul` ; vérifier Échap et
  `aria-modal` avec `accessibilite-contrat` partie G.

### A-8 · S2 · Un interrupteur « pas su » est annoncé « désactivé » — **plausible**
- **Fichier** : `src/composants/Ios.jsx:35` : `aria-checked={on === true}`. Quand `on` n'est ni vrai ni faux (`data-on="pas-su"`),
  le lecteur d'écran dit « désactivé ». C'est contraire à la règle §5 « pas su ne vaut pas non ».
  Utilisé notamment par `src/SecuriteComptes.jsx:104` (`reg.rodage`, encore inconnu au chargement).
- **Correction** : tant que l'état n'est pas lu, `aria-checked="mixed"` ou bouton `disabled` + `aria-describedby` vers
  « pas encore lu » ; jamais `false`.

### A-9 · S2 · Icônes seules trop pâles — **confirmé**
- `lisible-partout` (pixels), seuil 3:1 :
  - « Autres actions des factures » (Achats › Factures, Argent › Factures, 1512) : **1,44:1 en clair**, **1,68:1 en sombre**.
    `src/ecrans/Compta.jsx:1148` (`BoutonIconeV2`) ;
  - « Comptes : Tous » (pilule du filtre, Annonces 390) : **1,56:1 en clair**, **1,76:1 en sombre**,
    `src/natif/FiltrePlateformes.jsx` (`n-fsc-sec`) · *en cours ailleurs (filtres Annonces)* ;
  - bouton photo « Sans titre » de la fiche (390 sombre) : **2,45:1**, `src/natif/ecrans/Fiche.jsx:353`.
- **Correction** : couleur de l'icône = `--n-v3-gris` (gris de texte secondaire, ≥ 4,5:1 : `#6B6B73` en clair, `#8E8E95` en sombre), jamais un gris de filet.

### A-10 · S2 · Rétrospective de l'année : au clavier, on ne passe pas à la carte suivante — **confirmé à la lecture du code (non rendu)**
- **Fichier** : `src/ecrans/Comptabilite.jsx:34809-34810`. « Précédent » et « Suivant » sont deux `<div onClick>`
  sans rôle ni `tabIndex`, donc leur `aria-label` est ignoré. Seule la croix est joignable. Plus bas, `:34812`
  affiche « Touche pour continuer → » en dur (pas de `tr()`). L'écran « aucune vente » (`:34773`) se ferme seulement
  au toucher : pas d'Échap, pas de `role="dialog"`.
- **Correction** : deux `<button>` (ou ← → au clavier sur la fenêtre), passer par `ModaleAccessible`, texte par `tr()`.

### A-11 · S3 · Des petits verts et gris juste sous le seuil — **confirmé**
- Argent, « +5 % vs nov. au 17 » (clair) : **3,90:1** (`--n-v3-vert` `#1E8A52` sur `#F2F2F4`, `src/natif/v3.css:52`,
  `src/natif/v4-argent.css:256`). `#17784A` donne 4,91:1 et reste vert (§7 : vert = écart positif).
- « Tout va bien ? » (`param-tout-va-bien`) : « Pas de réponse » **2,29:1** (clair) et **2,16:1** (sombre),
  « Serveur » **3,58:1**. C'est sans doute le style « indisponible », mais c'est un **état à lire**, pas un bouton
  éteint : il doit faire 4,5:1. Voir `src/ToutVaBien.jsx` (`n-rangee-sous-texte`).
- E-mails (1512 sombre) : heures, comptes, « Commande » entre **4,12 et 4,49:1** sur `#1F1F23` (`src/boite-emails.css`).
  Messages (1512 sombre) : aperçu 4,06:1, « hier » 3,88:1, « Pour répondre, ouvre Vinted… » 3,32:1.
- **Correction** : aligner ces gris sur `--n-v3-gris` / le nouveau `--n-v3-faible` (A-4).

### A-12 · S2 · Des bancs d'accessibilité ne trouvent plus certains écrans : ces écrans n'ont pas été mesurés — **confirmé**
Un banc qui ne trouve pas sa cible n'échoue pas forcément : il rapporte « injoignable ». Ces écrans ne sont donc couverts
par aucun contrôle d'accessibilité :
- `accessibilite-feuilles` : le segment « Republier » d'Annonces (390) et le sous-écran « Imprimante et bordereaux » de
  Paramètres (toutes vues) ; le banc n'arrive plus à toucher ces éléments (fin du délai d'attente) ;
- `accessibilite-constats` : F2 (filet de la recherche), F4 (segment actif) et F12 (segmenté au clavier) ne trouvent plus
  leur cible (`null`, `trouve:false`). Le filet de la recherche et le segmenté au clavier ne sont donc plus mesurés ;
- `lisible-partout` à 390 : Annonces (liste Vinted, « dorment », menu, sélection, filtre des sites), Ventes et ses
  segments, menus d'Achats, loupe, profil, aide, factures d'Argent : « preuve absente » ou « étape pas jouée ».
- sur le vrai design, de nouveaux contrôles visent des choses qui n'existent plus sous cette forme :
  `accessibilite` C « Nouvel achat s'ouvre » (`?tab=achats&achat=1` ; la touche N, elle, ouvre bien « Nouvel achat ») ;
  `accessibilite-clavier` K3/K4 (« À trancher » n'est plus une feuille) et K2 Achats (le banc compte 37 arrêts sans
  entrer dans l'écran ; à la main, Tab y entre après la barre latérale) ;
- **la CI ne passe pas `BANC_DESIGN_V2=defaut`** à ces bancs : ils jugent le DOM d'avant le 17 nov., que personne ne voit.
- **Correction** : passer `BANC_DESIGN_V2=defaut` aux bancs d'accessibilité dans la CI (ou faire du design actuel le
  défaut de `_garde-reseau.cjs` pour eux). Mettre à jour les sélecteurs (`data-eg-*`, `data-v2v-seg`,
  `.n-segmente[role=radiogroup]` d'Argent).
  Faire échouer un banc quand un écran attendu est injoignable, au lieu de le compter comme vu.
  *Republier, filtres Annonces : en cours ailleurs.*

### A-13 · S3 · Stock 3D : les cases d'un meuble et le retrait d'un N° ne se font qu'au toucher — **plausible**
- `src/App.jsx:26726` (case `<div onClick>` qui ajoute), `:26729` (`<span onClick>` « Retirer le N° » de la case). Au
  clavier, on ne peut ni ranger ni retirer.
- **Correction** : `<button>` pour la case (nom : « Case 2 du tiroir 1, N° 5, 12 ») et pour la pastille du N°.

### A-14 · S3 · Du contenu reste sous la barre du bas au téléphone — **confirmé**
- `lisible-partout` (390, clair et sombre) : en bas de page, la dernière ligne d'E-mails (« Votre colis … est disponible »,
  « Chronopost · 01:45 ») et « ⓘ À quoi ça sert ? » d'Argent restent sous la barre d'onglets.
- **Correction** : `padding-bottom` du conteneur = hauteur de la barre + `env(safe-area-inset-bottom)` (comme les autres écrans).

### A-15 · S3 · Achats : « Contenu pas encore lu » est coupé à 1512 — **confirmé**
- `lisible-partout` (en route, à retirer, tous ; clair et sombre), `src/natif/ecrans/AchatsV3.jsx:106`. Le texte est
  rogné sans « … » ni `title`. La phrase qui explique un « — » est justement celle qu'il faut lire.
- **Correction** : `text-overflow: ellipsis` + la phrase complète dans « Pourquoi ? », ou la laisser passer à la ligne.

### A-16 · S2 · Achats et Paramètres (1512) : le champ de recherche n'a pas d'anneau au clavier — **confirmé** (Achats), **plausible** (Paramètres)
- Achats : `accessibilite` E4 (1512, vrai design) : « Chercher un achat, un N°… » (`input[data-av-cherche]`) n'a aucun
  contour quand il a le focus. On ne voit pas où l'on est (2.4.7). La sonde dit la même chose.
- Achats encore (`accessibilite-clavier` K2) : le `<select class="n-v3-pilule-choix">` « Priorité » reçoit le focus mais est
  invisible : l'anneau doit se poser sur sa pilule (`:has(select:focus-visible)` ou un drapeau).
- La sonde n'a trouvé ni `outline` ni `box-shadow` sur `input.vrm-champ-recherche-saisie` focalisé, ni sur ses 3 parents.
  Le banc `champ-recherche-un-contour` a déplacé l'anneau vers la pilule (14 déc.) ; il est peut-être peint autrement.
- **À vérifier** : Tab jusqu'à « Chercher un réglage » à 1512 et regarder.

### A-17 · S3 · Petits défauts de nom et de rôle — **confirmé (code)**
- Interrupteurs dont le nom contient l'état : « Bilan du mois par e-mail : activé » (`src/ecrans/Reglages.jsx:1729`,
  `:1780`, `:1823`). Le lecteur dit l'état deux fois, et le nom change à chaque toucher. Garder le nom fixe
  (`…titre`) ; `aria-checked` dit l'état.
- Pastille « eBay — pas lu » des filtres : `role="note"` mais curseur « main » sans rien derrière
  (`src/natif/FiltrePlateformes.jsx:115`, `:307`). Retirer `cursor: pointer` · *en cours ailleurs (filtres Annonces)*.
- Statistiques, détail d'un mois : la croix est un `<span onClick>×</span>` sans nom ni clavier (`src/ecrans/Stats.jsx:216`)
  · *en cours ailleurs (statistiques)*.
- Ventes manuelles (ancien écran `Sales`) : les cellules modifiables sont des `<span onClick>` (`src/ecrans/Compta.jsx:338`).
  Au clavier, on ne peut rien modifier. Mettre un `<button>` qui ouvre le champ.

---

### A-18 · S2 · Ma journée et À trancher : les vignettes des ventes et des sites sont des « éléments de liste », pas des boutons — **confirmé**
- **Mesure** (`accessibilite` sur le vrai design, 390 et 1512, clair et sombre ; axe `aria-allowed-role`, que le banc
  compte comme rouge) : `<button role="listitem">` sur les dernières ventes (`n-inventaire-case`) et sur les pastilles des
  sites (« Vinted · 2 ventes », « Leboncoin · 1 vente »). Le rôle remplace celui du bouton : VoiceOver dit « élément de
  liste » et ne dit pas qu'on peut toucher.
- **Fichiers** : `src/natif/Jeu.jsx:201` (vignettes, appelées de `src/natif/ecrans/Aujourdhui.jsx:931`),
  `src/natif/v4.jsx:336` (pastilles des sites). Le même motif existe ailleurs : `src/natif/Vignettes.jsx:38`, `:48`,
  `src/CarteVentes.jsx:149`, `src/designV2/ArgentMois.jsx:95`, `src/ImpressionSimple.jsx:89`, `src/ebay/ChoixPhotosVrm.jsx:118`.
- **Correction** : `<span role="listitem"><button …></button></span>` (le parent garde `role="list"`), ou enlever les
  rôles de liste. C'est ce que `src/ecrans/VentesToutes.jsx:543` a déjà fait le 11 nov.

### A-19 · S3 · Stock : le nom des rangées ne reprend pas le texte affiché, et un faux titre — **confirmé**
- 1512 : `label-content-name-mismatch` (axe « serious ») sur les rangées « Ranger N°5 · Salomon XT-6 noir taille 41 » :
  le nom (`aria-label`) ne contient pas le texte affiché dans la rangée. Une commande vocale qui reprend le texte
  affiché ne trouve pas le bouton (2.5.3). `src/stockV2/StockV2.jsx:891` (clé `sm.rangerNum`).
- 390 : `p-as-heading` : « Aucune étagère » est un `<p>` habillé en titre (`src/natif/v4.jsx:161`, `.n-v4-vide-titre`).
- **Correction** : retirer l'`aria-label` (le texte de la rangée fait le nom) et mettre « Ranger » en `n-lu-seul` en tête.
  Pour le vide : `<h3>` ou un style moins gras.

### A-20 · S3 · Paramètres › Imprimante (390) : deux choix trop petits et un libellé coupé — **confirmé**
- `lisible-partout` (390 sombre) : les choix « S » et « L » du texte du tampon (`button.n-segmente-choix[data-tampons-texte]`)
  font moins de 44 px. « Thermique · 10 × 15 cm » sort du segment par la droite. « Je dessine… » est à 3,56:1.
  Capture : `captures-accessibilite/07-imprimante-segments-sombre-390.jpg`.
- **Correction** : segment en deux lignes ou libellé court (« Thermique ») ; choix S/M/L à 44 px ; gris de l'attente en
  `--n-v3-gris`.

### A-21 · S3 · Statistiques : au zoom 200 %, 16 px sortent de l'écran — **confirmé** · *en cours ailleurs (statistiques)*
- `accessibilite-clavier` Z1 (vrai design) : `.vrm-finance-page.n-arg-v4page[data-stats-v4]` déborde de 16 px à droite
  à 756 px CSS. Du contenu est perdu (1.4.10).

---

## Couverture

| | 390 clair | 390 sombre | 1512 clair | 1512 sombre |
|---|---|---|---|---|
| Ma journée, Annonces, Ventes, Colis, Messages, Achats, Stock, Argent, À trancher, E-mails, Paramètres, Statistiques, Communauté, Organisation | axe + cibles + pixels | axe + pixels | axe + clavier + pixels | axe + pixels |
| **Vinted** (Annonces) | axe ; pixels injoignables (A-12) | idem | axe + clavier | axe |
| **Leboncoin** (Annonces, écran Leboncoin) | axe + sonde | axe + sonde | axe + clavier + sonde | axe + sonde |
| **eBay** (Annonces, écran eBay, espace eBay) | axe + sonde | axe + sonde | axe + clavier + sonde | axe + sonde |
| **Vestiaire** (Annonces) | axe + sonde | axe + sonde | axe + clavier + sonde | axe + sonde |
| Mes comptes, Connexions, Extension, Automatismes, Litiges, Menu, Republier | sonde | sonde | sonde + clavier | sonde |
| Connexion (déconnecté) | constats + pixels | constats + pixels | pixels | pixels |
| Zoom 200 % | `accessibilite-clavier` (écrans principaux) : aucun défilement latéral, rien hors écran, aucun texte rogné sans `title` | | | |
| Mouvement réduit | `accessibilite-contrat` J + sonde (25 écrans) : rien ne tourne sans fin | | | |

Pas mesuré dans cet audit : un vrai VoiceOver ou TalkBack (les noms ont été lus dans l'arbre d'accessibilité de Chrome),
et le Stock 3D rendu (A-13 vient de la lecture du code).

## Captures (données inventées)

`captures-accessibilite/` :
`01-connexion-sombre-390.png` (A-1) ·
`02-journee-jours-sombre-390.jpg` (A-4) ·
`03-interrupteur-non-sombre-390.png` (A-5) ·
`04-leboncoin-rangees-1512.png` (A-2) ·
`05-parametres-recherche-sombre-1512.jpg` (A-4) ·
`06-ebay-accompagnement-1512.png` (A-7) ·
`07-imprimante-segments-sombre-390.jpg` (A-20).
