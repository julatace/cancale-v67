# 23 déc. 2026 — Vinted + eBay : audit honnête, corrections, trois architectures à valider

Branche `claude/vinted-ebay-archi-23dec` (partie de `claude/train-ebay-22dec`, #2405, puis VRAI merge de
`claude/train-app-6-23dec`). Pas de PR : c'est l'intendant du train qui embarque.

Julien (23 déc.) : « Est-ce que les vendeurs eBay sont parfaitement au point ? […] la meilleure architecture pour que Vinted et
eBay soient parfaitement dans l'application […] simple pour les 2 […] tous les paramètres eBay dans VRM […] qu'on distingue
bien les 2 […] peut-être changer de couleur quand tu es sur une autre ».

## 1. Réponse courte

**Non, eBay n'est pas « parfaitement au point » pour les autres vendeurs.** Pour Julien (propriétaire de l'installation), le
parcours eBay tient presque entièrement dans VRM (passations `2026-12-22-ebay-fini.md`, `-ebay-poli.md`, `-grille-ebay.md`).
Pour un client, eBay est **fermé (« Bientôt »)** par décision (`api/_lib/plateformes-ouvertes.js`) ; et ce qui manque avant
de l'ouvrir est connu : l'API Logistics (Limited Release), les données de point relais, une mesure sur un vrai compte tiers.
Les deux captures de Julien du 23 déc. (fiche d'un article, formulaire de publication) montraient des défauts réels : corrigés
ici, chacun avec un banc rouge avant / vert après.

## 2. Corrections faites (code)

### Fiche d'un article, bloc eBay (capture privée de Julien, jamais dans le dépôt)
- **Un seul état** : une fin acceptée par eBay est notée (`src/ebay/annoncesRetirees.js`, `vrm_ebay_retirees`, 48 h) et lue
  par la rangée des sites (`appliquerRetireesEbay` dans `src/FichePaire.jsx`) comme par le bloc (`EbayAnnonceCard`). Plus
  jamais « eBay · En ligne » au-dessus de « Annonce supprimée d'eBay ».
- Annonce supprimée : une ligne d'état (« Supprimée d'eBay », écrit une fois), « Remettre en vente » (`remettreSurEbay`, sur
  SON clic, confirmation gardée) et « Changer l'article relié » ; ni Modifier, ni Photos, ni Vidéo, ni ligne d'offres.
- Seuil d'offre lu il y a plus de 24 h : « à confirmer » (au lieu de « lue il y a 12 j ») ; plus de liens « Modifier ·
  Relire » qui doublaient « Modifier l'annonce » (« Changer le seuil » ; « Vérifier sur eBay » seulement s'il faut relire).
- Site fermé à ce compte (Vestiaire pour un client) : « Bientôt », jamais « Publier » (`src/ficheSites.js`, `fermes`).
- Puce « Marque » : la marque du référentiel (`src/ebay/marqueAffichee.js` : « autry » ⇒ « Autry ») ; le texte de l'annonce
  n'est pas touché.
- Banc `scripts/bancs/fiche-ebay-supprimee.cjs` (F1–F7, données inventées).

### Formulaire de publication eBay (capture privée de Julien)
- « Photos préparées dans VRM » ne montre plus les dossiers d'AUTRES articles (une capture d'écran, une page de carnet s'y
  glissaient) : seules les photos de CET article (`ChoixPhotosVrm recents={false}`) ; un autre article se choisit par
  « Déjà photographiés ».
- « Prendre une photo » / « Depuis la galerie » ⇒ le composant partagé `src/enAttente/SourcesPhotos.jsx` (agent
  `addeec12ab3f27e81`, branche `claude/nouvel-article-anime-23dec`, f035f38930, repris tel quel avec ses textes).
- Trois phrases contradictoires ⇒ une consigne, seulement quand elle sert (ordre des photos, ou plus de place).
- Bande défilante : marges et départ aligné. Titre : « Ex. : … » (plus un faux titre réel).
- La fiche amenée en vue s'arrêtait 12 px sous le haut, donc sous l'en-tête collant : `scroll-margin-top` = encoche + 76 px.
- Banc `scripts/bancs/ebay-photos-vrm.cjs` : scénario « neuf » refait sur la nouvelle règle, scénario « formulaire » ajouté.

Textes nouveaux : `src/i18n/langues/{fr,en,es,it,de}/ficheEbay23.js` (5 langues).

## 3. Audit — les 15 points les plus graves

| # | gravité | où | constat | état |
|---|---|---|---|---|
| 1 | critique | fiche, bloc eBay | « eBay · En ligne » sur la rangée, « supprimée » dans le bloc : deux règles | **corrigé** |
| 2 | critique | tout eBay | client : eBay « Bientôt » ; il manque Logistics, points relais, mesure sur un vrai compte | décision/chantier |
| 3 | haute | fiche, bloc eBay | annonce supprimée : Modifier, Photos, Vidéo, offres restaient | **corrigé** |
| 4 | haute | formulaire eBay | dossiers d'autres articles proposés comme « photos préparées » | **corrigé** |
| 5 | haute | Réglages | réglages eBay éparpillés dans 4 rubriques, dont « Extension et automatismes » (eBay n'utilise pas l'extension) et Colis | option A §4 |
| 6 | haute | fiche, offres | seuil lu il y a 12 j présenté comme actuel | **corrigé** |
| 7 | moyenne | fiche, sites | « Publier » sur un site fermé au compte (Vestiaire) | **corrigé** |
| 8 | moyenne | Menu | vendeur eBay seul : « Extension éteinte, jamais vue ici » (l'extension ne sert pas eBay) | à faire (option A) |
| 9 | moyenne | relier eBay | double fête : carte « Compte ajouté · eBay » ET feuille « … est relié à VRM » empilées | à faire |
| 10 | moyenne | formulaire eBay | appareil/galerie en double du parcours « Nouvel article » ; 3 consignes contradictoires | **corrigé** |
| 11 | moyenne | formulaire eBay | la fiche amenée en vue passait sous l'en-tête collant | **corrigé** |
| 12 | moyenne | écran eBay | « Première lecture » deux fois (titre de section et rangée) | à faire |
| 13 | basse | formulaire eBay | le titre d'exemple ressemblait à une vraie donnée | **corrigé** |
| 14 | basse | fiche, bloc eBay | « Modifier · Relire » + « Modifier l'annonce » ; « Supprimée d'eBay » écrit deux fois (bouton mort) | **corrigé** |
| 15 | basse | bancs | `ebay-seul-parcours` attend eBay dans la barre du bas (contraire au 19 déc.) et « Relier » chez un non-propriétaire | à refaire |

Captures (données inventées) : dossier de travail de la session, `archi/` (fiche avant/après, formulaire avant/après, audit
390/1512 sombre/clair, maquettes des options). Aucune n'est dans le dépôt.

## 4. Trois architectures — À VALIDER par Julien, rien n'est implémenté

**A. Un seul VRM, le site est une étiquette (recommandée).** La barre reste fixe (19 déc.). Chaque article porte ses sites en
pastilles (logo + nom) ; en tête des listes, un filtre « Tous · Vinted · eBay · … » qui n'apparaît qu'à 2 sites prouvés. À
l'ordinateur, trois volets : colonne · liste · fiche avec un bloc par site côte à côte (Vinted | eBay | Leboncoin |
Vestiaire), même forme, mêmes gestes. Réglages : UNE page « eBay » sous Plateformes (compte, vente par défaut, livraison et
étiquettes, automatismes, recherches), sortie d'« Extension ». Vendeur Vinted seul : rien ne change (filtre caché, aucun bloc
eBay). Distinction : logo + nom du site, aucune teinte — donc aucune nouvelle décision de couleur.

**B. Espaces par site, teinte du site.** Un sélecteur Tous / Vinted / eBay teinte l'en-tête et l'accent. Lisible d'un coup
d'œil, MAIS : NOUVELLE décision de Julien contre « un accent, rare » (§7) ; la couleur d'eBay tombe sur l'ambre (= geste à
faire) ou le rouge (= doublon) ; violet et orange refusés ; l'article se coupe en deux « modes » (une paire sur deux sites
vit à deux endroits, contraire au §2.11). Coût : une palette par site dans les jetons, chaque écran à revérifier en
clair/sombre, `audit-style-vintex` à rouvrir.

**C. L'article en ligne, une colonne par site.** À l'ordinateur, Annonces devient un tableau : une ligne par article, une
colonne par site (En ligne · Publier · À retirer · Bientôt), une colonne « À faire ». Au téléphone, une puce par site sous
le titre. Remplit l'écran large, montre tout de suite ce qui manque où. Moins bon au téléphone à 4 sites, et un tableau
large demande un banc 1 000 articles neuf.

**Recommandation : A**, en empruntant à C sa colonne « À faire » à l'ordinateur. A garde l'article au centre, ne demande aucune
couleur nouvelle, ne change rien pour un vendeur Vinted seul, et règle le vrai défaut de compréhension mesuré (réglages eBay
rangés sous « Extension », mention de l'extension à un vendeur eBay seul). B répond à la lettre à « changer de couleur », mais
coûte une décision de palette et casse l'article unique.

## 5. Gestes de Julien
- Choisir A, B ou C (ou demander un mélange) avant toute refonte.
- Dire si eBay s'ouvre aux clients et quand (aujourd'hui « Bientôt »).
