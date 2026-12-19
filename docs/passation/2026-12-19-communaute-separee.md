# 19 déc. 2026 — Communauté : deux portées séparées, plus aucun doublon

Branche `claude/communaute-separee-19dec` (depuis `origin/main` 8ecf8b2f68).

## Demande (Julien, iPhone Orion 390, sombre, par la session de coordination)
- « Je suis dans le groupe… la carte des revendeurs : il y a le groupe et en dessous il y a les
  statistiques sur les revendeurs qu'il y a dans l'application. C'est pas du tout séparé, c'est bizarre. »
- « À gauche, tu peux créer un groupe au niveau de la carte, et à droite, dans l'onglet Groupes, tu
  peux créer un groupe. C'est ce genre de choses qui sont débiles. »

## Ce qui était mêlé, et pourquoi
Deux systèmes de groupes vivaient sur le même écran :
- les **groupes à code de la 020** (20 oct.), pensés comme un FILTRE de la carte : un bloc « Groupe de
  comparaison » était posé SOUS la carte et au-dessus du classement (onglets Carte ET Classement), avec
  « Entrer un code » et « Créer un groupe » ; choisir un groupe filtrait les épingles, mais en dessous
  restaient « Ma présence », « Près de toi », les demandes Discord — tout ce qui est l'app entière ;
- les **groupes « pro » de la 051** (1er déc.), dans l'onglet Groupes, avec leur propre « Créer un
  groupe » et « Rejoindre ».
Mesuré en lecture seule le 19 déc. : 1 groupe 020 (1 membre), 0 groupe pro, 0 groupe 025.

## La structure nouvelle
- En haut, UN choix de portée : **« Revendeurs » · « Mes groupes »** (`data-cm-portee-choix`), titre de
  l'écran = la portée (« Revendeurs VRM » / « Mes groupes »).
- **Revendeurs** : Carte · Classement (choix plus petit dessous). La carte, ses chiffres
  (`data-cm-chiffres-portee="revendeurs"`) et le classement sont TOUJOURS ceux de tout VRM : plus aucun
  filtre de groupe, plus aucun nom de groupe, ni création ni code.
- **Mes groupes** : la liste de GroupesPro (seule entrée « Créer un groupe » et « Rejoindre »), puis
  « Groupes à code » (les groupes 020 déjà là, une rangée chacun).
- **La page d'un groupe** porte le surtitre « Ce groupe » : groupe pro (inchangé, + surtitre) ou groupe à
  code (`PageGroupeCode`) : ses chiffres (membres, villes), son code (Copier), les demandes à confirmer
  (067), SES membres (pseudo et ville, ceux qu'ils montrent déjà sur la carte), SON classement
  (demandé avec son id), Nouveau code / Quitter. Ni carte, ni chiffre de l'app.
- La célébration du 18 déc. (badge qui naît, éclat) passe sur la fin de `CreerGroupePro` : c'est la
  seule création de groupe.
- Confidentialité inchangée : la route et les fonctions SQL ne bougent pas ; la page d'un groupe à code
  ne montre que ce que la carte montrait déjà de ses membres.

## Audit de design du 19 déc. (§7 « COMMU », `claude/audit-design-19dec`)
- **Un seul grand titre** : « Communauté » (celui de l'app). Le titre de portée (« Revendeurs VRM » / « Mes
  groupes ») reste pour les lecteurs d'écran ; la portée se lit sur le choix segmenté, le « ? » à sa droite.
- **La panne de la carte se dessine DANS son cadre** (`data-cm-carte-etat` : charge · pas-su · non-installe ·
  abonnement), sous le choix de portée : « Mes groupes » reste joignable quand la carte ne se lit pas.
- **Plus d'île « Mis à jour à hh:mm » sur la Communauté** (`src/VeilleTempsReel.jsx`, une ligne) : elle disait
  « à jour » au-dessus d'une carte en panne.
- **Une seule « Créer un groupe »** (ci-dessous).

## Doublons retirés (balayage de toute la Communauté)
1. « Créer un groupe » sous la carte (020) — l'onglet Mes groupes a le sien.
2. « Entrer un code » sous la carte (020) — « Rejoindre » de Mes groupes.
3. Le bloc « Groupe de comparaison » répété sur Carte ET Classement (même bloc, deux onglets voisins).
4. Le classement d'un groupe dans l'onglet Classement (filtre) — il vit sur la page du groupe.
5. Groupe pro : « Traiter » sous « En attente » menait à l'onglet Membres, juste dessous (devient « À accepter »).
6. Groupe pro : « Modifier les règles » dans l'onglet Règles, doublon du « ⋯ » Réglages.
7. Discord sur la carte : « Modifier » à côté de « Changer de compte Discord », et « Afficher X » +
   « Connecter Discord » + « Taper à la main » ensemble — maintenant UN geste (Discord du compte, sinon la
   connexion Discord, sinon la saisie), plus « Retirer ».
Gardé exprès : « Près de toi » et la feuille d'une épingle proposent tous deux « M'ajouter sur Discord ? »
(la liste est l'équivalent accessible de la carte, une rangée par personne) ; Accepter/Refuser d'un
membre en attente sur sa rangée ET dans sa fiche (la fiche montre qui c'est avant de décider).

## Preuves
- `scripts/bancs/communaute-separee.cjs` (390 tactile sombre et 1512 sombre, données inventées : 5
  revendeurs, un groupe à code de 2, un groupe pro) : Revendeurs sans groupe et chiffres de l'app (5),
  classement sans groupe, Mes groupes sans carte ni chiffre de l'app, « Créer » et « Rejoindre » une fois,
  « Ce groupe » avec SES 2 membres seulement et son classement par son id ; chaque action une fois par
  vue, ≤ 1 bouton plein, 44 px, rien ne déborde ; une seule entrée « Créer un groupe » sur toute la
  Communauté ; un seul grand titre ; la panne dans le cadre de la carte. Rouge sur `origin/main` (24 rouges) ; mutation `BANC_MUTATION=groupe-tous` (la page d'un groupe montre
  tous les profils) ⇒ rouge.
- Captures avant/après : scratchpad de la session (`svd-capt/avant/`, `svd-capt/apres/`).
- Collision trouvée en passant : `src/natif/fiche.css` a sa propre `.gp-puce` (34 × 28 px) qui écrasait les filtres des
  membres d'un groupe ; `groupes.css` repose `width/height: auto`.
- ⚠️ `scripts/bancs/communaute-demande-discord.cjs` (hors CI) joue encore « Créer » / « Entrer un code »
  sous la carte : ces parties rapportent rouge, le chemin n'existe plus (voulu).

## Fichiers partagés touchés
`src/nouveautes.js`, `src/nouveautesLangues.js` (une ligne « Quoi de neuf »), `src/VeilleTempsReel.jsx`
(l'île se tait sur la Communauté). Les clés `cs.*` sont dans
`src/i18n/langues/*/demandeDiscord.js` (fichiers de la Communauté seulement).

## Geste de Julien
Aucun.
