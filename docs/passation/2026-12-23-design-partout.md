# 23 déc. 2026 — « Améliore les designs de partout » (agent design-partout)

Julien, 23 déc., sur deux captures eBay (privées, jamais versionnées) : « c'est pas normal d'avoir ça à ce niveau-là de
l'application… améliore les designs de partout en fait. Parce que même le côté pratique, c'est pas forcément très pratique. »
Puis, pendant le travail : « tout doit être personnalisable en fonction de l'utilisateur ; ils ne doivent pas voir de choses
débiles » et « tous les cas de figure doivent être envisagés… regarde ce que les applications parfaites font et fais pareil ».

Les deux écrans de ses captures (bloc eBay de la fiche, formulaire de publication eBay) sont traités par l'audit eBay
(acd1461ec8cbf49e5) : non touchés ici. Ce lot applique le même niveau d'exigence au reste.

Branche `claude/design-partout-23dec` (depuis `claude/train-app-6-23dec`). Banc : `scripts/bancs/design-partout.cjs`.

## 1. Méthode de l'inventaire

- Vraie app construite (`dist/`), **mode exemple** (`/?exemple`, données inventées de `src/exempleDonnees.js`, aucune requête
  ne sort), navigation par l'évènement `vrm:aller` (`?tab=` est ignoré à l'entrée de l'exemple, qui redirige sur Aujourd'hui).
- 27 écrans (`journee annonces ventes achats argent compta settings menu emails litiges garage communaute vintedaccounts trancher
  stockvinted semaine premierspas parrainage organisation messites masques leboncoin inventory extension connexions
  automatisations adistance dashboard`) × 390 tactile et 1512 × sombre et clair, 2 à 3 captures par écran (défilement de
  `.vrm-main`), plus des mesures automatiques (cibles < 44 px, textes tronqués, formes de bouton, pleins, débordement,
  boutons désactivés sans raison, paragraphes longs). Script et captures : scratchpad (non versionnés ; le dossier partagé a
  été vidé pendant la session par un autre agent — les captures « avant » ont été refaites par le banc, `SHOTS=`).
- Profils : FR Vinted (+ LBC/VC dans l'exemple), eBay seul (`scripts/bancs/ebay-seul.cjs`, captures), pays étranger vérifié
  dans le code par l'agent international (voir §4).

## 2. Inventaire, classé par gravité

| # | écran | défaut | critère | gravité | état |
|---|---|---|---|---|---|
| 1 | Statistiques (390) | « Par marque » collé au bord de l'écran (0 px), segment débordant à gauche, quand toute la page est à 22 px | contenu hors gouttière | haute | **corrigé** (D1) |
| 2 | Ventes (390) | l'anneau du délai (36 px « comme Kops ») rogné par deux parents de 20 px : il se lisait « ( 3 j ) », deux arcs autour du nombre — la date limite, info clé, illisible | texte/contenu coupé | haute | **corrigé** (D5) |
| 3 | Argent | carte « Tes ventes par année » en retrait de 22 px, plus étroite que ses voisines | alignement | haute | **corrigé** (D2) |
| 4 | Argent | « ⓘ » seul sur sa ligne sous les années (bouton muet) | bouton mort / incompréhensible | haute | **corrigé** (D3 : « ⓘ D'où vient l'estimation ? ») |
| 5 | Aujourd'hui | « Aucun bordereau à imprimer » dessiné comme un bouton plein grisé à 35 % (faux bouton, comme « Supprimée d'eBay » de sa capture) | bouton grisé sans raison | haute | **corrigé** (D6 : un état, ni aplat ni opacité) |
| 6 | Argent, Achats, Messages | l'état de lecture « Porte-monnaie en cours de l… » tronqué | texte coupé | moyenne | **corrigé** (D4 : deux lignes) |
| 7 | toutes (exemple, 390) | bandeau de l'exemple de 100 px sur CHAQUE écran (phrase et « J'ai déjà un compte · Me connecter » sur deux lignes) — c'est l'écran que voient les prospects | place perdue sous la tête | moyenne | **corrigé** (D7 : 72 px, « Me connecter » court, la phrase entière reste le nom accessible) |
| 8 | Menu | voyant « Extension éteinte » : trois ronds de comptes serrés (−9 px), diodes sur les initiales, liseré couleur de la page sur une carte | lisibilité | moyenne | **corrigé** (D8) |
| 9 | Mes comptes, Brancher VRM, Connexions, Aujourd'hui, Statistiques, Premiers pas | Leboncoin / Vestiaire montrés comme comptes reliés, ventes comptées par site, étapes à faire… alors que Mes sites et Annonces › Leboncoin disent « Bientôt » | contradiction d'état | haute | **transmis** à ae3f0f4dee02c0b18 (sites « Arrive bientôt ») |
| 10 | Achats (390) | tuiles de statut sur deux rangées, trois à « 0 », diode posée au-dessus du libellé | hiérarchie, bruit | moyenne | reste (choix du 22 déc. sur capture de Julien, CSS d'un autre lot en cours) |
| 11 | Aujourd'hui | la courbe « Vendu cette semaine » (7 jours) et, juste dessous, les bâtons « Jour · 7 derniers jours » : la même semaine dessinée deux fois | doublon | moyenne | reste (indicateurs demandés par Julien le 13–14 déc. ; à lui proposer : « Semaine » par défaut sous la courbe) |
| 12 | Ventes (390) | lien « Toutes · 4 » sous les pilules, à côté de « Tous ▾ » (sites) : deux « tous » différents | libellé ambigu | moyenne | reste |
| 13 | Communauté, Parrainage, Organisation (exemple) | « chargement impossible / pas lu » : l'exemple ne sert pas ces écrans, un prospect voit une erreur | état d'erreur dans la démo | moyenne | reste (données de l'exemple) |
| 14 | Mes comptes (1512) | colonne de 680 px à gauche, les deux tiers de l'écran vides | vide mal rempli à l'ordinateur | basse | reste |
| 15 | Stock Vinted | ancien écran de saisie « Ajouter un N° en ligne » + « l'ancienne liste… Annonces a pris le relais » | écran périmé | moyenne | reste (joignable par lien seulement) |
| 16 | Litiges | « Retours et litiges par modèle » : deux phrases grasses hors carte | plus d'une phrase visible | basse | reste |
| 17 | Organisation | sous-titre de deux lignes en 11 px | taille hors échelle | basse | reste |
| 18 | Brancher VRM | puce « Compte non iden… » tronquée, « Pas su » deux fois | texte coupé, doublon | basse | reste (écran de l'extension) |
| 19 | Aujourd'hui (exemple) | le toast « 2 notifications » descend SUR le bandeau de l'exemple | superposition | basse | reste (coque) |
| 20 | Premiers pas | bouton « › Brancher » (chevron devant le verbe) | forme de bouton | basse | reste |

Mesures automatiques notables (390 sombre) : aucun débordement horizontal ; cibles < 44 px seulement sur Aujourd'hui (3, les
cases de « Dernières ventes ») et À trancher (7) ; jusqu'à 8 « formes » de classes de bouton à l'ordinateur sur Argent et
Annonces (relais d'avant + natif : à juger à l'œil, la plupart dessinent les 4 formes).

## 3. Ce qui est fait (lot 1)

| fichier | quoi |
|---|---|
| `src/natif/v4-argent.css` | `.n-arg-v4page > .vrm-rep-pile` prend la gouttière de 22 px ; `.vrm-ca-par-annee .n-v4a-liste` sans la marge de 22 px des listes d'Annonces |
| `src/composants/CaParAnnee.jsx` | le repli porte son mot (`Pourquoi … ecrit`) |
| `src/natif/v3.css` | `.vrm-etat-lecture .n-v3-alerte-texte` sur deux lignes, jamais « … » |
| `src/natif/v4.css` | rangée de vente : `overflow-x: clip; overflow-y: visible` sur les deux lignes qui portent l'anneau ; `.n-v4-plein.is-etat` |
| `src/natif/v4.jsx`, `src/natif/ecrans/Aujourdhui.jsx` | `BoutonBlanc etat` : « rien à imprimer » SU (`rienSu`) est un état ; `panne` reste un bouton éteint avec sa raison |
| `src/GuideDemarrage.jsx`, `src/guide-demarrage.css`, `src/i18n/langues/*.js` | bandeau de l'exemple en grille au téléphone ; `exemple.bandeau.connexionCourt` (5 langues) |
| `src/etatExtension/voyant.css` | voyant « pied » : ronds −6 px, liserés couleur de la carte |
| `src/nouveautes.js`, `src/nouveautesLangues.js` | « Écrans plus nets : rien de coupé » |

Aucune règle métier touchée (identité, preuves, chiffres, plafonds) ; aucun texte retiré (le libellé long de « Me connecter »
reste le nom accessible et s'affiche à l'ordinateur).

**Références suivies** (`references-design`) : Statistiques et Argent → Wise/Mercury (une gouttière, des cartes alignées au
pixel, le chiffre puis sa liste) ; Ventes → Linear (la rangée dense garde chaque signe entier, rien ne déborde ni ne se rogne) ;
Aujourd'hui → Apple (un état n'est pas un contrôle : Réglages écrit « Aucun » en gris, jamais un bouton désactivé) ; bandeau
de l'exemple → Stripe (mode test : une bande fine et constante, jamais un bloc) ; voyant → Apple (piles d'avatars de Messages).

## 4. Profils et cas limites

- **eBay seul** : `scripts/bancs/ebay-seul.cjs` (E1 aucun « Vinted » hors Réglages, S1 pas de porte-monnaie Vinted, S5 le geste du
  jour dit les commandes eBay) — lancé sur ce lot.
- **Pays étranger** (DE, ES) : l'agent international (a57901514f8d66c74) a vérifié dans le code que « Ce qui sort › URSSAF »
  (`!B.sansCotis`, `regimeFiscal()` nul hors France) et l'URSSAF estimée (panneau Déclarer, `DeclarerPays` hors France) sont
  gardées par le pays ; son banc `international-ebay.cjs` (vendeur GB) le contrôle. Pour un banc : `main.data.vrm_pays` +
  `localStorage.vrm_pays`.
- **Pas fait** (reste, faute de base de profils dans l'exemple) : FR pro Vinted + eBay, ES Vinted 3 comptes, aucun compte relié,
  0 / 5 000 ventes, extension absente / en retard, réseau coupé, session expirée, anglais. Piste : un banc qui sert la base
  (`_minipgrest.cjs`) avec ces profils, sur le modèle d'`ebay-seul.cjs`, et rejoue `design-partout.cjs`.

## 5. Preuves

- `scripts/bancs/design-partout.cjs` (D1–D8) : **19 rouges sur le build d'avant** (base `5b9d18a798`), vert après. Mutations :
  retirer chacune des règles CSS ⇒ son contrôle rougit (voir le compte rendu de l'agent).
- Audits : `audit-style-vintex`, `audit-traduction`, `audit-icones`, `audit-article-pas-paire`, `audit-quoi-de-neuf` verts ;
  `npm run build` vert.

## 6. Ce qui reste (pour la session suivante)

Lignes « reste » du tableau §2, dans l'ordre : 11 (doublon de la semaine sur Aujourd'hui, à proposer à Julien), 13 (l'exemple
sans erreurs), 12, 15, 14, 10, puis les bancs de profils du §4.

## 7. Lot 2 — la carte d'article au téléphone (priorité de Julien, 23 déc. 15 h 30)

« Revois la refonte des annonces, pas très belles sur iPhone ; sur ordinateur c'est parfait. » L'ordinateur ne bouge pas.
Deux PROPOSITIONS sur la même rangée `RangeeArticle` (v4), choisies par `localStorage.vrm_carte_annonce` (`rangee` · `grille`,
recopié dans le mode exemple comme un réglage d'affichage) ; rien de posé ⇒ la rangée d'avant, inchangée, en attendant le choix :
- **rangee** (Airbnb Trips × Réglages d'iOS) : photo 68 rayon 16, titre 15/600 sur 2 lignes, prix d'affiche 17/700 à droite, ♡
  dessous, ligne d'infos = plaque N° monospace · pastilles de site rondes · âge ; filet au bord du texte ; pas 92 (5 articles visibles).
- **grille** (l'app Vinted, Depop) : 2 colonnes virtualisées (`GrilleInventaire` sans `ligne`), photo carrée rayon 18, plaque N°,
  pastilles et âge posés SUR la photo (voile), prix d'affiche puis le titre sur une ligne.
- Pastilles : PLEINE = en ligne sur ce site, CREUSE = un site du vendeur où il n'est pas, EN COURS (pointillée) si
  `a.sitesEnCours` ; chacune porte `data-site-pastille="{site}:{plein|creux|encours}"` (demande de l'agent d'architecture, qui
  réutilisera ce composant dans les espaces Vinted / eBay). Le pas de la liste virtuelle suit la forme (`geoCarteTel`).
- Reste à faire APRÈS le choix de Julien : poser la forme choisie par défaut au téléphone (retirer le drapeau), banc (pas = hauteur,
  ≥ 5 articles visibles, aucune pastille hors de sa case, rien de rogné), 375 et 430, clair.

## 8. Lot 2 — le mode exemple ne montre que les sites ouverts
`src/exempleDonnees.js` filtre les lignes `lbc_*`, `vc_*`, `ebay_*` des sites « Bientôt » (`plateformesBientot`, la règle du
serveur) : plus de « Ma boutique » Leboncoin, de vente Vestiaire, d'étape Leboncoin dans Premiers pas, ni de « Où je vends ? »
à trois sites. Contrôle `scripts/audit-exemple-sites-ouverts.cjs` (E1, E2, M1, M2 ; rouge en retirant le filtre).
