# 15 déc. 2026 — Premier jour guidé (`claude/premier-jour-15dec`)

Choix de Julien du 15 déc. : un premier jour guidé jusqu'à « tout est capté ».

## Ce qui est livré
- **Règle pure** `src/premiersPas/regle.js` : 10 étapes (extension, Brancher VRM, un onglet vinted.fr par compte
  vendeur, comptes d'achat, Leboncoin « Mes annonces » par compte, Vestiaire, eBay, Kops, e-mails, abonnement).
  États : `fait` · `afaire` · `attend` · `lecture` · `passu` · `facultatif` · `inutile`.
  **Une case ne se coche que sur une donnée REÇUE** : capture du dressing de CE compte (`lireCapturesDetail`),
  lecture « Mes annonces » de CE compte Leboncoin (`comptesLbcLies().annoncesLues`), compte Vestiaire/eBay lié
  non implicite, lignes Kops `harvest_*_achats_tiers_*`, adresse e-mail `prouvee`, abonnement lu (essai/actif/propriétaire).
  Une lecture ratée ⇒ `passu`, jamais `fait`. Aucun clic « c'est fait ».
- **Hook** `src/premiersPas/usePremiersPas.js` : réutilise `useBrancher`, `useAbonnementLu`, `lireTout`, les rôles
  de comptes (`vrm_roles_comptes`) et les plateformes affichées (étape d'un site masqué = `inutile`).
- **Page** `?tab=premierspas` (`EcranPremiersPas`) : progression, étape courante avec une petite scène SVG tracée
  (animation sobre, coupée sous `prefers-reduced-motion`) et UN bouton plein qui mène au geste ; liste des étapes.
  Atteinte par le menu du compte (ordinateur : barre latérale ; téléphone : menu du profil). Rechargement : l'onglet
  est dans `ONGLETS_LIENS`, donc repris par `src/repriseEcran.js`.
- **Carte** sur Aujourd'hui (`CartePremiersPas`, rendue par `BienDemarrerApp` quand « Bien démarrer » ne se montre pas) :
  comptes neufs non propriétaires (inscrits après le 21 nov.), hors mode exemple, jusqu'à la fin ; × la ferme pour de bon
  (même clé `vrm_bien_demarrer`, une seule carte d'accueil à la fois). Rien ne s'ouvre seul au démarrage.
- 47 clés `pp.*` en 5 langues ; ligne « Quoi de neuf » `premier-jour`.

## Le robot de VRM (exigence de Julien)
Le petit robot de l'extension (`vinted-sync-extension/vrm-capte.js`, `.bot`) devient le conseiller de VRM. On utilise LE
composant du chantier « mentor » (`claude/mentor-accompagnement-15dec`) : `src/mentor/Robot.jsx` et `src/mentor/conseiller.css`
sont **recopiés tels quels** (octet pour octet : la fusion des deux branches ne crée aucun conflit, un seul composant). Il ne
cligne pas (Julien : « il ne crie pas, ne clignote pas ») ; humeur `regarde` pour une étape, `content` quand tout est capté.
`audit-robot-conseiller` : `src/mentor/` et `src/premiersPas/` ajoutés à la liste des fichiers qui portent le robot (la
branche mentor est rouge sur ce contrôle tant qu'elle ne l'a pas). `audit-premiers-pas` F4 compare ses formes à l'extension.

## Stabilité (exigence de Julien)
- Le bloc de l'étape en cours a une hauteur FIXE (lecture, étape, fini) ; la bulle aussi (titre une ligne, phrase deux).
- La carte d'Aujourd'hui tient sa place pendant la lecture (robot qui regarde, « Je vérifie… ») ; tout capté ⇒ elle s'en va
  pour de bon (même clé que son ×), pour ne pas « tenir sa place » pour rien à chaque visite.
- Aucun bouton n'est collant ni animé en position : pendant un swipe ou un défilement, rien ne bouge par rapport à la page.
- Aucune feuille sur ces écrans (rien à porter par portail) ; cibles ≥ 44 px.

## Réutilisé, pas dupliqué
« Brancher VRM » (`src/brancher/`), `comptesLies`, rôles, abonnement, preuves d'adresse
(`/api/email-rattacher?mode=preuves`), liens des écrans (`LIEN_RELIER_EBAY`, `ouvrirEmailsRelier`).
L'aide « Téléphone ou ordi ? » vit sur une branche non fusionnée. `parcoursNouveau` : voir « Revue de #2117 », point 6.

## Retouches hors du dossier
- `src/comptesLies.js` : `annoncesLues` (lecture « Mes annonces » seule) sur chaque compte Leboncoin.
- `scripts/audit-traduction.cjs` : domaine `pp.b.` (boutons dynamiques, `BOUTONS_PREMIERS_PAS`).

## Preuves
- `node scripts/audit-premiers-pas.cjs` : par étape, 4 000 combinaisons au hasard (jamais `fait` sans donnée, `passu` ≠ `fait`),
  carte, câblage, 5 langues, visuel. `--prouve` : 8 mutations, toutes rouges. Sur `origin/main` : rouge.
- Banc `scripts/bancs/premiers-pas.cjs` (390 tactile et 1512, clair et sombre) : rien reçu ⇒ rien coché ; panne ⇒ « pas su » ;
  pont factice + capture du compte ⇒ coché ; toucher une étape ne coche rien ; carte ×, rechargement, menu ;
  T : l'extension ARRIVE page ouverte, l'étape en cours change (extension → leboncoin) : CLS 0 depuis son arrivée ;
  S : CLS 0 de la page, hauteur unique de la carte, aucun bouton qui bouge pendant
  un swipe (CDP, vertical et horizontal) ou une molette (écart de chaque bouton à la page mesuré à chaque image), cibles ≥ 44 px.
  Mutations du banc (CSS injecté) : `BANC_MUTATION=hauteur` ⇒ S7 rouge (0,0083) ; `BANC_MUTATION=colle` ⇒ S3 rouge (409 px).
- La carte d'Aujourd'hui : la grille v4 (comptes reliés) ne pose pas `haut` (ni « Bien démarrer ») ; la carte y vit TOUT en bas
  (`premiersPas`, comme la suggestion : son arrivée ne pousse rien). Sans compte, elle vient avec « Bien démarrer » dans `haut`.
- `budget-vitesse` (112 contrôles) et `audit-coherence` : verts.

## Revue de #2117 (16 déc.) — sept défauts vus sur les captures
1. **Ordinateur : pas de titre, le bandeau d'essai sous la loupe et la cloche** (« Gé… »). Le titre : `premierspas` rejoint
   `ECRANS_TITRE_PAGE_ORDI` (App.jsx) — la `<Page>` native pose son `h1` à l'ordinateur, comme Brancher VRM et Mes comptes
   (c'est le chemin des pages natives ; `ScreenHead` est celui des écrans d'avant ; la page n'a aucune action de tête). Le
   chevauchement venait de la COQUE (mesuré aussi sur Brancher VRM et Paramètres, où l'île suit la colonne centrée) : corrigé
   dans la coque — `BarreHaut` (App.jsx, `degagerIle`) arrête tout bandeau de la coque qui croise l'île 12 px avant elle (son
   bord gauche ne bouge pas : il reste aligné sur la colonne), relu quand l'île, l'écran ou les bandeaux changent. Le bandeau
   reste AU-DESSUS du titre, comme sur tous les écrans (Aujourd'hui, Brancher VRM…) : c'est l'ordre de la coque. Banc G
   (« Premiers pas », Brancher VRM, Paramètres) : aucune aire commune entre le bandeau et l'île, « Gérer » touchable ; G1 le titre.
2. **Coche verte** (« Un onglet vinted.fr ») : la coche qui vient d'être prouvée gardait `--n-vert`. Retirée : encre, comme les
   autres (le vert = une hausse). Banc D8 (toutes les coches de la même couleur), audit F7.
3. **Carte d'Aujourd'hui à 1512** : titre et × flottaient au-dessus, à 10 px du bloc « En ligne ». Ils sont DANS la carte
   (`.pp-carte-tete`) ; l'écart au bloc d'avant = celui de la page (34 px au téléphone, 64 px dans la grille de l'ordinateur,
   indicateurs → liste). Banc S8 (titre et × dans la surface), S9 (écart = écart d'avant ± 2 px), aux deux largeurs.
4. **L'étape en cours dite deux fois** : la bulle la dit ; sa rangée dans la liste est marquée (fond d'appui léger, sous-titre
   « Maintenant », `pp.maintenant` en 5 langues), même hauteur. Banc D7, audit F8.
5. **« Vestiaire Collective · Pas dans tes sites » éteinte** : un site pas choisi (`inutile`) n'est plus dans « Si tu les
   utilises ». Banc D9 (aucune rangée sans geste), audit F9.
6. **Deux accueils pour un compte neuf** (`parcoursNouveau` plein écran + « Premiers pas ») — choix : le parcours RESTE
   l'accueil du premier lancement (il pose « Où vends-tu ? » et la numérotation, que « Premiers pas » ne remplace pas) et SA
   FIN MÈNE à « Premiers pas » (`fermerParcoursNouveau('fin')` ⇒ `?tab=premierspas` au lieu d'Aujourd'hui). Pendant le parcours
   (commencé, pas fini, pas mis de côté) la carte « Premiers pas » se tait (`carteAMontrer({ parcours })`, audit C9-C10) ; fini,
   la carte du parcours ne revient plus à côté d'elle (`CarteParcoursApp`, comptes à partir de `DEBUT_PREMIERS_PAS`, audit D9).
   Rien de plus ne s'ouvre au démarrage (audit D7).
7. `audit-robot-conseiller` : `src/mentor/` et `src/premiersPas/` dans ses chemins permis ; vert sur la branche.

Preuve « rouge avant » : le banc (parties D, G, C, 1512 et 390) lancé sur le build de la tête d'avant la revue (f7c53c4) :
14 rouges (G1, G2 sur les trois écrans, D7, D8, D9, S8, S9). Build d'après : 390 → 63 OK / 0 KO ; 1512 → tout vert sauf, une
fois, S1 « rien reçu » en clair (0,0174 : deux rangées requises arrivées après la lecture des sites, machine chargée par deux
bancs en parallèle ; relancé seul : vert — fragilité de charge, pas de cette revue). Le fond « Maintenant » est un FOND (pas le
voile ::after de l'appui, posé par-dessus le texte : la rangée avait l'air éteinte) ; à l'ordinateur la règle v4 qui rend les
rangées transparentes l'effaçait — spécificité relevée, D7 vert aux deux largeurs.

Geste de Julien : aucun.

## Revue de #2117, dernier point (16 déc.) — « Comptes d'achat » grisée
Mesuré : la rangée n'était PAS éteinte. Le banc cliquait « Fermer » (feuille de l'app) juste au-dessus d'elle, et la souris restée
là posait le voile de survol des rangées natives sur la capture. Les deux rangées de « Si tu les utilises » (Comptes d'achat,
Kops) sont touchables et ont les couleurs d'une étape à faire. Banc : souris hors de la liste avant la mesure et la capture ;
D9b compare titre, sous-titre, icône, opacité, voile et filtre de chaque rangée de la section à une étape « à faire » ;
`BANC_MUTATION=grise` (Comptes d'achat à 45 %) ⇒ D9b rouge.
