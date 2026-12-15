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
Non touchés : le parcours d'arrivée et `parcoursNouveau` (qui s'ouvre déjà seul pour un compte neuf — comportement
existant, à trancher par Julien s'il fait doublon) ; l'aide « Téléphone ou ordi ? » vit sur une branche non fusionnée.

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

Geste de Julien : aucun.
