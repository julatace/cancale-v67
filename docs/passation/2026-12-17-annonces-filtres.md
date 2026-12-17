# 17 déc. 2026 — Annonces : filtrer par marque, taille, couleur ; trier par prix, compte, plateforme

Branche `claude/annonces-filtres-17dec`.

Julien : « dans Annonces, je veux pouvoir filtrer par marque. Tu prends les marques des annonces Vinted, PAS les marques
des titres, les marques qui figurent sur les annonces ; les tailles, les couleurs. Et les prix : trier par prix croissant,
décroissant, par compte, par plateforme aussi. Il faut que ce soit très bien fait […] beaucoup plus intuitif. »

## Ce qui est mesuré (forme des données)

| site | marque | taille | couleur | prix |
|---|---|---|---|---|
| Vinted (dressing) | `brand` (texte) ou `brand_title`, parfois `brand.title` / `brand_dto.title` | `size` / `size_title` | `color1` / `color2` (texte ou `{title}`), parfois `null` | `{ amount, currency_code }` (aplati par `mapWardrobeItem`) |
| Leboncoin (`lbc_listings`) | absente | absente | absente | nombre |
| eBay (`ebay_listings`) | absente (pas d'« item specifics » relus) | absente | absente | nombre |
| Vestiaire (`vc_listings`) | absente | absente | absente | nombre |

Seul Vinted porte une marque, une taille et une couleur STRUCTURÉES aujourd'hui. Les autres sites passent par les mêmes
lecteurs (`marqueLue`, `couleursLues`) : le jour où un champ y apparaît, il est lu sans rien changer.

## La règle (`src/articles/facettes.js`, pur)

- Valeurs lues **uniquement** sur les champs (`annonce.marque`, `taille`, `couleurs`), Vinted d'abord ; **jamais le titre**.
  Une marque écrite seulement dans un titre (« Salomon XT-6 », marque vide) va dans « Non renseignée », comptée.
- Clé = texte NFC, espaces resserrés, minuscules, apostrophes unifiées : « Nike », « nike », « NIKE » = une puce ; le
  libellé affiché est l'orthographe la plus fréquente.
- **ET entre sections, OU dans une section.** Les nombres d'une section ignorent SON propre choix (facettes classiques) ;
  une valeur cochée reste visible même à 0.
- Les facettes s'appliquent APRÈS la plateforme et le compte (`modeleSC` → `modeleF` dans `AnnoncesEgalite.jsx`) ; les
  valeurs viennent de l'article entier (par identité), donc filtrer « Leboncoin » ne fait pas perdre la marque lue sur Vinted.
- Tri : `trierParPrix` sur le montant (nombre), **sans prix à la fin** dans les deux sens ; `trierParCompte`,
  `trierParPlateforme` (Vinted, Leboncoin, eBay, Vestiaire), stables.
- Mémoire : `localStorage` `vrm_annonces_facettes`, lecture/écriture sous try/catch (par spectateur, pas synchronisé).
  Le tri passe par la synchro existante (`annonces-tri`, `src/repriseSynchro.js` : `account`, `platform` ajoutés).
- Pastilles de couleur : teintes d'aperçu ADOUCIES (la palette refuse bleu vif, orange, violet, rouge franc) ; couleur
  inconnue ⇒ rond vide cerclé, jamais une couleur inventée.

## L'écran

- Téléphone : « Filtrer » (rond 44 px, pastille du nombre de filtres) à côté de la recherche — le rond « Filtres » du
  haut est retiré (même `data-ad-v4-rond-filtres`). La feuille : Plateforme · Compte · Marque (recherche au-delà de
  12 marques, 12 premières + « Voir les N ») · Taille · Couleur, puis État / Trier / Ancienneté / Photo comme avant ;
  « Voir N annonces » en pied, le nombre dit une fois.
- Sous le titre, une rangée FIXE de 44 px : les filtres posés en puces « Nike × », « Tout effacer », et le tri à droite
  (Plus récentes, Prix croissant, Prix décroissant, Par compte, Par plateforme, …). La liste ne bouge pas quand on pose
  un filtre.
- Ordinateur (1512) : bouton « Filtrer » dans la barre du tableau, puces posées à côté, même feuille (560 px) ; le
  tri reste celui des colonnes (Prix, Site ajouté).
- Aucun filtre ne donne rien ⇒ « Aucune annonce » + « Tout effacer ».
- La feuille est chargée à la demande (`lazySur`).

## Preuves

- `node scripts/audit-annonces-facettes.cjs` : 24 verts ; `--prouve` : 5 mutations (titre lu, OU→ET, casse, prix absent
  en tête, objet non lu) rougissent toutes. 2 000 articles / 150 marques en ~110 ms.
- `scripts/bancs/annonces-facettes.cjs` (390 et 1512, sombre et clair ; mixte, 2 000 annonces, 0 annonce) : F1–F8, 139 verts
  sur le lot complet ; le seul rouge (F7, 2 000 annonces à 390 : le toucher « Tout effacer » attendu 4 s sur une machine
  saturée) est repassé vert avec une attente de la liste (appliqué en 572 ms). « Rouge avant » : origin/main n'a aucun
  `[data-af-filtrer]` (F1 rougit d'entrée).
- Pas lancés (machine saturée, file d'attente d'une heure par banc) : `budget-vitesse`, `annonces-filtres`, `annonces-actions`,
  `navigation-tache`, `choix-compte` — aucun plafond touché ; à lancer par la CI.
- Le rond « Filtres » du haut est remplacé par « Filtrer » à côté de la recherche (même `data-ad-v4-rond-filtres`) ; la ligne
  « un article sur deux sites » se décide sur les nombres SANS facettes (`plusieursFixe`, `BarreSitesComptes`) pour que la liste
  ne bouge pas ; à l'ordinateur le pied de la feuille dit « Voir les annonces » (le tableau compte des RANGÉES par compte, un
  nombre d'articles le contredirait).
- Audits verts : boutons, couleurs-anciens-écrans, style-vintex, violet, rouge-doublon, traduction, identite,
  quoi-de-neuf, icones, article-pas-paire, has-non-sujet.

## Geste de Julien

Aucun.

## Revue du coordinateur (17 déc., après-midi)

- 390 : le tri a SA ligne fixe (44 px, à droite) ; les filtres posés passent à la ligne, tous visibles, « × Tout effacer » en
  dernière puce (la liste descend d'une ligne quand on pose un filtre : choix assumé, les puces cachées derrière un fondu étaient pires).
- 1512 / 1280 : les puces posées vivent sous la barre d'outils (`apresOutils` de `TableauTravail`) ; la barre d'Annonces passe à la
  ligne à toute largeur d'ordinateur (avant : seulement sous 1400) — « Nouvel article » n'est plus coupé à 1512.
- « Filtrer » de l'ordinateur : plus d'`aria-pressed`, l'état = la pastille seule (le nombre dit au lecteur d'écran) ; le banc ôte le
  focus clavier avant ses captures.
- Banc : 196 verts (390, 1512, 1280 ; sombre et clair). Nouveaux contrôles : chaque puce posée entière à l'écran, « × » dernière, rien
  de coupé au bord droit de la barre d'outils, le tri garde sa place. Juste après un rechargement, le premier toucher sur « × » peut
  tomber pendant l'arrivée de la liste (le banc le dit et retouche) ; une sonde (`SONDE=1`) montre qu'une fois la page posée, les
  filtres tiennent et un seul toucher suffit (586 ms).

## Revue du coordinateur, 2e tour (17 déc., fin d'après-midi)

- **« Nouvel article » monte dans l'île du titre** (ordinateur), à côté de la cloche : `.sb-touche.n-af-publier-tete`, icône +,
  posé par portail dans le slot de la barre du haut (`BarreHautSlot`, lu par `AnnoncesEgalite`, prop `slotTete` de la vue ;
  sans slot — écran gardé caché, tablette — il reste dans la barre d'outils). La barre d'outils d'Annonces tient sur UNE ligne
  à 1280 et 1512 ; elle ne passe à la ligne qu'entre 1024 et 1279 px (`v4-annonces.css`).
- **390** : une seule rangée qui passe à la ligne — les puces, « × » en dernière, puis le tri poussé à droite (`margin-left:auto`,
  `.n-af-actifs { display: contents }`) : il tient à droite des puces quand il y a la place, il descend seul sinon. Plus de
  ligne de 44 px réservée au tri au-dessus des puces (le trou de 70 px).
- **Le premier toucher sur « × » ignoré après un rechargement — la cause** : la COPIE de l'écran (`src/CopieEcran.jsx`,
  « affichage instantané ») tient la place de l'écran vrai pendant sa relecture ; elle est INERTE et elle avait été prise sans
  filtre (ou avec des puces copiées). Le toucher tombait sur la copie : rien. Correctif : une copie d'Annonces n'est jamais
  peinte quand des filtres sont posés, ni quand elle en portait (`copieDAutreCase`, `src/achats/caseAchats.js`, lu par la
  coque ET par la peinture d'avant React) ; et poser un filtre périme la copie pour la visite (`vrm:copie-perimee`).
- **Banc** : F7 ne retouche plus — un seul toucher dès que le « × » est visible, aucun délai de confort ; nouveaux contrôles F9
  (« Nouvel article » dans l'île à ≤ 16 px de la cloche ; barre d'outils sur une ligne, aucun outil seul, à 1512 et 1280) et
  F5 (tri sur la ligne des puces, collé à droite ; pilules → puces 8 à 16 px). Rouge sur le code d'avant le correctif
  (`git archive b76a19e5a8`, banc lancé depuis cet arbre) : « ❌ F7 390 : UN toucher sur « × » dès son apparition efface
  tout (15 006 ms) — remonte: true » (le « × » touché était celui de la copie) ; après le correctif : vert à 390, 1512 et 1280
  (75 à 160 ms). Le banc attend 9 s sur l'écran filtré avant de recharger : le temps qu'une copie soit prise sur le code d'avant.
- À 390, avec des puces posées, le tri se resserre en un rond de 44 (son nom reste dit au lecteur d'écran) pour tenir à droite
  des puces ; sans puce il garde son nom. Pilules → puces : 14 px vus. Sous 1440, « Tout l'écran eBay » se dit par son icône
  (nom au survol) : la barre tient sur une ligne à 1280.
- (#2209, « plus de contours ») Les puces posées, le « × » et les puces de la feuille n'ont plus de trait : un fond calme
  (encre 8 % sur la surface). Banc après le merge de main : 114 verts (390/1512, sombre et clair).
