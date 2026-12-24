# 17 déc. 2026 — Places fixes, icônes des sites, chiffre d'affaires à expédier

Branche `claude/places-fixes-17dec`. Julien, vidéo iPhone de la production (15 s, 07:49 ; données réelles : jamais dans le dépôt) :

> « Je veux que tu améliores parce que, par exemple, pour les icônes, pour les comptes, ça regarde, je t'envoie la capture de
> chargement, c'est pas beau. Et pareil, ça bouge encore dans le chargement. Je veux des places fixes pour chaque bouton. Je veux
> que, par exemple, quand j'ai des colis expédiés, je me mette le montant du chiffre d'affaires que j'ai à expédier. »

## 1. Les icônes des sites (FAIT)

**Vu** : Ventes « Tous [▮ 17] [▮ 1] », Annonces « Tous [▮ 12] … » : chaque pilule de site CHOISIE était une pilule blanche avec
un rectangle noir à la place du logo. Menu : la tuile eBay, un « ebay » gris à peine lisible.

**Cause mesurée** (banc, deux sites choisis dans `vrm_filtre_plateformes`) : la marque unique (`MarqueSite`, SVG en ligne depuis
le 15 déc.) recevait `background: currentColor !important` d'une règle de l'ancien masque CSS
(`src/natif/visuel/inventaire.css`, couche `vrm-v3`). `vrm-v3` est la PREMIÈRE couche déclarée (`index.html`) : ses `!important`
gagnent sur ceux de `vrm-natif`, donc sur la protection « LA BOÎTE NE SE RETOUCHE PAS » de `src/plateformes/marque-site.css`.
Fond noir (l'encre de la pilule blanche) sous un dessin noir ⇒ un rectangle. Dans le Menu, `.n-tuile-menu-icone svg
{ width:22px; height:22px }` écrasait le dessin d'eBay (24 × 9,6) en carré : 8 px de haut, et la marque gardait le gris secondaire.

**Corrigé** :
- `inventaire.css` : la pilule choisie donne `color: currentColor` (jamais un fond) ; retirés : les largeurs et `mask-size` d'eBay
  (34 / 40 px, réglage du masque d'avant) et l'opacité 0,9.
- `fiche.css` : `.gp-puce` (Vestiaire) par `color`, plus par un fond blanc.
- `v4-menu.css` : la règle des 22 px épargne `.vrm-ms-dessin` ; la marque prend l'encre des icônes voisines.
- `MarqueSite` : `ton="herite"` (l'encre du parent) ; `BrandIcon` (icônes de navigation : Menu, barre, profil) l'utilise.
- Garde : banc `chargement-stable` **S7** (une marque visible ne peint jamais de fond, son dessin garde ses proportions ±6 %),
  avec les cas `ventes:sites` et `annonces:sites` (deux sites choisis).

Les avatars de compte (`AvatarCompte`, badge du site) n'avaient pas de défaut propre : leur badge passe par la même marque.

## 2. Le chiffre d'affaires à expédier (FAIT)

- **Ventes** : « À envoyer · 18 · **612 €** » ; au bord droit, ce qui manque (« 2 montants inconnus », puis « 27 dates limites
  à vérifier »), une seule ligne, coupée d'un « … » plutôt que de passer à la ligne (rien ne pousse la liste).
  La somme est celle des RANGÉES montrées (`eRangsP`, filtre compris) : on peut la vérifier en lisant la liste.
- **Aujourd'hui** : « Montant des articles à envoyer · 612 € » (SANS le nombre : la section « À envoyer » plus bas le dit déjà,
  un nombre ne s'écrit qu'une fois par écran — audit C5 + mutation) dans la place du geste (les 28 px entre la courbe et « Imprimer N bordereaux »,
  toujours posée : rien ne bouge quand elle arrive). Rien à envoyer, ou pas su ⇒ la place reste vide.
  Source : la publication `vrm_colis_aposter` (nouveau champ `montant: { centimes, connus, inconnus }`), fraîche de moins de 12 h.
- **Règle** : `src/ventes/montantAExpedier.js`. Elle ne juge AUCUNE vente : elle somme les listes déjà rangées « à envoyer »
  (`toShip` bâtie sur `aExpedier`, `colisEbay`, `colisLbcAPoster`, `colisVcAPoster`). Montant = celui de la rangée (Vinted : prix ;
  Leboncoin : `price`/100 ; eBay : sous-total ; Vestiaire : `montantRecuVc`). Autre devise, absent, nul ⇒ inconnu (jamais 0).
  Compte écarté ou personnel (`horsTotauxOf`) ⇒ hors de la somme, non dit. Un site pas lu ⇒ pas de montant publié.
  Jamais « ≥ » ni « au moins » ; rien de connu ⇒ « — ». Montant arrondi à l'euro (`montant(…, {centimes:'jamais'})`).
- Textes : `vq.montantsInconnus`, `vq.montantEnvoyer` (5 langues, `filtreSitesComptes.js`) ; nouveauté `montant-a-envoyer`.
- Preuve : `scripts/audit-montant-a-expedier.cjs` — règle exécutée (A1–A8), câblage (B1–B8, C1–C4), **15/15 mutations rouges**
  (inconnu compté 0, compte exclu compté, autre devise acceptée, toutes les ventes au lieu de `toShip`, seconde règle dans le
  fichier du montant, filtre ignoré, manque non nommé, ligne hors de la place fixe, site pas lu sommé…). Le fichier n'existe pas
  sur origin/main (l'audit y est rouge).

## 3. Places fixes au chargement

Banc `scripts/bancs/chargement-stable.cjs`, étendu :
- **S6** : chaque bouton de la tête (`.n-barre-titre` boutons et liens), chaque rangée de pilules et chaque pilule (`.n-fsc`,
  `.n-ad-puces`, `.n-segmente`, `[data-vq-case]`…), chaque bouton plein (`.n-v4-plein`) garde sa boîte exacte (±1 px) de sa
  première image à la fin, sans geste, copie d'écran comprise. Clé : groupe + attributs `data-*` hors nombres + classes + rang.
- **S7** : voir §1.
- Écrans par défaut : + `menu`, `ventes:sites`, `annonces:sites`.

Mesures avant/après : voir §5 (machine partagée saturée le 17 déc. : charge 40+, Chromium tué par manque de mémoire ; les bancs
lourds passent par le verrou `lourd.sh` du coordinateur).

## 4. Ce qui reste

- **Annonces, premier chargement sur un appareil NEUF** : la rangée « En ligne · Brouillons · Toutes » s'élargit de ~20 px
  (326 → 346) quand les nombres à 3 chiffres arrivent. La case du nombre tient les chiffres vus la DERNIÈRE fois
  (`vrm_annonces_pilules_ch`) ; sur un appareil qui n'a jamais rien vu, elle ne peut pas les savoir. Réserver 3 chiffres d'office
  rendrait la case vide démesurée que Julien a refusée le 14 déc. (« Brouillons » démesuré) : laissé, dit ici. Dès la 2e visite,
  la place est juste.
- **Menu, S1 0,0021** : `div.n-barre-droite` décalée une fois (y 67→67, déplacement horizontal) vers 4,5 s. La sonde n'a pas pu
  tourner (verrou de la machine saturé, file de 26) : à mesurer par la session suivante
  (`/tmp/…/outils/sonde-menu.cjs` refait en 30 lignes : boîtes de `.n-barre-droite` et de ses boutons toutes les 100 ms).
- Ventes S1 « 0,0000 » (`#texte`, sous l'arrondi) : sans effet visible.
- UX #17 (eBay à la place d'Argent dans la barre d'un vendeur eBay seul) : décision de Julien du 10 déc., Argent reste dans
  Menu ; non changé, la marque eBay de la barre est maintenant nette (`ton="herite"`).
- Le banc `marques-puces` n'est pas branché dans la CI (la liste de `verifier.yml` est répartie par durées mesurées ; y toucher
  demande `ci-controles.py`).

## 5. Mesures et état final

**chargement-stable** (8 chargements, profil neuf, iPhone 13 émulé, sombre, CPU ×4) :
- origin/main : **15 défauts** — S7 rectangle noir (Ventes, Annonces ×2 chacun), S2 « Tous » → « Vinted » (×4), S6 « Toutes »
  52 → 84 px (×2), S6 rangée d'Annonces 326 → 346 (×2), S1 Annonces (×2), S1 Menu.
- branche (build avant la `min-width` de « Toutes ») : **8 défauts** — S7 et S2 à 0 ; restent S6 « Toutes » (×2, corrigé
  ensuite par `min-width: 7.6em`, commit « Toutes garde sa place »), S6 + S1 Annonces neuf (×2 chacun, §4), S1 Menu, S1 Ventes 0,0000.

**marques-puces** (nouveau, 4 marques × choisie/non choisie × sombre/clair × 390/1512 × Ventes/Annonces) : voir le compte rendu
— origin/main : **64 défauts sur 96 marques** (32 sombre : rectangle NOIR ; 32 clair : bloc BLANC — chaque marque choisie, M2 fond
peint + M3 encre sur 100 % de la boîte) ; branche : **0 défaut sur 96**, chaque marque vue choisie ET non choisie dans les deux thèmes.

**Contraste des nombres d'une pilule choisie** (clair : blanc à 0,75 sur l'encre #16181D) : ≈ 10:1 calculé, 9,1:1 mesuré sur le
pixel le plus clair de « 32 » (anticrénelage compris) — au-dessus de 4,5:1.
