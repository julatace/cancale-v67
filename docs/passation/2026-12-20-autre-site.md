# 20 déc. 2026 — « Une annonce déjà en ligne » sur un autre site, la barre latérale pendant le studio, les menus d'actions en groupes

Branche `claude/autre-site-20dec`. Trois défauts vus par Julien à l'ordinateur (vrm.center, sombre).

## 1. Nouveau → Publier → « Une annonce déjà en ligne » ne proposait rien

**Ce qu'il a dit** : « ça me propose rien » ; il tape « Nike » : rien ; « on comprend pas trop où ça veut en venir ».

**Cause (lue dans le code)** : le bouton du studio (`data-stu-autre-site`, `src/atelier/Studio.jsx`) ouvre l'hôte
`HotePublierAilleurs` (`src/ecrans/Feuilles2.jsx`). Sa liste venait seulement de `useEbayPaires` : les annonces **Vinted** qui
ont une **fiche N° VRM** et sont en ligne. Une annonce sans fiche (« Je numérote moi-même », N° pas encore écrit — et depuis le
11 déc. plus aucune invitation à l'écrire) n'y était jamais ; aucune annonce Leboncoin, Vestiaire ni eBay non plus. D'où une liste
vide, et « Nike » qui ne trouvait rien des autres sites. (Sa vraie base n'est pas mesurable d'ici : la cause sur SES données
précises reste à confirmer par lui.)

**Correction** :
- la liste lit la MÊME lecture que l'écran Annonces (`lireAnnoncesEgalite`, tous les sites) ; règle pure
  `src/publier/annoncesChoix.js` : les annonces `enligne`/`aconfirmer`, regroupées **par identité seulement** (id Vinted ; sur un
  autre site, l'id Vinted qu'il porte, sinon le N° d'une annonce Vinted, sinon son propre id — jamais par titre), la plus récente
  d'abord ;
- recherche sur titre, marque, taille et N°, sans accents ni casse (« nïke » = « Nike ») ; un N° exact d'abord ;
- une phrase dit ce que fait l'écran (« Choisis une annonce à mettre sur un autre site »), puis la liste (photo, titre, marque ·
  taille · N°, prix, logos des sites où elle est), puis la fiche des autres sites (`VendrePartout`) ;
- un site pas lu est DIT (« Vestiaire pas lu », lien « Ouvrir ») ; une liste vide n'a jamais l'air de « rien » (§4.1) ;
- `src/publier/ChoixAnnonce.jsx`, styles `.vrm-pac*` dans `src/styles-publier-ailleurs-feuille.css` ; textes `pac.*` (5 langues).

**Reste à Julien** : une annonce sans N° arrive dans la fiche avec « Pas de N° : rien ne part » (règle de `VendrePartout`,
inchangée) ; Vinted n'est pas une cible quand la source est Leboncoin ou Vestiaire (inchangé).

## 2. Le studio « Publier » à l'ordinateur : la barre latérale ne répondait plus

**Cause (mesurée sur le `dist` de main)** : `.atv-boite` est `role=dialog aria-modal=true` dans un portail hors de la coque ;
`src/natif/fondInerte.js` pose alors `inert` sur `.vrm-app-shell` : la barre latérale reste visible (le studio commence à 240 px)
mais morte. **Correction** (`src/atelier/Atelier.jsx`) : à l'ordinateur le studio est une `region`, pas une boîte modale ; le piège
de Tab ne joue qu'au téléphone ; un toucher dans la barre latérale ferme le studio (le brouillon est gardé, comme à la fermeture)
et l'écran change. Téléphone inchangé (`FermeAuRetour`).

## 3. Les menus d'actions d'Annonces, en groupes

**Ce qu'il a dit** : « il y a beaucoup de choses : nouvel article, publié ailleurs, modifier en masse, sélectionner, toutes les
actions […] tu pourrais le diviser, mieux le trier ».

Règle pure `src/natif/groupesActions.js` (aucune entrée retirée ni renommée, chaque objet garde SON `cle`) :
- téléphone, feuille « ⋯ » : **Créer** (Nouvel article, Publier ailleurs) · **Plusieurs annonces** (Sélectionner, Modifier en
  masse, Republier) · **À régler** (seulement s'il y a quelque chose) · **Plus** (Toutes les actions, Affichage, Relire, Menu) ;
- ordinateur, « Choisir une action » (`TableauTravail`, prop `grouperActions`) : **Créer** · **Plusieurs annonces** · **Prix** (le
  prix mini s'y pose) · **Plus** ; dans un groupe, ce qui sert d'abord, ce qui ne s'y prête pas après (grisé, avec sa raison).

## Preuves

- `scripts/bancs/publier-autre-site.cjs` (1512 sombre comme Julien sans fiche N°, 390 avec fiches, 1512 Vestiaire en panne) :
  rouge sur le `dist` de main (19 rouges : barre latérale couverte, Vinted seul, pas de Leboncoin/Vestiaire/eBay, « Nike » sans les
  autres sites…), vert après ; `--prouve` : 6 mutations de la règle attrapées.
- `scripts/bancs/menu-actions-groupes.cjs` (390 et 1512) : rouge avant (liste à plat), vert après ; `--prouve` : 5 mutations.
