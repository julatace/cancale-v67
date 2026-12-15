# 15 déc. — Revue « parfaite » B : Annonces, Stock, écrans par site (revue-parfaite-b)

Demande de Julien (15 déc.) : « que tout soit absolument parfait et irréprochable… chaque onglet, chaque bouton revu », dans
le design sobre du site. Périmètre B : Annonces (tableau), Stock / Catalogue / Stock Vinted, Leboncoin, eBay, Vestiaire, le « + ».
Zones laissées à #2102 (annonces-vc) et à l'agent publier-préparé : seulement notées ici.

Méthode : base INVENTÉE (design-passe + une annonce par site), garde réseau, captures 390 tactile et 1512, clair et sombre,
avant (main 477c41f) — rien de réel, rien dans la base de production.

## Corrigé (chaque défaut a son banc, rouge sur l'ancien code)

1. **Annonces 1512 : la colonne des prix bougeait de 9 à 11 px pendant le chargement** (signalé par le coordinateur, mesuré
   sur main). Cause : la colonne N° du tableau (`src/natif/TableauTravail.jsx`) prenait la largeur de SON contenu — « — » tant
   que le N° n'est pas lu, puis la plaque « N° 157 » (53 px) — et poussait les prix et tout ce qui suit (layout-shift 0,008).
   Correction : `src/natif/tableau.css`, place réservée dès le premier rendu (boîte de contenu de 80 px, imposée : la remise à
   zéro hors couche posait `border-box` et gagnait — premier essai à 72 px resté rouge, c'est la preuve par mutation), assez
   pour « N° B12345 ».
   Banc `scripts/bancs/annonces-colonnes-fixes.cjs` (C0 arrivée naturelle échantillonnée image par image, C1 N° plus long,
   C2 plaques → « — », C3 aucun layout-shift, C4 la plaque tient) : **6 rouges** sur main, **6 rouges** avec la règle non
   imposée, vert après. **Ajouté à la CI** (part 1 de `verifier.yml`, bloquant ; `ci-controles --diff` : un banc ajouté, rien retiré).
2. **Capsule de choix hors de l'écran au téléphone** (Catalogue « Tous · Stock · Vendus », Leboncoin → Ventes) :
   `width: 100%` + marge de page ⇒ 16 → 406 px sur 390. `src/natif/ordi-sobre.css` : la largeur DISPONIBLE (`stretch`,
   `-webkit-fill-available`) ; l'ordinateur garde la largeur de ses libellés. Banc `segmente-dans-ecran.cjs` : **4 rouges** sur main.
3. **Stock Vinted** (`src/ecrans/Stock.jsx`) : la pastille montre le N° normalisé (`cleNum` : « 007 » → « 7 ») mais le retrait
   comparait le N° rangé — toucher « 7 » ne faisait rien ; « 7 » et « 007 » donnaient deux pastilles ; tri NaN des N° à lettres.
4. **Catalogue** (`src/ecrans/Compta.jsx`) : tri `+a − +b` ⇒ NaN pour « B5 » (ordre cassé) ; tri numérique à lettres.
   Banc `stock-vinted-numeros.cjs` (S1–S3, K1–K2) : **5 rouges** sur main.

## Vu et laissé (avec la raison)

- **Vestiaire** (zone #2102) : titre coupé « Nike Dunk Low Panda taill… », deux « + » (tête et recherche), phrase
  « Extension VRM pas détectée… » bien au-delà de 8 mots, beaucoup de textes de `src/ecrans/Vestiaire.jsx` hors `tr()`.
- **Leboncoin → Ventes** : « Colis Leboncoin : pas encore lus » alors qu'une vente payée est lue (zone Ventes).
- **Stock** : la colonne de 50 px à gauche des vignettes est la place du N° (vide quand aucun article n'a de N°) — voulu.
  « 39 sans N° » plus grand que « 38 en ligne » : les annonces eBay sans SKU sont dites sans être comptées en ligne (règle).
- **Inventaire** (`?tab=inventory`) : renvoie à Aujourd'hui (écran plus joignable) ; textes non traduits — à trancher.
- **« + » Nouveau au téléphone** : la tête v4 (maquettes validées du 9 déc.) ne le porte plus ; Nouveau passe par le Menu.

Captures : avant dans le dossier de travail de la session (non versionnées : base inventée mais lourde).
