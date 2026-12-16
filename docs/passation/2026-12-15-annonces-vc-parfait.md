# 15 déc. 2026 — Annonces et Vestiaire « irréprochables » (lot annonces-vc-parfait)

Julien (15 déc.) : « ce genre de choses ne doit pas être prise à la légère… absolument parfait, irréprochable… améliore le design
des annonces, [de Vestiaire Collective]… De toute la fiabilité des données, tout doit être absolument parfait. »

Branche `claude/annonces-vc-parfait-15dec` (partie de `main` + #2078 annonces-finition-barre). Passe méticuleuse sur Annonces
(tous les sites, Vinted, Leboncoin, eBay, Vestiaire) et les écrans Vestiaire (annonces, fiche), au téléphone 390 tactile et à
l'ordinateur 1512, sombre et clair, sur une base INVENTÉE de volume réaliste (3 comptes Vinted, 2 Leboncoin / 140 annonces,
2 Vestiaire / 92 annonces dans tous les états, 45 eBay, titres longs, photos absentes). Rien de réel dans le dépôt.

## Défauts trouvés → corrections

| # | défaut (constaté sur capture et mesuré) | correction |
|---|---|---|
| D1 | Leboncoin, chaque rangée (390 et 1512) : la case des gestes tombait dans la colonne de 44 px de la photo — « Extension pas connectée sur ce compte » écrit **une lettre par ligne** (28 × 176 px), par-dessus « Supprimer dans l'extension » | `studio-paires.css` : les gestes vont dans la colonne du texte (`grid-column: 2 / -1`, à droite) ; quand la porte refuse, le bouton et sa raison ne vivent QUE dans la fiche (`SupprimerLbc` + `DansFiche seulementFiche`) |
| D2 | Leboncoin : « Relier à Vinted » dessiné en barre grise pleine largeur | un lien court (forme `.sb-lien`, 44 px de cible) |
| D3 | Ordinateur : la rangée des sites comptait TOUS les états (Tous 523, Vinted 246) alors que le tableau ne montrait que les statuts cochés (262 ; « 12 sur 82 ») | `AnnoncesEgalite` tient les statuts du tableau (`statutsT`, pilotés : `statutsVue`/`onStatutsVue`) ; `nRangeesSite` compte les rangées du tableau (compte choisi, « qui dorment », statut par compte) ⇒ chaque site = les rangées quand on le choisit, Tous = somme = « En ligne » du téléphone |
| D4 | Téléphone : « Toutes 299 » tranchée au bord (rangée de 409 px pour 390, sans fondu) | pilules resserrées (10 px) ; si la rangée déborde quand même, elle le DIT (`data-ad-pilules-deborde`) et s'estompe au bord |
| D5 | Leboncoin / eBay : « N annonces à relier » collée aux deux bords ; le plateau des filtres décalé de −16 px ; la liste Leboncoin à 14 px du bord | gouttière de 16 px (`.vrm-liae-gouttiere`, filtres sans marge négative, liste `margin: 10px 0 0`) |
| D5b | eBay : la sous-rubrique « Automatismes » tranchée (303–424 pour une rangée 32–390) | `.vrm-tache-sous` borné, cadre sans retrait, rangée qui défile ; au téléphone les boutons se partagent la place |
| D6 | eBay au téléphone : titres coupés à ~117 px sur une ligne | 2 lignes |
| D7 | Vestiaire : titres coupés à une ligne | 2 lignes |
| D8 | **« À confirmer » (lecture du dressing > 24 h) compté dans « En ligne »** (`ETATS_FILTRE.enligne` le contenait ; les statuts par défaut du tableau aussi) — contraire à §5 | `src/articles/modele.js` : `enligne = ['enligne','masquee','pause']` ; une annonce « à confirmer » ne passe pas non plus dans « Brouillons » ; elle reste dans « Toutes » et sous sa puce « à confirmer » (rien n'est retiré) |
| D9 | Fiche d'une annonce Vestiaire : le geste « Relier à Vinted » rangé dans la fiche gardait les marges négatives de la rangée — collé au bord haut d'une carte vide | `plateformes.css` : `[data-fiche-actions-ligne] .vrm-vcx-geste` sans marge, 44 px, dans sa carte |
| D11 | Ordinateur, après la fusion d'`ordi-sobre` (rangée d'outils du tableau sur UNE ligne) : chaque outil rogné en « … » — « Statut … » perdait son nombre, « Liais… », « Nouvel arti… » (37 px de trop à 1512) | `v4-annonces.css` : les boutons gardent leur largeur, la recherche cède (200 px, 160 au moins) ; de 1024 à 1399 px la rangée passe à la ligne plutôt que de couper un mot. `ordi-sobre` W reste vert. Banc O6 (rouge avant, vert après) |
| D10 | Leboncoin illisible (500) : la panne était dite, mais sans marque machine | `data-lbc-catalog="pas-su"` sur la phrase (même convention que Vestiaire) |
| D12 | Revue B : la barre d'outils du tableau à 1280 et 1024 (« Choisir une act… », « Liais… ») | la règle D11 couvre ≥ 1024 ; O6 mesuré à 1512, 1280, 1024, sur Tous ET chaque site |
| D13 | Revue B : Vestiaire (et Leboncoin) montraient deux « + » — le Publier de la ligne de titre ET le « + » de la liste | `App.jsx` : sur la vue d'UN site Leboncoin/Vestiaire, le Publier du titre se retire ; le « + » de la liste (`data-pa-entree`) est l'entrée. Banc V7 |
| D14 | Revue B : « Extension VRM pas détectée dans ce navigateur — celle de ton compte a donné signe… » (40 mots) au-dessus de « Mettre en vente » | une phrase de 7 mots (`vcp.extCourt`), la raison entière sous « Pourquoi ? ». Banc V8 |
| D15 | Revue B : textes de `AnnoncesVestiaire` / `PublierVestiaire` en dur (français) | 67 clés `vca.*` / `vcp.*` en 5 langues (`src/i18n/langues/{l}/vestiaireAnnonces.js`) ; les deux fonctions ajoutées à `MIGRES` d'`audit-traduction` (mutation : un texte remis en dur ⇒ F1 rouge) |
| D16 | Revue B : titre Vestiaire encore coupé à l'ordinateur | 3 lignes dès 768 px (2 au doigt, le titre entier dans `title` et dans la fiche) |

## Invariants mesurés (banc `scripts/bancs/annonces-vc-parfait.cjs`, 144 contrôles)

Jugés sur les `data-*` et les nombres rendus :
- T (390, chaque vue, sombre et clair, en haut et après défilement) : rien hors de la gouttière de 16 px ; aucun texte en colonne d'une
  lettre ; aucune pilule tranchée (ou la rangée dit qu'elle défile) ; une seule choisie par rangée ; prix, N°, état jamais rognés.
- N : chaque pilule « En ligne · Brouillons · Toutes » peinte = `data-eg-segment-n` = somme des groupes de sa liste.
- O (1512) : chaque site = rangées du tableau quand on le choisit, choisi seul ; Tous = somme des sites = rangées = « En ligne » du téléphone ;
  aucun outil du tableau rogné en « … ».
- A : un compte Vinted et un compte Leboncoin lus il y a 30 h ⇒ En ligne baisse d'exactement le nombre « à confirmer » (56), Toutes
  et Brouillons inchangés ; à l'ordinateur pareil.
- P : `lbc_listings` en 500 ⇒ pastille « pas lu » (jamais 0), écran Leboncoin qui le dit, aucune rangée ; `vc_listings` en 500 ⇒ `pas-su`.
- V : Vestiaire une rangée par annonce, sans doublon d'un compte à l'autre ; en attente / à corriger / refusée jamais au ton « en ligne » ;
  l'annonce au MÊME titre que l'article Vinted N°1 ne porte pas le N°1 (identité seulement) ; prix pas lu « — » ; pastille Vestiaire de
  l'ordinateur = rangées « en ligne » de l'écran Vestiaire ; gestes de la fiche dans leur carte, 44 px.
- O6 aussi à 1280 et 1024 (Tous, Vinted, Leboncoin, eBay) ; V7 une seule entrée « publier » sur l'écran Vestiaire (390 et 1512) ;
  V8 la phrase de la porte de l'extension ≤ 8 mots. Mutation (Publier du titre et phrase longue remis, build à part) ⇒ V7 ×2, V8 rouges.

Preuves : **rouge sur `origin/main` (40062c26a4) : 31 défauts** (arbre `git archive`, banc copié dedans) ; **mutations** — remettre
`aconfirmer` dans `ETATS_FILTRE.enligne` ⇒ A1, A4 rouges ; `nRangeesSite` qui ignore les statuts ⇒ O2, O3, V5 rouges. Vert après.

## Vu, pas touché (autres lots)
- Ventes → Vestiaire au téléphone : pilules « En cours — · Terminées — » et « Rien à envoyer » alors que la base a des ventes en cours —
  écran Ventes (lot `claude/ventes-iphone-15dec`), signalé.
- Le bandeau « Plateformes · Comptes » du téléphone (`annonces-filtres` N1–N3, déjà rouge sur `main`) : périmètre #2076.
- Le placeholder de recherche eBay « N°, titre, référence » coupé sans points de suspension à 390.

Geste de Julien : aucun.

Rouges voisins préexistants (mêmes sur `origin/main` 14e6a7f42d) : `vc-publier` (« Préparer » éteint par la porte `peutAgir`, `pas-ouvert`, avec l'extension 5.235 du banc). Et, mesurés sur l'arbre de `origin/main` (git archive + build) : `plateformes-logo` 36 rouges, `design-v2-annonces` 7 rouges — les mêmes sur la branche.
