# 20 déc. 2026 — Ce que l’extension a rangé : le vol, les nombres, « Nouveau »

Julien : « je veux une animation… des achats, des annonces, des bordereaux, qui sont envoyés dans
l’application. Avec le petit commentaire du robot… on voit tout ça se répartir dans les différents
onglets… en surbrillance… pour faire une distinction entre ce qui a été ajouté et ce qui était déjà là ».

## Ce qui est livré
- **À la réouverture** : si le journal de l’extension (`capte_journal_{navigateur}`, déjà lu par
  `src/capteNotif/FeuilleArrivee.jsx`) porte des entrées plus récentes que la mémoire « vu » de
  l’appareil, une couche non modale (`role="status"`, `pointer-events:none`, jamais une feuille ni un
  dialogue — Julien a refusé les feuilles qui s’ouvrent seules les 4 et 8 déc.) montre la phrase du
  robot et jusqu’à 6 cartes (photo, nature, titre), qui volent ensuite vers l’icône de LEUR onglet
  (`lienDe` de `capteNotif/arrivee.js`), où un petit nombre se pose.
- **En direct** : l’île de CapteNotif annonce déjà chaque capture (une île par lot) ; pour ne pas
  l’annoncer deux fois, la couche ne vole pas : les nombres se posent sur leurs onglets avec un pouls
  et le surlignage attend dans l’écran (décision de coordination du 20 déc. : une île par événement).
- **Dans l’écran** : les éléments arrivés depuis la dernière visite de CET onglet portent un contour
  à l’accent et l’étiquette « Nouveau » ; Achats les met en tête. Vus quand une rangée « Nouveau » est
  restée 3 s À L’ÉCRAN (ou toutes défilées au-dessus) : le surlignage s’efface, le nombre de l’onglet part.
  Une rangée jamais montrée (plus bas) garde son « Nouveau » ; aucune rangée trouvée en 12 s ⇒ l’onglet
  ouvert vaut vu.
- **Mouvement réduit** : aucun vol ; les nombres et le surlignage restent.

## Les règles tenues
- « Nouveau » se PROUVE : une entrée du journal (identité `p`, `c`, `s`, `id`) plus récente (`t`) que
  la mémoire « vu ». Jamais par ressemblance. Mémoire absente ⇒ posée en silence, rien surligné.
- Mémoire sur l’appareil seul (`vrm_arrivees_vu`, `vrm_arrivees_onglets`, try/catch partout) ; rien
  n’est écrit en base ; aucune lecture Supabase en plus (les détails des cartes ne viennent que des
  lignes déjà en mémoire, `lireCopieSansLecture`).
- Code : `src/arrivees/arrivees.js` (règles pures + mémoire), `src/arrivees/Arrivees.jsx` (couche,
  nombres, surlignage), `src/arrivees/arrivees.css`.

## Preuve
Banc `scripts/bancs/arrivees-extension.cjs` (390 sombre tactile et 1512 sombre, puis mouvement réduit) :
avant/après sur une base inventée (2 achats, 3 annonces, 1 bordereau). Le rechargement du banc est une
vraie réouverture : le cache de session de 3 min des listes (`vrm_acct_cache`) est vidé, comme dans
un onglet neuf.

## Limites connues
- Annonces et Ventes sont surlignées là où leurs rangées portent l’identité (`data-eg-article`,
  `data-vn-rang`) ; seul Achats réordonne (en tête).
- Une réouverture dans les 3 min sert les listes du cache de session : les nouveautés y sont
  annoncées, et surlignées dès que la liste relue les montre.

## 21 déc. — le mouvement, et les arrivées de Kops
### Le mouvement (`src/arrivees/mouvement.js`)
- Des ressorts, jamais `linear` ni le `ease` par défaut : l’oscillateur amorti de l’île
  (`src/natif/ile.js` `ressort`) rendu en CSS `linear()` (repli `cubic-bezier(0.23,1,0.32,1)`), tous
  posés en moins de 600 ms — vol (z 0,9 · w 14), entrée (z 0,8 · w 18), bosse (z 0,5 · w 24).
- Les cartes et les rangées « Nouveau » arrivent l’une après l’autre (40 ms) ; le nombre d’un onglet
  défile (l’ancien chiffre monte, le nouveau arrive d’en dessous, au plus 5 valeurs intermédiaires) ;
  la carte qui atterrit fait une petite bosse sur l’icône de son onglet ; « Nouveau » apparaît en fondu
  d’en dessous puis se pose.
- Transform et opacité seulement (propriétés `translate` / `scale` séparées : elles se composent avec
  le `transform` de la feuille de style). Chaque mouvement d’un élément remplace le précédent du même nom.
  Mouvement réduit : fondus seuls, aucun déplacement.
- « Nouveau » ne couvre jamais un texte : en bas à droite, sinon en haut à droite, sinon la diode seule
  dans la marge gauche (le mot reste lu par les lecteurs d’écran). Une rangée qui est elle-même une carte
  (les conversations Kops) garde sa forme : le voile ne déborde pas.

### Kops (captation seule : ni robot, ni fête — sa demande du 21 déc.)
- Kops n’écrit rien dans le journal de l’extension : l’app compare les identités des lignes qu’elle lit
  DÉJÀ à celles vues sur CET appareil (`vrm_arrivees_kops`, localStorage) — `diffKops` / `noterKops`
  dans `src/arrivees/arrivees.js`. Lignes `_t3` seulement (V-Tools ne compte pas).
  - achats (`harvest_*_achats_tiers_t3` → `achats`, clé `tx:N` / `item:N`) ⇒ Achats : clé jamais vue,
    ou achat connu dont `disponible` vient d’apparaître (arrivé au point) ;
  - comptes (même ligne → `comptes[*].id`, chiffres) ⇒ Mes comptes (`vintedaccounts`) ;
  - conversations (`harvest_*_messages_tiers_t3` → `conversations`, clé = n° de conversation) ⇒
    Messages : jamais vue, ou `maj` plus récent que celui vu ici.
- Accrochée aux lectures existantes (`lireLignesTiers` dans App.jsx, la lecture de `MessagesKops`) :
  aucune lecture de plus, rien écrit en base. Première lecture d’une sorte = mémoire posée en silence ;
  relecture identique = rien.
- La couche d’un lot Kops dit « Kops : N nouveautés rangées. », sans robot. Les 20 premières secondes
  après l’ouverture valent « au retour » (le vol), ensuite « en direct » (nombres et bosse seuls).
- Formats convenus avec l’agent de la captation Kops (`claude/kops-tout-21dec`) : ne pas renommer
  `disponible`, `maj`, ni sortir les points relais des enregistrements d’achat sans adapter `diffKops`.
- Limite : les conversations Kops ne sont lues qu’à l’ouverture de Messages ; une nouvelle conversation
  s’y voit « Nouveau », mais ne vole pas à l’ouverture de VRM (il faudrait une lecture de plus).
- Banc `scripts/bancs/arrivees-kops.cjs` (390, 1512, mouvement réduit).

## 21 déc. (soir) — « Nouveau » jusqu’à ce qu’il l’ait VU, sur tous ses appareils

Julien : « dès qu’on a des nouvelles données qu’on n’avait toujours pas vues, ça doit être en
surbrillance. Que ce soit nouveau compte Vinted, nouvel achat, nouvelle vente, nouveau message, etc. »

- **Vu** = la rangée est restée à moitié visible environ 1 s (IntersectionObserver, sous la barre du
  haut et au-dessus de la barre du bas ; une rangée plus haute que l’écran : la moitié de l’écran), ou
  il l’a touchée. Alors ELLE SEULE s’efface en fondu (opacité du voile et de l’étiquette, 600 ms ;
  mouvement réduit : tout de suite) et le nombre de l’onglet descend. Ouvrir VRM ou l’onglet ne vaut
  jamais « vu » ; plus aucun « l’onglet entier vu après 3 s », plus aucun « rien trouvé en 12 s ».
- **La mémoire** `vrm_nonvus` est dans `SYNC_KEYS` (la ligne `main`) : `{ n: { clé: nouveauté },
  v: { rangée: heure du regard } }`. Fusion à trois voies sous-clé par sous-clé (`src/fusionNuage.js`) :
  deux appareils qui ajoutent ou voient en même temps ne s’écrasent pas. Une RANGÉE vue (`rangeeDe` :
  un bordereau et sa vente, une offre et sa conversation, le même achat lu par Kops, l’extension ou la
  liste) ne revient jamais. Bornes : 800 pas vues, 3 000 vues, 14 j / 30 j. Les regards se groupent
  (1,5 s) : une écriture de `main` pour plusieurs rangées vues (égress, CLAUDE.md §4.4).
- **Les mémoires « ce qui arrive »** restent sur CET appareil (localStorage) : journal (`vrm_arrivees_vu`),
  Kops/V-Tools (`vrm_arrivees_kops`), listes d’écran (`vrm_arrivees_listes`). Première lecture d’une
  source = silence. Une nouveauté déjà VUE sur un autre appareil ne vole pas.
- **Sources** : journal (Vinted, Leboncoin, Vestiaire : achats, annonces, ventes, bordereaux, messages,
  offres — conversations par `data-conv` / `data-lbc-conv` / `data-vc-conv`) ; Kops ET V-Tools (`_t2`,
  `p: 'vtools'`) ; Mes comptes (chaque site, par identifiant, une fois TOUTES les sources lues) ; Ventes
  (eBay, liste « à envoyer » lue en entier) ; Achats (toutes sources, dont les e-mails, par SA clé, et
  seulement datés après le premier regard de l’appareil : une source lue plus tard ne fait rien surligner).
- **Limites dites** : une annonce eBay/Leboncoin/Vestiaire nouvelle n’est « Nouveau » que si le journal
  de l’extension la dit (pas de liste d’annonces des autres sites branchée) ; un compte sans identifiant
  (pseudo seul) ne désigne aucune rangée, il ne compte pas ; une vente eBay déjà expédiée avant d’avoir été
  lue n’est pas vue « à envoyer ».
- Banc `scripts/bancs/arrivees-nonvus.cjs` : la matrice sorte × source, deux appareils qui partagent la
  ligne `main` (`routeMain`, PATCH conditionnel sur `rev`).
